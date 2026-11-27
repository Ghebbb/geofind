@echo off
rem Starts the GeoFind server and opens the game in your browser.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Download it from https://nodejs.org, install it and double-click this file again.
  echo.
  pause
  exit /b 1
)
title GeoFind server
node server.js --open
echo.
echo The server has stopped.
pause
