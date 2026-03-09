@echo off
REM Daily Government Price Refresh - Windows Task Scheduler Script
REM 
REM Setup Instructions:
REM 1. Open Task Scheduler (taskschd.msc)
REM 2. Create Basic Task
REM 3. Name: "FarmFresh Price Refresh"
REM 4. Trigger: Daily at 6:00 AM
REM 5. Action: Start a program
REM 6. Program: Full path to this .bat file
REM 7. Start in: C:\Users\Yamuna Shri.T\Downloads\fresh-rotten-classifier\fresh-rotten-classifier\backend
REM

echo ======================================================================
echo   GOVERNMENT PRICE REFRESH - %date% %time%
echo ======================================================================
echo.

cd /d "%~dp0"

python refresh_govt_prices.py

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ======================================================================
    echo   SUCCESS! Price refresh completed
    echo ======================================================================
) else (
    echo.
    echo ======================================================================
    echo   ERROR! Price refresh failed with code %ERRORLEVEL%
    echo ======================================================================
)

echo.
pause
