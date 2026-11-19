@echo off
echo ============================================================
echo   AGUATECH FlowERP - Industrial Automation, CRM and ERP Engine
echo ============================================================
echo Starting Aguatech Server on port 5000...
start cmd /k "cd server && npm run dev"
echo Starting Aguatech Client Dashboard on port 5173...
start cmd /k "cd client && npm run dev"
echo.
echo Both services are booting!
echo Frontend will be accessible at: http://localhost:5173
echo Backend API will be accessible at: http://localhost:5000
echo ============================================================
