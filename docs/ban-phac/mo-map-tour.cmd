@echo off
rem Mo ban phac Map tour qua may chu cuc bo (can Python, can mang cho ban do).
rem Dong cua so nay de tat.
cd /d "%~dp0"
start "" http://localhost:8899/map-tour/map-tour.html
python -m http.server 8899 --bind 127.0.0.1
