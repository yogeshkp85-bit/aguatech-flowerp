import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import fs from 'fs';
import path from 'path';
import { prisma } from '../db';
import { LeadAutomationOrchestrator } from './leadAutomation';

export interface ImapStatus {
  status: 'ACTIVE_LISTENING' | 'STANDBY_NO_CREDENTIALS' | 'CONNECTED' | 'ERROR';
  host: string;
  user: string;
  lastPolledAt: Date | null;
  lastSuccessfulPollAt: Date | null;
  emailsProcessedCount: number;
  repliesProcessedCount: number;
  lastError: string | null;
  pollingIntervalSeconds: number;
  hasPassword: boolean;
  lastUid: number;
}

interface PersistedImapState {
  uidValidity: string;
  lastUid: number;
  lastSuccessfulPollAt?: string;
}

export class ImapPollerService {
  private static timer: NodeJS.Timeout | null = null;
  private static isBackgroundPolling: boolean = false;
  private static backgroundStartedAt: number = 0;
  private static isHistoricalScanning: boolean = false;
  private static historicalStartedAt: number = 0;
  private static lastPolledAt: Date | null = null;
  private static lastSuccessfulPollAt: Date | null = null;
  private static emailsProcessedCount: number = 0;
  private static repliesProcessedCount: number = 0;
  private static lastError: string | null = null;
  private static pollingIntervalSeconds: number = 30;

  // UID + Message-ID deduplication state for fast continuous live polling
  private static stateLoaded: boolean = false;
  private static uidValidity: string = '';
  private static lastUid: number = 0;
  private static processedUids: Set<number> = new Set();
  private static processedMessageIds: Set<string> = new Set();

  private static readonly STATE_CONFIG_KEY = 'IMAP_POLLER_STATE';
  private static readonly LIVE_POLL_TIMEOUT_MS = 45000;
  private static readonly STALE_LIVE_LOCK_MS = 90000;

  /**
   * Returns whether IMAP credentials are configured
   */
  public static hasCredentials(): boolean {
    const user = process.env.GMAIL_USER || process.env.IMAP_USER || '';
    const pass = process.env.GMAIL_APP_PASSWORD || process.env.IMAP_PASS || '';
    return Boolean(user && pass && pass.trim().length > 0);
  }

  /**
   * Current status of the autonomous background IMAP poller
   */
  public static getStatus(): ImapStatus {
    const user = process.env.GMAIL_USER || process.env.IMAP_USER || 'aguatechengineers@gmail.com';
    const host = process.env.IMAP_HOST || 'imap.gmail.com';
    const hasCreds = this.hasCredentials();

    return {
      status: !hasCreds ? 'STANDBY_NO_CREDENTIALS' : this.lastError ? 'ERROR' : 'ACTIVE_LISTENING',
      host,
      user,
      lastPolledAt: this.lastPolledAt,
      lastSuccessfulPollAt: this.lastSuccessfulPollAt,
      emailsProcessedCount: this.emailsProcessedCount,
      repliesProcessedCount: this.repliesProcessedCount,
      lastError: this.lastError,
      pollingIntervalSeconds: this.pollingIntervalSeconds,
      hasPassword: hasCreds,
      lastUid: this.lastUid
    };
  }

  /**
   * Load persisted UID cursor & recent messageIds once on startup
   */
  private static async ensureStateLoaded(): Promise<void> {
    if (this.stateLoaded) return;
    this.stateLoaded = true;

    try {
      const cfg = await prisma.systemConfig.findUnique({
        where: { key: this.STATE_CONFIG_KEY }
      });
      if (cfg?.value) {
        const parsed: PersistedImapState = JSON.parse(cfg.value);
        this.uidValidity = parsed.uidValidity || '';
        this.lastUid = Number(parsed.lastUid) || 0;
        if (parsed.lastSuccessfulPollAt) {
          this.lastSuccessfulPollAt = new Date(parsed.lastSuccessfulPollAt);
        }
      }
    } catch (e) {
      // SystemConfig might not be ready on very early call; retry next poll if lastUid stayed 0
    }

    try {
      // Seed recently recorded messageIds from Lead & LeadActivity so server restarts never re-ingest recent messages
      const [recentLeads, recentReplies] = await Promise.all([
        prisma.lead.findMany({
          orderBy: { createdAt: 'desc' },
          take: 400,
          select: { buyerDetailsJson: true }
        }),
        prisma.leadActivity.findMany({
          where: { type: 'CUSTOMER_REPLY' },
          orderBy: { createdAt: 'desc' },
          take: 400,
          select: { metadataJson: true }
        })
      ]);

      for (const l of recentLeads) {
        if (!l.buyerDetailsJson) continue;
        try {
          const parsed = JSON.parse(l.buyerDetailsJson);
          if (parsed?.messageId) this.rememberMessageId(String(parsed.messageId));
        } catch (e) {}
      }
      for (const a of recentReplies) {
        if (!a.metadataJson) continue;
        try {
          const parsed = JSON.parse(a.metadataJson);
          if (parsed?.messageId) this.rememberMessageId(String(parsed.messageId));
        } catch (e) {}
      }
    } catch (e) {
      // Ignore DB warm-up errors
    }
  }

  private static rememberMessageId(messageId?: string): void {
    if (!messageId) return;
    const norm = messageId.trim().toLowerCase();
    if (!norm) return;
    this.processedMessageIds.add(norm);
    if (this.processedMessageIds.size > 3000) {
      const first = this.processedMessageIds.values().next().value;
      if (first) this.processedMessageIds.delete(first);
    }
  }

  private static async persistState(): Promise<void> {
    try {
      const state: PersistedImapState = {
        uidValidity: this.uidValidity,
        lastUid: this.lastUid,
        lastSuccessfulPollAt: this.lastSuccessfulPollAt?.toISOString()
      };
      await prisma.systemConfig.upsert({
        where: { key: this.STATE_CONFIG_KEY },
        update: { value: JSON.stringify(state) },
        create: {
          key: this.STATE_CONFIG_KEY,
          value: JSON.stringify(state),
          description: 'Continuous Gmail IMAP UID checkpoint for zero-duplicate live polling'
        }
      });
    } catch (e) {
      // Non-fatal
    }
  }

  /**
   * Update credentials in memory and persist to server/.env
   */
  public static updateCredentials(creds: {
    user?: string;
    pass?: string;
    host?: string;
    port?: number;
  }): void {
    if (creds.user) {
      process.env.GMAIL_USER = creds.user;
      process.env.IMAP_USER = creds.user;
    }
    if (creds.pass) {
      process.env.GMAIL_APP_PASSWORD = creds.pass;
      process.env.IMAP_PASS = creds.pass;
    }
    if (creds.host) {
      process.env.IMAP_HOST = creds.host;
    }
    if (creds.port) {
      process.env.IMAP_PORT = String(creds.port);
    }

    // Reset UID cursor when mailbox account changes
    if (creds.user) {
      this.lastUid = 0;
      this.uidValidity = '';
      this.processedUids.clear();
    }

    // Persist to .env file
    try {
      const envPath = path.resolve(process.cwd(), '.env');
      if (fs.existsSync(envPath)) {
        let content = fs.readFileSync(envPath, 'utf8');
        if (creds.user) {
          content = content.replace(/^GMAIL_USER=.*$/m, `GMAIL_USER=${creds.user}`);
          content = content.replace(/^SMTP_USER=.*$/m, `SMTP_USER=${creds.user}`);
        }
        if (creds.pass) {
          content = content.replace(/^GMAIL_APP_PASSWORD=.*$/m, `GMAIL_APP_PASSWORD=${creds.pass}`);
          content = content.replace(/^SMTP_PASS=.*$/m, `SMTP_PASS=${creds.pass}`);
        }
        if (creds.host) {
          content = content.includes('IMAP_HOST=')
            ? content.replace(/^IMAP_HOST=.*$/m, `IMAP_HOST=${creds.host}`)
            : content + `\nIMAP_HOST=${creds.host}`;
        }
        fs.writeFileSync(envPath, content, 'utf8');
      }
    } catch (e) {
      console.warn('Could not persist credentials to .env file:', e);
    }
  }

  /**
   * Test IMAP connection
   */
  public static async testConnection(creds?: {
    user?: string;
    pass?: string;
    host?: string;
    port?: number;
  }): Promise<{ success: boolean; message: string }> {
    const user = creds?.user || process.env.GMAIL_USER || process.env.IMAP_USER || '';
    const pass = creds?.pass || process.env.GMAIL_APP_PASSWORD || process.env.IMAP_PASS || '';
    const host = creds?.host || process.env.IMAP_HOST || 'imap.gmail.com';
    const port = Number(creds?.port) || Number(process.env.IMAP_PORT) || 993;

    if (!user || !pass) {
      return { success: false, message: 'Both Email Address and App Password are required.' };
    }

    const client = new ImapFlow({
      host,
      port,
      secure: port === 993,
      auth: { user, pass },
      logger: false,
      tls: { rejectUnauthorized: false },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });

    client.on('error', (err) => {
      console.warn('⚠️ ImapFlow test client error:', err.message);
    });

    try {
      await client.connect();
      await client.logout();
      return { success: true, message: `Successfully connected to ${host} as ${user}!` };
    } catch (err: any) {
      try { client.close(); } catch (e) {}
      return { success: false, message: `IMAP connection failed: ${err.message}` };
    }
  }

  /**
   * Starts background recurring live polling (default every 30 seconds)
   */
  public static startPolling(intervalSeconds = 30): void {
    this.pollingIntervalSeconds = intervalSeconds;
    if (this.timer) {
      clearInterval(this.timer);
    }

    console.log(`📡 Aguatech Autonomous IMAP Poller initiated (${intervalSeconds}s continuous live cycle)...`);

    // Run first check after 3 seconds
    setTimeout(() => {
      this.pollOnce();
    }, 3000);

    this.timer = setInterval(() => {
      this.pollOnce();
    }, intervalSeconds * 1000);
  }

  /**
   * Stops background recurring polling
   */
  public static stopPolling(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('🛑 Aguatech IMAP Poller stopped.');
  }

  /**
   * Connects to IMAP server, queries messages (incremental UID live poll or historical scan), parses lead data & customer replies
   */
  public static async pollOnce(options?: {
    fetchHistoricalDays?: number;
    searchAll?: boolean;
  }): Promise<{ fetchedCount: number; status: string; message: string; leadsIngested?: any[] }> {
    const isHistorical = Boolean(options?.fetchHistoricalDays || options?.searchAll);

    if (isHistorical) {
      // Auto-recover stale historical lock if running > 5m
      if (this.isHistoricalScanning && Date.now() - this.historicalStartedAt > 300000) {
        console.warn('⚠️ Stale historical scan lock auto-recovered.');
        this.isHistoricalScanning = false;
      }
      if (this.isHistoricalScanning) {
        return { fetchedCount: 0, status: 'BUSY', message: 'A historical inbox scan is currently in progress. Please wait a moment.' };
      }
      this.isHistoricalScanning = true;
      this.historicalStartedAt = Date.now();
    } else {
      // Auto-recover stale background lock if a socket ever hung > 90s
      if (this.isBackgroundPolling && Date.now() - this.backgroundStartedAt > this.STALE_LIVE_LOCK_MS) {
        console.warn('⚠️ Stale live IMAP poll lock (>90s) auto-recovered.');
        this.isBackgroundPolling = false;
      }
      if (this.isBackgroundPolling || this.isHistoricalScanning) {
        return { fetchedCount: 0, status: 'BUSY', message: 'Poll already in progress' };
      }
      this.isBackgroundPolling = true;
      this.backgroundStartedAt = Date.now();
    }

    if (!this.hasCredentials()) {
      this.lastPolledAt = new Date();
      if (isHistorical) this.isHistoricalScanning = false;
      else this.isBackgroundPolling = false;
      return {
        fetchedCount: 0,
        status: 'STANDBY',
        message: 'No Gmail App Password configured in server/.env (GMAIL_APP_PASSWORD). Running in simulator/webhook mode.'
      };
    }

    await this.ensureStateLoaded();

    this.lastPolledAt = new Date();

    const host = process.env.IMAP_HOST || 'imap.gmail.com';
    const port = Number(process.env.IMAP_PORT) || 993;
    const user = process.env.GMAIL_USER || process.env.IMAP_USER || 'aguatechengineers@gmail.com';
    const pass = process.env.GMAIL_APP_PASSWORD || process.env.IMAP_PASS || '';

    const client = new ImapFlow({
      host,
      port,
      secure: port === 993,
      auth: { user, pass },
      logger: false,
      tls: { rejectUnauthorized: false },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: isHistorical ? 60000 : 25000
    });

    client.on('error', (err) => {
      console.warn('⚠️ ImapFlow poller socket error caught (safe):', err.message);
    });

    let processedThisRun = 0;
    let repliesThisRun = 0;
    const leadsIngested: any[] = [];
    const downloadedMessages: Array<{ uid: number; source: Buffer; envelopeDate?: Date; envelopeSubject?: string; envelopeFromName?: string; envelopeFromAddr?: string; envelopeMessageId?: string; envelopeInReplyTo?: string }> = [];

    try {
      const imapWork = async () => {
        await client.connect();
        const lock = await client.getMailboxLock('INBOX');

        try {
          const mailboxInfo = client.mailbox as any;
          const currentUidValidity = mailboxInfo?.uidValidity ? String(mailboxInfo.uidValidity) : '';
          const mailboxUidNext = Number(mailboxInfo?.uidNext) || 0;

          if (!isHistorical && currentUidValidity && this.uidValidity && currentUidValidity !== this.uidValidity) {
            console.log(`🔄 Gmail INBOX uidValidity changed (${this.uidValidity} -> ${currentUidValidity}). Resetting UID cursor.`);
            this.lastUid = 0;
            this.processedUids.clear();
          }
          if (!isHistorical && currentUidValidity) {
            this.uidValidity = currentUidValidity;
          }

          if (!isHistorical) {
            // Fast path: zero new messages arrived since lastUid
            if (this.lastUid > 0 && mailboxUidNext > 0 && this.lastUid >= mailboxUidNext - 1) {
              this.lastSuccessfulPollAt = new Date();
              this.lastError = null;
              await this.persistState();
              return;
            }

            let candidateUids: number[] = [];
            if (this.lastUid > 0) {
              const range = `${this.lastUid + 1}:*`;
              const searchRes = await client.search({ uid: range }, { uid: true });
              candidateUids = (Array.isArray(searchRes) ? searchRes : []).filter((u) => u > this.lastUid && !this.processedUids.has(u));
            } else {
              // First live poll after clean startup: inspect past 2 days by UID using fast envelopes first
              const past2Days = new Date();
              past2Days.setDate(past2Days.getDate() - 2);
              const searchRes = await client.search({ since: past2Days }, { uid: true });
              candidateUids = (Array.isArray(searchRes) ? searchRes : []).filter((u) => !this.processedUids.has(u));
            }

            if (candidateUids.length === 0) {
              if (mailboxUidNext > 1 && mailboxUidNext - 1 > this.lastUid) {
                this.lastUid = mailboxUidNext - 1;
              }
              this.lastSuccessfulPollAt = new Date();
              this.lastError = null;
              await this.persistState();
              return;
            }

            // Sort ascending by UID
            candidateUids.sort((a, b) => a - b);

            // Pass 1 (Envelopes ONLY, drain iterator completely before any source fetch!)
            const uidsNeedingSource: number[] = [];
            let maxEnvelopeUid = this.lastUid;

            for await (const msg of client.fetch(candidateUids, { uid: true, envelope: true }, { uid: true })) {
              const uid = Number(msg.uid || 0);
              if (uid > maxEnvelopeUid) maxEnvelopeUid = uid;

              const subj = (msg.envelope?.subject || '').trim();
              const subjLower = subj.toLowerCase();
              const fromAddr = (msg.envelope?.from?.[0]?.address || '').toLowerCase();
              const msgId = (msg.envelope?.messageId || '').trim().toLowerCase();

              // Skip our own outbound mails & system/security noise immediately
              const isOwnMail = fromAddr === user.toLowerCase();
              const isNoise =
                subjLower.includes('connect with buyers') ||
                subjLower.includes('security alert') ||
                subjLower.includes('action required on your sr') ||
                subjLower.includes('finish setting up') ||
                subjLower.includes('2-step verification') ||
                subjLower.includes('showcase your') ||
                subjLower.includes('feedback points') ||
                subjLower.includes('meeting code') ||
                fromAddr.includes('google.com') ||
                fromAddr.includes('no-reply@accounts.google.com');

              const alreadySeenMsgId = Boolean(msgId && this.processedMessageIds.has(msgId));

              if (isOwnMail || isNoise || alreadySeenMsgId) {
                if (uid) this.processedUids.add(uid);
                continue;
              }

              if (uid) uidsNeedingSource.push(uid);
            }

            // Process up to 20 newest emails per live 30s tick so no single tick stalls; any remainder is caught on next ticks
            const MAX_LIVE_BATCH = 20;
            const batchUids = uidsNeedingSource.slice(0, MAX_LIVE_BATCH);

            if (batchUids.length > 0) {
              console.log(`📬 Live Gmail Poll: Fetching ${batchUids.length} new email(s) (${uidsNeedingSource.length} queued)...`);
              for await (const message of client.fetch(batchUids, { uid: true, source: true, envelope: true }, { uid: true })) {
                if (message?.source) {
                  downloadedMessages.push({
                    uid: Number(message.uid || 0),
                    source: message.source,
                    envelopeDate: message.envelope?.date ? new Date(message.envelope.date) : undefined,
                    envelopeSubject: message.envelope?.subject || undefined,
                    envelopeFromName: message.envelope?.from?.[0]?.name || undefined,
                    envelopeFromAddr: message.envelope?.from?.[0]?.address || undefined,
                    envelopeMessageId: message.envelope?.messageId || undefined,
                    envelopeInReplyTo: message.envelope?.inReplyTo || undefined
                  });
                }
              }
            }

            // Advance lastUid safely only up to the last uid actually queued/processed (or maxEnvelopeUid if nothing left in queue)
            if (uidsNeedingSource.length <= MAX_LIVE_BATCH) {
              if (maxEnvelopeUid > this.lastUid) this.lastUid = maxEnvelopeUid;
            } else {
              const lastBatchUid = batchUids[batchUids.length - 1];
              if (lastBatchUid && lastBatchUid > this.lastUid) {
                this.lastUid = lastBatchUid;
              }
            }
          } else {
            // Historical Scan Mode (User-initiated past N days or all 7,000+ emails)
            let candidateSeqs: number[] = [];

            if (options?.searchAll || (options?.fetchHistoricalDays && options.fetchHistoricalDays >= 1000)) {
              console.log(`📥 Searching ${user} for ALL mailbox history (all candidate emails without date limit)...`);
              let searchResult: any;
              try {
                searchResult = await client.search({ all: true });
              } catch (errSearch) {
                searchResult = await client.search({
                  or: [{ from: 'indiamart' }, { from: 'tradeindia' }]
                });
              }
              candidateSeqs = Array.isArray(searchResult) ? searchResult : [];
            } else if (options?.fetchHistoricalDays) {
              const sinceDate = new Date();
              sinceDate.setDate(sinceDate.getDate() - options.fetchHistoricalDays);
              console.log(`📥 Searching ${user} for inquiries since ${sinceDate.toLocaleDateString()} (Past ${options.fetchHistoricalDays} days)...`);
              let searchResult: any;
              try {
                searchResult = await client.search({ since: sinceDate });
              } catch (errSearch) {
                searchResult = await client.search({
                  since: sinceDate,
                  or: [{ from: 'indiamart' }, { from: 'tradeindia' }]
                });
              }
              candidateSeqs = Array.isArray(searchResult) ? searchResult : [];
            }

            if (candidateSeqs.length > 0) {
              console.log(`📥 Found ${candidateSeqs.length} candidate email(s) in ${user} INBOX...`);
              const leadSeqs: number[] = [];

              console.log(`⚡ Pre-filtering ${candidateSeqs.length} candidates via envelope metadata...`);
              for await (const msg of client.fetch(candidateSeqs, { envelope: true })) {
                const subj = (msg.envelope?.subject || '').toLowerCase();
                const fromAddr = (msg.envelope?.from?.[0]?.address || '').toLowerCase();

                const isMarketingOrAdmin =
                  subj.includes('connect with buyers') ||
                  subj.includes('security alert') ||
                  subj.includes('action required on your sr') ||
                  subj.includes('showcase your') ||
                  subj.includes('welcome to') ||
                  subj.includes('payment received') ||
                  subj.includes('invoice') ||
                  subj.includes('tips to') ||
                  subj.includes('feedback points') ||
                  subj.includes('meeting code') ||
                  fromAddr.includes('google.com') ||
                  fromAddr.includes('no-reply@accounts.google.com');

                const isPotentialLead = !isMarketingOrAdmin && (
                  subj.includes('buyer details for') ||
                  subj.includes('enquiry for') ||
                  subj.includes('enquiry') ||
                  subj.includes('inquiry') ||
                  subj.includes('looking for suppliers') ||
                  subj.includes('buylead') ||
                  subj.includes('buy lead') ||
                  subj.includes('requirement') ||
                  subj.includes('quotation') ||
                  fromAddr.includes('indiamart') ||
                  fromAddr.includes('tradeindia')
                );

                if (isPotentialLead) {
                  leadSeqs.push(msg.seq);
                }
              }
              console.log(`🎯 Identified ${leadSeqs.length} genuine lead emails from ${candidateSeqs.length} candidate emails.`);

              const seqsToFetch = leadSeqs.slice(-20000);
              console.log(`🚀 Streaming and ingesting ${seqsToFetch.length} genuine lead email(s)...`);
              for await (const message of client.fetch(seqsToFetch, { source: true, envelope: true })) {
                if (message?.source) {
                  downloadedMessages.push({
                    uid: Number(message.uid || message.seq || 0),
                    source: message.source,
                    envelopeDate: message.envelope?.date ? new Date(message.envelope.date) : undefined,
                    envelopeSubject: message.envelope?.subject || undefined,
                    envelopeFromName: message.envelope?.from?.[0]?.name || undefined,
                    envelopeFromAddr: message.envelope?.from?.[0]?.address || undefined,
                    envelopeMessageId: message.envelope?.messageId || undefined,
                    envelopeInReplyTo: message.envelope?.inReplyTo || undefined
                  });
                }
              }
            }
          }
        } finally {
          try {
            lock.release();
          } catch (e) {}
        }

        try {
          await client.logout();
        } catch (e) {
          try { client.close(); } catch (errClose) {}
        }
      };

      if (!isHistorical) {
        let timerHandle: NodeJS.Timeout | null = null;
        try {
          await Promise.race([
            imapWork(),
            new Promise<never>((_, reject) => {
              timerHandle = setTimeout(() => {
                try { client.close(); } catch (e) {}
                reject(new Error('Live IMAP poll timed out after 45s (auto-recovering)'));
              }, this.LIVE_POLL_TIMEOUT_MS);
            })
          ]);
        } finally {
          if (timerHandle) clearTimeout(timerHandle);
        }
      } else {
        await imapWork();
      }

      // Parse & ingest outside IMAP mailbox lock so connection never stalls
      for (let i = 0; i < downloadedMessages.length; i++) {
        const raw = downloadedMessages[i];
        try {
          const parsed = await simpleParser(raw.source);
          const subject = parsed.subject || raw.envelopeSubject || '';
          const fromAddress = parsed.from?.value?.[0]?.address || raw.envelopeFromAddr || '';
          const fromName = parsed.from?.value?.[0]?.name || raw.envelopeFromName || '';
          const fromHeader = fromName ? `"${fromName}" <${fromAddress}>` : (parsed.from?.text || fromAddress);
          const textContent = parsed.text || '';
          const htmlContent = typeof parsed.html === 'string' ? parsed.html : '';
          const combinedBody = htmlContent ? `${textContent}\n${htmlContent}` : textContent;
          const emailDate = raw.envelopeDate || (parsed.date ? new Date(parsed.date) : new Date());
          const messageId = parsed.messageId || raw.envelopeMessageId || undefined;
          const inReplyTo = parsed.inReplyTo || raw.envelopeInReplyTo || undefined;

          const isAdministrative =
            subject.toLowerCase().includes('security alert') ||
            subject.toLowerCase().includes('action required on your sr') ||
            subject.toLowerCase().includes('finish setting up') ||
            subject.toLowerCase().includes('2-step verification') ||
            fromAddress.toLowerCase().includes('google.com');

          if (!isAdministrative && fromAddress.toLowerCase() !== user.toLowerCase()) {
            const result = await LeadAutomationOrchestrator.processIncomingEmail(
              subject,
              combinedBody,
              fromHeader,
              emailDate,
              messageId,
              inReplyTo
            );

            if (result?.emailResult?.status === 'CUSTOMER_REPLY_RECORDED') {
              repliesThisRun++;
              this.repliesProcessedCount++;
            } else if (result && result.lead && result.leadId && !result.emailResult?.status?.includes('SKIPPED')) {
              console.log(`✅ Ingested live lead: ${result.lead.buyerName} (${result.lead.productName})`);
              processedThisRun++;
              this.emailsProcessedCount++;
              leadsIngested.push(result.lead);

              LeadAutomationOrchestrator.broadcastEvent('NEW_LEAD_INGESTED', { lead: result.lead });
            }
          }

          if (raw.uid) this.processedUids.add(raw.uid);
          if (messageId) this.rememberMessageId(messageId);
        } catch (msgErr: any) {
          console.warn(`Could not parse email UID #${raw.uid}:`, msgErr.message);
        }

        if (isHistorical && ((i + 1) % 50 === 0 || i + 1 === downloadedMessages.length)) {
          console.log(`⏳ Ingestion Progress: ${i + 1} / ${downloadedMessages.length} checked (${processedThisRun} new leads added)...`);
        }
      }

      if (!isHistorical) {
        if (this.processedUids.size > 5000) {
          this.processedUids.clear();
        }
        this.lastSuccessfulPollAt = new Date();
        this.lastError = null;
        await this.persistState();
      }

      return {
        fetchedCount: processedThisRun + repliesThisRun,
        status: 'SUCCESS',
        message: `Checked ${downloadedMessages.length} email(s): ${processedThisRun} new lead(s), ${repliesThisRun} customer reply/replies.`,
        leadsIngested
      };
    } catch (err: any) {
      console.error('❌ IMAP Poll error:', err.message);
      this.lastError = err.message;
      try { client.close(); } catch (e) {}
      return {
        fetchedCount: processedThisRun,
        status: 'ERROR',
        message: `IMAP error: ${err.message}`
      };
    } finally {
      if (isHistorical) {
        this.isHistoricalScanning = false;
      } else {
        this.isBackgroundPolling = false;
      }
    }
  }
}
