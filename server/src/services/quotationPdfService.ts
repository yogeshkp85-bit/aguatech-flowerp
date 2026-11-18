import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';

// Helper: Sanitize strings for standard Helvetica in PDFKit (replaces tabs & unmapped Unicode with clean WinAnsi ASCII)
function safePdfString(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    // CRITICAL: PDFKit standard Helvetica corrupts characters after ASCII TAB (\t) copied from Word/Excel!
    .replace(/\t+/g, ' ')
    // Normalize non-breaking, thin, and zero-width Unicode spaces
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ')
    // Normalize dashes, smart quotes, ellipsis, math symbols, and Rupee sign
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00D7/g, 'x')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/\u00B1/g, '+/-')
    .replace(/\u00B0/g, ' deg')
    .replace(/\u00F7/g, '/')
    .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25CF]/g, '')
    // Strip any remaining control or non-ASCII characters that standard PDFKit Helvetica cannot encode
    .replace(/[^\x20-\x7E\n]/g, '')
    // Collapse multiple spaces into one clean space
    .replace(/ {2,}/g, ' ')
    .trim();
}

// Helper: Convert numbers to Indian Rupees in words
export function numberToWordsIndian(num: number): string {
  if (!num || isNaN(num) || num <= 0) return 'Zero Rupees Only';
  const rounded = Math.round(num);
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n: number): string {
    if (n < 20) return a[n];
    const digit = n % 10;
    return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
  }

  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const hundred = Math.floor((rounded % 1000) / 100);
  const rem = rounded % 100;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${inWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${inWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${inWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${inWords(hundred)} Hundred`);
  if (rem > 0) parts.push(inWords(rem));

  return `${parts.join(' ')} Rupees Only`;
}

// Helper: Extract bullets for item
function getItemBullets(item: any): string[] {
  if (item.itemSpecsJson) {
    try {
      const parsed = typeof item.itemSpecsJson === 'string' ? JSON.parse(item.itemSpecsJson) : item.itemSpecsJson;
      if (parsed.technicalScope && typeof parsed.technicalScope === 'string') {
        const lines = parsed.technicalScope
          .split('\n')
          .map((l: string) => l.trim())
          .filter(Boolean);
        if (lines.length > 0) return lines;
      }
    } catch {}
  }
  if (item.product?.description) {
    const lines = item.product.description
      .split('\n')
      .map((l: string) => l.trim())
      .filter(Boolean);
    if (lines.length > 0) return lines;
  }
  const desc = (item.description || '').toLowerCase();
  if (desc.includes('goods lift') || desc.includes('winch') || desc.includes('hoist') || desc.includes('lift')) {
    return [
      'Floor-Mounted Electric Hoist-Driven Industrial Goods Lift Rated 1000 Kg (1.0 Ton) SWL',
      'MS Platform Cabin: 1500 x 1500 mm | Lift Height: 7000 mm (G+1 Landings)',
      '7.5 HP 415V 3-Phase Geared Electric Hoist Drive with Fail-Safe Electromagnetic Brake',
      'Interlocked Collapsible Gates on Cabin & Landings + Dual Upper/Lower Limit Switches',
      'Self-Supporting Steel Guide Tower Structure Eliminating High Civil Overhead Beams'
    ];
  } else if (desc.includes('scissor')) {
    return [
      'Heavy-Duty Steel Scissor Arms with Self-Lubricating Bushings & Hard-Chromed Pins',
      'Electro-Hydraulic Power Unit with High-Pressure Cylinder & Hose-Burst Check Valve',
      'Anti-Skid Chequered Steel Platform with Safety Handrails & Removable Kick Plates',
      'Upper and Lower Limit Safety Switches with Emergency Manual Lowering Valve'
    ];
  } else if (desc.includes('stacker') || desc.includes('pallet') || desc.includes('bopt')) {
    return [
      'Heavy-Duty Mast Structure with High-Tensile Leaf Chains and Anti-Drop Safety Arrestor',
      'Ergonomic Operating Tiller with Dual Butterfly Throttle & Safety Belly Reverse Button',
      'Integrated Electro-Hydraulic Power Pack with Overload Relief and Speed Control'
    ];
  } else if (desc.includes('dock') || desc.includes('leveler')) {
    return [
      'Heavy-Duty Electro-Hydraulic Dock Leveler with 10-15 Ton Dynamic Load Rating',
      'High-Tensile Teardrop Anti-Skid Deck Plate with Dual Hydraulic Lift Cylinders',
      'Automatic Velocity Fuse Safety Stop System and Emergency Maintenance Strut'
    ];
  }
  return [
    'Heavy-Duty Industrial Structural Fabrication as per IS 2062 Grade A Standards',
    'Factory Load Tested at 125% Rated Capacity Prior to Pre-Dispatch Release'
  ];
}

const DEFAULT_DELIVERY_PERIOD = 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance';

// Helper: Resolve Estimated Delivery Period synced with Remark (Delivery) column on equipment items
function resolveSyncedDeliveryPeriod(quote: any, explicitGeneralTerm?: string): string {
  const isAncillaryRow = (desc: string) => {
    const d = (desc || '').toLowerCase();
    return /\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/.test(d);
  };

  const itemRemarks: string[] = [];
  if (Array.isArray(quote.items)) {
    for (const it of quote.items) {
      if (isAncillaryRow(it.description || '')) continue;
      let remark = String(it.itemDeliveryRemark || '').trim();
      if (!remark && it.itemSpecsJson) {
        try {
          const parsed = typeof it.itemSpecsJson === 'string' ? JSON.parse(it.itemSpecsJson) : it.itemSpecsJson;
          if (parsed?.itemDeliveryRemark) remark = String(parsed.itemDeliveryRemark).trim();
        } catch {}
      }
      if (
        remark &&
        remark !== '-' &&
        remark.toLowerCase() !== 'n/a' &&
        remark.toLowerCase() !== 'ex-works wagholi pune'
      ) {
        if (!itemRemarks.includes(remark)) itemRemarks.push(remark);
      }
    }
  }

  // If equipment line items specify delivery remark(s) in the Remark (Delivery) column, match them directly
  if (itemRemarks.length > 0) {
    return itemRemarks.join(' / ');
  }

  const candidate = (explicitGeneralTerm || quote.deliveryTerms || '').trim();
  if (!candidate) return DEFAULT_DELIVERY_PERIOD;
  return candidate;
}

// Helper: Extract General Terms and Conditions
function getGeneralTerms(quote: any): Array<[string, string]> {
  let explicitGt: any = null;
  if (quote.specificationsNotes) {
    try {
      const parsed = JSON.parse(quote.specificationsNotes);
      if (parsed.generalTerms && typeof parsed.generalTerms === 'object') {
        explicitGt = parsed.generalTerms;
      }
    } catch {}
  }

  const syncedDelivery = resolveSyncedDeliveryPeriod(quote, explicitGt?.deliveryPeriod);

  const terms: Array<[string, string]> = [
    ['Price', quote.priceBasis || 'Ex Works (Aguatech Wagholi, Pune)'],
    ["TAX's", quote.taxTerms || 'GST 18% Extra as applicable'],
    ['Packing & Forwarding', quote.packingTerms || '3% Extra'],
    ['Freight & Insurance', quote.freightTerms || 'Extra at actual - To Customer Scope'],
    ['Validity', `${quote.validityDays || 30} days from quotation date`],
    ['Estimated Delivery Period', syncedDelivery],
    ['Payment', quote.paymentTerms || '50% Advance with Purchase Order, 50% Before Dispatch Against PDI'],
    ['Installation & Commissioning', quote.installationCommissioning || 'Included by Aguatech technical team'],
    ['Unloading, Storage & Movement', quote.unloadingStorage || 'Your Scope (Client scope at erection site)'],
    ['All Civil & Electrical Works', quote.civilElectricalWorks || 'Not Included (In your scope - power isolator & foundation)'],
    ['Warranty', quote.warrantyTerms || '12 Months Comprehensive Factory Warranty against manufacturing defects'],
    ['Important Note', quote.importantNote || 'Hydra crane, mobile crane and test weights are to be provided by buyer at site during installation.']
  ];

  if (explicitGt) {
    return [
      ['Price', explicitGt.priceBasis || terms[0][1]],
      ["TAX's", explicitGt.taxTerms || terms[1][1]],
      ['Packing & Forwarding', explicitGt.packingTerms || terms[2][1]],
      ['Freight & Insurance', explicitGt.freightInsurance || terms[3][1]],
      ['Validity', explicitGt.validityDays ? `${explicitGt.validityDays} days from quotation date` : terms[4][1]],
      ['Estimated Delivery Period', syncedDelivery],
      ['Payment', explicitGt.paymentTerms || terms[6][1]],
      ['Installation & Commissioning', explicitGt.installationCommissioning || terms[7][1]],
      ['Unloading, Storage & Movement', explicitGt.unloadingStorage || terms[8][1]],
      ['All Civil & Electrical Works', explicitGt.civilElectricalWorks || terms[9][1]],
      ['Warranty', explicitGt.warrantyTerms || terms[10][1]],
      ['Important Note', explicitGt.importantNote || terms[11][1]]
    ];
  }

  return terms;
}

export class QuotationPdfService {
  /**
   * Resolves company brand logo path
   */
  private static getLogoPath(): string | null {
    const candidates = [
      path.resolve(__dirname, '../assets/aepl-logo.png'),
      path.resolve(__dirname, '../../src/assets/aepl-logo.png'),
      path.resolve(__dirname, '../../client/public/aepl-logo.png'),
      path.resolve(process.cwd(), 'server/src/assets/aepl-logo.png')
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    return null;
  }

  /**
   * Generates official executive Quotation PDF in the EXACT system format approved internally
   * (Format 1: Standard Commercial Quotation as shown in CRM & Format 2: Techno-Commercial Matrix)
   */
  public static async generateQuotationPdf(
    quote: any,
    format: 'STANDARD' | 'TECHNO_COMMERCIAL' = 'STANDARD'
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 30,
          autoFirstPage: true,
          info: {
            Title: `Quotation ${quote.quotationNumber} — Aguatech Engineers Pvt. Ltd.`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Official Quotation for ${quote.customerCompany || quote.customerName || 'Customer'}`,
            Keywords: 'Quotation, Material Handling, Aguatech, Goods Lift, Scissor Lift'
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const margin = 30;
        const pageWidth = doc.page.width; // 595.28 pt
        const pageHeight = doc.page.height; // 841.89 pt
        const contentWidth = pageWidth - margin * 2; // 535.28 pt

        const isFormat2 = format === 'TECHNO_COMMERCIAL';

        // =========================================================================
        // 1. EXACT LETTERHEAD (Pure White Background, Crisp Aguatech Credentials)
        // =========================================================================
        const logoPath = this.getLogoPath();
        const logoWidth = 105;
        const logoHeight = 44;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 24, { width: logoWidth });
          } catch {}
        }

        const textX = margin + logoWidth + 12; // ~147 pt
        const textWidth = pageWidth - margin - textX; // ~418 pt

        let curY = 22;
        doc.fillColor('#000000').fontSize(13).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', textX, curY);
        curY = doc.y + 2;

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          textX,
          curY
        );
        curY = Math.max(doc.y + 5, 24 + logoHeight + 6);

        // Thin separator rule below header
        doc.moveTo(margin, curY).lineTo(margin + contentWidth, curY).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        curY += 5;

        // =========================================================================
        // 2. DOCUMENT BANNER STRIP: "QUOTATION"
        // =========================================================================
        const bannerHeight = 17;
        doc.rect(margin, curY, contentWidth, bannerHeight).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, bannerHeight).strokeColor('#0f172a').lineWidth(1).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          isFormat2 ? 'TECHNO-COMMERCIAL OFFER' : 'QUOTATION',
          margin,
          curY + 4,
          { width: contentWidth, align: 'center', characterSpacing: 2 }
        );
        curY += bannerHeight + 5;

        // =========================================================================
        // 3. TWO-COLUMN METADATA BOX (To / Buyer vs Quotation Details)
        // =========================================================================
        const col1Width = Math.floor(contentWidth * 0.52); // ~278 pt
        const col2Width = contentWidth - col1Width; // ~257 pt
        const boxStartY = curY;

        // Left Column (Buyer details)
        const clientCompany = safePdfString(quote.customerCompany || quote.customerName || 'Valued Client');
        const clientAddress = safePdfString(quote.customerAddress || 'Pune, Maharashtra');
        const contactPerson = safePdfString(quote.customerName || 'N/A');
        const contactPhone = safePdfString(quote.customerPhone || 'N/A');
        const contactEmail = safePdfString(quote.customerEmail || 'N/A');
        const contactGst = safePdfString(quote.customerGst || 'Unregistered');

        // Measure Left Column Height
        doc.font('Helvetica-Bold').fontSize(7);
        const toH = 9;
        doc.font('Helvetica-Bold').fontSize(8.5);
        const compH = doc.heightOfString(`M/s: ${clientCompany}`, { width: col1Width - 14 });
        doc.font('Helvetica').fontSize(7.5);
        const addrH = doc.heightOfString(clientAddress, { width: col1Width - 14 });
        const contactH = 9 + 9;

        const leftColHeight = 6 + toH + compH + 2 + addrH + 4 + 1 + 4 + contactH + 6;

        // Right Column (Quotation details)
        const quoteDate = quote.createdAt ? new Date(quote.createdAt).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
        const rightRows: Array<[string, string, boolean]> = [
          ['Quotation No.:', quote.quotationNumber || 'AEPL/26/CE-0371', true],
          ['Date:', quoteDate, false],
          ['Enquiry No.:', quote.leadId ? 'Mail / Inbound Lead' : 'Direct Inquiry', false],
          ['Enquiry Date:', quoteDate, false]
        ];
        const rightColHeight = 6 + rightRows.length * 14 + 6;

        const metaBoxHeight = Math.max(leftColHeight, rightColHeight, 72);

        // Draw Box & Vertical Divider
        doc.rect(margin, boxStartY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + col1Width, boxStartY).lineTo(margin + col1Width, boxStartY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        // Render Left Column
        let leftY = boxStartY + 5;
        const leftPadX = margin + 7;
        doc.fillColor('#64748b').fontSize(7).font('Helvetica-Bold').text('TO,', leftPadX, leftY);
        leftY += toH;

        doc.fillColor('#000000').fontSize(8.5).font('Helvetica-Bold').text(`M/s: ${clientCompany}`, leftPadX, leftY, { width: col1Width - 14 });
        leftY += compH + 2;

        doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(clientAddress, leftPadX, leftY, { width: col1Width - 14 });
        leftY += addrH + 4;

        doc.moveTo(leftPadX, leftY).lineTo(margin + col1Width - 7, leftY).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        leftY += 4;

        doc.fillColor('#334155').fontSize(7).font('Helvetica').text(`Contact Person: ${contactPerson}  |  Mob No.: ${contactPhone}`, leftPadX, leftY, { width: col1Width - 14 });
        leftY += 9;
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text(`Email: ${contactEmail}  |  GSTIN: ${contactGst}`, leftPadX, leftY, { width: col1Width - 14 });

        // Render Right Column
        const rightPadX = margin + col1Width + 8;
        const rightContentW = col2Width - 16;
        let rightY = boxStartY + 6;

        rightRows.forEach(([lbl, val, isBold], idx) => {
          doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(lbl, rightPadX, rightY);
          doc.fillColor(isBold ? '#0f172a' : '#1e293b').fontSize(7.5).font(isBold ? 'Helvetica-Bold' : 'Helvetica').text(
            val,
            rightPadX + 75,
            rightY,
            { width: rightContentW - 75, align: 'right' }
          );
          rightY += 14;
          if (idx < rightRows.length - 1) {
            doc.moveTo(rightPadX, rightY - 2).lineTo(rightPadX + rightContentW, rightY - 2).strokeColor('#f1f5f9').lineWidth(0.5).stroke();
          }
        });

        curY = boxStartY + metaBoxHeight + 5;

        // =========================================================================
        // 4. ITEMS SCHEDULE TABLE (Exact CRM 6-Column Layout)
        // =========================================================================
        const colWidths = {
          desc: 228,
          hsn: 55,
          qty: 36,
          rate: 73,
          total: 73,
          remark: contentWidth - (228 + 55 + 36 + 73 + 73) // 70.28 pt
        };

        // Table Header
        const thHeight = 16;
        doc.rect(margin, curY, contentWidth, thHeight).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, thHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();

        let headerColX = margin;
        doc.fillColor('#0f172a').fontSize(7.2).font('Helvetica-Bold');
        doc.text('Item type & Technical Scope', headerColX + 5, curY + 4, { width: colWidths.desc - 10 });
        headerColX += colWidths.desc;
        doc.text('HSN Code', headerColX, curY + 4, { width: colWidths.hsn, align: 'center' });
        headerColX += colWidths.hsn;
        doc.text('Qty.', headerColX, curY + 4, { width: colWidths.qty, align: 'center' });
        headerColX += colWidths.qty;
        doc.text('Unit Price (Rs.)', headerColX, curY + 4, { width: colWidths.rate - 4, align: 'right' });
        headerColX += colWidths.rate;
        doc.text('Total Value (Rs.)', headerColX, curY + 4, { width: colWidths.total - 4, align: 'right' });
        headerColX += colWidths.total;
        doc.text('Remark (Delivery)', headerColX, curY + 4, { width: colWidths.remark, align: 'center' });

        curY += thHeight;

        // Table Rows
        const rawItems = quote.items && quote.items.length > 0
          ? quote.items
          : [{ description: quote.lead?.productName || 'Material Handling Equipment', quantity: 1, unitRate: quote.taxableAmount || quote.subTotal, totalAmount: quote.taxableAmount || quote.subTotal }];

        rawItems.forEach((it: any) => {
          // Extract Model Code
          let modelCode = '';
          let uom = 'NOS';
          let deliveryRemark = it.itemDeliveryRemark || quote.deliveryTerms || DEFAULT_DELIVERY_PERIOD;
          let bullets = getItemBullets(it);

          if (it.itemSpecsJson) {
            try {
              const parsed = typeof it.itemSpecsJson === 'string' ? JSON.parse(it.itemSpecsJson) : it.itemSpecsJson;
              if (parsed.modelCode) modelCode = parsed.modelCode;
              if (parsed.uom) uom = parsed.uom;
              if (parsed.itemDeliveryRemark) deliveryRemark = parsed.itemDeliveryRemark;
            } catch {}
          }

          if (!modelCode && it.product?.itemCode) modelCode = it.product.itemCode;
          if (!modelCode && (it.description || '').includes('AEGL')) {
            const m = (it.description || '').match(/\((AEGL[^\)]+)\)/i);
            if (m) modelCode = m[1];
          }

          const safeDesc = safePdfString(it.description || it.product?.name || 'Industrial Equipment');
          const safeBullets = bullets.map((b: string) => safePdfString(b)).filter(Boolean);
          const safeModelCode = safePdfString(modelCode);
          const safeDeliveryRemark = safePdfString(deliveryRemark);
          const safeUom = safePdfString(uom) || 'NOS';

          // Measure Exact Height Required for Description Column
          const descInnerW = colWidths.desc - 10;
          let cellCalcH = 6; // top padding
          if (safeModelCode) {
            cellCalcH += 12; // badge height + gap
          }
          doc.font('Helvetica-Bold').fontSize(8);
          const titleH = doc.heightOfString(safeDesc, { width: descInnerW, lineGap: 1.5 });
          cellCalcH += titleH + 4;

          doc.font('Helvetica').fontSize(7);
          const bulletHeights: number[] = [];
          safeBullets.forEach((b: string) => {
            const bH = doc.heightOfString(b, { width: descInnerW - 10, lineGap: 1.2 });
            bulletHeights.push(bH);
            cellCalcH += bH + 2.5;
          });
          cellCalcH += 6; // bottom padding

          const rowHeight = Math.max(cellCalcH, 65);

          // Check if item fits on page
          if (curY + rowHeight > pageHeight - margin - 40) {
            doc.addPage({ size: 'A4', margin: 30 });
            curY = margin + 10;
          }

          const rowStartY = curY;

          // Draw Row Bounding Box & Vertical Borders
          doc.rect(margin, rowStartY, contentWidth, rowHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

          let divLineX = margin;
          [colWidths.desc, colWidths.hsn, colWidths.qty, colWidths.rate, colWidths.total].forEach((w) => {
            divLineX += w;
            doc.moveTo(divLineX, rowStartY).lineTo(divLineX, rowStartY + rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          });

          // 1. Column: Description & Bullets
          let itemDrawY = rowStartY + 5;
          const itemDrawX = margin + 5;

          if (safeModelCode) {
            const badgeLabel = `Model: ${safeModelCode}`;
            doc.font('Helvetica-Bold').fontSize(6);
            const badgeW = Math.min(descInnerW, Math.max(58, doc.widthOfString(badgeLabel) + 10));
            doc.roundedRect(itemDrawX, itemDrawY, badgeW, 9.5, 2).fill('#f1f5f9');
            doc.roundedRect(itemDrawX, itemDrawY, badgeW, 9.5, 2).strokeColor('#cbd5e1').lineWidth(0.4).stroke();
            doc.fillColor('#0f172a').fontSize(6).font('Helvetica-Bold').text(badgeLabel, itemDrawX + 5, itemDrawY + 1.8);
            itemDrawY += 12;
          }

          doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text(
            safeDesc,
            itemDrawX,
            itemDrawY,
            { width: descInnerW, lineGap: 1.5 }
          );
          itemDrawY = doc.y + 3;

          doc.fillColor('#334155').fontSize(7).font('Helvetica');
          safeBullets.forEach((bText: string) => {
            // Draw neat circle bullet dot
            doc.circle(itemDrawX + 3, itemDrawY + 3.5, 1.2).fill('#475569');
            // Draw bullet text
            doc.fillColor('#334155').text(bText, itemDrawX + 8, itemDrawY, { width: descInnerW - 10, lineGap: 1.2 });
            itemDrawY = doc.y + 2;
          });

          // 2. Column: HSN
          const hsnText = safePdfString(it.hsnCode || '84281019');
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(
            hsnText,
            margin + colWidths.desc,
            rowStartY + 12,
            { width: colWidths.hsn, align: 'center' }
          );

          // 3. Column: Qty
          doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(
            `${it.quantity || 1} ${safeUom}`,
            margin + colWidths.desc + colWidths.hsn,
            rowStartY + 12,
            { width: colWidths.qty, align: 'center' }
          );

          // 4. Column: Unit Price
          const unitRateVal = it.unitRate || it.taxableRate || 0;
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(
            `Rs. ${unitRateVal.toLocaleString('en-IN')}`,
            margin + colWidths.desc + colWidths.hsn + colWidths.qty,
            rowStartY + 12,
            { width: colWidths.rate - 4, align: 'right' }
          );

          // 5. Column: Total Value
          const totalVal = it.taxableRate || it.totalAmount || (unitRateVal * (it.quantity || 1));
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
            `Rs. ${totalVal.toLocaleString('en-IN')}`,
            margin + colWidths.desc + colWidths.hsn + colWidths.qty + colWidths.rate,
            rowStartY + 12,
            { width: colWidths.total - 4, align: 'right' }
          );

          // 6. Column: Remark (Delivery)
          doc.fillColor('#475569').fontSize(6.5).font('Helvetica').text(
            safeDeliveryRemark,
            margin + contentWidth - colWidths.remark + 2,
            rowStartY + 12,
            { width: colWidths.remark - 4, align: 'center' }
          );

          curY += rowHeight;
        });

        // =========================================================================
        // 5. TOTALS SECTION (Sub Total, GST 18%, INR Total)
        // =========================================================================
        const taxable = quote.taxableAmount || quote.subTotal || 0;
        const gstTotal = (quote.cgstAmount || 0) + (quote.sgstAmount || 0) + (quote.igstAmount || 0) || Math.round(taxable * 0.18);
        const grandTotal = quote.grandTotal || (taxable + gstTotal);

        const totalsLabelW = colWidths.desc + colWidths.hsn + colWidths.qty + colWidths.rate;

        // Sub Total Row
        doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.moveTo(margin + totalsLabelW, curY).lineTo(margin + totalsLabelW, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        doc.moveTo(margin + totalsLabelW + colWidths.total, curY).lineTo(margin + totalsLabelW + colWidths.total, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Sub Total:', margin, curY + 3.5, { width: totalsLabelW - 6, align: 'right' });
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${taxable.toLocaleString('en-IN')}`, margin + totalsLabelW, curY + 3.5, { width: colWidths.total - 4, align: 'right' });
        curY += 14;

        // GST 18% Row
        doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.moveTo(margin + totalsLabelW, curY).lineTo(margin + totalsLabelW, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        doc.moveTo(margin + totalsLabelW + colWidths.total, curY).lineTo(margin + totalsLabelW + colWidths.total, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('GST 18%:', margin, curY + 3.5, { width: totalsLabelW - 6, align: 'right' });
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${gstTotal.toLocaleString('en-IN')}`, margin + totalsLabelW, curY + 3.5, { width: colWidths.total - 4, align: 'right' });
        curY += 14;

        // Grand Total Row
        const grandTotalH = 17;
        doc.rect(margin, curY, contentWidth, grandTotalH).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, grandTotalH).strokeColor('#0f172a').lineWidth(1).stroke();
        doc.moveTo(margin + totalsLabelW, curY).lineTo(margin + totalsLabelW, curY + grandTotalH).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + totalsLabelW + colWidths.total, curY).lineTo(margin + totalsLabelW + colWidths.total, curY + grandTotalH).strokeColor('#0f172a').lineWidth(0.8).stroke();

        doc.fillColor('#000000').fontSize(8.5).font('Helvetica-Bold').text('Total:', margin, curY + 4, { width: totalsLabelW - 6, align: 'right' });
        doc.fillColor('#7e22ce').fontSize(8.5).font('Helvetica-Bold').text(`Rs. ${grandTotal.toLocaleString('en-IN')}`, margin + totalsLabelW, curY + 4, { width: colWidths.total - 4, align: 'right' });
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('INR Total', margin + totalsLabelW + colWidths.total, curY + 4.5, { width: colWidths.remark, align: 'center' });
        curY += grandTotalH + 6;

        // =========================================================================
        // 6. GENERAL TERMS AND CONDITIONS TABLE
        // =========================================================================
        const termsList = getGeneralTerms(quote);
        const termsHeaderH = 15;

        // Check if terms fit on this page, or add page
        if (curY + 160 > pageHeight - margin) {
          doc.addPage({ size: 'A4', margin: 30 });
          curY = margin + 15;
        }

        doc.rect(margin, curY, contentWidth, termsHeaderH).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, termsHeaderH).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text(
          'GENERAL TERMS AND CONDITIONS',
          margin,
          curY + 3.5,
          { width: contentWidth, align: 'center', characterSpacing: 1 }
        );
        curY += termsHeaderH;

        const termCol1W = 160;
        const termCol2W = contentWidth - termCol1W;

        termsList.forEach(([lbl, val], idx) => {
          const safeVal = safePdfString(val);
          doc.font('Helvetica').fontSize(6.8);
          const valH = doc.heightOfString(`: ${safeVal}`, { width: termCol2W - 8, lineGap: 1 });
          const rowH = Math.max(valH + 5, 12);

          // Alternating background
          if (idx % 2 === 1) {
            doc.rect(margin, curY, contentWidth, rowH).fill('#f8fafc');
          }
          doc.rect(margin, curY, contentWidth, rowH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

          doc.fillColor('#0f172a').fontSize(6.8).font('Helvetica-Bold').text(lbl, margin + 6, curY + 2.5, { width: termCol1W - 8 });
          doc.fillColor('#334155').fontSize(6.8).font('Helvetica').text(`: ${safeVal}`, margin + termCol1W, curY + 2.5, { width: termCol2W - 8, lineGap: 1 });

          curY += rowH;
        });

        curY += 8;

        // =========================================================================
        // 7. BANK DETAILS & AUTHORIZED SIGNATORY (Bottom Section)
        // =========================================================================
        if (curY + 50 > pageHeight - margin) {
          doc.addPage({ size: 'A4', margin: 30 });
          curY = margin + 15;
        }

        const sigColWidth = 200;
        const bankColWidth = contentWidth - sigColWidth;

        // Bank Details (Left)
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('Company Banking Details for RTGS/NEFT:', margin, curY);
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text('Bank: ICICI Bank Limited | Branch: Pune Vimannagar', margin, curY + 10);
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text('Current A/c No.: 091505010175 | IFSC: ICIC0000915', margin, curY + 19);

        // Signatory (Right)
        const sigX = margin + bankColWidth;
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('For Aguatech Engineers Pvt. Ltd.', sigX, curY, { width: sigColWidth, align: 'right' });

        doc.moveTo(sigX + sigColWidth - 140, curY + 22).lineTo(sigX + sigColWidth, curY + 22).dash(2, { space: 2 }).strokeColor('#64748b').lineWidth(0.7).stroke();
        doc.undash();
        doc.fillColor('#475569').fontSize(7).font('Helvetica').text('(Authorized Signatory)', sigX, curY + 25, { width: sigColWidth, align: 'right' });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Generates official Sales Order (Order Acknowledgement) PDF
   */
  public static async generateSalesOrderPdf(order: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 30,
          info: {
            Title: `Order Acknowledgement ${order.orderNumber} — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Sales Order Acknowledgement for ${order.customerName}`
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const margin = 30;
        const contentWidth = pageWidth - margin * 2;

        const logoPath = this.getLogoPath();
        const logoWidth = 105;
        const logoHeight = 44;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 24, { width: logoWidth });
          } catch {}
        }

        const textX = margin + logoWidth + 12;
        const textWidth = pageWidth - margin - textX;

        let curY = 22;
        doc.fillColor('#000000').fontSize(13).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', textX, curY);
        curY = doc.y + 2;

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          textX,
          curY
        );
        curY = Math.max(doc.y + 5, 24 + logoHeight + 6);

        doc.moveTo(margin, curY).lineTo(margin + contentWidth, curY).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        curY += 5;

        const bannerHeight = 17;
        doc.rect(margin, curY, contentWidth, bannerHeight).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, bannerHeight).strokeColor('#0f172a').lineWidth(1).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          'OFFICIAL ORDER ACKNOWLEDGEMENT (OA)',
          margin,
          curY + 4,
          { width: contentWidth, align: 'center', characterSpacing: 1.5 }
        );
        curY += bannerHeight + 6;

        // Metadata Box
        const metaBoxHeight = 64;
        doc.rect(margin, curY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + contentWidth * 0.52, curY).lineTo(margin + contentWidth * 0.52, curY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CUSTOMER / BUYER:', margin + 8, curY + 6);
        doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold').text(order.customerCompany || order.customerName, margin + 8, curY + 17);
        if (order.customerPhone) {
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(`Phone: ${order.customerPhone}`, margin + 8, curY + 29);
        }

        const rX = margin + contentWidth * 0.52 + 8;
        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('OA Number:', rX, curY + 6);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(order.orderNumber, rX + 75, curY + 6);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('PO Reference:', rX, curY + 18);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(order.customerPoNumber || 'Confirmed Order', rX + 75, curY + 18);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Committed Delv:', rX, curY + 30);
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-GB') : '4-5 Weeks from PO', rX + 75, curY + 30);

        curY += metaBoxHeight + 8;

        // Production equipment table
        doc.rect(margin, curY, contentWidth, 16).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, 16).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold');
        doc.text('#', margin + 6, curY + 4);
        doc.text('Equipment Description', margin + 30, curY + 4);
        doc.text('Qty', margin + contentWidth - 120, curY + 4, { width: 30, align: 'center' });
        doc.text('Amount (Rs.)', margin + contentWidth - 85, curY + 4, { width: 80, align: 'right' });
        curY += 16;

        const items = order.quotation?.items || [{ description: 'Material Handling Equipment booked for production', quantity: 1, totalAmount: order.totalAmount }];
        items.forEach((it: any, i: number) => {
          doc.rect(margin, curY, contentWidth, 20).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(String(i + 1), margin + 6, curY + 5);
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(safePdfString(it.description || it.product?.name), margin + 30, curY + 5, { width: contentWidth - 160 });
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica').text(String(it.quantity || 1), margin + contentWidth - 120, curY + 5, { width: 30, align: 'center' });
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
            (it.totalAmount || order.totalAmount).toLocaleString('en-IN'),
            margin + contentWidth - 85,
            curY + 5,
            { width: 80, align: 'right' }
          );
          curY += 20;
        });

        // Totals Box
        curY += 4;
        const totalBoxW = 220;
        const tX = margin + contentWidth - totalBoxW;

        doc.rect(tX, curY, totalBoxW, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text('Total Order Value (Incl GST):', tX + 4, curY + 3);
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${order.totalAmount.toLocaleString('en-IN')}`, tX, curY + 3, { width: totalBoxW - 4, align: 'right' });
        curY += 14;

        doc.rect(tX, curY, totalBoxW, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text('Advance Received:', tX + 4, curY + 3);
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${(order.advanceReceived || 0).toLocaleString('en-IN')}`, tX, curY + 3, { width: totalBoxW - 4, align: 'right' });
        curY += 14;

        doc.rect(tX, curY, totalBoxW, 16).fill('#f1f5f9');
        doc.rect(tX, curY, totalBoxW, 16).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text('Balance Due at PDI:', tX + 4, curY + 4);
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text(`Rs. ${(order.balanceAmount || order.totalAmount - (order.advanceReceived || 0)).toLocaleString('en-IN')}`, tX, curY + 4, { width: totalBoxW - 4, align: 'right' });
        curY += 24;

        // Signatory Footer
        const bankX = margin;
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('Company Banking Details for RTGS/NEFT:', bankX, curY);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Bank: ICICI Bank Limited | Branch: Pune Vimannagar', bankX, curY + 10);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Current A/c No.: 091505010175 | IFSC: ICIC0000915', bankX, curY + 19);

        const signX = margin + contentWidth - 180;
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text('For Aguatech Engineers Pvt. Ltd.', signX, curY, { width: 180, align: 'right' });
        doc.moveTo(signX + 20, curY + 22).lineTo(margin + contentWidth, curY + 22).strokeColor('#cbd5e1').dash(2, { space: 2 }).stroke();
        doc.undash();
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('(Authorized Signatory)', signX, curY + 25, { width: 180, align: 'right' });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Generates official Annual Maintenance Contract (AMC) Agreement PDF
   */
  public static async generateAmcPdf(amc: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 30,
          info: {
            Title: `AMC Contract ${amc.contractNumber} — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Annual Maintenance Contract for ${amc.customerName}`
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const margin = 30;
        const contentWidth = pageWidth - margin * 2;

        const logoPath = this.getLogoPath();
        const logoWidth = 105;
        const logoHeight = 44;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 24, { width: logoWidth });
          } catch {}
        }

        const textX = margin + logoWidth + 12;
        const textWidth = pageWidth - margin - textX;

        let curY = 22;
        doc.fillColor('#000000').fontSize(13).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', textX, curY);
        curY = doc.y + 2;

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          textX,
          curY
        );
        curY = Math.max(doc.y + 5, 24 + logoHeight + 6);

        doc.moveTo(margin, curY).lineTo(margin + contentWidth, curY).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        curY += 5;

        const bannerHeight = 17;
        doc.rect(margin, curY, contentWidth, bannerHeight).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, bannerHeight).strokeColor('#0f172a').lineWidth(1).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          'ANNUAL MAINTENANCE CONTRACT (AMC) AGREEMENT',
          margin,
          curY + 4,
          { width: contentWidth, align: 'center', characterSpacing: 1.2 }
        );
        curY += bannerHeight + 6;

        // Metadata
        const metaBoxHeight = 60;
        doc.rect(margin, curY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + contentWidth * 0.52, curY).lineTo(margin + contentWidth * 0.52, curY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CLIENT DETAILS:', margin + 8, curY + 6);
        doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold').text(amc.customerName || 'Valued Client', margin + 8, curY + 17);

        const rX = margin + contentWidth * 0.52 + 8;
        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Contract No:', rX, curY + 6);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(amc.contractNumber, rX + 75, curY + 6);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Plan Type:', rX, curY + 18);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(amc.planType || 'COMPREHENSIVE', rX + 75, curY + 18);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Valid Period:', rX, curY + 30);
        const startStr = amc.startDate ? new Date(amc.startDate).toLocaleDateString('en-GB') : '-';
        const endStr = amc.endDate ? new Date(amc.endDate).toLocaleDateString('en-GB') : '-';
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(`${startStr} to ${endStr}`, rX + 75, curY + 30);

        curY += metaBoxHeight + 8;

        // Machine details & visits
        doc.rect(margin, curY, contentWidth, 16).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, 16).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold');
        doc.text('Equipment Serial / Model', margin + 8, curY + 4);
        doc.text('Visits Included', margin + contentWidth - 180, curY + 4, { width: 80, align: 'center' });
        doc.text('Contract Value (Rs.)', margin + contentWidth - 95, curY + 4, { width: 90, align: 'right' });
        curY += 16;

        doc.rect(margin, curY, contentWidth, 22).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        const machDesc = amc.machineSerial ? `${amc.machineSerial.serialNumber} — ${amc.machineSerial.product?.name || 'MHE Equipment'}` : 'All Plant Material Handling Equipment';
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(machDesc, margin + 8, curY + 6, { width: contentWidth - 190 });
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica').text(`${amc.visitsIncluded || 4} Mandatory Preventive Visits`, margin + contentWidth - 180, curY + 6, { width: 80, align: 'center' });
        doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text(`Rs. ${(amc.contractValue || 0).toLocaleString('en-IN')}`, margin + contentWidth - 95, curY + 6, { width: 90, align: 'right' });
        curY += 30;

        // Terms
        doc.rect(margin, curY, contentWidth, 15).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, 15).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text('AMC SERVICE SCOPE & SLA', margin, curY + 4, { width: contentWidth, align: 'center' });
        curY += 15;

        const amcTerms = [
          ['Breakdown Attendance', 'Technician deputed within 24 hours of ticket registration in Pune / MH industrial belt'],
          ['Preventive Maintenance', 'Periodic quarterly lubrication, rope tensioning, limit switch & electrical panel inspection'],
          ['Genuine Spares Support', 'Original Aguatech factory spares supplied at priority discounted AMC tariff'],
          ['Safety Certification', 'Annual load test review & preventive safety compliance certificate issued']
        ];

        amcTerms.forEach(([lbl, val], idx) => {
          doc.rect(margin, curY, contentWidth, 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          doc.fillColor('#0f172a').fontSize(7).font('Helvetica-Bold').text(lbl, margin + 6, curY + 3.5, { width: 140 });
          doc.fillColor('#334155').fontSize(7).font('Helvetica').text(`: ${val}`, margin + 148, curY + 3.5, { width: contentWidth - 156 });
          curY += 14;
        });

        curY += 15;

        // Signatory Footer
        const bankX = margin;
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('Company Banking Details for RTGS/NEFT:', bankX, curY);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Bank: ICICI Bank Limited | Branch: Pune Vimannagar', bankX, curY + 10);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Current A/c No.: 091505010175 | IFSC: ICIC0000915', bankX, curY + 19);

        const signX = margin + contentWidth - 180;
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text('For Aguatech Engineers Pvt. Ltd.', signX, curY, { width: 180, align: 'right' });
        doc.moveTo(signX + 20, curY + 22).lineTo(margin + contentWidth, curY + 22).strokeColor('#cbd5e1').dash(2, { space: 2 }).stroke();
        doc.undash();
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('(Authorized Signatory)', signX, curY + 25, { width: 180, align: 'right' });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Generates official Service Engineer Work Completion Report PDF
   */
  public static async generateServiceReportPdf(ticket: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 30,
          info: {
            Title: `Service Report ${ticket.ticketNumber} — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Service Job Completion Sheet for ${ticket.customerName}`
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const margin = 30;
        const contentWidth = pageWidth - margin * 2;

        const logoPath = this.getLogoPath();
        const logoWidth = 105;
        const logoHeight = 44;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 24, { width: logoWidth });
          } catch {}
        }

        const textX = margin + logoWidth + 12;
        const textWidth = pageWidth - margin - textX;

        let curY = 22;
        doc.fillColor('#000000').fontSize(13).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', textX, curY);
        curY = doc.y + 2;

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          textX,
          curY,
          { width: textWidth, lineGap: 1.5 }
        );
        curY = doc.y + 2;

        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          textX,
          curY
        );
        curY = Math.max(doc.y + 5, 24 + logoHeight + 6);

        doc.moveTo(margin, curY).lineTo(margin + contentWidth, curY).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        curY += 5;

        const bannerHeight = 17;
        doc.rect(margin, curY, contentWidth, bannerHeight).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, bannerHeight).strokeColor('#0f172a').lineWidth(1).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          'FIELD SERVICE & PREVENTIVE MAINTENANCE REPORT',
          margin,
          curY + 4,
          { width: contentWidth, align: 'center', characterSpacing: 1.2 }
        );
        curY += bannerHeight + 6;

        // Ticket details
        const metaBoxHeight = 56;
        doc.rect(margin, curY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + contentWidth * 0.52, curY).lineTo(margin + contentWidth * 0.52, curY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CLIENT SITE / MACHINE LOCATION:', margin + 8, curY + 6);
        doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold').text(ticket.customerName || 'Client Site', margin + 8, curY + 17);

        const rX = margin + contentWidth * 0.52 + 8;
        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Ticket No:', rX, curY + 6);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(ticket.ticketNumber, rX + 75, curY + 6);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Service Date:', rX, curY + 18);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica').text(new Date().toLocaleDateString('en-GB'), rX + 75, curY + 18);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Service Engineer:', rX, curY + 30);
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(ticket.assignedEngineer?.name || 'Authorized Field Engineer', rX + 75, curY + 30);

        curY += metaBoxHeight + 8;

        // Observations Box
        doc.rect(margin, curY, contentWidth, 75).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.rect(margin, curY, contentWidth, 14).fill('#e2e8f0');
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('ISSUE REPORTED & FIELD OBSERVATIONS:', margin + 6, curY + 3);
        doc.fillColor('#1e293b').fontSize(7.5).font('Helvetica').text(ticket.description || 'Routine preventive maintenance and inspection executed.', margin + 6, curY + 18, { width: contentWidth - 12 });
        curY += 80;

        // Work carried out
        doc.rect(margin, curY, contentWidth, 75).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.rect(margin, curY, contentWidth, 14).fill('#e2e8f0');
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('ACTION TAKEN & SPARES REPLACED:', margin + 6, curY + 3);
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(ticket.resolutionNotes || 'All electrical safeties, hydraulic pressure limits, and mechanical interlocks tested OK. Handed over to client in prime running order.', margin + 6, curY + 18, { width: contentWidth - 12 });
        curY += 90;

        // Signatures
        const sW = (contentWidth - 20) / 2;
        doc.rect(margin, curY, sW, 55).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text("Customer Representative's Signature & Stamp:", margin + 6, curY + 5);
        doc.fillColor('#64748b').fontSize(6.5).font('Helvetica').text('Name: ______________________  Date: _________', margin + 6, curY + 42);

        doc.rect(margin + sW + 20, curY, sW, 55).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text("Aguatech Service Engineer's Signature:", margin + sW + 26, curY + 5);
        doc.fillColor('#64748b').fontSize(6.5).font('Helvetica').text('Engineer ID: _________________ Status: COMPLETED', margin + sW + 26, curY + 42);

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
