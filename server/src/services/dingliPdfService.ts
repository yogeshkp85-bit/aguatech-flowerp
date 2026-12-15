import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { numberToWordsIndian } from './quotationPdfService';
import { DingliQuotationRecord, DingliStatusCategory } from '../data/dingliData';

export interface DingliPdfOptions {
  category: DingliStatusCategory;
  salesRep: string;
  search?: string;
  onlyUnassigned?: boolean;
  items: DingliQuotationRecord[];
  updatedDateLabel?: string;
}

function safeText(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/\t+/g, ' ')
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00D7/g, 'x')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25CF]/g, '-')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();
}

function formatInr(val: any): string {
  const num = Number(val) || 0;
  return `Rs. ${Math.round(num).toLocaleString('en-IN')}`;
}

function formatToday(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function getLogoPath(): string | null {
  const candidates = [
    path.resolve(__dirname, '../assets/aepl-logo.png'),
    path.resolve(__dirname, '../../src/assets/aepl-logo.png'),
    path.resolve(__dirname, '../../client/public/aepl-logo.png'),
    path.resolve(process.cwd(), 'server/src/assets/aepl-logo.png')
  ];
  return candidates.find(p => fs.existsSync(p)) || null;
}

interface PdfCol {
  key: string;
  label: string;
  width: number;
  align: 'left' | 'center' | 'right';
}

const DINGLI_COLUMNS: PdfCol[] = [
  { key: 'sr', label: '#', width: 24, align: 'center' },
  { key: 'rep', label: 'Sales Rep', width: 52, align: 'left' },
  { key: 'quotRef', label: 'Quot. Ref / Date', width: 72, align: 'left' },
  { key: 'customer', label: 'Customer, Place & Contact', width: 142, align: 'left' },
  { key: 'product', label: 'Product & Model', width: 120, align: 'left' },
  { key: 'height', label: 'Height', width: 42, align: 'center' },
  { key: 'value', label: 'UPR Offered', width: 64, align: 'right' },
  { key: 'status', label: 'Status / Exp. By', width: 82, align: 'left' },
  { key: 'remarks', label: 'Remarks', width: 194, align: 'left' }
]; // sum = 792pt

interface ExpandedDingliPdfRow {
  quoteIndex: number;
  srLabel: string;
  isContinuation: boolean;
  itemIdx: number;
  itemCount: number;
  product: string;
  modelNumber: string;
  platformHeight: string;
  qty: number;
  specifications?: string;
  value: number;
  record: DingliQuotationRecord;
}

function expandDingliRows(records: DingliQuotationRecord[]): ExpandedDingliPdfRow[] {
  const rows: ExpandedDingliPdfRow[] = [];
  records.forEach((rec, qIdx) => {
    const lineItems = Array.isArray(rec.lineItems) && rec.lineItems.length > 0
      ? rec.lineItems
      : [{ product: rec.product, modelNumber: rec.modelNumber, platformHeight: rec.platformHeight, qty: rec.qty, value: rec.value, specifications: rec.specifications }];

    lineItems.forEach((it, iIdx) => {
      rows.push({
        quoteIndex: qIdx,
        srLabel: lineItems.length > 1 ? `${qIdx + 1}.${iIdx + 1}` : String(qIdx + 1),
        isContinuation: iIdx > 0,
        itemIdx: iIdx,
        itemCount: lineItems.length,
        product: it.product || rec.product || '-',
        modelNumber: it.modelNumber || rec.modelNumber || '-',
        platformHeight: it.platformHeight || rec.platformHeight || '-',
        qty: Number(it.qty) || 1,
        specifications: it.specifications || (iIdx === 0 ? rec.specifications : undefined),
        value: Number(it.value ?? rec.value) || 0,
        record: rec
      });
    });
  });
  return rows;
}

export async function generateDingliReportPdf(options: DingliPdfOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const margin = 24;
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margins: { top: 20, bottom: 10, left: margin, right: margin },
        bufferPages: true,
        info: {
          Title: 'Aguatech Engineers Pvt Ltd - Dingli AWP Quotations Report',
          Author: 'Aguatech Engineers Pvt. Ltd.'
        }
      });

      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const tableWidth = 792;
      const tableX = margin;
      const bottomLimit = pageHeight - 36;

      const updatedDate = options.updatedDateLabel || formatToday();
      const salesRepLabel = options.onlyUnassigned
        ? 'Unassigned (Pending Review)'
        : !options.salesRep || options.salesRep === 'ALL'
          ? 'All Sales Engineers'
          : safeText(options.salesRep);

      const bannerMap: Record<DingliStatusCategory, { title: string; bg: string; accent: string; scope: string; totalLabel: string }> = {
        ACTIVE: {
          title: `DINGLI AWP QUOTATION / EXPECTED PO (UPDATED DATE - ${updatedDate})`,
          bg: '#0f172a',
          accent: '#047857',
          scope: 'Dingli Dealership Active Early Expected PO Pipeline',
          totalLabel: 'TOTAL DINGLI ACTIVE EXPECTED COST'
        },
        HOLD: {
          title: `DINGLI AWP HOLD QUOTATIONS (UPDATED DATE - ${updatedDate})`,
          bg: '#92400e',
          accent: '#b45309',
          scope: 'Dingli Hold / Deferred Quotations',
          totalLabel: 'TOTAL DINGLI HOLD QUOTATIONS VALUE'
        },
        CLOSED: {
          title: `DINGLI AWP CLOSED / LOST QUOTATIONS (UPDATED DATE - ${updatedDate})`,
          bg: '#7f1d1d',
          accent: '#b91c1c',
          scope: 'Dingli Closed / Competitor Lost Quotations',
          totalLabel: 'TOTAL DINGLI CLOSED / LOST VALUE'
        },
        ORDER: {
          title: `DINGLI AWP CONFIRMED ORDERS RECEIVED (UPDATED DATE - ${updatedDate})`,
          bg: '#1e3a8a',
          accent: '#1d4ed8',
          scope: 'Dingli Orders Received & Confirmed',
          totalLabel: 'TOTAL DINGLI CONFIRMED ORDER VALUE'
        }
      };

      const cfg = bannerMap[options.category] || bannerMap.ACTIVE;

      const drawHeader = (): number => {
        const logoPath = getLogoPath();
        let textX = margin;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 18, { fit: [82, 34] });
            textX = margin + 92;
          } catch {
            textX = margin;
          }
        }
        doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(15)
          .text('AGUATECH ENGINEERS PVT. LTD.', textX, 20, { width: 470, lineBreak: false });
        doc.fillColor('#475569').font('Helvetica').fontSize(8)
          .text('Authorized Dealer: DINGLI AWP | Gat No. 2/2109, Wagholi, Pune - 412207, Maharashtra', textX, 38, { width: 520, lineBreak: false });

        doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8.5)
          .text(`UPDATED DATE: ${updatedDate}`, pageWidth - margin - 180, 22, { width: 180, align: 'right', lineBreak: false });
        doc.fillColor('#475569').font('Helvetica').fontSize(7.5)
          .text(`Generated: ${new Date().toLocaleString('en-IN')}`, pageWidth - margin - 180, 34, { width: 180, align: 'right', lineBreak: false });

        const bannerY = 58;
        doc.rect(margin, bannerY, tableWidth, 24).fill(cfg.bg);
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10.5)
          .text(safeText(cfg.title), margin + 10, bannerY + 6.5, { width: tableWidth - 20, align: 'center' });

        const metaY = bannerY + 28;
        doc.rect(margin, metaY, tableWidth, 22).fill('#f8fafc').strokeColor('#cbd5e1').lineWidth(0.75).stroke();
        const filterParts = [
          `Sales Person: ${salesRepLabel}`,
          `Pipeline: ${cfg.scope}`,
          `Quotations: ${options.items.length}`
        ];
        if (options.search) filterParts.push(`Search: "${safeText(options.search)}"`);
        doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(8)
          .text(filterParts.join('   |   '), margin + 8, metaY + 7, { width: tableWidth - 16, ellipsis: true });

        return metaY + 28;
      };

      const drawContHeader = (): number => {
        doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5)
          .text('AGUATECH ENGINEERS PVT. LTD. (DINGLI AWP)', margin, 20);
        doc.fillColor('#475569').font('Helvetica-Bold').fontSize(8)
          .text(`${safeText(cfg.title)}  |  Sales Rep: ${salesRepLabel}`, margin + 220, 21, { width: tableWidth - 220, align: 'right' });
        doc.moveTo(margin, 34).lineTo(margin + tableWidth, 34).strokeColor('#cbd5e1').lineWidth(0.75).stroke();
        return 40;
      };

      const drawTableHeader = (y: number): number => {
        const hdrH = 22;
        doc.rect(tableX, y, tableWidth, hdrH).fill('#e2e8f0').strokeColor('#94a3b8').lineWidth(0.75).stroke();
        let x = tableX;
        for (const col of DINGLI_COLUMNS) {
          doc.moveTo(x, y).lineTo(x, y + hdrH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
          doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(6.8)
            .text(col.label, x + 3, y + 7.5, { width: col.width - 6, align: col.align });
          x += col.width;
        }
        doc.moveTo(tableX + tableWidth, y).lineTo(tableX + tableWidth, y + hdrH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
        return y + hdrH;
      };

      let curY = drawHeader();
      curY = drawTableHeader(curY);

      const expandedRows = expandDingliRows(options.items);
      let totalValue = 0;

      if (expandedRows.length === 0) {
        doc.rect(tableX, curY, tableWidth, 36).fill('#ffffff').strokeColor('#cbd5e1').lineWidth(0.6).stroke();
        doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(9)
          .text('No Dingli quotations match the selected filters.', tableX, curY + 13, { width: tableWidth, align: 'center' });
        curY += 36;
      }

      expandedRows.forEach(entry => {
        const r = entry.record;
        totalValue += entry.value;

        const contactLine = safeText([r.contactPerson, r.contactNo].filter(Boolean).join(' | '));
        const placeText = safeText(r.place && r.place !== '—' ? r.place : '');
        const customerCell = entry.isContinuation
          ? `-> Same: ${safeText(r.customerName)}`
          : [safeText(r.customerName), placeText ? `(${placeText})` : '', contactLine].filter(Boolean).join('\n');

        const specLine = entry.specifications ? `\n${safeText(entry.specifications)}` : '';
        const qtyLabel = entry.qty > 1 ? ` (Qty: ${entry.qty})` : '';
        const rowCells: Record<string, string> = entry.isContinuation
          ? {
              sr: entry.srLabel,
              rep: '"',
              quotRef: safeText(r.quotNo),
              customer: customerCell,
              product: safeText(`${entry.product} (${entry.modelNumber})${qtyLabel}${specLine}`),
              height: safeText(entry.platformHeight || '-'),
              value: formatInr(entry.value),
              status: `Model ${entry.itemIdx + 1} of ${entry.itemCount}`,
              remarks: '-'
            }
          : {
              sr: entry.srLabel,
              rep: safeText(r.salesPerson || 'Unassigned'),
              quotRef: `${safeText(r.quotNo)}\n${safeText(r.quotDate)}`,
              customer: customerCell,
              product: safeText(`${entry.product}\nModel: ${entry.modelNumber}${qtyLabel}${specLine}`),
              height: safeText(entry.platformHeight || '-'),
              value: formatInr(entry.value),
              status: `${safeText(r.status)}\nExp: ${safeText(r.poExpectedBy || '-')}`,
              remarks: safeText(r.remarks || '-')
            };

        const fontSizeForCol = (k: string) => (k === 'quotRef' || k === 'rep' ? 6.4 : k === 'value' ? 6.6 : 6.9);

        let maxH = 11;
        for (const col of DINGLI_COLUMNS) {
          doc.font('Helvetica').fontSize(fontSizeForCol(col.key));
          const h = doc.heightOfString(rowCells[col.key] || '', { width: Math.max(12, col.width - 6) });
          if (h > maxH) maxH = h;
        }
        const rowH = Math.max(entry.isContinuation ? 17 : 19, Math.ceil(maxH) + 7);

        if (curY + rowH > bottomLimit) {
          doc.addPage();
          curY = drawContHeader();
          curY = drawTableHeader(curY);
        }

        const bg = entry.isContinuation ? '#f8fafc' : entry.quoteIndex % 2 === 1 ? '#f8fafc' : '#ffffff';
        doc.rect(tableX, curY, tableWidth, rowH).fill(bg).strokeColor(entry.isContinuation ? '#e2e8f0' : '#cbd5e1').lineWidth(0.5).stroke();

        let x = tableX;
        for (const col of DINGLI_COLUMNS) {
          doc.moveTo(x, curY).lineTo(x, curY + rowH).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
          const isMuted = entry.isContinuation && ['rep', 'customer', 'status', 'remarks'].includes(col.key);
          const color = isMuted ? '#64748b' : col.key === 'value' ? cfg.accent : '#0f172a';
          const bold = (!entry.isContinuation && (col.key === 'quotRef' || col.key === 'value')) || (entry.isContinuation && col.key === 'value');
          doc.fillColor(color)
            .font(bold ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(fontSizeForCol(col.key))
            .text(rowCells[col.key] || '', x + 3, curY + 3.5, { width: col.width - 6, align: col.align });
          x += col.width;
        }
        doc.moveTo(tableX + tableWidth, curY).lineTo(tableX + tableWidth, curY + rowH).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        curY += rowH;
      });

      if (curY + 86 > bottomLimit) {
        doc.addPage();
        curY = drawContHeader();
        curY = drawTableHeader(curY);
      }

      const totalRowH = 24;
      doc.rect(tableX, curY, tableWidth, totalRowH).fill('#f1f5f9').strokeColor('#475569').lineWidth(1).stroke();
      let tx = tableX;
      for (const col of DINGLI_COLUMNS) {
        doc.moveTo(tx, curY).lineTo(tx, curY + totalRowH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
        let text = '';
        let color = '#0f172a';
        if (col.key === 'customer') text = `TOTAL (${options.items.length} Quotations / ${expandedRows.length} Models)`;
        else if (col.key === 'value') {
          text = formatInr(totalValue);
          color = cfg.accent;
        }
        if (text) {
          doc.fillColor(color).font('Helvetica-Bold').fontSize(col.key === 'value' ? 6.8 : 7.4)
            .text(text, tx + 3, curY + 8, { width: col.width - 6, align: col.align });
        }
        tx += col.width;
      }
      doc.moveTo(tableX + tableWidth, curY).lineTo(tableX + tableWidth, curY + totalRowH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
      curY += totalRowH + 10;

      const boxH = 44;
      doc.rect(tableX, curY, tableWidth, boxH).fill('#f8fafc').strokeColor('#64748b').lineWidth(0.85).stroke();
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8.5)
        .text(`DINGLI COST SUMMARY — ${salesRepLabel.toUpperCase()}`, tableX + 10, curY + 7);
      doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8.5)
        .text(`Total Quotations: ${options.items.length}   |   Total Models / Lines: ${expandedRows.length}`, tableX + 10, curY + 21);
      doc.fillColor(cfg.accent).font('Helvetica-Bold').fontSize(11)
        .text(`${cfg.totalLabel}: ${formatInr(totalValue)}`, tableX + 380, curY + 7, { width: tableWidth - 390, align: 'right' });
      doc.fillColor('#475569').font('Helvetica-Oblique').fontSize(7.5)
        .text(`(In Words: ${numberToWordsIndian(totalValue)})`, tableX + 320, curY + 23, { width: tableWidth - 330, align: 'right' });

      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        const fy = pageHeight - 22;
        doc.moveTo(margin, fy - 4).lineTo(margin + tableWidth, fy - 4).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#64748b').font('Helvetica').fontSize(7)
          .text(`Aguatech Engineers Pvt. Ltd. — Dingli AWP Pipeline | Sales Rep: ${salesRepLabel} | Updated: ${updatedDate}`, margin, fy, { width: 520, lineBreak: false });
        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(7.5)
          .text(`Page ${i + 1} of ${range.count}`, pageWidth - margin - 120, fy, { width: 120, align: 'right', lineBreak: false });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

