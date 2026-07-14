USE [approval_workflow];
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'File1') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD File1 NVARCHAR(500) NULL;
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'File2') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD File2 NVARCHAR(500) NULL;
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'File3') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD File3 NVARCHAR(500) NULL;
GO

IF COL_LENGTH('dbo.ApprovalDocuments', 'File4') IS NULL
  ALTER TABLE dbo.ApprovalDocuments ADD File4 NVARCHAR(500) NULL;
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
  d.current_step,
  d.File1,
  d.File2,
  d.File3,
  d.File4
FROM dbo.ApprovalDocuments d
JOIN dbo.ApprovalDocTypes ad ON d.DocType = ad.Id
WHERE d.[Status] = 'A';
GO
