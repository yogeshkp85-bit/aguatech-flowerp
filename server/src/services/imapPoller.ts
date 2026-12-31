import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import fs from 'fs';
import path from 'path';
import { prisma } from '../db';
import { LeadAutomationOrchestrator } from './leadAutomation';
import { EmailValidatorService } from './emailValidatorService';
import { EmailThreadService } from './emailThreadService';
import { UserMailboxService } from './userMailboxService';
import { OldErpDocSyncService } from './oldErpDocSyncService';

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
  cooldownUntil: Date | null;
  usingPersistentConnection: boolean;
}

interface PersistedImapState {
  uidValidity: string;
  lastUid: number;
  lastSuccessfulPollAt?: string;
}

function formatImapError(err: any): string {
  if (!err) return 'Unknown IMAP error';
  const respText = typeof err.responseText === 'string' ? err.responseText.trim() : '';
  const msg = typeof err.message === 'string' ? err.message.trim() : '';
  if (respText && msg && !respText.toLowerCase().includes(msg.toLowerCase())) {
    return `${respText} (${msg})`;
  }
  return respText || msg || 'Unknown IMAP error';
}

export class ImapPollerService {
  private static timer: NodeJS.Timeout | null = null;
  private static personalMailboxTimer: NodeJS.Timeout | null = null;
  private static realtimeTriggerTimer: NodeJS.Timeout | null = null;
  private static isBackgroundPolling: boolean = false;
  private static backgroundRunId: number = 0;
  private static isSyncingPersonalMailboxes: boolean = false;
  private static backgroundStartedAt: number = 0;
  private static isHistoricalScanning: boolean = false;
  private static historicalStartedAt: number = 0;
  private static lastPolledAt: Date | null = null;
  private static lastSuccessfulPollAt: Date | null = null;
  private static emailsProcessedCount: number = 0;
  private static repliesProcessedCount: number = 0;
  private static lastError: string | null = null;
  private static pollingIntervalSeconds: number = 45;

  // Single persistent IMAP client so we NEVER churn connections or trip Gmail's 15-connection cap
  private static persistentClient: ImapFlow | null = null;
  private static cooldownUntil: number = 0;
  private static consecutiveTooManyConns: number = 0;

  // UID + Message-ID deduplication state for fast continuous live polling
  private static stateLoaded: boolean = false;
  private static uidValidity: string = '';
  private static lastUid: number = 0;
  private static processedUids: Set<number> = new Set();
  private static processedMessageIds: Set<string> = new Set();

  private static readonly STATE_CONFIG_KEY = 'IMAP_POLLER_STATE';
  private static readonly LIVE_POLL_TIMEOUT_MS = 45000;
  private static readonly STALE_LIVE_LOCK_MS = 120000;
  private static readonly MAX_INGEST_LOOP_MS = 65000;

  private static withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      promise.then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });
  }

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
    const rawUser = process.env.GMAIL_USER || process.env.IMAP_USER || 'info@aguatech.in';
    const user = rawUser.trim().toLowerCase() === 'aguatechengineers@gmail.com' ? 'info@aguatech.in' : rawUser.trim();
    const host = process.env.IMAP_HOST || 'imap.gmail.com';
    const hasCreds = this.hasCredentials();
    const inCooldown = this.cooldownUntil > Date.now();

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
      lastUid: this.lastUid,
      cooldownUntil: inCooldown ? new Date(this.cooldownUntil) : null,
      usingPersistentConnection: Boolean(this.persistentClient?.usable)
    };
  }

  /**
   * Gracefully close and discard any existing persistent IMAP socket
   */
  private static async resetPersistentClient(): Promise<void> {
    const existing = this.persistentClient;
    this.persistentClient = null;
    if (!existing) return;
    try {
      await Promise.race([
        existing.logout().catch(() => { }),
        new Promise((r) => setTimeout(r, 2000))
      ]);
    } catch (e) { }
    try {
      existing.close();
    } catch (e) { }
  }

  /**
   * Get or establish the single persistent IMAP client (1 socket total per process)
   */
  private static async getOrCreatePersistentClient(): Promise<ImapFlow> {
    if (this.persistentClient && this.persistentClient.usable) {
      return this.persistentClient;
    }

    await this.resetPersistentClient();

    const host = process.env.IMAP_HOST || 'imap.gmail.com';
    const port = Number(process.env.IMAP_PORT) || 993;
    const rawUser = process.env.GMAIL_USER || process.env.IMAP_USER || 'info@aguatech.in';
    const user = rawUser.trim().toLowerCase() === 'aguatechengineers@gmail.com' ? 'info@aguatech.in' : rawUser.trim();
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
      socketTimeout: 60000
    });

    client.on('error', (err) => {
      console.warn('⚠️ ImapFlow persistent socket error caught (safe):', formatImapError(err));
      if (this.persistentClient === client) {
        this.persistentClient = null;
      }
    });

    client.once('close', () => {
      if (this.persistentClient === client) {
        this.persistentClient = null;
      }
    });

    // Real-time IMAP IDLE notification when a genuinely new email arrives in INBOX
    client.on('exists', (data: any) => {
      if (data && typeof data.prevCount === 'number' && data.count <= data.prevCount) {
        return;
      }
      if (!this.isBackgroundPolling && !this.isHistoricalScanning) {
        if (this.realtimeTriggerTimer) clearTimeout(this.realtimeTriggerTimer);
        this.realtimeTriggerTimer = setTimeout(() => {
          this.realtimeTriggerTimer = null;
          if (!this.isBackgroundPolling && !this.isHistoricalScanning && this.cooldownUntil <= Date.now()) {
            console.log(`⚡ Gmail IDLE Push (${data?.count || 'new'} msgs in INBOX): Triggering immediate fetch...`);
            this.pollOnce().catch(() => { });
          }
        }, 1500);
      }
    });

    await client.connect();
    this.persistentClient = client;
    return client;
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
      // Retry next cycle if DB not ready
    }

    try {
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
        } catch (e) { }
      }
      for (const a of recentReplies) {
        if (!a.metadataJson) continue;
        try {
          const parsed = JSON.parse(a.metadataJson);
          if (parsed?.messageId) this.rememberMessageId(String(parsed.messageId));
        } catch (e) { }
      }
    } catch (e) { }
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
    } catch (e) { }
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

    this.cooldownUntil = 0;
    this.consecutiveTooManyConns = 0;
    this.resetPersistentClient().catch(() => { });

    if (creds.user) {
      this.lastUid = 0;
      this.uidValidity = '';
      this.processedUids.clear();
    }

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
   * Test IMAP connection (reuses persistent connection if already connected & same creds to avoid extra sockets)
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

    if (this.persistentClient?.usable && (!creds?.user || creds.user === (process.env.GMAIL_USER || ''))) {
      return { success: true, message: `Persistent connection to ${host} as ${user} is already ACTIVE!` };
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
      console.warn('⚠️ ImapFlow test client error:', formatImapError(err));
    });

    try {
      await client.connect();
      await client.logout();
      return { success: true, message: `Successfully connected to ${host} as ${user}!` };
    } catch (err: any) {
      try { client.close(); } catch (e) { }
      return { success: false, message: `IMAP connection failed: ${formatImapError(err)}` };
    }
  }

  /**
   * Starts background recurring live polling + IDLE push watcher
   */
  public static startPolling(intervalSeconds = 30): void {
    this.pollingIntervalSeconds = intervalSeconds;
    if (this.timer) {
      clearInterval(this.timer);
    }

    console.log(`📡 Aguatech Autonomous IMAP Poller initiated (${intervalSeconds}s persistent single-socket + IDLE cycle)...`);

    setTimeout(() => {
      this.pollOnce().catch(() => { });
    }, 3000);

    this.timer = setInterval(() => {
      this.pollOnce().catch(() => { });
    }, intervalSeconds * 1000);

    if (this.personalMailboxTimer) {
      clearInterval(this.personalMailboxTimer);
    }
    setTimeout(() => {
      this.syncConnectedSalesMailboxes().catch(() => { });
    }, 15000);
    this.personalMailboxTimer = setInterval(() => {
      this.syncConnectedSalesMailboxes().catch(() => { });
    }, 90_000);
  }

  /**
   * Stops background recurring polling
   */
  public static stopPolling(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.personalMailboxTimer) {
      clearInterval(this.personalMailboxTimer);
      this.personalMailboxTimer = null;
    }
    this.resetPersistentClient().catch(() => { });
    console.log('🛑 Aguatech IMAP Poller stopped.');
  }

  /**
   * Connects/reuses the single persistent IMAP socket, inspects new UIDs (or runs chunked historical scan),
   * parses lead data & customer replies safely outside any mailbox lock.
   */
  public static async pollOnce(options?: {
    fetchHistoricalDays?: number;
    searchAll?: boolean;
    force?: boolean;
  }): Promise<{ fetchedCount: number; status: string; message: string; leadsIngested?: any[] }> {
    const isHistorical = Boolean(options?.fetchHistoricalDays || options?.searchAll);

    if (!isHistorical && !options?.force && this.cooldownUntil > Date.now()) {
      const waitSec = Math.ceil((this.cooldownUntil - Date.now()) / 1000);
      return {
        fetchedCount: 0,
        status: 'COOLDOWN',
        message: `Gmail rate-limit cooldown active (${waitSec}s remaining): ${this.lastError || 'Too many simultaneous connections'}`
      };
    }

    let myRunId = 0;
    if (isHistorical) {
      if (this.isHistoricalScanning && Date.now() - this.historicalStartedAt > 300000) {
        console.warn('⚠️ Stale historical scan lock auto-recovered.');
        this.isHistoricalScanning = false;
      }
      if (this.isHistoricalScanning) {
        return { fetchedCount: 0, status: 'BUSY', message: 'A historical inbox scan is currently in progress. Please wait a moment.' };
      }
      // Wait briefly if a background poll is mid-flight so we never open 2 connections in parallel
      const waitStart = Date.now();
      while (this.isBackgroundPolling && Date.now() - waitStart < 10000) {
        await new Promise((r) => setTimeout(r, 250));
      }
      this.isHistoricalScanning = true;
      this.historicalStartedAt = Date.now();
    } else {
      if (this.isBackgroundPolling && Date.now() - this.backgroundStartedAt > this.STALE_LIVE_LOCK_MS) {
        console.warn('⚠️ Stale live IMAP poll lock (>120s) auto-recovered; cancelling superseded run.');
        this.backgroundRunId++;
        this.isBackgroundPolling = false;
        this.resetPersistentClient().catch(() => { });
      }
      if (this.isBackgroundPolling || this.isHistoricalScanning) {
        return { fetchedCount: 0, status: 'BUSY', message: 'Poll already in progress' };
      }
      this.isBackgroundPolling = true;
      this.backgroundStartedAt = Date.now();
      myRunId = ++this.backgroundRunId;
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

    const rawUser = process.env.GMAIL_USER || process.env.IMAP_USER || 'info@aguatech.in';
    const user = rawUser.trim().toLowerCase() === 'aguatechengineers@gmail.com' ? 'info@aguatech.in' : rawUser.trim();
    let processedThisRun = 0;
    let repliesThisRun = 0;
    const leadsIngested: any[] = [];
    const downloadedMessages: Array<{ uid: number; source: Buffer; envelopeDate?: Date; envelopeSubject?: string; envelopeFromName?: string; envelopeFromAddr?: string; envelopeMessageId?: string; envelopeInReplyTo?: string }> = [];

    let client: ImapFlow | null = null;

    try {
      const imapWork = async () => {
        client = await this.getOrCreatePersistentClient();
        try {
          await client.noop();
        } catch (noopErr) {
          console.log('🔄 IMAP socket stale on poll heartbeat. Reconnecting fresh socket...');
          await this.resetPersistentClient();
          client = await this.getOrCreatePersistentClient();
        }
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
            let candidateUids: number[] = [];
            if (this.lastUid > 0) {
              const range = `${this.lastUid + 1}:*`;
              const searchRes = await client.search({ uid: range }, { uid: true });
              candidateUids = (Array.isArray(searchRes) ? searchRes : []).filter((u) => u > this.lastUid && !this.processedUids.has(u));
            } else {
              const past2Days = new Date();
              past2Days.setDate(past2Days.getDate() - 2);
              const searchRes = await client.search({ since: past2Days }, { uid: true });
              candidateUids = (Array.isArray(searchRes) ? searchRes : []).filter((u) => !this.processedUids.has(u));
            }

            // Continuous Inquiry Safety Net: Check past 3 days for any missed TradeIndia, IndiaMART, or Direct customer inquiries
            try {
              const past3Days = new Date();
              past3Days.setDate(past3Days.getDate() - 3);
              const inquiryUids = await client.search(
                {
                  since: past3Days,
                  or: [
                    { from: 'tradeindia' },
                    { from: 'rfis.tradeindia.com' },
                    { from: 'indiamart' },
                    { from: 'buyershelpdesk@indiamart.com' },
                    { subject: 'enquiry' },
                    { subject: 'inquiry' },
                    { subject: 'requirement' },
                    { subject: 'quotation' },
                    { subject: 'rfq' }
                  ]
                },
                { uid: true }
              );
              if (Array.isArray(inquiryUids)) {
                for (const mu of inquiryUids) {
                  if (!this.processedUids.has(mu) && !candidateUids.includes(mu)) {
                    candidateUids.push(mu);
                  }
                }
              }

              // Active Bounce Sentinel: also pull recent bounce notices from INBOX so they get auto-processed & trashed
              const bounceUids = await client.search(
                { since: past3Days, or: [{ from: 'mailer-daemon' }, { from: 'postmaster' }, { from: 'trendmicro' }] },
                { uid: true }
              );
              if (Array.isArray(bounceUids)) {
                for (const bu of bounceUids) {
                  if (!candidateUids.includes(bu)) {
                    candidateUids.push(bu);
                  }
                }
              }
            } catch (errMkt) { }

            if (candidateUids.length === 0) {
              this.lastSuccessfulPollAt = new Date();
              this.lastError = null;
              this.consecutiveTooManyConns = 0;
              this.cooldownUntil = 0;
              await this.persistState();
              return;
            }

            candidateUids.sort((a, b) => b - a); // Freshest inquiries first

            const uidsNeedingSource: number[] = [];
            let maxEnvelopeUid = this.lastUid;

            // Chunk envelopes by 250 UIDs so IMAP command lines stay compact
            for (let cIdx = 0; cIdx < candidateUids.length; cIdx += 250) {
              const chunk = candidateUids.slice(cIdx, cIdx + 250);
              for await (const msg of client.fetch(chunk, { uid: true, envelope: true, size: true }, { uid: true })) {
                const uid = Number(msg.uid || 0);
                if (uid > maxEnvelopeUid) maxEnvelopeUid = uid;
                if (Number(msg.size || 0) > 15 * 1024 * 1024) {
                  if (uid) this.processedUids.add(uid);
                  continue;
                }

                const subj = (msg.envelope?.subject || '').trim();
                const subjLower = subj.toLowerCase();
                const fromAddr = (msg.envelope?.from?.[0]?.address || '').toLowerCase();
                const msgId = (msg.envelope?.messageId || '').trim().toLowerCase();

                const isBounce =
                  fromAddr.includes('mailer-daemon') ||
                  fromAddr.includes('postmaster') ||
                  fromAddr.includes('trendmicro') ||
                  fromAddr.includes('mail-delivery') ||
                  (fromAddr.includes('googlemail.com') && (fromAddr.includes('daemon') || fromAddr.includes('delivery'))) ||
                  subjLower.includes('delivery status notification') ||
                  subjLower.includes('undelivered mail') ||
                  subjLower.includes('failure notice') ||
                  subjLower.includes('address not found') ||
                  subjLower.includes('recipient inbox full') ||
                  subjLower.includes('could not be delivered') ||
                  subjLower.includes("couldn't be delivered") ||
                  subjLower.includes("wasn't delivered") ||
                  subjLower.includes('delivery incomplete');

                const isOwnMail = !isBounce && fromAddr === user.toLowerCase();
                const isNoise = !isBounce && (
                  subjLower.includes('connect with buyers') ||
                  subjLower.includes('security alert') ||
                  subjLower.includes('action required on your sr') ||
                  subjLower.includes('finish setting up') ||
                  subjLower.includes('2-step verification') ||
                  subjLower.includes('showcase your') ||
                  subjLower.includes('feedback points') ||
                  subjLower.includes('meeting code') ||
                  (fromAddr.includes('google.com') && !fromAddr.includes('mailer-daemon')) ||
                  fromAddr.includes('no-reply@accounts.google.com')
                );

                const alreadySeenMsgId = !isBounce && Boolean(msgId && this.processedMessageIds.has(msgId));

                if (isOwnMail || isNoise || alreadySeenMsgId) {
                  if (uid) this.processedUids.add(uid);
                  continue;
                }

                if (uid) uidsNeedingSource.push(uid);
              }
            }

            const MAX_LIVE_BATCH = 12;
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

            if (uidsNeedingSource.length <= MAX_LIVE_BATCH) {
              if (maxEnvelopeUid > this.lastUid) this.lastUid = maxEnvelopeUid;
            } else {
              const maxBatchUid = Math.max(...batchUids);
              if (maxBatchUid > this.lastUid) {
                this.lastUid = maxBatchUid;
              }
            }
          } else {
            // Historical Scan Mode (Chunked UID search + fetch so large mailboxes never exceed IMAP line limits)
            let candidateUids: number[] = [];

            if (options?.searchAll || (options?.fetchHistoricalDays && options.fetchHistoricalDays >= 1000)) {
              console.log(`📥 Searching ${user} for ALL mailbox history...`);
              try {
                const sr = await client.search({ all: true }, { uid: true });
                candidateUids = Array.isArray(sr) ? sr : [];
              } catch (errSearch) {
                const sr = await client.search(
                  { or: [{ from: 'indiamart' }, { from: 'tradeindia' }] },
                  { uid: true }
                );
                candidateUids = Array.isArray(sr) ? sr : [];
              }
            } else if (options?.fetchHistoricalDays) {
              const sinceDate = new Date();
              sinceDate.setDate(sinceDate.getDate() - options.fetchHistoricalDays);
              console.log(`📥 Searching ${user} for inquiries since ${sinceDate.toLocaleDateString()} (Past ${options.fetchHistoricalDays} days)...`);
              try {
                const sr = await client.search({ since: sinceDate }, { uid: true });
                candidateUids = Array.isArray(sr) ? sr : [];
              } catch (errSearch) {
                const sr = await client.search(
                  { since: sinceDate, or: [{ from: 'indiamart' }, { from: 'tradeindia' }] },
                  { uid: true }
                );
                candidateUids = Array.isArray(sr) ? sr : [];
              }
            }

            if (candidateUids.length > 0) {
              console.log(`📥 Found ${candidateUids.length} candidate email(s) in ${user} INBOX...`);
              const leadUids: number[] = [];

              console.log(`⚡ Pre-filtering ${candidateUids.length} candidates via chunked envelope metadata...`);
              for (let idx = 0; idx < candidateUids.length; idx += 400) {
                const chunk = candidateUids.slice(idx, idx + 400);
                for await (const msg of client.fetch(chunk, { uid: true, envelope: true }, { uid: true })) {
                  const subj = (msg.envelope?.subject || '').toLowerCase();
                  const fromAddr = (msg.envelope?.from?.[0]?.address || '').toLowerCase();
                  const msgId = (msg.envelope?.messageId || '').trim().toLowerCase();

                  if (msgId && this.processedMessageIds.has(msgId)) continue;

                  const isBounce =
                    fromAddr.includes('mailer-daemon') ||
                    fromAddr.includes('postmaster') ||
                    fromAddr.includes('trendmicro') ||
                    fromAddr.includes('mail-delivery') ||
                    (fromAddr.includes('googlemail.com') && (fromAddr.includes('daemon') || fromAddr.includes('delivery'))) ||
                    subj.includes('delivery status notification') ||
                    subj.includes('undelivered mail') ||
                    subj.includes('failure notice') ||
                    subj.includes('address not found') ||
                    subj.includes('recipient inbox full') ||
                    subj.includes('could not be delivered') ||
                    subj.includes("couldn't be delivered") ||
                    subj.includes("wasn't delivered") ||
                    subj.includes('delivery incomplete');

                  const isMarketingOrAdmin = !isBounce && (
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
                    (fromAddr.includes('google.com') && !fromAddr.includes('mailer-daemon')) ||
                    fromAddr.includes('no-reply@accounts.google.com')
                  );

                  const isPotentialLead = isBounce || (!isMarketingOrAdmin && (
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
                  ));

                  if (isPotentialLead && msg.uid) {
                    leadUids.push(Number(msg.uid));
                  }
                }
              }
              console.log(`🎯 Identified ${leadUids.length} new/candidate lead emails from ${candidateUids.length} mailbox entries.`);

              const uidsToFetch = leadUids.slice(-20000);
              for (let idx = 0; idx < uidsToFetch.length; idx += 100) {
                const batch = uidsToFetch.slice(idx, idx + 100);
                for await (const message of client.fetch(batch, { uid: true, source: true, envelope: true }, { uid: true })) {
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
            }
          }
        } finally {
          // Release lock (keeps persistent client alive in IMAP IDLE on the SAME single connection!)
          try {
            lock.release();
          } catch (e) { }
        }
      };

      if (!isHistorical) {
        let timerHandle: NodeJS.Timeout | null = null;
        try {
          await Promise.race([
            imapWork(),
            new Promise<never>((_, reject) => {
              timerHandle = setTimeout(() => {
                this.resetPersistentClient().catch(() => { });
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

      // Parse & ingest outside IMAP mailbox lock
      const ingestLoopStart = Date.now();
      const bounceUidsToTrash: number[] = [];
      for (let i = 0; i < downloadedMessages.length; i++) {
        if (!isHistorical && myRunId !== this.backgroundRunId) {
          console.warn('⚠️ Superseded IMAP poll run stopping cleanly to prevent DB/lock pileup.');
          break;
        }
        if (!isHistorical && Date.now() - ingestLoopStart > this.MAX_INGEST_LOOP_MS) {
          console.warn(`⚠️ Live IMAP ingest loop hit ${this.MAX_INGEST_LOOP_MS}ms budget at ${i}/${downloadedMessages.length}; continuing next cycle.`);
          break;
        }
        const raw = downloadedMessages[i];
        try {
          const parsed = await this.withTimeout(
            simpleParser(raw.source),
            12000,
            `simpleParser UID #${raw.uid}`
          );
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

          // ------------------------------------------------------------------
          // BOUNCE SENTINEL: Detect Delivery Incomplete / Mailer-Daemon Bounces
          // ------------------------------------------------------------------
          const bounceInfo = EmailValidatorService.parseBounceNotice(combinedBody, subject, fromHeader);
          if (bounceInfo.isBounce) {
            console.log(`🔍 [BOUNCE NOTICE DETECTED] From: ${fromHeader} | Subject: "${subject}" | Recipient: ${bounceInfo.bouncedEmail || 'unknown'}`);
            if (bounceInfo.bouncedEmail) {
              try {
                const bouncedLead = await prisma.lead.findFirst({
                  where: {
                    OR: [
                      { email: bounceInfo.bouncedEmail },
                      { email: bounceInfo.bouncedEmail.toLowerCase() }
                    ]
                  }
                });

                if (bouncedLead) {
                  await prisma.lead.update({
                    where: { id: bouncedLead.id },
                    data: {
                      autoReplyEmailStatus: 'BOUNCED',
                      autoFollowupStopped: true,
                      followupStatus: 'BOUNCED'
                    }
                  });

                  await prisma.leadActivity.create({
                    data: {
                      leadId: bouncedLead.id,
                      type: 'EMAIL_BOUNCED',
                      summary: `⚠️ Automated Email Delivery Incomplete / Bounced (${bounceInfo.bouncedEmail})`,
                      content: `Notice from Mail Delivery Subsystem (${fromHeader}):\nSubject: "${subject}"\nReason: ${bounceInfo.bounceReason}.\nAll future automated email follow-ups stopped. WhatsApp contact recommended for customer phone ${bouncedLead.phone || 'N/A'}.`,
                      authorName: 'Aguatech Bounce Sentinel',
                      authorRole: 'SYSTEM'
                    }
                  });

                  LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
                    leadId: bouncedLead.id,
                    autoReplyEmailStatus: 'BOUNCED',
                    autoFollowupStopped: true
                  });

                  console.log(`🛑 [BOUNCE PROCESSED] Lead ${bouncedLead.buyerName} <${bounceInfo.bouncedEmail}> marked BOUNCED. Future email follow-ups halted.`);
                } else {
                  console.log(`ℹ️ [BOUNCE NOTICE] Bounced email <${bounceInfo.bouncedEmail}> not found in active leads table.`);
                }
              } catch (bErr: any) {
                console.warn(`Error updating bounced lead for ${bounceInfo.bouncedEmail}:`, bErr.message);
              }
            }

            if (raw.uid) {
              bounceUidsToTrash.push(raw.uid);
              this.processedUids.add(raw.uid);
            }
            if (messageId) this.rememberMessageId(messageId);
            continue;
          }

          const isAdministrative =
            subject.toLowerCase().includes('security alert') ||
            subject.toLowerCase().includes('action required on your sr') ||
            subject.toLowerCase().includes('finish setting up') ||
            subject.toLowerCase().includes('2-step verification') ||
            fromAddress.toLowerCase().includes('google.com');

          const isFromAguatech =
            fromAddress.toLowerCase().includes('@aguatech.in') ||
            fromAddress.toLowerCase().includes('aguatechengineers@gmail.com') ||
            fromAddress.toLowerCase().includes('aguatechengg@gmail.com') ||
            fromName.toLowerCase().includes('aguatech');

          if (!isAdministrative && !isFromAguatech && fromAddress.toLowerCase() !== user.toLowerCase()) {
            const result = await this.withTimeout(
              LeadAutomationOrchestrator.processIncomingEmail(
                subject,
                combinedBody,
                fromHeader,
                emailDate,
                messageId,
                inReplyTo
              ),
              20000,
              `processIncomingEmail UID #${raw.uid}`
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
          console.warn(`Could not parse/ingest email UID #${raw.uid}:`, msgErr.message);
          // Mark timed-out/poison messages as seen so they cannot wedge future polls in an infinite retry loop
          if (!isHistorical) {
            if (raw.uid) this.processedUids.add(raw.uid);
            if (raw.envelopeMessageId) this.rememberMessageId(raw.envelopeMessageId);
          }
        }

        if (isHistorical && ((i + 1) % 50 === 0 || i + 1 === downloadedMessages.length)) {
          console.log(`⏳ Ingestion Progress: ${i + 1} / ${downloadedMessages.length} checked (${processedThisRun} new leads added)...`);
        }
      }

      // Automatically clean bounce notice messages from INBOX to [Gmail]/Trash
      if (bounceUidsToTrash.length > 0) {
        try {
          const trashClient = await this.getOrCreatePersistentClient();
          const trashLock = await trashClient.getMailboxLock('INBOX');
          try {
            await trashClient.messageMove(bounceUidsToTrash, '[Gmail]/Trash');
            console.log(`🗑️ [BOUNCE AUTO-TRASH] Successfully moved ${bounceUidsToTrash.length} bounce notice(s) to [Gmail]/Trash.`);
          } finally {
            trashLock.release();
          }
        } catch (tErr: any) {
          console.warn('Notice: Could not auto-trash bounce notice:', tErr.message);
        }
      }

      if (!isHistorical && myRunId === this.backgroundRunId) {
        if (this.processedUids.size > 5000) {
          this.processedUids.clear();
        }
        this.lastSuccessfulPollAt = new Date();
        this.lastError = null;
        this.consecutiveTooManyConns = 0;
        this.cooldownUntil = 0;
        await this.withTimeout(this.persistState(), 10000, 'IMAP persistState').catch(() => { });
      }

      return {
        fetchedCount: processedThisRun + repliesThisRun,
        status: 'SUCCESS',
        message: `Checked ${downloadedMessages.length} email(s): ${processedThisRun} new lead(s), ${repliesThisRun} customer reply/replies.`,
        leadsIngested
      };
    } catch (err: any) {
      const detailedErr = formatImapError(err);
      console.error('❌ IMAP Poll error:', detailedErr);
      this.lastError = detailedErr;
      await this.resetPersistentClient();

      // Back off if Gmail reports simultaneous-connection exhaustion (e.g. local antivirus mail shield / multiple clients)
      if (detailedErr.toLowerCase().includes('too many simultaneous connections')) {
        this.consecutiveTooManyConns++;
        const backoffMs = Math.min(300000, 90000 * this.consecutiveTooManyConns); // 90s -> 180s -> 270s -> 300s
        this.cooldownUntil = Date.now() + backoffMs;
        this.lastError = `Too many simultaneous Gmail connections (limit 15 across devices/AV Mail Shield). Backing off ${Math.round(backoffMs / 1000)}s cleanly.`;
      }

      return {
        fetchedCount: processedThisRun,
        status: 'ERROR',
        message: `IMAP error: ${this.lastError}`
      };
    } finally {
      if (isHistorical) {
        this.isHistoricalScanning = false;
      } else if (myRunId === this.backgroundRunId) {
        this.isBackgroundPolling = false;
      }
    }
  }

  private static async getSecondarySearchMailboxes(extraEmails?: Array<string | null | undefined>): Promise<Array<{ email: string; appPassword: string }>> {
    try {
      const connected = await UserMailboxService.getConnectedMailboxesForImap();
      const desired = new Set<string>(['marketing@aguatech.in']);
      for (const raw of extraEmails || []) {
        const clean = String(raw || '').trim().toLowerCase();
        if (clean && clean.includes('@')) desired.add(clean);
      }
      return connected
        .filter((mb) => desired.has(mb.email.toLowerCase()))
        .map((mb) => ({ email: mb.email, appPassword: mb.appPassword }));
    } catch {
      return [];
    }
  }

  private static async openAllMailOrInbox(client: ImapFlow): Promise<{ targetMailbox: string; lock: any }> {
    let targetMailbox = '[Gmail]/All Mail';
    try {
      const mailboxes = await client.list();
      const allMailEntry = mailboxes.find(m => m.specialUse === '\\All' || m.path.includes('All Mail'));
      if (allMailEntry) {
        targetMailbox = allMailEntry.path;
      }
    } catch { }

    try {
      const lock = await client.getMailboxLock(targetMailbox);
      return { targetMailbox, lock };
    } catch {
      targetMailbox = 'INBOX';
      const lock = await client.getMailboxLock(targetMailbox);
      return { targetMailbox, lock };
    }
  }

  private static async runWithShortLivedImap<T>(
    creds: { email: string; appPassword: string },
    fn: (client: ImapFlow) => Promise<T>
  ): Promise<T> {
    const client = new ImapFlow({
      host: process.env.IMAP_HOST || 'imap.gmail.com',
      port: Number(process.env.IMAP_PORT) || 993,
      secure: (Number(process.env.IMAP_PORT) || 993) === 993,
      auth: { user: creds.email, pass: creds.appPassword },
      logger: false,
      tls: { rejectUnauthorized: false },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });
    client.on('error', () => { });
    try {
      await client.connect();
      return await fn(client);
    } finally {
      try {
        if (client.usable) await client.logout();
      } catch { }
      try {
        client.close();
      } catch { }
    }
  }

  /**
   * Two-Way Live Gmail Verifier:
   * Connects to Gmail via IMAP across info@aguatech.in and marketing@aguatech.in (migrated aguatechengg@gmail.com archive),
   * searches [Gmail]/All Mail (or INBOX), and verifies whether an email was sent to or received from a customer/quotation.
   */
  public static async verifyQuotationEmailInGmail(query: {
    customerEmail?: string;
    quotationNumber?: string;
    customerCompany?: string;
    customerName?: string;
    repEmail?: string;
  }): Promise<{
    found: boolean;
    status: 'VERIFIED_DELIVERED' | 'CUSTOMER_INQUIRY_ONLY' | 'NOT_FOUND' | 'ERROR';
    matchedEmail?: {
      uid: number;
      date: string;
      formattedDate: string;
      from: string;
      to: string;
      cc?: string;
      subject: string;
      messageId?: string;
      inReplyTo?: string;
      references?: string[];
      threadId?: string;
      channel: 'AGUATECH_CORPORATE_WEBMAIL' | 'GOOGLE_SMTP' | 'EXTERNAL_INCOMING' | 'OTHER';
      isSentFromAguatech: boolean;
      isDeliveredToCustomer: boolean;
      summaryNote: string;
    };
    allMatches?: Array<{
      uid: number;
      date: string;
      from: string;
      to: string;
      cc?: string;
      subject: string;
      messageId?: string;
    }>;
    threadCandidates?: Array<{
      threadKey: string;
      rootSubject: string;
      replySubject: string;
      messageId: string;
      inReplyTo?: string;
      references: string[];
      date: string;
      formattedDate: string;
      timestamp: number;
      from: string;
      to: string;
      cc: string;
      messageCount: number;
      isSentFromAguatech: boolean;
      isDeliveredToCustomer: boolean;
      channel: string;
    }>;
    mailboxSearched?: string;
    message: string;
  }> {
    const secondaryMailboxes = await this.getSecondarySearchMailboxes([query.repEmail]);
    if (!this.hasCredentials() && secondaryMailboxes.length === 0) {
      return {
        found: false,
        status: 'NOT_FOUND',
        message: 'No Gmail IMAP credentials configured in server/.env (GMAIL_APP_PASSWORD) or connected sales mailboxes.'
      };
    }

    // Wait briefly if live background polling is currently active so we don't conflict on primary persistent socket
    const waitStart = Date.now();
    while (this.isBackgroundPolling && Date.now() - waitStart < 6000) {
      await new Promise((r) => setTimeout(r, 200));
    }

    const targetEmail = (query.customerEmail || '').trim().toLowerCase();
    const qNum = (query.quotationNumber || '').trim();
    const baseQNum = qNum.replace(/-R\d+$/i, '');
    const comp = (query.customerCompany || '').trim();

    const searchQueries: any[] = [];
    if (targetEmail) {
      searchQueries.push({ from: targetEmail });
      searchQueries.push({ to: targetEmail });
      searchQueries.push({ cc: targetEmail });
      // { text } catches forwarded inquiry chains (e.g. FW: Request for quote ... From: customer@domain.com)
      searchQueries.push({ text: targetEmail });
    }
    if (qNum) {
      searchQueries.push({ subject: qNum });
      searchQueries.push({ body: qNum });
      if (baseQNum && baseQNum !== qNum) {
        searchQueries.push({ subject: baseQNum });
        searchQueries.push({ text: baseQNum });
      }
    }
    if (comp && comp.length >= 3 && !['pvt', 'ltd', 'private', 'limited', 'corporation', 'corp'].includes(comp.toLowerCase())) {
      searchQueries.push({ subject: comp });
      if (!targetEmail && !qNum) {
        searchQueries.push({ body: comp });
      }
    }

    if (searchQueries.length === 0) {
      return {
        found: false,
        status: 'NOT_FOUND',
        message: 'No customer email, quotation reference, or company name provided to search.'
      };
    }

    const formatAddr = (addrs?: Array<{ name?: string; address?: string }>): string => {
      if (!addrs || addrs.length === 0) return '';
      return addrs
        .map(a => (a.name ? `"${a.name}" <${a.address}>` : a.address || ''))
        .filter(Boolean)
        .join(', ');
    };

    type MatchedVerifyMsg = {
      uid: number;
      mailboxEmail: string;
      date: string;
      formattedDate: string;
      from: string;
      to: string;
      cc: string;
      subject: string;
      messageId: string;
      inReplyTo?: string;
      references: string[];
      threadId?: string;
      channel: 'AGUATECH_CORPORATE_WEBMAIL' | 'GOOGLE_SMTP' | 'EXTERNAL_INCOMING' | 'OTHER';
      isSentFromAguatech: boolean;
      isDeliveredToCustomer: boolean;
      timestamp: number;
    };

    const searchOnClient = async (client: ImapFlow, mailboxEmail: string): Promise<{ mailboxLabel: string; matches: MatchedVerifyMsg[] }> => {
      const { targetMailbox, lock } = await this.openAllMailOrInbox(client);
      const matches: MatchedVerifyMsg[] = [];
      try {
        const searchCriteria = searchQueries.length === 1 ? searchQueries[0] : { or: searchQueries };
        let uids = await client.search(searchCriteria, { uid: true });
        if (!Array.isArray(uids)) uids = [];

        if (uids.length === 0 && targetEmail) {
          try {
            const fallback = await client.search({ or: [{ to: targetEmail }, { text: targetEmail }] }, { uid: true });
            if (Array.isArray(fallback)) uids = fallback;
          } catch { }
        }

        if (uids.length > 0) {
          const recentUids = uids.slice(-25);
          for await (const msg of client.fetch(recentUids.join(','), { envelope: true, headers: ['references'], threadId: true } as any, { uid: true })) {
            const fromStr = formatAddr(msg.envelope?.from);
            const toStr = formatAddr(msg.envelope?.to);
            const ccStr = formatAddr(msg.envelope?.cc);
            const subjStr = msg.envelope?.subject || '(No Subject)';
            const msgDate = msg.envelope?.date ? new Date(msg.envelope.date) : new Date();
            const msgId = EmailThreadService.normalizeMessageId(msg.envelope?.messageId) || (msg.envelope?.messageId || '');
            const inReplyToId = EmailThreadService.normalizeMessageId(msg.envelope?.inReplyTo);

            let headerRefs: string[] = [];
            try {
              const rawHdrs = Buffer.isBuffer((msg as any).headers)
                ? (msg as any).headers.toString('utf8')
                : String((msg as any).headers || '');
              const idTokens = rawHdrs.match(/<([^>\s]+@[^>\s]+)>/g) || [];
              for (const tok of idTokens) {
                headerRefs = EmailThreadService.appendReference(headerRefs, tok);
              }
            } catch { }
            if (inReplyToId) headerRefs = EmailThreadService.appendReference(headerRefs, inReplyToId);
            if (msgId) headerRefs = EmailThreadService.appendReference(headerRefs, msgId);

            const gmThreadId = (msg as any).threadId ? String((msg as any).threadId) : undefined;
            const fromLower = fromStr.toLowerCase();
            const toLower = toStr.toLowerCase();
            const ccLower = ccStr.toLowerCase();

            let channel: 'AGUATECH_CORPORATE_WEBMAIL' | 'GOOGLE_SMTP' | 'EXTERNAL_INCOMING' | 'OTHER' = 'OTHER';
            let isSentFromAguatech = false;

            if (fromLower.includes('@aguatech.in') || fromLower.includes('aguatech.in')) {
              channel = 'AGUATECH_CORPORATE_WEBMAIL';
              isSentFromAguatech = true;
            } else if (fromLower.includes('aguatechengineers@gmail.com') || fromLower.includes('aguatechengg@gmail.com')) {
              channel = 'GOOGLE_SMTP';
              isSentFromAguatech = true;
            } else if (targetEmail && fromLower.includes(targetEmail)) {
              channel = 'EXTERNAL_INCOMING';
            }

            const isDeliveredToCustomer = Boolean(
              targetEmail && (toLower.includes(targetEmail) || ccLower.includes(targetEmail))
            );

            matches.push({
              uid: Number(msg.uid),
              mailboxEmail,
              date: msgDate.toISOString(),
              formattedDate: msgDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }),
              from: fromStr,
              to: toStr,
              cc: ccStr,
              subject: subjStr,
              messageId: msgId,
              inReplyTo: inReplyToId,
              references: headerRefs,
              threadId: gmThreadId,
              channel,
              isSentFromAguatech,
              isDeliveredToCustomer,
              timestamp: msgDate.getTime()
            });
          }
        }
      } finally {
        if (lock) {
          try { lock.release(); } catch { }
        }
      }
      return { mailboxLabel: `${mailboxEmail} (${targetMailbox})`, matches };
    };

    try {
      const scanTasks: Array<Promise<{ mailboxLabel: string; matches: MatchedVerifyMsg[] }>> = [];
      if (this.hasCredentials()) {
        const primaryStatus = this.getStatus();
        scanTasks.push((async () => {
          const client = await this.getOrCreatePersistentClient();
          return searchOnClient(client, primaryStatus.user);
        })());
      }
      for (const mb of secondaryMailboxes) {
        scanTasks.push(
          this.runWithShortLivedImap(mb, (client) => searchOnClient(client, mb.email))
        );
      }

      const settled = await Promise.allSettled(scanTasks);
      const mailboxLabels: string[] = [];
      const rawMatched: MatchedVerifyMsg[] = [];
      let lastErrMsg = '';

      for (const r of settled) {
        if (r.status === 'fulfilled') {
          mailboxLabels.push(r.value.mailboxLabel);
          rawMatched.push(...r.value.matches);
        } else {
          lastErrMsg = formatImapError(r.reason);
        }
      }

      const mailboxSearchedSummary = mailboxLabels.length > 0 ? mailboxLabels.join(', ') : 'Gmail';

      if (mailboxLabels.length === 0 && lastErrMsg) {
        return {
          found: false,
          status: 'ERROR',
          mailboxSearched: mailboxSearchedSummary,
          message: `Gmail verification failed: ${lastErrMsg}`
        };
      }

      // Deduplicate messages across info@ and marketing@ by RFC Message-ID or (from + cleanSubject + minute)
      const dedupeMap = new Map<string, MatchedVerifyMsg>();
      for (const m of rawMatched) {
        const normId = EmailThreadService.normalizeMessageId(m.messageId)?.toLowerCase();
        const cleanSubj = EmailThreadService.stripSubjectPrefixes(m.subject).toLowerCase();
        const key = normId || `${m.from.toLowerCase()}|${cleanSubj}|${Math.floor(m.timestamp / 60000)}`;
        if (!dedupeMap.has(key)) {
          dedupeMap.set(key, m);
        }
      }
      const matchedList = Array.from(dedupeMap.values());

      if (matchedList.length === 0) {
        return {
          found: false,
          status: 'NOT_FOUND',
          mailboxSearched: mailboxSearchedSummary,
          message: `No matching emails found in Gmail (${mailboxSearchedSummary}) for ${targetEmail || qNum || comp}.`
        };
      }

      // Group matching emails into unified threads (across both info@ and marketing@ by clean subject, fallback to per-mailbox GM threadId)
      const threadMap = new Map<string, MatchedVerifyMsg[]>();
      for (const m of matchedList) {
        const cleanSubj = EmailThreadService.stripSubjectPrefixes(m.subject).toLowerCase();
        const key = cleanSubj
          ? `subj-${cleanSubj}`
          : (m.threadId ? `gm-${m.mailboxEmail}-${m.threadId}` : `uid-${m.mailboxEmail}-${m.uid}`);
        const list = threadMap.get(key) || [];
        list.push(m);
        threadMap.set(key, list);
      }

      const threadCandidates = Array.from(threadMap.entries()).map(([threadKey, msgs]) => {
        const chrono = [...msgs].sort((a, b) => a.timestamp - b.timestamp);
        const earliest = chrono[0];
        const latest = chrono[chrono.length - 1];
        let combinedRefs: string[] = [];
        for (const item of chrono) {
          for (const ref of item.references) {
            combinedRefs = EmailThreadService.appendReference(combinedRefs, ref);
          }
          if (item.messageId) {
            combinedRefs = EmailThreadService.appendReference(combinedRefs, item.messageId);
          }
        }
        const rootSubject = EmailThreadService.stripSubjectPrefixes(earliest.subject) || earliest.subject;
        const replySubject = EmailThreadService.formatReplySubject(earliest.subject, `Re: ${rootSubject}`);
        return {
          threadKey,
          rootSubject,
          replySubject,
          messageId: EmailThreadService.normalizeMessageId(latest.messageId) || latest.messageId,
          inReplyTo: latest.inReplyTo,
          references: combinedRefs,
          date: latest.date,
          formattedDate: latest.formattedDate,
          timestamp: latest.timestamp,
          from: latest.from,
          to: latest.to,
          cc: latest.cc,
          messageCount: msgs.length,
          isSentFromAguatech: msgs.some(m => m.isSentFromAguatech),
          isDeliveredToCustomer: msgs.some(m => m.isDeliveredToCustomer),
          channel: latest.channel
        };
      }).sort((a, b) => b.timestamp - a.timestamp);

      matchedList.sort((a, b) => b.timestamp - a.timestamp);

      const outboundQuoteMail = matchedList.find(m => m.isSentFromAguatech && m.isDeliveredToCustomer)
        || matchedList.find(m => m.isDeliveredToCustomer)
        || matchedList[0];

      const isDelivered = outboundQuoteMail.isDeliveredToCustomer || outboundQuoteMail.isSentFromAguatech;

      let summaryNote = '';
      if (outboundQuoteMail.channel === 'AGUATECH_CORPORATE_WEBMAIL') {
        summaryNote = `Sent from Aguatech Corporate Webmail (${outboundQuoteMail.from}) to ${outboundQuoteMail.to} on ${outboundQuoteMail.formattedDate}.`;
      } else if (outboundQuoteMail.channel === 'GOOGLE_SMTP') {
        summaryNote = `Sent from Aguatech Google SMTP (${outboundQuoteMail.from}) to ${outboundQuoteMail.to} on ${outboundQuoteMail.formattedDate}.`;
      } else {
        summaryNote = `Email thread active between ${outboundQuoteMail.from} and ${outboundQuoteMail.to} on ${outboundQuoteMail.formattedDate}.`;
      }

      return {
        found: true,
        status: isDelivered ? 'VERIFIED_DELIVERED' : 'CUSTOMER_INQUIRY_ONLY',
        mailboxSearched: mailboxSearchedSummary,
        matchedEmail: {
          uid: outboundQuoteMail.uid,
          date: outboundQuoteMail.date,
          formattedDate: outboundQuoteMail.formattedDate,
          from: outboundQuoteMail.from,
          to: outboundQuoteMail.to,
          cc: outboundQuoteMail.cc,
          subject: outboundQuoteMail.subject,
          messageId: outboundQuoteMail.messageId,
          inReplyTo: outboundQuoteMail.inReplyTo,
          references: outboundQuoteMail.references,
          threadId: outboundQuoteMail.threadId,
          channel: outboundQuoteMail.channel,
          isSentFromAguatech: outboundQuoteMail.isSentFromAguatech,
          isDeliveredToCustomer: outboundQuoteMail.isDeliveredToCustomer,
          summaryNote
        },
        allMatches: matchedList.map(m => ({
          uid: m.uid,
          date: m.formattedDate,
          from: m.from,
          to: m.to,
          cc: m.cc,
          subject: m.subject,
          messageId: m.messageId
        })),
        threadCandidates,
        message: `Verified in Gmail (${mailboxSearchedSummary}): Found ${matchedList.length} matching email(s) across ${threadCandidates.length} thread(s). Latest: "${outboundQuoteMail.subject}" on ${outboundQuoteMail.formattedDate}.`
      };
    } catch (err: any) {
      console.error('❌ Error verifying email in Gmail:', err);
      return {
        found: false,
        status: 'ERROR',
        mailboxSearched: 'Gmail',
        message: `Gmail verification failed: ${formatImapError(err)}`
      };
    }
  }

  /**
   * Live on-demand scan across info@aguatech.in and marketing@aguatech.in (migrated aguatechengg@gmail.com history)
   * for customer replies linked to a quotation (by customer email address and/or quotation number).
   * Returns newest-first cleaned customer messages (excluding internal Aguatech outbound emails).
   */
  public static async fetchCustomerRepliesForQuotation(params: {
    customerEmail?: string | null;
    quotationNumber?: string | null;
    baseQuotationNumber?: string | null;
    rootSubject?: string | null;
    repEmail?: string | null;
    limit?: number;
  }): Promise<{
    ok: boolean;
    mailboxSearched: string;
    replies: Array<{
      uid: number;
      messageId: string;
      date: string;
      formattedDate: string;
      from: string;
      fromEmail: string;
      subject: string;
      cleanBody: string;
      rawSnippet: string;
      hasAttachments: boolean;
      attachmentNames: string[];
    }>;
    error?: string;
  }> {
    const targetEmail = (params.customerEmail || '').trim().toLowerCase();
    const qNum = (params.quotationNumber || '').trim();
    const baseQNum = (params.baseQuotationNumber || qNum.replace(/-R\d+$/i, '')).trim();
    const cleanRootSubject = (params.rootSubject || '').replace(/^(?:\s*(?:re|fwd|fw)\s*:\s*)+/i, '').trim();
    const maxCount = Math.min(Math.max(params.limit || 8, 1), 15);

    const searchQueries: any[] = [];
    if (targetEmail && targetEmail.includes('@')) {
      searchQueries.push({ from: targetEmail });
      // Also search same corporate domain if not a generic free webmail provider
      const domain = targetEmail.split('@')[1] || '';
      const freeDomains = new Set(['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'rediffmail.com', 'live.com', 'icloud.com']);
      if (domain && !freeDomains.has(domain) && baseQNum) {
        searchQueries.push({ from: domain, subject: baseQNum });
      }
      if (domain && !freeDomains.has(domain) && cleanRootSubject.length >= 6) {
        searchQueries.push({ from: domain, subject: cleanRootSubject.slice(0, 60) });
      }
    }
    if (qNum) {
      searchQueries.push({ subject: qNum });
    }
    if (baseQNum && baseQNum !== qNum) {
      searchQueries.push({ subject: baseQNum });
    }
    if (cleanRootSubject.length >= 8) {
      searchQueries.push({ subject: cleanRootSubject.slice(0, 60) });
    }

    if (searchQueries.length === 0) {
      return { ok: true, mailboxSearched: 'NONE', replies: [] };
    }

    const cleanQuotedReply = (rawText: string): string => {
      if (!rawText) return '';
      const lines = rawText.replace(/\r\n/g, '\n').split('\n');
      const cleaned: string[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (/^on\s.+wrote:\s*$/i.test(trimmed)) break;
        if (/^-{3,}\s*original message\s*-{3,}$/i.test(trimmed)) break;
        if (/^-{3,}\s*forwarded message\s*-{3,}$/i.test(trimmed)) break;
        if (/^from:\s.*(aguatech|info@aguatech\.in|marketing@aguatech\.in|aguatechengg@gmail\.com)/i.test(trimmed)) break;
        if (/^_{5,}$/.test(trimmed)) break;
        if (trimmed.startsWith('>')) continue;
        cleaned.push(line);
      }
      return cleaned.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    };

    const isInternalOrSystem = (fromAddr: string): boolean => {
      const f = fromAddr.toLowerCase();
      return (
        f.includes('@aguatech.in') ||
        f.includes('aguatechengineers@gmail.com') ||
        f.includes('aguatechengg@gmail.com') ||
        f.includes('mailer-daemon') ||
        f.includes('postmaster@') ||
        f.includes('no-reply@') ||
        f.includes('noreply@')
      );
    };

    type ParsedReplyItem = {
      uid: number;
      messageId: string;
      date: string;
      formattedDate: string;
      from: string;
      fromEmail: string;
      subject: string;
      cleanBody: string;
      rawSnippet: string;
      hasAttachments: boolean;
      attachmentNames: string[];
      timestamp: number;
    };

    const scanRepliesOnClient = async (client: ImapFlow, mailboxEmail: string): Promise<{ mailboxLabel: string; replies: ParsedReplyItem[] }> => {
      const { targetMailbox, lock } = await this.openAllMailOrInbox(client);
      const replies: ParsedReplyItem[] = [];
      try {
        const searchCriteria = searchQueries.length === 1 ? searchQueries[0] : { or: searchQueries };
        let uids = await client.search(searchCriteria, { uid: true });
        if (!Array.isArray(uids)) uids = [];

        if (uids.length > 0) {
          const recentUids = uids.slice(-15);
          for await (const msg of client.fetch(recentUids.join(','), { envelope: true, source: true }, { uid: true })) {
            const fromEntry = msg.envelope?.from?.[0];
            const fromEmail = (fromEntry?.address || '').trim().toLowerCase();
            const fromDisplay = fromEntry?.name
              ? `${fromEntry.name} <${fromEmail}>`
              : fromEmail;

            if (!fromEmail || isInternalOrSystem(fromEmail)) {
              continue;
            }

            let textBody = '';
            let attachmentNames: string[] = [];
            try {
              if (msg.source) {
                const parsed = await simpleParser(msg.source);
                textBody = (parsed.text || '').trim();
                if (!textBody && parsed.html) {
                  textBody = String(parsed.html)
                    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/<\/p>/gi, '\n\n')
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/&nbsp;/g, ' ')
                    .replace(/&amp;/g, '&')
                    .replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>')
                    .replace(/[ \t]+/g, ' ')
                    .trim();
                }
                if (Array.isArray(parsed.attachments) && parsed.attachments.length > 0) {
                  attachmentNames = parsed.attachments
                    .map(a => a.filename || 'attachment')
                    .filter(Boolean);
                }
              }
            } catch {}

            const cleaned = cleanQuotedReply(textBody);
            const msgDate = msg.envelope?.date ? new Date(msg.envelope.date) : new Date();
            const subject = msg.envelope?.subject || '(No Subject)';
            const messageId = EmailThreadService.normalizeMessageId(msg.envelope?.messageId) || msg.envelope?.messageId || `imap-uid-${msg.uid}`;

            replies.push({
              uid: Number(msg.uid),
              messageId,
              date: msgDate.toISOString(),
              formattedDate: msgDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }),
              from: fromDisplay,
              fromEmail,
              subject,
              cleanBody: cleaned || textBody.slice(0, 1200) || '(Empty email body)',
              rawSnippet: (cleaned || textBody).slice(0, 320),
              hasAttachments: attachmentNames.length > 0,
              attachmentNames,
              timestamp: msgDate.getTime()
            });
          }
        }
      } finally {
        if (lock) {
          try { lock.release(); } catch {}
        }
      }
      return { mailboxLabel: `${mailboxEmail} (${targetMailbox})`, replies };
    };

    try {
      const secondaryMailboxes = await this.getSecondarySearchMailboxes([params.repEmail]);
      const scanTasks: Array<Promise<{ mailboxLabel: string; replies: ParsedReplyItem[] }>> = [];

      if (this.hasCredentials()) {
        const primaryStatus = this.getStatus();
        scanTasks.push((async () => {
          const client = await this.getOrCreatePersistentClient();
          return scanRepliesOnClient(client, primaryStatus.user);
        })());
      }
      for (const mb of secondaryMailboxes) {
        scanTasks.push(
          this.runWithShortLivedImap(mb, (client) => scanRepliesOnClient(client, mb.email))
        );
      }

      if (scanTasks.length === 0) {
        return { ok: true, mailboxSearched: 'NONE', replies: [] };
      }

      const settled = await Promise.allSettled(scanTasks);
      const mailboxLabels: string[] = [];
      const allReplies: ParsedReplyItem[] = [];
      let lastErrMsg = '';

      for (const r of settled) {
        if (r.status === 'fulfilled') {
          mailboxLabels.push(r.value.mailboxLabel);
          allReplies.push(...r.value.replies);
        } else {
          lastErrMsg = formatImapError(r.reason);
        }
      }

      const mailboxSearchedSummary = mailboxLabels.length > 0 ? mailboxLabels.join(', ') : 'Gmail';
      if (mailboxLabels.length === 0 && lastErrMsg) {
        return {
          ok: false,
          mailboxSearched: mailboxSearchedSummary,
          replies: [],
          error: lastErrMsg
        };
      }

      const dedupeReplies = new Map<string, ParsedReplyItem>();
      for (const item of allReplies) {
        const normId = EmailThreadService.normalizeMessageId(item.messageId)?.toLowerCase();
        const key = normId || `${item.fromEmail}|${item.subject.toLowerCase()}|${item.date.slice(0, 16)}`;
        if (!dedupeReplies.has(key)) {
          dedupeReplies.set(key, item);
        }
      }

      const merged = Array.from(dedupeReplies.values()).sort((a, b) => b.timestamp - a.timestamp);
      return {
        ok: true,
        mailboxSearched: mailboxSearchedSummary,
        replies: merged.slice(0, maxCount).map(({ timestamp, ...rest }) => rest)
      };
    } catch (err: any) {
      console.error('❌ Error fetching customer replies from Gmail IMAP:', err);
      return {
        ok: false,
        mailboxSearched: 'Gmail',
        replies: [],
        error: formatImapError(err)
      };
    }
  }

  /**
   * Purge all existing Mailer-Daemon bounce/delivery-incomplete notifications from INBOX into [Gmail]/Trash,
   * while extracting the bounced email addresses and tagging the corresponding leads as BOUNCED.
   */
  public static async cleanupAllBouncesInInbox(): Promise<{ ok: boolean; cleanedCount: number; message: string }> {
    if (!this.hasCredentials()) {
      return { ok: false, cleanedCount: 0, message: 'IMAP credentials not configured.' };
    }

    try {
      const client = await this.getOrCreatePersistentClient();
      const lock = await client.getMailboxLock('INBOX');
      try {
        const foundUids = new Set<number>();
        const searches = [
          { from: 'mailer-daemon' },
          { from: 'postmaster' },
          { from: 'trendmicro' },
          { header: ['subject', 'Delivery Status Notification'] },
          { header: ['subject', 'Address not found'] },
          { header: ['subject', 'Recipient inbox full'] },
          { header: ['subject', 'Undelivered Mail'] }
        ];

        for (const query of searches) {
          try {
            const results = await client.search(query as any, { uid: true });
            if (Array.isArray(results)) {
              for (const u of results) foundUids.add(Number(u));
            }
          } catch {}
        }

        const uids = Array.from(foundUids);
        if (uids.length === 0) {
          return { ok: true, cleanedCount: 0, message: 'Zero bounce notifications found in INBOX. Inbox is completely clean!' };
        }

        // Fetch envelopes & bodies to tag bounced leads in CRM before moving to trash
        for (let idx = 0; idx < uids.length; idx += 25) {
          const batch = uids.slice(idx, idx + 25);
          for await (const msg of client.fetch(batch, { uid: true, source: true, envelope: true }, { uid: true })) {
            if (msg?.source) {
              try {
                const parsed = await simpleParser(msg.source);
                const sub = parsed.subject || msg.envelope?.subject || '';
                const fromHdr = parsed.from?.text || msg.envelope?.from?.[0]?.address || '';
                const bodyText = (parsed.text || '') + '\n' + (typeof parsed.html === 'string' ? parsed.html : '');
                const bounceInfo = EmailValidatorService.parseBounceNotice(bodyText, sub, fromHdr);

                if (bounceInfo.bouncedEmail) {
                  const targetLead = await prisma.lead.findFirst({
                    where: {
                      OR: [
                        { email: bounceInfo.bouncedEmail },
                        { email: bounceInfo.bouncedEmail.toLowerCase() }
                      ]
                    }
                  });

                  if (targetLead) {
                    await prisma.lead.update({
                      where: { id: targetLead.id },
                      data: {
                        autoReplyEmailStatus: 'BOUNCED',
                        autoFollowupStopped: true,
                        followupStatus: 'BOUNCED'
                      }
                    });
                    console.log(`🛑 [BOUNCE CLEANER] Lead ${targetLead.buyerName} <${bounceInfo.bouncedEmail}> marked BOUNCED.`);
                  }
                }
              } catch (parseErr) {}
            }
          }
        }

        await client.messageMove(uids, '[Gmail]/Trash');
        console.log(`🗑️ [BOUNCE CLEANER] Cleaned ${uids.length} bounce notification(s) from INBOX to [Gmail]/Trash.`);
        return {
          ok: true,
          cleanedCount: uids.length,
          message: `Successfully moved ${uids.length} bounced delivery notification(s) from INBOX to Gmail Trash and marked leads as BOUNCED.`
        };
      } finally {
        lock.release();
      }
    } catch (err: any) {
      console.error('Error in cleanupAllBouncesInInbox:', err);
      return { ok: false, cleanedCount: 0, message: `Could not cleanup bounces: ${formatImapError(err)}` };
    }
  }

  /**
   * Option B Two-Way Sync for Connected Personal Salesperson Mailboxes:
   * Checks each active salesperson's INBOX (customer replies where info@ was dropped)
   * AND [Gmail]/Sent Mail (manual replies written from phone/Gmail) and syncs matching CRM leads/quotes.
   */
  public static async syncConnectedSalesMailboxes(): Promise<{ mailboxesSynced: number; syncedEvents: number }> {
    if (this.isSyncingPersonalMailboxes) {
      return { mailboxesSynced: 0, syncedEvents: 0 };
    }
    this.isSyncingPersonalMailboxes = true;
    let mailboxesSynced = 0;
    let syncedEvents = 0;

    try {
      const mailboxes = await UserMailboxService.getConnectedMailboxesForImap();
      if (mailboxes.length === 0) {
        return { mailboxesSynced: 0, syncedEvents: 0 };
      }

      const sinceDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); // 48h rolling safety window

      for (const mb of mailboxes) {
        const client = new ImapFlow({
          host: 'imap.gmail.com',
          port: 993,
          secure: true,
          auth: { user: mb.email, pass: mb.appPassword },
          logger: false,
          tls: { rejectUnauthorized: false },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000
        });

        client.on('error', () => {});

        try {
          await client.connect();
          mailboxesSynced++;

          // 1) Sync INBOX for direct customer replies matching CRM leads
          try {
            const inboxLock = await client.getMailboxLock('INBOX');
            try {
              const uids = await client.search({ since: sinceDate }, { uid: true });
              const recentUids = (Array.isArray(uids) ? uids : []).slice(-35);
              if (recentUids.length > 0) {
                for await (const msg of client.fetch(recentUids.join(','), { uid: true, envelope: true, source: true }, { uid: true })) {
                  const fromAddr = (msg.envelope?.from?.[0]?.address || '').toLowerCase().trim();
                  const msgIdNorm = (EmailThreadService.normalizeMessageId(msg.envelope?.messageId) || msg.envelope?.messageId || '').toLowerCase();
                  if (!fromAddr || fromAddr.includes('@aguatech.in') || fromAddr.includes('google.com')) continue;
                  if (msgIdNorm && this.processedMessageIds.has(msgIdNorm)) continue;

                  // Strict privacy guard: ONLY touch emails from known CRM customer addresses
                  const knownLead = await prisma.lead.findFirst({
                    where: { OR: [{ email: { equals: fromAddr } }, { maskedEmail: { equals: fromAddr } }] },
                    select: { id: true }
                  });
                  if (!knownLead) continue;

                  if (msg.source) {
                    const parsed = await simpleParser(msg.source);
                    const subject = parsed.subject || msg.envelope?.subject || '';
                    const fromName = parsed.from?.value?.[0]?.name || msg.envelope?.from?.[0]?.name || '';
                    const fromHeader = fromName ? `"${fromName}" <${fromAddr}>` : fromAddr;
                    const textBody = parsed.text || '';
                    const htmlBody = typeof parsed.html === 'string' ? parsed.html : '';
                    const combinedBody = htmlBody ? `${textBody}\n${htmlBody}` : textBody;
                    const msgDate = msg.envelope?.date ? new Date(msg.envelope.date) : (parsed.date || new Date());
                    const messageId = parsed.messageId || msg.envelope?.messageId || undefined;
                    const inReplyTo = parsed.inReplyTo || msg.envelope?.inReplyTo || undefined;

                    const res = await LeadAutomationOrchestrator.processIncomingEmail(
                      subject,
                      combinedBody,
                      fromHeader,
                      msgDate,
                      messageId,
                      inReplyTo
                    );
                    if (res?.emailResult?.status === 'CUSTOMER_REPLY_RECORDED') {
                      syncedEvents++;
                      this.repliesProcessedCount++;
                    }
                    if (msgIdNorm) this.rememberMessageId(msgIdNorm);
                  }
                }
              }
            } finally {
              inboxLock.release();
            }
          } catch {
            // Non-fatal per-folder check
          }

          // 2) Sync [Gmail]/Sent Mail for manual salesperson emails sent outside FlowERP
          const sentCandidates = ['[Gmail]/Sent Mail', 'Sent', 'Sent Mail', 'INBOX.Sent'];
          for (const folderName of sentCandidates) {
            let sentOpened = false;
            try {
              const sentLock = await client.getMailboxLock(folderName);
              sentOpened = true;
              try {
                const uids = await client.search({ since: sinceDate }, { uid: true });
                const recentSentUids = (Array.isArray(uids) ? uids : []).slice(-35);
                if (recentSentUids.length > 0) {
                  for await (const msg of client.fetch(recentSentUids.join(','), { uid: true, envelope: true, headers: ['references'] }, { uid: true })) {
                    const msgId = EmailThreadService.normalizeMessageId(msg.envelope?.messageId);
                    const msgIdKey = msgId ? msgId.toLowerCase() : '';
                    if (!msgId || !msgIdKey || this.processedMessageIds.has(msgIdKey)) continue;

                    const recipientEmails = [
                      ...(msg.envelope?.to || []),
                      ...(msg.envelope?.cc || [])
                    ]
                      .map((a: any) => String(a?.address || '').toLowerCase().trim())
                      .filter((addr) => addr && !addr.includes('@aguatech.in') && !addr.includes('aguatechengineers@gmail.com'));

                    if (recipientEmails.length === 0) continue;

                    const matchedLead = await prisma.lead.findFirst({
                      where: {
                        OR: recipientEmails.flatMap((addr) => [{ email: { equals: addr } }, { maskedEmail: { equals: addr } }])
                      },
                      include: {
                        quotations: {
                          orderBy: { createdAt: 'desc' },
                          take: 1,
                          select: { id: true, quotationNumber: true }
                        }
                      }
                    });
                    if (!matchedLead) continue;

                    const alreadyLogged = await prisma.leadActivity.findFirst({
                      where: {
                        leadId: matchedLead.id,
                        type: 'EMAIL_SENT',
                        metadataJson: { contains: msgId }
                      },
                      select: { id: true }
                    });
                    if (alreadyLogged) {
                      this.rememberMessageId(msgIdKey);
                      continue;
                    }

                    let refs: string[] = [];
                    const inReplyToId = EmailThreadService.normalizeMessageId(msg.envelope?.inReplyTo);
                    if (inReplyToId) refs = EmailThreadService.appendReference(refs, inReplyToId);
                    refs = EmailThreadService.appendReference(refs, msgId);

                    const subj = msg.envelope?.subject || '(Sent from Gmail)';
                    await EmailThreadService.recordMessageInThread({
                      leadId: matchedLead.id,
                      quotationId: matchedLead.quotations?.[0]?.id,
                      messageId: msgId,
                      subject: subj,
                      references: refs,
                      direction: 'OUTBOUND'
                    });

                    const sentDate = msg.envelope?.date ? new Date(msg.envelope.date) : new Date();
                    await prisma.leadActivity.create({
                      data: {
                        leadId: matchedLead.id,
                        type: 'EMAIL_SENT',
                        summary: `📧 Direct Gmail Sent by ${mb.userName}`,
                        content: `Synced from ${mb.email} Sent folder.\nTo: ${recipientEmails.join(', ')}\nSubject: ${subj}`,
                        authorName: mb.userName,
                        authorRole: 'SALES',
                        metadataJson: JSON.stringify({ messageId: msgId, syncedFrom: mb.email, sentAt: sentDate.toISOString() })
                      }
                    });

                    await prisma.lead.update({
                      where: { id: matchedLead.id },
                      data: {
                        autoFollowupLastSentAt: sentDate,
                        ...(matchedLead.pipelineStage === 'NEW' ? { pipelineStage: 'CONTACTED' } : {})
                      }
                    }).catch(() => {});

                    this.rememberMessageId(msgIdKey);
                    syncedEvents++;
                  }
                }
              } finally {
                sentLock.release();
              }
            } catch {
              // Try next Sent folder alias only if opening this folder failed
            }
            if (sentOpened) break;
          }

          // Old ERP Auto-Watcher: inspect INBOX & [Gmail]/Sent Mail on this open IMAP socket for PR/PI/Tax Invoice PDFs
          const oldErpRes = await OldErpDocSyncService.scanOpenImapClientForOldErpDocs(client, mb.email, 4)
            .catch(() => ({ scannedPdfs: 0, queuedNew: 0, autoApplied: 0 }));
          if (oldErpRes.queuedNew > 0) {
            syncedEvents += oldErpRes.queuedNew;
            console.log(
              `📄 [OldErpSync] From ${mb.email}: ${oldErpRes.autoApplied} auto-applied (HIGH PR/PI match), ${Math.max(0, oldErpRes.queuedNew - oldErpRes.autoApplied)} queued for review`
            );
          }
        } catch (err: any) {
          console.warn(`⚠️ Personal mailbox sync notice for ${mb.email}:`, formatImapError(err));
        } finally {
          try {
            if (client.usable) await client.logout();
          } catch {}
          try {
            client.close();
          } catch {}
        }
      }
    } finally {
      this.isSyncingPersonalMailboxes = false;
    }

    return { mailboxesSynced, syncedEvents };
  }
}
