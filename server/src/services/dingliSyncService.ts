import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { prisma } from '../db';
import { UserMailboxService } from './userMailboxService';
import {
  DingliLineItem,
  DingliQuotationRecord,
  DingliStatusCategory,
  DINGLI_SHEET_CUTOFF_DATE,
  INITIAL_DINGLI_QUOTATIONS
} from '../data/dingliData';

const DINGLI_MAILBOX_CONFIG_KEY = 'DINGLI_MAILBOX_CONFIG';
const DINGLI_PIPELINE_STATE_KEY = 'DINGLI_PIPELINE_STATE';

const INTERNAL_IGNORED_DOMAINS = ['dinglisaarc.com', 'cndingli.com', 'aguatech.in'];
const INTERNAL_IGNORED_EMAILS = new Set([
  'aguatechengg@gmail.com',
  'mk.aguatech@gmail.com',
  'mk1.aguatech@gmail.com',
  'aguatechengineers@gmail.com',
  'info@aguatech.in',
  'marketing@aguatech.in'
]);

const DINGLI_MODEL_REGEX = /\b((?:JCPT|AMWP|GTWY|BA|BT|S|X)[0-9]{2,5}(?:\.[0-9]+)?(?:-[0-9A-Z]+)?(?:[A-Z]+\+?)?)\b/i;

export interface DingliMailboxConfig {
  email: string;
  appPasswordEnc?: string;
  enabled: boolean;
  sinceDate: string; // YYYY-MM-DD
  lastSyncAt?: string;
  lastError?: string | null;
  syncedEmailsCount: number;
  syncedQuotesCount: number;
}

export interface DingliMailboxPublicStatus {
  email: string;
  hasAppPassword: boolean;
  enabled: boolean;
  sinceDate: string;
  lastSyncAt: string | null;
  lastError: string | null;
  syncedEmailsCount: number;
  syncedQuotesCount: number;
}

function normalizeRef(val?: string | null): string {
  return String(val || '').trim().toUpperCase();
}

export function computeDingliExpectedPoDate(quotDateInput?: string | Date | null, offsetDays = 18): string {
  let base: Date;
  if (quotDateInput instanceof Date && !isNaN(quotDateInput.getTime())) {
    base = new Date(quotDateInput.getTime());
  } else {
    const raw = String(quotDateInput || '').trim();
    const dmy = raw.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
    if (dmy) {
      base = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    } else {
      const parsed = raw ? new Date(raw) : new Date();
      base = isNaN(parsed.getTime()) ? new Date() : parsed;
    }
  }
  base.setDate(base.getDate() + offsetDays);
  const dd = String(base.getDate()).padStart(2, '0');
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const yyyy = base.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function isInternalOrPartnerAddress(email: string): boolean {
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes('@')) return true;
  if (INTERNAL_IGNORED_EMAILS.has(clean)) return true;
  const domain = clean.split('@')[1] || '';
  return INTERNAL_IGNORED_DOMAINS.some(d => domain === d || domain.endsWith(`.${d}`));
}

function stripHtmlTags(html: string): string {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseIndianOrStdNumber(raw?: string | null): number {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[^0-9.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

function extractDingliMetadataFromEmail(params: {
  subject: string;
  textBody: string;
  htmlBody: string;
  attachments: Array<{ filename?: string; contentType?: string }>;
  fromAddrs: Array<{ address?: string; name?: string }>;
  toAddrs: Array<{ address?: string; name?: string }>;
  ccAddrs: Array<{ address?: string; name?: string }>;
}) {
  const { subject, textBody, htmlBody, attachments, fromAddrs, toAddrs, ccAddrs } = params;
  const combinedText = `${subject}\n${textBody}\n${stripHtmlTags(htmlBody)}`;

  // 1. Extract Quotation Reference (e.g. QT/01153/26-27 or DAP/SAL/SQ-26/00530)
  const quoteMatch = combinedText.match(/\b((?:QT\/\d+\/\d{2}-\d{2}|DAP\/SAL\/[A-Z0-9-]+\/\d+|DAWPIL\/\d+)(?:\s*\([^)]+\))?)\b/i);
  let quotNo = quoteMatch ? quoteMatch[1].trim().toUpperCase() : '';

  if (!quotNo && attachments.length > 0) {
    const pdfAtt = attachments.find(a => (a.filename || '').toLowerCase().endsWith('.pdf'));
    if (pdfAtt?.filename) {
      const mPdf = pdfAtt.filename.match(/(QT[-_]\d+[-_]\d{2}[-_]\d{2})/i);
      if (mPdf) quotNo = mPdf[1].replace(/[-_]/g, '/').replace('/26/27', '/26-27').toUpperCase();
    }
  }

  // 2. Identify External Customer (prefer To:, fallback CC:, fallback From: if customer reply)
  const allRecipients = [...toAddrs, ...ccAddrs];
  const externalRecipients = allRecipients.filter(r => r.address && !isInternalOrPartnerAddress(r.address));
  const externalSenders = fromAddrs.filter(r => r.address && !isInternalOrPartnerAddress(r.address));
  const customerEntry = externalRecipients[0] || externalSenders[0];
  const customerEmail = (customerEntry?.address || '').trim().toLowerCase();

  // 3. Extract Customer Name
  let customerName = '';
  const forMatch = subject.match(/\bfor\s+(.+?)(?:\s*-\s*QT|\s*\||$)/i);
  if (forMatch && forMatch[1]) {
    customerName = forMatch[1].replace(/\b(dingli|quotation|qt\/\d+\/\d{2}-\d{2})\b/gi, '').trim();
  }
  if (!customerName && customerEntry?.name) {
    customerName = customerEntry.name.replace(/["']/g, '').trim();
  }
  if (!customerName && customerEmail) {
    const dom = customerEmail.split('@')[1]?.split('.')[0] || '';
    if (dom && !['gmail', 'yahoo', 'rediffmail', 'outlook', 'hotmail'].includes(dom)) {
      customerName = dom.charAt(0).toUpperCase() + dom.slice(1);
    } else {
      customerName = customerEmail;
    }
  }

  // 4. Extract Value (prefer Taxable price before Grand Total if shown)
  let offeredValue = 0;
  const taxableMatch = combinedText.match(/taxable(?:\s*value|\s*amount)?\s*[:=]?\s*(?:₹|rs\.?|inr)?\s*([0-9,]+(?:\.\d{1,2})?)/i);
  const totalMatch = combinedText.match(/(?:total(?:\s*amount)?|grand\s*total|upr\s*offered)\s*(?:is|:|=)?\s*(?:₹|rs\.?|inr)?\s*([0-9,]+(?:\.\d{1,2})?)/i);
  const anyRsMatch = combinedText.match(/(?:₹|rs\.?)\s*([0-9,]{4,}(?:\.\d{1,2})?)/i);

  if (taxableMatch) offeredValue = parseIndianOrStdNumber(taxableMatch[1]);
  else if (totalMatch) offeredValue = parseIndianOrStdNumber(totalMatch[1]);
  else if (anyRsMatch) offeredValue = parseIndianOrStdNumber(anyRsMatch[1]);

  // 5. Extract Product, Model & Height
  let product = 'Aerial Work Platform (Dingli)';
  if (/\bscissor\s*lift\b/i.test(combinedText)) product = 'Scissor Lift';
  else if (/\bboom\s*lift\b/i.test(combinedText)) product = 'Boom Lift';
  else if (/\bvertical\s*mast\b/i.test(combinedText)) product = 'Vertical Mast Lift';

  const modelMatch = combinedText.match(DINGLI_MODEL_REGEX);
  const modelNumber = modelMatch ? modelMatch[1].toUpperCase() : 'Pending Spec';

  const heightMatch = combinedText.match(/\b(\d{1,2}(?:\.\d+)?\s*(?:mtrs?|meters?|m))\b/i);
  const platformHeight = heightMatch ? heightMatch[1] : '-';

  const qtyMatch = combinedText.match(/\b(\d{1,2})\s*(?:units?|nos?|pcs?)\b/i);
  const qty = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 1;

  const pdfAtt = attachments.find(a => (a.filename || '').toLowerCase().endsWith('.pdf'));

  return {
    quotNo,
    customerEmail,
    customerName: customerName || 'Dingli Inquiry Customer',
    offeredValue,
    product,
    modelNumber,
    platformHeight,
    qty,
    pdfAttachmentName: pdfAtt?.filename || undefined
  };
}

export class DingliSyncService {
  private static pipelineCache: DingliQuotationRecord[] | null = null;
  private static isSyncing = false;
  private static pollTimer: NodeJS.Timeout | null = null;

  private static async loadPipeline(): Promise<DingliQuotationRecord[]> {
    if (this.pipelineCache) return this.pipelineCache;

    try {
      const cfg = await prisma.systemConfig.findUnique({ where: { key: DINGLI_PIPELINE_STATE_KEY } });
      if (cfg?.value) {
        const parsed = JSON.parse(cfg.value);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.pipelineCache = parsed;
          return parsed;
        }
      }
    } catch (err: any) {
      console.warn('[DingliSync] Could not parse stored pipeline state, seeding defaults:', err.message);
    }

    this.pipelineCache = INITIAL_DINGLI_QUOTATIONS.map(item => ({ ...item, lineItems: [...item.lineItems] }));
    await this.savePipeline(this.pipelineCache);
    return this.pipelineCache;
  }

  private static async savePipeline(records: DingliQuotationRecord[]): Promise<void> {
    const indexed = records.map((r, i) => ({ ...r, srNo: i + 1 }));
    this.pipelineCache = indexed;
    await prisma.systemConfig.upsert({
      where: { key: DINGLI_PIPELINE_STATE_KEY },
      update: { value: JSON.stringify(indexed) },
      create: {
        key: DINGLI_PIPELINE_STATE_KEY,
        value: JSON.stringify(indexed),
        description: 'Dingli AWP Dealership Pipeline & Historical Seed State'
      }
    });
  }

  private static async loadMailboxConfig(): Promise<DingliMailboxConfig> {
    try {
      const cfg = await prisma.systemConfig.findUnique({ where: { key: DINGLI_MAILBOX_CONFIG_KEY } });
      if (cfg?.value) {
        const parsed = JSON.parse(cfg.value);
        return {
          email: parsed.email || 'aguatechengg@gmail.com',
          appPasswordEnc: parsed.appPasswordEnc || undefined,
          enabled: Boolean(parsed.enabled),
          sinceDate: parsed.sinceDate || DINGLI_SHEET_CUTOFF_DATE,
          lastSyncAt: parsed.lastSyncAt || undefined,
          lastError: parsed.lastError ?? null,
          syncedEmailsCount: Number(parsed.syncedEmailsCount) || 0,
          syncedQuotesCount: Number(parsed.syncedQuotesCount) || 0
        };
      }
    } catch {
      // ignore and return defaults
    }

    return {
      email: 'aguatechengg@gmail.com',
      enabled: false,
      sinceDate: DINGLI_SHEET_CUTOFF_DATE,
      lastError: null,
      syncedEmailsCount: 0,
      syncedQuotesCount: 0
    };
  }

  private static async saveMailboxConfig(cfg: DingliMailboxConfig): Promise<void> {
    await prisma.systemConfig.upsert({
      where: { key: DINGLI_MAILBOX_CONFIG_KEY },
      update: { value: JSON.stringify(cfg) },
      create: {
        key: DINGLI_MAILBOX_CONFIG_KEY,
        value: JSON.stringify(cfg),
        description: 'Encrypted IMAP configuration for Dingli dealership mailbox (aguatechengg@gmail.com)'
      }
    });
  }

  public static async getPublicMailboxStatus(): Promise<DingliMailboxPublicStatus> {
    const cfg = await this.loadMailboxConfig();
    return {
      email: cfg.email,
      hasAppPassword: Boolean(cfg.appPasswordEnc),
      enabled: cfg.enabled,
      sinceDate: cfg.sinceDate,
      lastSyncAt: cfg.lastSyncAt || null,
      lastError: cfg.lastError || null,
      syncedEmailsCount: cfg.syncedEmailsCount,
      syncedQuotesCount: cfg.syncedQuotesCount
    };
  }

  public static async getPipelinePayload() {
    const records = await this.loadPipeline();
    const mailboxStatus = await this.getPublicMailboxStatus();

    const active = records.filter(r => r.statusCategory === 'ACTIVE');
    const hold = records.filter(r => r.statusCategory === 'HOLD');
    const closed = records.filter(r => r.statusCategory === 'CLOSED');
    const orders = records.filter(r => r.statusCategory === 'ORDER');
    const unassignedActive = active.filter(r => !r.salesPerson || r.salesPerson.toLowerCase() === 'unassigned');

    return {
      success: true,
      cutoffDate: DINGLI_SHEET_CUTOFF_DATE,
      mailbox: mailboxStatus,
      summary: {
        totalCount: records.length,
        activeCount: active.length,
        activeValue: active.reduce((s, r) => s + (Number(r.value) || 0), 0),
        activeExpectedPoValue: active.reduce((s, r) => s + (Number(r.expectedPoValue) || 0), 0),
        holdCount: hold.length,
        holdValue: hold.reduce((s, r) => s + (Number(r.value) || 0), 0),
        closedCount: closed.length,
        closedValue: closed.reduce((s, r) => s + (Number(r.value) || 0), 0),
        ordersCount: orders.length,
        ordersValue: orders.reduce((s, r) => s + (Number(r.value) || 0), 0),
        unassignedCount: unassignedActive.length
      },
      quotations: records
    };
  }

  public static async verifyAndSaveMailbox(params: {
    email?: string;
    appPassword?: string;
    sinceDate?: string;
    enabled?: boolean;
  }): Promise<{ mailbox: DingliMailboxPublicStatus; syncResult?: any }> {
    const existing = await this.loadMailboxConfig();
    const targetEmail = (params.email || existing.email || 'aguatechengg@gmail.com').trim().toLowerCase();
    const cleanPass = params.appPassword ? params.appPassword.replace(/\s+/g, '') : '';
    const effectivePass = cleanPass || (existing.appPasswordEnc ? UserMailboxService.decryptSecret(existing.appPasswordEnc) : '');

    if (!effectivePass) {
      throw new Error('16-digit Google App Password is required for Gmail IMAP verification.');
    }

    const client = new ImapFlow({
      host: 'imap.gmail.com',
      port: 993,
      secure: true,
      auth: { user: targetEmail, pass: effectivePass },
      logger: false,
      tls: { rejectUnauthorized: false },
      connectionTimeout: 12000,
      greetingTimeout: 12000,
      socketTimeout: 15000
    });

    try {
      await client.connect();
      await client.logout();
    } catch (err: any) {
      const msg = err?.responseText || err?.message || 'IMAP login failed';
      throw new Error(`Gmail verification failed for ${targetEmail}: ${msg}`);
    }

    const updated: DingliMailboxConfig = {
      ...existing,
      email: targetEmail,
      appPasswordEnc: cleanPass ? UserMailboxService.encryptSecret(cleanPass) : existing.appPasswordEnc,
      enabled: params.enabled !== undefined ? Boolean(params.enabled) : true,
      sinceDate: params.sinceDate && /^\d{4}-\d{2}-\d{2}$/.test(params.sinceDate)
        ? params.sinceDate
        : (existing.sinceDate || DINGLI_SHEET_CUTOFF_DATE),
      lastError: null
    };
    await this.saveMailboxConfig(updated);

    let syncResult: any = null;
    if (updated.enabled) {
      try {
        syncResult = await this.syncDingliMailbox({ sinceDate: updated.sinceDate });
      } catch (e: any) {
        console.warn('[DingliSync] Post-verify immediate sync notice:', e.message);
      }
    }

    return { mailbox: await this.getPublicMailboxStatus(), syncResult };
  }

  /**
   * Poll aguatechengg@gmail.com directly for @dinglisaarc.com emails since cutoff date (default 2026-10-08).
   * Newly discovered quotes/enquiries are ALWAYS left 'Unassigned' for manual review & assignment.
   */
  public static async syncDingliMailbox(options?: { sinceDate?: string }): Promise<{
    scannedCount: number;
    newQuotesAdded: number;
    repliesLogged: number;
    skippedExisting: number;
    sinceDate: string;
  }> {
    if (this.isSyncing) {
      return { scannedCount: 0, newQuotesAdded: 0, repliesLogged: 0, skippedExisting: 0, sinceDate: DINGLI_SHEET_CUTOFF_DATE };
    }

    const cfg = await this.loadMailboxConfig();
    if (!cfg.enabled || !cfg.appPasswordEnc) {
      return { scannedCount: 0, newQuotesAdded: 0, repliesLogged: 0, skippedExisting: 0, sinceDate: cfg.sinceDate };
    }

    this.isSyncing = true;
    const effectiveSince = options?.sinceDate && /^\d{4}-\d{2}-\d{2}$/.test(options.sinceDate)
      ? options.sinceDate
      : (cfg.sinceDate || DINGLI_SHEET_CUTOFF_DATE);

    const sinceQueryDate = new Date(`${effectiveSince}T00:00:00Z`);
    if (!isNaN(sinceQueryDate.getTime())) {
      sinceQueryDate.setUTCDate(sinceQueryDate.getUTCDate() - 1); // 1 day timezone safety margin
    }

    let scannedCount = 0;
    let newQuotesAdded = 0;
    let repliesLogged = 0;
    let skippedExisting = 0;

    try {
      const appPass = UserMailboxService.decryptSecret(cfg.appPasswordEnc);
      const client = new ImapFlow({
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: { user: cfg.email, pass: appPass },
        logger: false,
        tls: { rejectUnauthorized: false },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 25000
      });
      client.on('error', () => {});

      await client.connect();
      const pipeline = await this.loadPipeline();

      const trackedCustomerEmails = new Set(
        pipeline.map(r => (r.mailId || '').trim().toLowerCase()).filter(Boolean)
      );
      const seenMessageIds = new Set(
        pipeline.map(r => (r.emailMessageId || '').trim().toLowerCase()).filter(Boolean)
      );

      try {
        const lock = await client.getMailboxLock('INBOX');
        try {
          const uids = await client.search({ since: sinceQueryDate }, { uid: true });
          const targetUids = (Array.isArray(uids) ? uids : []).slice(-400);

          // Fast envelope pre-filter so non-Dingli personal mail is never even downloaded
          const candidateUids: number[] = [];
          for (let i = 0; i < targetUids.length; i += 200) {
            const batch = targetUids.slice(i, i + 200);
            for await (const msg of client.fetch(batch.join(','), { uid: true, envelope: true }, { uid: true })) {
              const fromList = (msg.envelope?.from || []).map(a => (a.address || '').toLowerCase());
              const toList = (msg.envelope?.to || []).map(a => (a.address || '').toLowerCase());
              const ccList = (msg.envelope?.cc || []).map(a => (a.address || '').toLowerCase());
              const allAddrs = [...fromList, ...toList, ...ccList];
              const subj = msg.envelope?.subject || '';
              const msgId = (msg.envelope?.messageId || '').trim().toLowerCase();

              if (msgId && seenMessageIds.has(msgId)) continue;

              const involvesDingli = allAddrs.some(a => a.includes('dinglisaarc.com') || a.includes('cndingli.com'))
                || /\b(QT\/\d+\/\d{2}-\d{2}|DAWPIL\/|DAP\/SAL\/|Dingli quotation)\b/i.test(subj);
              const isTrackedCustomerReply = fromList.some(a => a && trackedCustomerEmails.has(a));

              if (involvesDingli || isTrackedCustomerReply) {
                candidateUids.push(Number(msg.uid));
              }
            }
          }

          if (candidateUids.length > 0) {
            for await (const msg of client.fetch(candidateUids.join(','), { uid: true, source: true, envelope: true }, { uid: true })) {
              if (!msg.source) continue;
              scannedCount++;
              const parsed = await simpleParser(msg.source);
              const msgDate = msg.envelope?.date ? new Date(msg.envelope.date) : (parsed.date || new Date());
              const msgDateYmd = msgDate.toISOString().slice(0, 10);
              if (msgDateYmd < effectiveSince) continue;

              const messageId = (parsed.messageId || msg.envelope?.messageId || `imap-${msg.uid}-${msgDate.getTime()}`).trim().toLowerCase();
              if (seenMessageIds.has(messageId)) {
                skippedExisting++;
                continue;
              }

              const subject = parsed.subject || msg.envelope?.subject || '(No Subject)';
              const textBody = parsed.text || '';
              const htmlBody = typeof parsed.html === 'string' ? parsed.html : '';

              const fromAddrs = (parsed.from?.value || []).map(v => ({ address: v.address, name: v.name }));
              const toAddrs = (Array.isArray(parsed.to) ? parsed.to.flatMap(t => t.value) : (parsed.to?.value || [])).map(v => ({ address: v.address, name: v.name }));
              const ccAddrs = (Array.isArray(parsed.cc) ? parsed.cc.flatMap(t => t.value) : (parsed.cc?.value || [])).map(v => ({ address: v.address, name: v.name }));

              const fromDomains = fromAddrs.map(a => (a.address || '').toLowerCase());
              const isFromDingliPartner = fromDomains.some(a => a.includes('dinglisaarc.com') || a.includes('cndingli.com'));

              const extracted = extractDingliMetadataFromEmail({
                subject,
                textBody,
                htmlBody,
                attachments: (parsed.attachments || []).map(a => ({ filename: a.filename, contentType: a.contentType })),
                fromAddrs,
                toAddrs,
                ccAddrs
              });

              // Handle Customer Reply on an already-tracked Dingli quote
              if (!isFromDingliPartner && extracted.customerEmail && trackedCustomerEmails.has(extracted.customerEmail)) {
                const matchingRecord = pipeline.find(r => (r.mailId || '').trim().toLowerCase() === extracted.customerEmail);
                if (matchingRecord?.leadId) {
                  await prisma.leadActivity.create({
                    data: {
                      leadId: matchingRecord.leadId,
                      type: 'EMAIL_RECEIVED',
                      summary: `Customer Reply via ${cfg.email}: ${subject}`,
                      content: textBody.slice(0, 1500),
                      authorName: matchingRecord.customerName,
                      metadataJson: JSON.stringify({ messageId, from: extracted.customerEmail, dingliQuote: matchingRecord.quotNo })
                    }
                  }).catch(() => {});
                  await prisma.lead.update({
                    where: { id: matchingRecord.leadId },
                    data: { autoFollowupStopped: true, followupStatus: 'COMPLETED' }
                  }).catch(() => {});
                  repliesLogged++;
                }
                seenMessageIds.add(messageId);
                continue;
              }

              // Skip non-quotation Dingli marketing blasts without customer or quotation ref unless a quote ref exists
              const isDingliQuoteEmail = Boolean(extracted.quotNo) || (isFromDingliPartner && Boolean(extracted.customerEmail));
              if (!isDingliQuoteEmail) {
                continue;
              }

              const effectiveQuotNo = extracted.quotNo || `DINGLI-MAIL-${msgDateYmd.replace(/-/g, '')}-${msg.uid}`;
              const normQuoteKey = normalizeRef(effectiveQuotNo);

              // Never duplicate an existing historical sheet quote OR already synced quote
              const existingIdx = pipeline.findIndex(r => normalizeRef(r.quotNo) === normQuoteKey);
              if (existingIdx >= 0) {
                // If email brought a newly seen PDF or messageId for an existing record, link without overwriting rep!
                if (!pipeline[existingIdx].emailMessageId) {
                  pipeline[existingIdx].emailMessageId = messageId;
                }
                if (!pipeline[existingIdx].pdfAttachmentName && extracted.pdfAttachmentName) {
                  pipeline[existingIdx].pdfAttachmentName = extracted.pdfAttachmentName;
                }
                skippedExisting++;
                seenMessageIds.add(messageId);
                continue;
              }

              // Remove any placeholder PENDING-ALFA-180 if Alfa Tooling real quote arrives
              if (extracted.customerEmail === 'alfatoolingsystemz@rediffmail.com') {
                const placeholderIdx = pipeline.findIndex(r => r.quotNo === 'PENDING-ALFA-180');
                if (placeholderIdx >= 0) {
                  pipeline.splice(placeholderIdx, 1);
                }
              }

              // Create / link CRM Lead strictly as 'Unassigned' (never auto-assign!)
              const leadId = await this.upsertDingliLead({
                customerName: extracted.customerName,
                customerEmail: extracted.customerEmail,
                product: `${extracted.product}${extracted.modelNumber !== 'Pending Spec' ? ` (${extracted.modelNumber})` : ''}`,
                quotNo: effectiveQuotNo,
                quotDateYmd: msgDateYmd,
                value: extracted.offeredValue,
                subject,
                snippet: textBody.slice(0, 1200),
                pdfAttachmentName: extracted.pdfAttachmentName,
                sourceMailbox: cfg.email,
                messageId
              });

              const lineItem: DingliLineItem = {
                id: `dl-mail-${Date.now()}-${msg.uid}`,
                product: extracted.product,
                modelNumber: extracted.modelNumber,
                platformHeight: extracted.platformHeight,
                qty: extracted.qty,
                value: extracted.offeredValue
              };

              const newRecord: DingliQuotationRecord = {
                id: `dingli-mail-${Date.now()}-${msg.uid}`,
                srNo: 1,
                salesPerson: 'Unassigned', // Strict rule: do NOT auto-assign newly fetched quotations!
                quotNo: effectiveQuotNo,
                quotDate: msgDateYmd,
                customerName: extracted.customerName,
                contactPerson: toAddrs.find(t => t.address?.toLowerCase() === extracted.customerEmail)?.name || extracted.customerName,
                contactNo: '',
                mailId: extracted.customerEmail,
                place: 'India',
                product: extracted.product,
                modelNumber: extracted.modelNumber,
                platformHeight: extracted.platformHeight,
                qty: extracted.qty,
                value: extracted.offeredValue,
                expectedPoValue: extracted.offeredValue,
                poExpectedBy: computeDingliExpectedPoDate(msgDateYmd, 18),
                status: 'New - Pending Review',
                statusCategory: 'ACTIVE',
                remarks: extracted.pdfAttachmentName
                  ? `Fetched from ${cfg.email} (PDF: ${extracted.pdfAttachmentName}). Pending salesperson assignment.`
                  : `Fetched from ${cfg.email}. Pending salesperson assignment.`,
                source: 'GMAIL_DINGLI_FETCH',
                isPriorityFollowup: true,
                pdfAttachmentName: extracted.pdfAttachmentName,
                emailMessageId: messageId,
                emailThreadSubject: subject,
                leadId,
                lineItems: [lineItem],
                createdAt: new Date().toISOString()
              };

              // New quotes go to top of list for immediate review
              pipeline.unshift(newRecord);
              if (extracted.customerEmail) trackedCustomerEmails.add(extracted.customerEmail);
              seenMessageIds.add(messageId);
              newQuotesAdded++;
            }
          }
        } finally {
          lock.release();
        }
      } finally {
        await client.logout().catch(() => {});
      }

      if (newQuotesAdded > 0 || skippedExisting > 0) {
        await this.savePipeline(pipeline);
      }

      await this.saveMailboxConfig({
        ...cfg,
        lastSyncAt: new Date().toISOString(),
        lastError: null,
        syncedEmailsCount: cfg.syncedEmailsCount + scannedCount,
        syncedQuotesCount: cfg.syncedQuotesCount + newQuotesAdded
      });

      return { scannedCount, newQuotesAdded, repliesLogged, skippedExisting, sinceDate: effectiveSince };
    } catch (err: any) {
      const msg = err?.responseText || err?.message || 'Unknown Dingli IMAP sync error';
      await this.saveMailboxConfig({
        ...cfg,
        lastSyncAt: new Date().toISOString(),
        lastError: msg
      }).catch(() => {});
      throw err;
    } finally {
      this.isSyncing = false;
    }
  }

  private static async upsertDingliLead(params: {
    customerName: string;
    customerEmail: string;
    product: string;
    quotNo: string;
    quotDateYmd: string;
    value: number;
    subject: string;
    snippet: string;
    pdfAttachmentName?: string;
    sourceMailbox: string;
    messageId: string;
  }): Promise<string | undefined> {
    try {
      let lead = params.customerEmail
        ? await prisma.lead.findFirst({ where: { email: { equals: params.customerEmail } } })
        : null;

      if (!lead) {
        lead = await prisma.lead.create({
          data: {
            source: 'DINGLI_AWP',
            leadType: 'DIRECT',
            inquiryDate: new Date(`${params.quotDateYmd}T09:00:00Z`),
            buyerName: params.customerName,
            companyName: params.customerName,
            email: params.customerEmail || undefined,
            productName: params.product,
            probableValue: params.value > 0 ? `₹${params.value.toLocaleString('en-IN')}` : undefined,
            pipelineStage: 'QUOTATION_SENT',
            assignedTo: 'Unassigned',
            assignedUserId: null,
            quotationRef: params.quotNo,
            expectedPoValue: params.value > 0 ? params.value : undefined,
            expectedPoDate: computeDingliExpectedPoDate(params.quotDateYmd, 18),
            followupType: 'MANUAL',
            followupStatus: 'PENDING',
            autoFollowupStopped: true, // Stay silent until management assigns manually
            notes: `Auto-captured from ${params.sourceMailbox} (${params.subject})`
          }
        });
      } else {
        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            quotationRef: params.quotNo,
            pipelineStage: lead.pipelineStage === 'WON' ? 'WON' : 'QUOTATION_SENT',
            expectedPoValue: params.value > 0 ? params.value : lead.expectedPoValue
          }
        });
      }

      await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          type: 'SYSTEM_ALERT',
          summary: `Dingli Partner Quote ${params.quotNo} captured (${params.sourceMailbox})`,
          content: [
            `Subject: ${params.subject}`,
            params.pdfAttachmentName ? `Attachment: ${params.pdfAttachmentName}` : null,
            params.value > 0 ? `Offered Value: ₹${params.value.toLocaleString('en-IN')}` : null,
            `Assignment Status: Unassigned (Pending Manual Review)`,
            '',
            params.snippet
          ].filter(Boolean).join('\n'),
          authorName: 'Dingli Sync Bot',
          metadataJson: JSON.stringify({
            quotNo: params.quotNo,
            messageId: params.messageId,
            pdfAttachmentName: params.pdfAttachmentName
          })
        }
      });

      return lead.id;
    } catch (err: any) {
      console.warn('[DingliSync] Lead upsert non-fatal warning:', err.message);
      return undefined;
    }
  }

  public static async updateOpportunity(payload: {
    id?: string;
    quotNo?: string;
    salesPerson?: string;
    status?: string;
    statusCategory?: DingliStatusCategory;
    expectedPoValue?: number;
    value?: number;
    poExpectedBy?: string;
    remarks?: string;
    contactPerson?: string;
    contactNo?: string;
    mailId?: string;
    place?: string;
  }): Promise<DingliQuotationRecord> {
    const pipeline = await this.loadPipeline();
    const idx = pipeline.findIndex(r =>
      (payload.id && r.id === payload.id) ||
      (payload.quotNo && normalizeRef(r.quotNo) === normalizeRef(payload.quotNo))
    );
    if (idx < 0) {
      throw new Error(`Dingli quotation not found (${payload.id || payload.quotNo}).`);
    }

    const item = { ...pipeline[idx] };
    if (payload.salesPerson !== undefined) item.salesPerson = payload.salesPerson.trim() || 'Unassigned';
    if (payload.status !== undefined) item.status = payload.status;
    if (payload.statusCategory !== undefined) item.statusCategory = payload.statusCategory;
    if (payload.value !== undefined) item.value = Number(payload.value) || 0;
    if (payload.expectedPoValue !== undefined) item.expectedPoValue = Number(payload.expectedPoValue) || 0;
    if (payload.poExpectedBy !== undefined) item.poExpectedBy = payload.poExpectedBy;
    if (payload.remarks !== undefined) item.remarks = payload.remarks;
    if (payload.contactPerson !== undefined) item.contactPerson = payload.contactPerson;
    if (payload.contactNo !== undefined) item.contactNo = payload.contactNo;
    if (payload.mailId !== undefined) item.mailId = payload.mailId;
    if (payload.place !== undefined) item.place = payload.place;
    item.updatedAt = new Date().toISOString();

    // Sync assignment & stage changes back to linked CRM Lead when present
    if (item.leadId) {
      try {
        let matchedUserId: string | null | undefined = undefined;
        if (payload.salesPerson !== undefined) {
          if (item.salesPerson.toLowerCase() === 'unassigned') {
            matchedUserId = null;
          } else {
            const users = await prisma.user.findMany({ where: { isActive: true }, select: { id: true, name: true } });
            const matched = users.find(u => u.name.trim().toLowerCase() === item.salesPerson.toLowerCase());
            matchedUserId = matched ? matched.id : null;
          }
        }

        const nextStage = item.statusCategory === 'ORDER'
          ? 'WON'
          : item.statusCategory === 'CLOSED'
            ? 'LOST'
            : undefined;

        await prisma.lead.update({
          where: { id: item.leadId },
          data: {
            ...(payload.salesPerson !== undefined ? { assignedTo: item.salesPerson, assignedUserId: matchedUserId } : {}),
            ...(nextStage ? { pipelineStage: nextStage } : {}),
            ...(payload.expectedPoValue !== undefined ? { expectedPoValue: item.expectedPoValue } : {}),
            ...(payload.poExpectedBy !== undefined ? { expectedPoDate: item.poExpectedBy } : {})
          }
        });
      } catch (e: any) {
        console.warn('[DingliSync] Could not sync lead update:', e.message);
      }
    }

    pipeline[idx] = item;
    await this.savePipeline(pipeline);
    return item;
  }

  public static async addOpportunity(payload: Partial<DingliQuotationRecord>): Promise<DingliQuotationRecord> {
    const pipeline = await this.loadPipeline();
    const quotDate = payload.quotDate || new Date().toISOString().slice(0, 10);
    const val = Number(payload.value) || 0;
    const item: DingliQuotationRecord = {
      id: `dingli-man-${Date.now()}`,
      srNo: 1,
      salesPerson: payload.salesPerson?.trim() || 'Unassigned',
      quotNo: (payload.quotNo || `QT-DINGLI-${Date.now().toString().slice(-5)}`).trim(),
      quotDate,
      customerName: (payload.customerName || '').trim(),
      contactPerson: payload.contactPerson || payload.customerName || '',
      contactNo: payload.contactNo || '',
      mailId: payload.mailId || '',
      place: payload.place || 'Pune',
      product: payload.product || 'Scissor Lift',
      modelNumber: payload.modelNumber || '-',
      platformHeight: payload.platformHeight || '-',
      qty: Number(payload.qty) || 1,
      value: val,
      expectedPoValue: Number(payload.expectedPoValue ?? val) || 0,
      poExpectedBy: payload.poExpectedBy || computeDingliExpectedPoDate(quotDate, 18),
      status: payload.status || 'Under Discussion',
      statusCategory: payload.statusCategory || 'ACTIVE',
      remarks: payload.remarks || '',
      source: 'MANUAL_ENTRY',
      isPriorityFollowup: true,
      lineItems: [
        {
          id: `dl-man-item-${Date.now()}`,
          product: payload.product || 'Scissor Lift',
          modelNumber: payload.modelNumber || '-',
          platformHeight: payload.platformHeight || '-',
          qty: Number(payload.qty) || 1,
          value: val
        }
      ],
      createdAt: new Date().toISOString()
    };

    pipeline.unshift(item);
    await this.savePipeline(pipeline);
    return item;
  }

  public static startBackgroundSync(intervalMs = 180_000): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
    setTimeout(() => {
      this.syncDingliMailbox().catch(() => {});
    }, 25_000);
    this.pollTimer = setInterval(() => {
      this.syncDingliMailbox().catch(() => {});
    }, intervalMs);
  }
}

