@echo off
setlocal
cd /d "%~dp0"
echo Aegis - first-time setup
echo Start MongoDB first. Use a local development database.
call npm ci || goto :fail
call npm run setup || goto :fail
call npm run seed || goto :fail
call npm run admin || goto :fail
echo Setup complete. Run Start.bat.
pause
exit /b 0
:fail
echo Setup stopped. See README.md for the manual steps.
pause
exit /b 1
