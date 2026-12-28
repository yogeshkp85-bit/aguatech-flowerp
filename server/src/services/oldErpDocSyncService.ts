import { prisma } from '../db';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { UserMailboxService } from './userMailboxService';
import { syncSalesOrderToKeyline } from '../routes/reports';

const PDFParser = require('pdf2json');
let pdfParseFn: ((buf: Buffer) => Promise<{ text?: string }>) | null = null;
try {
  pdfParseFn = require('pdf-parse');
} catch { }

export type OldErpDocType = 'ORDER_ACCEPTANCE' | 'PROFORMA_INVOICE' | 'TAX_INVOICE';

export interface OldErpLineItem {
  itemCode?: string;
  description: string;
  hsnCode?: string;
  qty: number;
  unitRate: number;
  totalValue: number;
}

export interface OldErpParsedDocument {
  docType: OldErpDocType;
  docNumber: string;
  docDate: string; // YYYY-MM-DD
  poNumber: string;
  poDate: string; // YYYY-MM-DD
  customerCompany: string;
  customerGst: string;
  customerPan: string;
  contactPerson: string;
  contactPhone: string;
  billingAddress: string;
  shippingAddress: string;
  subTotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  advanceReceived: number;
  balanceAmount: number;
  paymentTerms: string;
  deliveryTerms: string;
  irnNumber: string;
  ackNumber: string;
  ackDate: string;
  eWayBillNumber: string;
  transporterName: string;
  vehicleNumber: string;
  lrNumber: string;
  lineItems: OldErpLineItem[];
  isScannedPdf: boolean;
  rawTextPreview: string;
}

export interface OldErpSyncQueueItem {
  id: string;
  status: 'PENDING_REVIEW' | 'APPLIED' | 'DISMISSED';
  sourceType: 'MANUAL_UPLOAD' | 'EMAIL_WATCHER';
  sourceMailbox?: string;
  emailSubject?: string;
  emailMessageId?: string;
  emailFrom?: string;
  emailTo?: string[];
  emailDate?: string;
  fileName: string;
  fileSize: number;
  hasPdfStored: boolean;
  autoApplied?: boolean;
  parsed: OldErpParsedDocument;
  match: {
    suggestedCustomerId?: string;
    suggestedQuotationId?: string;
    suggestedQuotationNumber?: string;
    suggestedSalesOrderId?: string;
    suggestedOrderNumber?: string;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    reason: string;
  };
  appliedResult?: {
    appliedAt: string;
    salesOrderId?: string;
    orderNumber?: string;
    invoiceId?: string;
    invoiceNumber?: string;
    quotationId?: string;
    summary: string;
  };
  createdAt: string;
  updatedAt: string;
}

const QUEUE_KEY = 'OLD_ERP_PENDING_SYNC_QUEUE';
const PDF_KEY_PREFIX = 'OLD_ERP_PDF_';
const AGUATECH_GST = '27AAWCA1592J1Z2';
const AGUATECH_PAN = 'AAWCA1592J';

function safeDecodeToken(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

async function extractTextOrderedFromPdf(buffer: Buffer): Promise<string> {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return '';
  if (buffer.length > 4.5 * 1024 * 1024) return '';

  try {
    const ordered = await new Promise<string>((resolve, reject) => {
      const parser = new PDFParser(null, 1);
      const cleanup = () => {
        try { parser.removeAllListeners(); } catch { }
        try { (parser as any).destroy?.(); } catch { }
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('PDFParser timeout'));
      }, 10000);
      parser.on('pdfParser_dataError', (err: any) => {
        clearTimeout(timer);
        cleanup();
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
              const txt = (t.R || []).map((r: any) => safeDecodeToken(String(r?.T || ''))).join('');
              if (!txt.trim()) continue;
              if (!rows.has(yKey)) rows.set(yKey, []);
              rows.get(yKey)!.push({ x: Number(t.x) || 0, txt });
            }
            const sortedY = Array.from(rows.keys()).sort((a, b) => a - b);
            for (const y of sortedY) {
              const rowText = rows.get(y)!.sort((a, b) => a.x - b.x).map((c) => c.txt).join(' ').replace(/\s+/g, ' ').trim();
              if (rowText) lines.push(rowText);
            }
          }
          const out = lines.join('\n').replace(/-+\s*Page\s*\(\d+\)\s*Break\s*-+/gi, '').trim();
          const raw = !out && typeof parser.getRawTextContent === 'function'
            ? String(parser.getRawTextContent() || '').replace(/-+\s*Page\s*\(\d+\)\s*Break\s*-+/gi, '').trim()
            : '';
          const cleaned = (out || raw)
            .replace(/\s*Ɵ\s*/g, 'ti')
            .replace(/\s*Ō\s*/g, 'ft')
            .replace(/\s*ƞ\s*/g, 'tf')
            .replace(/ﬃ/g, 'ffi')
            .replace(/ﬁ/g, 'fi')
            .replace(/ﬂ/g, 'fl');
          cleanup();
          resolve(cleaned);
        } catch (e) {
          cleanup();
          reject(e);
        }
      });
      parser.parseBuffer(buffer);
    });
    if (ordered && ordered.trim().length > 20) return ordered;
  } catch { }

  if (pdfParseFn) {
    try {
      const parsed = await Promise.race([
        pdfParseFn(buffer),
        new Promise<{ text?: string }>((_, reject) => setTimeout(() => reject(new Error('pdf-parse timeout')), 8000))
      ]);
      if (parsed?.text && parsed.text.trim().length > 20) return parsed.text.trim();
    } catch { }
  }
  return '';
}

function normalizeDateYmd(raw?: string | null): string {
  if (!raw) return '';
  const clean = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const dmy = clean.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    const yyyy = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return '';
}

function parseMoney(raw?: string | null): number {
  if (!raw) return 0;
  const clean = String(raw).replace(/,/g, '').replace(/[^0-9.]/g, '');
  const n = parseFloat(clean);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function normalizeCompanyName(raw?: string | null): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\b(m\/s\.?|ms\.?|pvt\.?|private|ltd\.?|limited|llp|inc\.?|corp\.?|corporation|india)\b/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function normalizeRef(raw?: string | null): string {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function parseHintFromFilenameOrSubject(fileName: string, subject?: string): {
  docTypeHint?: OldErpDocType;
  docNumberHint?: string;
  companyHint?: string;
} {
  const pool = `${fileName} ${subject || ''}`;
  let docTypeHint: OldErpDocType | undefined;
  let docNumberHint = '';
  let companyHint = '';

  const prMatch = pool.match(/(?:^|[\s_\-\/])(PR[-_/]\d{2}[-_/]\d{2}[-_/]\d+)(?:$|[\s_\-\/\.])/i);
  const piMatch = pool.match(/(?:^|[\s_\-\/])(PI[-_/]\d{4}[-_/]\d+)(?:$|[\s_\-\/\.])/i);
  const invMatch = pool.match(/(?:^|[\s_\-\/])(AEPL[-_/]\d{4}[-_/]S\d+|S0?\d{3,5})(?:$|[\s_\-\/\.])/i);

  if (prMatch) {
    docTypeHint = 'ORDER_ACCEPTANCE';
    docNumberHint = prMatch[1].toUpperCase().replace(/[-_]/g, '/').replace(/^PR\/(\d{2})\/(\d{2})\/(\d+)$/, 'PR/$1-$2/$3');
  } else if (piMatch) {
    docTypeHint = 'PROFORMA_INVOICE';
    docNumberHint = piMatch[1].toUpperCase().replace(/[-_]/g, '/');
  } else if (invMatch) {
    docTypeHint = 'TAX_INVOICE';
    const rawInv = invMatch[1].toUpperCase().replace(/[-_]/g, '/');
    docNumberHint = /^S\d+$/i.test(rawInv) ? `AEPL/2627/${rawInv}` : rawInv;
  } else if (/tax\s*invoice/i.test(pool)) {
    docTypeHint = 'TAX_INVOICE';
  } else if (/proforma/i.test(pool)) {
    docTypeHint = 'PROFORMA_INVOICE';
  } else if (/order\s*acceptance|\bOA\b/i.test(pool)) {
    docTypeHint = 'ORDER_ACCEPTANCE';
  }

  // Filename convention: S0177_-_Ms._Sigma_Electric_MFG_Corp_Pvt._Ltd..pdf or PR-26-27-0124-ITM_Undercarriage...pdf
  const cleanedName = fileName.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const dashSplit = cleanedName.match(/^(?:PR[-/\s]\d{2}[-/\s]\d{2}[-/\s]\d+|PI[-/\s]\d{4}[-/\s]\d+|AEPL[-/\s]\d{4}[-/\s]S\d+|S0?\d{3,5})\s*[-–]+\s*(.+)$/i);
  if (dashSplit && dashSplit[1]) {
    companyHint = dashSplit[1].replace(/\.+$/, '').replace(/\s+/g, ' ').trim();
  }

  return { docTypeHint, docNumberHint, companyHint };
}

export class OldErpDocSyncService {
  public static looksLikeOldErpPdfName(filename?: string, subject?: string): boolean {
    const f = String(filename || '').toLowerCase();
    if (!f.endsWith('.pdf')) return false;
    // Exclude standard company brochures & Dingli vendor quotes
    if (/aepl[\s_-]*brochure|introduction[\s_-]*letter|stakon|dingli|master[\s_-]*catalog|warranty/i.test(f)) {
      return false;
    }
    const pool = `${filename || ''} ${subject || ''}`;
    return /(?:^|[\s_\-\/])(PR[-_/]\d{2}|PI[-_/]\d{4}|AEPL[-_/]\d{4}[-_/]S?\d+|S0\d{3,4}|order\s*acceptance|proforma\s*invoice|tax\s*invoice|O\.?A\.?\s*No)(?:$|[\s_\-\/\.])/i.test(pool);
  }

  public static async parseOldErpPdfBuffer(
    buffer: Buffer,
    opts: { fileName: string; emailSubject?: string; emailTo?: string[]; emailFrom?: string }
  ): Promise<OldErpParsedDocument> {
    const text = await extractTextOrderedFromPdf(buffer);
    const isScannedPdf = text.replace(/\s+/g, '').length < 40;
    const hints = parseHintFromFilenameOrSubject(opts.fileName, opts.emailSubject);

    const headerText = text.slice(0, 700);
    let docType: OldErpDocType = hints.docTypeHint || 'ORDER_ACCEPTANCE';
    if (hints.docTypeHint) {
      docType = hints.docTypeHint;
    } else if (/\bPROFORMA\s*INVOICE\b|\bPI\s*No\b/i.test(headerText)) {
      docType = 'PROFORMA_INVOICE';
    } else if (/\bORDER\s*ACCEPTANCE\b|\bO\.A\.\s*No\b/i.test(headerText)) {
      docType = 'ORDER_ACCEPTANCE';
    } else if (/\bTAX\s*INVOICE\b/i.test(headerText) || /\bIRN\s*No\b|\bAck\s*No\b/i.test(text)) {
      docType = 'TAX_INVOICE';
    }

    // Document Number
    let docNumber = hints.docNumberHint || '';
    const oaNumMatch = text.match(/O\.A\.\s*No\.?\s*[:\-]?\s*([A-Z0-9\/_-]{4,30})/i);
    const piNumMatch = text.match(/PI\s*No\.?\s*[:\-]?\s*([A-Z0-9\/_-]{4,30})/i);
    const invNumMatch = text.match(/Invoice\s*No\.?\s*[:\-]?\s*([A-Z0-9\/_-]{4,30})/i);
    if (docType === 'ORDER_ACCEPTANCE' && oaNumMatch) docNumber = oaNumMatch[1].trim();
    else if (docType === 'PROFORMA_INVOICE' && piNumMatch) docNumber = piNumMatch[1].trim();
    else if (docType === 'TAX_INVOICE' && invNumMatch) docNumber = invNumMatch[1].trim();
    // Belt-and-suspenders: never classify a PR/ Order Acceptance number as TAX_INVOICE
    if (/^PR[\/_-]\d{2}[\/_-]\d{2}[\/_-]\d+/i.test(docNumber) && /\bORDER\s*ACCEPTANCE\b|\bO\.A\.\s*No\b/i.test(headerText)) {
      docType = 'ORDER_ACCEPTANCE';
    }

    // Dates
    const oaDateMatch = text.match(/(?:O\.A\.\s*Date|Invoice\s*Date|Dated?)\s*[:\-]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i);
    const piDateMatch = text.match(/PI\s*No[\s\S]{0,60}?Date\s*[:\-]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i);
    const docDate = normalizeDateYmd(piDateMatch?.[1] || oaDateMatch?.[1]) || new Date().toISOString().slice(0, 10);

    // PO Number & PO Date (PDF body first, then fallback to email subject e.g. "Re: Purchase Order 7100019343")
    let poNumber = '';
    const poInline = text.match(/(?:PO\s*No\.?|Buyer'?s\s*Order\s*No\.?)\s*[:\-]?\s*([A-Z0-9\/_-]{3,40})/i);
    if (poInline && !/^Date$/i.test(poInline[1])) {
      poNumber = poInline[1].trim();
    } else {
      // Sometimes "PO No:" label and value ("ITM/PO/26-27/222") sit on nearby lines due to 2-column layout
      const poLineMatch = text.match(/\b([A-Z0-9]{2,10}[\/-]PO[\/-][A-Z0-9\/-]{2,20}|\d{5,12}-OS)\b/i);
      if (poLineMatch) poNumber = poLineMatch[1].trim();
    }
    if (!poNumber && opts.emailSubject) {
      const subjPoMatch = opts.emailSubject.match(/(?:Purchase\s*Order|P\.?O\.?\s*(?:No\.?|Number|#|:)?)\s*[:\-#]?\s*([A-Z0-9][A-Z0-9\/_-]{3,35})/i);
      if (subjPoMatch && /\d/.test(subjPoMatch[1])) {
        poNumber = subjPoMatch[1].trim();
      }
    }
    const poDateMatch = text.match(/PO\s*Date\s*[:\-]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i) ||
      text.match(/PO\s*No[\s\S]{0,160}?Date\s*[:\-]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i);
    const poDate = normalizeDateYmd(poDateMatch?.[1]) || '';

    // Customer GST & PAN (excluding Aguatech own GST/PAN)
    const allGsts = text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]\b/g) || [];
    const customerGst = allGsts.find((g) => g.toUpperCase() !== AGUATECH_GST) || '';
    const allPans = text.match(/\b[A-Z]{5}\d{4}[A-Z]\b/g) || [];
    const customerPan = allPans.find((p) => p.toUpperCase() !== AGUATECH_PAN) || (customerGst ? customerGst.slice(2, 12) : '');

    // Customer Company Name
    let customerCompany = '';
    const msMatches = text.match(/\bM\/s\.?\s*[A-Za-z0-9 &.,()\/-]{3,75}/gi) || [];
    for (const rawMs of msMatches) {
      const cleaned = rawMs
        .replace(/\bM\/s\.?\s*[A-Za-z0-9 &.,()\/-]+$/i, (m) => {
          // If the line repeated Bill To & Ship To side-by-side ("M/s. ITM... M/s. ITM..."), keep first occurrence
          const idxSecond = m.indexOf('M/s', 4);
          return idxSecond > 0 ? m.slice(0, idxSecond).trim() : m;
        })
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned && !/aguatech/i.test(cleaned)) {
        customerCompany = cleaned;
        break;
      }
    }
    if (!customerCompany && hints.companyHint) {
      customerCompany = hints.companyHint;
    }

    // Contact Person & Phone
    let contactPerson = '';
    const contactLine = text.match(/\b(Mr\.|Mrs\.|Ms\.|Shri)\s+[A-Z][a-zA-Z .]{2,40}/);
    if (contactLine && !/aguatech/i.test(contactLine[0])) {
      contactPerson = contactLine[0]
        .replace(/\s*Contact\s*(?:Person|No\.?|Number)?\s*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
    } else {
      const cpLabel = text.match(/Contact\s*Person\s*[:\-]?\s*([A-Z][a-zA-Z .]{2,40})/i);
      if (cpLabel && !/^(Contact|Bill|Ship|PAN|GST)/i.test(cpLabel[1])) {
        contactPerson = cpLabel[1]
          .replace(/\s*Contact\s*(?:Person|No\.?|Number)?\s*$/i, '')
          .replace(/\s+/g, ' ')
          .trim();
      }
    }

    const ownPhones = new Set(['7030914655', '7030914656', '7030914657', '7030914650', '7030914350', '7030914659']);
    const poDigits = poNumber.replace(/\D/g, '');
    let contactPhone = '';
    const labeledPhone = text.match(/(?:Contact\s*(?:No\.?|Number)|Mob(?:ile)?\s*(?:No\.?)?|Phone\s*(?:No\.?)?|Tel\.?)\s*[:\-]?\s*(?:\+91[\s-]?)?([6-9]\d{9})\b/i);
    if (labeledPhone && !ownPhones.has(labeledPhone[1]) && labeledPhone[1] !== poDigits) {
      contactPhone = labeledPhone[1];
    } else {
      const phones = text.match(/\b[6-9]\d{9}\b/g) || [];
      for (const ph of phones) {
        if (!ownPhones.has(ph) && ph !== poDigits) {
          contactPhone = ph;
          break;
        }
      }
    }

    // Address lines
    const addrLines = text
      .split(/\r?\n/)
      .filter((l) => /\b(Plot|Shed|Gate|MIDC|Ind\.?\s*Park|Road|Sector|Tal|Dist|Pune|Mumbai|Nashik|Aurangabad|Chakan|Sanaswadi|Bhamboli|Khed|4\d{5})\b/i.test(l) && !/aguatech|Sarmane|Wagholi|ICICI|Vimannagar/i.test(l))
      .map((l) => l.trim());
    const uniqueAddrLines = Array.from(new Set(addrLines));
    const billingAddress = uniqueAddrLines.slice(0, 3).join(', ');
    const shippingAddress = billingAddress;

    // Amounts & Taxes
    const subTotalMatch =
      text.match(/Sub\s*Total\s*(?:\(\s*Rs\.?\s*\))?\s*[:\-]?\s*([0-9,]+\.\d{2})/i) ||
      text.match(/Basic\s*Amount\s*[:\-]?\s*([0-9,]+\.\d{2})/i) ||
      text.match(/\bTotal\s*[:\-]?\s*([0-9,]+\.\d{2})/i);
    const grandMatch = text.match(/(?:Grand\s*Total|Gross\s*Amount)\s*[:\-]?\s*([0-9,]+\.\d{2})/i);
    const cgstMatch =
      text.match(/CGST(?:\s*Amount)?\s+\d+(?:\.\d+)?%?\s+([0-9,]+\.\d{2})/i) ||
      text.match(/CGST(?:\s*Amount)?\s*[:\-]?\s*([0-9,]+\.\d{2})(?!\s*%)/i);
    const sgstMatch =
      text.match(/SGST(?:\s*Amount)?\s+\d+(?:\.\d+)?%?\s+([0-9,]+\.\d{2})/i) ||
      text.match(/SGST(?:\s*Amount)?\s*[:\-]?\s*([0-9,]+\.\d{2})(?!\s*%)/i);
    const igstMatch =
      text.match(/IGST(?:\s*Amount)?\s+\d+(?:\.\d+)?%?\s+([0-9,]+\.\d{2})/i) ||
      text.match(/IGST(?:\s*Amount)?\s*[:\-]?\s*([0-9,]+\.\d{2})(?!\s*%)/i);
    const advMatch = text.match(/ADVANCE\s*(?:RECEIVED|PAYMENT)(?:\(\s*Rs\.?\s*\))?\s*[:\-]?\s*([0-9,]+\.\d{2})/i) ||
      text.match(/([0-9,]+\.\d{2})\s*\([^)]*advance[^)]*\)/i);

    // Line items extraction (supports Old ERP code + optional Model No + HSN + Qty + Rate + Total)
    const lineItems: OldErpLineItem[] = [];
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i].trim();
      const erpRowMatch = l.match(/^(?:(\d+)\s+)?([A-Z]{2,6}-[A-Z0-9-]+)(?:\s+([A-Za-z0-9 .-]{1,25}?))?\s+(\d{6,8})\s+([0-9]+(?:\.[0-9]+)?)\s+([0-9,]+\.\d{2})\s+([0-9,]+\.\d{2})(?:\s+.*)?$/);
      if (erpRowMatch) {
        const nextDesc = (lines[i + 1] || '').trim();
        const code = erpRowMatch[2];
        const model = (erpRowMatch[3] || '').trim();
        const hsn = erpRowMatch[4];
        const qty = parseFloat(erpRowMatch[5]) || 1;
        const unitRate = parseMoney(erpRowMatch[6]);
        const totalValue = parseMoney(erpRowMatch[7]);
        const title = nextDesc && !/^(?:\d+\s+)?[A-Z]{2,6}-/.test(nextDesc) ? nextDesc : code;
        lineItems.push({
          itemCode: code,
          hsnCode: hsn,
          qty,
          unitRate,
          totalValue,
          description: model ? `${title} (${model})` : title
        });
      }
    }

    const lineSum = lineItems.reduce((s, it) => s + it.totalValue, 0);
    const subTotal = parseMoney(subTotalMatch?.[1]) || lineSum;
    let cgstAmount = parseMoney(cgstMatch?.[1]);
    let sgstAmount = parseMoney(sgstMatch?.[1]);
    let igstAmount = parseMoney(igstMatch?.[1]);
    // Avoid picking tax rate "9.00" when line is "CGST 9.00" without amount right on that line
    if (cgstAmount === 9 && subTotal > 1000) {
      const taxNums = Array.from(text.matchAll(/\b([0-9]{1,3}(?:,?[0-9]{3})*\.\d{2})\b/g)).map((m) => parseMoney(m[1]));
      const expected9 = Math.round(subTotal * 0.09 * 100) / 100;
      const foundExact = taxNums.find((v) => Math.abs(v - expected9) <= 2);
      if (foundExact) cgstAmount = foundExact;
    }
    if (sgstAmount === 9 && subTotal > 1000) {
      const taxNums = Array.from(text.matchAll(/\b([0-9]{1,3}(?:,?[0-9]{3})*\.\d{2})\b/g)).map((m) => parseMoney(m[1]));
      const expected9 = Math.round(subTotal * 0.09 * 100) / 100;
      const foundExact = taxNums.find((v) => Math.abs(v - expected9) <= 2);
      if (foundExact) sgstAmount = foundExact;
    }
    if (igstAmount === 18 && subTotal > 1000) {
      const taxNums = Array.from(text.matchAll(/\b([0-9]{1,3}(?:,?[0-9]{3})*\.\d{2})\b/g)).map((m) => parseMoney(m[1]));
      const expected18 = Math.round(subTotal * 0.18 * 100) / 100;
      const foundExact = taxNums.find((v) => Math.abs(v - expected18) <= 2);
      if (foundExact) igstAmount = foundExact;
    }

    const parsedGrand = parseMoney(grandMatch?.[1]);
    const grandTotal = parsedGrand || (subTotal > 0 ? Math.round((subTotal + cgstAmount + sgstAmount + igstAmount) * 100) / 100 : 0);
    const advanceReceived = parseMoney(advMatch?.[1]);
    const balanceAmount = grandTotal > 0 ? Math.max(0, Math.round((grandTotal - advanceReceived) * 100) / 100) : 0;

    // Payment Terms & Delivery
    const payMatch = text.match(/PAYMENT\s*TERMS\s*[:\-]\s*([^\n]+)/i) ||
      text.match(/Terms\s*of\s*Payment\s*[:\-]?\s*([^\n]+)/i) ||
      text.match(/Terms\s*of\s*Payment[\s\S]{0,120}?(\d+%[^;\n]{5,90})/i);
    const paymentTerms = payMatch ? payMatch[1].trim() : '';
    const deliveryMatch = text.match(/Delivery\s*[:\-]\s*([^\n]{3,80})/i);
    const deliveryTerms = deliveryMatch ? deliveryMatch[1].trim() : '';

    // E-Invoice & Logistics fields (Tax Invoices)
    const irnMatch = text.match(/IRN\s*No\.?\s*[:\-]?\s*([a-f0-9]{32,80})/i);
    const ackMatch = text.match(/Ack\s*No\.?\s*[:\-]?\s*([0-9]{8,25})/i);
    const ackDateMatch = text.match(/Ack\s*Date\s*[:\-]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i);
    const ewayMatch = text.match(/E-?way\s*Bill\s*No\.?(?:\s*&\s*Date)?\s*[:\-]?\s*([A-Z0-9-]{8,25})/i);
    const vehMatch = text.match(/Vehicle\s*No\.?\s*[:\-]?\s*([A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4})/i);
    const lrMatch = text.match(/LR\s*No\.?\s*[:\-]?\s*([A-Z0-9\/-]{3,25})/i);
    const transMatch = text.match(/Transporter\s*Name\s*[:\-]?\s*([A-Za-z0-9 &.,-]{3,40})/i);

    return {
      docType,
      docNumber,
      docDate,
      poNumber,
      poDate,
      customerCompany,
      customerGst,
      customerPan,
      contactPerson,
      contactPhone,
      billingAddress,
      shippingAddress,
      subTotal,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal,
      advanceReceived,
      balanceAmount,
      paymentTerms,
      deliveryTerms,
      irnNumber: irnMatch?.[1] || '',
      ackNumber: ackMatch?.[1] || '',
      ackDate: normalizeDateYmd(ackDateMatch?.[1]) || '',
      eWayBillNumber: ewayMatch?.[1] || '',
      transporterName: transMatch && !/^Transporter/i.test(transMatch[1]) ? transMatch[1].trim() : '',
      vehicleNumber: vehMatch?.[1] || '',
      lrNumber: lrMatch && !/^Vehicle/i.test(lrMatch[1]) ? lrMatch[1].trim() : '',
      lineItems,
      isScannedPdf,
      rawTextPreview: text.slice(0, 2500)
    };
  }

  public static async matchToFlowErpEntities(
    parsed: OldErpParsedDocument,
    emailTo?: string[]
  ): Promise<OldErpSyncQueueItem['match']> {
    const [customers, quotes, orders] = await Promise.all([
      prisma.customerMaster.findMany({ select: { id: true, companyName: true, gstin: true, email: true } }),
      prisma.quotation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 250,
        select: { id: true, quotationNumber: true, customerId: true, customerCompany: true, customerName: true, customerEmail: true, customerGst: true, grandTotal: true, status: true }
      }),
      prisma.salesOrder.findMany({
        orderBy: { orderDate: 'desc' },
        take: 250,
        select: { id: true, orderNumber: true, quotationId: true, customerId: true, customerCompany: true, customerName: true, customerPoNumber: true, totalAmount: true }
      })
    ]);

    const normComp = normalizeCompanyName(parsed.customerCompany);
    const normPo = normalizeRef(parsed.poNumber);
    const normDoc = normalizeRef(parsed.docNumber);
    const gstUp = (parsed.customerGst || '').trim().toUpperCase();
    const emailLowers = (emailTo || []).map((e) => e.trim().toLowerCase()).filter(Boolean);

    // 1. Match Sales Order by PO Number or Order Number
    let matchedOrder = orders.find((o) =>
      (normPo && o.customerPoNumber && normalizeRef(o.customerPoNumber) === normPo) ||
      (normDoc && parsed.docType === 'ORDER_ACCEPTANCE' && normalizeRef(o.orderNumber) === normDoc)
    );

    // 2. Match Customer by GSTIN, Company Name, or Email
    let matchedCust = customers.find((c) => gstUp && (c.gstin || '').trim().toUpperCase() === gstUp) ||
      customers.find((c) => normComp && normalizeCompanyName(c.companyName) && (
        normalizeCompanyName(c.companyName) === normComp ||
        (normComp.length >= 6 && (normalizeCompanyName(c.companyName).includes(normComp) || normComp.includes(normalizeCompanyName(c.companyName))))
      )) ||
      customers.find((c) => c.email && emailLowers.includes(c.email.trim().toLowerCase()));

    if (!matchedOrder && matchedCust && parsed.grandTotal > 0) {
      matchedOrder = orders.find((o) =>
        o.customerId === matchedCust!.id &&
        Math.abs((o.totalAmount || 0) - parsed.grandTotal) <= Math.max(5000, parsed.grandTotal * 0.15)
      );
    }

    // 3. Match Quotation by linked SO, OR by strict value match (never blindly pick newest open quote for scanned/zero-value/PO-less docs!)
    let matchedQuote = matchedOrder?.quotationId
      ? quotes.find((q) => q.id === matchedOrder!.quotationId)
      : undefined;

    const allowQuoteAutoSuggest = !parsed.isScannedPdf && parsed.grandTotal > 0;
    if (!matchedQuote && allowQuoteAutoSuggest) {
      const candQuotes = quotes.filter((q) => {
        if (matchedCust && q.customerId === matchedCust.id) return true;
        if (gstUp && (q.customerGst || '').trim().toUpperCase() === gstUp) return true;
        const qComp = normalizeCompanyName(q.customerCompany || q.customerName);
        if (normComp && qComp && (qComp === normComp || (normComp.length >= 6 && (qComp.includes(normComp) || normComp.includes(qComp))))) return true;
        if (q.customerEmail && emailLowers.includes(q.customerEmail.trim().toLowerCase())) return true;
        return false;
      });
      if (candQuotes.length > 0) {
        const best = candQuotes.sort((a, b) => Math.abs((a.grandTotal || 0) - parsed.grandTotal) - Math.abs((b.grandTotal || 0) - parsed.grandTotal))[0];
        const bestClose = Number(best.grandTotal || 0) > 0 &&
          Math.abs(Number(best.grandTotal) - parsed.grandTotal) <= Math.max(5000, parsed.grandTotal * 0.20);
        // For TAX_INVOICE, never pre-select an open quotation unless its value actually matches
        if (parsed.docType !== 'TAX_INVOICE' || bestClose) {
          matchedQuote = bestClose ? best : (parsed.docType === 'ORDER_ACCEPTANCE' || parsed.docType === 'PROFORMA_INVOICE' ? best : undefined);
        }
      }
    }

    const quoteValueClose = Boolean(
      matchedQuote &&
      parsed.grandTotal > 0 &&
      Number(matchedQuote.grandTotal || 0) > 0 &&
      Math.abs(Number(matchedQuote.grandTotal) - parsed.grandTotal) <= Math.max(5000, parsed.grandTotal * 0.20)
    );
    const quoteSameGstOrCust = Boolean(
      matchedQuote &&
      gstUp &&
      (((matchedQuote.customerGst || '').trim().toUpperCase() === gstUp) || (matchedCust && matchedQuote.customerId === matchedCust.id))
    );

    const confidence: 'HIGH' | 'MEDIUM' | 'LOW' =
      (matchedOrder && normPo && normalizeRef(matchedOrder.customerPoNumber) === normPo) ||
      (matchedOrder && normDoc && parsed.docType === 'ORDER_ACCEPTANCE' && normalizeRef(matchedOrder.orderNumber) === normDoc) ||
      (quoteSameGstOrCust && quoteValueClose)
        ? 'HIGH'
        : (matchedOrder || matchedQuote)
          ? 'MEDIUM'
          : 'LOW';

    const reasons: string[] = [];
    if (matchedOrder && normPo && normalizeRef(matchedOrder.customerPoNumber) === normPo) reasons.push(`PO matched ${matchedOrder.orderNumber}`);
    else if (matchedOrder) reasons.push(`Customer Order ${matchedOrder.orderNumber}`);
    if (matchedQuote) reasons.push(`Quote ${matchedQuote.quotationNumber}`);
    if (matchedCust) reasons.push(`Customer ${matchedCust.companyName}`);
    if (parsed.isScannedPdf && !matchedOrder) reasons.push('Scanned PDF — no Order/Quote auto-selected (select manually after verifying PDF)');
    else if (parsed.isScannedPdf) reasons.push('Scanned PDF (verify Invoice No/Total)');

    return {
      suggestedCustomerId: matchedCust?.id || matchedOrder?.customerId || matchedQuote?.customerId || undefined,
      suggestedQuotationId: matchedQuote?.id || undefined,
      suggestedQuotationNumber: matchedQuote?.quotationNumber || undefined,
      suggestedSalesOrderId: matchedOrder?.id || undefined,
      suggestedOrderNumber: matchedOrder?.orderNumber || undefined,
      confidence,
      reason: reasons.join(' • ') || 'No automatic FlowERP match — pick Customer / Quote below'
    };
  }

  public static async loadQueue(): Promise<OldErpSyncQueueItem[]> {
    try {
      const cfg = await prisma.systemConfig.findUnique({ where: { key: QUEUE_KEY } });
      if (cfg?.value) {
        const parsed = JSON.parse(cfg.value);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { }
    return [];
  }

  private static async saveQueue(items: OldErpSyncQueueItem[]): Promise<void> {
    const trimmed = items.slice(0, 120);
    await prisma.systemConfig.upsert({
      where: { key: QUEUE_KEY },
      update: { value: JSON.stringify(trimmed) },
      create: {
        key: QUEUE_KEY,
        value: JSON.stringify(trimmed),
        description: 'Pending & applied Old ERP PDF documents (OA / PI / Tax Invoices)'
      }
    });
  }

  private static async savePdfBlob(id: string, buffer: Buffer): Promise<boolean> {
    if (!buffer || buffer.length === 0 || buffer.length > 3.5 * 1024 * 1024) return false;
    try {
      await prisma.systemConfig.upsert({
        where: { key: `${PDF_KEY_PREFIX}${id}` },
        update: { value: buffer.toString('base64') },
        create: {
          key: `${PDF_KEY_PREFIX}${id}`,
          value: buffer.toString('base64'),
          description: 'Archived Old ERP PDF Attachment'
        }
      });
      return true;
    } catch {
      return false;
    }
  }

  public static async getPdfBlob(id: string): Promise<Buffer | null> {
    try {
      const row = await prisma.systemConfig.findUnique({ where: { key: `${PDF_KEY_PREFIX}${id}` } });
      if (row?.value) return Buffer.from(row.value, 'base64');
    } catch { }
    return null;
  }

  public static async ingestPdfDocument(params: {
    buffer: Buffer;
    fileName: string;
    sourceType: 'MANUAL_UPLOAD' | 'EMAIL_WATCHER';
    sourceMailbox?: string;
    emailSubject?: string;
    emailMessageId?: string;
    emailFrom?: string;
    emailTo?: string[];
    emailDate?: string;
  }): Promise<{ item: OldErpSyncQueueItem; deduplicated: boolean; autoApplied: boolean }> {
    const parsed = await this.parseOldErpPdfBuffer(params.buffer, {
      fileName: params.fileName,
      emailSubject: params.emailSubject,
      emailTo: params.emailTo,
      emailFrom: params.emailFrom
    });

    const queue = await this.loadQueue();
    const normMsgId = (params.emailMessageId || '').trim().toLowerCase();
    const normDoc = normalizeRef(parsed.docNumber);

    const existingDup = queue.find((it) => {
      if (normMsgId && (it.emailMessageId || '').trim().toLowerCase() === normMsgId && it.fileName === params.fileName) {
        return true;
      }
      if (
        normDoc.length >= 4 &&
        it.status !== 'DISMISSED' &&
        it.parsed.docType === parsed.docType &&
        normalizeRef(it.parsed.docNumber) === normDoc
      ) {
        return true;
      }
      return false;
    });

    if (existingDup) {
      return { item: existingDup, deduplicated: true, autoApplied: Boolean(existingDup.autoApplied) };
    }

    const match = await this.matchToFlowErpEntities(parsed, params.emailTo);
    const id = `old-erp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const hasPdfStored = await this.savePdfBlob(id, params.buffer);
    const nowIso = new Date().toISOString();

    const item: OldErpSyncQueueItem = {
      id,
      status: 'PENDING_REVIEW',
      sourceType: params.sourceType,
      sourceMailbox: params.sourceMailbox,
      emailSubject: params.emailSubject,
      emailMessageId: normMsgId || undefined,
      emailFrom: params.emailFrom,
      emailTo: params.emailTo,
      emailDate: params.emailDate,
      fileName: params.fileName,
      fileSize: params.buffer.length,
      hasPdfStored,
      autoApplied: false,
      parsed,
      match,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    queue.unshift(item);
    await this.saveQueue(queue);

    // Safe auto-apply ONLY for digital PR (Order Acceptance) / PI (Proforma Invoice) with HIGH Quotation/Order match
    const canAutoApply =
      !parsed.isScannedPdf &&
      (parsed.docType === 'ORDER_ACCEPTANCE' || parsed.docType === 'PROFORMA_INVOICE') &&
      Boolean(parsed.docNumber && parsed.docNumber.trim().length >= 4) &&
      parsed.grandTotal > 0 &&
      match.confidence === 'HIGH' &&
      Boolean(match.suggestedQuotationId || match.suggestedSalesOrderId);

    if (canAutoApply) {
      try {
        const applied = await this.applySyncItem(id, {
          customerId: match.suggestedCustomerId,
          quotationId: match.suggestedQuotationId,
          salesOrderId: match.suggestedSalesOrderId,
          confirmCreateSalesOrder: true
        });
        const updatedItem: OldErpSyncQueueItem = {
          ...applied.item,
          autoApplied: true
        };
        const latestQueue = await this.loadQueue();
        const qIdx = latestQueue.findIndex((q) => q.id === id);
        if (qIdx >= 0) {
          latestQueue[qIdx] = updatedItem;
          await this.saveQueue(latestQueue);
        }
        return { item: updatedItem, deduplicated: false, autoApplied: true };
      } catch (err: any) {
        console.warn(`⚠️ [OldErpSync] Auto-apply failed for ${parsed.docNumber}, keeping in PENDING_REVIEW:`, err?.message);
      }
    }

    return { item, deduplicated: false, autoApplied: false };
  }

  public static async dismissItem(id: string): Promise<void> {
    const queue = await this.loadQueue();
    const idx = queue.findIndex((it) => it.id === id);
    if (idx < 0) throw new Error('Sync queue item not found.');
    queue[idx] = { ...queue[idx], status: 'DISMISSED', updatedAt: new Date().toISOString() };
    await this.saveQueue(queue);
    await prisma.systemConfig.deleteMany({ where: { key: `${PDF_KEY_PREFIX}${id}` } }).catch(() => { });
  }

  public static async applySyncItem(
    id: string,
    overrides: Partial<OldErpParsedDocument> & {
      quotationId?: string;
      salesOrderId?: string;
      customerId?: string;
      isPartialDispatch?: boolean;
      dispatchedQty?: number;
      paymentStatus?: 'UNPAID' | 'PARTIAL' | 'PAID';
      confirmCreateSalesOrder?: boolean;
      notes?: string;
    }
  ): Promise<{ item: OldErpSyncQueueItem; message: string; salesOrder?: any; invoice?: any }> {
    const queue = await this.loadQueue();
    const idx = queue.findIndex((it) => it.id === id);
    if (idx < 0) throw new Error('Old ERP sync item not found.');

    const queueItem = { ...queue[idx] };
    const doc: OldErpParsedDocument = {
      ...queueItem.parsed,
      ...Object.fromEntries(Object.entries(overrides).filter(([k, v]) => v !== undefined && k in queueItem.parsed))
    } as OldErpParsedDocument;

    const targetQuotationId = overrides.quotationId !== undefined ? overrides.quotationId : queueItem.match.suggestedQuotationId;
    const targetSalesOrderId = overrides.salesOrderId !== undefined ? overrides.salesOrderId : queueItem.match.suggestedSalesOrderId;
    let targetCustomerId = overrides.customerId !== undefined ? overrides.customerId : queueItem.match.suggestedCustomerId;

    // Ensure or create CustomerMaster if missing
    if (!targetCustomerId && doc.customerCompany) {
      const existingCust = await prisma.customerMaster.findFirst({
        where: {
          OR: [
            ...(doc.customerGst ? [{ gstin: doc.customerGst }] : []),
            { companyName: doc.customerCompany }
          ]
        }
      });
      if (existingCust) {
        targetCustomerId = existingCust.id;
      } else {
        const count = await prisma.customerMaster.count();
        const createdCust = await prisma.customerMaster.create({
          data: {
            customerCode: `CUST-${String(count + 1).padStart(3, '0')}`,
            companyName: doc.customerCompany.replace(/^M\/s\.?\s*/i, '').trim(),
            contactPerson: doc.contactPerson || doc.customerCompany.replace(/^M\/s\.?\s*/i, '').trim(),
            phone: doc.contactPhone || 'N/A',
            gstin: doc.customerGst || undefined,
            pan: doc.customerPan || undefined,
            billingAddress: doc.billingAddress || 'Pune, Maharashtra',
            city: 'Pune',
            state: 'Maharashtra',
            stateCode: doc.customerGst ? doc.customerGst.slice(0, 2) : '27',
            paymentTerms: doc.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI'
          }
        });
        targetCustomerId = createdCust.id;
      }
    }

    const cleanCompany = (doc.customerCompany || 'Valued Client').replace(/^M\/s\.?\s*/i, '').trim();
    const docDateObj = doc.docDate && /^\d{4}-\d{2}-\d{2}$/.test(doc.docDate) ? new Date(`${doc.docDate}T00:00:00Z`) : new Date();
    const poDateObj = doc.poDate && /^\d{4}-\d{2}-\d{2}$/.test(doc.poDate) ? new Date(`${doc.poDate}T00:00:00Z`) : docDateObj;

    let linkedOrder: any = targetSalesOrderId
      ? await prisma.salesOrder.findUnique({ where: { id: targetSalesOrderId }, include: { quotation: { include: { items: true } }, customer: true } })
      : null;

    if (!linkedOrder && targetQuotationId) {
      linkedOrder = await prisma.salesOrder.findFirst({
        where: { quotationId: targetQuotationId },
        include: { quotation: { include: { items: true } }, customer: true }
      });
    }

    let linkedQuotation: any = targetQuotationId
      ? await prisma.quotation.findUnique({ where: { id: targetQuotationId }, include: { items: true } })
      : null;

    // Helper: create a SalesOrder if not yet present
    const ensureSalesOrder = async (preferredOrderNumber?: string) => {
      if (linkedOrder) return linkedOrder;

      // Safety guard: never silently create a new Sales Order (or mark an open quotation ACCEPTED)
      // from a scanned PDF, zero-value doc, or Tax Invoice without explicit user confirmation.
      const needsExplicitConfirm = doc.isScannedPdf || doc.docType === 'TAX_INVOICE' || Number(doc.grandTotal || 0) <= 0;
      if (needsExplicitConfirm && overrides.confirmCreateSalesOrder !== true) {
        const quoteHint = linkedQuotation ? ` and mark Quotation ${linkedQuotation.quotationNumber} as ACCEPTED` : '';
        throw new Error(
          `No existing Sales Order is linked to ${doc.docNumber || queueItem.fileName}. ` +
          `Creating a NEW Sales Order${quoteHint} from a ${doc.isScannedPdf ? 'scanned PDF' : doc.docType === 'TAX_INVOICE' ? 'Tax Invoice' : 'zero-value document'} requires explicit confirmation. ` +
          `Select the matching Sales Order, or confirm creation explicitly.`
        );
      }

      const soCount = await prisma.salesOrder.count();
      let candidateOrderNo = (preferredOrderNumber || '').trim() || `AG/SO/2026-27/${String(soCount + 1).padStart(3, '0')}`;
      const clash = await prisma.salesOrder.findUnique({ where: { orderNumber: candidateOrderNo } });
      if (clash) {
        candidateOrderNo = `${candidateOrderNo}-${String(soCount + 1)}`;
      }

      const total = doc.grandTotal > 0 ? doc.grandTotal : (linkedQuotation?.grandTotal || 0);
      const advance = doc.advanceReceived > 0 ? doc.advanceReceived : 0;
      const balance = Math.max(0, total - advance);

      const meta: Record<string, any> = {
        billingAddress: doc.billingAddress || linkedQuotation?.customerAddress || '',
        shippingAddress: doc.shippingAddress || doc.billingAddress || '',
        customerGst: doc.customerGst || linkedQuotation?.customerGst || '',
        panNo: doc.customerPan || '',
        equipmentDescription: doc.lineItems?.[0]?.description || linkedQuotation?.items?.[0]?.description || cleanCompany,
        syncedFromOldErpId: queueItem.id
      };
      if (doc.docType === 'PROFORMA_INVOICE' && doc.docNumber) {
        meta.piNumber = doc.docNumber;
        meta.piDate = doc.docDate;
      }

      linkedOrder = await prisma.salesOrder.create({
        data: {
          orderNumber: candidateOrderNo,
          projectNumber: candidateOrderNo,
          quotationId: linkedQuotation?.id || undefined,
          customerId: targetCustomerId || linkedQuotation?.customerId || undefined,
          customerName: doc.contactPerson || linkedQuotation?.customerName || cleanCompany,
          customerCompany: cleanCompany || linkedQuotation?.customerCompany,
          customerPhone: doc.contactPhone || linkedQuotation?.customerPhone,
          customerPoNumber: doc.poNumber || `PO-${candidateOrderNo}`,
          customerPoDate: poDateObj,
          totalAmount: total,
          advanceReceived: advance,
          balanceAmount: balance,
          paymentTerms: doc.paymentTerms || linkedQuotation?.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI',
          deliveryTerms: doc.deliveryTerms || linkedQuotation?.deliveryTerms || 'Ex-Works Wagholi Pune',
          status: doc.docType === 'TAX_INVOICE' ? 'DISPATCHED' : 'CONFIRMED',
          orderDate: docDateObj,
          deliveryPromiseDate: new Date(docDateObj.getTime() + 21 * 86400000),
          specialInstructions: JSON.stringify(meta)
        },
        include: { quotation: { include: { items: true } }, customer: true }
      });

      if (linkedQuotation) {
        await prisma.quotation.update({
          where: { id: linkedQuotation.id },
          data: { status: 'ACCEPTED', ...(targetCustomerId ? { customerId: targetCustomerId } : {}) }
        }).catch(() => { });
        if (linkedQuotation.leadId) {
          await prisma.lead.update({ where: { id: linkedQuotation.leadId }, data: { pipelineStage: 'WON' } }).catch(() => { });
        }
      }

      const eqSummary = meta.equipmentDescription || 'Material Handling Equipment';
      const qtyTotal = Math.max(1, doc.lineItems.reduce((s, it) => s + (it.qty || 1), 0) || 1);
      await prisma.projectMaster.upsert({
        where: { projectNumber: candidateOrderNo },
        update: {
          customerName: cleanCompany,
          customerPoRef: doc.poNumber || candidateOrderNo,
          equipmentName: eqSummary,
          quantity: qtyTotal,
          poAmount: total
        },
        create: {
          projectNumber: candidateOrderNo,
          customerName: cleanCompany,
          customerPoRef: doc.poNumber || candidateOrderNo,
          equipmentName: eqSummary,
          quantity: qtyTotal,
          poAmount: total,
          manufacturingType: 'A',
          status: doc.docType === 'TAX_INVOICE' ? 'DISPATCHED' : 'UNDER_MFG'
        }
      }).catch(() => { });

      return linkedOrder;
    };

    let createdOrUpdatedInvoice: any = null;
    let summary = '';

    if (doc.docType === 'ORDER_ACCEPTANCE') {
      if (linkedOrder) {
        let meta: Record<string, any> = {};
        try { if (linkedOrder.specialInstructions) meta = JSON.parse(linkedOrder.specialInstructions); } catch { }
        if (doc.billingAddress) meta.billingAddress = doc.billingAddress;
        if (doc.shippingAddress) meta.shippingAddress = doc.shippingAddress;
        if (doc.customerGst) meta.customerGst = doc.customerGst;
        if (doc.customerPan) meta.panNo = doc.customerPan;
        meta.oldErpOaNumber = doc.docNumber;
        meta.oldErpOaPdfId = queueItem.id;

        const targetOrderNo = doc.docNumber && doc.docNumber.trim() ? doc.docNumber.trim() : linkedOrder.orderNumber;
        const dup = targetOrderNo !== linkedOrder.orderNumber
          ? await prisma.salesOrder.findFirst({ where: { orderNumber: targetOrderNo, id: { not: linkedOrder.id } } })
          : null;
        const finalOrderNo = dup ? linkedOrder.orderNumber : targetOrderNo;

        const nextTotal = doc.grandTotal > 0 ? doc.grandTotal : linkedOrder.totalAmount;
        const nextAdv = doc.advanceReceived > 0 ? doc.advanceReceived : linkedOrder.advanceReceived;
        linkedOrder = await prisma.salesOrder.update({
          where: { id: linkedOrder.id },
          data: {
            orderNumber: finalOrderNo,
            projectNumber: finalOrderNo,
            orderDate: docDateObj,
            customerPoNumber: doc.poNumber || linkedOrder.customerPoNumber,
            customerPoDate: poDateObj,
            paymentTerms: doc.paymentTerms || linkedOrder.paymentTerms,
            deliveryTerms: doc.deliveryTerms || linkedOrder.deliveryTerms,
            totalAmount: nextTotal,
            advanceReceived: nextAdv,
            balanceAmount: Math.max(0, nextTotal - nextAdv),
            specialInstructions: JSON.stringify(meta)
          }
        });
      } else {
        linkedOrder = await ensureSalesOrder(doc.docNumber);
      }
      await syncSalesOrderToKeyline(linkedOrder.id);
      summary = `Order Acceptance ${linkedOrder.orderNumber} synced${linkedQuotation ? ` (Quotation ${linkedQuotation.quotationNumber} marked ACCEPTED)` : ''} & Keyline MIS updated.`;
    } else if (doc.docType === 'PROFORMA_INVOICE') {
      linkedOrder = await ensureSalesOrder();
      let meta: Record<string, any> = {};
      try { if (linkedOrder.specialInstructions) meta = JSON.parse(linkedOrder.specialInstructions); } catch { }
      meta.piNumber = doc.docNumber || meta.piNumber;
      meta.piDate = doc.docDate || meta.piDate;
      meta.oldErpPiPdfId = queueItem.id;
      if (doc.paymentTerms) meta.paymentTermsSchedule = doc.paymentTerms;
      if (doc.customerGst) meta.customerGst = doc.customerGst;
      if (doc.billingAddress) meta.billingAddress = doc.billingAddress;
      if (doc.shippingAddress) meta.shippingAddress = doc.shippingAddress;

      const nextTotal = doc.grandTotal > 0 ? doc.grandTotal : linkedOrder.totalAmount;
      const nextAdv = doc.advanceReceived > 0 ? Math.max(doc.advanceReceived, Number(linkedOrder.advanceReceived || 0)) : linkedOrder.advanceReceived;
      linkedOrder = await prisma.salesOrder.update({
        where: { id: linkedOrder.id },
        data: {
          customerPoNumber: doc.poNumber || linkedOrder.customerPoNumber,
          customerPoDate: doc.poDate ? poDateObj : linkedOrder.customerPoDate,
          paymentTerms: doc.paymentTerms || linkedOrder.paymentTerms,
          totalAmount: nextTotal,
          advanceReceived: nextAdv,
          balanceAmount: Math.max(0, nextTotal - nextAdv),
          specialInstructions: JSON.stringify(meta)
        }
      });
      await syncSalesOrderToKeyline(linkedOrder.id);
      summary = `Proforma Invoice ${doc.docNumber} & Advance ₹${Number(nextAdv).toLocaleString('en-IN')} synced onto Sales Order ${linkedOrder.orderNumber} and Keyline MIS.`;
    } else {
      // TAX_INVOICE
      linkedOrder = await ensureSalesOrder();
      const invNumber = (doc.docNumber || `AEPL/2627/OLD-${Date.now().toString().slice(-4)}`).trim();
      const existingInv = await prisma.salesInvoice.findUnique({ where: { invoiceNumber: invNumber } });

      const taxable = doc.subTotal > 0 ? doc.subTotal : (doc.grandTotal > 0 ? Math.round((doc.grandTotal / 1.18) * 100) / 100 : linkedOrder.totalAmount / 1.18);
      const grand = doc.grandTotal > 0 ? doc.grandTotal : Math.round((taxable + doc.cgstAmount + doc.sgstAmount + doc.igstAmount) * 100) / 100;
      const adv = doc.advanceReceived > 0 ? doc.advanceReceived : Number(linkedOrder.advanceReceived || 0);
      const bal = Math.max(0, grand - adv);
      const payStatus = overrides.paymentStatus || (bal <= 1 ? 'PAID' : adv > 0 ? 'PARTIAL' : 'UNPAID');

      const invMeta: Record<string, any> = {
        __invMeta: true,
        paymentTerms: doc.paymentTerms || linkedOrder.paymentTerms,
        advanceReceived: adv,
        balanceAmount: bal,
        irnNumber: doc.irnNumber,
        ackNumber: doc.ackNumber,
        ackDate: doc.ackDate,
        equipmentDescription: doc.lineItems?.[0]?.description || '',
        oldErpInvoicePdfId: queueItem.id,
        remarks: overrides.notes || 'Synced from Old ERP Tax Invoice PDF'
      };

      if (existingInv) {
        createdOrUpdatedInvoice = await prisma.salesInvoice.update({
          where: { id: existingInv.id },
          data: {
            invoiceDate: docDateObj,
            customerGst: doc.customerGst || existingInv.customerGst,
            billingAddress: doc.billingAddress || existingInv.billingAddress,
            shippingAddress: doc.shippingAddress || existingInv.shippingAddress,
            eWayBillNumber: doc.eWayBillNumber || existingInv.eWayBillNumber,
            transporterName: doc.transporterName || existingInv.transporterName,
            vehicleNumber: doc.vehicleNumber || existingInv.vehicleNumber,
            lrNumber: doc.lrNumber || existingInv.lrNumber,
            taxableAmount: taxable,
            cgstAmount: doc.cgstAmount,
            sgstAmount: doc.sgstAmount,
            igstAmount: doc.igstAmount,
            grandTotal: grand,
            paymentStatus: payStatus,
            notes: JSON.stringify(invMeta)
          }
        });
      } else {
        createdOrUpdatedInvoice = await prisma.salesInvoice.create({
          data: {
            invoiceNumber: invNumber,
            salesOrderId: linkedOrder.id,
            invoiceDate: docDateObj,
            customerGst: doc.customerGst || undefined,
            billingAddress: doc.billingAddress || undefined,
            shippingAddress: doc.shippingAddress || undefined,
            eWayBillNumber: doc.eWayBillNumber || undefined,
            transporterName: doc.transporterName || 'Direct / Customer Scope',
            vehicleNumber: doc.vehicleNumber || undefined,
            lrNumber: doc.lrNumber || undefined,
            taxableAmount: taxable,
            cgstAmount: doc.cgstAmount,
            sgstAmount: doc.sgstAmount,
            igstAmount: doc.igstAmount,
            grandTotal: grand,
            paymentStatus: payStatus,
            notes: JSON.stringify(invMeta)
          }
        });
      }

      const nextStatus = overrides.isPartialDispatch ? 'PARTLY_DISPATCHED' : 'DISPATCHED';
      let orderMeta: Record<string, any> = {};
      try { if (linkedOrder.specialInstructions) orderMeta = JSON.parse(linkedOrder.specialInstructions); } catch { }
      orderMeta.misRemarks = `${nextStatus === 'PARTLY_DISPATCHED' ? 'Partly Dispatched' : 'Dispatched'}: ${invNumber} (Synced from Old ERP)`;

      linkedOrder = await prisma.salesOrder.update({
        where: { id: linkedOrder.id },
        data: {
          status: nextStatus,
          advanceReceived: adv,
          balanceAmount: bal,
          specialInstructions: JSON.stringify(orderMeta)
        }
      });

      await syncSalesOrderToKeyline(linkedOrder.id, {
        invoiceNumber: invNumber,
        dispatchDate: doc.docDate,
        dispatchNotes: orderMeta.misRemarks,
        isPartialDispatch: Boolean(overrides.isPartialDispatch)
      });

      summary = `Tax Invoice ${invNumber} (₹${Math.round(grand).toLocaleString('en-IN')}) linked to ${linkedOrder.orderNumber}; Dispatch & Debtors Aging updated.`;
    }

    const appliedAt = new Date().toISOString();
    queue[idx] = {
      ...queueItem,
      status: 'APPLIED',
      parsed: doc,
      appliedResult: {
        appliedAt,
        salesOrderId: linkedOrder?.id,
        orderNumber: linkedOrder?.orderNumber,
        invoiceId: createdOrUpdatedInvoice?.id,
        invoiceNumber: createdOrUpdatedInvoice?.invoiceNumber,
        quotationId: linkedQuotation?.id,
        summary
      },
      updatedAt: appliedAt
    };
    await this.saveQueue(queue);

    return {
      item: queue[idx],
      message: summary,
      salesOrder: linkedOrder,
      invoice: createdOrUpdatedInvoice
    };
  }

  /**
   * Scans INBOX and [Gmail]/Sent Mail on an open IMAP client for Old ERP OA/PI/Tax Invoice PDFs.
   */
  public static async scanOpenImapClientForOldErpDocs(
    client: ImapFlow,
    mailboxEmail: string,
    daysBack = 4
  ): Promise<{ scannedPdfs: number; queuedNew: number; autoApplied: number }> {
    let scannedPdfs = 0;
    let queuedNew = 0;
    let autoApplied = 0;
    const sinceDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
    const folders = ['INBOX', '[Gmail]/Sent Mail'];

    const existingQueue = await this.loadQueue();
    const seenMsgIds = new Set(existingQueue.map((q) => (q.emailMessageId || '').toLowerCase()).filter(Boolean));

    const extractPdfFilenames = (node: any): string[] => {
      if (!node) return [];
      const out: string[] = [];
      const fname = node.dispositionParameters?.filename || node.parameters?.name || '';
      if (fname && /\.pdf$/i.test(fname)) out.push(fname);
      if (Array.isArray(node.childNodes)) {
        for (const ch of node.childNodes) out.push(...extractPdfFilenames(ch));
      }
      return out;
    };

    for (const folder of folders) {
      try {
        const lock = await client.getMailboxLock(folder);
        try {
          const uids = await client.search({ since: sinceDate }, { uid: true });
          const recentUids = (Array.isArray(uids) ? uids : []).slice(-40);
          if (recentUids.length === 0) continue;

          const candidateUids: number[] = [];
          for await (const msg of client.fetch(recentUids.join(','), { uid: true, envelope: true, bodyStructure: true }, { uid: true })) {
            const msgId = String(msg.envelope?.messageId || '').trim().toLowerCase();
            if (msgId && seenMsgIds.has(msgId)) continue;
            const subj = msg.envelope?.subject || '';
            const pdfNames = extractPdfFilenames(msg.bodyStructure);
            if (pdfNames.some((fn) => this.looksLikeOldErpPdfName(fn, subj))) {
              candidateUids.push(Number(msg.uid));
            }
          }

          for (const uid of candidateUids.slice(-10)) {
            for await (const fullMsg of client.fetch(String(uid), { uid: true, envelope: true, source: true }, { uid: true })) {
              if (!fullMsg.source) continue;
              const parsedMail = await simpleParser(fullMsg.source);
              const msgId = String(parsedMail.messageId || fullMsg.envelope?.messageId || '').trim().toLowerCase();
              const subj = parsedMail.subject || fullMsg.envelope?.subject || '';
              const fromAddr = String(parsedMail.from?.value?.[0]?.address || '').toLowerCase();
              const toList = (Array.isArray(parsedMail.to) ? parsedMail.to.flatMap((t) => t.value) : (parsedMail.to?.value || []))
                .map((v) => String(v.address || '').toLowerCase())
                .filter(Boolean);

              for (const att of parsedMail.attachments || []) {
                if (!att.filename || !att.content || !this.looksLikeOldErpPdfName(att.filename, subj)) continue;
                scannedPdfs++;
                const ingestRes = await this.ingestPdfDocument({
                  buffer: att.content,
                  fileName: att.filename,
                  sourceType: 'EMAIL_WATCHER',
                  sourceMailbox: mailboxEmail,
                  emailSubject: subj,
                  emailMessageId: msgId,
                  emailFrom: fromAddr,
                  emailTo: toList,
                  emailDate: parsedMail.date ? parsedMail.date.toISOString() : undefined
                });
                if (!ingestRes.deduplicated) {
                  queuedNew++;
                  if (ingestRes.autoApplied) autoApplied++;
                }
              }
            }
          }
        } finally {
          lock.release();
        }
      } catch {
        // Folder may not exist or timeout — ignore safely
      }
    }

    return { scannedPdfs, queuedNew, autoApplied };
  }

  /**
   * Scans info@ (if configured) plus all connected staff mailboxes (marketing@, pratiksha.chafe@, yogiraj.burase@, etc.)
   */
  public static async scanAllSynchronizedMailboxes(): Promise<{
    mailboxesChecked: string[];
    scannedPdfs: number;
    queuedNew: number;
    autoApplied: number;
  }> {
    const mailboxesChecked: string[] = [];
    let scannedPdfs = 0;
    let queuedNew = 0;
    let autoApplied = 0;

    const connected = await UserMailboxService.getConnectedMailboxesForImap();
    const centralUser = process.env.IMAP_USER || process.env.SMTP_USER;
    const centralPass = process.env.IMAP_PASS || process.env.SMTP_PASS;

    const accounts: Array<{ email: string; pass: string }> = [];
    if (centralUser && centralPass) {
      accounts.push({ email: centralUser.trim(), pass: centralPass.trim() });
    }
    for (const mb of connected) {
      if (!accounts.some((a) => a.email.toLowerCase() === mb.email.toLowerCase())) {
        accounts.push({ email: mb.email, pass: mb.appPassword });
      }
    }

    for (const acc of accounts) {
      const client = new ImapFlow({
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: { user: acc.email, pass: acc.pass },
        logger: false,
        tls: { rejectUnauthorized: false },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000
      });
      client.on('error', () => { });
      try {
        await client.connect();
        mailboxesChecked.push(acc.email);
        const r = await this.scanOpenImapClientForOldErpDocs(client, acc.email, 5);
        scannedPdfs += r.scannedPdfs;
        queuedNew += r.queuedNew;
        autoApplied += r.autoApplied;
      } catch (err: any) {
        console.warn(`[OldErpSync] Skipping mailbox ${acc.email}:`, err?.message);
      } finally {
        try { if (client.usable) await client.logout(); } catch { }
        try { client.close(); } catch { }
      }
    }

    return { mailboxesChecked, scannedPdfs, queuedNew, autoApplied };
  }
}
