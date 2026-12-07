@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (set "PY=py -3") else (set "PY=python")
echo Open http://127.0.0.1:5500/docs/index.html
 echo Keep this window open. Stop with Ctrl+C.
%PY% -m http.server 5500 --bind 127.0.0.1
pause
