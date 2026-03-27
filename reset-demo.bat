@echo off
setlocal

REM Resolve the repo root from the location of this script.
set "REPO_DIR=%~dp0"
set "DB_PATH=%REPO_DIR%src\PerezKombat.Api\perezkombat.db"

REM Stop local dev processes first so SQLite is not locked.
call "%REPO_DIR%stop-dev.bat" >nul 2>&1

REM Remove the demo database and SQLite sidecar files if they exist.
del /F /Q "%DB_PATH%" >nul 2>&1
del /F /Q "%DB_PATH%-wal" >nul 2>&1
del /F /Q "%DB_PATH%-shm" >nul 2>&1

echo Perez Kombat demo state reset. Start the app again to regenerate seed data.

endlocal
