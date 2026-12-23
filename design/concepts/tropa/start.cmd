@echo off
chcp 65001 >nul
title Тропа го
cd /d "%~dp0"
rem Свой сервер: аккаунты, партии по ссылке, история. Только на этом компьютере. Другой порт: start.cmd 9000
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)" >nul 2>nul
if not errorlevel 1 (
  node server\server.mjs --open %*
  if errorlevel 1 pause
  exit /b
)
rem Нет Node: приложение работает без аккаунтов и партий по ссылке
echo Для аккаунтов и партий по ссылке нужен Node 24 или новее: https://nodejs.org/
where python >nul 2>nul || (echo Нет ни Node, ни Python. Поставьте Node и запустите этот файл снова. & pause & exit /b 1)
echo Запускаю без них, через Python.
start "" http://localhost:8137/
python -m http.server 8137 --bind 127.0.0.1
