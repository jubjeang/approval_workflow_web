USE [approval_workflow];
GO

-- Add ApprovalDocMeta table for storing doc-type-specific metadata (e.g. NONCAP checkboxes)
IF OBJECT_ID('dbo.ApprovalDocMeta', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ApprovalDocMeta (
    DocId       INT           NOT NULL CONSTRAINT PK_ApprovalDocMeta PRIMARY KEY,
    NoncapMeta  NVARCHAR(MAX) NULL,
    ModifiedAt  DATETIME      NULL,
    CONSTRAINT FK_ApprovalDocMeta_Approval
      FOREIGN KEY (DocId) REFERENCES dbo.ApprovalDocuments(Id)
  );
END
GO

-- Upsert meta for a document
IF OBJECT_ID('dbo.sp_UpsertApprovalDocMeta', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_UpsertApprovalDocMeta AS SET NOCOUNT ON;');
GO
ALTER PROCEDURE dbo.sp_UpsertApprovalDocMeta
  @DocId      INT,
  @NoncapMeta NVARCHAR(MAX) = NULL
AS
BEGIN
  SET NOCOUNT ON;
  MERGE dbo.ApprovalDocMeta AS target
  USING (SELECT @DocId AS DocId) AS source ON target.DocId = source.DocId
  WHEN MATCHED THEN
    UPDATE SET NoncapMeta = @NoncapMeta, ModifiedAt = GETDATE()
  WHEN NOT MATCHED THEN
    INSERT (DocId, NoncapMeta, ModifiedAt)
    VALUES (@DocId, @NoncapMeta, GETDATE());
END;
GO

-- Get meta for a document
IF OBJECT_ID('dbo.sp_GetApprovalDocMeta', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_GetApprovalDocMeta AS SET NOCOUNT ON;');
GO
ALTER PROCEDURE dbo.sp_GetApprovalDocMeta
  @DocId INT
AS
BEGIN
  SET NOCOUNT ON;
  SELECT NoncapMeta FROM dbo.ApprovalDocMeta WHERE DocId = @DocId;
END;
GO
