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
    } catch { }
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
        } catch { }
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
    } catch { }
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
    ['Installation & Commissioning', quote.installationCommissioning || 'At Actual additional'],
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
          } catch { }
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
            } catch { }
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
        // 5. TOTALS SECTION (Basic Sub Total, Discount if applied, Taxable Sub Total, GST 18%, INR Total)
        // =========================================================================
        let discountLabel = 'Less: Special Discount:';
        try {
          const parsedNotes = quote.specificationsNotes ? JSON.parse(quote.specificationsNotes) : {};
          if (parsedNotes?.discountType === 'PERCENT' && Number(parsedNotes?.discountValue) > 0) {
            discountLabel = `Less: Special Discount (${parsedNotes.discountValue}%):`;
          }
        } catch { }

        const rawDiscountAmt = Math.max(0, Number(quote.discountAmount) || 0);
        const computedItemsSum = rawItems.reduce(
          (sum: number, it: any) => sum + Number(it.taxableRate || ((it.unitRate || 0) * (it.quantity || 1)) || 0),
          0
        );
        const basicSubTotal = Number(quote.subTotal) > 0 ? Number(quote.subTotal) : (computedItemsSum || Number(quote.taxableAmount || 0));
        const taxable = quote.taxableAmount !== undefined && quote.taxableAmount !== null
          ? Number(quote.taxableAmount)
          : Math.max(0, basicSubTotal - rawDiscountAmt);
        const gstTotal = (quote.cgstAmount || 0) + (quote.sgstAmount || 0) + (quote.igstAmount || 0) || Math.round(taxable * 0.18);
        const grandTotal = quote.grandTotal || (taxable + gstTotal);

        const totalsLabelW = colWidths.desc + colWidths.hsn + colWidths.qty + colWidths.rate;

        if (rawDiscountAmt > 0) {
          // Basic Sub Total (Before Discount)
          doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
          doc.moveTo(margin + totalsLabelW, curY).lineTo(margin + totalsLabelW, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          doc.moveTo(margin + totalsLabelW + colWidths.total, curY).lineTo(margin + totalsLabelW + colWidths.total, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

          doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Basic Sub Total:', margin, curY + 3.5, { width: totalsLabelW - 6, align: 'right' });
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${basicSubTotal.toLocaleString('en-IN')}`, margin + totalsLabelW, curY + 3.5, { width: colWidths.total - 4, align: 'right' });
          curY += 14;

          // Discount Row (Visible whenever discount > 0)
          doc.rect(margin, curY, contentWidth, 14).fill('#f0fdf4');
          doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
          doc.moveTo(margin + totalsLabelW, curY).lineTo(margin + totalsLabelW, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          doc.moveTo(margin + totalsLabelW + colWidths.total, curY).lineTo(margin + totalsLabelW + colWidths.total, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

          doc.fillColor('#15803d').fontSize(7.5).font('Helvetica-Bold').text(discountLabel, margin, curY + 3.5, { width: totalsLabelW - 6, align: 'right' });
          doc.fillColor('#15803d').fontSize(7.5).font('Helvetica-Bold').text(`- Rs. ${rawDiscountAmt.toLocaleString('en-IN')}`, margin + totalsLabelW, curY + 3.5, { width: colWidths.total - 4, align: 'right' });
          curY += 14;
        }

        // Taxable Sub Total Row
        doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.moveTo(margin + totalsLabelW, curY).lineTo(margin + totalsLabelW, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        doc.moveTo(margin + totalsLabelW + colWidths.total, curY).lineTo(margin + totalsLabelW + colWidths.total, curY + 14).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(rawDiscountAmt > 0 ? 'Taxable Sub Total:' : 'Sub Total:', margin, curY + 3.5, { width: totalsLabelW - 6, align: 'right' });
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
          } catch { }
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
        let oaMeta: Record<string, any> = {};
        if (order.specialInstructions) {
          try { oaMeta = JSON.parse(order.specialInstructions); } catch { }
        }
        const metaBoxHeight = 76;
        doc.rect(margin, curY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + contentWidth * 0.52, curY).lineTo(margin + contentWidth * 0.52, curY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CUSTOMER / BUYER:', margin + 8, curY + 6);
        doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold').text(order.customerCompany || order.customerName, margin + 8, curY + 17);
        if (order.customerPhone) {
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(`Phone: ${order.customerPhone}`, margin + 8, curY + 29);
        }
        const oaPayTerms = safePdfString(oaMeta.termsPayment || order.paymentTerms || 'As Agreed');
        doc.fillColor('#334155').fontSize(7).font('Helvetica-Bold').text(`Payment Terms: ${oaPayTerms}`, margin + 8, curY + 42, { width: contentWidth * 0.52 - 16 });

        const rX = margin + contentWidth * 0.52 + 8;
        const oaDateVal = order.orderDate ? new Date(order.orderDate).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
        const poDateVal = order.customerPoDate ? new Date(order.customerPoDate).toLocaleDateString('en-GB') : oaDateVal;
        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('OA Number & Date:', rX, curY + 6);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(`${order.orderNumber} (Dt: ${oaDateVal})`, rX + 78, curY + 6);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('PO Ref & Date:', rX, curY + 19);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(`${order.customerPoNumber || 'Confirmed'} (${poDateVal})`, rX + 78, curY + 19);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Committed Delv:', rX, curY + 32);
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(safePdfString(order.deliveryTerms || (order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-GB') : '4-5 Weeks from PO')), rX + 78, curY + 32, { width: contentWidth * 0.48 - 88 });

        if (oaMeta.piNumber) {
          doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('PI No. & Date:', rX, curY + 56);
          doc.fillColor('#0f172a').fontSize(7.2).font('Helvetica-Bold').text(`${oaMeta.piNumber}${oaMeta.piDate ? ` (${new Date(oaMeta.piDate).toLocaleDateString('en-GB')})` : ''}`, rX + 78, curY + 56);
        }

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
   * Generates official ERP-grade Proforma Invoice (PI) PDF for Advance Payment Processing
   */
  public static async generateProformaInvoicePdf(
    order: any,
    options?: {
      piNumber?: string;
      piDate?: string;
      milestoneTitle?: string;
      milestonePercent?: number;
      advanceAmount?: number;
      shippingAddress?: string;
      billingAddress?: string;
      paymentTermsSchedule?: string;
      notes?: string;
    }
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 30,
          info: {
            Title: `Proforma Invoice — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Proforma Invoice for ${order.customerCompany || order.customerName}`
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const pageWidth = doc.page.width;
        const margin = 30;
        const contentWidth = pageWidth - margin * 2;

        // Parse order metadata
        let orderMeta: Record<string, any> = {};
        if (order.specialInstructions) {
          try {
            orderMeta = JSON.parse(order.specialInstructions);
          } catch {
            orderMeta = { notes: order.specialInstructions };
          }
        }

        const billingAddr = safePdfString(options?.billingAddress || orderMeta.billingAddress || order.quotation?.customerAddress || (order as any).customer?.billingAddress || 'Factory: Gala no. 31, Surya Kirti Indl. Estate, Waliv Road, Vasai (East), Thane 401208');
        const shippingAddr = safePdfString(options?.shippingAddress || orderMeta.shippingAddress || (order as any).customer?.shippingAddress || billingAddr);
        const gstNo = safePdfString(orderMeta.customerGst || order.quotation?.customerGst || (order as any).customer?.gstin || '27AAKFV4299E1ZO');
        const panNo = safePdfString(orderMeta.panNo || (gstNo.length === 15 ? gstNo.slice(2, 12) : 'AAKFV4299E'));
        const contactPerson = safePdfString(order.customerName || 'Mr. Jerald Aranha');
        const contactPhone = safePdfString(order.customerPhone || '9821348614');

        const effectivePiNum = safePdfString(options?.piNumber || orderMeta.piNumber || (order.orderNumber ? order.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112'));
        const effectivePiDate = options?.piDate
          ? new Date(options.piDate).toLocaleDateString('en-GB')
          : (orderMeta.piDate ? new Date(orderMeta.piDate).toLocaleDateString('en-GB') : (order.orderDate ? new Date(order.orderDate).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')));
        const poNum = safePdfString(order.customerPoNumber || '26-27/92');
        const poDate = order.customerPoDate ? new Date(order.customerPoDate).toLocaleDateString('en-GB') : effectivePiDate;

        const milestoneTitle = options?.milestoneTitle || orderMeta.milestoneTitle;
        const paymentTermsSchedule = safePdfString(
          options?.paymentTermsSchedule ||
          orderMeta.paymentTermsSchedule ||
          order.paymentTerms ||
          orderMeta.termsPayment ||
          order.customer?.paymentTerms ||
          '20% Advance with PO, 60% + GST Before Dispatch Against PDI and 20% after Commissioning'
        );

        const advancePercent = options?.milestonePercent !== undefined
          ? Number(options.milestonePercent)
          : Number(orderMeta.advancePercent || 50);

        // Header
        const logoPath = this.getLogoPath();
        const logoWidth = 100;
        const logoHeight = 42;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 24, { width: logoWidth });
          } catch { }
        }

        const textX = margin + logoWidth + 12;
        const textWidth = pageWidth - margin - textX;

        let curY = 22;
        doc.fillColor('#000000').fontSize(12.5).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', textX, curY);
        curY = doc.y + 1.5;

        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text(
          'Register Office & Works - M. No.2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi-412207',
          textX,
          curY,
          { width: textWidth, lineGap: 1.2 }
        );
        curY = doc.y + 1.5;

        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914655 / 7030914656 | E-Mail : info@aguatech.in',
          textX,
          curY,
          { width: textWidth, lineGap: 1.2 }
        );
        curY = doc.y + 1.5;

        doc.fillColor('#000000').fontSize(7.2).font('Helvetica-Bold').text(
          'GST No: 27AAWCA1592J1Z2 , PAN No : AAWCA1592J',
          textX,
          curY
        );
        curY = Math.max(doc.y + 5, 24 + logoHeight + 6);

        // Green Title Banner
        const bannerHeight = 18;
        doc.rect(margin, curY, contentWidth, bannerHeight).fill('#15803d');
        const bannerTitle = milestoneTitle ? `PROFORMA INVOICE — [${milestoneTitle.toUpperCase()}]` : 'PROFORMA INVOICE';
        doc.fillColor('#ffffff').fontSize(10.5).font('Helvetica-Bold').text(
          bannerTitle,
          margin,
          curY + 4,
          { width: contentWidth, align: 'center', characterSpacing: 1.5 }
        );
        curY += bannerHeight + 5;

        // Bill To / Ship To & PI Metadata Grid
        const gridW = contentWidth;
        const leftW = gridW * 0.58;
        const rightW = gridW - leftW;
        const metaBoxH = 112;

        doc.rect(margin, curY, gridW, metaBoxH).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + leftW, curY).lineTo(margin + leftW, curY + metaBoxH).strokeColor('#0f172a').lineWidth(0.8).stroke();

        // Left: Bill To & Ship To
        const lX = margin + 6;
        let lY = curY + 4;
        doc.fillColor('#64748b').fontSize(7).font('Helvetica-Bold').text('Bill To,', lX, lY);
        doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text(safePdfString(order.customerCompany || order.customerName), lX, lY + 9);
        doc.fillColor('#334155').fontSize(6.8).font('Helvetica').text(billingAddr, lX, lY + 19, { width: leftW - 12, height: 16 });
        doc.fillColor('#0f172a').fontSize(6.8).font('Helvetica-Bold').text(`Customer GST No : ${gstNo}   PAN No : ${panNo}`, lX, lY + 36);
        doc.fillColor('#475569').fontSize(6.8).font('Helvetica').text(`Contact Person : ${contactPerson}   |   Contact Number : ${contactPhone}`, lX, lY + 45);

        // Divider
        doc.moveTo(margin, curY + 56).lineTo(margin + leftW, curY + 56).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        lY = curY + 59;
        doc.fillColor('#64748b').fontSize(7).font('Helvetica-Bold').text('Ship To,', lX, lY);
        doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text(safePdfString(order.customerCompany || order.customerName), lX, lY + 9);
        doc.fillColor('#334155').fontSize(6.8).font('Helvetica').text(shippingAddr, lX, lY + 19, { width: leftW - 12, height: 16 });
        doc.fillColor('#0f172a').fontSize(6.8).font('Helvetica-Bold').text(`Customer GST No : ${gstNo}   PAN No : ${panNo}`, lX, lY + 36);
        doc.fillColor('#475569').fontSize(6.8).font('Helvetica').text(`Contact Person : ${contactPerson}   |   Contact Number : ${contactPhone}`, lX, lY + 45);

        // Right: PI Metadata Box
        const rX = margin + leftW + 6;
        let rY = curY + 6;
        const rowH = 14;

        doc.fillColor('#475569').fontSize(7).font('Helvetica-Bold').text('PI No :', rX, rY);
        doc.fillColor('#15803d').fontSize(8).font('Helvetica-Bold').text(effectivePiNum, rX + 45, rY);

        doc.moveTo(margin + leftW, rY + rowH - 1).lineTo(margin + gridW, rY + rowH - 1).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        rY += rowH;

        doc.fillColor('#475569').fontSize(7).font('Helvetica-Bold').text('Date :', rX, rY);
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica').text(effectivePiDate, rX + 45, rY);

        doc.moveTo(margin + leftW, rY + rowH - 1).lineTo(margin + gridW, rY + rowH - 1).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        rY += rowH;

        doc.fillColor('#475569').fontSize(7).font('Helvetica-Bold').text('PO No :', rX, rY);
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(poNum, rX + 45, rY);

        doc.moveTo(margin + leftW, rY + rowH - 1).lineTo(margin + gridW, rY + rowH - 1).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        rY += rowH;

        doc.fillColor('#475569').fontSize(7).font('Helvetica-Bold').text('PO Date :', rX, rY);
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica').text(poDate, rX + 45, rY);

        doc.moveTo(margin + leftW, rY + rowH - 1).lineTo(margin + gridW, rY + rowH - 1).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        rY += rowH;

        doc.fillColor('#475569').fontSize(7).font('Helvetica-Bold').text('Customer GST:', rX, rY);
        doc.fillColor('#000000').fontSize(7.2).font('Helvetica-Bold').text(gstNo, rX + 60, rY);

        doc.moveTo(margin + leftW, rY + rowH - 1).lineTo(margin + gridW, rY + rowH - 1).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        rY += rowH;

        doc.fillColor('#475569').fontSize(7).font('Helvetica-Bold').text('PAN No :', rX, rY);
        doc.fillColor('#000000').fontSize(7.2).font('Helvetica-Bold').text(panNo, rX + 60, rY);

        curY += metaBoxH + 6;

        // Items Table
        // Column widths: Sr(20), Item(205), Model(65), HSN(55), Qty(35), Unit(75), Total(80)
        const cSr = 20;
        const cItem = 205;
        const cModel = 65;
        const cHsn = 55;
        const cQty = 35;
        const cUnit = 75;
        const cTotal = 80;

        const thY = curY;
        const thH = 15;
        doc.rect(margin, thY, contentWidth, thH).fill('#1e293b');
        doc.fillColor('#ffffff').fontSize(7).font('Helvetica-Bold');
        doc.text('Sr.', margin + 3, thY + 4, { width: cSr - 4, align: 'center' });
        doc.text('Item Type / Name', margin + cSr + 4, thY + 4, { width: cItem - 8 });
        doc.text('Model No', margin + cSr + cItem + 2, thY + 4, { width: cModel - 4, align: 'center' });
        doc.text('HSN Code', margin + cSr + cItem + cModel + 2, thY + 4, { width: cHsn - 4, align: 'center' });
        doc.text('Qty', margin + cSr + cItem + cModel + cHsn + 2, thY + 4, { width: cQty - 4, align: 'center' });
        doc.text('Unit Price (Rs)', margin + cSr + cItem + cModel + cHsn + cQty + 2, thY + 4, { width: cUnit - 6, align: 'right' });
        doc.text('Total Value (Rs)', margin + cSr + cItem + cModel + cHsn + cQty + cUnit + 2, thY + 4, { width: cTotal - 6, align: 'right' });
        curY += thH;

        const items = (order.quotation?.items && order.quotation.items.length > 0)
          ? order.quotation.items
          : [{ description: 'Scissor Lift Table / Material Handling Equipment', quantity: 1, unitRate: order.totalAmount, taxableRate: order.totalAmount, totalAmount: order.totalAmount }];

        let basicSubTotal = 0;

        items.forEach((it: any, idx: number) => {
          let specs: any = {};
          if (it.itemSpecsJson) {
            try {
              specs = typeof it.itemSpecsJson === 'string' ? JSON.parse(it.itemSpecsJson) : it.itemSpecsJson;
            } catch { }
          }
          const modelCode = safePdfString(specs.modelCode || it.product?.itemCode || 'ASPS500');
          const hsnCode = safePdfString(it.hsnCode || '84279000');
          const qty = Number(it.quantity || 1).toFixed(3);
          const unitRate = Number(it.unitRate || it.taxableRate || order.totalAmount);
          const totalVal = Number(it.taxableRate || it.totalAmount || unitRate * Number(it.quantity || 1));
          basicSubTotal += totalVal;

          const rawBullets = specs.technicalScope || it.product?.description || getItemBullets(it).join('\n');
          const bullets = rawBullets.split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, 6);

          const rowStartY = curY;
          // Row height based on bullets
          const estimatedH = Math.max(38, 14 + bullets.length * 8.5);

          doc.rect(margin, rowStartY, contentWidth, estimatedH).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

          // Vertical column lines
          let vX = margin + cSr;
          doc.moveTo(vX, rowStartY).lineTo(vX, rowStartY + estimatedH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          vX += cItem;
          doc.moveTo(vX, rowStartY).lineTo(vX, rowStartY + estimatedH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          vX += cModel;
          doc.moveTo(vX, rowStartY).lineTo(vX, rowStartY + estimatedH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          vX += cHsn;
          doc.moveTo(vX, rowStartY).lineTo(vX, rowStartY + estimatedH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          vX += cQty;
          doc.moveTo(vX, rowStartY).lineTo(vX, rowStartY + estimatedH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          vX += cUnit;
          doc.moveTo(vX, rowStartY).lineTo(vX, rowStartY + estimatedH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

          // Cell contents
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(String(idx + 1), margin + 3, rowStartY + 5, { width: cSr - 6, align: 'center' });

          let itemY = rowStartY + 5;
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(safePdfString(it.description || it.product?.name || 'Material Handling Equipment'), margin + cSr + 4, itemY, { width: cItem - 8 });
          itemY = doc.y + 2;

          bullets.forEach((b: string) => {
            const cleanB = safePdfString(b.replace(/^[•\-]\s*/, ''));
            doc.fillColor('#475569').fontSize(6.5).font('Helvetica').text(`- ${cleanB}`, margin + cSr + 4, itemY, { width: cItem - 8 });
            itemY = doc.y + 1;
          });

          doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(modelCode, margin + cSr + cItem + 2, rowStartY + 6, { width: cModel - 4, align: 'center' });
          doc.fillColor('#334155').fontSize(7.2).font('Helvetica').text(hsnCode, margin + cSr + cItem + cModel + 2, rowStartY + 6, { width: cHsn - 4, align: 'center' });
          doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica').text(qty, margin + cSr + cItem + cModel + cHsn + 2, rowStartY + 6, { width: cQty - 4, align: 'center' });
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(unitRate.toFixed(2), margin + cSr + cItem + cModel + cHsn + cQty + 2, rowStartY + 6, { width: cUnit - 6, align: 'right' });
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(totalVal.toFixed(2), margin + cSr + cItem + cModel + cHsn + cQty + cUnit + 2, rowStartY + 6, { width: cTotal - 6, align: 'right' });

          curY += estimatedH;
        });

        // Totals & Taxes calculation
        const isInterstate = gstNo.length >= 2 && !gstNo.startsWith('27');
        const cgstRate = isInterstate ? 0 : 9.0;
        const sgstRate = isInterstate ? 0 : 9.0;
        const igstRate = isInterstate ? 18.0 : 0;

        const cgstAmt = Math.round(basicSubTotal * (cgstRate / 100));
        const sgstAmt = Math.round(basicSubTotal * (sgstRate / 100));
        const igstAmt = Math.round(basicSubTotal * (igstRate / 100));
        const taxTotal = cgstAmt + sgstAmt + igstAmt;
        const grandTotal = basicSubTotal + taxTotal;

        let demandAmt = Math.round(basicSubTotal * (advancePercent / 100));
        if (options?.advanceAmount !== undefined && Number(options.advanceAmount) > 0) {
          demandAmt = Number(options.advanceAmount);
        }
        const effectivePercent = options?.milestonePercent !== undefined
          ? Number(options.milestonePercent)
          : (basicSubTotal > 0 ? Math.round((demandAmt / basicSubTotal) * 100) : advancePercent);

        // Calculation block on right
        const sumTableW = 210;
        const sumTableX = margin + contentWidth - sumTableW;
        const sumH = 12;

        const drawSumRow = (label: string, valStr: string, isBold = false, isHighlight = false) => {
          if (isHighlight) {
            doc.rect(sumTableX, curY, sumTableW, sumH).fill('#f1f5f9');
          }
          doc.rect(sumTableX, curY, sumTableW, sumH).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
          doc.fillColor(isBold ? '#000000' : '#475569').fontSize(7).font(isBold ? 'Helvetica-Bold' : 'Helvetica').text(label, sumTableX + 4, curY + 2.5);
          doc.fillColor(isBold ? '#000000' : '#0f172a').fontSize(7).font(isBold ? 'Helvetica-Bold' : 'Helvetica').text(valStr, sumTableX, curY + 2.5, { width: sumTableW - 4, align: 'right' });
          curY += sumH;
        };

        curY += 2;
        const totalsStartY = curY;
        drawSumRow('Sub Total(Rs) :', basicSubTotal.toFixed(2), true);
        if (isInterstate) {
          drawSumRow('IGST 18.00% :', igstAmt.toFixed(2));
        } else {
          drawSumRow('CGST 9.00% :', cgstAmt.toFixed(2));
          drawSumRow('SGST 9.00% :', sgstAmt.toFixed(2));
        }
        drawSumRow('ROUND OFF/ADJ :', '0.00');
        drawSumRow('Grand Total :', grandTotal.toFixed(2), true, true);

        // Commercial terms on left side of totals
        const commTermsX = margin + 4;
        const commTermsW = sumTableX - margin - 8;
        let cTermY = totalsStartY + 2;
        doc.fillColor('#334155').fontSize(7).font('Helvetica-Bold').text('FREIGHT :', commTermsX, cTermY);
        doc.fillColor('#000000').fontSize(7).font('Helvetica').text('Included', commTermsX + 60, cTermY);
        cTermY += 12;

        doc.fillColor('#334155').fontSize(7).font('Helvetica-Bold').text('INSURANCE :', commTermsX, cTermY);
        doc.fillColor('#000000').fontSize(7).font('Helvetica').text('Included', commTermsX + 60, cTermY);
        cTermY += 12;

        doc.fillColor('#334155').fontSize(7).font('Helvetica-Bold').text('PAYMENT TERMS :', commTermsX, cTermY);
        doc.fillColor('#000000').fontSize(6.8).font('Helvetica').text(paymentTermsSchedule, commTermsX + 85, cTermY, { width: commTermsW - 85 });
        cTermY += 14;

        doc.fillColor('#334155').fontSize(7).font('Helvetica-Bold').text('ADVANCE RECEIVED(Rs) :', commTermsX, cTermY);
        doc.fillColor('#15803d').fontSize(7).font('Helvetica-Bold').text(`Rs. ${(order.advanceReceived || 0).toFixed(2)}`, commTermsX + 115, cTermY);

        curY = Math.max(curY, cTermY + 14) + 4;

        // HIGHLIGHTED YELLOW ADVANCE / MILESTONE PAYMENT BOX (Matching Document 2 PDF)
        const advBoxH = 34;
        doc.rect(margin, curY, contentWidth, advBoxH).fill('#fef9c3');
        doc.rect(margin, curY, contentWidth, advBoxH).strokeColor('#eab308').lineWidth(1).stroke();

        const demandHeader = milestoneTitle ? `DEMAND / ${milestoneTitle.toUpperCase()} :` : 'ADVANCE PAYMENT  :';
        doc.fillColor('#854d0e').fontSize(8).font('Helvetica-Bold').text(demandHeader, margin + 10, curY + 6);
        doc.fillColor('#713f12').fontSize(9.5).font('Helvetica-Bold').text(
          `${demandAmt.toFixed(2)}  (${effectivePercent}% demand on basic)`,
          margin + 175,
          curY + 5
        );

        doc.moveTo(margin + 6, curY + 18).lineTo(margin + contentWidth - 6, curY + 18).strokeColor('#fde047').lineWidth(0.5).stroke();

        doc.fillColor('#854d0e').fontSize(7.5).font('Helvetica-Bold').text('TOTAL (INR) in words  :', margin + 10, curY + 20);
        doc.fillColor('#713f12').fontSize(7.5).font('Helvetica-Bold').text(
          numberToWordsIndian(demandAmt),
          margin + 120,
          curY + 20,
          { width: contentWidth - 130 }
        );
        curY += advBoxH + 5;

        // Bank Deposit Notice Box
        const bankBoxH = 30;
        doc.rect(margin, curY, contentWidth, bankBoxH).fill('#f0fdf4');
        doc.rect(margin, curY, contentWidth, bankBoxH).strokeColor('#86efac').lineWidth(0.8).stroke();

        doc.fillColor('#166534').fontSize(7).font('Helvetica-Bold').text(
          'NOTE : You can deposit the above amount in our Current Account with ICICI Bank, Vimannagar Branch, Account No. 091505010175 and IFSC Code ICIC0000915. Please email the Bank Advice copy immediately.',
          margin + 8,
          curY + 5,
          { width: contentWidth - 16, lineGap: 1.5 }
        );
        curY += bankBoxH + 4;

        // Delivery & Interest Note
        doc.fillColor('#0f172a').fontSize(7).font('Helvetica-Bold').text('Delivery :', margin + 6, curY);
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text('Within 1-2 Weeks from advance payment confirmation', margin + 50, curY);
        curY += 10;

        doc.fillColor('#0f172a').fontSize(7).font('Helvetica-Bold').text('Note :', margin + 6, curY);
        doc.fillColor('#b91c1c').fontSize(7).font('Helvetica').text('Interest will be charged at prevailing rate charges by our bankers if invoice is not paid on the agreed due date.', margin + 35, curY);
        curY += 16;

        // Signatures
        const sigY = curY;
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text("Customer's Seal and Signature", margin + 10, sigY + 18);

        const sigRightX = margin + contentWidth - 180;
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('For, Aguatech Engineers Pvt Ltd', sigRightX, sigY, { width: 180, align: 'right' });
        doc.fillColor('#475569').fontSize(7).font('Helvetica').text('(Authorised Signatory)', sigRightX, sigY + 20, { width: 180, align: 'right' });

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
          } catch { }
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
          } catch { }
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
