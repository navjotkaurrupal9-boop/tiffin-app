@echo off
rem Starts the ML service and the web app in two windows. Edit the two folder paths if yours differ.
start "ML service" cmd /k "cd /d E:\tiffin-app\ml-service && .venv\Scripts\activate.bat && uvicorn app:app"
start "Web app" cmd /k "cd /d E:\tiffin-app\web-app && npm run dev"
