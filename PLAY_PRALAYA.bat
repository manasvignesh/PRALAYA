@echo off
setlocal
cd /d "%~dp0"
echo Starting PRALAYA — The World That Ended (Offline Server)...
start "" http://127.0.0.1:4891
node scripts/serve.mjs
pause
