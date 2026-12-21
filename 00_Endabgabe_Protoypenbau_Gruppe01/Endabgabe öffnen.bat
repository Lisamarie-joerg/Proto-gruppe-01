@echo off
cd /d "%~dp0"
python "Endabgabe-starten.py"
if errorlevel 1 pause
