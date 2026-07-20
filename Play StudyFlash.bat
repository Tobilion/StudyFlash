@echo off
title StudyFlash - launcher
cd /d "%~dp0"

echo ==========================================
echo    StudyFlash
echo ==========================================
echo.
echo StudyFlash has two halves: an API server and the
echo web app. This launcher starts both.
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [!] Node.js is not installed, or not on your PATH.
    echo     Install it from https://nodejs.org then run this file again.
    echo.
    pause
    exit /b 1
)

if not exist "server\node_modules" (
    echo First run detected - installing SERVER dependencies...
    echo.
    pushd server
    call npm install
    if errorlevel 1 (
        popd
        echo.
        echo [!] Server npm install failed. Scroll up to see why.
        pause
        exit /b 1
    )
    popd
    echo.
)

if not exist "client\node_modules" (
    echo First run detected - installing CLIENT dependencies...
    echo.
    pushd client
    call npm install
    if errorlevel 1 (
        popd
        echo.
        echo [!] Client npm install failed. Scroll up to see why.
        pause
        exit /b 1
    )
    popd
    echo.
)

echo Starting the API server in its own window...
start "StudyFlash API Server" cmd /k "cd /d "%~dp0server" && npm start"

echo Waiting for the server to come up...
timeout /t 4 /nobreak >nul

echo Starting the web app...
echo Your browser will open automatically in a few seconds.
echo.
echo Closing this window stops the web app.
echo Close the "StudyFlash API Server" window to stop the server.
echo.

start "" /min cmd /c "timeout /t 6 /nobreak >nul & start "" http://localhost:5173"
cd /d "%~dp0client"
call npm run dev

echo.
echo Web app stopped.
pause
