@echo off
title Aguatech Engineers - Office Email Dispatcher
cls
echo ====================================================================
echo      AGUATECH ENGINEERS PVT. LTD. - OFFICE EMAIL DISPATCH RELAY
echo ====================================================================
echo  Connecting to Aguatech Flowerp CRM...
echo  Delivering First Technical Specs via Google SMTP (info@aguatech.in)
echo  Press Ctrl+C at any time to pause.
echo ====================================================================
echo.
node scripts\office-dispatcher.js
pause

