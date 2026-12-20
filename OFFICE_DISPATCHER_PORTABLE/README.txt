========================================================================
AGUATECH ENGINEERS PVT. LTD. — STANDALONE OFFICE EMAIL DISPATCHER
========================================================================

HOW TO RUN THIS ON ANY OFFICE PC / RECEPTION PC:

Step 1: Make sure Node.js is installed on this PC
------------------------------------------------
If Node.js is not already installed:
1. Open your browser and go to: https://nodejs.org
2. Download the recommended LTS version (Windows Installer).
3. Run the installer and click "Next" until finished.

Step 2: Start the Dispatcher
----------------------------
Double-click: START_DISPATCHER.bat

- On the very first run, it will automatically download "nodemailer" (takes 5 seconds).
- It will verify connection to Google Workspace SMTP (:465 SSL) from info@aguatech.in.
- It will connect to the live Flowerp CRM Cloud (https://aguatech-flowerp-production.up.railway.app).
- It checks every 5 seconds for priority documents (Quotations, Sales Orders, AMC).

Step 3: Keep It Minimized During Office Hours
---------------------------------------------
Just minimize the black window to your taskbar during office hours.
Your entire sales team can send quotations from anywhere!
========================================================================

