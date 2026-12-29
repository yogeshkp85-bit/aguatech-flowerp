import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { prisma } from '../db';
import { UserMailboxService } from './userMailboxService';
import { DispatchQueueService } from './dispatchQueueService';
import { EmailService } from './emailService';

const CONFIG_KEY = 'MONTHLY_INTRO_CAMPAIGN_CONFIG';
const STATE_KEY = 'MONTHLY_INTRO_CAMPAIGN_STATE';

export type AttachmentMode = 'NONE' | 'INTRO_LETTER' | 'INTRO_AND_BROCHURE' | 'ALL_4_DOCS';

export interface MonthlyIntroTemplate {
  subject: string;
  greeting: string;
  openingParagraph1: string;
  openingParagraph2: string;
  highlightsHeading: string;
  bullet1Title: string;
  bullet1Body: string;
  bullet2Title: string;
  bullet2Body: string;
  bullet3Title: string;
  bullet3Body: string;
  bullet4Title: string;
  bullet4Body: string;
  closingParagraph1: string;
  closingParagraph2: string;
  closingParagraph3: string;
}

export interface MonthlyIntroConfig {
  enabled: boolean;
  autoRunDayOfMonth: number;
  batchSize: number;
  dailyLimitPerConnectedRep: number;
  dailyLimitInfoFallback: number;
  attachmentMode: AttachmentMode;
  ccAddress: string;
  template: MonthlyIntroTemplate;
}

export interface MonthlyBatchRecord {
  id: string;
  queueId: string;
  senderEmail: string;
  senderName: string;
  isPersonalMailbox: boolean;
  recipientCount: number;
  sampleRecipients: string[];
  recipients?: string[];
  status: 'PENDING' | 'SENT' | 'FAILED';
  createdAt: string;
  dispatchedAt?: string;
  messageId?: string;
  error?: string;
}

export interface MonthlyIntroState {
  currentMonthKey: string;
  status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
  startedAt?: string | null;
  completedAt?: string | null;
  lastRunAt?: string | null;
  sentEmailsThisCycle: string[];
  dailyUsageByMailbox: Record<string, Record<string, number>>;
  batches: MonthlyBatchRecord[];
}

export interface RepCampaignPlan {
  mailboxEmail: string;
  repName: string;
  repDesignation: string;
  repPhone: string;
  repEmail: string;
  isPersonalConnected: boolean;
  dailyLimit: number;
  sentToday: number;
  remainingToday: number;
  eligibleRemainingCount: number;
  totalLeadsCount: number;
  skippedBouncedOrInvalid: number;
  alreadySentThisMonth: number;
  batchCount: number;
  estimatedDays: number;
  pendingEmails: string[];
}

export const DEFAULT_MONTHLY_INTRO_TEMPLATE: MonthlyIntroTemplate = {
  subject: 'Company Profile & 2026 Equipment Portfolio : Aguatech Engineers Pvt. Ltd. (Boom Lift, Scissor Lift, Stackers & Pallet Trucks)',
  greeting: 'Dear Valued Partner / Sir & Madam,',
  openingParagraph1: 'Greetings from Aguatech Engineers Pvt. Ltd., Pune! We are pleased to formally share our latest 2026 Company Profile & Complete Material Handling Equipment (MHE) Portfolio manufactured and supplied from our Wagholi engineering facility in Pune (Maharashtra).',
  openingParagraph2: 'We partner with manufacturing plants, warehouses, pharma facilities, logistics hubs, and OEMs across India for safe, heavy-duty lifting, vertical material movement, and elevated access solutions.',
  highlightsHeading: 'OUR MANUFACTURING SCOPE & AUTHORIZED DEALERSHIPS:',
  bullet1Title: 'In-House AEPL Precision Manufacturing:',
  bullet1Body: 'Heavy-Duty Electro-Hydraulic Goods Lifts (up to 12m travel, 250 kg to 5,000 kg), Hydraulic Scissor Lift Tables (Mobile & Pit-Mounted 150 kg to 2,000 kg), Electro-Hydraulic Dock Levellers & Yard Ramps (2T–10T), Hand Pallet Trucks (1.0T–5.0T, SS-304 Pharma Grade, Reel Carriers), Drum Stacker-Cum-Tilters (300–600 kg), and Floor / Jib / EOT Cranes (500 kg to 5 Ton).',
  bullet2Title: 'Authorized Dealer for DINGLI (Brand New 2026 Inventory):',
  bullet2Body: 'World-class Aerial Work Platforms, Electric Scissor Lifts, and Articulated / Telescopic Boom Lifts (6m to 24m+ working height) with pan-India delivery, warranty, and technical service support.',
  bullet3Title: 'Authorized Distribution of STAKON (by JREW Engineering Ltd):',
  bullet3Body: '100% indigenous Full Electric Stackers (Walkie & Stand-on, 1,000 kg to 2,000 kg / max 2.5T), Electric Reach Stackers, and Heavy-Duty Battery-Operated Pallet Trucks (BOPT).',
  bullet4Title: 'Quality & Safety Compliance:',
  bullet4Body: 'Precision-engineered fabrication with mandatory 125% Safe Working Load (SWL) proof testing and test certification supplied with every machine.',
  closingParagraph1: 'Whether you are planning warehouse expansion, upgrading manual handling to electric equipment, or empanelling reliable OEM manufacturers in your approved vendor list — we kindly request you to share this profile with your Procurement, Stores, Projects, and Maintenance teams.',
  closingParagraph2: 'Should you have any ongoing or upcoming requirements for Material Handling or Access Equipment, please reply to this email or contact us directly for technical consultation and prompt commercial proposals.',
  closingParagraph3: 'We look forward to partnering with your esteemed organization.'
};

export const DEFAULT_MONTHLY_INTRO_CONFIG: MonthlyIntroConfig = {
  enabled: false,
  autoRunDayOfMonth: 1,
  batchSize: 40,
  dailyLimitPerConnectedRep: 200,
  dailyLimitInfoFallback: 300,
  attachmentMode: 'INTRO_LETTER',
  ccAddress: '',
  template: { ...DEFAULT_MONTHLY_INTRO_TEMPLATE }
};

function getIstParts(date = new Date()): { monthKey: string; dateYmd: string; dayOfMonth: number } {
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return {
    monthKey: `${y}-${m}`,
    dateYmd: `${y}-${m}-${d}`,
    dayOfMonth: ist.getUTCDate()
  };
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

const INTERNAL_OR_BLOCKED_DOMAINS = [
  '@aguatech.in',
  'aguatechengg@gmail.com',
  'aguatechengineers@gmail.com'
];

function isEmailSyntacticallyEligible(emailRaw?: string | null): boolean {
  const em = (emailRaw || '').trim().toLowerCase();
  if (!em) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return false;
  if (
    em.startsWith('noreply@') ||
    em.startsWith('no-reply@') ||
    em.includes('mailer-daemon') ||
    em.includes('postmaster@') ||
    em.includes('noreply.tradeindia.com')
  ) {
    return false;
  }
  if (INTERNAL_OR_BLOCKED_DOMAINS.some((dom) => em.endsWith(dom) || em === dom)) {
    return false;
  }
  return true;
}

export class MonthlyIntroCampaignService {
  private static isRunningBatchCycle = false;

  public static async getConfig(): Promise<MonthlyIntroConfig> {
    const row = await prisma.systemConfig.findUnique({ where: { key: CONFIG_KEY } });
    if (!row?.value) {
      return {
        ...DEFAULT_MONTHLY_INTRO_CONFIG,
        template: { ...DEFAULT_MONTHLY_INTRO_TEMPLATE }
      };
    }
    try {
      const parsed = JSON.parse(row.value);
      return {
        enabled: Boolean(parsed.enabled ?? DEFAULT_MONTHLY_INTRO_CONFIG.enabled),
        autoRunDayOfMonth: Math.max(1, Math.min(28, Number(parsed.autoRunDayOfMonth) || 1)),
        batchSize: Math.max(10, Math.min(80, Number(parsed.batchSize) || 40)),
        dailyLimitPerConnectedRep: Math.max(40, Math.min(1800, Number(parsed.dailyLimitPerConnectedRep) || 200)),
        dailyLimitInfoFallback: Math.max(40, Math.min(1800, Number(parsed.dailyLimitInfoFallback) || 300)),
        attachmentMode: (['NONE', 'INTRO_LETTER', 'INTRO_AND_BROCHURE', 'ALL_4_DOCS'].includes(parsed.attachmentMode)
          ? parsed.attachmentMode
          : 'INTRO_LETTER') as AttachmentMode,
        ccAddress: typeof parsed.ccAddress === 'string' ? parsed.ccAddress.trim() : '',
        template: {
          ...DEFAULT_MONTHLY_INTRO_TEMPLATE,
          ...(parsed.template || {})
        }
      };
    } catch {
      return {
        ...DEFAULT_MONTHLY_INTRO_CONFIG,
        template: { ...DEFAULT_MONTHLY_INTRO_TEMPLATE }
      };
    }
  }

  public static async saveConfig(partial: Partial<MonthlyIntroConfig>): Promise<MonthlyIntroConfig> {
    const current = await this.getConfig();
    const next: MonthlyIntroConfig = {
      enabled: partial.enabled !== undefined ? Boolean(partial.enabled) : current.enabled,
      autoRunDayOfMonth: partial.autoRunDayOfMonth !== undefined
        ? Math.max(1, Math.min(28, Number(partial.autoRunDayOfMonth) || 1))
        : current.autoRunDayOfMonth,
      batchSize: partial.batchSize !== undefined
        ? Math.max(10, Math.min(80, Number(partial.batchSize) || 40))
        : current.batchSize,
      dailyLimitPerConnectedRep: partial.dailyLimitPerConnectedRep !== undefined
        ? Math.max(40, Math.min(1800, Number(partial.dailyLimitPerConnectedRep) || 200))
        : current.dailyLimitPerConnectedRep,
      dailyLimitInfoFallback: partial.dailyLimitInfoFallback !== undefined
        ? Math.max(40, Math.min(1800, Number(partial.dailyLimitInfoFallback) || 300))
        : current.dailyLimitInfoFallback,
      attachmentMode: (partial.attachmentMode && ['NONE', 'INTRO_LETTER', 'INTRO_AND_BROCHURE', 'ALL_4_DOCS'].includes(partial.attachmentMode))
        ? partial.attachmentMode
        : current.attachmentMode,
      ccAddress: partial.ccAddress !== undefined ? String(partial.ccAddress || '').trim() : current.ccAddress,
      template: {
        ...current.template,
        ...(partial.template || {})
      }
    };

    await prisma.systemConfig.upsert({
      where: { key: CONFIG_KEY },
      update: { value: JSON.stringify(next) },
      create: {
        key: CONFIG_KEY,
        value: JSON.stringify(next),
        description: 'Monthly Per-Salesperson 40-Bcc Introduction Campaign configuration & editable email template'
      }
    });

    return next;
  }

  public static async getState(): Promise<MonthlyIntroState> {
    const { monthKey } = getIstParts();
    const row = await prisma.systemConfig.findUnique({ where: { key: STATE_KEY } });
    if (!row?.value) {
      return {
        currentMonthKey: monthKey,
        status: 'IDLE',
        sentEmailsThisCycle: [],
        dailyUsageByMailbox: {},
        batches: []
      };
    }

    try {
      const parsed = JSON.parse(row.value) as MonthlyIntroState;
      if (parsed.currentMonthKey !== monthKey) {
        // Auto roll over cleanly into the new month
        const rolled: MonthlyIntroState = {
          currentMonthKey: monthKey,
          status: 'IDLE',
          startedAt: null,
          completedAt: null,
          lastRunAt: parsed.lastRunAt || null,
          sentEmailsThisCycle: [],
          dailyUsageByMailbox: parsed.dailyUsageByMailbox || {},
          batches: Array.isArray(parsed.batches) ? parsed.batches.slice(0, 20) : []
        };
        await this.saveState(rolled);
        return rolled;
      }
      return {
        currentMonthKey: parsed.currentMonthKey || monthKey,
        status: parsed.status || 'IDLE',
        startedAt: parsed.startedAt || null,
        completedAt: parsed.completedAt || null,
        lastRunAt: parsed.lastRunAt || null,
        sentEmailsThisCycle: Array.isArray(parsed.sentEmailsThisCycle) ? parsed.sentEmailsThisCycle : [],
        dailyUsageByMailbox: parsed.dailyUsageByMailbox || {},
        batches: Array.isArray(parsed.batches) ? parsed.batches : []
      };
    } catch {
      return {
        currentMonthKey: monthKey,
        status: 'IDLE',
        sentEmailsThisCycle: [],
        dailyUsageByMailbox: {},
        batches: []
      };
    }
  }

  private static async saveState(state: MonthlyIntroState): Promise<void> {
    // Prune dailyUsageByMailbox to last 7 days so SystemConfig stays lightweight
    const dateKeys = Object.keys(state.dailyUsageByMailbox || {}).sort().slice(-7);
    const prunedDaily: Record<string, Record<string, number>> = {};
    for (const dk of dateKeys) {
      prunedDaily[dk] = state.dailyUsageByMailbox[dk];
    }

    const compact: MonthlyIntroState = {
      ...state,
      sentEmailsThisCycle: Array.from(new Set(state.sentEmailsThisCycle || [])),
      dailyUsageByMailbox: prunedDaily,
      batches: (state.batches || []).slice(0, 40)
    };

    await prisma.systemConfig.upsert({
      where: { key: STATE_KEY },
      update: { value: JSON.stringify(compact) },
      create: {
        key: STATE_KEY,
        value: JSON.stringify(compact),
        description: 'Monthly Intro 40-Bcc Campaign execution state & per-mailbox daily counters'
      }
    });
  }

  public static resolveAttachmentsForMode(mode: AttachmentMode): Array<{ filename: string; path?: string; content?: string; contentType?: string }> {
    if (mode === 'NONE') return [];
    const allDocs = EmailService.getCompanyProfileAttachments();
    const byName = (name: string) => allDocs.find((a) => a.filename.toLowerCase() === name.toLowerCase());
    const withBase64IfSmall = (att?: { filename: string; path: string; contentType?: string }) => {
      if (!att) return null;
      try {
        const stat = fs.statSync(att.path);
        if (stat.size <= 3_500_000) {
          return {
            filename: att.filename,
            path: att.path,
            content: fs.readFileSync(att.path).toString('base64'),
            contentType: att.contentType || 'application/pdf'
          };
        }
      } catch { }
      return att;
    };

    if (mode === 'INTRO_LETTER') {
      const intro = withBase64IfSmall(byName('Introduction Letter.pdf'));
      return intro ? [intro] : [];
    }
    if (mode === 'INTRO_AND_BROCHURE') {
      return [withBase64IfSmall(byName('Introduction Letter.pdf')), byName('AEPL BROCHURE.pdf')].filter(Boolean) as any;
    }
    return allDocs.map((d) => withBase64IfSmall(d) || d);
  }

  public static renderEmailHtml(params: {
    template: MonthlyIntroTemplate;
    attachmentMode: AttachmentMode;
    repName: string;
    repDesignation: string;
    repPhone: string;
    repEmail: string;
    isFallbackDesk?: boolean;
  }): { subject: string; html: string; attachmentFilenames: string[] } {
    const t = params.template;
    const repName = params.repName || 'Aguatech Sales Team';
    const repDesignation = params.repDesignation || 'Material Handling & Industrial Lifting Solutions';
    const repPhoneClean = (params.repPhone || '7030914657').replace(/[^0-9]/g, '').slice(-10) || '7030914657';
    const repEmail = params.repEmail || 'info@aguatech.in';

    const attachmentMetaMap: Record<AttachmentMode, Array<{ name: string; label: string }>> = {
      NONE: [],
      INTRO_LETTER: [
        { name: 'Introduction Letter.pdf', label: 'Executive Introduction & Corporate Credentials (297 KB)' }
      ],
      INTRO_AND_BROCHURE: [
        { name: 'Introduction Letter.pdf', label: 'Executive Introduction & Corporate Credentials' },
        { name: 'AEPL BROCHURE.pdf', label: 'Full 2026 Material Handling Equipment Master Catalog' }
      ],
      ALL_4_DOCS: [
        { name: 'Introduction Letter.pdf', label: 'Executive Introduction & Corporate Credentials' },
        { name: 'AEPL BROCHURE.pdf', label: 'Full 2026 Material Handling Equipment Master Catalog' },
        { name: 'Dingli Post.png', label: 'Dingli Aerial Work Platforms Official Dealership Authorization' },
        { name: 'STAKON Full Equipment Catalog.pdf', label: 'Stakon Electric Stackers, Reach Stackers & BOPT Catalog' }
      ]
    };

    const docItems = attachmentMetaMap[params.attachmentMode] || [];
    const websiteUrl = 'https://www.aguatechengg.com/';
    const verifiedPortals = {
      website: websiteUrl,
      indiamart: 'https://www.indiamart.com/aguatech-engineers-private-limited/',
      tradeindia: 'https://www.tradeindia.com/truststamp-member/AGUATECH-ENGINEERS-PRIVATE-LIMITED-37972693/',
      catalog: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf'
    };
    const socialMediaChannels = {
      linkedin: 'https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/',
      instagram: 'https://www.instagram.com/team_aepl/',
      facebook: 'https://www.facebook.com/aguatechengineers'
    };

    const socialMediaBoxHtml = `
      <!-- Official Social Media Channels -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 18px; margin: 18px 0;">
        <div style="font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
          📲 Connect &amp; Follow Aguatech Engineers Online:
        </div>
        <div>
          <a href="${socialMediaChannels.linkedin}" target="_blank" style="display: inline-block; padding: 7px 14px; margin: 3px; background: #0a66c2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #0a66c2;">
            <img src="https://aguatech-flowerp.pages.dev/icons/linkedin.png" width="16" height="16" alt="LinkedIn" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span style="vertical-align: middle;">LinkedIn Profile &rarr;</span>
          </a>
          <a href="${socialMediaChannels.instagram}" target="_blank" style="display: inline-block; padding: 7px 14px; margin: 3px; background: #e1306c; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #c13584;">
            <img src="https://aguatech-flowerp.pages.dev/icons/instagram.png" width="16" height="16" alt="Instagram" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span style="vertical-align: middle;">Instagram @team_aepl &rarr;</span>
          </a>
          <a href="${socialMediaChannels.facebook}" target="_blank" style="display: inline-block; padding: 7px 14px; margin: 3px; background: #1877f2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #1877f2;">
            <img src="https://aguatech-flowerp.pages.dev/icons/facebook.png" width="16" height="16" alt="Facebook" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span style="vertical-align: middle;">Facebook Page &rarr;</span>
          </a>
        </div>
      </div>`;

    const dealershipFlyersBoxHtml = `
      <!-- Visual Dealership Flyers -->
      <div style="margin: 18px 0; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; text-align: center;">
        <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
          2026 Authorized Dealership Product Flyers (Enclosed):
        </p>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
          <tr>
            <td width="50%" style="padding: 4px; vertical-align: top;">
              <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; text-align: center;">
                <div style="font-weight: 700; color: #0284c7; font-size: 12.5px; margin-bottom: 3px;">STAKON Complete MHE Catalog (PDF)</div>
                <p style="font-size: 11px; color: #64748b; margin: 0 0 6px 0;">Reach, Electric &amp; Walkie Stackers &bull; Counterbalance &amp; Tow Trucks</p>
                <a href="https://aguatech-flowerp.pages.dev/catalogs/stakon-full-catalog-2026.pdf" target="_blank" style="display: inline-block; padding: 5px 10px; background: #0284c7; color: #ffffff !important; text-decoration: none; border-radius: 4px; font-size: 11px; font-weight: 600;">
                  📥 View STAKON Catalog (PDF)
                </a>
              </div>
            </td>
            <td width="50%" style="padding: 4px; vertical-align: top;">
              <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; text-align: center;">
                <div style="font-weight: 700; color: #ea580c; font-size: 12.5px; margin-bottom: 3px;">DINGLI Aerial Work Platforms</div>
                <p style="font-size: 11px; color: #64748b; margin: 0 0 6px 0;">Scissor Lifts &bull; Boom Lifts &bull; Vertical Masts</p>
                <a href="https://aguatech-flowerp.pages.dev/catalogs/dingli-awp-access-platforms-2026.jpg" target="_blank" style="display: inline-block; padding: 5px 10px; background: #ea580c; color: #ffffff !important; text-decoration: none; border-radius: 4px; font-size: 11px; font-weight: 600;">
                  📥 View DINGLI Flyer
                </a>
              </div>
            </td>
          </tr>
        </table>
      </div>`;

    const attachedDocsSection = docItems.length > 0
      ? `
      <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin: 18px 0; font-size: 12.5px; color: #334155;">
        <strong style="color: #0f172a; font-size: 13px;">📎 Attached Official Corporate Documents (${docItems.length} file${docItems.length > 1 ? 's' : ''}):</strong>
        <ul style="margin: 6px 0 0 0; padding-left: 20px; line-height: 1.6;">
          ${docItems.map((d) => `<li><strong>${escapeHtml(d.name)}</strong> (${escapeHtml(d.label)})</li>`).join('')}
        </ul>
      </div>`
      : '';

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
    .email-container { max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 26px 30px; border-bottom: 4px solid #0284c7; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
    .header p { margin: 5px 0 0 0; font-size: 13px; color: #94a3b8; }
    .badge-bar { margin-top: 12px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-right: 6px; margin-bottom: 4px; }
    .badge-green { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-orange { background: rgba(249, 115, 22, 0.2); color: #fb923c; border: 1px solid rgba(249, 115, 22, 0.4); }
    .content { padding: 28px 30px; }
    .dealership-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 8px; padding: 16px 18px; margin: 20px 0; font-size: 13px; color: #166534; line-height: 1.65; }
    .portal-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; margin: 20px 0; }
    .footer { background: #0f172a; color: #94a3b8; padding: 20px 30px; font-size: 12px; border-top: 1px solid #1e293b; }
    .footer a { color: #60a5fa; text-decoration: none; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1>AGUATECH ENGINEERS PVT. LTD.</h1>
      <p>Precision Industrial Engineering &amp; Material Handling Solutions (Wagholi, Pune)</p>
      <div class="badge-bar">
        <span class="badge badge-green">125% LOAD TEST CERTIFIED</span>
        <span class="badge badge-orange">AUTHORIZED DEALER: DINGLI &amp; STAKON</span>
      </div>
    </div>

    <div class="content">
      <p style="font-size: 14px; margin-top: 0; font-weight: 600;">${escapeHtml(t.greeting)}</p>
      <p style="font-size: 14px; color: #334155; line-height: 1.65;">${escapeHtml(t.openingParagraph1)}</p>
      <p style="font-size: 14px; color: #334155; line-height: 1.65;">${escapeHtml(t.openingParagraph2)}</p>

      <div class="dealership-box">
        <strong style="color: #15803d; font-size: 14px; display: block; margin-bottom: 8px;">${escapeHtml(t.highlightsHeading)}</strong>
        <ul style="margin: 0; padding-left: 18px;">
          <li style="margin-bottom: 7px;"><strong>${escapeHtml(t.bullet1Title)}</strong> ${escapeHtml(t.bullet1Body)}</li>
          <li style="margin-bottom: 7px;"><strong>${escapeHtml(t.bullet2Title)}</strong> ${escapeHtml(t.bullet2Body)}</li>
          <li style="margin-bottom: 7px;"><strong>${escapeHtml(t.bullet3Title)}</strong> ${escapeHtml(t.bullet3Body)}</li>
          <li><strong>${escapeHtml(t.bullet4Title)}</strong> ${escapeHtml(t.bullet4Body)}</li>
        </ul>
      </div>

      <!-- Highlighted Official Website CTA Banner -->
      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); border: 2px solid #f59e0b; border-radius: 10px; padding: 14px 18px; margin: 18px 0; text-align: center;">
        <div style="font-size: 11px; font-weight: 700; color: #fcd34d; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
          ⭐ Explore Our Complete Equipment Range, Technical Specs &amp; Factory Showcase
        </div>
        <a href="${verifiedPortals.website}" target="_blank" style="display: inline-block; padding: 10px 22px; background: #f59e0b; color: #0f172a !important; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 800;">
          🌐 Visit Official Website — www.aguatechengg.com &rarr;
        </a>
      </div>

      <div class="portal-box">
        <div style="font-size: 13px; font-weight: 700; color: #1e293b; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px;">🌐 View Verified Product Images, Video, Catalogs &amp; Portals:</div>
        <div>
          <a href="${verifiedPortals.tradeindia}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #fff7ed; color: #c2410c !important; border: 1px solid #fdba74;">🏭 TradeIndia Portal Listing &rarr;</a>
          <a href="${verifiedPortals.indiamart}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #eff6ff; color: #1d4ed8 !important; border: 1px solid #bfdbfe;">🏬 IndiaMART Verified Listing &rarr;</a>
          <a href="${verifiedPortals.catalog}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #2563eb; color: #ffffff !important; border: 1px solid #1d4ed8;">📄 Download Technical Catalog (PDF)</a>
          <a href="https://wa.me/91${repPhoneClean}?text=${encodeURIComponent(`Hi ${repName}, please share your 2026 MHE Company Profile`)}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #16a34a; color: #ffffff !important; border: 1px solid #15803d;">💬 WhatsApp Chat (${escapeHtml(repName)})</a>
        </div>
      </div>

      ${socialMediaBoxHtml}

      ${dealershipFlyersBoxHtml}

      ${attachedDocsSection}

      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">${escapeHtml(t.closingParagraph1)}</p>
      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">${escapeHtml(t.closingParagraph2)}</p>
      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">${escapeHtml(t.closingParagraph3)}</p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; line-height: 1.6;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">Thanks &amp; Best Regards,</p>
        <p style="margin: 0 0 2px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${escapeHtml(repName)}</p>
        <p style="margin: 0 0 4px 0; font-size: 13px; color: #0369a1; font-weight: 600;">${escapeHtml(repDesignation)}</p>
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #0284c7; font-size: 14px;">AGUATECH ENGINEERS PVT. LTD.</p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">Direct Mobile / WhatsApp: <strong>+91-${escapeHtml(repPhoneClean)}</strong></p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">Direct Email: <a href="mailto:${escapeHtml(repEmail)}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${escapeHtml(repEmail)}</a></p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">General Inquiries: <a href="mailto:info@aguatech.in" style="color: #0284c7; text-decoration: none; font-weight: 600;">info@aguatech.in</a> | <a href="mailto:marketing@aguatech.in" style="color: #0284c7; text-decoration: none; font-weight: 600;">marketing@aguatech.in</a></p>
        <p style="margin: 0 0 3px 0; font-size: 12px; color: #64748b;">Works &amp; Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.</p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">Official Website: <a href="${websiteUrl}" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 600;">www.aguatechengg.com</a></p>
      </div>
    </div>

    <div class="footer">
      <div>AGUATECH ENGINEERS PVT. LTD. — Tier-1 MHE Manufacturer &amp; Dealership Hub</div>
      <div style="margin-top: 4px; color: #64748b;">CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2 | 125% Proof Load Tested | <a href="${websiteUrl}" target="_blank" style="color: #60a5fa; text-decoration: none;">www.aguatechengg.com</a></div>
      <div style="margin: 8px 0 0 0; padding-top: 8px; border-top: 1px solid #334155; font-size: 11px;">
        <span style="color: #94a3b8; font-weight: 600; margin-right: 8px;">Follow Us:</span>
        <a href="${socialMediaChannels.linkedin}" target="_blank" style="color: #60a5fa; text-decoration: none; margin-right: 12px;">LinkedIn</a> &bull;
        <a href="${socialMediaChannels.instagram}" target="_blank" style="color: #f472b6; text-decoration: none; margin: 0 12px;">Instagram</a> &bull;
        <a href="${socialMediaChannels.facebook}" target="_blank" style="color: #60a5fa; text-decoration: none; margin-left: 12px;">Facebook</a>
      </div>
    </div>
  </div>
</body>
</html>`;

    return {
      subject: t.subject,
      html,
      attachmentFilenames: docItems.map((d) => d.name)
    };
  }

  /**
   * Build the exact per-salesperson deduplicated, bounce-filtered batch plan for the current month.
   */
  public static async computeCampaignPlan(configArg?: MonthlyIntroConfig, stateArg?: MonthlyIntroState): Promise<{
    config: MonthlyIntroConfig;
    state: MonthlyIntroState;
    todayYmd: string;
    dayOfMonth: number;
    stats: {
      totalLeadsWithEmail: number;
      uniqueValidEmails: number;
      skippedBouncedOrInvalid: number;
      alreadySentThisMonth: number;
      eligibleRemainingThisMonth: number;
      totalBatchesRemaining: number;
    };
    repBreakdown: RepCampaignPlan[];
  }> {
    const config = configArg || (await this.getConfig());
    const state = stateArg || (await this.getState());
    const { dateYmd, dayOfMonth } = getIstParts();
    const sentSet = new Set((state.sentEmailsThisCycle || []).map((e) => e.toLowerCase()));
    const todayUsage = state.dailyUsageByMailbox[dateYmd] || {};
    const defaultFallbackEmail = (process.env.SMTP_FROM_EMAIL || 'info@aguatech.in').toLowerCase().trim();

    const [users, mailboxStatuses, allLeads] = await Promise.all([
      prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, name: true, email: true, designation: true, phone: true, whatsappPhone: true, role: true }
      }),
      UserMailboxService.getAllSafeStatuses(),
      prisma.lead.findMany({
        where: { email: { not: null }, isMaskedEmail: false },
        select: {
          id: true,
          email: true,
          assignedUserId: true,
          assignedTo: true,
          autoReplyEmailStatus: true,
          followupStatus: true,
          updatedAt: true
        },
        orderBy: { updatedAt: 'desc' }
      })
    ]);

    const userById = new Map(users.map((u) => [u.id, u]));
    const userByEmail = new Map(users.filter((u) => u.email).map((u) => [u.email.toLowerCase().trim(), u]));
    const userByName = new Map(users.filter((u) => u.name).map((u) => [u.name.toLowerCase().trim(), u]));

    // 1. Collect every email address ever flagged as BOUNCED / INVALID / FAILED anywhere in CRM
    const blockedEmails = new Set<string>();
    for (const l of allLeads) {
      const em = (l.email || '').trim().toLowerCase();
      if (!em) continue;
      if (
        !isEmailSyntacticallyEligible(em) ||
        ['BOUNCED', 'INVALID', 'FAILED'].includes((l.autoReplyEmailStatus || '').toUpperCase()) ||
        (l.followupStatus || '').toUpperCase() === 'BOUNCED'
      ) {
        blockedEmails.add(em);
      }
    }

    // 2. Deduplicate valid emails across leads (newest updated lead determines salesperson assignment)
    const seenValidEmails = new Set<string>();
    let skippedBouncedOrInvalid = 0;
    let alreadySentThisMonth = 0;

    const bucketMap = new Map<string, RepCampaignPlan>();

    const ensureBucket = (params: {
      mailboxEmail: string;
      repName: string;
      repDesignation: string;
      repPhone: string;
      repEmail: string;
      isPersonalConnected: boolean;
    }): RepCampaignPlan => {
      const key = params.mailboxEmail.toLowerCase().trim();
      let existing = bucketMap.get(key);
      if (!existing) {
        const dailyLimit = params.isPersonalConnected
          ? config.dailyLimitPerConnectedRep
          : config.dailyLimitInfoFallback;
        const sentToday = Number(todayUsage[key] || 0);
        existing = {
          mailboxEmail: key,
          repName: params.repName,
          repDesignation: params.repDesignation,
          repPhone: params.repPhone,
          repEmail: params.repEmail,
          isPersonalConnected: params.isPersonalConnected,
          dailyLimit,
          sentToday,
          remainingToday: Math.max(0, dailyLimit - sentToday),
          eligibleRemainingCount: 0,
          totalLeadsCount: 0,
          skippedBouncedOrInvalid: 0,
          alreadySentThisMonth: 0,
          batchCount: 0,
          estimatedDays: 0,
          pendingEmails: []
        };
        bucketMap.set(key, existing);
      }
      return existing;
    };

    // Seed all connected personal sales mailboxes + central fallback bucket so UI always shows them clearly
    for (const u of users) {
      const st = mailboxStatuses[u.id];
      if (st?.hasGmailAppPassword && st?.sendEmailsFromPersonal && u.email) {
        ensureBucket({
          mailboxEmail: u.email.toLowerCase().trim(),
          repName: u.name.trim(),
          repDesignation: u.designation || 'Sales Engineer',
          repPhone: u.whatsappPhone || u.phone || '7030914657',
          repEmail: u.email.toLowerCase().trim(),
          isPersonalConnected: true
        });
      }
    }
    ensureBucket({
      mailboxEmail: defaultFallbackEmail,
      repName: 'Aguatech Engineers Sales Team',
      repDesignation: 'Material Handling & Hydraulic Lifting Solutions',
      repPhone: '7030914657',
      repEmail: 'marketing@aguatech.in',
      isPersonalConnected: false
    });

    const resolveLeadMailbox = (lead: typeof allLeads[number]) => {
      const matchedUser =
        (lead.assignedUserId ? userById.get(lead.assignedUserId) : undefined) ||
        (lead.assignedTo ? userByName.get(lead.assignedTo.toLowerCase().trim()) : undefined) ||
        (lead.assignedTo && lead.assignedTo.includes('@') ? userByEmail.get(lead.assignedTo.toLowerCase().trim()) : undefined);

      if (matchedUser && matchedUser.email) {
        const st = mailboxStatuses[matchedUser.id];
        if (st?.hasGmailAppPassword && st?.sendEmailsFromPersonal) {
          return ensureBucket({
            mailboxEmail: matchedUser.email.toLowerCase().trim(),
            repName: matchedUser.name.trim(),
            repDesignation: matchedUser.designation || 'Sales Engineer',
            repPhone: matchedUser.whatsappPhone || matchedUser.phone || '7030914657',
            repEmail: matchedUser.email.toLowerCase().trim(),
            isPersonalConnected: true
          });
        }
      }

      return ensureBucket({
        mailboxEmail: defaultFallbackEmail,
        repName: 'Aguatech Engineers Sales Team',
        repDesignation: 'Material Handling & Hydraulic Lifting Solutions',
        repPhone: '7030914657',
        repEmail: 'marketing@aguatech.in',
        isPersonalConnected: false
      });
    };

    const skippedBucketEmails = new Set<string>();
    for (const lead of allLeads) {
      const em = (lead.email || '').trim().toLowerCase();
      if (!em) continue;

      if (blockedEmails.has(em)) {
        if (!skippedBucketEmails.has(em)) {
          skippedBucketEmails.add(em);
          skippedBouncedOrInvalid++;
          const b = resolveLeadMailbox(lead);
          b.skippedBouncedOrInvalid++;
        }
        continue;
      }

      if (seenValidEmails.has(em)) continue;
      seenValidEmails.add(em);

      const bucket = resolveLeadMailbox(lead);
      bucket.totalLeadsCount++;

      if (sentSet.has(em)) {
        alreadySentThisMonth++;
        bucket.alreadySentThisMonth++;
        continue;
      }

      bucket.eligibleRemainingCount++;
      bucket.pendingEmails.push(em);
    }

    const repBreakdown = Array.from(bucketMap.values())
      .map((b) => {
        const batchCount = b.eligibleRemainingCount > 0 ? Math.ceil(b.eligibleRemainingCount / config.batchSize) : 0;
        const estimatedDays = b.eligibleRemainingCount > 0 ? Math.ceil(b.eligibleRemainingCount / Math.max(1, b.dailyLimit)) : 0;
        return { ...b, batchCount, estimatedDays };
      })
      .sort((a, b) => Number(b.isPersonalConnected) - Number(a.isPersonalConnected) || b.eligibleRemainingCount - a.eligibleRemainingCount);

    const eligibleRemainingThisMonth = repBreakdown.reduce((sum, r) => sum + r.eligibleRemainingCount, 0);
    const totalBatchesRemaining = repBreakdown.reduce((sum, r) => sum + r.batchCount, 0);

    return {
      config,
      state,
      todayYmd: dateYmd,
      dayOfMonth,
      stats: {
        totalLeadsWithEmail: allLeads.length,
        uniqueValidEmails: seenValidEmails.size,
        skippedBouncedOrInvalid,
        alreadySentThisMonth,
        eligibleRemainingThisMonth,
        totalBatchesRemaining
      },
      repBreakdown
    };
  }

  /**
   * Queue today's permitted 40-Bcc batches per salesperson mailbox (respecting dailyLimitPerConnectedRep & dailyLimitInfoFallback).
   * Supports optional targetMailboxEmail & maxBatchesPerRep for single-salesperson or single-batch testing.
   */
  public static async runDailyBatchAllocation(options?: {
    triggerSource?: 'MANUAL' | 'AUTO';
    targetMailboxEmail?: string;
    maxBatchesPerRep?: number;
  }): Promise<{
    ok: boolean;
    message: string;
    batchesQueued: number;
    recipientsQueued: number;
    status: MonthlyIntroState['status'];
  }> {
    if (process.env.ALLOW_MONTHLY_BULK_CAMPAIGN !== 'true') {
      return {
        ok: false,
        message: 'Monthly 40-Bcc bulk email campaign is stopped (Parallel local CRM active). Only Quotations & manual 1-to-1 communication emails remain enabled.',
        batchesQueued: 0,
        recipientsQueued: 0,
        status: 'PAUSED'
      };
    }
    if (this.isRunningBatchCycle) {
      return { ok: false, message: 'Batch allocation already in progress.', batchesQueued: 0, recipientsQueued: 0, status: 'RUNNING' };
    }
    this.isRunningBatchCycle = true;

    try {
      const plan = await this.computeCampaignPlan();
      const { config, state, todayYmd, repBreakdown } = plan;

      if (options?.triggerSource === 'AUTO' && state.status === 'PAUSED') {
        return { ok: true, message: 'Campaign is paused by user.', batchesQueued: 0, recipientsQueued: 0, status: state.status };
      }

      if (plan.stats.eligibleRemainingThisMonth === 0) {
        if (state.status !== 'COMPLETED' && state.sentEmailsThisCycle.length > 0) {
          state.status = 'COMPLETED';
          state.completedAt = new Date().toISOString();
          await this.saveState(state);
        }
        return {
          ok: true,
          message: 'All eligible valid leads for this month have already been dispatched.',
          batchesQueued: 0,
          recipientsQueued: 0,
          status: state.status
        };
      }

      const targetMailbox = options?.targetMailboxEmail ? options.targetMailboxEmail.trim().toLowerCase() : '';
      const maxBatchesCap = options?.maxBatchesPerRep && Number(options.maxBatchesPerRep) > 0
        ? Math.floor(Number(options.maxBatchesPerRep))
        : undefined;

      const selectedReps = targetMailbox
        ? repBreakdown.filter((r) => r.mailboxEmail.toLowerCase() === targetMailbox)
        : repBreakdown;

      if (targetMailbox && selectedReps.length === 0) {
        return {
          ok: false,
          message: `No active campaign mailbox matched "${targetMailbox}".`,
          batchesQueued: 0,
          recipientsQueued: 0,
          status: state.status
        };
      }

      const attachments = this.resolveAttachmentsForMode(config.attachmentMode);
      const todayUsage = { ...(state.dailyUsageByMailbox[todayYmd] || {}) };
      const sentSet = new Set(state.sentEmailsThisCycle || []);
      let batchesQueued = 0;
      let recipientsQueued = 0;
      const existingBatchCount = Array.isArray(state.batches) ? state.batches.length : 0;

      for (const repPlan of selectedReps) {
        if (repPlan.pendingEmails.length === 0 || repPlan.remainingToday <= 0) continue;

        let allowedToday = repPlan.remainingToday;
        let offset = 0;
        let repBatchesCreated = 0;

        // Resolve SMTP credentials for personal mailbox if applicable
        const resolvedSender = repPlan.isPersonalConnected
          ? await UserMailboxService.resolveSenderByEmail(repPlan.mailboxEmail)
          : { usePersonal: false, email: repPlan.mailboxEmail, senderName: repPlan.repName, appPassword: undefined };

        const rendered = this.renderEmailHtml({
          template: config.template,
          attachmentMode: config.attachmentMode,
          repName: repPlan.repName,
          repDesignation: repPlan.repDesignation,
          repPhone: repPlan.repPhone,
          repEmail: repPlan.repEmail,
          isFallbackDesk: !repPlan.isPersonalConnected
        });

        while (
          offset < repPlan.pendingEmails.length &&
          allowedToday > 0 &&
          (!maxBatchesCap || repBatchesCreated < maxBatchesCap)
        ) {
          const takeCount = Math.min(config.batchSize, allowedToday, repPlan.pendingEmails.length - offset);
          if (takeCount <= 0) break;

          const chunkEmails = repPlan.pendingEmails.slice(offset, offset + takeCount);
          offset += chunkEmails.length;
          allowedToday -= chunkEmails.length;
          repBatchesCreated++;

          const seqNo = existingBatchCount + batchesQueued + 1;
          const batchRef = `MINTRO-${plan.state.currentMonthKey.replace('-', '')}-${String(seqNo).padStart(3, '0')}`;
          // Keep envelope To distinct from From so Gmail preserves the Bcc header list inside Sent folder
          const envelopeTo = repPlan.mailboxEmail.toLowerCase() === 'info@aguatech.in'
            ? 'marketing@aguatech.in'
            : 'info@aguatech.in';
          const queuedItem = await DispatchQueueService.enqueue({
            type: 'MONTHLY_INTRO_BCC',
            refId: batchRef,
            referenceNumber: batchRef,
            to: envelopeTo,
            cc: config.ccAddress || undefined,
            bcc: chunkEmails.join(', '),
            replyTo: repPlan.repEmail || repPlan.mailboxEmail,
            fromEmail: repPlan.mailboxEmail,
            smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
            smtpPass: resolvedSender.usePersonal ? resolvedSender.appPassword : undefined,
            senderName: repPlan.isPersonalConnected ? `${repPlan.repName} | Aguatech Engineers` : 'Aguatech Engineers Pvt. Ltd.',
            subject: rendered.subject,
            html: rendered.html,
            attachments
          });

          for (const em of chunkEmails) sentSet.add(em);
          todayUsage[repPlan.mailboxEmail] = Number(todayUsage[repPlan.mailboxEmail] || 0) + chunkEmails.length;

          state.batches.unshift({
            id: batchRef,
            queueId: queuedItem.id,
            senderEmail: repPlan.mailboxEmail,
            senderName: repPlan.repName,
            isPersonalMailbox: repPlan.isPersonalConnected,
            recipientCount: chunkEmails.length,
            sampleRecipients: chunkEmails.slice(0, 5),
            recipients: chunkEmails,
            status: 'PENDING',
            createdAt: new Date().toISOString()
          });

          batchesQueued++;
          recipientsQueued += chunkEmails.length;
        }
      }

      state.sentEmailsThisCycle = Array.from(sentSet);
      state.dailyUsageByMailbox[todayYmd] = todayUsage;
      state.lastRunAt = new Date().toISOString();
      if (!state.startedAt) state.startedAt = new Date().toISOString();

      const remainingAfter = plan.stats.eligibleRemainingThisMonth - recipientsQueued;
      if (remainingAfter <= 0) {
        state.status = 'COMPLETED';
        state.completedAt = new Date().toISOString();
      } else {
        state.status = 'RUNNING';
      }

      await this.saveState(state);

      return {
        ok: true,
        message: batchesQueued > 0
          ? `Queued ${batchesQueued} batch(es) covering ${recipientsQueued} customers across active mailboxes for delivery via Office Dispatcher.`
          : 'Daily per-mailbox cap reached for today. Remaining leads will auto-continue tomorrow.',
        batchesQueued,
        recipientsQueued,
        status: state.status
      };
    } finally {
      this.isRunningBatchCycle = false;
    }
  }

  public static async resendBatch(params: {
    batchId: string;
    recipientsOverride?: string[];
  }): Promise<{
    ok: boolean;
    message: string;
    batch?: MonthlyBatchRecord;
    recipientsCount: number;
  }> {
    const config = await this.getConfig();
    const state = await this.getState();
    const { dateYmd } = getIstParts();

    const origBatch = (state.batches || []).find((b) => b.id === params.batchId);
    if (!origBatch) {
      throw new Error(`Batch "${params.batchId}" not found in current cycle log.`);
    }

    let recipientEmails: string[] = [];
    if (Array.isArray(params.recipientsOverride) && params.recipientsOverride.length > 0) {
      recipientEmails = params.recipientsOverride.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
    } else if (Array.isArray(origBatch.recipients) && origBatch.recipients.length > 0) {
      recipientEmails = origBatch.recipients.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
    } else if ((state.batches || []).length === 1 && state.sentEmailsThisCycle.length === origBatch.recipientCount) {
      recipientEmails = [...state.sentEmailsThisCycle];
    }

    if (recipientEmails.length === 0) {
      throw new Error(`Full recipient list not stored on legacy batch "${params.batchId}".`);
    }

    // Also update original batch record so UI displays full recipients too
    if (!origBatch.recipients || origBatch.recipients.length === 0) {
      origBatch.recipients = [...recipientEmails];
    }

    const plan = await this.computeCampaignPlan(config, state);
    const repPlan = plan.repBreakdown.find((r) => r.mailboxEmail.toLowerCase() === origBatch.senderEmail.toLowerCase());
    const resolvedSender = origBatch.isPersonalMailbox
      ? await UserMailboxService.resolveSenderByEmail(origBatch.senderEmail)
      : { usePersonal: false, email: origBatch.senderEmail, senderName: origBatch.senderName, appPassword: undefined };

    const rendered = this.renderEmailHtml({
      template: config.template,
      attachmentMode: config.attachmentMode,
      repName: repPlan?.repName || origBatch.senderName || 'Yogesh Patil',
      repDesignation: repPlan?.repDesignation || 'Manager Sales & Marketing',
      repPhone: repPlan?.repPhone || '7030914656',
      repEmail: repPlan?.repEmail || origBatch.senderEmail,
      isFallbackDesk: !origBatch.isPersonalMailbox
    });
    const attachments = this.resolveAttachmentsForMode(config.attachmentMode);

    const seqNo = (state.batches || []).length + 1;
    const batchRef = `MINTRO-${state.currentMonthKey.replace('-', '')}-${String(seqNo).padStart(3, '0')}`;
    const envelopeTo = origBatch.senderEmail.toLowerCase() === 'info@aguatech.in'
      ? 'marketing@aguatech.in'
      : 'info@aguatech.in';

    const queuedItem = await DispatchQueueService.enqueue({
      type: 'MONTHLY_INTRO_BCC',
      refId: batchRef,
      referenceNumber: batchRef,
      to: envelopeTo,
      cc: config.ccAddress || undefined,
      bcc: recipientEmails.join(', '),
      replyTo: repPlan?.repEmail || origBatch.senderEmail,
      fromEmail: origBatch.senderEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      smtpPass: resolvedSender.usePersonal ? resolvedSender.appPassword : undefined,
      senderName: origBatch.isPersonalMailbox ? `${repPlan?.repName || origBatch.senderName} | Aguatech Engineers` : 'Aguatech Engineers Pvt. Ltd.',
      subject: rendered.subject,
      html: rendered.html,
      attachments
    });

    const newBatch: MonthlyBatchRecord = {
      id: batchRef,
      queueId: queuedItem.id,
      senderEmail: origBatch.senderEmail,
      senderName: repPlan?.repName || origBatch.senderName,
      isPersonalMailbox: origBatch.isPersonalMailbox,
      recipientCount: recipientEmails.length,
      sampleRecipients: recipientEmails.slice(0, 5),
      recipients: recipientEmails,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    state.batches.unshift(newBatch);
    const todayUsage = { ...(state.dailyUsageByMailbox[dateYmd] || {}) };
    todayUsage[origBatch.senderEmail] = Number(todayUsage[origBatch.senderEmail] || 0) + recipientEmails.length;
    state.dailyUsageByMailbox[dateYmd] = todayUsage;
    state.lastRunAt = new Date().toISOString();
    await this.saveState(state);

    return {
      ok: true,
      message: `Re-queued corrected batch ${batchRef} for all ${recipientEmails.length} recipients of ${params.batchId} via ${origBatch.senderEmail}.`,
      batch: newBatch,
      recipientsCount: recipientEmails.length
    };
  }

  public static async markBatchResult(queueId: string, success: boolean, messageId?: string, error?: string): Promise<void> {
    try {
      const state = await this.getState();
      const target = state.batches.find((b) => b.queueId === queueId);
      if (!target) return;
      target.status = success ? 'SENT' : 'FAILED';
      target.dispatchedAt = new Date().toISOString();
      target.messageId = messageId;
      target.error = error;
      await this.saveState(state);
    } catch { }
  }

  public static async pauseOrResume(action: 'PAUSE' | 'RESUME' | 'RESET_CYCLE'): Promise<MonthlyIntroState> {
    const state = await this.getState();
    if (action === 'PAUSE') {
      state.status = 'PAUSED';
    } else if (action === 'RESUME') {
      state.status = 'RUNNING';
    } else if (action === 'RESET_CYCLE') {
      state.status = 'IDLE';
      state.startedAt = null;
      state.completedAt = null;
      state.sentEmailsThisCycle = [];
      state.batches = [];
    }
    await this.saveState(state);
    return state;
  }

  /**
   * Called periodically by FollowupEngineService watcher to handle automatic monthly trigger & daily rollovers.
   */
  public static async tickMonthlySchedule(): Promise<void> {
    if (process.env.ALLOW_MONTHLY_BULK_CAMPAIGN !== 'true') return;
    try {
      const config = await this.getConfig();
      if (!config.enabled) return;

      const state = await this.getState();
      if (state.status === 'PAUSED' || state.status === 'COMPLETED') return;

      const { dayOfMonth } = getIstParts();
      if (dayOfMonth < config.autoRunDayOfMonth) return;

      await this.runDailyBatchAllocation({ triggerSource: 'AUTO' });
    } catch (err: any) {
      console.warn('[MonthlyIntro] Auto-schedule tick notice:', err?.message);
    }
  }

  /**
   * Send a 1-to-1 sample email to a test recipient using the current/draft template & chosen salesperson mailbox.
   */
  public static async sendTestSample(params: {
    testEmail: string;
    senderEmail?: string;
    templateOverride?: Partial<MonthlyIntroTemplate>;
    attachmentModeOverride?: AttachmentMode;
  }): Promise<{ ok: boolean; status: 'SENT' | 'QUEUED_FOR_DISPATCH'; message: string; subject: string }> {
    const targetEmail = (params.testEmail || '').trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      throw new Error('Please enter a valid test recipient email address.');
    }

    const config = await this.getConfig();
    const template: MonthlyIntroTemplate = {
      ...config.template,
      ...(params.templateOverride || {})
    };
    const attachmentMode = params.attachmentModeOverride || config.attachmentMode;
    const requestedSender = (params.senderEmail || process.env.SMTP_FROM_EMAIL || 'info@aguatech.in').trim().toLowerCase();

    const user = requestedSender !== 'info@aguatech.in'
      ? await prisma.user.findFirst({ where: { email: requestedSender, isActive: true } })
      : null;

    const resolvedSender = user
      ? await UserMailboxService.resolveSenderForUser({ userId: user.id, email: user.email })
      : { usePersonal: false, email: 'info@aguatech.in', senderName: 'Aguatech Engineers Sales Team', appPassword: undefined };

    const repName = user?.name?.trim() || 'Aguatech Engineers Sales Team';
    const repDesignation = user?.designation || 'Material Handling & Hydraulic Lifting Solutions';
    const repPhone = user?.whatsappPhone || user?.phone || '7030914657';
    const repEmail = user?.email || 'marketing@aguatech.in';

    const rendered = this.renderEmailHtml({
      template,
      attachmentMode,
      repName,
      repDesignation,
      repPhone,
      repEmail,
      isFallbackDesk: !user
    });

    const attachments = this.resolveAttachmentsForMode(attachmentMode);
    const fromEmail = resolvedSender.usePersonal ? resolvedSender.email : (process.env.SMTP_FROM_EMAIL || 'info@aguatech.in');
    const senderLabel = user ? `${repName} | Aguatech Engineers` : 'Aguatech Engineers Pvt. Ltd.';

    const queued = await DispatchQueueService.enqueue({
      type: 'GENERAL',
      referenceNumber: `SAMPLE-${Date.now().toString().slice(-5)}`,
      to: targetEmail,
      replyTo: repEmail,
      fromEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      smtpPass: resolvedSender.usePersonal ? resolvedSender.appPassword : undefined,
      senderName: senderLabel,
      subject: `[SAMPLE PREVIEW] ${rendered.subject}`,
      html: rendered.html,
      attachments
    });

    // Try fast direct SMTP delivery first (with short timeout); if cloud blocks port 465, Office Dispatcher delivers it automatically
    const smtpUser = resolvedSender.usePersonal ? resolvedSender.email : (process.env.SMTP_USER || process.env.SMTP_FROM_EMAIL || 'info@aguatech.in');
    const smtpPass = resolvedSender.usePersonal ? resolvedSender.appPassword : (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD);
    if (smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          family: 4,
          auth: { user: smtpUser, pass: smtpPass.replace(/\s+/g, '') },
          tls: { rejectUnauthorized: false },
          connectionTimeout: 4500,
          greetingTimeout: 4500,
          socketTimeout: 8000
        } as any);
        const info = await transporter.sendMail({
          from: `"${senderLabel}" <${fromEmail}>`,
          to: targetEmail,
          replyTo: repEmail,
          subject: `[SAMPLE PREVIEW] ${rendered.subject}`,
          html: rendered.html,
          attachments: attachments.filter((a) => fs.existsSync(a.path))
        });
        await DispatchQueueService.markDirectSent(queued.id, info.messageId);
        return {
          ok: true,
          status: 'SENT',
          subject: rendered.subject,
          message: `Sample email sent directly to ${targetEmail} from ${fromEmail}!`
        };
      } catch {
        // Fall through to queued delivery via Office Dispatcher
      }
    }

    return {
      ok: true,
      status: 'QUEUED_FOR_DISPATCH',
      subject: rendered.subject,
      message: `Sample email queued for immediate delivery to ${targetEmail} from ${fromEmail} via Office Dispatcher.`
    };
  }
}

