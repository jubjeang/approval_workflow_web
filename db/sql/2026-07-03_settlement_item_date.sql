USE [approval_workflow];
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

ALTER PROCEDURE dbo.sp_AddApprovalItem
    @ApprovalId      INT,
    @ItemDescription NVARCHAR(300) = NULL,
    @Qty             INT           = 0,
    @Price           DECIMAL(18,2) = 0,
    @Unit            NVARCHAR(50)  = '',
    @CreateBy        NVARCHAR(100) = NULL,
    @ItemDate        DATE          = NULL,
    @VatAmount       DECIMAL(18,2) = NULL,
    @WHT             DECIMAL(18,2) = NULL,
    @HasVat          BIT           = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.ApprovalItems
        (ApprovalId, ItemDescription, Qty, Price, Unit, ItemDate, VatAmount, WHT, HasVat, CreateBy, CreateDate, Status)
    VALUES
        (@ApprovalId, @ItemDescription, @Qty, @Price, @Unit,
         @ItemDate, @VatAmount, @WHT, @HasVat, @CreateBy, dbo.fn_BangkokNow(), 'A');
END
GO

ALTER PROCEDURE dbo.sp_GetApprovalWorkflowDetail
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        d.*,
        ad.DocType AS DocTypeName,
        req.username AS RequesterUsername,
        req.first_name + ' ' + req.last_name AS RequesterName,
        req.email AS RequesterEmail,
        req.department AS RequesterDepartment,
        req.division_name AS RequesterDivision
    FROM dbo.ApprovalDocuments d
    JOIN dbo.ApprovalDocTypes ad
      ON ad.Id = d.DocType
    OUTER APPLY (
        SELECT TOP 1
            u.username,
            u.first_name,
            u.last_name,
            u.email,
            dp.department,
            dv.division_name
        FROM GFCS_USERS.dbo.users u
        LEFT JOIN GFCS_USERS.dbo.department dp ON dp.id = u.department_id
        LEFT JOIN GFCS_USERS.dbo.division dv ON dv.id = u.division_id
        WHERE u.user_id = d.requester_id
    ) req
    WHERE d.Id = @Id
      AND d.[Status] = 'A';

    SELECT
        i.Id,
        i.ApprovalId,
        i.ItemDescription,
        i.Qty,
        i.Price,
        i.Unit,
        i.Amount,
        i.ItemDate,
        ISNULL(i.VatAmount, 0) AS VatAmount,
        ISNULL(i.WHT, 0)       AS WHT,
        ISNULL(i.HasVat, 0)    AS HasVat,
        i.CreateBy,
        i.CreateDate,
        i.ModifyBy,
        i.ModifyDate,
        i.Status
    FROM dbo.ApprovalItems i
    WHERE i.ApprovalId = @Id
      AND ISNULL(i.Status, 'A') = 'A'
    ORDER BY i.Id ASC;

    SELECT
        s.id,
        s.doc_id,
        s.step_no,
        s.step_name,
        s.approver_id,
        s.approver_role,
        s.status,
        s.due_date,
        s.approval_type,
        s.updated_at,
        u.username AS ApproverUsername,
        u.first_name + ' ' + u.last_name AS ApproverName
    FROM dbo.doc_approval_steps s
    LEFT JOIN GFCS_USERS.dbo.users u
      ON u.user_id = s.approver_id
    WHERE s.doc_id = @Id
    ORDER BY s.step_no, s.approver_id;

    SELECT
        a.action_id,
        a.doc_id,
        a.step_id,
        a.actor_id,
        a.action,
        a.remark,
        a.ip_address,
        a.action_at,
        u.username AS ActorUsername,
        u.first_name + ' ' + u.last_name AS ActorName
    FROM dbo.doc_approval_actions a
    LEFT JOIN GFCS_USERS.dbo.users u
      ON u.user_id = a.actor_id
    WHERE a.doc_id = @Id
    ORDER BY a.action_at ASC, a.action_id ASC;
END
GO

ALTER PROCEDURE dbo.sp_UpdateApprovalFull
    @Id             INT,
    @DocNo          NVARCHAR(20),
    @DocType        INT,
    @Country        NVARCHAR(100),
    @Company        NVARCHAR(100),
    @BusinessUnit   NVARCHAR(100),
    @Department     NVARCHAR(100),
    @ProjectTitle   NVARCHAR(500),
    @RequestDate    DATE,
    @BankInfo       NVARCHAR(300),
    @NotifyEmail    NVARCHAR(200),
    @Remark         NVARCHAR(500)  = NULL,
    @File1          NVARCHAR(500)  = NULL,
    @File2          NVARCHAR(500)  = NULL,
    @File3          NVARCHAR(500)  = NULL,
    @File4          NVARCHAR(500)  = NULL,
    @DocStatus      NVARCHAR(50),
    @ApproveStatus  NVARCHAR(100),
    @ModifyBy       NVARCHAR(100),
    @Items          XML
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.ApprovalDocuments SET
        DocNo         = @DocNo,
        DocType       = @DocType,
        Country       = @Country,
        Company       = @Company,
        BusinessUnit  = @BusinessUnit,
        Department    = @Department,
        ProjectTitle  = @ProjectTitle,
        RequestDate   = @RequestDate,
        BankInfo      = @BankInfo,
        NotifyEmail   = @NotifyEmail,
        Remark        = @Remark,
        File1         = @File1,
        File2         = @File2,
        File3         = @File3,
        File4         = @File4,
        DocStatus     = @DocStatus,
        ApproveStatus = @ApproveStatus,
        ModifyBy      = @ModifyBy,
        ModifyDate    = dbo.fn_BangkokNow()
    WHERE Id = @Id AND [Status] = 'A';

    DELETE FROM dbo.ApprovalItems WHERE ApprovalId = @Id;

    INSERT INTO dbo.ApprovalItems
        (ApprovalId, ItemDescription, Qty, Price, Unit, ItemDate, VatAmount, WHT, HasVat, CreateBy, CreateDate, Status)
    SELECT
        @Id,
        p.ItemDescription,
        p.Qty,
        p.Price,
        p.Unit,
        p.ItemDate,
        p.VatAmount,
        p.WHT,
        p.HasVat,
        @ModifyBy,
        dbo.fn_BangkokNow(),
        'A'
    FROM @Items.nodes('/Items/Item') AS T(x)
    CROSS APPLY (
        SELECT
            x.value('(ItemDescription)[1]', 'NVARCHAR(300)')  AS ItemDescription,
            ISNULL(x.value('(Qty)[1]',   'INT'),           0) AS Qty,
            ISNULL(x.value('(Price)[1]', 'DECIMAL(18,2)'), 0) AS Price,
            ISNULL(x.value('(Unit)[1]',  'NVARCHAR(50)'),  '') AS Unit,
            TRY_CAST(NULLIF(x.value('(ItemDate)[1]',  'NVARCHAR(10)'), '') AS DATE)           AS ItemDate,
            TRY_CAST(NULLIF(x.value('(VatAmount)[1]', 'NVARCHAR(20)'), '') AS DECIMAL(18,2))  AS VatAmount,
            TRY_CAST(NULLIF(x.value('(WHT)[1]',       'NVARCHAR(20)'), '') AS DECIMAL(18,2))  AS WHT,
            TRY_CAST(NULLIF(x.value('(HasVat)[1]',    'NVARCHAR(5)'),  '') AS BIT)            AS HasVat
    ) p;
END
GO
