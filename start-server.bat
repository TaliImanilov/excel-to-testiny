@echo off
rem ─── Double-click this file to start the Excel to Testiny server ───
cd /d "%~dp0"
echo.
echo   Starting Excel to Testiny server on http://localhost:5173
echo   (Keep this window open. Close it, or use the "stop server"
echo    button in the page, to stop the server.)
echo.

rem Open the browser a few seconds after the server has had time to boot.
start "" /min cmd /c "timeout /t 3 >nul & start http://localhost:5173"

rem Start the server (this keeps running until stopped).
call npm run serve

echo.
echo   Server stopped.
pause
