@echo off
title TableBack - Dev Server
echo ======================================================
echo   TableBack - Multi-Tenant Cafe Loyalty & Messaging
echo ======================================================
echo.
echo Starting API server (http://localhost:4000) and Web app (http://localhost:5173)...
echo.
if not exist node_modules (
  echo Installing dependencies first...
  call npm install
)
start "TableBack API" cmd /k "npm --workspace apps/api run dev"
timeout /t 2 /nobreak >nul
start "TableBack Web" cmd /k "npm --workspace apps/web run dev"
echo.
echo Both servers are launching in separate windows:
echo   Web Portal  : http://localhost:5173
echo   API Health  : http://localhost:4000/api/health
echo   Super-Admin : http://localhost:5173/admin
echo   Demo Cafe   : http://localhost:5173/c/brewbean
echo.
pause
