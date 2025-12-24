@echo off
echo Starting LCP Daycare Web App...
echo.
echo Starting backend server and frontend app...
echo Backend will run on http://localhost:5000
echo Frontend will run on http://localhost:3000
echo.
echo Press Ctrl+C to stop both servers
echo.

start "Backend Server" cmd /k "cd server && npm run dev"
timeout /t 3 /nobreak >nul
start "Frontend App" cmd /k "cd client && npm start"

echo.
echo Both servers are starting in separate windows.
echo Close those windows or press Ctrl+C in each to stop the servers.
pause


