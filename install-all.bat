@echo off
echo Installing dependencies for LCP Daycare Web App...
echo.

echo Installing root dependencies...
call npm install
if errorlevel 1 (
    echo Error installing root dependencies
    pause
    exit /b 1
)

echo.
echo Installing server dependencies...
cd server
call npm install
if errorlevel 1 (
    echo Error installing server dependencies
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo Installing client dependencies...
cd client
call npm install
if errorlevel 1 (
    echo Error installing client dependencies
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo All dependencies installed successfully!
pause


