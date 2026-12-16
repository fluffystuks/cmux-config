@echo off
setlocal

if not defined LOCALAPPDATA (
    echo LOCALAPPDATA is not set. 1>&2
    exit /b 1
)

set "target=%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\cmux-config"
if not exist "%target%\." mkdir "%target%"
if errorlevel 1 exit /b 1

copy /Y "%~dp0windows\golden-hour.json" "%target%\golden-hour.json" >nul
if errorlevel 1 exit /b 1

echo Golden Hour installed. Reopen Windows Terminal and select Golden Hour in your profile appearance.
