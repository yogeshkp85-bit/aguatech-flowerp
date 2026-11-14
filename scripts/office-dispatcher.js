/**
 * ============================================================================
 * AGUATECH ENGINEERS - OFFICE EMAIL DISPATCH RELAY (OPTION 3)
 * ============================================================================
 * Can run on ANY computer (Office PC, Reception PC, or Laptop).
 * 
 * How it works:
 * 1. Pulls pending fresh inquiries from Aguatech Cloud CRM (Railway)
 * 2. Delivers 1st Technical Specs & Questionnaire directly via Google SMTP (:465)
 *    Sender: "Sales Engineer | Aguatech Engineers" <info@aguatech.in>
 *    CC: marketing@aguatech.in, sales engineer, aguatechengineers@gmail.com
 * 3. Reports delivery back to CRM to update follow-up schedules & stages.
 * 4. Paced safely at 2 seconds per email (stays well under daily quota).
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');

// Attempt to load nodemailer from local directory or parent
let nodemailer;
try {
  nodemailer = require(path.resolve(__dirname, '../server/node_modules/nodemailer'));
} catch (e) {
  try {
    nodemailer = require('nodemailer');
  } catch (e2) {
    console.error('❌ Could not locate "nodemailer". Please run: npm install nodemailer');
    process.exit(1);
  }
}

const CRM_BASE_URL = process.env.CRM_URL || 'https://aguatech-flowerp-production.up.railway.app';
const SMTP_USER = process.env.SMTP_USER || 'aguatechengineers@gmail.com';
const SMTP_PASS = (process.env.SMTP_PASS || 'ydsytbskrisvpdny').replace(/\s+/g, '');
const FROM_EMAIL = process.env.FROM_EMAIL || 'info@aguatech.in';
const DISPATCH_DELAY_MS = Number(process.env.DISPATCH_DELAY_MS) || 25000; // 25-second human-like pacing

console.log('================================================================');
console.log('   🚀 AGUATECH ENGINEERS — OFFICE EMAIL DISPATCH RELAY ACTIVE   ');
console.log('================================================================');
console.log(`📡 Connected CRM API : ${CRM_BASE_URL}`);
console.log(`✉️ Authenticated SMTP : ${SMTP_USER}`);
console.log(`🏷️ Default Sender     : ${FROM_EMAIL}`);
console.log(`⏱️ Pacing Delay       : ${DISPATCH_DELAY_MS / 1000} seconds per email (Google Safe-Rate)`);
console.log('----------------------------------------------------------------');

// Create persistent SMTP transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  family: 4,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
  tls: {
    rejectUnauthorized: false // Permits local antivirus scanning (Avast, AVG, Windows Defender)
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function verifySmtpConnection() {
  try {
    console.log('🔄 Verifying local Google SMTP connection (:465 SSL)...');
    await transporter.verify();
    console.log('✅ Google SMTP connection verified successfully!\n');
    return true;
  } catch (err) {
    console.error('❌ Google SMTP Verification Error:', err.message);
    return false;
  }
}

async function runDispatchCycle() {
  try {
    const timestamp = new Date().toLocaleTimeString('en-IN');
    // 1. Pull next batch of pending leads
    const fetchRes = await fetch(`${CRM_BASE_URL}/api/leads/config/dispatch-pending?limit=5`);
    if (!fetchRes.ok) {
      console.warn(`[${timestamp}] ⚠️ Could not fetch pending leads from CRM (${fetchRes.status})`);
      return;
    }

    const data = await fetchRes.json();
    if (!data.ok || !data.leads || data.leads.length === 0) {
      const quotaStr = data.stats ? `(Daily sent: ${data.stats.sentToday}/${data.stats.quotaLimit})` : '';
      const modeStr = data.timeInfo ? `[${data.timeInfo.modeLabel}]` : '';
      console.log(`[${timestamp}] 💤 Queue quiet. ${modeStr} ${quotaStr}`);
      return;
    }

    const modeLabel = data.timeInfo?.modeLabel || 'Auto-Dispatch';
    const quotaProgress = data.stats ? `${data.stats.sentToday}/${data.stats.quotaLimit}` : '';
    console.log(`\n==============================================================`);
    console.log(`[${timestamp}] ⚡ ${modeLabel}`);
    console.log(`📊 Daily Safe Quota Progress : ${quotaProgress} emails sent today`);
    console.log(`🎯 Processing Batch of        : ${data.leads.length} inquiries`);
    console.log(`==============================================================`);

    for (let i = 0; i < data.leads.length; i++) {
      const lead = data.leads[i];
      console.log(`\n--------------------------------------------------------------`);
      console.log(`📤 [${i + 1}/${data.leads.length}] Sending to: ${lead.buyerName} <${lead.to}>`);
      console.log(`📦 Product   : ${lead.productName}`);
      console.log(`👤 From Rep  : ${lead.senderName} <${lead.fromEmail || FROM_EMAIL}>`);
      console.log(`📋 Subject   : ${lead.subject}`);
      console.log(`📑 CC        : ${lead.cc || '(none)'}`);
      console.log(`↩️ Reply-To  : ${lead.replyTo || '(none)'}`);

      try {
        const mailOptions = {
          from: `"${lead.senderName || 'Aguatech Engineers'}" <${lead.fromEmail || FROM_EMAIL}>`,
          to: lead.to,
          cc: lead.cc,
          replyTo: lead.replyTo || lead.fromEmail || FROM_EMAIL,
          subject: lead.subject,
          html: lead.html
        };

        if (lead.originalMessageId) {
          mailOptions.inReplyTo = lead.originalMessageId;
          mailOptions.references = lead.originalMessageId;
        }

        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ SENT! Google Message-ID: ${info.messageId}`);

        // Report result back to CRM
        const reportRes = await fetch(`${CRM_BASE_URL}/api/leads/config/dispatch-report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            leadId: lead.leadId,
            success: true,
            messageId: info.messageId,
            status: 'SENT'
          })
        });

        const reportData = await reportRes.json();
        if (reportData.ok) {
          console.log(`📝 CRM Updated: Lead ${lead.leadId} marked SENT & follow-up scheduled.`);
        } else {
          console.warn(`⚠️ CRM report warning:`, reportData.error);
        }

      } catch (sendErr) {
        console.error(`❌ FAILED to deliver to ${lead.to}:`, sendErr.message);

        // Report failure to CRM
        await fetch(`${CRM_BASE_URL}/api/leads/config/dispatch-report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            leadId: lead.leadId,
            success: false,
            error: sendErr.message
          })
        }).catch(() => {});
      }

      // Safe human-paced spacing between emails (25 seconds)
      if (i < data.leads.length - 1) {
        console.log(`⏳ Pacing: Pausing ${DISPATCH_DELAY_MS / 1000}s before next customer email (Google Spam Shield Protection)...`);
        await sleep(DISPATCH_DELAY_MS);
      }
    }

    console.log(`\n✨ Batch dispatch completed! Next check in 30 seconds...\n`);

  } catch (err) {
    console.error('⚠️ Dispatch loop exception:', err.message);
  }
}

async function start() {
  const verified = await verifySmtpConnection();
  if (!verified) {
    console.error('⛔ SMTP connection failed. Check your internet or app password.');
    return;
  }

  // Initial run
  await runDispatchCycle();

  if (process.argv.includes('--once')) {
    console.log('🏁 Single test batch finished (--once mode).');
    process.exit(0);
  }

  // Recurring loop every 30 seconds
  setInterval(runDispatchCycle, 30000);
}

start();

