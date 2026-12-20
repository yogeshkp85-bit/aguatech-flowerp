import { prisma } from '../db';
import { DingliQuotationRecord } from '../data/dingliData';
import { DingliSyncService, isInternalOrPartnerAddress } from './dingliSyncService';
import { UserMailboxService } from './userMailboxService';
import { DispatchQueueService } from './dispatchQueueService';

export type DingliFollowupTemplateType = 'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT';

export interface DingliFollowupConfig {
  enabled: boolean;
  intervalDays: number;
  dailyCap: number;
  senderEmail: string; // Always marketing@aguatech.in
  ccAddress: string;
  includeOriginalLoop: boolean;
  defaultTemplate: DingliFollowupTemplateType;
  lastAutoRunAt?: string | null;
}

export const DEFAULT_DINGLI_FOLLOWUP_CONFIG: DingliFollowupConfig = {
  enabled: false,
  intervalDays: 14,
  dailyCap: 25,
  senderEmail: 'marketing@aguatech.in',
  ccAddress: '',
  includeOriginalLoop: true,
  defaultTemplate: 'STATUS_CHECK',
  lastAutoRunAt: null
};

const DINGLI_FOLLOWUP_CONFIG_KEY = 'DINGLI_FOLLOWUP_CONFIG';

function escapeHtml(raw?: string | null): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isEligibleExternalEmail(raw?: string | null): boolean {
  if (!raw) return false;
  const clean = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return false;
  if (clean.includes('noreply') || clean.includes('no-reply') || clean.includes('donotreply')) return false;
  return !isInternalOrPartnerAddress(clean);
}

export class DingliFollowupService {
  private static schedulerTimer: NodeJS.Timeout | null = null;
  private static isRunningBatch = false;

  public static async getConfig(): Promise<DingliFollowupConfig> {
    try {
      const row = await prisma.systemConfig.findUnique({ where: { key: DINGLI_FOLLOWUP_CONFIG_KEY } });
      if (row?.value) {
        const parsed = JSON.parse(row.value);
        return {
          ...DEFAULT_DINGLI_FOLLOWUP_CONFIG,
          ...parsed,
          senderEmail: 'marketing@aguatech.in', // Enforced: always send Dingli follow-ups from Marketing
          intervalDays: Math.max(3, Math.min(90, Number(parsed.intervalDays || 14))),
          dailyCap: Math.max(1, Math.min(150, Number(parsed.dailyCap || 25)))
        };
      }
    } catch { }
    return { ...DEFAULT_DINGLI_FOLLOWUP_CONFIG };
  }

  public static async saveConfig(patch: Partial<DingliFollowupConfig>): Promise<DingliFollowupConfig> {
    const current = await this.getConfig();
    const next: DingliFollowupConfig = {
      ...current,
      ...(patch.enabled !== undefined ? { enabled: Boolean(patch.enabled) } : {}),
      ...(patch.intervalDays !== undefined ? { intervalDays: Math.max(3, Math.min(90, Number(patch.intervalDays) || 14)) } : {}),
      ...(patch.dailyCap !== undefined ? { dailyCap: Math.max(1, Math.min(150, Number(patch.dailyCap) || 25)) } : {}),
      ...(patch.ccAddress !== undefined ? { ccAddress: String(patch.ccAddress || '').trim() } : {}),
      ...(patch.includeOriginalLoop !== undefined ? { includeOriginalLoop: Boolean(patch.includeOriginalLoop) } : {}),
      ...(patch.defaultTemplate && ['STATUS_CHECK', 'TECH_SUPPORT', 'ADDITIONAL_SUPPORT'].includes(patch.defaultTemplate)
        ? { defaultTemplate: patch.defaultTemplate }
        : {}),
      ...(patch.lastAutoRunAt !== undefined ? { lastAutoRunAt: patch.lastAutoRunAt } : {}),
      senderEmail: 'marketing@aguatech.in'
    };

    await prisma.systemConfig.upsert({
      where: { key: DINGLI_FOLLOWUP_CONFIG_KEY },
      update: { value: JSON.stringify(next) },
      create: {
        key: DINGLI_FOLLOWUP_CONFIG_KEY,
        value: JSON.stringify(next),
        description: 'Dingli AWP Project Follow-Up Settings (Marketing Mailbox)'
      }
    });
    return next;
  }

  public static resolveThreadAndLoop(
    quote: DingliQuotationRecord,
    opts?: { primaryTo?: string; configCc?: string; includeOriginalLoop?: boolean }
  ): {
    toAddress: string;
    ccList: string[];
    ccHeader: string;
    inReplyTo?: string;
    references?: string;
    hasThreadLink: boolean;
  } {
    const primary = (opts?.primaryTo || quote.mailId || '').trim();
    const primaryLower = primary.toLowerCase();

    // Include any extra external To addresses from the original email (excluding duplicates)
    const toList: string[] = [];
    const seenTo = new Set<string>();
    for (const candidate of [primary, ...(Array.isArray(quote.loopToEmails) ? quote.loopToEmails : [])]) {
      const clean = String(candidate || '').trim();
      const low = clean.toLowerCase();
      if (!clean || !clean.includes('@') || seenTo.has(low)) continue;
      if (low !== primaryLower && !isEligibleExternalEmail(low)) continue;
      seenTo.add(low);
      toList.push(clean);
    }

    // Include original Dingli sender + ALL original CC loop IDs + optional config CC (deduped, excluding To & marketing@)
    const ccList: string[] = [];
    const seenCc = new Set<string>([...seenTo, 'marketing@aguatech.in']);
    const loopCandidates: string[] = [];

    if (opts?.includeOriginalLoop !== false) {
      if (quote.emailSenderEmail) loopCandidates.push(quote.emailSenderEmail);
      if (Array.isArray(quote.loopCcEmails)) loopCandidates.push(...quote.loopCcEmails);
    }
    if (opts?.configCc) {
      loopCandidates.push(...String(opts.configCc).split(/[;,]+/));
    }

    for (const raw of loopCandidates) {
      const clean = String(raw || '').trim();
      const low = clean.toLowerCase();
      if (!clean || !clean.includes('@') || seenCc.has(low)) continue;
      seenCc.add(low);
      ccList.push(clean);
    }

    // Preserve exact RFC 5322 Message-ID & References chain so replies land in the same email thread
    const rawReplyId = String(quote.emailReplyMessageId || quote.emailMessageId || '').trim();
    const formatMid = (id: string) => {
      const t = id.trim();
      if (!t || t.toLowerCase().startsWith('imap-')) return '';
      return /^<.+>$/.test(t) ? t : `<${t.replace(/^<|>$/g, '')}>`;
    };
    const inReplyTo = formatMid(rawReplyId) || undefined;
    const refsSet: string[] = [];
    for (const r of Array.isArray(quote.emailReferences) ? quote.emailReferences : []) {
      const f = formatMid(r);
      if (f && !refsSet.includes(f)) refsSet.push(f);
    }
    if (inReplyTo && !refsSet.includes(inReplyTo)) refsSet.push(inReplyTo);

    return {
      toAddress: toList.join(', ') || primary,
      ccList,
      ccHeader: ccList.join(', '),
      inReplyTo,
      references: refsSet.length > 0 ? refsSet.join(' ') : inReplyTo,
      hasThreadLink: Boolean(inReplyTo)
    };
  }

  public static renderEmail(
    quote: DingliQuotationRecord,
    opts?: {
      templateType?: DingliFollowupTemplateType;
      customSubject?: string;
      customNote?: string;
    }
  ): { subject: string; html: string; templateType: DingliFollowupTemplateType } {
    const templateType: DingliFollowupTemplateType = opts?.templateType || 'STATUS_CHECK';
    const customerName = quote.customerName?.trim() || 'Valued Partner';
    const contactPerson = quote.contactPerson && quote.contactPerson !== '-' && quote.contactPerson.toLowerCase() !== customerName.toLowerCase()
      ? quote.contactPerson.trim()
      : 'Sir / Madam';
    const modelSummary = (quote.lineItems && quote.lineItems.length > 0)
      ? quote.lineItems.map(it => `${it.product || quote.product}${it.modelNumber && it.modelNumber !== '-' ? ` (${it.modelNumber})` : ''}${it.platformHeight && it.platformHeight !== '-' ? ` — ${it.platformHeight}` : ''} × ${it.qty || 1}`).join(' | ')
      : `${quote.product || 'Dingli Aerial Work Platform'}${quote.modelNumber && quote.modelNumber !== '-' ? ` (${quote.modelNumber})` : ''}`;

    const baseSubjectByType: Record<DingliFollowupTemplateType, string> = {
      STATUS_CHECK: `Project Status & Timeline Check-In : Dingli ${quote.modelNumber && quote.modelNumber !== '-' ? quote.modelNumber : quote.product} (Ref: ${quote.quotNo}) — Aguatech Engineers`,
      TECH_SUPPORT: `Technical Support & Site Evaluation Offer : Dingli ${quote.modelNumber && quote.modelNumber !== '-' ? quote.modelNumber : quote.product} (Ref: ${quote.quotNo}) — Aguatech Engineers`,
      ADDITIONAL_SUPPORT: `Commercial / Additional Support Check-In : Dingli AWP Proposal (Ref: ${quote.quotNo}) — Aguatech Engineers`
    };

    const subject = (opts?.customSubject && opts.customSubject.trim())
      ? opts.customSubject.trim()
      : (quote.emailThreadSubject
        ? `Re: ${quote.emailThreadSubject.replace(/^(re|fwd):\s*/i, '')}`
        : baseSubjectByType[templateType]);

    const bodyFocusMap: Record<DingliFollowupTemplateType, { heading: string; paragraphs: string[]; bullets: string[] }> = {
      STATUS_CHECK: {
        heading: 'Polite Project Status & Schedule Check-In',
        paragraphs: [
          `We are writing to kindly check in on your ongoing requirement for <strong>${escapeHtml(modelSummary)}</strong> referenced under Quotation <strong>${escapeHtml(quote.quotNo)}</strong> (dated ${escapeHtml(quote.quotDate || '')}).`,
          'Could you please share a brief update on your project timeline or procurement status so we can plan stock allocation and delivery readiness accordingly?'
        ],
        bullets: [
          'Has your tentative installation / requirement timeline shifted or been finalized?',
          'Are there any updated height, outreach, battery/diesel, or quantity requirements for your site?',
          'Would you like us to reserve a priority stock unit or share an updated delivery schedule?'
        ]
      },
      TECH_SUPPORT: {
        heading: 'Technical Support, Site Evaluation & Application Review',
        paragraphs: [
          `As the Authorized Dealer for <strong>DINGLI Aerial Work Platforms</strong>, we wanted to check if your engineering or EHS team needs any technical assistance regarding <strong>${escapeHtml(modelSummary)}</strong> (Ref: <strong>${escapeHtml(quote.quotNo)}</strong>).`,
          'Selecting the right working height, horizontal outreach, and ground/slab load rating makes a big difference in site safety and productivity.'
        ],
        bullets: [
          'Free spec comparison, machine footprint / aisle-width check, or floor loading review',
          'Technical datasheets, GAD drawings, safety compliance & 125% proof load documentation',
          'On-site inspection / video walkthrough or live equipment demonstration with our Pune team'
        ]
      },
      ADDITIONAL_SUPPORT: {
        heading: 'Additional Support, Revised Terms & Readiness Check',
        paragraphs: [
          `We are following up politely regarding our Dingli AWP proposal <strong>${escapeHtml(quote.quotNo)}</strong> for <strong>${escapeHtml(modelSummary)}</strong> to see if any additional commercial or operational support is required from our side.`,
          'Whether your team needs revised commercial terms, alternative capacity options, or urgent dispatch support, we are ready to assist promptly.'
        ],
        bullets: [
          'Updated commercial offer, multi-unit pricing, or revised payment/delivery milestones',
          'Operator safety training, warranty credentials, and pan-India preventive AMC support',
          'Immediate readiness check for ready-stock electric scissor lifts & boom lifts'
        ]
      }
    };

    const focus = bodyFocusMap[templateType];
    const customNoteHtml = opts?.customNote?.trim()
      ? `<div style="background: #fefce8; border: 1px solid #fde047; border-left: 4px solid #eab308; border-radius: 8px; padding: 12px 14px; margin: 14px 0; font-size: 13px; color: #713f12;">
          <strong>Note from Our Engineering Desk:</strong><br/>
          ${escapeHtml(opts.customNote.trim()).replace(/\n/g, '<br/>')}
        </div>`
      : '';

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
    .email-container { max-width: 660px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.06); }
    .header { background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 22px 28px; border-bottom: 4px solid #ea580c; }
    .content { padding: 26px 28px; }
    .footer { background: #0f172a; color: #94a3b8; padding: 18px 28px; font-size: 12px; border-top: 1px solid #1e293b; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <div style="font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #fb923c; margin-bottom: 4px;">
        Authorized OEM &amp; Channel Partner Joint Follow-Up
      </div>
      <div style="font-size: 18px; font-weight: 800; letter-spacing: 0.4px;">AGUATECH ENGINEERS PVT. LTD. &times; DINGLI AWP INDIA</div>
      <div style="font-size: 12.5px; color: #cbd5e1; margin-top: 3px;">Authorized Channel Partner — DINGLI Aerial Work Platforms (Pune &bull; Pan-India Sales, Delivery &amp; Service)</div>
    </div>

    <div class="content">
      <p style="font-size: 14px; margin-top: 0;">Dear <strong>${escapeHtml(contactPerson)}</strong> (${escapeHtml(customerName)}),</p>
      <p style="font-size: 13.5px; color: #334155;">Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong> &amp; <strong>Dingli</strong>! Hope your team is doing well.</p>

      <div style="background: linear-gradient(135deg, #fff7ed 0%, #eff6ff 100%); border: 1px solid #fed7aa; border-left: 4px solid #ea580c; border-radius: 8px; padding: 12px 14px; margin: 14px 0; font-size: 13px; color: #1e293b;">
        <strong>🤝 Official Authorized Partners Together:</strong><br/>
        <strong>Aguatech Engineers Pvt. Ltd.</strong> and <strong>Dingli (SAARC)</strong> are Authorized Channel Partners working together to support your project requirement (<strong>${escapeHtml(quote.quotNo)}</strong>). Continuing directly on the same quotation email chain with both teams in loop, we wanted to connect with you for a quick follow-up and any technical or commercial support needed.
      </div>

      ${focus.paragraphs.map(p => `<p style="font-size: 13.5px; color: #334155;">${p}</p>`).join('\n      ')}

      ${customNoteHtml}

      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #0284c7; border-radius: 8px; padding: 14px 16px; margin: 16px 0;">
        <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">${escapeHtml(focus.heading)}:</div>
        <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #334155;">
          ${focus.bullets.map(b => `<li style="margin-bottom: 5px;">${escapeHtml(b)}</li>`).join('')}
        </ul>
      </div>

      <div style="background: #fff7ed; border: 1px solid #fdba74; border-radius: 8px; padding: 12px 16px; margin: 16px 0; font-size: 12.5px; color: #7c2d12;">
        <strong>Proposal Reference:</strong> ${escapeHtml(quote.quotNo)} &bull; <strong>Equipment:</strong> ${escapeHtml(modelSummary)}
      </div>

      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); border: 2px solid #f59e0b; border-radius: 10px; padding: 12px 16px; margin: 16px 0; text-align: center;">
        <a href="https://www.aguatechengg.com/" target="_blank" style="display: inline-block; padding: 9px 20px; background: #f59e0b; color: #0f172a !important; text-decoration: none; border-radius: 6px; font-size: 12.5px; font-weight: 800;">
          🌐 Visit Official Website — www.aguatechengg.com &rarr;
        </a>
      </div>

      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin: 16px 0;">
        <div style="font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase; margin-bottom: 8px;">Quick Access &amp; Direct Support:</div>
        <div>
          <a href="https://aguatech-flowerp.pages.dev/catalogs/dingli-awp-catalog-2026.pdf" target="_blank" style="display: inline-block; padding: 7px 12px; margin: 3px; background: #ea580c; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">📥 View Dingli AWP Catalog (PDF)</a>
          <a href="https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf" target="_blank" style="display: inline-block; padding: 7px 12px; margin: 3px; background: #0284c7; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">📄 Full 2026 MHE Catalog</a>
          <a href="https://wa.me/917030914656?text=${encodeURIComponent(`Hi Aguatech Team, updating status for Dingli Quote ${quote.quotNo} (${modelSummary})`)}" target="_blank" style="display: inline-block; padding: 7px 12px; margin: 3px; background: #16a34a; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">💬 WhatsApp Quick Reply</a>
          <a href="https://www.indiamart.com/aguatech-engineers-private-limited/" target="_blank" style="display: inline-block; padding: 7px 12px; margin: 3px; background: #eff6ff; color: #1d4ed8 !important; border: 1px solid #bfdbfe; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">🏬 IndiaMART Store</a>
          <a href="https://www.tradeindia.com/truststamp-member/AGUATECH-ENGINEERS-PRIVATE-LIMITED-37972693/" target="_blank" style="display: inline-block; padding: 7px 12px; margin: 3px; background: #fff7ed; color: #c2410c !important; border: 1px solid #fdba74; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">🏭 TradeIndia Portal</a>
        </div>
      </div>

      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin: 16px 0;">
        <div style="font-size: 11.5px; font-weight: 700; color: #1e293b; text-transform: uppercase; margin-bottom: 8px;">📲 Connect &amp; Follow Aguatech Engineers Online:</div>
        <div>
          <a href="https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/" target="_blank" style="display: inline-block; padding: 6px 12px; margin: 2px; background: #0a66c2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">LinkedIn Profile &rarr;</a>
          <a href="https://www.instagram.com/team_aepl/" target="_blank" style="display: inline-block; padding: 6px 12px; margin: 2px; background: #e1306c; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">Instagram @team_aepl &rarr;</a>
          <a href="https://www.facebook.com/aguatechengineers" target="_blank" style="display: inline-block; padding: 6px 12px; margin: 2px; background: #1877f2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 11.5px; font-weight: 700;">Facebook Page &rarr;</a>
        </div>
      </div>

      <p style="font-size: 13px; color: #334155;">Simply reply to this email anytime with your project update or let us know a convenient time for a brief call.</p>

      <div style="margin-top: 20px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b;">
        <p style="margin: 0 0 4px 0;">Warm Regards,</p>
        <p style="margin: 0 0 2px 0; font-weight: 700; font-size: 14.5px;">Marketing &amp; AWP Project Support Desk</p>
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #0284c7;">AGUATECH ENGINEERS PVT. LTD. (Pune)</p>
        <p style="margin: 0 0 2px 0; font-size: 12.5px;">Email: <a href="mailto:marketing@aguatech.in" style="color: #0284c7; font-weight: 600;">marketing@aguatech.in</a> | Mobile / WhatsApp: <strong>+91-7030914656 / 7030914657</strong></p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">Website: <a href="https://www.aguatechengg.com/" style="color: #0284c7;">www.aguatechengg.com</a></p>
      </div>
    </div>

    <div class="footer">
      Aguatech Engineers Pvt. Ltd. — M. No. 2/2109, Sarmane Wasti, Wagholi, Pune 412207 | Replies go directly to marketing@aguatech.in
    </div>
  </div>
</body>
</html>`;

    return { subject, html, templateType };
  }

  public static async getEligibleStats() {
    const config = await this.getConfig();
    const pipeline = await DingliSyncService.loadPipeline();
    const cutoffMs = Date.now() - config.intervalDays * 24 * 60 * 60 * 1000;

    const activeQuotes = pipeline.filter(q => q.statusCategory === 'ACTIVE');
    const withValidEmail = activeQuotes.filter(q => isEligibleExternalEmail(q.mailId));
    const eligibleDue = withValidEmail.filter(q => {
      if (!q.lastFollowupAt) return true;
      const t = new Date(q.lastFollowupAt).getTime();
      return isNaN(t) || t <= cutoffMs;
    });

    return {
      config,
      stats: {
        activeTotal: activeQuotes.length,
        withValidEmailCount: withValidEmail.length,
        eligibleDueCount: eligibleDue.length,
        followedUpCount: withValidEmail.length - eligibleDue.length
      },
      eligibleSample: eligibleDue.slice(0, 10).map(q => {
        const loopInfo = this.resolveThreadAndLoop(q, { configCc: config.ccAddress, includeOriginalLoop: config.includeOriginalLoop !== false });
        return {
          id: q.id,
          quotNo: q.quotNo,
          customerName: q.customerName,
          mailId: q.mailId,
          modelNumber: q.modelNumber || q.product,
          lastFollowupAt: q.lastFollowupAt || null,
          followupCount: q.followupCount || 0,
          loopCount: loopInfo.ccList.length,
          hasThreadLink: loopInfo.hasThreadLink
        };
      })
    };
  }

  public static async sendSingleFollowup(params: {
    id?: string;
    quotNo?: string;
    toEmail?: string;
    ccEmail?: string;
    templateType?: DingliFollowupTemplateType;
    customSubject?: string;
    customNote?: string;
  }) {
    const config = await this.getConfig();
    const pipeline = await DingliSyncService.loadPipeline();
    const idx = pipeline.findIndex(r =>
      (params.id && r.id === params.id) ||
      (params.quotNo && r.quotNo.trim().toUpperCase() === params.quotNo.trim().toUpperCase())
    );
    if (idx < 0) {
      throw new Error('Dingli quotation record not found.');
    }

    const quote = { ...pipeline[idx] };
    const recipient = (params.toEmail || quote.mailId || '').trim();
    if (!isEligibleExternalEmail(recipient)) {
      throw new Error('A valid external customer email address is required (cannot send to internal or @dinglisaarc.com addresses).');
    }

    // Persist customer email if entered or updated
    if (params.toEmail && params.toEmail.trim() !== (quote.mailId || '').trim()) {
      quote.mailId = params.toEmail.trim();
    }

    const templateType = params.templateType || config.defaultTemplate || 'STATUS_CHECK';
    const rendered = this.renderEmail(quote, {
      templateType,
      customSubject: params.customSubject,
      customNote: params.customNote
    });

    // Always send Dingli follow-ups exclusively via marketing@aguatech.in, keeping original chain & loop IDs
    const marketingSender = await UserMailboxService.resolveSenderByEmail('marketing@aguatech.in');
    const threadLoop = this.resolveThreadAndLoop(quote, {
      primaryTo: recipient,
      configCc: params.ccEmail !== undefined ? params.ccEmail : config.ccAddress,
      includeOriginalLoop: params.ccEmail !== undefined ? false : config.includeOriginalLoop !== false
    });
    const finalCcList = params.ccEmail !== undefined
      ? params.ccEmail
        .split(/[;,]+/)
        .map(s => s.trim())
        .filter(c => c && c.includes('@') && c.toLowerCase() !== 'marketing@aguatech.in' && c.toLowerCase() !== recipient.toLowerCase())
      : threadLoop.ccList;

    const queued = await DispatchQueueService.enqueue({
      type: 'GENERAL',
      refId: quote.id,
      referenceNumber: `DINGLI-FU-${quote.quotNo}`,
      to: threadLoop.toAddress || recipient,
      cc: finalCcList.length > 0 ? finalCcList.join(', ') : undefined,
      replyTo: 'marketing@aguatech.in',
      fromEmail: 'marketing@aguatech.in',
      smtpUser: marketingSender.usePersonal ? marketingSender.email : undefined,
      smtpPass: marketingSender.usePersonal ? marketingSender.appPassword : undefined,
      senderName: 'Aguatech Marketing & Dingli Partner Desk',
      subject: rendered.subject,
      html: rendered.html,
      attachments: [
        {
          filename: 'Dingli AWP Catalog 2026.pdf',
          path: 'catalogs/Dingli AWP Catalog 2026.pdf',
          contentType: 'application/pdf'
        }
      ],
      inReplyTo: threadLoop.inReplyTo,
      references: threadLoop.references
    });

    const nowIso = new Date().toISOString();
    const todayLabel = new Date().toLocaleDateString('en-GB');
    quote.lastFollowupAt = nowIso;
    quote.followupCount = Number(quote.followupCount || 0) + 1;
    quote.lastFollowupTemplate = templateType;
    quote.followupLogs = [
      {
        sentAt: nowIso,
        toEmail: recipient,
        templateType,
        subject: rendered.subject,
        senderEmail: 'marketing@aguatech.in'
      },
      ...(Array.isArray(quote.followupLogs) ? quote.followupLogs.slice(0, 14) : [])
    ];
    const tag = `[Follow-Up #${quote.followupCount} (${templateType}) queued from marketing@aguatech.in on ${todayLabel}]`;
    quote.remarks = quote.remarks && !quote.remarks.includes(tag)
      ? `${quote.remarks} | ${tag}`
      : (quote.remarks || tag);
    quote.updatedAt = nowIso;

    pipeline[idx] = quote;
    await DingliSyncService.savePipeline(pipeline);

    return {
      success: true,
      queueId: queued.id,
      to: recipient,
      fromEmail: 'marketing@aguatech.in',
      usingPersonalMarketingSmtp: Boolean(marketingSender.usePersonal),
      quote,
      message: `Polite ${templateType.replace(/_/g, ' ')} follow-up queued from marketing@aguatech.in to ${recipient}.`
    };
  }

  public static async runBatchFollowup(options?: {
    maxCount?: number;
    templateType?: DingliFollowupTemplateType;
    triggerSource?: 'MANUAL' | 'AUTO';
  }) {
    if (this.isRunningBatch) {
      return { success: false, queuedCount: 0, message: 'Dingli follow-up batch already running.' };
    }
    this.isRunningBatch = true;
    try {
      const config = await this.getConfig();
      const pipeline = await DingliSyncService.loadPipeline();
      const cutoffMs = Date.now() - config.intervalDays * 24 * 60 * 60 * 1000;
      const cap = Math.max(1, Math.min(100, Number(options?.maxCount || config.dailyCap || 25)));
      const templateType = options?.templateType || config.defaultTemplate || 'STATUS_CHECK';
      const marketingSender = await UserMailboxService.resolveSenderByEmail('marketing@aguatech.in');

      let queuedCount = 0;
      const nowIso = new Date().toISOString();
      const todayLabel = new Date().toLocaleDateString('en-GB');

      for (let i = 0; i < pipeline.length && queuedCount < cap; i++) {
        const q = pipeline[i];
        if (q.statusCategory !== 'ACTIVE') continue;
        if (!isEligibleExternalEmail(q.mailId)) continue;
        if (q.lastFollowupAt) {
          const t = new Date(q.lastFollowupAt).getTime();
          if (!isNaN(t) && t > cutoffMs) continue;
        }

        const recipient = q.mailId.trim();
        const rendered = this.renderEmail(q, { templateType });
        const threadLoop = this.resolveThreadAndLoop(q, {
          primaryTo: recipient,
          configCc: config.ccAddress,
          includeOriginalLoop: config.includeOriginalLoop !== false
        });
        await DispatchQueueService.enqueue({
          type: 'GENERAL',
          refId: q.id,
          referenceNumber: `DINGLI-FU-${q.quotNo}`,
          to: threadLoop.toAddress || recipient,
          cc: threadLoop.ccHeader || undefined,
          replyTo: 'marketing@aguatech.in',
          fromEmail: 'marketing@aguatech.in',
          smtpUser: marketingSender.usePersonal ? marketingSender.email : undefined,
          smtpPass: marketingSender.usePersonal ? marketingSender.appPassword : undefined,
          senderName: 'Aguatech Marketing & Dingli Partner Desk',
          subject: rendered.subject,
          html: rendered.html,
          attachments: [
            {
              filename: 'Dingli AWP Catalog 2026.pdf',
              path: 'catalogs/Dingli AWP Catalog 2026.pdf',
              contentType: 'application/pdf'
            }
          ],
          inReplyTo: threadLoop.inReplyTo,
          references: threadLoop.references
        });

        const updated: DingliQuotationRecord = {
          ...q,
          lastFollowupAt: nowIso,
          followupCount: Number(q.followupCount || 0) + 1,
          lastFollowupTemplate: templateType,
          followupLogs: [
            {
              sentAt: nowIso,
              toEmail: recipient,
              templateType,
              subject: rendered.subject,
              senderEmail: 'marketing@aguatech.in'
            },
            ...(Array.isArray(q.followupLogs) ? q.followupLogs.slice(0, 14) : [])
          ],
          remarks: q.remarks
            ? `${q.remarks} | [Follow-Up #${Number(q.followupCount || 0) + 1} from marketing@aguatech.in on ${todayLabel}]`
            : `[Follow-Up #${Number(q.followupCount || 0) + 1} from marketing@aguatech.in on ${todayLabel}]`,
          updatedAt: nowIso
        };
        pipeline[i] = updated;
        queuedCount++;
      }

      if (queuedCount > 0) {
        await DingliSyncService.savePipeline(pipeline);
      }
      if (options?.triggerSource === 'AUTO') {
        await this.saveConfig({ lastAutoRunAt: nowIso });
      }

      return {
        success: true,
        queuedCount,
        fromEmail: 'marketing@aguatech.in',
        message: queuedCount > 0
          ? `Queued ${queuedCount} personalized Dingli project follow-up email(s) exclusively from marketing@aguatech.in.`
          : 'No eligible Active Dingli quotations due for follow-up right now.'
      };
    } finally {
      this.isRunningBatch = false;
    }
  }

  public static startAutoScheduler(): void {
    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    // Check every 6 hours if auto-follow-up is explicitly enabled and hasn't run today
    this.schedulerTimer = setInterval(async () => {
      try {
        const cfg = await this.getConfig();
        if (!cfg.enabled) return;
        const todayYmd = new Date().toISOString().slice(0, 10);
        if (cfg.lastAutoRunAt && cfg.lastAutoRunAt.slice(0, 10) === todayYmd) return;
        await this.runBatchFollowup({ triggerSource: 'AUTO' });
      } catch { }
    }, 6 * 60 * 60 * 1000);
  }
}

