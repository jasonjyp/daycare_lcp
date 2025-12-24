@echo off
echo Stopping all Node.js processes...
taskkill /F /IM node.exe 2>nul
if %errorlevel% equ 0 (
    echo Node processes stopped successfully.
) else (
    echo No Node processes found or already stopped.
)
echo.
echo You can now restart your server.
pause

