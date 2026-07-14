USE [approval_workflow];
GO

IF COL_LENGTH('dbo.approval_step2_departments', 'branch_id') IS NULL
BEGIN
  ALTER TABLE dbo.approval_step2_departments
    ADD branch_id INT NOT NULL CONSTRAINT DF_approval_step2_departments_branch_id DEFAULT (0);
END
GO

IF COL_LENGTH('dbo.approval_step2_department_approvers', 'branch_id') IS NULL
BEGIN
  ALTER TABLE dbo.approval_step2_department_approvers
    ADD branch_id INT NOT NULL CONSTRAINT DF_approval_step2_department_approvers_branch_id DEFAULT (0);
END
GO

DECLARE @DefaultBranchId INT = (SELECT TOP 1 id FROM GFCS_USERS.dbo.branch WHERE branch = N'Bangkok' ORDER BY id);
IF @DefaultBranchId IS NOT NULL
BEGIN
  UPDATE dbo.approval_step2_departments
  SET branch_id = @DefaultBranchId
  WHERE branch_id = 0;

  UPDATE dbo.approval_step2_department_approvers
  SET branch_id = @DefaultBranchId
  WHERE branch_id = 0;
END
GO

DECLARE @pk1 SYSNAME;
DECLARE @sql1 NVARCHAR(MAX);
SELECT @pk1 = kc.name
FROM sys.key_constraints kc
WHERE kc.parent_object_id = OBJECT_ID('dbo.approval_step2_departments')
  AND kc.[type] = 'PK';

IF @pk1 IS NOT NULL
BEGIN
  SET @sql1 = N'ALTER TABLE dbo.approval_step2_departments DROP CONSTRAINT ' + QUOTENAME(@pk1);
  EXEC sp_executesql @sql1;
END
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.key_constraints
  WHERE parent_object_id = OBJECT_ID('dbo.approval_step2_departments')
    AND name = 'PK_approval_step2_departments'
)
BEGIN
  ALTER TABLE dbo.approval_step2_departments
    ADD CONSTRAINT PK_approval_step2_departments PRIMARY KEY CLUSTERED (branch_id, department_id);
END
GO

DECLARE @pk2 SYSNAME;
DECLARE @sql2 NVARCHAR(MAX);
SELECT @pk2 = kc.name
FROM sys.key_constraints kc
WHERE kc.parent_object_id = OBJECT_ID('dbo.approval_step2_department_approvers')
  AND kc.[type] = 'PK';

IF @pk2 IS NOT NULL
BEGIN
  SET @sql2 = N'ALTER TABLE dbo.approval_step2_department_approvers DROP CONSTRAINT ' + QUOTENAME(@pk2);
  EXEC sp_executesql @sql2;
END
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.key_constraints
  WHERE parent_object_id = OBJECT_ID('dbo.approval_step2_department_approvers')
    AND name = 'PK_approval_step2_department_approvers'
)
BEGIN
  ALTER TABLE dbo.approval_step2_department_approvers
    ADD CONSTRAINT PK_approval_step2_department_approvers PRIMARY KEY CLUSTERED (branch_id, department_id, user_id);
END
GO

ALTER PROCEDURE [dbo].[sp_CreateDocApprovalSteps]
  @doc_id            INT,
  @amount            DECIMAL(18,2),
  @requester_user_id INT
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @template_id       INT;
  DECLARE @requester_dept_id INT;
  DECLARE @requester_branch_id INT;

  SELECT @template_id = d.template_id,
         @requester_dept_id = u.department_id,
         @requester_branch_id = ISNULL(u.branch_id, 0)
  FROM [dbo].[ApprovalDocuments] d
  CROSS JOIN [GFCS_USERS].[dbo].[users] u
  WHERE d.Id = @doc_id
    AND u.user_id = @requester_user_id;

  IF @template_id IS NULL
  BEGIN
    RAISERROR('Template id not found for doc_id=%d',16,1,@doc_id);
    RETURN;
  END

  IF EXISTS (
    SELECT 1
    FROM dbo.template_steps ts
    JOIN dbo.approval_step2_departments d
      ON d.branch_id = @requester_branch_id
     AND d.department_id = @requester_dept_id
     AND d.status = 'A'
    WHERE ts.template_id = @template_id
      AND ts.approver_role_code = 'Approver2'
      AND ts.condition_type = 'DEPT'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM dbo.approval_step2_department_approvers s2a
    JOIN GFCS_USERS.dbo.users u
      ON u.user_id = s2a.user_id
     AND u.status = 1
     AND u.department_id = @requester_dept_id
     AND ISNULL(u.branch_id, 0) = @requester_branch_id
    JOIN GFCS_USERS.dbo.user_app_roles uar
      ON uar.user_id = u.user_id
     AND uar.app_id = 3
     AND uar.status = 1
     AND (uar.valid_to IS NULL OR uar.valid_to > GETDATE())
    JOIN GFCS_USERS.dbo.app_roles ar
      ON ar.role_id = uar.role_id
     AND ar.app_id = uar.app_id
     AND ar.role_code = 'Approver2'
    WHERE s2a.branch_id = @requester_branch_id
      AND s2a.department_id = @requester_dept_id
      AND s2a.status = 'A'
  )
  BEGIN
    RAISERROR('Approver2 is enabled for this branch and department but no active Approver2 user is configured.',16,1);
    RETURN;
  END

  DELETE FROM [dbo].[doc_approval_steps]
  WHERE doc_id = @doc_id;

  INSERT INTO [dbo].[doc_approval_steps]
    (doc_id, step_no, step_name, approver_id, approver_role, approval_type, status)
  SELECT
    @doc_id,
    ts.step_no,
    ts.step_name,
    uar.user_id,
    ts.approver_role_code,
    ts.approval_type,
    CASE
      WHEN ts.condition_type = 'AMT_OVER'
           AND @amount < ISNULL((
             SELECT amount_from
             FROM [dbo].[template_amount_tiers]
             WHERE template_id = ts.template_id
               AND step_no = ts.step_no
           ), 0)
      THEN 'SKIPPED'

      WHEN ts.condition_type = 'DEPT'
           AND ts.approver_role_code = 'Approver2'
           AND NOT EXISTS (
             SELECT 1
             FROM dbo.approval_step2_departments s2d
             WHERE s2d.branch_id = @requester_branch_id
               AND s2d.department_id = @requester_dept_id
               AND s2d.status = 'A'
           )
      THEN 'SKIPPED'

      WHEN ts.condition_type = 'DEPT'
           AND ts.approver_role_code <> 'Approver2'
           AND NOT EXISTS (
             SELECT 1
             FROM [dbo].[template_dept_conditions]
             WHERE template_id = ts.template_id
               AND step_no = ts.step_no
               AND dept_id = @requester_dept_id
           )
      THEN 'SKIPPED'

      WHEN ts.step_no = (
        SELECT MIN(ts2.step_no)
        FROM [dbo].[template_steps] ts2
        WHERE ts2.template_id = @template_id
          AND NOT (
            ts2.condition_type = 'AMT_OVER'
            AND @amount < ISNULL((
              SELECT amount_from
              FROM [dbo].[template_amount_tiers]
              WHERE template_id = ts2.template_id
                AND step_no = ts2.step_no
            ), 0)
          )
          AND NOT (
            ts2.condition_type = 'DEPT'
            AND ts2.approver_role_code = 'Approver2'
            AND NOT EXISTS (
              SELECT 1
              FROM dbo.approval_step2_departments s2d
              WHERE s2d.branch_id = @requester_branch_id
                AND s2d.department_id = @requester_dept_id
                AND s2d.status = 'A'
            )
          )
          AND NOT (
            ts2.condition_type = 'DEPT'
            AND ts2.approver_role_code <> 'Approver2'
            AND NOT EXISTS (
              SELECT 1
              FROM [dbo].[template_dept_conditions]
              WHERE template_id = ts2.template_id
                AND step_no = ts2.step_no
                AND dept_id = @requester_dept_id
            )
          )
      )
      THEN 'PENDING'

      ELSE 'WAITING'
    END AS status
  FROM [dbo].[template_steps] ts
  JOIN [GFCS_USERS].[dbo].[app_roles] ar
    ON ar.app_id = 3
   AND ar.role_code = ts.approver_role_code
  JOIN [GFCS_USERS].[dbo].[user_app_roles] uar
    ON uar.role_id = ar.role_id
   AND uar.app_id = 3
   AND uar.status = 1
   AND (uar.valid_to IS NULL OR uar.valid_to > GETDATE())
  JOIN [GFCS_USERS].[dbo].[users] u
    ON u.user_id = uar.user_id
   AND u.status = 1
   AND (
     (
       ts.approver_role_code = 'Approver2'
       AND u.department_id = @requester_dept_id
       AND ISNULL(u.branch_id, 0) = @requester_branch_id
       AND EXISTS (
         SELECT 1
         FROM dbo.approval_step2_department_approvers s2a
         WHERE s2a.branch_id = @requester_branch_id
           AND s2a.department_id = @requester_dept_id
           AND s2a.user_id = u.user_id
           AND s2a.status = 'A'
       )
     )
     OR
     (
       ts.approver_role_code <> 'Approver2'
       AND (
         (ts.step_no IN (1,2) AND u.department_id = @requester_dept_id AND ISNULL(u.branch_id, 0) = @requester_branch_id)
         OR ts.step_no > 2
       )
     )
   )
  WHERE ts.template_id = @template_id
  ORDER BY ts.step_no, uar.user_id;

  UPDATE [dbo].[ApprovalDocuments]
  SET current_step = (
        SELECT MIN(step_no)
        FROM [dbo].[doc_approval_steps]
        WHERE doc_id = @doc_id
          AND status = 'PENDING'
      ),
      updated_at = GETDATE()
  WHERE Id = @doc_id;

  SELECT
    das.step_no,
    das.step_name,
    das.approver_role,
    das.approver_id,
    u2.first_name + ' ' + u2.last_name AS approver_name,
    das.approval_type,
    das.status,
    CASE das.status
      WHEN 'PENDING' THEN 'Pending'
      WHEN 'WAITING' THEN 'Waiting'
      WHEN 'SKIPPED' THEN 'Skipped'
    END AS status_desc
  FROM [dbo].[doc_approval_steps] das
  JOIN [GFCS_USERS].[dbo].[users] u2
    ON u2.user_id = das.approver_id
  WHERE das.doc_id = @doc_id
  ORDER BY das.step_no, das.approver_id;
END
GO

ALTER PROCEDURE dbo.sp_RemapDocumentApprovers
  @DocId           INT,
  @RequesterUserId INT
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @RequesterDeptId INT;
  DECLARE @RequesterBranchId INT;

  SELECT @RequesterDeptId = u.department_id,
         @RequesterBranchId = ISNULL(u.branch_id, 0)
  FROM GFCS_USERS.dbo.users u
  WHERE u.user_id = @RequesterUserId;

  ;WITH step_sources AS (
    SELECT
      MIN(s.id) AS source_step_id,
      s.doc_id,
      s.step_no,
      MAX(s.step_name) AS step_name,
      MAX(s.approver_role) AS approver_role,
      MAX(s.approval_type) AS approval_type,
      MAX(s.status) AS step_status
    FROM dbo.doc_approval_steps s
    WHERE s.doc_id = @DocId
      AND s.status IN ('PENDING', 'WAITING')
    GROUP BY s.doc_id, s.step_no
  ),
  role_targets AS (
    SELECT DISTINCT
      ss.doc_id,
      ss.step_no,
      ss.step_name,
      ss.approver_role,
      ss.approval_type,
      ss.step_status,
      COALESCE(ts.approver_user_id, u.user_id) AS target_approver_id
    FROM step_sources ss
    JOIN dbo.ApprovalDocuments d
      ON d.Id = ss.doc_id
    LEFT JOIN dbo.template_steps ts
      ON ts.template_id = d.template_id
     AND ts.step_no = ss.step_no
    LEFT JOIN GFCS_USERS.dbo.app_roles ar
      ON ar.app_id = 3
     AND ar.role_code = ss.approver_role
     AND ts.approver_user_id IS NULL
    LEFT JOIN GFCS_USERS.dbo.user_app_roles uar
      ON uar.role_id = ar.role_id
     AND uar.app_id = ar.app_id
     AND uar.status = 1
     AND (uar.valid_to IS NULL OR uar.valid_to > dbo.fn_BangkokNow())
    LEFT JOIN GFCS_USERS.dbo.users u
      ON u.user_id = uar.user_id
     AND u.status = 1
     AND (
       (
         ss.approver_role = 'Approver2'
         AND u.department_id = @RequesterDeptId
         AND ISNULL(u.branch_id, 0) = @RequesterBranchId
         AND EXISTS (
           SELECT 1
           FROM dbo.approval_step2_department_approvers s2a
           WHERE s2a.branch_id = @RequesterBranchId
             AND s2a.department_id = @RequesterDeptId
             AND s2a.user_id = u.user_id
             AND s2a.status = 'A'
         )
       )
       OR
       (
         ss.approver_role <> 'Approver2'
         AND (
           ss.approver_role NOT IN ('Approver')
           OR (u.department_id = @RequesterDeptId AND ISNULL(u.branch_id, 0) = @RequesterBranchId)
         )
       )
     )
    WHERE COALESCE(ts.approver_user_id, u.user_id) IS NOT NULL
  )
  INSERT INTO dbo.doc_approval_steps
    (doc_id, step_no, step_name, approver_id, approver_role, status, approval_type)
  SELECT
    rt.doc_id,
    rt.step_no,
    rt.step_name,
    rt.target_approver_id,
    rt.approver_role,
    rt.step_status,
    ISNULL(rt.approval_type, 'ANY')
  FROM role_targets rt
  WHERE NOT EXISTS (
    SELECT 1
    FROM dbo.doc_approval_steps existing
    WHERE existing.doc_id = rt.doc_id
      AND existing.step_no = rt.step_no
      AND existing.approver_id = rt.target_approver_id
  );
END
GO

ALTER PROCEDURE dbo.sp_GetApprovalList
  @Department NVARCHAR(100) = NULL,
  @BranchId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  SELECT
    d.Id,
    d.DocNo,
    d.ProjectTitle,
    ad.DocType,
    d.ApproveStatus,
    d.DocStatus,
    ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount,
    ISNULL(d.VatRate, 0) AS VatRate,
    ISNULL(d.VatAmount, 0) AS VatAmount,
    ISNULL(d.Amount, 0) AS TotalAmount,
    d.RequestDate,
    d.CreateDate,
    d.requester_id,
    d.current_step,
    COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
    br.branch AS RequesterBranch,
    req.username AS RequesterUsername,
    req.first_name + ' ' + req.last_name AS RequesterName
  FROM dbo.ApprovalDocuments d
  JOIN dbo.ApprovalDocTypes ad ON d.DocType = ad.Id
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  LEFT JOIN GFCS_USERS.dbo.branch br ON br.id = req.branch_id
  WHERE d.[Status] = 'A'
    AND (
      @Department IS NULL
      OR COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), '')) = @Department
    )
    AND (
      @BranchId IS NULL
      OR ISNULL(req.branch_id, 0) = @BranchId
    )
  ORDER BY d.CreateDate DESC, d.Id DESC;
END
GO

ALTER PROCEDURE dbo.sp_GetApprovalStatuses
  @Department NVARCHAR(100) = NULL,
  @BranchId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  SELECT DISTINCT status_value
  FROM (
    SELECT NULLIF(LTRIM(RTRIM(d.ApproveStatus)), '') AS status_value
    FROM dbo.ApprovalDocuments d
    LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
    LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
    WHERE d.[Status] = 'A'
      AND (@Department IS NULL OR COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), '')) = @Department)
      AND (@BranchId IS NULL OR ISNULL(req.branch_id, 0) = @BranchId)

    UNION

    SELECT NULLIF(LTRIM(RTRIM(d.DocStatus)), '') AS status_value
    FROM dbo.ApprovalDocuments d
    LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
    LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
    WHERE d.[Status] = 'A'
      AND (@Department IS NULL OR COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), '')) = @Department)
      AND (@BranchId IS NULL OR ISNULL(req.branch_id, 0) = @BranchId)
  ) statuses
  WHERE status_value IS NOT NULL
  ORDER BY status_value;
END
GO

ALTER PROCEDURE dbo.sp_GetPendingApprovalsForUser
  @UserId INT
AS
BEGIN
  SET NOCOUNT ON;

  ;WITH matched AS (
    SELECT
      d.Id,
      d.DocNo,
      ad.DocType,
      d.ProjectTitle,
      ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount,
      ISNULL(d.VatRate, 0) AS VatRate,
      ISNULL(d.VatAmount, 0) AS VatAmount,
      d.Amount,
      d.DocStatus,
      d.ApproveStatus,
      d.RequestDate,
      d.CreateDate,
      s.id AS StepId,
      s.step_no AS StepNo,
      s.step_name AS StepName,
      s.approver_role AS ApproverRole,
      req.username AS RequesterUsername,
      req.first_name + ' ' + req.last_name AS RequesterName,
      req.department AS RequesterDepartment,
      req.division_name AS RequesterDivision,
      req.branch AS RequesterBranch,
      ROW_NUMBER() OVER (
        PARTITION BY d.Id, s.step_no
        ORDER BY CASE WHEN s.approver_id = @UserId THEN 0 ELSE 1 END, s.id
      ) AS rn
    FROM dbo.doc_approval_steps s
    JOIN dbo.ApprovalDocuments d ON d.Id = s.doc_id AND d.[Status] = 'A'
    JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
    OUTER APPLY (
      SELECT TOP 1 u.username, u.first_name, u.last_name, dp.department, dv.division_name, b.branch, u.department_id, u.branch_id
      FROM GFCS_USERS.dbo.users u
      LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = u.department_id
      LEFT JOIN GFCS_USERS.dbo.division dv ON dv.id = u.division_id
      LEFT JOIN GFCS_USERS.dbo.branch b ON b.id = u.branch_id
      WHERE u.user_id = d.requester_id
    ) req
    OUTER APPLY (
      SELECT TOP 1 u.department_id, u.branch_id
      FROM GFCS_USERS.dbo.users u
      WHERE u.user_id = @UserId
    ) actor
    WHERE s.status = 'PENDING'
      AND (
        s.approver_id = @UserId
        OR (
          EXISTS (
            SELECT 1
            FROM GFCS_USERS.dbo.user_app_roles uar
            JOIN GFCS_USERS.dbo.app_roles ar ON ar.role_id = uar.role_id AND ar.app_id = uar.app_id
            WHERE uar.user_id = @UserId
              AND ar.app_id = 3
              AND ar.role_code = s.approver_role
              AND uar.status = 1
              AND (uar.valid_to IS NULL OR uar.valid_to > dbo.fn_BangkokNow())
          )
          AND (
            s.approver_role NOT IN ('Approver', 'Approver2')
            OR (
              actor.department_id = req.department_id
              AND ISNULL(actor.branch_id, 0) = ISNULL(req.branch_id, 0)
            )
          )
        )
      )
  )
  SELECT
    Id, DocNo, DocType, ProjectTitle, SubTotalAmount, VatRate, VatAmount, Amount,
    DocStatus, ApproveStatus, RequestDate, CreateDate, StepId, StepNo, StepName,
    ApproverRole, RequesterUsername, RequesterName, RequesterDepartment, RequesterDivision, RequesterBranch
  FROM matched
  WHERE rn = 1
  ORDER BY CreateDate DESC, Id DESC;
END
GO

ALTER PROCEDURE dbo.sp_GetPendingApprovalStatusesForUser
  @UserId INT
AS
BEGIN
  SET NOCOUNT ON;

  ;WITH matched AS (
    SELECT d.Id, d.DocStatus, d.ApproveStatus, s.step_no, s.step_name,
           ROW_NUMBER() OVER (
             PARTITION BY d.Id, s.step_no
             ORDER BY CASE WHEN s.approver_id = @UserId THEN 0 ELSE 1 END, s.id
           ) AS rn
    FROM dbo.doc_approval_steps s
    JOIN dbo.ApprovalDocuments d
      ON d.Id = s.doc_id
     AND d.[Status] = 'A'
    OUTER APPLY (
      SELECT TOP 1 u.department_id, u.branch_id
      FROM GFCS_USERS.dbo.users u
      WHERE u.user_id = @UserId
    ) actor
    OUTER APPLY (
      SELECT TOP 1 u.department_id, u.branch_id
      FROM GFCS_USERS.dbo.users u
      WHERE u.user_id = d.requester_id
    ) req
    WHERE s.status = 'PENDING'
      AND (
        s.approver_id = @UserId
        OR (
          EXISTS (
            SELECT 1
            FROM GFCS_USERS.dbo.user_app_roles uar
            JOIN GFCS_USERS.dbo.app_roles ar
              ON ar.role_id = uar.role_id AND ar.app_id = uar.app_id
            WHERE uar.user_id = @UserId
              AND ar.app_id = 3
              AND ar.role_code = s.approver_role
              AND uar.status = 1
              AND (uar.valid_to IS NULL OR uar.valid_to > GETDATE())
          )
          AND (
            s.approver_role NOT IN ('Approver', 'Approver2')
            OR (
              actor.department_id = req.department_id
              AND ISNULL(actor.branch_id, 0) = ISNULL(req.branch_id, 0)
            )
          )
        )
      )
  )
  SELECT DISTINCT status_value
  FROM (
    SELECT NULLIF(LTRIM(RTRIM(ApproveStatus)), '') AS status_value FROM matched WHERE rn = 1
    UNION
    SELECT NULLIF(LTRIM(RTRIM(DocStatus)), '') AS status_value FROM matched WHERE rn = 1
  ) statuses
  WHERE status_value IS NOT NULL
  ORDER BY status_value;
END
GO

ALTER PROCEDURE dbo.sp_GetDashboardOverview
  @UserId     INT,
  @Department NVARCHAR(100) = NULL,
  @CanApprove BIT,
  @IsRequester BIT,
  @BranchId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  IF OBJECT_ID('tempdb..#requester_docs') IS NOT NULL DROP TABLE #requester_docs;
  IF OBJECT_ID('tempdb..#waiting_docs') IS NOT NULL DROP TABLE #waiting_docs;
  IF OBJECT_ID('tempdb..#acted_docs') IS NOT NULL DROP TABLE #acted_docs;

  SELECT
    d.Id, d.DocNo, ad.DocType, d.ProjectTitle, d.DocStatus, d.ApproveStatus,
    ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount, ISNULL(d.VatRate, 0) AS VatRate,
    ISNULL(d.VatAmount, 0) AS VatAmount, d.Amount, d.CreateDate, d.RequestDate,
    req.first_name + ' ' + req.last_name AS RequesterName,
    COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
    br.branch AS RequesterBranch
  INTO #requester_docs
  FROM dbo.ApprovalDocuments d
  JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  LEFT JOIN GFCS_USERS.dbo.branch br ON br.id = req.branch_id
  WHERE d.[Status] = 'A'
    AND @IsRequester = 1
    AND (@Department IS NULL OR COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), '')) = @Department)
    AND (@BranchId IS NULL OR ISNULL(req.branch_id, 0) = @BranchId);

  ;WITH matched AS (
    SELECT
      d.Id, d.DocNo, ad.DocType, d.ProjectTitle, d.DocStatus, d.ApproveStatus,
      ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount, ISNULL(d.VatRate, 0) AS VatRate,
      ISNULL(d.VatAmount, 0) AS VatAmount, d.Amount, d.CreateDate, d.RequestDate,
      req.first_name + ' ' + req.last_name AS RequesterName,
      COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
      br.branch AS RequesterBranch,
      ROW_NUMBER() OVER (
        PARTITION BY d.Id, s.step_no
        ORDER BY CASE WHEN s.approver_id = @UserId THEN 0 ELSE 1 END, s.id
      ) AS rn
    FROM dbo.doc_approval_steps s
    JOIN dbo.ApprovalDocuments d ON d.Id = s.doc_id AND d.[Status] = 'A'
    JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
    LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
    LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
    LEFT JOIN GFCS_USERS.dbo.branch br ON br.id = req.branch_id
    OUTER APPLY (SELECT TOP 1 u.department_id, u.branch_id FROM GFCS_USERS.dbo.users u WHERE u.user_id = @UserId) actor
    WHERE @CanApprove = 1
      AND s.status = 'PENDING'
      AND (
        s.approver_id = @UserId
        OR (
          EXISTS (
            SELECT 1
            FROM GFCS_USERS.dbo.user_app_roles uar
            JOIN GFCS_USERS.dbo.app_roles ar ON ar.role_id = uar.role_id AND ar.app_id = uar.app_id
            WHERE uar.user_id = @UserId
              AND ar.app_id = 3
              AND ar.role_code = s.approver_role
              AND uar.status = 1
              AND (uar.valid_to IS NULL OR uar.valid_to > dbo.fn_BangkokNow())
          )
          AND (
            s.approver_role NOT IN ('Approver', 'Approver2')
            OR (
              actor.department_id = req.department_id
              AND ISNULL(actor.branch_id, 0) = ISNULL(req.branch_id, 0)
            )
          )
        )
      )
  )
  SELECT Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
         SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
         RequesterName, RequesterDepartment, RequesterBranch
  INTO #waiting_docs
  FROM matched
  WHERE rn = 1;

  SELECT
    d.Id, d.DocNo, ad.DocType, d.ProjectTitle, d.DocStatus, d.ApproveStatus,
    ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount, ISNULL(d.VatRate, 0) AS VatRate,
    ISNULL(d.VatAmount, 0) AS VatAmount, d.Amount, d.CreateDate, d.RequestDate,
    req.first_name + ' ' + req.last_name AS RequesterName,
    COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
    br.branch AS RequesterBranch,
    a.action, a.action_at
  INTO #acted_docs
  FROM dbo.doc_approval_actions a
  JOIN dbo.ApprovalDocuments d ON d.Id = a.doc_id AND d.[Status] = 'A'
  JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  LEFT JOIN GFCS_USERS.dbo.branch br ON br.id = req.branch_id
  WHERE a.actor_id = @UserId;

  SELECT
    (SELECT COUNT(*) FROM #requester_docs) AS RequestTotal,
    (SELECT COUNT(*) FROM #requester_docs WHERE DocStatus = 'Approved') AS RequestApproved,
    (SELECT COUNT(*) FROM #requester_docs WHERE DocStatus = 'Inprocess') AS RequestInprocess,
    (SELECT COUNT(*) FROM #requester_docs WHERE DocStatus = 'Rejected') AS RequestRejected,
    (SELECT COUNT(*) FROM #requester_docs WHERE DocStatus = 'Draft') AS RequestDraft,
    (SELECT COUNT(*) FROM #waiting_docs) AS WaitingCount,
    (SELECT COUNT(DISTINCT Id) FROM #acted_docs WHERE action = 'APPROVE') AS ActedApproveCount,
    (SELECT COUNT(DISTINCT Id) FROM #acted_docs WHERE action = 'RETURN') AS ActedReturnCount,
    (SELECT COUNT(DISTINCT Id) FROM #acted_docs WHERE action = 'REJECT') AS ActedRejectCount;

  SELECT TOP 6
    'waiting' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
    RequesterName, RequesterDepartment, RequesterBranch, NULL AS Action, NULL AS ActionAt
  FROM #waiting_docs
  ORDER BY CreateDate DESC, Id DESC;

  SELECT TOP 6
    'request' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
    RequesterName, RequesterDepartment, RequesterBranch, NULL AS Action, NULL AS ActionAt
  FROM #requester_docs
  ORDER BY CreateDate DESC, Id DESC;

  SELECT TOP 6
    'acted' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
    RequesterName, RequesterDepartment, RequesterBranch, action AS Action, action_at AS ActionAt
  FROM #acted_docs
  ORDER BY action_at DESC, Id DESC;
END
GO
