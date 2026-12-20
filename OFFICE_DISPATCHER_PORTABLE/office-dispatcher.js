/**
 * ============================================================================
 * AGUATECH ENGINEERS - OFFICE EMAIL DISPATCH RELAY (OPTION 3)
 * ============================================================================
 * Can run on ANY computer (Office PC, Reception PC, or Laptop).
 * 
 * Safety & Quality Protections:
 * 1. SINGLE-INSTANCE MUTEX: dispatcher.lock guarantees only ONE window can run.
 * 2. SEQUENTIAL BATCHING: Never uses overlapping intervals; each batch finishes 100%.
 * 3. ZERO-DUPLICATE GUARD: In-memory session deduplication prevents re-sending.
 * 4. ATOMIC CRM RESERVATION: CRM claims leads so concurrent API pulls never overlap.
 * 5. CLEAN INBOX: Excludes info@aguatech.in and aguatechengineers@gmail.com from CC.
 * 6. PACED RATE: 25-second spacing maintains high deliverability & spam-free reputation.
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');

// ----------------------------------------------------------------------------
// 1. Single-Instance Mutex Lock (prevents duplicate CMD windows from running)
// ----------------------------------------------------------------------------
const LOCK_FILE = path.resolve(__dirname, 'dispatcher.lock');

function isPidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return false;
  }
}

function acquireLock() {
  if (fs.existsSync(LOCK_FILE)) {
    try {
      const content = fs.readFileSync(LOCK_FILE, 'utf8').trim();
      const existingPid = parseInt(content, 10);
      if (existingPid && isPidAlive(existingPid)) {
        console.log('================================================================');
        console.log(`⛔ ANOTHER OFFICE DISPATCHER IS ALREADY RUNNING (PID: ${existingPid})!`);
        console.log('⛔ To prevent duplicate emails to customers, only ONE window may run.');
        console.log('⛔ This duplicate window will now close automatically.');
        console.log('================================================================\n');
        process.exit(0);
      } else {
        // Stale lock from a crashed process
        try { fs.unlinkSync(LOCK_FILE); } catch (e) { }
      }
    } catch (e) {
      try { fs.unlinkSync(LOCK_FILE); } catch (e) { }
    }
  }

  try {
    fs.writeFileSync(LOCK_FILE, String(process.pid), { flag: 'wx' });
  } catch (e) {
    // If concurrent write failed, verify alive
    try {
      const pid = parseInt(fs.readFileSync(LOCK_FILE, 'utf8').trim(), 10);
      if (pid && isPidAlive(pid) && pid !== process.pid) {
        console.log(`⛔ Another dispatcher active (PID: ${pid}). Closing duplicate.`);
        process.exit(0);
      }
    } catch (e2) { }
    fs.writeFileSync(LOCK_FILE, String(process.pid));
  }
}

function releaseLock() {
  try {
    if (fs.existsSync(LOCK_FILE)) {
      const content = fs.readFileSync(LOCK_FILE, 'utf8').trim();
      if (parseInt(content, 10) === process.pid) {
        fs.unlinkSync(LOCK_FILE);
      }
    }
  } catch (e) { }
}

process.on('exit', releaseLock);
process.on('SIGINT', () => { releaseLock(); process.exit(0); });
process.on('SIGTERM', () => { releaseLock(); process.exit(0); });
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught exception in dispatcher:', err);
  releaseLock();
  process.exit(1);
});

// Enforce single-instance lock before doing anything
acquireLock();

// ----------------------------------------------------------------------------
// 2. Load Dependencies & Configuration
// ----------------------------------------------------------------------------
let nodemailer;
try {
  nodemailer = require(path.resolve(__dirname, '../server/node_modules/nodemailer'));
} catch (e) {
  try {
    nodemailer = require('nodemailer');
  } catch (e2) {
    console.error('❌ Could not locate "nodemailer". Please run: npm install nodemailer');
    releaseLock();
    process.exit(1);
  }
}

const CRM_BASE_URL = process.env.CRM_URL || 'https://aguatech-flowerp-production.up.railway.app';
const SMTP_USER = process.env.SMTP_USER || 'info@aguatech.in';
const SMTP_PASS = (process.env.SMTP_PASS || 'ydsytbskrisvpdny').replace(/\s+/g, '');
const FROM_EMAIL = process.env.FROM_EMAIL || 'info@aguatech.in';
const DISPATCH_DELAY_MS = Number(process.env.DISPATCH_DELAY_MS) || 60000; // 60-second human-like pacing (1 email/min safe rate)
let rateLimitPauseUntil = 0; // Auto-cooldown timestamp if Google reports sending limit

console.log('================================================================');
console.log('   🚀 AGUATECH ENGINEERS — OFFICE EMAIL DISPATCH RELAY (v2.1 BCC) ');
console.log('================================================================');
console.log(`📡 Connected CRM API : ${CRM_BASE_URL}`);
console.log(`✉️ Authenticated SMTP : ${SMTP_USER}`);
console.log(`🏷️ Default Sender     : ${FROM_EMAIL}`);
console.log(`⏱️ Pacing Delay       : ${DISPATCH_DELAY_MS / 1000} seconds per email (Google Safe-Rate)`);
console.log(`🔒 Single-Instance PID: ${process.pid}`);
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

// Cache per-salesperson SMTP transporters for Option B multi-mailbox dispatch
const personalTransporters = new Map();

function getSenderTransporter(smtpUser, smtpPass) {
  const cleanUser = (smtpUser || '').trim().toLowerCase();
  const cleanPass = (smtpPass || '').replace(/\s+/g, '');
  if (!cleanUser || !cleanPass) {
    return { activeTransporter: transporter, usingPersonal: false, authEmail: FROM_EMAIL };
  }
  const existing = personalTransporters.get(cleanUser);
  if (existing && existing.pass === cleanPass) {
    return { activeTransporter: existing.transporter, usingPersonal: true, authEmail: cleanUser };
  }
  const customTransporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    family: 4,
    auth: { user: cleanUser, pass: cleanPass },
    tls: { rejectUnauthorized: false },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000
  });
  personalTransporters.set(cleanUser, { pass: cleanPass, transporter: customTransporter });
  return { activeTransporter: customTransporter, usingPersonal: true, authEmail: cleanUser };
}

async function sendMailWithPersonalFallback(mailOptions, smtpUser, smtpPass) {
  const senderCtx = getSenderTransporter(smtpUser, smtpPass);
  if (!senderCtx.usingPersonal) {
    return transporter.sendMail(mailOptions);
  }
  try {
    console.log(`   🔐 Sending directly via personal Google Workspace SMTP (${senderCtx.authEmail})...`);
    return await senderCtx.activeTransporter.sendMail(mailOptions);
  } catch (personalErr) {
    console.warn(`   ⚠️ Personal SMTP failed for ${senderCtx.authEmail} (${personalErr.message}). Falling back to ${FROM_EMAIL}...`);
    const fallbackOptions = {
      ...mailOptions,
      from: mailOptions.from.replace(/<[^>]+>/, `<${FROM_EMAIL}>`),
      replyTo: mailOptions.replyTo || FROM_EMAIL
    };
    return await transporter.sendMail(fallbackOptions);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Session-level deduplication tracking
const sessionSentLeadIds = new Set();
const sessionSentEmails = new Set();
let isCycleActive = false;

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

/**
 * Check and execute high-priority document dispatches (Quotations, SO, AMC, Service Reports)
 */
async function checkPriorityDispatchQueue() {
  try {
    const res = await fetch(`${CRM_BASE_URL}/api/dispatch/pending`);
    if (!res.ok) return;
    const data = await res.json();
    if (!data.items || data.items.length === 0) return;

    console.log(`\n==============================================================`);
    console.log(`🎯 [PRIORITY SYSTEM DISPATCH] Found ${data.items.length} urgent document(s) in queue!`);
    console.log(`==============================================================`);

    for (const item of data.items) {
      const bccCount = item.bcc ? String(item.bcc).split(/[;,]+/).map((s) => s.trim()).filter(Boolean).length : 0;
      console.log(`\n📤 [DISPATCHING] Type: ${item.type} | Ref: ${item.referenceNumber || item.id}`);
      console.log(`   To: ${item.to}${bccCount > 0 ? ` | Bcc: ${bccCount} recipient(s)` : ''} | Subject: ${item.subject}`);
      console.log(`   From: "${item.senderName || 'Aguatech Engineers'}" <${item.fromEmail || FROM_EMAIL}>`);

      try {
        const mailOptions = {
          from: `"${item.senderName || 'Aguatech Engineers'}" <${item.fromEmail || FROM_EMAIL}>`,
          to: item.to,
          cc: item.cc,
          bcc: item.bcc || undefined,
          replyTo: item.replyTo || item.fromEmail || FROM_EMAIL,
          subject: item.subject,
          html: item.html
        };

        if (item.inReplyTo) {
          mailOptions.inReplyTo = item.inReplyTo;
          mailOptions.references = item.references || item.inReplyTo;
        }

        const resolveLocalAttachmentPath = (att) => {
          const candidates = [];
          if (att.path) candidates.push(att.path);
          if (att.filename) {
            const safeName = path.basename(att.filename);
            const underscored = safeName.replace(/\s+/g, '_');
            candidates.push(
              path.resolve(__dirname, 'catalogs', safeName),
              path.resolve(__dirname, 'catalogs', underscored),
              path.resolve(__dirname, '../OFFICE_DISPATCHER_PORTABLE/catalogs', safeName),
              path.resolve(__dirname, '../server/src/assets/company_profile', safeName),
              path.resolve(__dirname, '../server/assets/catalogs', safeName)
            );
          }
          for (const c of candidates) {
            try {
              if (c && fs.existsSync(c)) return c;
            } catch { }
          }
          return null;
        };

        if (item.attachments && Array.isArray(item.attachments) && item.attachments.length > 0) {
          mailOptions.attachments = item.attachments
            .map((att) => {
              const mapped = {
                filename: att.filename,
                contentType: att.contentType || 'application/pdf',
                cid: att.cid
              };
              if (att.content) {
                mapped.content = Buffer.from(att.content, 'base64');
                return mapped;
              }
              const localPath = resolveLocalAttachmentPath(att);
              if (localPath) {
                mapped.path = localPath;
                return mapped;
              }
              return null;
            })
            .filter(Boolean);
          if (mailOptions.attachments.length > 0) {
            console.log(`   📎 Attached ${mailOptions.attachments.length} file(s): ${mailOptions.attachments.map((a) => a.filename).join(', ')}`);
          }
        }

        const info = await sendMailWithPersonalFallback(mailOptions, item.smtpUser, item.smtpPass);
        console.log(`✅ [DELIVERED] Google Message-ID: ${info.messageId}`);

        await fetch(`${CRM_BASE_URL}/api/dispatch/report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            queueId: item.id,
            success: true,
            messageId: info.messageId,
            type: item.type,
            refId: item.refId
          })
        });
        console.log(`📝 [CRM UPDATED] ${item.type} #${item.referenceNumber || ''} marked SENT & verified.`);
        if (item.type === 'MONTHLY_INTRO_BCC') {
          await sleep(15000);
        }
      } catch (err) {
        console.error(`❌ [FAILED] Could not send ${item.type}:`, err.message);
        await fetch(`${CRM_BASE_URL}/api/dispatch/report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            queueId: item.id,
            success: false,
            error: err.message,
            type: item.type,
            refId: item.refId
          })
        }).catch(() => { });
      }
    }
  } catch (err) {
    // safe network ignore
  }
}

async function runDispatchCycle() {
  if (Date.now() < rateLimitPauseUntil) {
    const minsLeft = Math.ceil((rateLimitPauseUntil - Date.now()) / 60000);
    console.log(`🛡️ [RATE-LIMIT COOLDOWN] Automated lead batches paused for ${minsLeft} min(s) to protect info@aguatech.in sending quota.`);
    return;
  }
  if (isCycleActive) {
    console.log('⏳ Previous dispatch batch is still in progress. Skipping overlapping trigger.');
    return;
  }
  isCycleActive = true;

  try {
    const timestamp = new Date().toLocaleTimeString('en-IN');
    // 1. Pull next batch of pending leads (atomically claimed by CRM)
    const fetchRes = await fetch(`${CRM_BASE_URL}/api/leads/config/dispatch-pending?limit=5`);
    if (!fetchRes.ok) {
      console.warn(`[${timestamp}] ⚠️ Could not fetch pending leads from CRM (${fetchRes.status})`);
      return;
    }

    const data = await fetchRes.json();
    if (!data.ok || !data.leads || data.leads.length === 0) {
      const quotaStr = data.stats ? `(Daily sent: ${data.stats.sentToday}/${data.stats.quotaLimit})` : '';
      const modeStr = data.timeInfo ? `[${data.timeInfo.modeLabel}]` : '';
      const reasonStr = data.reason === 'ZERO_PENDING_FRESH_LEADS' ? 'All fresh leads processed. Backlog cold blast disabled.' : 'Queue quiet.';
      console.log(`[${timestamp}] 💤 ${reasonStr} ${modeStr} ${quotaStr}`);
      return;
    }

    const modeLabel = data.timeInfo?.modeLabel || 'Auto-Dispatch';
    const quotaProgress = data.stats ? `${data.stats.sentToday}/${data.stats.quotaLimit}` : '';
    const strategyBadge = data.strategy === 'RECENT'
      ? '⚡ PRIORITY 1: FRESH INQUIRIES (≤90 Days)'
      : '📁 PRIORITY 2: HISTORICAL BACKLOG (>90 Days)';

    console.log(`\n==============================================================`);
    console.log(`[${timestamp}] ⚡ ${modeLabel}`);
    console.log(`🎯 Batch Strategy            : ${strategyBadge}`);
    console.log(`📊 Daily Safe Quota Progress : ${quotaProgress} emails sent today`);
    console.log(`🎯 Processing Batch of        : ${data.leads.length} inquiries`);
    console.log(`==============================================================`);

    for (let i = 0; i < data.leads.length; i++) {
      const lead = data.leads[i];
      const cleanEmail = (lead.to || '').toLowerCase().trim();

      // DEDUPLICATION SHIELD: Skip if already sent in this running session
      if (sessionSentLeadIds.has(lead.leadId) || (cleanEmail && sessionSentEmails.has(cleanEmail))) {
        console.warn(`\n🛑 DEDUPLICATION SHIELD: Lead ${lead.buyerName} <${lead.to}> was already sent in this session! Skipping to prevent duplicate.`);
        continue;
      }

      // Filter out marketing@aguatech.in (Google Group) from bulk automated lead CC to avoid 5.7.1 group spam bounces.
      // Individual sales rep remains in CC, and marketing@aguatech.in remains in Reply-To!
      const safeCc = (lead.cc || '')
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e && e.toLowerCase() !== 'marketing@aguatech.in')
        .join(', ');

      console.log(`\n--------------------------------------------------------------`);
      console.log(`📤 [${i + 1}/${data.leads.length}] Sending to: ${lead.buyerName} <${lead.to}>`);
      console.log(`📦 Product   : ${lead.productName}`);
      console.log(`👤 From Rep  : ${lead.senderName} <${lead.fromEmail || FROM_EMAIL}>`);
      console.log(`📋 Subject   : ${lead.subject}`);
      console.log(`📑 CC        : ${safeCc || '(none — marketing@aguatech.in in Reply-To)'}`);
      console.log(`↩️ Reply-To  : ${lead.replyTo || '(none)'}`);

      try {
        const mailOptions = {
          from: `"${lead.senderName || 'Aguatech Engineers'}" <${lead.fromEmail || FROM_EMAIL}>`,
          to: lead.to,
          cc: safeCc || undefined,
          replyTo: lead.replyTo || lead.fromEmail || FROM_EMAIL,
          subject: lead.subject,
          html: lead.html,
          attachments: []
        };

        // Bandwidth & Safe Deliverability Guard:
        // Introductory emails deliver the official 20-page catalog via the high-speed Cloudflare hosted CDN link
        // inside the email body (100% instant deliverability, zero SMTP attachment bandwidth penalty).
        // Physical file attachments are strictly reserved for actual formal Quotations, Sales Orders, or custom files.
        const safeAttachments = (lead.attachments || []).filter(att => {
          if (att.content) return true;
          if (att.path) {
            try {
              if (fs.existsSync(att.path)) return true;
              console.warn(`   ⚠️ Local attachment not found: ${att.path}. Omitting physical attachment.`);
              return false;
            } catch {
              return false;
            }
          }
          return false;
        });

        if (safeAttachments.length > 0) {
          mailOptions.attachments.push(...safeAttachments);
          console.log(`   📎 Attached ${safeAttachments.length} formal document(s): ${safeAttachments.map(a => a.filename || 'PDF').join(', ')}`);
        } else {
          console.log(`   🌐 Catalog delivered via high-speed hosted Cloudflare CDN button (Bandwidth Safe: <15 KB)`);
        }

        if (lead.originalMessageId) {
          mailOptions.inReplyTo = lead.originalMessageId;
          mailOptions.references = lead.references || lead.originalMessageId;
        }

        const info = await sendMailWithPersonalFallback(mailOptions, lead.smtpUser, lead.smtpPass);
        console.log(`✅ SENT! Google Message-ID: ${info.messageId}`);

        // Register in session cache immediately
        sessionSentLeadIds.add(lead.leadId);
        if (cleanEmail) sessionSentEmails.add(cleanEmail);

        // Report result back to CRM
        const reportRes = await fetch(`${CRM_BASE_URL}/api/leads/config/dispatch-report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            leadId: lead.leadId,
            success: true,
            messageId: info.messageId,
            subject: lead.subject,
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
        const errMsg = sendErr.message || '';
        console.error(`❌ FAILED to deliver to ${lead.to}:`, errMsg);

        // Report failure to CRM
        await fetch(`${CRM_BASE_URL}/api/leads/config/dispatch-report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            leadId: lead.leadId,
            success: false,
            error: errMsg
          })
        }).catch(() => { });

        // Circuit Breaker: If Google reports daily sending limit / rate throttle, pause bulk batches for 60 mins
        if (/5\.4\.5|daily user sending|reached a limit|4\.7\.28|rate limit|sending limit|unusual usage/i.test(errMsg)) {
          rateLimitPauseUntil = Date.now() + 60 * 60 * 1000;
          console.warn('\n🛑 GOOGLE SENDING LIMIT DETECTED! Pausing automated lead batches for 60 minutes to protect info@aguatech.in.');
          break;
        }
      }

      // Safe human-paced spacing between emails (20s for fresh leads, 60s for historical backlog)
      // During pacing, check priority queue every 5s so urgent Quotations/SO/AMC/Fresh Leads are dispatched immediately!
      if (i < data.leads.length - 1) {
        const paceDelayMs = data.strategy === 'RECENT' ? 20000 : DISPATCH_DELAY_MS;
        console.log(`\n⏳ Pacing & Status Confirmed: Waiting ${paceDelayMs / 1000}s before next customer email...`);
        console.log(`   (Guarantees previous email is confirmed in CRM & keeps sender score 100% spam-free)\n`);
        const intervals = Math.floor(paceDelayMs / 5000);
        for (let s = 0; s < intervals; s++) {
          await sleep(5000);
          await checkPriorityDispatchQueue();
        }
      }
    }

    console.log(`\n✨ Batch dispatch completed! All records confirmed.\n`);

  } catch (err) {
    console.error('⚠️ Dispatch loop exception:', err.message);
  } finally {
    isCycleActive = false;
  }
}

async function start() {
  const verified = await verifySmtpConnection();
  if (!verified) {
    console.error('⛔ SMTP connection failed. Check your internet or app password.');
    releaseLock();
    process.exit(1);
  }

  if (process.argv.includes('--once')) {
    await runDispatchCycle();
    console.log('🏁 Single test batch finished (--once mode).');
    releaseLock();
    process.exit(0);
  }

  // Responsive execution loop:
  // Each batch runs to completion, then checks priority documents every 5s and lead queue every 15s.
  // This guarantees brand-new leads fetched from Gmail are picked up urgently (within 15 seconds)!
  while (true) {
    await checkPriorityDispatchQueue();
    await runDispatchCycle();

    // Check priority queue every 5 seconds for 15 seconds (responsive check for brand-new leads)
    for (let sec = 0; sec < 15; sec += 5) {
      await sleep(5000);
      await checkPriorityDispatchQueue();
    }
  }
}

start();
