import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';
import { prisma } from '../db';

const SYSTEM_CONFIG_KEY = 'USER_GMAIL_MAILBOX_CREDENTIALS';
const CACHE_TTL_MS = 15_000;

export type GmailMailboxSyncStatus = 'NOT_CONFIGURED' | 'SAVED' | 'CONNECTED' | 'ERROR';

export interface SafeUserMailboxStatus {
  hasGmailAppPassword: boolean;
  sendEmailsFromPersonal: boolean;
  gmailSyncStatus: GmailMailboxSyncStatus;
  gmailVerifiedAt: string | null;
  gmailLastError: string | null;
}

interface StoredMailboxRecord {
  userId: string;
  email: string;
  encryptedAppPassword?: string;
  sendEmailsFromPersonal: boolean;
  gmailSyncStatus: GmailMailboxSyncStatus;
  gmailVerifiedAt?: string | null;
  gmailLastError?: string | null;
  updatedAt: string;
}

export interface ResolvedSenderCredentials {
  usePersonal: boolean;
  userId?: string;
  email: string;
  senderName: string;
  appPassword?: string;
}

export interface ImapMailboxCredential {
  userId: string;
  userName: string;
  email: string;
  appPassword: string;
  sendEmailsFromPersonal: boolean;
}

export interface MailboxTestResult {
  ok: boolean;
  email: string;
  smtpOk: boolean;
  imapOk: boolean;
  smtpError?: string;
  imapError?: string;
  message: string;
  mailboxStatus: SafeUserMailboxStatus;
}

export class UserMailboxService {
  private static storeCache: { data: Record<string, StoredMailboxRecord>; fetchedAt: number } | null = null;

  private static getEncryptionKey(): Buffer {
    const rawSecret =
      process.env.MAILBOX_ENCRYPTION_SECRET ||
      process.env.JWT_SECRET ||
      process.env.GMAIL_APP_PASSWORD ||
      'flowerp-aguatech-mailbox-vault-2026';
    return crypto.createHash('sha256').update(rawSecret).digest();
  }

  public static normalizeAppPassword(raw: string): string {
    return String(raw || '').replace(/[\s-]+/g, '').trim();
  }

  public static encryptSecret(plaintext: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.getEncryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  public static decryptSecret(ciphertext: string): string {
    const parts = String(ciphertext || '').split(':');
    if (parts.length !== 3) {
      throw new Error('Corrupted encrypted mailbox credential payload');
    }
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      this.getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  }

  private static async loadStore(forceRefresh = false): Promise<Record<string, StoredMailboxRecord>> {
    if (!forceRefresh && this.storeCache && Date.now() - this.storeCache.fetchedAt < CACHE_TTL_MS) {
      return this.storeCache.data;
    }

    const row = await prisma.systemConfig.findUnique({ where: { key: SYSTEM_CONFIG_KEY } });
    let parsed: Record<string, StoredMailboxRecord> = {};
    if (row?.value) {
      try {
        const raw = JSON.parse(row.value);
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          parsed = raw;
        }
      } catch {
        parsed = {};
      }
    }

    this.storeCache = { data: parsed, fetchedAt: Date.now() };
    return parsed;
  }

  private static async saveStore(store: Record<string, StoredMailboxRecord>): Promise<void> {
    const serialized = JSON.stringify(store);
    await prisma.systemConfig.upsert({
      where: { key: SYSTEM_CONFIG_KEY },
      update: { value: serialized },
      create: { key: SYSTEM_CONFIG_KEY, value: serialized }
    });
    this.storeCache = { data: store, fetchedAt: Date.now() };
  }

  public static toSafeStatus(record?: StoredMailboxRecord | null): SafeUserMailboxStatus {
    if (!record || !record.encryptedAppPassword) {
      return {
        hasGmailAppPassword: false,
        sendEmailsFromPersonal: false,
        gmailSyncStatus: 'NOT_CONFIGURED',
        gmailVerifiedAt: null,
        gmailLastError: record?.gmailLastError || null
      };
    }

    return {
      hasGmailAppPassword: true,
      sendEmailsFromPersonal: Boolean(record.sendEmailsFromPersonal),
      gmailSyncStatus: record.gmailSyncStatus || 'SAVED',
      gmailVerifiedAt: record.gmailVerifiedAt || null,
      gmailLastError: record.gmailLastError || null
    };
  }

  public static async getAllSafeStatuses(): Promise<Record<string, SafeUserMailboxStatus>> {
    const store = await this.loadStore();
    const result: Record<string, SafeUserMailboxStatus> = {};
    for (const [userId, rec] of Object.entries(store)) {
      result[userId] = this.toSafeStatus(rec);
    }
    return result;
  }

  public static async getUserSafeStatus(userId: string): Promise<SafeUserMailboxStatus> {
    const store = await this.loadStore();
    return this.toSafeStatus(store[userId]);
  }

  /**
   * Save, update, toggle, or clear a user's personal Google App Password.
   */
  public static async saveUserMailboxConfig(
    userId: string,
    payload: {
      appPassword?: string;
      sendEmailsFromPersonal?: boolean;
      clearPassword?: boolean;
    }
  ): Promise<SafeUserMailboxStatus> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true }
    });
    if (!user) {
      throw new Error('User not found');
    }

    const store = { ...(await this.loadStore(true)) };
    const existing = store[userId];
    const normalizedEmail = (user.email || '').toLowerCase().trim();

    if (payload.clearPassword) {
      store[userId] = {
        userId,
        email: normalizedEmail,
        encryptedAppPassword: undefined,
        sendEmailsFromPersonal: false,
        gmailSyncStatus: 'NOT_CONFIGURED',
        gmailVerifiedAt: null,
        gmailLastError: null,
        updatedAt: new Date().toISOString()
      };
      await this.saveStore(store);
      return this.toSafeStatus(store[userId]);
    }

    let encryptedAppPassword = existing?.encryptedAppPassword;
    let gmailSyncStatus: GmailMailboxSyncStatus = existing?.gmailSyncStatus || 'NOT_CONFIGURED';
    let gmailVerifiedAt = existing?.gmailVerifiedAt || null;
    let gmailLastError = existing?.gmailLastError || null;

    if (typeof payload.appPassword === 'string' && payload.appPassword.trim().length > 0) {
      const normalized = this.normalizeAppPassword(payload.appPassword);
      if (normalized.length !== 16) {
        throw new Error(
          `Google App Password must be exactly 16 characters (currently ${normalized.length} character${normalized.length === 1 ? '' : 's'}).`
        );
      }
      encryptedAppPassword = this.encryptSecret(normalized);
      gmailSyncStatus = 'SAVED';
      gmailVerifiedAt = null;
      gmailLastError = null;
    }

    const hasPassword = Boolean(encryptedAppPassword);
    const sendEmailsFromPersonal = hasPassword
      ? payload.sendEmailsFromPersonal !== undefined
        ? Boolean(payload.sendEmailsFromPersonal)
        : existing?.sendEmailsFromPersonal ?? true
      : false;

    store[userId] = {
      userId,
      email: normalizedEmail,
      encryptedAppPassword,
      sendEmailsFromPersonal,
      gmailSyncStatus: hasPassword ? gmailSyncStatus : 'NOT_CONFIGURED',
      gmailVerifiedAt,
      gmailLastError,
      updatedAt: new Date().toISOString()
    };

    await this.saveStore(store);
    return this.toSafeStatus(store[userId]);
  }

  /**
   * Live verify SMTP (smtp.gmail.com:465) and IMAP (imap.gmail.com:993) for a user.
   */
  public static async testMailboxConnection(
    userId: string,
    overrideAppPassword?: string
  ): Promise<MailboxTestResult> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true }
    });
    if (!user || !user.email) {
      throw new Error('User does not have a valid company email configured.');
    }

    const email = user.email.toLowerCase().trim();
    const store = { ...(await this.loadStore(true)) };
    const existing = store[userId];

    let passwordToTest = '';
    let usingOverride = false;
    if (overrideAppPassword && overrideAppPassword.trim()) {
      passwordToTest = this.normalizeAppPassword(overrideAppPassword);
      if (passwordToTest.length !== 16) {
        throw new Error(
          `Google App Password must be exactly 16 characters (currently ${passwordToTest.length}).`
        );
      }
      usingOverride = true;
    } else if (existing?.encryptedAppPassword) {
      passwordToTest = this.decryptSecret(existing.encryptedAppPassword);
    } else {
      throw new Error('No App Password saved or entered to test.');
    }

    // 1) Verify IMAP (imap.gmail.com:993) first — confirms Google App Password & mailbox auth even on cloud hosts blocking outbound SMTP ports
    let imapOk = false;
    let imapError: string | undefined;
    const imapClient = new ImapFlow({
      host: 'imap.gmail.com',
      port: 993,
      secure: true,
      auth: { user: email, pass: passwordToTest },
      logger: false,
      connectionTimeout: 10000
    });
    try {
      await imapClient.connect();
      const lock = await imapClient.getMailboxLock('INBOX');
      lock.release();
      imapOk = true;
    } catch (err: any) {
      imapError = err?.responseText || err?.message || 'IMAP authentication failed';
    } finally {
      try {
        if (imapClient.usable) {
          await imapClient.logout();
        }
      } catch {
        // Ignore cleanup errors
      }
    }

    // 2) Probe SMTP (smtp.gmail.com:465) with short timeout; cloud containers (e.g. Railway) block outbound port 465 and relay via Office Dispatcher
    let smtpOk = false;
    let smtpError: string | undefined;
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        family: 4,
        auth: { user: email, pass: passwordToTest },
        connectionTimeout: 4500,
        greetingTimeout: 4500
      } as any);
      await transporter.verify();
      smtpOk = true;
    } catch (err: any) {
      smtpError = err?.message || 'SMTP verification failed';
    }

    const isSmtpCloudPortBlock = Boolean(
      smtpError && /timeout|timed out|econnrefused|enetunreach|ehostunreach|etimedout/i.test(smtpError)
    );
    const ok = imapOk && (smtpOk || isSmtpCloudPortBlock);
    const combinedError = !ok
      ? [imapError ? `IMAP: ${imapError}` : '', smtpError && !isSmtpCloudPortBlock ? `SMTP: ${smtpError}` : '']
          .filter(Boolean)
          .join(' | ') || smtpError || 'Verification failed'
      : null;

    if (existing?.encryptedAppPassword && !usingOverride) {
      store[userId] = {
        ...existing,
        email,
        gmailSyncStatus: ok ? 'CONNECTED' : 'ERROR',
        gmailVerifiedAt: ok ? new Date().toISOString() : existing.gmailVerifiedAt || null,
        gmailLastError: combinedError,
        updatedAt: new Date().toISOString()
      };
      await this.saveStore(store);
    }

    const latestStatus = this.toSafeStatus(store[userId]);
    return {
      ok,
      email,
      smtpOk,
      imapOk,
      smtpError,
      imapError,
      message: ok
        ? smtpOk
          ? `SMTP & IMAP verified cleanly for ${email}!`
          : `Google App Password verified via IMAP (:993) for ${email}! (Cloud host blocks direct SMTP :465; outbound mail dispatches via Office Relay.)`
        : `Verification failed for ${email}: ${combinedError}`,
      mailboxStatus: latestStatus
    };
  }

  /**
   * Resolve outbound sender email + SMTP credentials for a given userId or email.
   * Falls back seamlessly to info@aguatech.in if the salesperson hasn't enabled Option B.
   */
  public static async resolveSenderForUser(options?: {
    userId?: string | null;
    email?: string | null;
    fallbackFromEmail?: string;
    fallbackSenderName?: string;
  }): Promise<ResolvedSenderCredentials> {
    const fallbackEmail = (
      options?.fallbackFromEmail ||
      process.env.SMTP_FROM_EMAIL ||
      'info@aguatech.in'
    )
      .toLowerCase()
      .trim();
    const fallbackName = options?.fallbackSenderName || 'Aguatech Engineers Pvt. Ltd.';

    try {
      let targetUser: { id: string; name: string; email: string; isActive: boolean } | null = null;

      if (options?.userId) {
        targetUser = await prisma.user.findUnique({
          where: { id: options.userId },
          select: { id: true, name: true, email: true, isActive: true }
        });
      }

      if (!targetUser && options?.email) {
        const cleanEmail = options.email.toLowerCase().trim();
        if (cleanEmail && cleanEmail !== fallbackEmail) {
          targetUser = await prisma.user.findFirst({
            where: { email: cleanEmail, isActive: true },
            select: { id: true, name: true, email: true, isActive: true }
          });
        }
      }

      if (!targetUser || !targetUser.isActive || !targetUser.email) {
        return {
          usePersonal: false,
          email: fallbackEmail,
          senderName: fallbackName
        };
      }

      const store = await this.loadStore();
      const record = store[targetUser.id];
      if (!record || !record.sendEmailsFromPersonal || !record.encryptedAppPassword) {
        return {
          usePersonal: false,
          userId: targetUser.id,
          email: fallbackEmail,
          senderName: fallbackName
        };
      }

      const appPassword = this.decryptSecret(record.encryptedAppPassword);
      if (!appPassword || appPassword.length < 16) {
        return {
          usePersonal: false,
          userId: targetUser.id,
          email: fallbackEmail,
          senderName: fallbackName
        };
      }

      return {
        usePersonal: true,
        userId: targetUser.id,
        email: targetUser.email.toLowerCase().trim(),
        senderName: targetUser.name || targetUser.email,
        appPassword
      };
    } catch {
      return {
        usePersonal: false,
        email: fallbackEmail,
        senderName: fallbackName
      };
    }
  }

  /**
   * Look up decrypted personal SMTP credentials purely by sender email address.
   */
  public static async resolveSenderByEmail(senderEmail?: string | null): Promise<ResolvedSenderCredentials> {
    return this.resolveSenderForUser({ email: senderEmail });
  }

  /**
   * Get all active personal mailboxes that have saved App Passwords for two-way IMAP sync.
   */
  public static async getConnectedMailboxesForImap(): Promise<ImapMailboxCredential[]> {
    const store = await this.loadStore();
    const userIds = Object.keys(store).filter((uid) => Boolean(store[uid]?.encryptedAppPassword));
    if (userIds.length === 0) return [];

    const activeUsers = await prisma.user.findMany({
      where: {
        id: { in: userIds },
        isActive: true
      },
      select: { id: true, name: true, email: true }
    });

    const primaryEmail = (process.env.IMAP_USER || process.env.SMTP_FROM_EMAIL || 'info@aguatech.in')
      .toLowerCase()
      .trim();

    const list: ImapMailboxCredential[] = [];
    for (const u of activeUsers) {
      const rec = store[u.id];
      if (!rec?.encryptedAppPassword || !u.email) continue;
      const cleanEmail = u.email.toLowerCase().trim();
      if (!cleanEmail || cleanEmail === primaryEmail) continue;

      try {
        const appPassword = this.decryptSecret(rec.encryptedAppPassword);
        if (appPassword.length >= 16) {
          list.push({
            userId: u.id,
            userName: u.name || cleanEmail,
            email: cleanEmail,
            appPassword,
            sendEmailsFromPersonal: Boolean(rec.sendEmailsFromPersonal)
          });
        }
      } catch {
        // Ignore broken ciphertexts safely
      }
    }

    return list;
  }
}

