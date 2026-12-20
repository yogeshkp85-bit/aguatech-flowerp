import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { numberToWordsIndian } from './quotationPdfService';

export type KeylinePdfTab = 'QUOTES' | 'HOLD' | 'CLOSED' | 'ORDERS';

export interface KeylinePdfOptions {
  tab: KeylinePdfTab;
  salesRep: string;
  statusFilter?: string;
  sourceFilter?: string;
  search?: string;
  ordersViewMode?: 'ACTIVE' | 'DISPATCHED';
  items: any[];
  updatedDateLabel?: string;
}

function safePdfText(val: any): string {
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

function formatInrAmount(amount: any): string {
  const num = Number(amount) || 0;
  return `Rs. ${Math.round(num).toLocaleString('en-IN')}`;
}

function getLogoPath(): string | null {
  const candidates = [
    path.resolve(__dirname, '../assets/aepl-logo.png'),
    path.resolve(__dirname, '../../src/assets/aepl-logo.png'),
    path.resolve(__dirname, '../../client/public/aepl-logo.png'),
    path.resolve(process.cwd(), 'server/src/assets/aepl-logo.png')
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

export function formatTodayDdMmYyyy(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

interface PdfCol {
  key: string;
  label: string;
  width: number;
  align: 'left' | 'center' | 'right';
}

const QUOTE_COLUMNS: PdfCol[] = [
  { key: 'sr', label: '#', width: 22, align: 'center' },
  { key: 'rep', label: 'Sales Rep', width: 46, align: 'left' },
  { key: 'customer', label: 'Customer & Location', width: 128, align: 'left' },
  { key: 'quotNo', label: 'Quot. No. & Date', width: 72, align: 'left' },
  { key: 'product', label: 'Product & Scope', width: 134, align: 'left' },
  { key: 'qty', label: 'Qty', width: 22, align: 'center' },
  { key: 'unitPrice', label: 'Unit Price', width: 56, align: 'right' },
  { key: 'value', label: 'Quot. Value', width: 56, align: 'right' },
  { key: 'expectedPo', label: 'Expected PO', width: 56, align: 'right' },
  { key: 'status', label: 'Status / Exp. By', width: 68, align: 'left' },
  { key: 'remarks', label: 'Remarks', width: 132, align: 'left' }
]; // sum = 792pt

interface ExpandedQuoteRow {
  quoteIndex: number;
  srLabel: string;
  isContinuation: boolean;
  itemIdx: number;
  itemCount: number;
  product: string;
  qty: number;
  unitPrice: number;
  value: number;
  expectedPoValue: number;
  quote: any;
}

function expandQuotesToItemRows(items: any[]): ExpandedQuoteRow[] {
  const rows: ExpandedQuoteRow[] = [];
  items.forEach((q, qIdx) => {
    const lineItems = Array.isArray(q.lineItems) ? q.lineItems : [];
    if (lineItems.length <= 1) {
      const single = lineItems[0];
      const qtyNum = Number(single?.qty ?? q.qty) || 1;
      const valNum = Number(q.value) || 0;
      const unitNum = Number(single?.unitRate ?? q.rate) || (qtyNum > 0 ? Math.round(valNum / qtyNum) : valNum);
      rows.push({
        quoteIndex: qIdx,
        srLabel: String(qIdx + 1),
        isContinuation: false,
        itemIdx: 0,
        itemCount: 1,
        product: single?.description || q.product || '-',
        qty: qtyNum,
        unitPrice: unitNum,
        value: valNum,
        expectedPoValue: Number(q.expectedPoValue ?? q.value) || 0,
        quote: q
      });
      return;
    }

    const rawValSum = lineItems.reduce((s: number, it: any) => s + (Number(it.value) || 0), 0);
    const targetVal = Number(q.value) || rawValSum;
    const targetExp = Number(q.expectedPoValue ?? q.value) || 0;
    const useExactValues = Math.abs(targetVal - rawValSum) < 1;

    let allocatedVal = 0;
    let allocatedExp = 0;

    lineItems.forEach((it: any, iIdx: number) => {
      const isLast = iIdx === lineItems.length - 1;
      const rawItemVal = Number(it.value) || 0;
      const itemVal = useExactValues
        ? rawItemVal
        : isLast
          ? Math.max(0, Math.round(targetVal - allocatedVal))
          : Math.round(rawValSum > 0 ? targetVal * (rawItemVal / rawValSum) : targetVal / lineItems.length);
      allocatedVal += itemVal;

      const itemExp = Math.abs(targetExp - targetVal) < 1
        ? itemVal
        : isLast
          ? Math.max(0, Math.round(targetExp - allocatedExp))
          : Math.round(rawValSum > 0 ? targetExp * (rawItemVal / rawValSum) : targetExp / lineItems.length);
      allocatedExp += itemExp;

      const itemQty = Number(it.qty) || 1;
      const itemUnitPrice = Number(it.unitRate) || (itemQty > 0 ? Math.round(itemVal / itemQty) : itemVal);

      rows.push({
        quoteIndex: qIdx,
        srLabel: `${qIdx + 1}.${iIdx + 1}`,
        isContinuation: iIdx > 0,
        itemIdx: iIdx,
        itemCount: lineItems.length,
        product: it.description || q.product || '-',
        qty: itemQty,
        unitPrice: itemUnitPrice,
        value: itemVal,
        expectedPoValue: itemExp,
        quote: q
      });
    });
  });
  return rows;
}

const ORDER_COLUMNS: PdfCol[] = [
  { key: 'sr', label: '#', width: 22, align: 'center' },
  { key: 'rep', label: 'Sales Rep', width: 50, align: 'left' },
  { key: 'customer', label: 'Customer Name', width: 130, align: 'left' },
  { key: 'poRef', label: 'P.O. Ref & Date', width: 94, align: 'left' },
  { key: 'projectNo', label: 'Project No.', width: 74, align: 'left' },
  { key: 'equipment', label: 'Equipment Description', width: 152, align: 'left' },
  { key: 'qty', label: 'Qty', width: 26, align: 'center' },
  { key: 'unitPrice', label: 'Unit Price', width: 60, align: 'right' },
  { key: 'poAmount', label: 'PO Value', width: 64, align: 'right' },
  { key: 'delivery', label: 'Delivery / Status', width: 66, align: 'left' },
  { key: 'remarks', label: 'Remarks', width: 54, align: 'left' }
]; // sum = 792pt

export async function generateKeylineReportPdf(options: KeylinePdfOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const margin = 24;
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margins: { top: 20, bottom: 10, left: margin, right: margin },
        bufferPages: true,
        info: {
          Title: `Aguatech Engineers Pvt Ltd - Key Quotation Report`,
          Author: 'Aguatech Engineers Pvt. Ltd.'
        }
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width; // 841.89
      const pageHeight = doc.page.height; // 595.28
      const usableWidth = pageWidth - margin * 2; // ~793.89
      const tableWidth = 792;
      const tableX = margin;
      const bottomLimit = pageHeight - 36;

      const updatedDate = options.updatedDateLabel || formatTodayDdMmYyyy();
      const salesRepLabel = !options.salesRep || options.salesRep === 'ALL'
        ? 'All Sales Engineers'
        : safePdfText(options.salesRep);

      const isHold = options.tab === 'HOLD';
      const isClosed = options.tab === 'CLOSED';
      const isOrders = options.tab === 'ORDERS';

      const reportBannerTitle = isOrders
        ? (options.ordersViewMode === 'DISPATCHED'
          ? `DISPATCHED & CLOSED ORDERS REPORT (UPDATED DATE - ${updatedDate})`
          : `CUSTOMER ORDER STATUS REPORT (UPDATED DATE - ${updatedDate})`)
        : isHold
          ? `HOLD / DEFERRED QUOTATIONS (UPDATED DATE - ${updatedDate})`
          : isClosed
            ? `CLOSED / LOST QUOTATIONS (UPDATED DATE - ${updatedDate})`
            : `KEY QUOTATION / EXPECTED PO (UPDATED DATE - ${updatedDate})`;

      const bannerBg = isOrders ? '#1e3a8a' : isHold ? '#92400e' : isClosed ? '#7f1d1d' : '#0f172a';
      const accentText = isOrders ? '#1d4ed8' : isHold ? '#b45309' : isClosed ? '#b91c1c' : '#047857';

      const drawFullHeader = (): number => {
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
          .text('Gat No. 2/2109, Wagholi, Pune - 412207, Maharashtra | Material Handling Equipment & Industrial Automation', textX, 38, { width: 520, lineBreak: false });

        // Top-right badge
        doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8.5)
          .text(`UPDATED DATE: ${updatedDate}`, pageWidth - margin - 180, 22, { width: 180, align: 'right', lineBreak: false });
        doc.fillColor('#475569').font('Helvetica').fontSize(7.5)
          .text(`Generated: ${new Date().toLocaleString('en-IN')}`, pageWidth - margin - 180, 34, { width: 180, align: 'right', lineBreak: false });

        // Banner Strip
        const bannerY = 58;
        doc.rect(margin, bannerY, tableWidth, 24).fill(bannerBg);
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10.5)
          .text(safePdfText(reportBannerTitle), margin + 10, bannerY + 6.5, {
            width: tableWidth - 20,
            align: 'center'
          });

        // Scope / Filter Metadata Box
        const metaY = bannerY + 28;
        doc.rect(margin, metaY, tableWidth, 22).fill('#f8fafc').strokeColor('#cbd5e1').lineWidth(0.75).stroke();

        const scopeLabel = isOrders
          ? 'Confirmed Customer Orders'
          : isHold
            ? 'Hold / Deferred Pipeline (Separate from Early Expected POs)'
            : isClosed
              ? 'Closed / Order Lost Archive (Separate from Early Expected POs)'
              : 'Current Early Expected PO Pipeline (Active Quotations)';

        const filterParts: string[] = [
          `Sales Person: ${salesRepLabel}`,
          `Pipeline: ${scopeLabel}`,
          `Entries: ${options.items.length}`
        ];
        if (options.statusFilter && options.statusFilter !== 'ALL') {
          filterParts.push(`Status: ${safePdfText(options.statusFilter)}`);
        }
        if (options.sourceFilter && options.sourceFilter !== 'ALL') {
          filterParts.push(`Source: ${options.sourceFilter === 'LIVE_CPQ' ? 'Live FlowERP CPQ' : 'Udyog ERP Sheet'}`);
        }
        if (options.search) {
          filterParts.push(`Search: "${safePdfText(options.search)}"`);
        }

        doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(8)
          .text(filterParts.join('   |   '), margin + 8, metaY + 7, { width: tableWidth - 16, ellipsis: true });

        return metaY + 28;
      };

      const drawCompactContinuationHeader = (): number => {
        doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5)
          .text('AGUATECH ENGINEERS PVT. LTD.', margin, 20);
        doc.fillColor('#475569').font('Helvetica-Bold').fontSize(8)
          .text(`${safePdfText(reportBannerTitle)}  |  Sales Person: ${salesRepLabel}`, margin + 190, 21, {
            width: tableWidth - 190,
            align: 'right'
          });
        doc.moveTo(margin, 34).lineTo(margin + tableWidth, 34).strokeColor('#cbd5e1').lineWidth(0.75).stroke();
        return 40;
      };

      const columns = isOrders ? ORDER_COLUMNS : QUOTE_COLUMNS;

      const drawTableHeader = (y: number): number => {
        const hdrH = 22;
        doc.rect(tableX, y, tableWidth, hdrH).fill('#e2e8f0').strokeColor('#94a3b8').lineWidth(0.75).stroke();
        let x = tableX;
        for (const col of columns) {
          doc.moveTo(x, y).lineTo(x, y + hdrH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
          doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(6.8)
            .text(col.label, x + 3, y + 7.5, { width: col.width - 6, align: col.align });
          x += col.width;
        }
        doc.moveTo(tableX + tableWidth, y).lineTo(tableX + tableWidth, y + hdrH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
        return y + hdrH;
      };

      let curY = drawFullHeader();
      curY = drawTableHeader(curY);

      let totalQty = 0;
      let totalValue = 0;
      let totalExpectedPo = 0;
      let totalOrdersAmount = 0;

      const renderRows: any[] = isOrders ? options.items : expandQuotesToItemRows(options.items);

      if (renderRows.length === 0) {
        doc.rect(tableX, curY, tableWidth, 36).fill('#ffffff').strokeColor('#cbd5e1').lineWidth(0.6).stroke();
        doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(9)
          .text('No quotations / orders match the selected filters.', tableX, curY + 13, { width: tableWidth, align: 'center' });
        curY += 36;
      }

      renderRows.forEach((entry, idx) => {
        const isContinuation = !isOrders && Boolean(entry.isContinuation);
        const rowCells: Record<string, string> = isOrders
          ? (() => {
            const qQty = Math.max(1, Number(entry.qty) || 1);
            const amt = Number(entry.poAmount) || 0;
            const uPrice = Number(entry.unitPrice) || Math.round(amt / qQty);
            totalQty += Number(entry.qty) || 0;
            totalOrdersAmount += amt;
            const poCell = [safePdfText(entry.poRef || '-'), entry.poDate ? `Dt: ${safePdfText(entry.poDate)}` : ''].filter(Boolean).join('\n');
            return {
              sr: String(idx + 1),
              rep: safePdfText(entry.salesPerson || 'Sales Team'),
              customer: safePdfText(entry.customer || '-'),
              poRef: poCell,
              projectNo: safePdfText(entry.projectNo || '-'),
              equipment: safePdfText(entry.equipment || '-'),
              qty: String(Number(entry.qty) || 1),
              unitPrice: formatInrAmount(uPrice),
              poAmount: formatInrAmount(amt),
              delivery: safePdfText([entry.status, entry.deliveryDate].filter(Boolean).join(' | ')),
              remarks: safePdfText(entry.remarks || '-')
            };
          })()
          : (() => {
            const item = entry.quote;
            const qQty = Number(entry.qty) || 0;
            const uPrice = Number(entry.unitPrice) || 0;
            const val = Number(entry.value) || 0;
            const expPo = Number(entry.expectedPoValue) || 0;
            totalQty += qQty;
            totalValue += val;
            totalExpectedPo += expPo;

            if (isContinuation) {
              return {
                sr: entry.srLabel,
                rep: '',
                customer: '',
                quotNo: '',
                product: safePdfText(entry.product || '-'),
                qty: String(qQty || 1),
                unitPrice: formatInrAmount(uPrice),
                value: formatInrAmount(val),
                expectedPo: formatInrAmount(expPo),
                status: `Item ${entry.itemIdx + 1} of ${entry.itemCount}`,
                remarks: ''
              };
            }

            const custText = safePdfText(item.customerName || '-');
            const locText = safePdfText([item.location, item.state].filter(Boolean).join(', '));
            const contactLine = safePdfText([item.contactPerson, item.contactNo].filter(Boolean).join(' | '));
            const customerCell = [custText, locText ? `(${locText})` : '', contactLine].filter(Boolean).join('\n');
            const quotCell = [safePdfText(item.quotNo || '-'), item.quotDate ? `Dt: ${safePdfText(item.quotDate)}` : ''].filter(Boolean).join('\n');
            const statusText = safePdfText(item.statusCurrent || 'Under Discussion');
            const expBy = safePdfText(item.poExpectedBy || '-');
            return {
              sr: entry.srLabel,
              rep: safePdfText(item.salesPerson || 'Sales Team'),
              customer: customerCell,
              quotNo: quotCell,
              product: safePdfText(entry.product || '-'),
              qty: String(qQty || 1),
              unitPrice: formatInrAmount(uPrice),
              value: formatInrAmount(val),
              expectedPo: formatInrAmount(expPo),
              status: `${statusText}\nBy: ${expBy}`,
              remarks: safePdfText(item.remarks || '-')
            };
          })();

        const getColFontSize = (colKey: string): number => {
          if (colKey === 'quotNo' || colKey === 'poRef' || colKey === 'rep') return 6.2;
          if (colKey === 'unitPrice' || colKey === 'value' || colKey === 'expectedPo' || colKey === 'poAmount') return 6.4;
          return 6.8;
        };

        // Calculate row height dynamically across all wrapped columns
        let maxTextH = 11;
        for (const col of columns) {
          const cellVal = rowCells[col.key] || '';
          doc.font('Helvetica').fontSize(getColFontSize(col.key));
          const h = doc.heightOfString(cellVal, { width: Math.max(12, col.width - 6) });
          if (h > maxTextH) maxTextH = h;
        }
        const rowH = Math.max(isContinuation ? 17 : 19, Math.ceil(maxTextH) + 7);

        if (curY + rowH > bottomLimit) {
          doc.addPage();
          curY = drawCompactContinuationHeader();
          curY = drawTableHeader(curY);
        }

        const bg = isContinuation
          ? '#f8fafc'
          : (!isOrders ? entry.quoteIndex : idx) % 2 === 1
            ? '#f8fafc'
            : '#ffffff';
        const strokeColor = isContinuation ? '#e2e8f0' : '#cbd5e1';
        doc.rect(tableX, curY, tableWidth, rowH).fill(bg).strokeColor(strokeColor).lineWidth(0.5).stroke();

        let x = tableX;
        for (const col of columns) {
          doc.moveTo(x, curY).lineTo(x, curY + rowH).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
          const isBoldCol = !isContinuation && (col.key === 'expectedPo' || col.key === 'poAmount' || col.key === 'quotNo');
          const color = isContinuation && (col.key === 'customer' || col.key === 'rep' || col.key === 'status' || col.key === 'remarks')
            ? '#64748b'
            : col.key === 'expectedPo'
              ? accentText
              : col.key === 'poAmount'
                ? '#1d4ed8'
                : '#0f172a';
          doc.fillColor(color)
            .font(isBoldCol || (isContinuation && col.key === 'expectedPo') ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(getColFontSize(col.key))
            .text(rowCells[col.key] || '', x + 3, curY + 3.5, {
              width: col.width - 6,
              align: col.align
            });
          x += col.width;
        }
        doc.moveTo(tableX + tableWidth, curY).lineTo(tableX + tableWidth, curY + rowH).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        curY += rowH;
      });

      // Ensure Total Cost Row + Summary Box fit cleanly together
      const summaryHeightNeeded = 88;
      if (curY + summaryHeightNeeded > bottomLimit) {
        doc.addPage();
        curY = drawCompactContinuationHeader();
        curY = drawTableHeader(curY);
      }

      // Draw Total Cost Row aligned with table columns
      const totalRowH = 24;
      doc.rect(tableX, curY, tableWidth, totalRowH).fill('#f1f5f9').strokeColor('#475569').lineWidth(1).stroke();

      let tx = tableX;
      for (const col of columns) {
        doc.moveTo(tx, curY).lineTo(tx, curY + totalRowH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
        let text = '';
        let color = '#0f172a';
        if (col.key === 'customer') {
          text = `TOTAL (${options.items.length} ${isOrders ? 'Orders' : 'Quotations'})`;
        } else if (col.key === 'qty') {
          text = String(totalQty);
        } else if (!isOrders && col.key === 'value') {
          text = formatInrAmount(totalValue);
        } else if (!isOrders && col.key === 'expectedPo') {
          text = formatInrAmount(totalExpectedPo);
          color = accentText;
        } else if (isOrders && col.key === 'poAmount') {
          text = formatInrAmount(totalOrdersAmount);
          color = '#1d4ed8';
        }
        if (text) {
          doc.fillColor(color).font('Helvetica-Bold').fontSize(col.key === 'unitPrice' || col.key === 'value' || col.key === 'expectedPo' || col.key === 'poAmount' ? 6.6 : 7.5)
            .text(text, tx + 3, curY + 8, { width: col.width - 6, align: col.align });
        }
        tx += col.width;
      }
      doc.moveTo(tableX + tableWidth, curY).lineTo(tableX + tableWidth, curY + totalRowH).strokeColor('#94a3b8').lineWidth(0.5).stroke();
      curY += totalRowH + 10;

      // Executive Total Cost Box at End of Print
      const boxH = 44;
      doc.rect(tableX, curY, tableWidth, boxH).fill('#f8fafc').strokeColor('#64748b').lineWidth(0.85).stroke();

      const primaryTotalAmount = isOrders ? totalOrdersAmount : totalExpectedPo;
      const primaryTotalLabel = isOrders
        ? 'TOTAL CONFIRMED ORDER COST'
        : isHold
          ? 'TOTAL HOLD QUOTATIONS EXPECTED COST'
          : isClosed
            ? 'TOTAL CLOSED / LOST QUOTATIONS VALUE'
            : 'TOTAL EARLY EXPECTED PO COST';

      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8.5)
        .text(`COST SUMMARY — ${salesRepLabel.toUpperCase()}`, tableX + 10, curY + 7);

      if (!isOrders) {
        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8.5)
          .text(
            `Total Proposals: ${options.items.length}   |   Total Equipment Qty: ${totalQty} Units   |   Total Quoted Value: ${formatInrAmount(totalValue)}`,
            tableX + 10,
            curY + 21
          );
      } else {
        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8.5)
          .text(
            `Total Orders: ${options.items.length}   |   Total Equipment Qty: ${totalQty} Units`,
            tableX + 10,
            curY + 21
          );
      }

      doc.fillColor(accentText).font('Helvetica-Bold').fontSize(11)
        .text(`${primaryTotalLabel}: ${formatInrAmount(primaryTotalAmount)}`, tableX + 410, curY + 7, {
          width: tableWidth - 420,
          align: 'right'
        });

      doc.fillColor('#475569').font('Helvetica-Oblique').fontSize(7.5)
        .text(`(In Words: ${numberToWordsIndian(primaryTotalAmount)})`, tableX + 350, curY + 23, {
          width: tableWidth - 360,
          align: 'right'
        });

      // Add page numbers & footer on every page without triggering extra blank pages
      const range = doc.bufferedPageRange();
      const totalPages = range.count;
      for (let i = range.start; i < range.start + totalPages; i++) {
        doc.switchToPage(i);
        const footerY = pageHeight - 22;
        doc.moveTo(margin, footerY - 4).lineTo(margin + tableWidth, footerY - 4).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#64748b').font('Helvetica').fontSize(7)
          .text(
            `Aguatech Engineers Pvt. Ltd. — FlowERP Management Review | Sales Rep: ${salesRepLabel} | Updated: ${updatedDate}`,
            margin,
            footerY,
            { width: 520, lineBreak: false }
          );
        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(7.5)
          .text(`Page ${i + 1} of ${totalPages}`, pageWidth - margin - 120, footerY, {
            width: 120,
            align: 'right',
            lineBreak: false
          });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

