@echo off
rem Mo ban phac Anh tuong tac, Map tour qua may chu cuc bo (can Python, can mang cho ban do).
rem Dong cua so nay de tat.
cd /d "%~dp0"
start "" http://localhost:8899/anh-tuong-tac/anh-tuong-tac.html
python -m http.server 8899 --bind 127.0.0.1
