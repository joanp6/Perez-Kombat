@echo off
setlocal

REM Resolve the repo root from the location of this script.
set "REPO_DIR=%~dp0"
set "BACKEND_DIR=%REPO_DIR%src\PerezKombat.Api"
set "FRONTEND_DIR=%REPO_DIR%frontend"

REM Launch the backend in its own terminal window.
start "Perez Kombat Backend" cmd /k "cd /d ""%BACKEND_DIR%"" && dotnet run --launch-profile PerezKombat.Api"

REM Launch the frontend in its own terminal window.
start "Perez Kombat Frontend" cmd /k "cd /d ""%FRONTEND_DIR%"" && npm run dev"

REM Wait until the backend health endpoint responds before opening the app.
powershell -NoProfile -Command ^
  "$ready = $false; for ($i = 0; $i -lt 30; $i++) { try { Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5087/api/health | Out-Null; $ready = $true; break } catch { Start-Sleep -Seconds 1 } }; if (-not $ready) { Write-Host 'Perez Kombat backend did not become ready in time.' }"

REM Give the frontend a final moment to bind its dev server before opening the browser.
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:5173"

endlocal
