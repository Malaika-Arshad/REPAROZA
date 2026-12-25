@echo off
cd /d "%~dp0"
title REPAROZA Mobile App - Web Preview
if not exist node_modules (
  echo Installing app packages for first run...
  call npm install --no-audit --no-fund
  if errorlevel 1 pause & exit /b 1
) else (
  if not exist "node_modules\@expo\vector-icons" (
    echo Installing the navigation icon package...
    call npm install --no-audit --no-fund
    if errorlevel 1 pause & exit /b 1
  )
)
call npx expo start --web
pause
