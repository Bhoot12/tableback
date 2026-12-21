@echo off
title TableBack - Publish to Netlify
echo ======================================================
echo   TableBack - 1-Click Netlify Publish
echo ======================================================
echo.
echo Step 1: Building production bundle...
call npm run build
if errorlevel 1 (
  echo Build failed!
  pause
  exit /b 1
)
echo.
echo Step 2: Signing into Netlify (browser will open once)...
call npx --yes netlify-cli login
echo.
echo Step 3: Publishing live to Netlify...
call npx --yes netlify-cli deploy --prod --dir=apps/web/dist
echo.
pause
