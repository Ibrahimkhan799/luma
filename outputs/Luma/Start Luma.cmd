@echo off
cd /d "%~dp0"
python -c "import requests,lxml.html" >nul 2>&1
if errorlevel 1 (
 echo Luma needs Python 3.10 or newer with requests and lxml installed.
 echo Run python -m pip install requests lxml
 pause
 exit /b 1
)
start "" pythonw.exe "%~dp0luma.pyw"
