@echo off
setlocal
cd /d "%~dp0"
if not exist backend\.env goto :fail
if not exist node_modules goto :fail
start "Aegis local Ethereum" cmd /k "npm run chain"
node scripts/wait-chain.js || goto :fail
call npm run deploy || goto :fail
echo Open http://localhost:5173 when Vite is ready.
call npm run dev
pause
exit /b
:fail
echo Check Setup.bat, MongoDB and the Ethereum window.
pause
exit /b 1
