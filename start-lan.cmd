@echo off
chcp 65001 >nul
title Тропа го, открыта для вашей сети
cd /d "%~dp0"
rem То же, что start.cmd, но сайт откроется и у других в вашей сети Wi-Fi. Адрес для друга появится в этом окне.
rem Windows может спросить про доступ к сети: разрешите только для частных сетей.
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo Нужен Node 24 или новее: https://nodejs.org/
  pause
  exit /b 1
)
if not exist "apps\web\dist\site\index.html" (
  echo Сначала один раз запустите start.cmd: он соберёт приложение.
  pause
  exit /b 1
)
node apps\server\src\main.ts --lan --open %*
if errorlevel 1 pause
