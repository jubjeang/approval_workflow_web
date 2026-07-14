USE [approval_workflow];
GO

IF OBJECT_ID('dbo.approval_step2_departments', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.approval_step2_departments
  (
    department_id INT NOT NULL CONSTRAINT PK_approval_step2_departments PRIMARY KEY,
    status CHAR(1) NOT NULL CONSTRAINT DF_approval_step2_departments_status DEFAULT 'A',
    created_at DATETIME NOT NULL CONSTRAINT DF_approval_step2_departments_created_at DEFAULT (GETDATE()),
    updated_at DATETIME NULL
  );
END
GO

IF COL_LENGTH('dbo.approval_step2_departments', 'updated_at') IS NULL
  ALTER TABLE dbo.approval_step2_departments ADD updated_at DATETIME NULL;
GO

IF OBJECT_ID('dbo.approval_step2_department_approvers', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.approval_step2_department_approvers
  (
    department_id INT NOT NULL,
    user_id INT NOT NULL,
    status CHAR(1) NOT NULL CONSTRAINT DF_approval_step2_department_approvers_status DEFAULT 'A',
    created_at DATETIME NOT NULL CONSTRAINT DF_approval_step2_department_approvers_created_at DEFAULT (GETDATE()),
    updated_at DATETIME NULL,
    CONSTRAINT PK_approval_step2_department_approvers PRIMARY KEY (department_id, user_id)
  );
END
GO

IF COL_LENGTH('dbo.approval_step2_department_approvers', 'updated_at') IS NULL
  ALTER TABLE dbo.approval_step2_department_approvers ADD updated_at DATETIME NULL;
GO

INSERT INTO dbo.approval_step2_departments (department_id)
SELECT DISTINCT dc.dept_id
FROM dbo.template_steps ts
JOIN dbo.template_dept_conditions dc
  ON dc.template_id = ts.template_id
 AND dc.step_no = ts.step_no
WHERE ts.approver_role_code = 'Approver2'
  AND dc.dept_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM dbo.approval_step2_departments existing
    WHERE existing.department_id = dc.dept_id
  );
GO

INSERT INTO dbo.approval_step2_department_approvers (department_id, user_id)
SELECT DISTINCT u.department_id, u.user_id
FROM GFCS_USERS.dbo.user_app_roles uar
JOIN GFCS_USERS.dbo.app_roles ar
  ON ar.role_id = uar.role_id
 AND ar.app_id = uar.app_id
JOIN GFCS_USERS.dbo.users u
  ON u.user_id = uar.user_id
WHERE ar.app_id = 3
  AND ar.role_code = 'Approver2'
  AND uar.status = 1
  AND (uar.valid_to IS NULL OR uar.valid_to > GETDATE())
  AND u.status = 1
  AND u.department_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM dbo.approval_step2_departments d
    WHERE d.department_id = u.department_id
      AND d.status = 'A'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM dbo.approval_step2_department_approvers existing
    WHERE existing.department_id = u.department_id
      AND existing.user_id = u.user_id
  );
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

  SELECT @template_id       = d.template_id,
         @requester_dept_id = u.department_id
  FROM [dbo].[ApprovalDocuments] d
  CROSS JOIN [GFCS_USERS].[dbo].[users] u
  WHERE d.Id = @doc_id
    AND u.user_id = @requester_user_id;

  IF @template_id IS NULL
  BEGIN
    RAISERROR('ไม่พบ template_id ใน doc_id=%d',16,1,@doc_id);
    RETURN;
  END

  IF EXISTS (
    SELECT 1
    FROM dbo.template_steps ts
    JOIN dbo.approval_step2_departments d
      ON d.department_id = @requester_dept_id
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
    JOIN GFCS_USERS.dbo.user_app_roles uar
      ON uar.user_id = u.user_id
     AND uar.app_id = 3
     AND uar.status = 1
     AND (uar.valid_to IS NULL OR uar.valid_to > GETDATE())
    JOIN GFCS_USERS.dbo.app_roles ar
      ON ar.role_id = uar.role_id
     AND ar.app_id = uar.app_id
     AND ar.role_code = 'Approver2'
    WHERE s2a.department_id = @requester_dept_id
      AND s2a.status = 'A'
  )
  BEGIN
    RAISERROR('Approver2 is enabled for this department but no active Approver2 user is configured.',16,1);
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
             WHERE s2d.department_id = @requester_dept_id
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
              WHERE s2d.department_id = @requester_dept_id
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
       AND EXISTS (
         SELECT 1
         FROM dbo.approval_step2_department_approvers s2a
         WHERE s2a.department_id = @requester_dept_id
           AND s2a.user_id = u.user_id
           AND s2a.status = 'A'
       )
     )
     OR
     (
       ts.approver_role_code <> 'Approver2'
       AND (
         (ts.step_no IN (1,2) AND u.department_id = @requester_dept_id)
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
      WHEN 'PENDING' THEN '▶ รออนุมัติ'
      WHEN 'WAITING' THEN '⏳ รอคิว'
      WHEN 'SKIPPED' THEN '⏭ ข้าม'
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

  SELECT @RequesterDeptId = u.department_id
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
         AND EXISTS (
           SELECT 1
           FROM dbo.approval_step2_department_approvers s2a
           WHERE s2a.department_id = @RequesterDeptId
             AND s2a.user_id = u.user_id
             AND s2a.status = 'A'
         )
       )
       OR
       (
         ss.approver_role <> 'Approver2'
         AND (
           ss.approver_role NOT IN ('Approver')
           OR u.department_id = @RequesterDeptId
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
