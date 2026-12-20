@echo off
title Aguatech Engineers - Office Email Dispatcher
cls
echo ====================================================================
echo      AGUATECH ENGINEERS PVT. LTD. - OFFICE EMAIL DISPATCH RELAY
echo ====================================================================
echo  Connecting to Aguatech Flowerp CRM Cloud...
echo  Delivering Leads, Quotations, Sales Orders and AMC via Google SMTP (info@aguatech.in)
echo  Priority Document Engine: ACTIVE (Quotations delivered in ^<5s)
echo  Press Ctrl+C at any time to pause.
echo ====================================================================
echo.

if not exist "node_modules\nodemailer" (
    echo [!] First-time setup required: Installing nodemailer...
    call npm install --no-audit --no-fund
    echo.
)

node office-dispatcher.js
pause

