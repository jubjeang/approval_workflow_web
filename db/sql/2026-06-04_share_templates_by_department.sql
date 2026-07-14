SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

IF COL_LENGTH('dbo.ApprovalTemplates', 'Department') IS NULL
BEGIN
  ALTER TABLE dbo.ApprovalTemplates
    ADD Department NVARCHAR(150) NULL;
END
GO

UPDATE t
SET Department = d.department
FROM dbo.ApprovalTemplates t
JOIN GFCS_USERS.dbo.users u
  ON u.employee_id = t.CreatedBy
  OR u.username = t.CreatedBy
JOIN GFCS_USERS.dbo.department d
  ON d.id = u.department_id
WHERE NULLIF(LTRIM(RTRIM(t.Department)), '') IS NULL
  AND NULLIF(LTRIM(RTRIM(d.department)), '') IS NOT NULL;
GO

IF EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE name = 'UX_ApprovalTemplates_Name_DocType'
    AND object_id = OBJECT_ID('dbo.ApprovalTemplates')
)
BEGIN
  DROP INDEX UX_ApprovalTemplates_Name_DocType ON dbo.ApprovalTemplates;
END
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE name = 'IX_ApprovalTemplates_Department_DocType_Name'
    AND object_id = OBJECT_ID('dbo.ApprovalTemplates')
)
BEGIN
  CREATE INDEX IX_ApprovalTemplates_Department_DocType_Name
    ON dbo.ApprovalTemplates(Department, DocType, TemplateName);
END
GO

IF OBJECT_ID('dbo.v_ApprovalTemplates', 'V') IS NULL
  EXEC('CREATE VIEW dbo.v_ApprovalTemplates AS SELECT 1 AS TemplateId');
GO
ALTER VIEW dbo.v_ApprovalTemplates
AS
SELECT
  t.TemplateId,
  t.TemplateName,
  t.DocType AS DocTypeId,
  dt.DocType,
  t.Department,
  t.TemplateDescription,
  t.ProjectTitle,
  t.BankInfo,
  t.NotifyEmail,
  t.Remark,
  t.AttachmentRequirements,
  t.IsActive,
  COUNT(i.TemplateItemId) AS ItemCount,
  ISNULL(SUM(ISNULL(i.Qty, 0) * ISNULL(i.Price, 0)), 0) AS SubTotalAmount,
  t.CreatedBy,
  t.CreatedAt,
  t.ModifiedBy,
  t.ModifiedAt
FROM dbo.ApprovalTemplates t
JOIN dbo.ApprovalDocTypes dt
  ON dt.Id = t.DocType
LEFT JOIN dbo.ApprovalTemplateItems i
  ON i.TemplateId = t.TemplateId
GROUP BY
  t.TemplateId,
  t.TemplateName,
  t.DocType,
  dt.DocType,
  t.Department,
  t.TemplateDescription,
  t.ProjectTitle,
  t.BankInfo,
  t.NotifyEmail,
  t.Remark,
  t.AttachmentRequirements,
  t.IsActive,
  t.CreatedBy,
  t.CreatedAt,
  t.ModifiedBy,
  t.ModifiedAt;
GO

ALTER PROCEDURE dbo.sp_GetApprovalTemplates
  @DocType INT = NULL,
  @IncludeInactive BIT = 0,
  @Department NVARCHAR(150) = NULL
AS
BEGIN
  SET NOCOUNT ON;

  SELECT
    TemplateId,
    TemplateName,
    DocTypeId,
    DocType,
    Department,
    TemplateDescription,
    ProjectTitle,
    BankInfo,
    NotifyEmail,
    Remark,
    AttachmentRequirements,
    IsActive,
    ItemCount,
    SubTotalAmount,
    CreatedBy,
    CreatedAt,
    ModifiedBy,
    ModifiedAt
  FROM dbo.v_ApprovalTemplates
  WHERE (@DocType IS NULL OR DocTypeId = @DocType)
    AND (@IncludeInactive = 1 OR IsActive = 1)
    AND (
      @Department IS NULL
      OR ISNULL(NULLIF(LTRIM(RTRIM(Department)), ''), '') = ISNULL(NULLIF(LTRIM(RTRIM(@Department)), ''), '')
    )
  ORDER BY IsActive DESC, Department, DocType, TemplateName;
END
GO

ALTER PROCEDURE dbo.sp_GetApprovalTemplateDetail
  @TemplateId INT
AS
BEGIN
  SET NOCOUNT ON;

  SELECT TOP 1
    TemplateId,
    TemplateName,
    DocTypeId,
    DocType,
    Department,
    TemplateDescription,
    ProjectTitle,
    BankInfo,
    NotifyEmail,
    Remark,
    AttachmentRequirements,
    IsActive,
    ItemCount,
    SubTotalAmount,
    CreatedBy,
    CreatedAt,
    ModifiedBy,
    ModifiedAt
  FROM dbo.v_ApprovalTemplates
  WHERE TemplateId = @TemplateId;

  SELECT
    TemplateItemId,
    TemplateId,
    ItemNo,
    ItemDescription,
    Qty,
    Price,
    Unit
  FROM dbo.ApprovalTemplateItems
  WHERE TemplateId = @TemplateId
  ORDER BY ItemNo, TemplateItemId;
END
GO

ALTER PROCEDURE dbo.sp_SaveApprovalTemplate
  @TemplateId INT = NULL,
  @TemplateName NVARCHAR(150),
  @DocType INT,
  @Department NVARCHAR(150) = NULL,
  @TemplateDescription NVARCHAR(500) = NULL,
  @ProjectTitle NVARCHAR(500) = NULL,
  @BankInfo NVARCHAR(300) = NULL,
  @NotifyEmail NVARCHAR(200) = NULL,
  @Remark NVARCHAR(500) = NULL,
  @AttachmentRequirements NVARCHAR(MAX) = NULL,
  @IsActive BIT = 1,
  @Actor NVARCHAR(100) = NULL,
  @Items XML = NULL
AS
BEGIN
  SET NOCOUNT ON;
  SET XACT_ABORT ON;

  IF NULLIF(LTRIM(RTRIM(@TemplateName)), '') IS NULL
  BEGIN
    RAISERROR('TemplateName is required', 16, 1);
    RETURN;
  END

  IF NOT EXISTS (SELECT 1 FROM dbo.ApprovalDocTypes WHERE Id = @DocType)
  BEGIN
    RAISERROR('Invalid DocType', 16, 1);
    RETURN;
  END

  IF EXISTS (
    SELECT 1
    FROM dbo.ApprovalTemplates
    WHERE DocType = @DocType
      AND TemplateName = LTRIM(RTRIM(@TemplateName))
      AND ISNULL(NULLIF(LTRIM(RTRIM(Department)), ''), '') = ISNULL(NULLIF(LTRIM(RTRIM(@Department)), ''), '')
      AND TemplateId <> ISNULL(@TemplateId, 0)
  )
  BEGIN
    RAISERROR('Template name already exists for this department and document type', 16, 1);
    RETURN;
  END

  BEGIN TRANSACTION;

  IF @TemplateId IS NULL OR @TemplateId = 0
  BEGIN
    INSERT INTO dbo.ApprovalTemplates
    (
      TemplateName,
      DocType,
      Department,
      TemplateDescription,
      ProjectTitle,
      BankInfo,
      NotifyEmail,
      Remark,
      AttachmentRequirements,
      IsActive,
      CreatedBy
    )
    VALUES
    (
      LTRIM(RTRIM(@TemplateName)),
      @DocType,
      NULLIF(LTRIM(RTRIM(@Department)), ''),
      @TemplateDescription,
      @ProjectTitle,
      @BankInfo,
      @NotifyEmail,
      @Remark,
      @AttachmentRequirements,
      ISNULL(@IsActive, 1),
      @Actor
    );

    SET @TemplateId = SCOPE_IDENTITY();
  END
  ELSE
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.ApprovalTemplates WHERE TemplateId = @TemplateId)
    BEGIN
      ROLLBACK TRANSACTION;
      RAISERROR('Template not found', 16, 1);
      RETURN;
    END

    UPDATE dbo.ApprovalTemplates
    SET
      TemplateName = LTRIM(RTRIM(@TemplateName)),
      DocType = @DocType,
      Department = NULLIF(LTRIM(RTRIM(@Department)), ''),
      TemplateDescription = @TemplateDescription,
      ProjectTitle = @ProjectTitle,
      BankInfo = @BankInfo,
      NotifyEmail = @NotifyEmail,
      Remark = @Remark,
      AttachmentRequirements = @AttachmentRequirements,
      IsActive = ISNULL(@IsActive, 1),
      ModifiedBy = @Actor,
      ModifiedAt = GETDATE()
    WHERE TemplateId = @TemplateId;

    DELETE FROM dbo.ApprovalTemplateItems
    WHERE TemplateId = @TemplateId;
  END

  IF @Items IS NOT NULL
  BEGIN
    INSERT INTO dbo.ApprovalTemplateItems
    (
      TemplateId,
      ItemNo,
      ItemDescription,
      Qty,
      Price,
      Unit
    )
    SELECT
      @TemplateId,
      ROW_NUMBER() OVER (ORDER BY (SELECT 1)),
      NULLIF(T.C.value('(ItemDescription/text())[1]', 'NVARCHAR(300)'), ''),
      ISNULL(TRY_CONVERT(DECIMAL(18, 2), NULLIF(T.C.value('(Qty/text())[1]', 'NVARCHAR(50)'), '')), 1),
      ISNULL(TRY_CONVERT(DECIMAL(18, 2), NULLIF(T.C.value('(Price/text())[1]', 'NVARCHAR(50)'), '')), 0),
      NULLIF(T.C.value('(Unit/text())[1]', 'NVARCHAR(50)'), '')
    FROM @Items.nodes('/Items/Item') T(C)
    WHERE NULLIF(T.C.value('(ItemDescription/text())[1]', 'NVARCHAR(300)'), '') IS NOT NULL;
  END

  COMMIT TRANSACTION;

  EXEC dbo.sp_GetApprovalTemplateDetail @TemplateId = @TemplateId;
END
GO
