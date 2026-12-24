@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
if not exist package.json goto missing
if not exist node_modules\next\dist\bin\next (
  echo Installing this project's pinned packages with npm ci. Internet access is needed once.
  call npm.cmd ci
  if errorlevel 1 goto problem
)
echo Use http://localhost:3000/ when Next.js reports Ready.
echo Leave this window running. Press Ctrl+C to stop.
node .\node_modules\next\dist\bin\next dev --hostname localhost --port 3000
if errorlevel 1 goto problem
exit /b 0
:missing
echo Extract the entire ZIP into a new folder before running Run-Padmapur.cmd.
goto failed
:problem
echo Check that Node.js and npm are installed. If port 3000 is busy, stop the prior Padmapur server.
:failed
pause
exit /b 1
