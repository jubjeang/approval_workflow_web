USE [approval_workflow];
GO

-- Add AdvanceMeta column to existing ApprovalDocMeta table
IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('dbo.ApprovalDocMeta') AND name = 'AdvanceMeta'
)
BEGIN
  ALTER TABLE dbo.ApprovalDocMeta ADD AdvanceMeta NVARCHAR(MAX) NULL;
END
GO

-- Update sp_UpsertApprovalDocMeta to handle AdvanceMeta
ALTER PROCEDURE dbo.sp_UpsertApprovalDocMeta
  @DocId      INT,
  @NoncapMeta NVARCHAR(MAX) = NULL,
  @AdvanceMeta NVARCHAR(MAX) = NULL
AS
BEGIN
  SET NOCOUNT ON;
  MERGE dbo.ApprovalDocMeta AS target
  USING (SELECT @DocId AS DocId) AS source ON target.DocId = source.DocId
  WHEN MATCHED THEN
    UPDATE SET
      NoncapMeta  = COALESCE(@NoncapMeta,  target.NoncapMeta),
      AdvanceMeta = COALESCE(@AdvanceMeta, target.AdvanceMeta),
      ModifiedAt  = GETDATE()
  WHEN NOT MATCHED THEN
    INSERT (DocId, NoncapMeta, AdvanceMeta, ModifiedAt)
    VALUES (@DocId, @NoncapMeta, @AdvanceMeta, GETDATE());
END;
GO

-- Update sp_GetApprovalDocMeta to return both columns
ALTER PROCEDURE dbo.sp_GetApprovalDocMeta
  @DocId INT
AS
BEGIN
  SET NOCOUNT ON;
  SELECT NoncapMeta, AdvanceMeta FROM dbo.ApprovalDocMeta WHERE DocId = @DocId;
END;
GO
