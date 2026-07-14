SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID('dbo.ApprovalTemplateItems', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ApprovalTemplateItems
  (
    TemplateItemId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ApprovalTemplateItems PRIMARY KEY,
    TemplateId INT NOT NULL,
    ItemNo INT NOT NULL,
    ItemDescription NVARCHAR(300) NOT NULL,
    Qty DECIMAL(18, 2) NOT NULL CONSTRAINT DF_ApprovalTemplateItems_Qty DEFAULT (1),
    Price DECIMAL(18, 2) NOT NULL CONSTRAINT DF_ApprovalTemplateItems_Price DEFAULT (0),
    Unit NVARCHAR(50) NULL,
    CreatedAt DATETIME NOT NULL CONSTRAINT DF_ApprovalTemplateItems_CreatedAt DEFAULT (GETDATE()),
    ModifiedAt DATETIME NULL
  );
END
GO

IF OBJECT_ID('dbo.ApprovalTemplates', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ApprovalTemplates
  (
    TemplateId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ApprovalTemplates PRIMARY KEY,
    TemplateName NVARCHAR(150) NOT NULL,
    DocType INT NOT NULL,
    TemplateDescription NVARCHAR(500) NULL,
    ProjectTitle NVARCHAR(500) NULL,
    BankInfo NVARCHAR(300) NULL,
    NotifyEmail NVARCHAR(200) NULL,
    Remark NVARCHAR(500) NULL,
    AttachmentRequirements NVARCHAR(MAX) NULL,
    IsActive BIT NOT NULL CONSTRAINT DF_ApprovalTemplates_IsActive DEFAULT (1),
    CreatedBy NVARCHAR(100) NULL,
    CreatedAt DATETIME NOT NULL CONSTRAINT DF_ApprovalTemplates_CreatedAt DEFAULT (GETDATE()),
    ModifiedBy NVARCHAR(100) NULL,
    ModifiedAt DATETIME NULL
  );
END
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.foreign_keys
  WHERE name = 'FK_ApprovalTemplateItems_ApprovalTemplates'
)
BEGIN
  ALTER TABLE dbo.ApprovalTemplateItems
  ADD CONSTRAINT FK_ApprovalTemplateItems_ApprovalTemplates
    FOREIGN KEY (TemplateId) REFERENCES dbo.ApprovalTemplates(TemplateId);
END
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE name = 'UX_ApprovalTemplates_Name_DocType'
    AND object_id = OBJECT_ID('dbo.ApprovalTemplates')
)
BEGIN
  CREATE UNIQUE INDEX UX_ApprovalTemplates_Name_DocType
    ON dbo.ApprovalTemplates(DocType, TemplateName);
END
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE name = 'IX_ApprovalTemplateItems_TemplateId_ItemNo'
    AND object_id = OBJECT_ID('dbo.ApprovalTemplateItems')
)
BEGIN
  CREATE INDEX IX_ApprovalTemplateItems_TemplateId_ItemNo
    ON dbo.ApprovalTemplateItems(TemplateId, ItemNo);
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

IF OBJECT_ID('dbo.sp_GetApprovalTemplates', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_GetApprovalTemplates AS BEGIN SET NOCOUNT ON; END');
GO
ALTER PROCEDURE dbo.sp_GetApprovalTemplates
  @DocType INT = NULL,
  @IncludeInactive BIT = 0
AS
BEGIN
  SET NOCOUNT ON;

  SELECT
    TemplateId,
    TemplateName,
    DocTypeId,
    DocType,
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
  ORDER BY IsActive DESC, DocType, TemplateName;
END
GO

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

IF OBJECT_ID('dbo.sp_SaveApprovalTemplate', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_SaveApprovalTemplate AS BEGIN SET NOCOUNT ON; END');
GO
ALTER PROCEDURE dbo.sp_SaveApprovalTemplate
  @TemplateId INT = NULL,
  @TemplateName NVARCHAR(150),
  @DocType INT,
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

  BEGIN TRANSACTION;

  IF @TemplateId IS NULL OR @TemplateId = 0
  BEGIN
    INSERT INTO dbo.ApprovalTemplates
    (
      TemplateName,
      DocType,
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

IF OBJECT_ID('dbo.sp_SetApprovalTemplateStatus', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_SetApprovalTemplateStatus AS BEGIN SET NOCOUNT ON; END');
GO
ALTER PROCEDURE dbo.sp_SetApprovalTemplateStatus
  @TemplateId INT,
  @IsActive BIT,
  @Actor NVARCHAR(100) = NULL
AS
BEGIN
  SET NOCOUNT ON;

  UPDATE dbo.ApprovalTemplates
  SET
    IsActive = @IsActive,
    ModifiedBy = @Actor,
    ModifiedAt = GETDATE()
  WHERE TemplateId = @TemplateId;

  IF @@ROWCOUNT = 0
  BEGIN
    RAISERROR('Template not found', 16, 1);
    RETURN;
  END

  EXEC dbo.sp_GetApprovalTemplateDetail @TemplateId = @TemplateId;
END
GO
