USE [approval_workflow];
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID('dbo.ApplicationLogs', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ApplicationLogs
  (
    LogId BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ApplicationLogs PRIMARY KEY,
    LogAt DATETIME2(3) NOT NULL CONSTRAINT DF_ApplicationLogs_LogAt DEFAULT SYSUTCDATETIME(),
    Source NVARCHAR(30) NOT NULL,
    [Level] NVARCHAR(20) NOT NULL,
    EventType NVARCHAR(80) NULL,
    AppArea NVARCHAR(80) NULL,
    Route NVARCHAR(500) NULL,
    Method NVARCHAR(10) NULL,
    StatusCode INT NULL,
    DurationMs INT NULL,
    UserId INT NULL,
    Username NVARCHAR(100) NULL,
    EmployeeId NVARCHAR(100) NULL,
    SessionId NVARCHAR(100) NULL,
    IpAddress VARCHAR(45) NULL,
    UserAgent NVARCHAR(500) NULL,
    CorrelationId UNIQUEIDENTIFIER NULL,
    [Message] NVARCHAR(1000) NULL,
    Details NVARCHAR(MAX) NULL,
    StackTrace NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2(3) NOT NULL CONSTRAINT DF_ApplicationLogs_CreatedAt DEFAULT SYSUTCDATETIME()
  );
END
GO

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
  WHERE name = 'IX_ApplicationLogs_LogAt_Level'
    AND object_id = OBJECT_ID('dbo.ApplicationLogs')
)
BEGIN
  CREATE INDEX IX_ApplicationLogs_LogAt_Level
    ON dbo.ApplicationLogs(LogAt DESC, [Level], Source)
    INCLUDE (EventType, Route, StatusCode, UserId, Username);
END
GO

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
  WHERE name = 'IX_ApplicationLogs_CorrelationId'
    AND object_id = OBJECT_ID('dbo.ApplicationLogs')
)
BEGIN
  CREATE INDEX IX_ApplicationLogs_CorrelationId
    ON dbo.ApplicationLogs(CorrelationId)
    WHERE CorrelationId IS NOT NULL;
END
GO

IF OBJECT_ID('dbo.v_ApplicationLogs', 'V') IS NULL
  EXEC('CREATE VIEW dbo.v_ApplicationLogs AS SELECT 1 AS LogId');
GO

ALTER VIEW dbo.v_ApplicationLogs
AS
SELECT
  LogId,
  LogAt,
  Source,
  [Level],
  EventType,
  AppArea,
  Route,
  Method,
  StatusCode,
  DurationMs,
  UserId,
  Username,
  EmployeeId,
  SessionId,
  IpAddress,
  UserAgent,
  CorrelationId,
  [Message],
  Details,
  StackTrace,
  CreatedAt
FROM dbo.ApplicationLogs;
GO

IF OBJECT_ID('dbo.sp_AddApplicationLog', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_AddApplicationLog AS BEGIN SET NOCOUNT ON; END');
GO

ALTER PROCEDURE dbo.sp_AddApplicationLog
  @Source NVARCHAR(30),
  @Level NVARCHAR(20),
  @EventType NVARCHAR(80) = NULL,
  @AppArea NVARCHAR(80) = NULL,
  @Route NVARCHAR(500) = NULL,
  @Method NVARCHAR(10) = NULL,
  @StatusCode INT = NULL,
  @DurationMs INT = NULL,
  @UserId INT = NULL,
  @Username NVARCHAR(100) = NULL,
  @EmployeeId NVARCHAR(100) = NULL,
  @SessionId NVARCHAR(100) = NULL,
  @IpAddress VARCHAR(45) = NULL,
  @UserAgent NVARCHAR(500) = NULL,
  @CorrelationId UNIQUEIDENTIFIER = NULL,
  @Message NVARCHAR(1000) = NULL,
  @Details NVARCHAR(MAX) = NULL,
  @StackTrace NVARCHAR(MAX) = NULL
AS
BEGIN
  SET NOCOUNT ON;

  INSERT INTO dbo.ApplicationLogs
  (
    Source,
    [Level],
    EventType,
    AppArea,
    Route,
    Method,
    StatusCode,
    DurationMs,
    UserId,
    Username,
    EmployeeId,
    SessionId,
    IpAddress,
    UserAgent,
    CorrelationId,
    [Message],
    Details,
    StackTrace
  )
  VALUES
  (
    NULLIF(LTRIM(RTRIM(@Source)), ''),
    UPPER(NULLIF(LTRIM(RTRIM(@Level)), '')),
    NULLIF(LTRIM(RTRIM(@EventType)), ''),
    NULLIF(LTRIM(RTRIM(@AppArea)), ''),
    NULLIF(LTRIM(RTRIM(@Route)), ''),
    NULLIF(LTRIM(RTRIM(@Method)), ''),
    @StatusCode,
    @DurationMs,
    @UserId,
    NULLIF(LTRIM(RTRIM(@Username)), ''),
    NULLIF(LTRIM(RTRIM(@EmployeeId)), ''),
    NULLIF(LTRIM(RTRIM(@SessionId)), ''),
    NULLIF(LTRIM(RTRIM(@IpAddress)), ''),
    NULLIF(LTRIM(RTRIM(@UserAgent)), ''),
    @CorrelationId,
    NULLIF(LTRIM(RTRIM(@Message)), ''),
    @Details,
    @StackTrace
  );

  SELECT SCOPE_IDENTITY() AS LogId;
END
GO

IF OBJECT_ID('dbo.sp_GetApplicationLogs', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_GetApplicationLogs AS BEGIN SET NOCOUNT ON; END');
GO

ALTER PROCEDURE dbo.sp_GetApplicationLogs
  @DateFrom DATETIME2(3) = NULL,
  @DateTo DATETIME2(3) = NULL,
  @Level NVARCHAR(20) = NULL,
  @Source NVARCHAR(30) = NULL,
  @EventType NVARCHAR(80) = NULL,
  @UserId INT = NULL,
  @Search NVARCHAR(200) = NULL,
  @Page INT = 1,
  @PageSize INT = 100,
  @SortBy NVARCHAR(30) = 'LogAt',
  @SortDir NVARCHAR(4) = 'DESC'
AS
BEGIN
  SET NOCOUNT ON;

  SET @Page = CASE WHEN ISNULL(@Page, 1) < 1 THEN 1 ELSE @Page END;
  SET @PageSize = CASE
    WHEN ISNULL(@PageSize, 100) < 1 THEN 100
    WHEN @PageSize > 500 THEN 500
    ELSE @PageSize
  END;
  SET @SortBy = CASE
    WHEN @SortBy IN ('LogAt', 'Source', 'Level', 'EventType', 'AppArea', 'Route', 'StatusCode', 'DurationMs', 'Username') THEN @SortBy
    ELSE 'LogAt'
  END;
  SET @SortDir = CASE WHEN UPPER(@SortDir) = 'ASC' THEN 'ASC' ELSE 'DESC' END;

  ;WITH Filtered AS
  (
    SELECT *
    FROM dbo.v_ApplicationLogs
    WHERE (@DateFrom IS NULL OR LogAt >= @DateFrom)
      AND (@DateTo IS NULL OR LogAt < @DateTo)
      AND (@Level IS NULL OR [Level] = UPPER(@Level))
      AND (@Source IS NULL OR Source = @Source)
      AND (@EventType IS NULL OR EventType = @EventType)
      AND (@UserId IS NULL OR UserId = @UserId)
      AND (
        @Search IS NULL
        OR [Message] LIKE '%' + @Search + '%'
        OR Route LIKE '%' + @Search + '%'
        OR Username LIKE '%' + @Search + '%'
        OR Details LIKE '%' + @Search + '%'
      )
  )
  SELECT
    *,
    COUNT(*) OVER() AS TotalRows
  FROM Filtered
  ORDER BY
    CASE WHEN @SortBy = 'LogAt' AND @SortDir = 'ASC' THEN LogAt END ASC,
    CASE WHEN @SortBy = 'LogAt' AND @SortDir = 'DESC' THEN LogAt END DESC,
    CASE WHEN @SortBy = 'Source' AND @SortDir = 'ASC' THEN Source END ASC,
    CASE WHEN @SortBy = 'Source' AND @SortDir = 'DESC' THEN Source END DESC,
    CASE WHEN @SortBy = 'Level' AND @SortDir = 'ASC' THEN [Level] END ASC,
    CASE WHEN @SortBy = 'Level' AND @SortDir = 'DESC' THEN [Level] END DESC,
    CASE WHEN @SortBy = 'EventType' AND @SortDir = 'ASC' THEN EventType END ASC,
    CASE WHEN @SortBy = 'EventType' AND @SortDir = 'DESC' THEN EventType END DESC,
    CASE WHEN @SortBy = 'AppArea' AND @SortDir = 'ASC' THEN AppArea END ASC,
    CASE WHEN @SortBy = 'AppArea' AND @SortDir = 'DESC' THEN AppArea END DESC,
    CASE WHEN @SortBy = 'Route' AND @SortDir = 'ASC' THEN Route END ASC,
    CASE WHEN @SortBy = 'Route' AND @SortDir = 'DESC' THEN Route END DESC,
    CASE WHEN @SortBy = 'StatusCode' AND @SortDir = 'ASC' THEN StatusCode END ASC,
    CASE WHEN @SortBy = 'StatusCode' AND @SortDir = 'DESC' THEN StatusCode END DESC,
    CASE WHEN @SortBy = 'DurationMs' AND @SortDir = 'ASC' THEN DurationMs END ASC,
    CASE WHEN @SortBy = 'DurationMs' AND @SortDir = 'DESC' THEN DurationMs END DESC,
    CASE WHEN @SortBy = 'Username' AND @SortDir = 'ASC' THEN Username END ASC,
    CASE WHEN @SortBy = 'Username' AND @SortDir = 'DESC' THEN Username END DESC,
    LogId DESC
  OFFSET (@Page - 1) * @PageSize ROWS
  FETCH NEXT @PageSize ROWS ONLY;
END
GO

IF OBJECT_ID('dbo.sp_PurgeApplicationLogs', 'P') IS NULL
  EXEC('CREATE PROCEDURE dbo.sp_PurgeApplicationLogs AS BEGIN SET NOCOUNT ON; END');
GO

ALTER PROCEDURE dbo.sp_PurgeApplicationLogs
  @OlderThanDays INT = 180
AS
BEGIN
  SET NOCOUNT ON;

  IF @OlderThanDays IS NULL OR @OlderThanDays < 1
  BEGIN
    RAISERROR('OlderThanDays must be greater than 0', 16, 1);
    RETURN;
  END;

  DELETE FROM dbo.ApplicationLogs
  WHERE LogAt < DATEADD(DAY, -@OlderThanDays, SYSUTCDATETIME());

  SELECT @@ROWCOUNT AS DeletedRows;
END
GO
