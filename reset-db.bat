@echo off
echo Resetting database...
echo.
echo Make sure the server is stopped before running this script!
echo.
pause

if exist "server\database.db" (
    del /F "server\database.db"
    echo Database file deleted.
) else (
    echo Database file not found.
)

if exist "server\database.db-journal" (
    del /F "server\database.db-journal"
    echo Database journal deleted.
)

echo.
echo Database reset complete!
echo Restart your server to create a new database with the updated schema.
echo.
pause

