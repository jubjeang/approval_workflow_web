USE [approval_workflow];
GO

-- ============================================================
-- Fix ApproveStatus: convert Thai status values to English
-- ============================================================

-- 1. Update ApprovalDocuments.ApproveStatus (Thai → English)
UPDATE dbo.ApprovalDocuments
SET ApproveStatus = CASE
    WHEN ApproveStatus LIKE N'%หัวหน้างาน%' THEN N'Waiting for Manager Approval'
    WHEN ApproveStatus LIKE N'%เลขานุการผู้อำนวยการ%' THEN N'Waiting for Director Secretary Approval'
    WHEN ApproveStatus LIKE N'%เลขานายใหญ่%' THEN N'Waiting for Director Secretary Approval'
    WHEN ApproveStatus LIKE N'%เลขานุการ%' THEN N'Waiting for Director Secretary Approval'
    WHEN ApproveStatus LIKE N'%ผู้จัดการบัญชี%' THEN N'Waiting for Accounting Manager Approval'
    WHEN ApproveStatus LIKE N'%ผู้จัดการจัดซื้อ%' THEN N'Waiting for Purchasing Manager Approval'
    WHEN ApproveStatus LIKE N'%ผู้อำนวยการ%' THEN N'Waiting for Director Approval'
    WHEN ApproveStatus LIKE N'%CEO%อนุมัติ%' THEN N'Waiting for CEO Approval'
    WHEN ApproveStatus LIKE N'%CFO%อนุมัติ%' THEN N'Waiting for CFO Approval'
    WHEN ApproveStatus LIKE N'%Director%อนุมัติ%' THEN N'Waiting for Director Approval'
    WHEN ApproveStatus LIKE N'%รอ%อนุมัติ%' THEN N'Waiting for Approval'
    WHEN ApproveStatus LIKE N'%อนุมัติแล้ว%' THEN N'Approved'
    WHEN LOWER(LTRIM(RTRIM(ApproveStatus))) = N'approved' THEN N'Approved'
    WHEN LOWER(LTRIM(RTRIM(ApproveStatus))) = N'rejected' THEN N'Rejected'
    WHEN LOWER(LTRIM(RTRIM(ApproveStatus))) = N'returned' THEN N'Returned'
    WHEN LOWER(LTRIM(RTRIM(ApproveStatus))) = N'draft' THEN N'Draft'
    WHEN LOWER(LTRIM(RTRIM(ApproveStatus))) = N'inprocess' THEN N'Inprocess'
    ELSE ApproveStatus
END
WHERE [Status] = 'A'
  AND ApproveStatus COLLATE Thai_CI_AS LIKE N'%[ก-๙]%';
GO

-- 2. Update doc_approval_steps.step_name (Thai → English)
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
    WHEN step_name LIKE N'%Director%' THEN N'Director Approval'
    WHEN step_name LIKE N'%อนุมัติ%' THEN N'Approval'
    ELSE step_name
END
WHERE step_name COLLATE Thai_CI_AS LIKE N'%[ก-๙]%';
GO

-- 3. Update template_steps.step_name (Thai → English) if table exists
IF OBJECT_ID('dbo.template_steps', 'U') IS NOT NULL
BEGIN
    UPDATE dbo.template_steps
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
        WHEN step_name LIKE N'%Director%' THEN N'Director Approval'
        WHEN step_name LIKE N'%อนุมัติ%' THEN N'Approval'
        ELSE step_name
    END
    WHERE step_name COLLATE Thai_CI_AS LIKE N'%[ก-๙]%';
END
GO
