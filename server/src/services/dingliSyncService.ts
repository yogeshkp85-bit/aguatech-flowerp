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

// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFParser = require('pdf2json') as any;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse') as (buffer: Buffer) => Promise<{ text?: string; numpages?: number }>;

const DINGLI_MAILBOX_CONFIG_KEY = 'DINGLI_MAILBOX_CONFIG';
const DINGLI_PIPELINE_STATE_KEY = 'DINGLI_PIPELINE_STATE';

const INTERNAL_IGNORED_DOMAINS = ['dinglisaarc.com', 'cndingli.com', 'aguatech.in', 'dingliit.onmicrosoft.com'];
const INTERNAL_IGNORED_EMAILS = new Set([
  'aguatechengg@gmail.com',
  'mk.aguatech@gmail.com',
  'mk1.aguatech@gmail.com',
  'aguatechengineers@gmail.com',
  'purchaseaepl2@gmail.com',
  'info@aguatech.in',
  'marketing@aguatech.in'
]);

const DINGLI_MODEL_REGEX = /\b((?:JCPT|GTJZ|GTZZ|AMWP|GTWY|AWP)[-\s]?[0-9]{1,4}(?:\.[0-9]+)?(?:-[0-9A-Z]+)?[A-Z]*|(?:BA|BT|AB|TB|ET|EA)[-\s]?[0-9]{2}[A-Z]{0,5}[0-9A-Z]*|(?:S|ES|M)[-\s]?[0-3][0-9]{3}[A-Z0-9]*|T[0-9]{2}[A-Z]{1,4})\b(\+?)/gi;
const NON_QUOTE_SUBJECT_REGEX = /\b(?:recall\s*:|outstanding\s+payment|payment\s+regd|payment\s+advice|ledger\s+balance|statement\s+of\s+account)\b/i;

const KNOWN_INDIAN_PLACES = [
  'Pithampur', 'Chakan', 'Bhosari', 'Ranjangaon', 'Talegaon', 'Sambhaji Nagar', 'Aurangabad',
  'Navi Mumbai', 'Mumbai', 'Thane', 'Pune', 'Nashik', 'Nagpur', 'Kolhapur', 'Satara', 'Solapur', 'Ahmednagar', 'Sangli',
  'Ahmedabad', 'Sanand', 'Vadodara', 'Baroda', 'Surat', 'Rajkot', 'Ankleshwar', 'Bharuch', 'Vapi', 'Jamnagar',
  'Indore', 'Bhopal', 'Jabalpur', 'Gwalior',
  'Bengaluru', 'Bangalore', 'Peenya', 'Hosur', 'Mysuru', 'Mysore', 'Hubli', 'Mangalore',
  'Chennai', 'Sriperumbudur', 'Coimbatore', 'Trichy', 'Madurai', 'Salem',
  'Hyderabad', 'Secunderabad', 'Visakhapatnam', 'Vijayawada',
  'New Delhi', 'Delhi', 'Noida', 'Greater Noida', 'Gurgaon', 'Gurugram', 'Faridabad', 'Manesar', 'Bhiwadi', 'Ghaziabad',
  'Jaipur', 'Udaipur', 'Jodhpur', 'Neemrana', 'Haridwar', 'Rudrapur', 'Pantnagar', 'Ludhiana', 'Chandigarh', 'Baddi',
  'Jamshedpur', 'Ranchi', 'Raipur', 'Bhubaneswar', 'Kolkata', 'Howrah', 'Durgapur', 'Haldia', 'Guwahati',
  'Maharashtra', 'Gujarat', 'Madhya Pradesh', 'Karnataka', 'Tamil Nadu', 'Telangana', 'Rajasthan', 'Haryana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Odisha'
];

export interface DingliMailboxConfig {
  email: string;
  appPasswordEnc?: string;
  enabled: boolean;
  sinceDate: string; // YYYY-MM-DD
  lastSyncAt?: string;
  lastError?: string | null;
  lastSyncTrace?: string | null;
  syncedEmailsCount: number;
  syncedQuotesCount: number;
  ignoredMessageIds?: string[];
}

export interface DingliMailboxPublicStatus {
  email: string;
  hasAppPassword: boolean;
  enabled: boolean;
  sinceDate: string;
  lastSyncAt: string | null;
  lastError: string | null;
  lastSyncTrace: string | null;
  isSyncing: boolean;
  syncedEmailsCount: number;
  syncedQuotesCount: number;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      val => {
        clearTimeout(timer);
        resolve(val);
      },
      err => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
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

export function isInternalOrPartnerAddress(email: string): boolean {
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

function parseCurrencyCandidate(raw?: string | null): number {
  if (!raw) return 0;
  const trimmed = String(raw).trim();
  const digitsOnly = trimmed.replace(/[^0-9.]/g, '');
  if (!digitsOnly) return 0;
  // Reject bare 6-digit PIN codes, 8-digit HSN codes (84xxxxxx), or 10-digit Indian phone numbers if unformatted
  const noCommaOrDot = !/[,.]/.test(trimmed);
  if (noCommaOrDot) {
    if (/^[1-8]\d{5}$/.test(digitsOnly)) return 0;
    if (/^84\d{6}$/.test(digitsOnly)) return 0;
    if (/^[6-9]\d{9}$/.test(digitsOnly)) return 0;
  }
  const n = Number(digitsOnly);
  return Number.isFinite(n) && n >= 10000 && n <= 500000000 ? Math.round(n * 100) / 100 : 0;
}

function isBrochurePdfName(filename?: string): boolean {
  const f = (filename || '').toLowerCase();
  return /\b(?:about\s*dingli|brochure|catalog(?:ue)?|company\s*profile|flyer)\b/i.test(f);
}

function isQuotePdfName(filename?: string): boolean {
  const f = (filename || '').toLowerCase();
  if (!f.endsWith('.pdf') || isBrochurePdfName(f)) return false;
  return /^qt[-_\s/]*\d+/i.test(f) || /quotation|quote|offer|proposal|pi[-_\s]/i.test(f) || true;
}

function safeDecodePdfToken(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return '';
  if (buffer.length > 3.5 * 1024 * 1024) {
    console.warn(`[DingliSync] Skipping oversized PDF buffer (${Math.round(buffer.length / 1024)} KB) to protect container memory`);
    return '';
  }

  // Primary: pdf2json handles modern compressed XRef PDFs & reconstructs table rows in top-to-bottom order
  try {
    const text2j = await new Promise<string>((resolve, reject) => {
      const parser = new PDFParser(null, 1);
      const cleanupParser = () => {
        try { parser.removeAllListeners(); } catch { }
        try { (parser as any).destroy?.(); } catch { }
      };
      const timer = setTimeout(() => {
        cleanupParser();
        reject(new Error('PDFParser timeout'));
      }, 12000);
      parser.on('pdfParser_dataError', (err: any) => {
        clearTimeout(timer);
        cleanupParser();
        reject(err?.parserError || err || new Error('PDF parse error'));
      });
      parser.on('pdfParser_dataReady', (pdfData: any) => {
        clearTimeout(timer);
        try {
          const lines: string[] = [];
          for (const page of pdfData?.Pages || []) {
            const rows = new Map<number, Array<{ x: number; txt: string }>>();
            for (const t of page?.Texts || []) {
              const yKey = Math.round((Number(t.y) || 0) * 3) / 3;
              const txt = (t.R || []).map((r: any) => safeDecodePdfToken(String(r?.T || ''))).join('');
              if (!txt.trim()) continue;
              if (!rows.has(yKey)) rows.set(yKey, []);
              rows.get(yKey)!.push({ x: Number(t.x) || 0, txt });
            }
            const sortedY = Array.from(rows.keys()).sort((a, b) => a - b);
            for (const y of sortedY) {
              const rowText = rows.get(y)!.sort((a, b) => a.x - b.x).map(c => c.txt).join(' ').replace(/\s+/g, ' ').trim();
              if (rowText) lines.push(rowText);
            }
          }
          const ordered = lines.join('\n').trim();
          const raw = !ordered && typeof parser.getRawTextContent === 'function' ? String(parser.getRawTextContent() || '') : '';
          cleanupParser();
          resolve(ordered || raw.trim());
        } catch (e) {
          cleanupParser();
          reject(e);
        }
      });
      parser.parseBuffer(buffer);
    });
    if (text2j && text2j.length > 0) return text2j;
  } catch {
    // Fall through to pdf-parse fallback
  }

  // Fallback: legacy pdf-parse with hard 8s timeout
  try {
    const res = await withTimeout(pdfParse(buffer), 8000, 'pdf-parse fallback');
    if (res?.text) return res.text.trim();
  } catch {
    // ignore
  }
  return '';
}

async function extractQuotePdfText(
  attachments: Array<{ filename?: string; contentType?: string; content?: Buffer; size?: number }>
): Promise<{ quotePdfName?: string; quotePdfText: string; brochurePdfName?: string }> {
  const pdfAtts = (attachments || []).filter(a => {
    const f = (a.filename || '').toLowerCase();
    const ct = (a.contentType || '').toLowerCase();
    return f.endsWith('.pdf') || ct.includes('pdf');
  });

  if (pdfAtts.length === 0) {
    return { quotePdfText: '' };
  }

  // Sort real quotation PDFs first, brochures last
  const sorted = [...pdfAtts].sort((a, b) => {
    const aQ = /^qt[-_\s/]*\d+/i.test(a.filename || '') ? 0 : isBrochurePdfName(a.filename) ? 2 : 1;
    const bQ = /^qt[-_\s/]*\d+/i.test(b.filename || '') ? 0 : isBrochurePdfName(b.filename) ? 2 : 1;
    return aQ - bQ;
  });

  const nonBrochures = sorted.filter(a => !isBrochurePdfName(a.filename) && isQuotePdfName(a.filename));
  const texts: string[] = [];
  let primaryQuotePdfName: string | undefined;

  for (const att of nonBrochures.slice(0, 2)) {
    if (!primaryQuotePdfName && att.filename) primaryQuotePdfName = att.filename;
    if (att.content && Buffer.isBuffer(att.content) && att.content.length > 0 && att.content.length <= 3.5 * 1024 * 1024) {
      try {
        const extracted = await extractTextFromPdfBuffer(att.content);
        if (extracted) texts.push(extracted);
      } catch (err: any) {
        console.warn(`[DingliSync] PDF parse warning (${att.filename || 'unknown'}):`, err?.message);
      }
    }
  }

  const brochurePdfName = sorted.find(a => isBrochurePdfName(a.filename))?.filename;
  return {
    quotePdfName: primaryQuotePdfName || brochurePdfName,
    quotePdfText: texts.join('\n\n'),
    brochurePdfName
  };
}

function inferProductFromModelAndText(model: string, localText: string): string {
  const m = model.toUpperCase();
  const t = localText.toLowerCase();
  if (/articulated\s*boom/i.test(t) || m.startsWith('BA')) return 'Articulated Boom Lift';
  if (/telescopic\s*boom/i.test(t) || m.startsWith('BT')) return 'Telescopic Boom Lift';
  if (/\bboom\s*lift\b/i.test(t)) return 'Boom Lift';
  if (/vertical\s*mast|stock\s*picker|order\s*picker/i.test(t) || m.startsWith('AMWP') || m.startsWith('GTWY')) {
    return 'Vertical Mast Lift';
  }
  if (/spider\s*lift/i.test(t)) return 'Spider Lift';
  if (/scissor\s*lift/i.test(t) || m.startsWith('S') || m.startsWith('JCPT') || m.startsWith('ES')) {
    return 'Scissor Lift';
  }
  return 'Aerial Work Platform (Dingli)';
}

function inferHeightFromModelCode(model: string): string {
  const m = model.toUpperCase();
  // e.g. S1412AC+ -> 14 Mtr, JCPT1823DCL -> 18 Mtr, BA16NE -> 16 Mtr, BT22ERT -> 22 Mtr
  const mS = m.match(/^(?:S|ES|JCPT)(\d{2})\d{2}/);
  if (mS) {
    const h = Number(mS[1]);
    if (h >= 4 && h <= 45) return `${h} Mtr`;
  }
  const mBoom = m.match(/^(?:BA|BT)(\d{2})/);
  if (mBoom) {
    const h = Number(mBoom[1]);
    if (h >= 10 && h <= 50) return `${h} Mtr`;
  }
  const mMast = m.match(/^(?:AMWP|GTWY)(\d{1,2}(?:\.\d+)?)/);
  if (mMast) {
    return `${mMast[1]} Mtr`;
  }
  return '-';
}

function extractTechnicalSpecs(text: string): string {
  const parts: string[] = [];
  const workHt = text.match(/working\s*(?:height|ht\.?)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:mtrs?|meters?|m|ft))/i);
  const platHt = text.match(/platform\s*(?:height|ht\.?)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?\s*(?:mtrs?|meters?|m|ft))/i);
  const cap = text.match(/(?:safe\s*working\s*load|swl|rated\s*capacity|max\.?\s*platform\s*capacity|platform\s*capacity|load\s*capacity|lift\s*capacity|capacity)\s*[:\-]?\s*([0-9,]+\s*kg)/i);
  const platSize = text.match(/platform\s*(?:size|dimensions?)\s*[:\-]?\s*([0-9.]+\s*[x×*]\s*[0-9.]+\s*(?:m|mtrs?)?)/i);
  const power = text.match(/\b(Lithium(?:-Ion)?(?:\s*Battery)?|Lead[\s-]*Acid|AC\s*Drive|4WD|2WD|Bi-Energy|Diesel|Electric|Hydraulic)\b/i);
  const volt = text.match(/\b(\d{2}V\s*\/?\s*\d{2,3}\s*Ah)\b/i);

  if (workHt) parts.push(`Working Ht: ${workHt[1].replace(/\s+/g, ' ').trim()}`);
  if (platHt) parts.push(`Platform Ht: ${platHt[1].replace(/\s+/g, ' ').trim()}`);
  if (cap) parts.push(`Capacity: ${cap[1].replace(/\s+/g, ' ').trim()}`);
  if (platSize) parts.push(`Platform: ${platSize[1].replace(/\s+/g, ' ').trim()}`);
  if (volt) parts.push(`Battery: ${volt[1].trim()}`);
  else if (power) parts.push(`Drive/Power: ${power[1].trim()}`);

  return parts.join(' | ');
}

function extractPricingFromText(text: string): {
  offeredValue: number;
  taxableValue: number;
  grandTotalValue: number;
  costBreakdown: string;
} {
  const collectMatches = (regex: RegExp): number[] => {
    const out: number[] = [];
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      const val = parseCurrencyCandidate(m[1]);
      if (val > 0) out.push(val);
    }
    return out;
  };

  // Note: Dingli PDF table rows sometimes collapse spaces between label and value (`Taxable Amount25,41,628.80`)
  const taxableHits = collectMatches(/(?:taxable(?:\s*(?:amount|value|total))?|sub[\s-]*total|basic(?:\s*(?:price|value|amount|total))?)\s*[:=\-]?\s*(?:₹|rs\.?|inr)?\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]{5,9}(?:\.[0-9]{1,2})?)/gi);
  const grandTotalHits = collectMatches(/(?:grand\s*total|total\s*(?:amount|value|quote\s*value|invoice\s*value)|net\s*(?:amount|payable)|total\s*(?:incl\.?|with)\s*gst)\s*(?:is|:|=|-)?\s*(?:₹|rs\.?|inr)?\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]{5,9}(?:\.[0-9]{1,2})?)/gi);
  const unitPriceHits = collectMatches(/(?:unit\s*(?:price|rate)|upr\s*offered|rate\s*(?:per\s*unit)?|offered\s*price)\s*[:=\-]?\s*(?:₹|rs\.?|inr)?\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]{5,9}(?:\.[0-9]{1,2})?)/gi);

  let taxableValue = taxableHits.length > 0 ? Math.max(...taxableHits) : 0;
  let grandTotalValue = grandTotalHits.length > 0 ? Math.max(...grandTotalHits) : 0;

  // Scan all decimal currency-formatted numbers (e.g. 25,41,628.80 or 29,99,121.98) for GST pair verification or fallback
  const formattedAmounts: number[] = [];
  const decRegex = /\b(\d{1,3}(?:,\d{2,3})+\.\d{2}|\d{5,8}\.\d{2})\b/g;
  let dm: RegExpExecArray | null;
  while ((dm = decRegex.exec(text)) !== null) {
    const val = parseCurrencyCandidate(dm[1]);
    if (val >= 25000) formattedAmounts.push(val);
  }
  const rupeeRegex = /(?:₹|rs\.?|inr)\s*([0-9,]{5,}(?:\.[0-9]{1,2})?)/gi;
  while ((dm = rupeeRegex.exec(text)) !== null) {
    const val = parseCurrencyCandidate(dm[1]);
    if (val >= 25000) formattedAmounts.push(val);
  }

  // If taxableValue wasn't explicitly labeled, check whether any two decimal amounts form a 1.18x GST pair (largest pair first)
  if (taxableValue === 0 && formattedAmounts.length >= 2) {
    const uniq = Array.from(new Set(formattedAmounts)).sort((a, b) => b - a);
    for (let j = 0; j < uniq.length; j++) {
      for (let i = j + 1; i < uniq.length; i++) {
        const ratio = uniq[j] / uniq[i];
        if (Math.abs(ratio - 1.18) < 0.015) {
          taxableValue = uniq[i];
          if (grandTotalValue === 0 || grandTotalValue < taxableValue) grandTotalValue = uniq[j];
          break;
        }
      }
      if (taxableValue > 0) break;
    }
  }

  // Never display an "Incl. GST" grandTotal that is smaller than Taxable (can happen on multi-item quote line subtotals)
  if (taxableValue > 0 && grandTotalValue > 0 && grandTotalValue < taxableValue) {
    const validTotals = formattedAmounts.filter(v => Math.abs(v / taxableValue - 1.18) < 0.015);
    grandTotalValue = validTotals.length > 0 ? Math.max(...validTotals) : 0;
  }

  let offeredValue = taxableValue || (unitPriceHits.length > 0 ? Math.max(...unitPriceHits) : 0) || grandTotalValue;
  if (offeredValue === 0 && formattedAmounts.length > 0) {
    offeredValue = Math.max(...formattedAmounts);
  }

  const breakdownParts: string[] = [];
  if (taxableValue > 0) breakdownParts.push(`Taxable: ₹${Math.round(taxableValue).toLocaleString('en-IN')}`);
  if (grandTotalValue > 0 && Math.abs(grandTotalValue - taxableValue) > 10) {
    breakdownParts.push(`Incl. GST: ₹${Math.round(grandTotalValue).toLocaleString('en-IN')}`);
  }
  if (breakdownParts.length === 0 && offeredValue > 0) {
    breakdownParts.push(`Quoted: ₹${Math.round(offeredValue).toLocaleString('en-IN')}`);
  }

  return {
    offeredValue,
    taxableValue,
    grandTotalValue,
    costBreakdown: breakdownParts.join(' | ')
  };
}

function extractCustomerDetailsFromPdf(pdfText: string, emailText: string, subject: string): {
  place: string;
  contactPerson: string;
  contactNo: string;
  customerEmailFromPdf: string;
} {
  // Strip lines belonging to Dingli SAARC / Aguatech headers/footers before reading customer contact/location
  const customerLines = pdfText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l && !/\b(dingli|daipl|dinglisaarc|cndingli|aguatech|wagholi|sawlani|natesan|choudhari|vignesh|ranjith|ramkumar)\b/i.test(l));
  const cleanCustomerBlock = customerLines.slice(0, 60).join('\n') + '\n' + emailText;

  // Place detection: prefer subject city ("- Pithampur"), then customer block
  let place = '';
  const hayPlace = `${subject}\n${cleanCustomerBlock}`;
  for (const city of KNOWN_INDIAN_PLACES) {
    if (new RegExp(`\\b${city}\\b`, 'i').test(hayPlace)) {
      place = city;
      break;
    }
  }

  // Contact person (exclude Aguatech/Dingli reps and trailing labels like 'Contact')
  let contactPerson = '';
  const attnMatch =
    cleanCustomerBlock.match(/(?:kind\s*attn|attn|contact\s*(?:person|name)|to\s*kind\s*attention)\s*[:.\-]?\s*((?:mr|ms|mrs|shri)\.?\s*[a-z][a-z.\s]{2,32}|[a-z][a-z.\s]{2,32})/i) ||
    cleanCustomerBlock.match(/\bDear\s+((?:Mr|Ms|Mrs|Shri)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/);
  if (attnMatch && attnMatch[1]) {
    const candidate = attnMatch[1]
      .split(/\b(?:mob(?:ile)?|phone|tel|email|mail|ph|fax|contact)\b/i)[0]
      .replace(/\s+/g, ' ')
      .trim();
    if (
      candidate &&
      !/^(?:sir|madam|purchase|team|sales|manager|department|quotation|date)$/i.test(candidate) &&
      !/\b(gajanan|yogesh|akshay|vilas|pratiksha|yogiraj|vignesh|omkar|sagar|tamilselvi|ranjith|ramkumar)\b/i.test(candidate)
    ) {
      contactPerson = candidate;
    }
  }

  // Customer mobile (10-digit Indian number in non-Dingli block)
  let contactNo = '';
  const mobMatch = cleanCustomerBlock.match(/(?:mob(?:ile)?|ph(?:one)?|tel|contact)\s*[:.\-]?\s*(?:\+91[\s-]?)?([6-9]\d{9})\b/i)
    || cleanCustomerBlock.match(/(?:\+91[\s-]?)?\b([6-9]\d{9})\b/);
  if (mobMatch && mobMatch[1]) {
    contactNo = mobMatch[1];
  }

  // Fallback customer email from PDF if To: header only had an internal tenant address
  let customerEmailFromPdf = '';
  const emailMatches = cleanCustomerBlock.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  for (const em of emailMatches) {
    const clean = em.trim().toLowerCase();
    if (!isInternalOrPartnerAddress(clean)) {
      customerEmailFromPdf = clean;
      break;
    }
  }

  return { place: place || 'India', contactPerson, contactNo, customerEmailFromPdf };
}

export function extractDingliMetadataFromEmail(params: {
  subject: string;
  textBody: string;
  htmlBody: string;
  quotePdfText: string;
  quotePdfName?: string;
  attachments: Array<{ filename?: string; contentType?: string }>;
  fromAddrs: Array<{ address?: string; name?: string }>;
  toAddrs: Array<{ address?: string; name?: string }>;
  ccAddrs: Array<{ address?: string; name?: string }>;
}) {
  const { subject, textBody, htmlBody, quotePdfText, quotePdfName, attachments, fromAddrs, toAddrs, ccAddrs } = params;
  const emailPlain = `${subject}\n${textBody}\n${stripHtmlTags(htmlBody)}`;
  const combinedText = `${quotePdfText}\n${emailPlain}`;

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

  // 2. Identify External Customer (prefer To:, fallback CC:, fallback From:, fallback email in PDF)
  const allRecipients = [...toAddrs, ...ccAddrs];
  const externalRecipients = allRecipients.filter(r => r.address && !isInternalOrPartnerAddress(r.address));
  const externalSenders = fromAddrs.filter(r => r.address && !isInternalOrPartnerAddress(r.address));
  const customerEntry = externalRecipients[0] || externalSenders[0];

  const pdfCustomerDetails = extractCustomerDetailsFromPdf(quotePdfText, emailPlain, subject);
  const customerEmail = ((customerEntry?.address || pdfCustomerDetails.customerEmailFromPdf || '')).trim().toLowerCase();

  // 3. Extract Customer Name
  let customerName = '';
  const forMatch = subject.match(/\bfor\s+(.+?)(?:\s*-\s*QT|\s*\||$)/i);
  if (forMatch && forMatch[1]) {
    customerName = forMatch[1].replace(/\b(dingli|quotation|qt\/\d+\/\d{2}-\d{2})\b/gi, '').trim();
  }
  if (!customerName && customerEntry?.name) {
    customerName = customerEntry.name.replace(/["']/g, '').trim();
  }
  if (!customerName && quotePdfText) {
    const mTo = quotePdfText.match(/(?:To|Customer\s*Name|M\/s\.?)\s*[:,\n]\s*([A-Z][A-Za-z0-9 &.,()/-]{3,55})/);
    if (mTo && !/dingli/i.test(mTo[1])) customerName = mTo[1].trim();
  }
  if (!customerName && customerEmail) {
    const dom = customerEmail.split('@')[1]?.split('.')[0] || '';
    if (dom && !['gmail', 'yahoo', 'rediffmail', 'outlook', 'hotmail'].includes(dom)) {
      customerName = dom.charAt(0).toUpperCase() + dom.slice(1);
    } else {
      customerName = customerEmail;
    }
  }

  // 4. Extract Pricing (Taxable vs Grand Total + Cost Breakdown)
  const pricing = extractPricingFromText(combinedText);

  // 5. Extract ALL Models, Per-Model Line Items & Technical Specifications
  const rawModelMatches: string[] = [];
  const modelSearchPool = `${quotePdfText}\n${subject}\n${textBody}\n${quotePdfName && !isBrochurePdfName(quotePdfName) ? '' : (attachments.map(a => a.filename || '').join(' '))}`;
  let mm: RegExpExecArray | null;
  const globalModelRe = new RegExp(DINGLI_MODEL_REGEX.source, 'gi');
  while ((mm = globalModelRe.exec(modelSearchPool)) !== null) {
    const cleanModel = `${mm[1]}${mm[2] || ''}`.replace(/\s+/g, '').toUpperCase();
    if (!rawModelMatches.includes(cleanModel)) {
      rawModelMatches.push(cleanModel);
    }
    if (rawModelMatches.length >= 15) break;
  }
  if (rawModelMatches.length === 0) {
    const labeledRe = /\bModel\s*(?:No\.?|Name|Code)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9.+/-]{2,18})\b/gi;
    while ((mm = labeledRe.exec(modelSearchPool)) !== null) {
      const m = mm[1].toUpperCase();
      if (!/^(?:NO|NUMBER|NAME|CODE|DINGLI|PENDING|SPEC|INDIA)$/i.test(m) && !rawModelMatches.includes(m)) {
        rawModelMatches.push(m);
      }
      if (rawModelMatches.length >= 10) break;
    }
  }

  const lineItems: DingliLineItem[] = [];
  const lineSourceText = quotePdfText || emailPlain;

  if (rawModelMatches.length > 0) {
    for (let i = 0; i < rawModelMatches.length; i++) {
      const mod = rawModelMatches[i];
      const idx = lineSourceText.toUpperCase().indexOf(mod);
      const localWindow = idx >= 0
        ? lineSourceText.slice(Math.max(0, idx - 120), Math.min(lineSourceText.length, idx + 360))
        : combinedText;

      const product = inferProductFromModelAndText(mod, localWindow);
      const heightMatch = localWindow.match(/\b(\d{1,2}(?:\.\d+)?\s*(?:mtrs?|meters?|m))\b/i);
      const platformHeight = heightMatch ? heightMatch[1].replace(/\s+/g, ' ').trim() : inferHeightFromModelCode(mod);
      const qtyMatch = localWindow.match(/\b(\d{1,2})\s*(?:units?|nos?\.?|pcs?|ea|set)\b/i);
      const qty = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 1;
      const itemSpecs = extractTechnicalSpecs(localWindow);
      const rowPricing = rawModelMatches.length > 1 ? extractPricingFromText(localWindow) : pricing;

      lineItems.push({
        product,
        modelNumber: mod,
        platformHeight,
        qty,
        value: rowPricing.offeredValue > 0 ? rowPricing.offeredValue : (i === 0 ? pricing.offeredValue : 0),
        specifications: itemSpecs || undefined
      });
    }
  } else {
    const product = inferProductFromModelAndText('', combinedText);
    const heightMatch = combinedText.match(/\b(\d{1,2}(?:\.\d+)?\s*(?:mtrs?|meters?|m))\b/i);
    const qtyMatch = combinedText.match(/\b(\d{1,2})\s*(?:units?|nos?\.?|pcs?)\b/i);
    lineItems.push({
      product,
      modelNumber: 'Pending Spec',
      platformHeight: heightMatch ? heightMatch[1].trim() : '-',
      qty: qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 1,
      value: pricing.offeredValue,
      specifications: extractTechnicalSpecs(combinedText) || undefined
    });
  }

  // Reconcile quote value if multi-item row sum is clean and quote total wasn't set
  const rowSum = lineItems.reduce((s, it) => s + (Number(it.value) || 0), 0);
  const finalValue = pricing.offeredValue > 0 ? pricing.offeredValue : rowSum;
  if (lineItems.length === 1 && lineItems[0].value === 0 && finalValue > 0) {
    lineItems[0].value = finalValue;
  }

  const globalSpecs = extractTechnicalSpecs(combinedText);
  const firstItem = lineItems[0];

  const isWelcomeAck = /welcome to dingli india|your enquiry has been received/i.test(subject);
  let fallbackDesc = '';
  if (!firstItem.specifications && !globalSpecs && quotePdfText) {
    const descLine = quotePdfText
      .split(/\r?\n/)
      .map(l => l.trim())
      .find(l => l.length >= 10 && l.length <= 160 && /\b(scissor|boom|mast|spider|aerial|platform|working\s*ht|mtr)\b/i.test(l) && !/dingli\s*awp\s*india/i.test(l));
    if (descLine) fallbackDesc = descLine;
  }

  return {
    quotNo,
    customerEmail,
    customerName: customerName || 'Dingli Inquiry Customer',
    contactPerson: pdfCustomerDetails.contactPerson || (customerEntry?.name || '').replace(/["']/g, '').trim() || customerName,
    contactNo: pdfCustomerDetails.contactNo || '',
    place: pdfCustomerDetails.place || 'India',
    offeredValue: finalValue,
    costBreakdown: pricing.costBreakdown,
    product: firstItem.product,
    modelNumber: firstItem.modelNumber,
    platformHeight: firstItem.platformHeight,
    qty: lineItems.reduce((s, it) => s + (Number(it.qty) || 1), 0),
    specifications: firstItem.specifications || globalSpecs || fallbackDesc || (isWelcomeAck ? 'Customer enquiry registered with Dingli India — awaiting quote PDF' : ''),
    lineItems,
    isWelcomeAck,
    pdfAttachmentName: quotePdfName
  };
}

export class DingliSyncService {
  private static pipelineCache: DingliQuotationRecord[] | null = null;
  private static isSyncing = false;
  private static syncStartedAt = 0;
  private static pollTimer: NodeJS.Timeout | null = null;

  public static async loadPipeline(): Promise<DingliQuotationRecord[]> {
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

  public static async savePipeline(records: DingliQuotationRecord[]): Promise<void> {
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
          lastSyncTrace: parsed.lastSyncTrace ?? null,
          syncedEmailsCount: Number(parsed.syncedEmailsCount) || 0,
          syncedQuotesCount: Number(parsed.syncedQuotesCount) || 0,
          ignoredMessageIds: Array.isArray(parsed.ignoredMessageIds) ? parsed.ignoredMessageIds : []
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
      lastSyncTrace: null,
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
      lastSyncTrace: cfg.lastSyncTrace || null,
      isSyncing: this.isSyncing && Date.now() - this.syncStartedAt < 120_000,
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
  public static async syncDingliMailbox(options?: { sinceDate?: string; forceRescan?: boolean }): Promise<{
    scannedCount: number;
    newQuotesAdded: number;
    updatedExisting: number;
    repliesLogged: number;
    skippedExisting: number;
    sinceDate: string;
  }> {
    if (this.isSyncing && Date.now() - this.syncStartedAt < 120_000) {
      return {
        scannedCount: 0,
        newQuotesAdded: 0,
        updatedExisting: 0,
        repliesLogged: 0,
        skippedExisting: 0,
        sinceDate: DINGLI_SHEET_CUTOFF_DATE
      };
    }

    const cfg = await this.loadMailboxConfig();
    if (!cfg.enabled || !cfg.appPasswordEnc) {
      return {
        scannedCount: 0,
        newQuotesAdded: 0,
        updatedExisting: 0,
        repliesLogged: 0,
        skippedExisting: 0,
        sinceDate: cfg.sinceDate
      };
    }

    this.isSyncing = true;
    this.syncStartedAt = Date.now();
    const forceRescan = Boolean(options?.forceRescan);
    const effectiveSince = options?.sinceDate && /^\d{4}-\d{2}-\d{2}$/.test(options.sinceDate)
      ? options.sinceDate
      : (cfg.sinceDate || DINGLI_SHEET_CUTOFF_DATE);

    const sinceQueryDate = new Date(`${effectiveSince}T00:00:00Z`);
    if (!isNaN(sinceQueryDate.getTime())) {
      sinceQueryDate.setUTCDate(sinceQueryDate.getUTCDate() - 1); // 1 day timezone safety margin
    }

    let scannedCount = 0;
    let newQuotesAdded = 0;
    let updatedExisting = 0;
    let repliesLogged = 0;
    let skippedExisting = 0;
    let cleanedJunkCount = 0;
    const ignoredSet = new Set<string>(cfg.ignoredMessageIds || []);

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
        socketTimeout: 60000
      });
      client.on('error', () => { });

      await client.connect();
      let pipeline = await this.loadPipeline();

      // Remove obvious internal non-quote payment/recall clutter previously pulled from IMAP
      const beforeLen = pipeline.length;
      pipeline = pipeline.filter(r => {
        if (r.source !== 'GMAIL_DINGLI_FETCH') return true;
        if (NON_QUOTE_SUBJECT_REGEX.test(r.emailThreadSubject || '')) return false;
        if ((r.mailId || '').toLowerCase() === 'purchaseaepl2@gmail.com') return false;
        return true;
      });
      cleanedJunkCount = beforeLen - pipeline.length;

      const trackedCustomerEmails = new Set(
        pipeline.map(r => (r.mailId || '').trim().toLowerCase()).filter(Boolean)
      );
      const priorityRescanMsgIds = new Set(
        pipeline
          .filter(r => {
            const msgId = (r.emailMessageId || '').trim().toLowerCase();
            if (!msgId || r.source !== 'GMAIL_DINGLI_FETCH') return false;
            // Only auto-rescan quotes that have NEVER been PDF-parsed yet; avoid endless OOM rescan loops on scanned/0-value PDFs
            if (forceRescan) return true;
            return !r.pdfParsedAt;
          })
          .map(r => (r.emailMessageId || '').trim().toLowerCase())
      );
      const completeMessageIds = new Set(
        pipeline
          .map(r => (r.emailMessageId || '').trim().toLowerCase())
          .filter(msgId => msgId && !priorityRescanMsgIds.has(msgId))
      );

      const dedupWelcomeRows = () => {
        const emailsWithRealQuotes = new Set(
          pipeline
            .filter(r => r.source === 'GMAIL_DINGLI_FETCH' && /^QT\//i.test(r.quotNo) && r.mailId)
            .map(r => r.mailId.trim().toLowerCase())
        );
        const beforeDedupLen = pipeline.length;
        pipeline = pipeline.filter(r => {
          if (
            r.source === 'GMAIL_DINGLI_FETCH' &&
            /welcome to dingli india/i.test(r.emailThreadSubject || '') &&
            r.mailId &&
            emailsWithRealQuotes.has(r.mailId.trim().toLowerCase())
          ) {
            return false;
          }
          return true;
        });
        return beforeDedupLen - pipeline.length;
      };

      let priorityCount = 0;
      let otherCount = 0;
      let allMailFound = 0;
      let missingAllMailCount = 0;
      const seenInThisRunMsgIds = new Set<string>();
      const pipelineByMsgId = new Map<string, DingliQuotationRecord>();
      for (const r of pipeline) {
        const mId = (r.emailMessageId || '').trim().toLowerCase();
        if (mId) pipelineByMsgId.set(mId, r);
      }
      const applyEnvelopeLoopToRecord = (rec: DingliQuotationRecord, env: any) => {
        if (!env) return false;
        let changed = false;
        const uniq = (list: any[]) => {
          const seen = new Set<string>();
          const out: string[] = [];
          for (const a of list || []) {
            const em = String(a?.address || a || '').trim().toLowerCase();
            if (em && em.includes('@') && !seen.has(em)) { seen.add(em); out.push(em); }
          }
          return out;
        };
        const rawMid = String(env.messageId || '').trim();
        const fromArr = uniq(env.from || []);
        const toArr = uniq(env.to || []);
        const ccArr = uniq(env.cc || []);
        if (rawMid && !rec.emailReplyMessageId) { rec.emailReplyMessageId = rawMid; changed = true; }
        if (fromArr[0] && !rec.emailSenderEmail) { rec.emailSenderEmail = fromArr[0]; changed = true; }
        if (toArr.length > 0 && (!rec.loopToEmails || rec.loopToEmails.length === 0)) { rec.loopToEmails = toArr; changed = true; }
        if (!rec.loopCcEmails && ccArr.length > 0) { rec.loopCcEmails = ccArr; changed = true; }
        if (!rec.emailThreadSubject && env.subject) { rec.emailThreadSubject = String(env.subject); changed = true; }
        return changed;
      };

      const processRawMessages = async (rawMessages: Array<{ uid: number; source: Buffer; envelope: any }>) => {
        const prevChanges = newQuotesAdded + updatedExisting;
        for (const msg of rawMessages) {
          try {
            scannedCount++;
            const parsed = await simpleParser(msg.source);
            const msgDate = msg.envelope?.date ? new Date(msg.envelope.date) : (parsed.date || new Date());
            const msgDateYmd = msgDate.toISOString().slice(0, 10);
            const rawReplyMessageId = (parsed.messageId || msg.envelope?.messageId || '').trim();
            const messageId = (rawReplyMessageId || `imap-${msg.uid}-${msgDate.getTime()}`).toLowerCase();
            seenInThisRunMsgIds.add(messageId);
            if (msgDateYmd < effectiveSince) {
              ignoredSet.add(messageId);
              continue;
            }

            if (completeMessageIds.has(messageId)) {
              skippedExisting++;
              continue;
            }

            const subject = parsed.subject || msg.envelope?.subject || '(No Subject)';
            if (NON_QUOTE_SUBJECT_REGEX.test(subject)) {
              ignoredSet.add(messageId);
              continue;
            }

            const textBody = parsed.text || '';
            const htmlBody = typeof parsed.html === 'string' ? parsed.html : '';

            const fromAddrs = (parsed.from?.value || []).map(v => ({ address: v.address, name: v.name }));
            const toAddrs = (Array.isArray(parsed.to) ? parsed.to.flatMap(t => t.value) : (parsed.to?.value || [])).map(v => ({ address: v.address, name: v.name }));
            const ccAddrs = (Array.isArray(parsed.cc) ? parsed.cc.flatMap(t => t.value) : (parsed.cc?.value || [])).map(v => ({ address: v.address, name: v.name }));
            const uniqLoop = (arr: Array<{ address?: string }>) => {
              const s = new Set<string>();
              const out: string[] = [];
              for (const item of arr) {
                const em = String(item?.address || '').trim().toLowerCase();
                if (em && em.includes('@') && !s.has(em)) { s.add(em); out.push(em); }
              }
              return out;
            };
            const rawRefs: string[] = Array.isArray(parsed.references)
              ? parsed.references.map(r => String(r).trim()).filter(Boolean)
              : parsed.references
                ? String(parsed.references).trim().split(/\s+/).filter(Boolean)
                : [];
            if (rawReplyMessageId && !rawRefs.includes(rawReplyMessageId)) rawRefs.push(rawReplyMessageId);
            const capturedSender = String(fromAddrs[0]?.address || '').trim().toLowerCase();
            const capturedToLoop = uniqLoop(toAddrs);
            const capturedCcLoop = uniqLoop(ccAddrs);

            const fromDomains = fromAddrs.map(a => (a.address || '').toLowerCase());
            const isFromDingliPartner = fromDomains.some(a => a.includes('dinglisaarc.com') || a.includes('cndingli.com'));

            if (fromDomains.some(a => INTERNAL_IGNORED_EMAILS.has(a)) && !/\b(QT\/\d+\/\d{2}-\d{2}|Dingli quotation)\b/i.test(subject)) {
              ignoredSet.add(messageId);
              continue;
            }

            // Extract PDF buffer text for quotation attachments
            const pdfData = await extractQuotePdfText(parsed.attachments || []);

            const extracted = extractDingliMetadataFromEmail({
              subject,
              textBody,
              htmlBody,
              quotePdfText: pdfData.quotePdfText,
              quotePdfName: pdfData.quotePdfName,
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
                }).catch(() => { });
                await prisma.lead.update({
                  where: { id: matchingRecord.leadId },
                  data: { autoFollowupStopped: true, followupStatus: 'COMPLETED' }
                }).catch(() => { });
                repliesLogged++;
              }
              completeMessageIds.add(messageId);
              continue;
            }

            const isDingliQuoteEmail = Boolean(extracted.quotNo) || (isFromDingliPartner && Boolean(extracted.customerEmail));
            if (!isDingliQuoteEmail) {
              ignoredSet.add(messageId);
              continue;
            }

            const effectiveQuotNo = extracted.quotNo || `DINGLI-MAIL-${msgDateYmd.replace(/-/g, '')}-${msg.uid}`;
            const normQuoteKey = normalizeRef(effectiveQuotNo);

            // Find existing record by messageId OR by Quotation Number
            const existingIdx = pipeline.findIndex(r =>
              (messageId && (r.emailMessageId || '').trim().toLowerCase() === messageId) ||
              normalizeRef(r.quotNo) === normQuoteKey
            );

            const stampNow = new Date().toISOString();
            const stampedLineItems: DingliLineItem[] = extracted.lineItems.map((it, idx) => ({
              ...it,
              id: `dl-mail-${Date.now()}-${msg.uid}-${idx}`
            }));

            const autoRemarkParts: string[] = [];
            if (extracted.pdfAttachmentName) autoRemarkParts.push(`PDF: ${extracted.pdfAttachmentName}`);
            if (extracted.costBreakdown) autoRemarkParts.push(extracted.costBreakdown);
            if (extracted.specifications) autoRemarkParts.push(extracted.specifications);
            if (extracted.offeredValue === 0 && extracted.pdfAttachmentName && !extracted.isWelcomeAck) {
              const txtLen = pdfData.quotePdfText.length;
              autoRemarkParts.push(txtLen < 30 ? 'Scanned/Image PDF (no selectable text)' : `Parsed ${txtLen} chars`);
            }

            if (existingIdx >= 0) {
              const existing = pipeline[existingIdx];
              if (!existing.emailMessageId) existing.emailMessageId = messageId;
              if (rawReplyMessageId && !existing.emailReplyMessageId) existing.emailReplyMessageId = rawReplyMessageId;
              if (rawRefs.length > 0 && (!existing.emailReferences || existing.emailReferences.length === 0)) existing.emailReferences = rawRefs;
              if (capturedSender && !existing.emailSenderEmail) existing.emailSenderEmail = capturedSender;
              if (capturedToLoop.length > 0 && (!existing.loopToEmails || existing.loopToEmails.length === 0)) existing.loopToEmails = capturedToLoop;
              if (capturedCcLoop.length > 0 && (!existing.loopCcEmails || existing.loopCcEmails.length === 0)) {
                existing.loopCcEmails = capturedCcLoop;
                updatedExisting++;
              }
              if (!existing.pdfAttachmentName && extracted.pdfAttachmentName) {
                existing.pdfAttachmentName = extracted.pdfAttachmentName;
              }

              // Re-enrich existing Gmail-fetched quote WITHOUT disturbing rep assignment, stage, or manual remarks!
              const hasNoisyContact = /\b(Contact|Gajanan|Yogesh|Akshay|Vilas)\b/i.test(existing.contactPerson || '');
              if (existing.source === 'GMAIL_DINGLI_FETCH' && (!existing.pdfParsedAt || forceRescan || existing.modelNumber === 'Pending Spec' || Number(existing.value) === 0 || hasNoisyContact)) {
                const wasDefaultExpected = !existing.expectedPoValue || existing.expectedPoValue === existing.value;
                existing.product = extracted.product || existing.product;
                existing.modelNumber = extracted.modelNumber !== 'Pending Spec' ? extracted.modelNumber : existing.modelNumber;
                existing.platformHeight = extracted.platformHeight !== '-' ? extracted.platformHeight : existing.platformHeight;
                existing.qty = extracted.qty || existing.qty;
                if (extracted.offeredValue > 0) {
                  existing.value = extracted.offeredValue;
                  if (wasDefaultExpected) existing.expectedPoValue = extracted.offeredValue;
                }
                if (stampedLineItems.length > 0 && (extracted.modelNumber !== 'Pending Spec' || extracted.offeredValue > 0)) {
                  existing.lineItems = stampedLineItems;
                }
                if (extracted.specifications) existing.specifications = extracted.specifications;
                if (extracted.costBreakdown) existing.costBreakdown = extracted.costBreakdown;
                if (extracted.place && extracted.place !== 'India' && (!existing.place || existing.place === 'India')) {
                  existing.place = extracted.place;
                }
                if (!existing.contactPerson || existing.contactPerson === existing.customerName || hasNoisyContact) {
                  existing.contactPerson = extracted.contactPerson || existing.customerName;
                }
                if (extracted.contactNo && !existing.contactNo) {
                  existing.contactNo = extracted.contactNo;
                }
                if (extracted.customerEmail && (!existing.mailId || isInternalOrPartnerAddress(existing.mailId))) {
                  existing.mailId = extracted.customerEmail;
                }
                if (extracted.isWelcomeAck && existing.status === 'New - Pending Review') {
                  existing.status = 'Enquiry Received';
                }
                if (
                  (!existing.remarks || /^Fetched from .+\. Pending salesperson assignment\.$/i.test(existing.remarks.trim())) &&
                  autoRemarkParts.length > 0
                ) {
                  existing.remarks = autoRemarkParts.join(' | ');
                }
                existing.pdfParsedAt = stampNow;
                existing.updatedAt = stampNow;

                if (existing.leadId) {
                  await prisma.lead.update({
                    where: { id: existing.leadId },
                    data: {
                      productName: `${existing.product}${existing.modelNumber !== 'Pending Spec' ? ` (${existing.modelNumber})` : ''}`,
                      probableValue: existing.value > 0 ? `₹${existing.value.toLocaleString('en-IN')}` : undefined,
                      expectedPoValue: existing.expectedPoValue > 0 ? existing.expectedPoValue : undefined,
                      city: existing.place !== 'India' ? existing.place : undefined,
                      phone: existing.contactNo || undefined,
                      buyerName: existing.contactPerson || undefined
                    }
                  }).catch(() => { });
                }
                updatedExisting++;
              } else {
                skippedExisting++;
              }

              completeMessageIds.add(messageId);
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
              snippet: [extracted.specifications, extracted.costBreakdown, textBody].filter(Boolean).join('\n').slice(0, 1200),
              pdfAttachmentName: extracted.pdfAttachmentName,
              sourceMailbox: cfg.email,
              messageId,
              place: extracted.place,
              contactPerson: extracted.contactPerson,
              contactNo: extracted.contactNo
            });

            const newRecord: DingliQuotationRecord = {
              id: `dingli-mail-${Date.now()}-${msg.uid}`,
              srNo: 1,
              salesPerson: 'Unassigned', // Strict rule: do NOT auto-assign newly fetched quotations!
              quotNo: effectiveQuotNo,
              quotDate: msgDateYmd,
              customerName: extracted.customerName,
              contactPerson: extracted.contactPerson || extracted.customerName,
              contactNo: extracted.contactNo || '',
              mailId: extracted.customerEmail,
              place: extracted.place || 'India',
              product: extracted.product,
              modelNumber: extracted.modelNumber,
              platformHeight: extracted.platformHeight,
              qty: extracted.qty,
              value: extracted.offeredValue,
              expectedPoValue: extracted.offeredValue,
              poExpectedBy: computeDingliExpectedPoDate(msgDateYmd, 18),
              status: extracted.isWelcomeAck ? 'Enquiry Received' : 'New - Pending Review',
              statusCategory: 'ACTIVE',
              remarks: autoRemarkParts.length > 0
                ? autoRemarkParts.join(' | ')
                : `Fetched from ${cfg.email}. Pending salesperson assignment.`,
              source: 'GMAIL_DINGLI_FETCH',
              isPriorityFollowup: true,
              pdfAttachmentName: extracted.pdfAttachmentName,
              emailMessageId: messageId,
              emailReplyMessageId: rawReplyMessageId || messageId,
              emailReferences: rawRefs.length > 0 ? rawRefs : undefined,
              emailSenderEmail: capturedSender || undefined,
              loopToEmails: capturedToLoop.length > 0 ? capturedToLoop : undefined,
              loopCcEmails: capturedCcLoop.length > 0 ? capturedCcLoop : undefined,
              emailThreadSubject: subject,
              specifications: extracted.specifications || undefined,
              costBreakdown: extracted.costBreakdown || undefined,
              pdfParsedAt: stampNow,
              leadId,
              lineItems: stampedLineItems,
              createdAt: stampNow
            };

            // New quotes go to top of list for immediate review
            pipeline.unshift(newRecord);
            if (extracted.customerEmail) trackedCustomerEmails.add(extracted.customerEmail);
            completeMessageIds.add(messageId);
            newQuotesAdded++;
          } catch (msgErr: any) {
            console.warn(`[DingliSync] Message parse error (uid=${msg.uid}):`, msgErr?.message);
          }
        }
        if (newQuotesAdded + updatedExisting > prevChanges) {
          dedupWelcomeRows();
          await this.savePipeline(pipeline);
        }
      };

      try {
        const lock = await client.getMailboxLock('INBOX');
        try {
          const uids = await client.search({ since: sinceQueryDate }, { uid: true });
          const targetUids = (Array.isArray(uids) ? uids : []).slice(-450);

          // Fast envelope pre-filter: prioritize known incomplete quote PDFs FIRST, then quote subjects, and skip junk/old mail without downloading
          const priorityUids: number[] = [];
          const otherCandidateUids: number[] = [];
          for (let i = 0; i < targetUids.length; i += 200) {
            const batch = targetUids.slice(i, i + 200);
            for await (const msg of client.fetch(batch.join(','), { uid: true, envelope: true, size: true }, { uid: true })) {
              const fromList = (msg.envelope?.from || []).map(a => (a.address || '').toLowerCase());
              const toList = (msg.envelope?.to || []).map(a => (a.address || '').toLowerCase());
              const ccList = (msg.envelope?.cc || []).map(a => (a.address || '').toLowerCase());
              const allAddrs = [...fromList, ...toList, ...ccList];
              const subj = msg.envelope?.subject || '';
              const msgId = (msg.envelope?.messageId || '').trim().toLowerCase();

              if (msgId) {
                const existingRec = pipelineByMsgId.get(msgId);
                if (existingRec && applyEnvelopeLoopToRecord(existingRec, msg.envelope)) {
                  updatedExisting++;
                }
              }

              const envDate = msg.envelope?.date ? new Date(msg.envelope.date) : null;
              if (envDate && !isNaN(envDate.getTime()) && envDate.toISOString().slice(0, 10) < effectiveSince) {
                if (msgId) ignoredSet.add(msgId);
                continue;
              }

              if (NON_QUOTE_SUBJECT_REGEX.test(subj)) {
                if (msgId) ignoredSet.add(msgId);
                continue;
              }

              if ((msg.size || 0) > 4 * 1024 * 1024) {
                if (msgId) ignoredSet.add(msgId);
                continue;
              }
              if (msgId && priorityRescanMsgIds.has(msgId)) {
                priorityUids.push(Number(msg.uid));
                continue;
              }

              if (msgId && (completeMessageIds.has(msgId) || ignoredSet.has(msgId))) continue;
              if (forceRescan && completeMessageIds.size > 0 && !/\b(QT\/\d+\/\d{2}-\d{2}|Dingli quotation|Quotation\s*-)\b/i.test(subj)) {
                continue;
              }

              const isQuoteSubj = /\b(QT\/\d+\/\d{2}-\d{2}|DAWPIL\/|DAP\/SAL\/|Dingli quotation|Quotation\s*-|Spare Quotation)\b/i.test(subj);
              const involvesDingli = allAddrs.some(a => a.includes('dinglisaarc.com') || a.includes('cndingli.com')) || isQuoteSubj;
              const isTrackedCustomerReply = fromList.some(a => a && trackedCustomerEmails.has(a));

              if (isQuoteSubj) {
                priorityUids.push(Number(msg.uid));
              } else if (involvesDingli || isTrackedCustomerReply) {
                if ((msg.size || 0) <= 900_000) {
                  otherCandidateUids.push(Number(msg.uid));
                } else if (msgId) {
                  ignoredSet.add(msgId);
                }
              }
            }
          }

          // Process a bounded batch per run (newest to oldest) so PDF parsing cannot OOM container RAM
          priorityUids.reverse();
          otherCandidateUids.reverse();
          priorityCount = priorityUids.length;
          otherCount = otherCandidateUids.length;
          const candidateUids = [...priorityUids.slice(0, 6), ...otherCandidateUids.slice(0, 8)];
          const syncTraceMsg = `uids=${targetUids.length}, priority=${priorityUids.length}, other=${otherCandidateUids.length}, capped=${candidateUids.length}`;
          const CHUNK_SIZE = 2;
          for (let ci = 0; ci < candidateUids.length; ci += CHUNK_SIZE) {
            const chunk = candidateUids.slice(ci, ci + CHUNK_SIZE);
            const rawMessages: Array<{ uid: number; source: Buffer; envelope: any }> = [];
            try {
              await withTimeout(
                (async () => {
                  for await (const msg of client.fetch(chunk.join(','), { uid: true, source: true, envelope: true }, { uid: true })) {
                    if (msg.source) {
                      rawMessages.push({ uid: Number(msg.uid), source: msg.source, envelope: msg.envelope });
                    }
                  }
                })(),
                25000,
                `IMAP fetch chunk ${ci}`
              );
            } catch (chunkErr: any) {
              console.warn(`[DingliSync] IMAP fetch warning on chunk ${ci}:`, chunkErr?.message);
              continue;
            }

            await processRawMessages(rawMessages);
            rawMessages.length = 0;
            // Checkpoint ignoredMessageIds after each chunk so already-scanned clutter isn't re-fetched
            await this.saveMailboxConfig({
              ...cfg,
              lastSyncTrace: `${syncTraceMsg}, chunk=${ci}/${candidateUids.length}, updated=${updatedExisting}`,
              ignoredMessageIds: Array.from(ignoredSet).slice(-1500)
            }).catch(() => { });
          }
        } finally {
          try { lock.release(); } catch { }
        }

        // Lookup any missing loop headers in [Gmail]/All Mail quickly via lightweight envelope fetch
        const missingLoopRecs = pipeline.filter(r =>
          r.source === 'GMAIL_DINGLI_FETCH' &&
          r.emailMessageId &&
          !r.emailMessageId.startsWith('imap-') &&
          (!r.loopCcEmails || !r.emailReplyMessageId) &&
          !seenInThisRunMsgIds.has((r.emailMessageId || '').trim().toLowerCase())
        );
        if (missingLoopRecs.length > 0) {
          try {
            const allLoopLock = await client.getMailboxLock('[Gmail]/All Mail');
            try {
              for (const rec of missingLoopRecs.slice(0, 35)) {
                const cleanHeaderId = String(rec.emailMessageId).replace(/^<|>$/g, '');
                const foundUids = await withTimeout(
                  client.search({ header: { 'message-id': cleanHeaderId } }, { uid: true }),
                  8000,
                  'All Mail loop envelope search'
                ).catch(() => []);
                const uidList = Array.isArray(foundUids) ? foundUids : [];
                if (uidList.length > 0) {
                  for await (const msg of client.fetch(String(uidList[0]), { uid: true, envelope: true }, { uid: true })) {
                    if (applyEnvelopeLoopToRecord(rec, msg.envelope)) {
                      updatedExisting++;
                    }
                  }
                }
              }
            } finally {
              try { allLoopLock.release(); } catch { }
            }
          } catch { }
        }

        // Lookup any missing priorityRescanMsgIds (e.g. archived/labeled quotes moved out of INBOX) inside [Gmail]/All Mail
        const missingMsgIds = Array.from(priorityRescanMsgIds).filter(id => !seenInThisRunMsgIds.has(id) && !id.startsWith('imap-'));
        missingAllMailCount = missingMsgIds.length;
        if (missingMsgIds.length > 0) {
          try {
            const allLock = await client.getMailboxLock('[Gmail]/All Mail');
            try {
              for (const rawMsgId of missingMsgIds.slice(0, 15)) {
                const cleanHeaderId = rawMsgId.replace(/^<|>$/g, '');
                const foundUids = await withTimeout(
                  client.search({ header: { 'message-id': cleanHeaderId } }, { uid: true }),
                  10000,
                  'All Mail message-id search'
                ).catch(() => []);
                const uidList = Array.isArray(foundUids) ? foundUids : [];
                if (uidList.length > 0) {
                  const archivedMsgs: Array<{ uid: number; source: Buffer; envelope: any }> = [];
                  await withTimeout(
                    (async () => {
                      for await (const msg of client.fetch(String(uidList[0]), { uid: true, source: true, envelope: true }, { uid: true })) {
                        if (msg.source) archivedMsgs.push({ uid: Number(msg.uid), source: msg.source, envelope: msg.envelope });
                      }
                    })(),
                    25000,
                    'All Mail single fetch'
                  ).catch(() => { });
                  if (archivedMsgs.length > 0) {
                    allMailFound++;
                    await processRawMessages(archivedMsgs);
                  }
                }
              }
            } finally {
              try { allLock.release(); } catch { }
            }
          } catch (allMailErr: any) {
            console.warn('[DingliSync] All Mail fallback notice:', allMailErr?.message);
          }
        }
      } finally {
        await withTimeout(client.logout(), 2500, 'IMAP logout').catch(() => {
          try { client.close(); } catch { }
        });
      }

      const dedupedWelcomes = dedupWelcomeRows();

      if (newQuotesAdded > 0 || updatedExisting > 0 || skippedExisting > 0 || cleanedJunkCount > 0 || dedupedWelcomes > 0) {
        await this.savePipeline(pipeline);
      }

      await this.saveMailboxConfig({
        ...cfg,
        lastSyncAt: new Date().toISOString(),
        lastError: null,
        lastSyncTrace: `done: scanned=${scannedCount}, updated=${updatedExisting}, added=${newQuotesAdded}, pri=${priorityCount}, oth=${otherCount}, allMail=${allMailFound}/${missingAllMailCount}`,
        syncedEmailsCount: cfg.syncedEmailsCount + scannedCount,
        syncedQuotesCount: cfg.syncedQuotesCount + newQuotesAdded,
        ignoredMessageIds: Array.from(ignoredSet).slice(-1500)
      });

      return { scannedCount, newQuotesAdded, updatedExisting, repliesLogged, skippedExisting, sinceDate: effectiveSince };
    } catch (err: any) {
      const msg = err?.responseText || err?.message || 'Unknown Dingli IMAP sync error';
      await this.saveMailboxConfig({
        ...cfg,
        lastSyncAt: new Date().toISOString(),
        lastError: msg
      }).catch(() => { });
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
    place?: string;
    contactPerson?: string;
    contactNo?: string;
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
            buyerName: params.contactPerson || params.customerName,
            phone: params.contactNo || undefined,
            city: params.place && params.place !== 'India' ? params.place : undefined,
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
            productName: params.product,
            pipelineStage: lead.pipelineStage === 'WON' ? 'WON' : 'QUOTATION_SENT',
            expectedPoValue: params.value > 0 ? params.value : lead.expectedPoValue,
            ...(params.contactNo && !lead.phone ? { phone: params.contactNo } : {}),
            ...(params.place && params.place !== 'India' && !lead.city ? { city: params.place } : {})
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
    product?: string;
    modelNumber?: string;
    platformHeight?: string;
    qty?: number;
    specifications?: string;
    costBreakdown?: string;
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
    if (payload.product !== undefined) item.product = payload.product;
    if (payload.modelNumber !== undefined) item.modelNumber = payload.modelNumber;
    if (payload.platformHeight !== undefined) item.platformHeight = payload.platformHeight;
    if (payload.qty !== undefined) item.qty = Math.max(1, Number(payload.qty) || 1);
    if (payload.specifications !== undefined) item.specifications = payload.specifications;
    if (payload.costBreakdown !== undefined) item.costBreakdown = payload.costBreakdown;

    if (
      Array.isArray(item.lineItems) &&
      item.lineItems.length === 1 &&
      (payload.product !== undefined ||
        payload.modelNumber !== undefined ||
        payload.platformHeight !== undefined ||
        payload.qty !== undefined ||
        payload.value !== undefined ||
        payload.specifications !== undefined)
    ) {
      item.lineItems = [
        {
          ...item.lineItems[0],
          product: item.product,
          modelNumber: item.modelNumber,
          platformHeight: item.platformHeight,
          qty: item.qty,
          value: item.value,
          specifications: item.specifications
        }
      ];
    }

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
      this.syncDingliMailbox().catch(() => { });
    }, 45_000);
    this.pollTimer = setInterval(() => {
      this.syncDingliMailbox().catch(() => { });
    }, intervalMs);
  }
}

