USE [approval_workflow];
GO

IF OBJECT_ID('dbo.ApprovalSettings', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ApprovalSettings
  (
    setting_key NVARCHAR(100) NOT NULL CONSTRAINT PK_ApprovalSettings PRIMARY KEY,
    setting_value NVARCHAR(500) NOT NULL,
    description NVARCHAR(500) NULL,
    is_active BIT NOT NULL CONSTRAINT DF_ApprovalSettings_is_active DEFAULT (1),
    created_at DATETIME NOT NULL CONSTRAINT DF_ApprovalSettings_created_at DEFAULT (dbo.fn_BangkokNow()),
    updated_at DATETIME NULL
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.ApprovalSettings WHERE setting_key = 'APPROVAL_VAT_RATE')
BEGIN
  INSERT INTO dbo.ApprovalSettings (setting_key, setting_value, description)
  VALUES ('APPROVAL_VAT_RATE', '7.00', 'VAT percentage for approval documents. Change this value to update VAT without code changes.');
END;
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'SubTotalAmount') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD SubTotalAmount DECIMAL(18, 2) NULL;
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'VatRate') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD VatRate DECIMAL(9, 2) NULL;
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'VatAmount') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD VatAmount DECIMAL(18, 2) NULL;
GO

DECLARE @VatRate DECIMAL(9, 2);
SELECT @VatRate = ISNULL(TRY_CONVERT(DECIMAL(9, 2), setting_value), 7.00)
FROM dbo.ApprovalSettings
WHERE setting_key = 'APPROVAL_VAT_RATE'
  AND is_active = 1;

UPDATE d
SET
  SubTotalAmount = ISNULL(x.SubTotalAmount, 0),
  VatRate = @VatRate,
  VatAmount = ROUND(ISNULL(x.SubTotalAmount, 0) * @VatRate / 100, 2),
  Amount = ROUND(ISNULL(x.SubTotalAmount, 0) + (ISNULL(x.SubTotalAmount, 0) * @VatRate / 100), 2)
FROM dbo.ApprovalDocuments d
OUTER APPLY (
  SELECT SUM(ISNULL(i.Qty, 0) * ISNULL(i.Price, 0)) AS SubTotalAmount
  FROM dbo.ApprovalItems i
  WHERE i.ApprovalId = d.Id
    AND ISNULL(i.Status, 'A') = 'A'
) x
WHERE d.SubTotalAmount IS NULL
   OR d.VatRate IS NULL
   OR d.VatAmount IS NULL;
GO

IF OBJECT_ID('dbo.v_ApprovalList', 'V') IS NULL
  EXEC('CREATE VIEW dbo.v_ApprovalList AS SELECT 1 AS Id');
GO

ALTER VIEW dbo.v_ApprovalList
AS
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
  d.current_step
FROM dbo.ApprovalDocuments d
JOIN dbo.ApprovalDocTypes ad ON d.DocType = ad.Id
WHERE d.[Status] = 'A';
GO

ALTER PROCEDURE dbo.sp_SyncDocumentHeader
  @Id                  INT,
  @Amount              DECIMAL(18, 2) = NULL,
  @HasAmount           BIT            = 0,
  @SubTotalAmount      DECIMAL(18, 2) = NULL,
  @HasSubTotalAmount   BIT            = 0,
  @VatRate             DECIMAL(9, 2)  = NULL,
  @HasVatRate          BIT            = 0,
  @VatAmount           DECIMAL(18, 2) = NULL,
  @HasVatAmount        BIT            = 0,
  @RequesterId         INT            = NULL,
  @HasRequesterId      BIT            = 0,
  @TemplateId          INT            = NULL,
  @HasTemplateId       BIT            = 0,
  @DocStatus           NVARCHAR(50)   = NULL,
  @HasDocStatus        BIT            = 0,
  @ApproveStatus       NVARCHAR(255)  = NULL,
  @HasApproveStatus    BIT            = 0,
  @CurrentStep         INT            = NULL,
  @HasCurrentStep      BIT            = 0
AS
BEGIN
  SET NOCOUNT ON;

  UPDATE dbo.ApprovalDocuments SET
    Amount         = CASE WHEN @HasAmount         = 1 THEN @Amount         ELSE Amount         END,
    SubTotalAmount = CASE WHEN @HasSubTotalAmount = 1 THEN @SubTotalAmount ELSE SubTotalAmount END,
    VatRate        = CASE WHEN @HasVatRate        = 1 THEN @VatRate        ELSE VatRate        END,
    VatAmount      = CASE WHEN @HasVatAmount      = 1 THEN @VatAmount      ELSE VatAmount      END,
    requester_id   = CASE WHEN @HasRequesterId    = 1 THEN @RequesterId    ELSE requester_id   END,
    template_id    = CASE WHEN @HasTemplateId     = 1 THEN @TemplateId     ELSE template_id    END,
    DocStatus      = CASE WHEN @HasDocStatus      = 1 THEN @DocStatus      ELSE DocStatus      END,
    ApproveStatus  = CASE WHEN @HasApproveStatus  = 1 THEN @ApproveStatus  ELSE ApproveStatus  END,
    current_step   = CASE WHEN @HasCurrentStep    = 1 THEN @CurrentStep    ELSE current_step   END,
    updated_at     = dbo.fn_BangkokNow()
  WHERE Id = @Id;
END;
GO

ALTER PROCEDURE dbo.sp_GetApprovalList
  @Department NVARCHAR(100)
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
    req.username AS RequesterUsername,
    req.first_name + ' ' + req.last_name AS RequesterName
  FROM dbo.ApprovalDocuments d
  JOIN dbo.ApprovalDocTypes ad ON d.DocType = ad.Id
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  WHERE d.[Status] = 'A'
    AND (
      @Department IS NULL
      OR COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), '')) = @Department
    )
  ORDER BY d.CreateDate DESC, d.Id DESC;
END;
GO

ALTER PROCEDURE dbo.sp_GetDocumentWorkflowMeta
  @DocId INT
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @CurrentStepNo INT;

  SELECT @CurrentStepNo = MIN(step_no)
  FROM dbo.doc_approval_steps
  WHERE doc_id = @DocId
    AND status = 'PENDING';

  ;WITH pending_step AS (
    SELECT
      MIN(s.id) AS step_id,
      s.doc_id,
      s.step_no,
      MAX(s.step_name) AS step_name,
      MAX(s.approver_role) AS approver_role
    FROM dbo.doc_approval_steps s
    WHERE s.doc_id = @DocId
      AND s.status = 'PENDING'
      AND s.step_no = @CurrentStepNo
    GROUP BY s.doc_id, s.step_no, s.approver_role
  ),
  target_approvers AS (
    SELECT DISTINCT
      ps.step_id,
      ps.doc_id,
      ps.step_no,
      ps.step_name,
      ps.approver_role,
      u.user_id AS approver_id
    FROM pending_step ps
    JOIN dbo.ApprovalDocuments d ON d.Id = ps.doc_id
    JOIN GFCS_USERS.dbo.app_roles ar ON ar.app_id = 3 AND ar.role_code = ps.approver_role
    JOIN GFCS_USERS.dbo.user_app_roles uar
      ON uar.role_id = ar.role_id
     AND uar.app_id = ar.app_id
     AND uar.status = 1
     AND (uar.valid_to IS NULL OR uar.valid_to > dbo.fn_BangkokNow())
    JOIN GFCS_USERS.dbo.users u
      ON u.user_id = uar.user_id
     AND u.status = 1
     AND (
       ps.approver_role NOT IN ('Approver', 'Approver2')
       OR u.department_id = (SELECT req.department_id FROM GFCS_USERS.dbo.users req WHERE req.user_id = d.requester_id)
     )

    UNION

    SELECT DISTINCT
      ps.step_id,
      ps.doc_id,
      ps.step_no,
      ps.step_name,
      ps.approver_role,
      s.approver_id
    FROM pending_step ps
    JOIN dbo.doc_approval_steps s
      ON s.doc_id = ps.doc_id
     AND s.step_no = ps.step_no
     AND s.status = 'PENDING'
  )
  SELECT
    ta.step_id,
    ta.step_no,
    ta.step_name,
    ta.approver_id,
    u.username,
    u.email,
    u.first_name,
    u.last_name,
    d.DocNo,
    d.ProjectTitle,
    d.CreateDate,
    ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount,
    ISNULL(d.VatRate, 0) AS VatRate,
    ISNULL(d.VatAmount, 0) AS VatAmount,
    d.Amount,
    req.first_name + ' ' + req.last_name AS requester_name,
    dp.department AS requester_department,
    d.NotifyEmail
  FROM target_approvers ta
  JOIN dbo.ApprovalDocuments d ON d.Id = ta.doc_id
  LEFT JOIN GFCS_USERS.dbo.users u ON u.user_id = ta.approver_id
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  ORDER BY ta.step_no, ta.approver_id;
END;
GO

ALTER PROCEDURE dbo.sp_GetApprovalMailContext
  @DocId INT
AS
BEGIN
  SET NOCOUNT ON;

  SELECT TOP 1
    d.Id,
    d.DocNo,
    d.ProjectTitle,
    d.CreateDate,
    ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount,
    ISNULL(d.VatRate, 0) AS VatRate,
    ISNULL(d.VatAmount, 0) AS VatAmount,
    d.Amount,
    d.DocStatus,
    d.ApproveStatus,
    d.NotifyEmail,
    d.requester_id,
    req.username AS requester_username,
    req.email AS requester_email,
    req.first_name + ' ' + req.last_name AS requester_name,
    dp.department AS requester_department,
    act.action_id,
    act.action,
    act.remark,
    act.action_at,
    actor.username AS actor_username,
    actor.first_name + ' ' + actor.last_name AS actor_name,
    step.step_no,
    step.step_name,
    next_step.step_no AS next_step_no,
    next_step.step_name AS next_step_name
  FROM dbo.ApprovalDocuments d
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  OUTER APPLY (
    SELECT TOP 1 a.action_id, a.action, a.remark, a.action_at, a.actor_id, a.step_id
    FROM dbo.doc_approval_actions a
    WHERE a.doc_id = d.Id
    ORDER BY a.action_at DESC, a.action_id DESC
  ) act
  LEFT JOIN GFCS_USERS.dbo.users actor ON actor.user_id = act.actor_id
  LEFT JOIN dbo.doc_approval_steps step ON step.id = act.step_id
  OUTER APPLY (
    SELECT TOP 1 s.step_no, s.step_name
    FROM dbo.doc_approval_steps s
    WHERE s.doc_id = d.Id
      AND s.status = 'PENDING'
    ORDER BY s.step_no, s.id
  ) next_step
  WHERE d.Id = @DocId
    AND d.[Status] = 'A';
END;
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
      ROW_NUMBER() OVER (
        PARTITION BY d.Id, s.step_no
        ORDER BY CASE WHEN s.approver_id = @UserId THEN 0 ELSE 1 END, s.id
      ) AS rn
    FROM dbo.doc_approval_steps s
    JOIN dbo.ApprovalDocuments d ON d.Id = s.doc_id AND d.[Status] = 'A'
    JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
    OUTER APPLY (
      SELECT TOP 1 u.username, u.first_name, u.last_name, dp.department, dv.division_name
      FROM GFCS_USERS.dbo.users u
      LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = u.department_id
      LEFT JOIN GFCS_USERS.dbo.division dv ON dv.id = u.division_id
      WHERE u.user_id = d.requester_id
    ) req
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
            OR (SELECT u2.department_id FROM GFCS_USERS.dbo.users u2 WHERE u2.user_id = @UserId)
               = (SELECT u3.department_id FROM GFCS_USERS.dbo.users u3 WHERE u3.user_id = d.requester_id)
          )
        )
      )
  )
  SELECT
    Id, DocNo, DocType, ProjectTitle, SubTotalAmount, VatRate, VatAmount, Amount,
    DocStatus, ApproveStatus, RequestDate, CreateDate, StepId, StepNo, StepName,
    ApproverRole, RequesterUsername, RequesterName, RequesterDepartment, RequesterDivision
  FROM matched
  WHERE rn = 1
  ORDER BY CreateDate DESC, Id DESC;
END;
GO

ALTER PROCEDURE dbo.sp_GetApprovalHistoryForUser
  @UserId                  INT,
  @IncludeRequesterHistory BIT
AS
BEGIN
  SET NOCOUNT ON;

  WITH scoped_docs AS (
    SELECT DISTINCT d.Id
    FROM dbo.ApprovalDocuments d
    WHERE d.[Status] = 'A'
      AND (
        EXISTS (
          SELECT 1
          FROM dbo.doc_approval_actions a
          WHERE a.doc_id = d.Id
            AND a.actor_id = @UserId
        )
        OR (@IncludeRequesterHistory = 1 AND d.requester_id = @UserId)
      )
  )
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
    req.username AS RequesterUsername,
    req.first_name + ' ' + req.last_name AS RequesterName,
    COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
    latest.action AS LatestAction,
    latest.remark AS LatestRemark,
    latest.action_at AS LatestActionAt,
    latest.actor_id AS LatestActorId,
    latest.actor_username AS LatestActorUsername,
    latest.actor_name AS LatestActorName
  FROM scoped_docs sd
  JOIN dbo.ApprovalDocuments d ON d.Id = sd.Id
  JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  OUTER APPLY (
    SELECT TOP 1
      a.action,
      a.remark,
      a.action_at,
      a.actor_id,
      actor.username AS actor_username,
      actor.first_name + ' ' + actor.last_name AS actor_name
    FROM dbo.doc_approval_actions a
    LEFT JOIN GFCS_USERS.dbo.users actor ON actor.user_id = a.actor_id
    WHERE a.doc_id = d.Id
    ORDER BY a.action_at DESC, a.action_id DESC
  ) latest
  ORDER BY ISNULL(latest.action_at, d.CreateDate) DESC, d.Id DESC;
END;
GO

ALTER PROCEDURE dbo.sp_GetDocumentStatus
  @Id INT
AS
BEGIN
  SET NOCOUNT ON;

  SELECT TOP 1
    Id, DocNo, DocStatus, ApproveStatus, requester_id,
    ISNULL(SubTotalAmount, 0) AS SubTotalAmount,
    ISNULL(VatRate, 0) AS VatRate,
    ISNULL(VatAmount, 0) AS VatAmount,
    Amount
  FROM dbo.ApprovalDocuments
  WHERE Id = @Id
    AND [Status] = 'A';
END;
GO

ALTER PROCEDURE dbo.sp_GetDashboardOverview
  @UserId     INT,
  @Department NVARCHAR(100),
  @CanApprove BIT,
  @IsRequester BIT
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
    COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment
  INTO #requester_docs
  FROM dbo.ApprovalDocuments d
  JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
  WHERE d.[Status] = 'A'
    AND @IsRequester = 1
    AND (
      @Department IS NULL
      OR COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), '')) = @Department
    );

  ;WITH matched AS (
    SELECT
      d.Id, d.DocNo, ad.DocType, d.ProjectTitle, d.DocStatus, d.ApproveStatus,
      ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount, ISNULL(d.VatRate, 0) AS VatRate,
      ISNULL(d.VatAmount, 0) AS VatAmount, d.Amount, d.CreateDate, d.RequestDate,
      req.first_name + ' ' + req.last_name AS RequesterName,
      COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
      ROW_NUMBER() OVER (
        PARTITION BY d.Id, s.step_no
        ORDER BY CASE WHEN s.approver_id = @UserId THEN 0 ELSE 1 END, s.id
      ) AS rn
    FROM dbo.doc_approval_steps s
    JOIN dbo.ApprovalDocuments d ON d.Id = s.doc_id AND d.[Status] = 'A'
    JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
    LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
    LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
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
            OR (SELECT u2.department_id FROM GFCS_USERS.dbo.users u2 WHERE u2.user_id = @UserId)
               = (SELECT u3.department_id FROM GFCS_USERS.dbo.users u3 WHERE u3.user_id = d.requester_id)
          )
        )
      )
  )
  SELECT Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
         SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
         RequesterName, RequesterDepartment
  INTO #waiting_docs
  FROM matched
  WHERE rn = 1;

  SELECT
    d.Id, d.DocNo, ad.DocType, d.ProjectTitle, d.DocStatus, d.ApproveStatus,
    ISNULL(d.SubTotalAmount, 0) AS SubTotalAmount, ISNULL(d.VatRate, 0) AS VatRate,
    ISNULL(d.VatAmount, 0) AS VatAmount, d.Amount, d.CreateDate, d.RequestDate,
    req.first_name + ' ' + req.last_name AS RequesterName,
    COALESCE(NULLIF(LTRIM(RTRIM(dp.department)), ''), NULLIF(LTRIM(RTRIM(d.Department)), ''), '-') AS RequesterDepartment,
    a.action, a.action_at
  INTO #acted_docs
  FROM dbo.doc_approval_actions a
  JOIN dbo.ApprovalDocuments d ON d.Id = a.doc_id AND d.[Status] = 'A'
  JOIN dbo.ApprovalDocTypes ad ON ad.Id = d.DocType
  LEFT JOIN GFCS_USERS.dbo.users req ON req.user_id = d.requester_id
  LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = req.department_id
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
    RequesterName, RequesterDepartment, NULL AS Action, NULL AS ActionAt
  FROM #waiting_docs
  ORDER BY CreateDate DESC, Id DESC;

  SELECT TOP 6
    'request' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
    RequesterName, RequesterDepartment, NULL AS Action, NULL AS ActionAt
  FROM #requester_docs
  ORDER BY CreateDate DESC, Id DESC;

  SELECT TOP 6
    'acted' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    SubTotalAmount, VatRate, VatAmount, Amount, CreateDate, RequestDate,
    RequesterName, RequesterDepartment, action AS Action, action_at AS ActionAt
  FROM #acted_docs
  ORDER BY action_at DESC, Id DESC;
END;
GO
