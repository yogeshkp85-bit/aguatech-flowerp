import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import fs from 'fs';
import path from 'path';
import { LeadAutomationOrchestrator } from './leadAutomation';

export interface ImapStatus {
  status: 'ACTIVE_LISTENING' | 'STANDBY_NO_CREDENTIALS' | 'CONNECTED' | 'ERROR';
  host: string;
  user: string;
  lastPolledAt: Date | null;
  emailsProcessedCount: number;
  lastError: string | null;
  pollingIntervalSeconds: number;
  hasPassword: boolean;
}

export class ImapPollerService {
  private static timer: NodeJS.Timeout | null = null;
  private static isBackgroundPolling: boolean = false;
  private static isHistoricalScanning: boolean = false;
  private static historicalStartedAt: number = 0;
  private static lastPolledAt: Date | null = null;
  private static emailsProcessedCount: number = 0;
  private static lastError: string | null = null;
  private static pollingIntervalSeconds: number = 60;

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
      emailsProcessedCount: this.emailsProcessedCount,
      lastError: this.lastError,
      pollingIntervalSeconds: this.pollingIntervalSeconds,
      hasPassword: hasCreds
    };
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
      return { success: false, message: `IMAP connection failed: ${err.message}` };
    }
  }

  /**
   * Starts background recurring polling (default every 30 seconds)
   */
  public static startPolling(intervalSeconds = 30): void {
    this.pollingIntervalSeconds = intervalSeconds;
    if (this.timer) {
      clearInterval(this.timer);
    }

    console.log(`📡 Aguatech Autonomous IMAP Poller initiated (${intervalSeconds}s interval)...`);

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
   * Connects to IMAP server, queries messages (both live and historical), parses lead data, and executes auto-outreach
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
      // Periodic background poller: gracefully skip if poller is already active or historical scan is running
      if (this.isBackgroundPolling || this.isHistoricalScanning) {
        return { fetchedCount: 0, status: 'BUSY', message: 'Poll already in progress' };
      }
      this.isBackgroundPolling = true;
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

    this.lastPolledAt = new Date();
    this.lastError = null;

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
      connectionTimeout: 20000,
      greetingTimeout: 20000,
      socketTimeout: 45000
    });

    client.on('error', (err) => {
      console.warn('⚠️ ImapFlow poller socket error caught (safe):', err.message);
    });

    let processedThisRun = 0;
    const leadsIngested: any[] = [];

    try {
      await client.connect();
      const lock = await client.getMailboxLock('INBOX');

      try {
        let candidateSeqs: number[] = [];

        if (options?.searchAll || (options?.fetchHistoricalDays && options.fetchHistoricalDays >= 1000)) {
          console.log(`📥 Searching ${user} for ALL mailbox history (all 7,000+ candidate emails without date limit)...`);
          let searchResult: any;
          try {
            searchResult = await client.search({ all: true });
          } catch (errSearch) {
            searchResult = await client.search({
              or: [
                { from: 'indiamart' },
                { from: 'tradeindia' }
              ]
            });
          }
          candidateSeqs = Array.isArray(searchResult) ? searchResult : [];
        } else if (options?.fetchHistoricalDays) {
          const sinceDate = new Date();
          sinceDate.setDate(sinceDate.getDate() - options.fetchHistoricalDays);
          console.log(`📥 Searching ${user} for IndiaMART, TradeIndia & buyer inquiries since ${sinceDate.toLocaleDateString()} (Past ${options.fetchHistoricalDays} days)...`);
          let searchResult: any;
          try {
            searchResult = await client.search({
              since: sinceDate
            });
          } catch (errSearch) {
            searchResult = await client.search({
              since: sinceDate,
              or: [
                { from: 'indiamart' },
                { from: 'tradeindia' }
              ]
            });
          }
          candidateSeqs = Array.isArray(searchResult) ? searchResult : [];
        } else {
          // Live periodic background poll:
          // Check for ALL unseen emails AND any emails received in the last 3 days.
          // This guarantees that even if an email was opened/viewed on a mobile phone or web Gmail,
          // the system will still automatically ingest the buyer lead without missing inquiries.
          const past3Days = new Date();
          past3Days.setDate(past3Days.getDate() - 3);

          let searchResult: any;
          try {
            searchResult = await client.search({
              or: [
                { seen: false },
                { since: past3Days }
              ]
            });
          } catch (errSearch) {
            try {
              searchResult = await client.search({ since: past3Days });
            } catch (errFallback) {
              searchResult = await client.search({ seen: false });
            }
          }
          candidateSeqs = Array.isArray(searchResult) ? searchResult : [];
        }

        if (candidateSeqs.length > 0) {
          console.log(`📥 Found ${candidateSeqs.length} candidate email(s) in ${user} INBOX...`);

          // Pass 1: For historical scans, pre-filter via lightning-fast envelope streaming (a few seconds for 7000+ emails)
          const leadSeqs: number[] = [];

          if (isHistorical) {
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
          } else {
            leadSeqs.push(...candidateSeqs);
          }

          // Pass 2: Stream source for genuine lead emails
          // Lift cap to 20,000 so entire mailbox (all 7,000+ emails) is completely ingested!
          const maxToProcess = isHistorical ? 20000 : 100;
          const seqsToFetch = leadSeqs.slice(-maxToProcess);

          console.log(`🚀 Streaming and ingesting ${seqsToFetch.length} genuine lead email(s)...`);

          let fetchedIndex = 0;
          for await (const message of client.fetch(seqsToFetch, { source: true, envelope: true })) {
            fetchedIndex++;
            if (fetchedIndex % 50 === 0 || fetchedIndex === seqsToFetch.length) {
              console.log(`⏳ Ingestion Progress: ${fetchedIndex} / ${seqsToFetch.length} checked (${processedThisRun} new leads added)...`);
            }
            try {
              if (message && message.source) {
                const parsed = await simpleParser(message.source);
                const subject = parsed.subject || message.envelope?.subject || '';
                const fromAddress = parsed.from?.value?.[0]?.address || message.envelope?.from?.[0]?.address || '';
                const fromName = parsed.from?.value?.[0]?.name || message.envelope?.from?.[0]?.name || '';
                const fromHeader = fromName ? `"${fromName}" <${fromAddress}>` : (parsed.from?.text || fromAddress);
                const textContent = parsed.text || '';
                const htmlContent = typeof parsed.html === 'string' ? parsed.html : '';
                const combinedBody = htmlContent ? `${textContent}\n${htmlContent}` : textContent;
                const emailDate = new Date(message.envelope?.date || parsed.date || Date.now());
                const messageId = parsed.messageId || message.envelope?.messageId || undefined;
                const inReplyTo = parsed.inReplyTo || message.envelope?.inReplyTo || undefined;

                // Skip administrative notices
                const isAdministrative =
                  subject.toLowerCase().includes('security alert') ||
                  subject.toLowerCase().includes('action required on your sr') ||
                  subject.toLowerCase().includes('finish setting up') ||
                  subject.toLowerCase().includes('2-step verification') ||
                  fromAddress.toLowerCase().includes('google.com');

                if (!isAdministrative) {
                  const result = await LeadAutomationOrchestrator.processIncomingEmail(
                    subject,
                    combinedBody,
                    fromHeader,
                    emailDate,
                    messageId,
                    inReplyTo
                  );

                  if (result && result.lead && result.leadId && !result.emailResult?.status?.includes('SKIPPED')) {
                    console.log(`✅ Ingested genuine lead: ${result.lead.buyerName} (${result.lead.productName})`);
                    processedThisRun++;
                    this.emailsProcessedCount++;
                    leadsIngested.push(result.lead);

                    // Broadcast live WebSocket event so CRM UI updates immediately
                    LeadAutomationOrchestrator.broadcastEvent('NEW_LEAD_INGESTED', { lead: result.lead });
                  }

                  // On live periodic background poll, mark email as seen
                  if (!isHistorical) {
                    try {
                      await client.messageFlagsAdd(message.seq, ['\\Seen']);
                    } catch (e) {
                      // Ignore flag error
                    }
                  }
                }
              }
            } catch (msgErr: any) {
              console.warn(`Could not parse email sequence #${message.seq}:`, msgErr.message);
            }
          }
        }
      } finally {
        try {
          lock.release();
        } catch (e) {
          // ignore
        }
      }

      try {
        await client.logout();
      } catch (e) {
        // ignore
      }
      return {
        fetchedCount: processedThisRun,
        status: 'SUCCESS',
        message: `Successfully polled mailbox. Processed ${processedThisRun} genuine new lead(s).`,
        leadsIngested
      };
    } catch (err: any) {
      console.error('❌ IMAP Poll error:', err.message);
      this.lastError = err.message;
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
