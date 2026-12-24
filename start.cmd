@echo off
chcp 65001 >nul
title Тропа го
cd /d "%~dp0"
rem Приложение и свой сервер: аккаунты, партии по ссылке, история. Только на этом компьютере. Другой порт: start.cmd 9000
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)" >nul 2>nul
if errorlevel 1 goto nonode

if exist "apps\web\dist\site\index.html" goto run
echo Первый запуск: собираю приложение, это нужно один раз.
if not exist "node_modules\vite" call npm ci
if errorlevel 1 goto failed
call npm run build
if errorlevel 1 goto failed

:run
node apps\server\src\main.ts --open %*
if errorlevel 1 pause
exit /b

:nonode
rem Нет Node: готовое приложение работает без аккаунтов и партий по ссылке
echo Для аккаунтов и партий по ссылке нужен Node 24 или новее: https://nodejs.org/
if not exist "apps\web\dist\site\index.html" (echo Приложение ещё не собрано, без Node его не собрать. & pause & exit /b 1)
where python >nul 2>nul || (echo Нет ни Node, ни Python. Поставьте Node и запустите этот файл снова. & pause & exit /b 1)
echo Запускаю без них, через Python.
start "" http://localhost:8137/
python -m http.server 8137 --bind 127.0.0.1 --directory apps\web\dist\site
exit /b

:failed
echo Собрать не вышло. Текст ошибки выше.
pause
exit /b 1
