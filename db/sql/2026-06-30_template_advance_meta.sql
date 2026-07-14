SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- Add AdvanceMeta column to ApprovalTemplates (stores DAR fields, noncap checkboxes, etc.)
IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('dbo.ApprovalTemplates') AND name = 'AdvanceMeta'
)
BEGIN
  ALTER TABLE dbo.ApprovalTemplates ADD AdvanceMeta NVARCHAR(MAX) NULL;
END
GO

-- Update v_ApprovalTemplates view to expose AdvanceMeta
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
  t.AdvanceMeta,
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
  t.AdvanceMeta,
  t.IsActive,
  t.CreatedBy,
  t.CreatedAt,
  t.ModifiedBy,
  t.ModifiedAt;
GO

-- Update sp_GetApprovalTemplateDetail to return AdvanceMeta
IF OBJECT_ID('dbo.sp_GetApprovalTemplateDetail', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_GetApprovalTemplateDetail AS BEGIN SET NOCOUNT ON; END');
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
    AdvanceMeta,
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

-- Update sp_SaveApprovalTemplate to accept and persist AdvanceMeta
IF OBJECT_ID('dbo.sp_SaveApprovalTemplate', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_SaveApprovalTemplate AS BEGIN SET NOCOUNT ON; END');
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
  @AdvanceMeta NVARCHAR(MAX) = NULL,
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
      AdvanceMeta,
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
      @AdvanceMeta,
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
      AdvanceMeta = @AdvanceMeta,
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
