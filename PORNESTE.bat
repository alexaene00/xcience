@echo off
rem Porneste aplicatia xcience pe calculator si o deschide in browser.
title xcience
cd /d "%~dp0aplicatie"

where node >nul 2>nul
if errorlevel 1 (
  echo Nu am gasit Node.js. Instaleaza-l de la https://nodejs.org si porneste din nou.
  pause
  exit /b 1
)

node unelte\server.mjs --deschide %*
pause
