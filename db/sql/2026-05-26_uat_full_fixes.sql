USE [approval_workflow];
GO

IF OBJECT_ID('dbo.fn_BangkokNow', 'FN') IS NULL
  EXEC('CREATE FUNCTION dbo.fn_BangkokNow() RETURNS DATETIME AS BEGIN RETURN GETDATE(); END');
GO

ALTER FUNCTION dbo.fn_BangkokNow()
RETURNS DATETIME
AS
BEGIN
  RETURN CONVERT(DATETIME, DATEADD(HOUR, 7, SYSUTCDATETIME()));
END;
GO

UPDATE dbo.ApprovalDocuments
SET ApproveStatus = CASE
    WHEN ApproveStatus LIKE N'%หัวหน้างาน%' THEN N'Waiting for Manager Approval'
    WHEN ApproveStatus LIKE N'%เลขานุการผู้อำนวยการ%' THEN N'Waiting for Director Secretary Approval'
    WHEN ApproveStatus LIKE N'%เลขานายใหญ่%' THEN N'Waiting for Director Secretary Approval'
    WHEN ApproveStatus LIKE N'%เลขานุการ%' THEN N'Waiting for Director Secretary Approval'
    WHEN ApproveStatus LIKE N'%ผู้จัดการบัญชี%' THEN N'Waiting for Accounting Manager Approval'
    WHEN ApproveStatus LIKE N'%ผู้จัดการจัดซื้อ%' THEN N'Waiting for Purchasing Manager Approval'
    WHEN ApproveStatus LIKE N'%ผู้อำนวยการ%' THEN N'Waiting for Director Approval'
    WHEN ApproveStatus LIKE N'%CEO%' THEN N'Waiting for CEO Approval'
    WHEN ApproveStatus LIKE N'%CFO%' THEN N'Waiting for CFO Approval'
    WHEN ApproveStatus LIKE N'%รอ%อนุมัติ%' THEN N'Waiting for Approval'
    WHEN UPPER(LTRIM(RTRIM(ApproveStatus))) IN (N'APPROVE', N'APPROVED') THEN N'Approved'
    WHEN UPPER(LTRIM(RTRIM(ApproveStatus))) IN (N'REJECT', N'REJECTED') THEN N'Rejected'
    WHEN UPPER(LTRIM(RTRIM(ApproveStatus))) IN (N'RETURN', N'RETURNED') THEN N'Returned'
    WHEN UPPER(LTRIM(RTRIM(ApproveStatus))) = N'DRAFT' THEN N'Draft'
    WHEN UPPER(LTRIM(RTRIM(ApproveStatus))) IN (N'INPROCESS', N'IN PROGRESS') THEN N'Inprocess'
    ELSE ApproveStatus
  END
WHERE [Status] = 'A'
  AND NULLIF(LTRIM(RTRIM(ApproveStatus)), '') IS NOT NULL;
GO

UPDATE dbo.doc_approval_steps
SET step_name = CASE
    WHEN step_name LIKE N'%หัวหน้างาน%' THEN N'Manager Approval'
    WHEN step_name LIKE N'%เลขานุการผู้อำนวยการ%' THEN N'Director Secretary Approval'
    WHEN step_name LIKE N'%เลขานายใหญ่%' THEN N'Director Secretary Approval'
    WHEN step_name LIKE N'%เลขานุการ%' THEN N'Director Secretary Approval'
    WHEN step_name LIKE N'%ผู้จัดการบัญชี%' THEN N'Accounting Manager Approval'
    WHEN step_name LIKE N'%ผู้จัดการจัดซื้อ%' THEN N'Purchasing Manager Approval'
    WHEN step_name LIKE N'%ผู้อำนวยการ%' THEN N'Director Approval'
    WHEN step_name LIKE N'%CEO%' THEN N'CEO Approval'
    WHEN step_name LIKE N'%CFO%' THEN N'CFO Approval'
    WHEN step_name LIKE N'%อนุมัติ%' THEN N'Approval'
    ELSE step_name
  END
WHERE step_name COLLATE Thai_CI_AS LIKE N'%[ก-๙]%';
GO

DECLARE @ProcName SYSNAME;
DECLARE @Sql NVARCHAR(MAX);

DECLARE proc_cursor CURSOR LOCAL FAST_FORWARD FOR
SELECT name
FROM sys.procedures
WHERE name IN (
  'sp_SyncDocumentHeader',
  'sp_ResetDocumentWorkflow',
  'sp_CreatePublicApprovalToken',
  'sp_MarkPublicTokenUsed',
  'sp_RevokePublicTokensForDoc',
  'sp_ProcessApproval',
  'sp_GetPublicApprovalDetail',
  'sp_GetPublicApprovalTokenContext',
  'sp_GetUserForApp',
  'sp_RemapDocumentApprovers'
);

OPEN proc_cursor;
FETCH NEXT FROM proc_cursor INTO @ProcName;
WHILE @@FETCH_STATUS = 0
BEGIN
  SELECT @Sql = OBJECT_DEFINITION(OBJECT_ID(QUOTENAME('dbo') + '.' + QUOTENAME(@ProcName)));
  IF @Sql IS NOT NULL AND @Sql LIKE '%GETDATE()%'
  BEGIN
    SET @Sql = REPLACE(@Sql, 'CREATE PROCEDURE', 'ALTER PROCEDURE');
    SET @Sql = REPLACE(@Sql, 'CREATE PROC', 'ALTER PROC');
    SET @Sql = REPLACE(@Sql, 'GETDATE()', 'dbo.fn_BangkokNow()');
    EXEC sp_executesql @Sql;
  END

  FETCH NEXT FROM proc_cursor INTO @ProcName;
END
CLOSE proc_cursor;
DEALLOCATE proc_cursor;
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
    d.Amount, d.CreateDate, d.RequestDate,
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
      d.Amount, d.CreateDate, d.RequestDate,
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
            JOIN GFCS_USERS.dbo.app_roles ar
              ON ar.role_id = uar.role_id AND ar.app_id = uar.app_id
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
    Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus, Amount,
    CreateDate, RequestDate, RequesterName, RequesterDepartment
  INTO #waiting_docs
  FROM matched
  WHERE rn = 1;

  SELECT
    d.Id, d.DocNo, ad.DocType, d.ProjectTitle, d.DocStatus, d.ApproveStatus,
    d.Amount, d.CreateDate, d.RequestDate,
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
    Amount, CreateDate, RequestDate, RequesterName, RequesterDepartment,
    NULL AS Action, NULL AS ActionAt
  FROM #waiting_docs
  ORDER BY CreateDate DESC, Id DESC;

  SELECT TOP 6
    'request' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    Amount, CreateDate, RequestDate, RequesterName, RequesterDepartment,
    NULL AS Action, NULL AS ActionAt
  FROM #requester_docs
  ORDER BY CreateDate DESC, Id DESC;

  SELECT TOP 6
    'acted' AS section, Id, DocNo, DocType, ProjectTitle, DocStatus, ApproveStatus,
    Amount, CreateDate, RequestDate, RequesterName, RequesterDepartment,
    action AS Action, action_at AS ActionAt
  FROM #acted_docs
  ORDER BY action_at DESC, Id DESC;
END
GO
