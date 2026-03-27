@echo off
setlocal

REM Close the backend terminal started by start-dev.bat and its child process tree.
taskkill /FI "WINDOWTITLE eq Perez Kombat Backend" /T /F >nul 2>&1

REM Close the frontend terminal started by start-dev.bat and its child process tree.
taskkill /FI "WINDOWTITLE eq Perez Kombat Frontend" /T /F >nul 2>&1

REM Fallback for local development: stop listeners on the known backend/frontend ports.
for %%P in (5087 5173) do (
    for /f "tokens=5" %%I in ('netstat -ano ^| findstr ":%%P" ^| findstr "LISTENING"') do (
        taskkill /PID %%I /F >nul 2>&1
    )
)

echo Perez Kombat development processes stopped.

endlocal
