USE [approval_workflow];
GO

IF OBJECT_ID('dbo.sp_ProcessApproval', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_ProcessApproval AS BEGIN SET NOCOUNT ON; END');
GO

ALTER PROCEDURE dbo.sp_ProcessApproval
  @doc_id     INT,
  @actor_id   INT,
  @step_id    INT = NULL,
  @action     VARCHAR(20),
  @remark     NVARCHAR(MAX) = NULL,
  @ip_address VARCHAR(45) = NULL
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @normalized_action VARCHAR(20) = UPPER(LTRIM(RTRIM(ISNULL(@action, ''))));

  IF @normalized_action NOT IN ('APPROVE', 'REJECT', 'RETURN')
  BEGIN
    RAISERROR('Unsupported action', 16, 1);
    RETURN;
  END

  IF @normalized_action IN ('REJECT', 'RETURN')
     AND NULLIF(LTRIM(RTRIM(ISNULL(@remark, ''))), '') IS NULL
  BEGIN
    RAISERROR('Remark is required for REJECT and RETURN', 16, 1);
    RETURN;
  END

  BEGIN TRANSACTION;

  BEGIN TRY
    DECLARE @current_step_no INT;
    DECLARE @current_step_id INT;
    DECLARE @next_step_no INT;
    DECLARE @next_step_name VARCHAR(255);
    DECLARE @actor_dept_id INT;
    DECLARE @actor_branch_id INT;
    DECLARE @requester_dept_id INT;
    DECLARE @requester_branch_id INT;

    SELECT
      @actor_dept_id = u.department_id,
      @actor_branch_id = ISNULL(u.branch_id, 0)
    FROM GFCS_USERS.dbo.users u
    WHERE u.user_id = @actor_id;

    SELECT
      @requester_dept_id = u.department_id,
      @requester_branch_id = ISNULL(u.branch_id, 0)
    FROM dbo.ApprovalDocuments d
    JOIN GFCS_USERS.dbo.users u
      ON u.user_id = d.requester_id
    WHERE d.Id = @doc_id;

    IF @step_id IS NOT NULL
    BEGIN
      SELECT @current_step_no = step_no
      FROM dbo.doc_approval_steps
      WHERE id = @step_id
        AND doc_id = @doc_id
        AND status = 'PENDING';
    END
    ELSE
    BEGIN
      SELECT @current_step_no = MIN(step_no)
      FROM dbo.doc_approval_steps
      WHERE doc_id = @doc_id
        AND status = 'PENDING';
    END

    IF @current_step_no IS NULL
    BEGIN
      RAISERROR('No pending approval step for this document', 16, 1);
      ROLLBACK;
      RETURN;
    END

    SELECT TOP 1
      @current_step_id = id
    FROM dbo.doc_approval_steps
    WHERE doc_id = @doc_id
      AND step_no = @current_step_no
      AND status = 'PENDING'
      AND (@step_id IS NULL OR id = @step_id)
      AND (
        approver_id = @actor_id
        OR (
          EXISTS (
            SELECT 1
            FROM GFCS_USERS.dbo.user_app_roles uar
            JOIN GFCS_USERS.dbo.app_roles ar
              ON ar.role_id = uar.role_id
             AND ar.app_id = uar.app_id
            WHERE uar.user_id = @actor_id
              AND ar.app_id = 3
              AND ar.role_code = approver_role
              AND uar.status = 1
              AND (uar.valid_to IS NULL OR uar.valid_to > GETDATE())
          )
          AND (
            approver_role NOT IN ('Approver', 'Approver2')
            OR (
              @actor_dept_id = @requester_dept_id
              AND ISNULL(@actor_branch_id, 0) = ISNULL(@requester_branch_id, 0)
            )
          )
        )
      )
    ORDER BY CASE WHEN approver_id = @actor_id THEN 0 ELSE 1 END, id;

    IF @current_step_id IS NULL
    BEGIN
      RAISERROR('You are not the active approver for this step', 16, 1);
      ROLLBACK;
      RETURN;
    END

    UPDATE dbo.doc_approval_steps
    SET approver_id = @actor_id
    WHERE id = @current_step_id
      AND approver_id <> @actor_id;

    INSERT INTO dbo.doc_approval_actions
      (doc_id, step_id, actor_id, action, remark, ip_address)
    VALUES
      (@doc_id, @current_step_id, @actor_id, @normalized_action, @remark, @ip_address);

    IF @normalized_action = 'REJECT'
    BEGIN
      UPDATE dbo.doc_approval_steps
      SET status = CASE
          WHEN id = @current_step_id THEN 'REJECTED'
          WHEN step_no = @current_step_no AND status = 'PENDING' THEN 'CANCELLED'
          WHEN status IN ('WAITING', 'PENDING') THEN 'CANCELLED'
          ELSE status
        END,
        updated_at = GETDATE()
      WHERE doc_id = @doc_id;

      UPDATE dbo.ApprovalDocuments
      SET DocStatus = 'Rejected',
          ApproveStatus = 'Rejected',
          current_step = NULL,
          updated_at = GETDATE()
      WHERE Id = @doc_id;

      COMMIT;
      SELECT 'REJECTED' AS result, NULL AS next_step, NULL AS next_step_name;
      RETURN;
    END

    IF @normalized_action = 'RETURN'
    BEGIN
      UPDATE dbo.doc_approval_steps
      SET status = CASE
          WHEN id = @current_step_id THEN 'RETURNED'
          WHEN step_no = @current_step_no AND status = 'PENDING' THEN 'CANCELLED'
          WHEN status IN ('WAITING', 'PENDING') THEN 'CANCELLED'
          ELSE status
        END,
        updated_at = GETDATE()
      WHERE doc_id = @doc_id;

      UPDATE dbo.ApprovalDocuments
      SET DocStatus = 'Draft',
          ApproveStatus = 'Returned',
          current_step = NULL,
          updated_at = GETDATE()
      WHERE Id = @doc_id;

      COMMIT;
      SELECT 'RETURNED' AS result, NULL AS next_step, NULL AS next_step_name;
      RETURN;
    END

    UPDATE dbo.doc_approval_steps
    SET status = CASE
        WHEN id = @current_step_id THEN 'APPROVED'
        WHEN step_no = @current_step_no AND status = 'PENDING' THEN 'SKIPPED'
        ELSE status
      END,
      updated_at = GETDATE()
    WHERE doc_id = @doc_id
      AND step_no = @current_step_no
      AND status = 'PENDING';

    SELECT @next_step_no = MIN(step_no)
    FROM dbo.doc_approval_steps
    WHERE doc_id = @doc_id
      AND status = 'WAITING'
      AND step_no > @current_step_no;

    IF @next_step_no IS NOT NULL
    BEGIN
      UPDATE dbo.doc_approval_steps
      SET status = 'PENDING',
          updated_at = GETDATE()
      WHERE doc_id = @doc_id
        AND step_no = @next_step_no
        AND status = 'WAITING';

      SELECT TOP 1 @next_step_name = step_name
      FROM dbo.doc_approval_steps
      WHERE doc_id = @doc_id
        AND step_no = @next_step_no
      ORDER BY id;

      UPDATE dbo.ApprovalDocuments
      SET DocStatus = 'Inprocess',
          ApproveStatus = 'Waiting for ' +
            CASE
              WHEN @next_step_name LIKE N'%Director%' THEN N'Director Approval'
              WHEN @next_step_name LIKE N'%CEO%' THEN N'CEO Approval'
              WHEN @next_step_name LIKE N'%CFO%' THEN N'CFO Approval'
              WHEN @next_step_name LIKE N'%Accounting%' THEN N'Accounting Manager Approval'
              WHEN @next_step_name LIKE N'%Purchasing%' THEN N'Purchasing Manager Approval'
              WHEN @next_step_name LIKE N'%Manager%' THEN N'Manager Approval'
              ELSE N'Approval'
            END,
          current_step = @next_step_no,
          updated_at = GETDATE()
      WHERE Id = @doc_id;

      COMMIT;
      SELECT 'NEXT_STEP' AS result, @next_step_no AS next_step, @next_step_name AS next_step_name;
      RETURN;
    END

    UPDATE dbo.ApprovalDocuments
    SET DocStatus = 'Approved',
        ApproveStatus = 'Approved',
        current_step = NULL,
        updated_at = GETDATE()
    WHERE Id = @doc_id;

    COMMIT;
    SELECT 'FULLY_APPROVED' AS result, NULL AS next_step, NULL AS next_step_name;
  END TRY
  BEGIN CATCH
    IF @@TRANCOUNT > 0
      ROLLBACK;
    THROW;
  END CATCH
END
GO
