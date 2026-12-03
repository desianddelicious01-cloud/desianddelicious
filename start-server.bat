@echo off
title Desi & Delicious - Backend & Web Server
echo Starting Desi & Delicious Server on http://localhost:5500/ ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server\server.ps1"
pause
