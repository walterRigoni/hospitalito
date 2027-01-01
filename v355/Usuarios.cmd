@echo off
setlocal
cd /d "%~dp0"
title Hospitalito - Servidor local de prueba
if not exist "sede.env" (
  echo Sistemas debe preparar este equipo antes de vincularlo.
  pause
  exit /b 1
)
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Solicita a Sistemas la instalacion de Node.js 24.
  pause
  exit /b 1
)
choice /C SN /M "Generar nuevas claves de ensayo y reemplazar las anteriores"
if not errorlevel 2 node.exe --env-file=sede.env servidor.mjs usuarios
pause
