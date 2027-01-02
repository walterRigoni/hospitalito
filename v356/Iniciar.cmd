@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
 echo Instala Node.js 24 para iniciar el ensayo.
 pause
 exit /b 1
)
node.exe ensayo.mjs ambos
pause
