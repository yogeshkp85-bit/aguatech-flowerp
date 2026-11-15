import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';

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
  const desc = (item.description || '').toLowerCase();
  if (desc.includes('goods lift') || desc.includes('winch') || desc.includes('hoist') || desc.includes('lift')) {
    return [
      '• Floor-Mounted Electric Hoist-Driven Industrial Goods Lift Rated 1000 Kg (1.0 Ton) SWL',
      '• MS Platform Cabin: 1500 x 1500 mm | Lift Height: 7000 mm (G+1 Landings)',
      '• 7.5 HP 415V 3-Phase Geared Electric Hoist Drive with Fail-Safe Electromagnetic Brake',
      '• Interlocked Collapsible Gates on Cabin & Landings + Dual Upper/Lower Limit Switches',
      '• Self-Supporting Steel Guide Tower Structure Eliminating High Civil Overhead Beams'
    ];
  } else if (desc.includes('scissor')) {
    return [
      '• Heavy-Duty Steel Scissor Arms with Self-Lubricating Bushings & Hard-Chromed Pins',
      '• Electro-Hydraulic Power Unit with High-Pressure Cylinder & Hose-Burst Check Valve',
      '• Anti-Skid Chequered Steel Platform with Safety Handrails & Removable Kick Plates',
      '• Upper and Lower Limit Safety Switches with Emergency Manual Lowering Valve'
    ];
  } else if (desc.includes('stacker') || desc.includes('pallet') || desc.includes('bopt')) {
    return [
      '• Heavy-Duty Mast Structure with High-Tensile Leaf Chains and Anti-Drop Safety Arrestor',
      '• Ergonomic Operating Tiller with Dual Butterfly Throttle & Safety Belly Reverse Button',
      '• Integrated Electro-Hydraulic Power Pack with Overload Relief and Speed Control'
    ];
  } else if (desc.includes('dock') || desc.includes('leveler')) {
    return [
      '• Heavy-Duty Electro-Hydraulic Dock Leveler with 10–15 Ton Dynamic Load Rating',
      '• High-Tensile Teardrop Anti-Skid Deck Plate with Dual Hydraulic Lift Cylinders',
      '• Automatic Velocity Fuse Safety Stop System and Emergency Maintenance Strut'
    ];
  }
  return [
    '• Heavy-Duty Industrial Structural Fabrication as per IS 2062 Grade A Standards',
    '• Factory Load Tested at 125% Rated Capacity Prior to Pre-Dispatch Release'
  ];
}

// Helper: Extract General Terms and Conditions
function getGeneralTerms(quote: any): Array<[string, string]> {
  const terms: Array<[string, string]> = [
    ['Price', 'Ex Works (Aguatech Wagholi, Pune)'],
    ["TAX's", 'GST 18% Extra as applicable'],
    ['Packing & Forwarding', '3% Extra'],
    ['Freight & Insurance', 'Extra at actual - To Customer Scope'],
    ['Validity', `${quote.validityDays || 30} days from quotation date`],
    ['Estimated Delivery Period', quote.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance'],
    ['Payment', quote.paymentTerms || '50% Advance with Purchase Order, 50% Before Dispatch Against PDI'],
    ['Installation & Commissioning', 'Included by Aguatech technical team'],
    ['Unloading, Storage & Movement', 'Your Scope (Client scope at erection site)'],
    ['All Civil & Electrical Works', 'Not Included (In your scope - power isolator & foundation)'],
    ['Warranty', quote.warrantyTerms || '12 Months Comprehensive Factory Warranty against manufacturing defects'],
    ['Important Note', 'Hydra crane, mobile crane and test weights are to be provided by buyer at site during installation.']
  ];

  if (quote.specificationsNotes) {
    try {
      const parsed = JSON.parse(quote.specificationsNotes);
      if (parsed.generalTerms && typeof parsed.generalTerms === 'object') {
        const gt = parsed.generalTerms;
        return [
          ['Price', gt.priceBasis || terms[0][1]],
          ["TAX's", gt.taxTerms || terms[1][1]],
          ['Packing & Forwarding', gt.packingTerms || terms[2][1]],
          ['Freight & Insurance', gt.freightInsurance || terms[3][1]],
          ['Validity', gt.validityDays ? `${gt.validityDays} days from quotation date` : terms[4][1]],
          ['Estimated Delivery Period', gt.deliveryPeriod || terms[5][1]],
          ['Payment', gt.paymentTerms || terms[6][1]],
          ['Installation & Commissioning', gt.installationCommissioning || terms[7][1]],
          ['Unloading, Storage & Movement', gt.unloadingStorage || terms[8][1]],
          ['All Civil & Electrical Works', gt.civilElectricalWorks || terms[9][1]],
          ['Warranty', gt.warrantyTerms || terms[10][1]],
          ['Important Note', gt.importantNote || terms[11][1]]
        ];
      }
    } catch {}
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
      path.resolve(__dirname, '../../client/public/aepl-logo.png')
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
          info: {
            Title: `Quotation ${quote.quotationNumber} — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Official Quotation for ${quote.customerName || 'Customer'}`,
            Keywords: 'Quotation, Material Handling, Aguatech, Goods Lift, Scissor Lift'
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const margin = 30;
        const contentWidth = pageWidth - margin * 2; // 535.28 pt

        const isFormat2 = format === 'TECHNO_COMMERCIAL';

        // -------------------------------------------------------------
        // 1. EXACT LETTERHEAD (White Background)
        // -------------------------------------------------------------
        const logoPath = this.getLogoPath();
        let headerTextX = margin;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 26, { width: 110 });
          } catch {}
          headerTextX = margin + 118;
        }

        doc.fillColor('#000000').fontSize(14).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', headerTextX, 26);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          headerTextX,
          42,
          { width: contentWidth - 118 }
        );
        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          headerTextX,
          53
        );
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          headerTextX,
          64
        );

        // Thin separator rule below header
        doc.rect(margin, 76, contentWidth, 0.5).fill('#cbd5e1');

        // -------------------------------------------------------------
        // 2. DOCUMENT BANNER STRIP: "QUOTATION"
        // -------------------------------------------------------------
        let curY = 80;
        doc.rect(margin, curY, contentWidth, 18).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, 18).strokeColor('#0f172a').lineWidth(1.2).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          isFormat2 ? 'TECHNO-COMMERCIAL OFFER' : 'QUOTATION',
          margin,
          curY + 4.5,
          { width: contentWidth, align: 'center', characterSpacing: 1.5 }
        );
        curY += 21;

        // -------------------------------------------------------------
        // 3. TWO-COLUMN METADATA BOX (To / Buyer vs Quotation Details)
        // -------------------------------------------------------------
        const metaBoxHeight = 68;
        const col1Width = contentWidth * 0.52;
        const col2Width = contentWidth * 0.48;

        doc.rect(margin, curY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + col1Width, curY).lineTo(margin + col1Width, curY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        // Left Column (Buyer details)
        const leftX = margin + 8;
        let leftY = curY + 6;
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('TO,', leftX, leftY);
        leftY += 9;
        const customerCompany = quote.customerCompany || quote.customerName || 'M/s: Valued Client';
        doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold').text(`M/s: ${customerCompany}`, leftX, leftY, { width: col1Width - 16 });
        leftY += 12;

        const customerAddress = quote.customerAddress || 'Pune, Maharashtra';
        doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(customerAddress, leftX, leftY, { width: col1Width - 16 });
        leftY += 10;

        doc.moveTo(leftX, leftY).lineTo(leftX + col1Width - 16, leftY).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        leftY += 4;

        doc.fillColor('#334155').fontSize(7).font('Helvetica').text(
          `Contact Person: ${quote.customerName || 'N/A'}  |  Mob No.: ${quote.customerPhone || 'N/A'}`,
          leftX,
          leftY,
          { width: col1Width - 16 }
        );
        leftY += 9;
        doc.text(
          `Email: ${quote.customerEmail || 'N/A'}  |  GSTIN: ${quote.customerGst || 'Unregistered'}`,
          leftX,
          leftY,
          { width: col1Width - 16 }
        );

        // Right Column (Quotation details)
        const rightX = margin + col1Width + 8;
        let rightY = curY + 6;
        const quoteDate = quote.createdAt ? new Date(quote.createdAt).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');

        const metaRows: Array<[string, string, boolean]> = [
          ['Quotation No.:', quote.quotationNumber, true],
          ['Date:', quoteDate, false],
          ['Enquiry No.:', quote.leadId ? 'Mail / Inbound Lead' : 'Direct Inquiry', false],
          ['Enquiry Date:', quoteDate, false]
        ];

        metaRows.forEach(([label, val, isBold], idx) => {
          doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(label, rightX, rightY);
          doc.fillColor(isBold ? '#0f172a' : '#334155').fontSize(7.5).font(isBold ? 'Helvetica-Bold' : 'Helvetica').text(
            val,
            rightX + 80,
            rightY,
            { width: col2Width - 96, align: 'right' }
          );
          rightY += 13;
          if (idx < metaRows.length - 1) {
            doc.moveTo(rightX, rightY - 2).lineTo(rightX + col2Width - 16, rightY - 2).strokeColor('#f1f5f9').lineWidth(0.5).stroke();
          }
        });

        curY += metaBoxHeight + 5;

        // -------------------------------------------------------------
        // 4. ITEMS SCHEDULE TABLE (Exact CRM Table Columns)
        // -------------------------------------------------------------
        // Columns:
        // 1. Item type & Technical Scope (~225pt)
        // 2. HSN Code (~55pt, center)
        // 3. Qty. (~35pt, center)
        // 4. Unit Price (₹) (~75pt, right)
        // 5. Total Value (₹) (~75pt, right)
        // 6. Remark (Delivery) (~70.28pt, center)
        const tableCols = {
          desc: 225,
          hsn: 55,
          qty: 35,
          rate: 75,
          total: 75,
          remark: contentWidth - (225 + 55 + 35 + 75 + 75) // ~70.28
        };

        const thHeight = 18;
        doc.rect(margin, curY, contentWidth, thHeight).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, thHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();

        let colX = margin;
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold');
        doc.text('Item type & Technical Scope', colX + 4, curY + 5, { width: tableCols.desc - 8 });
        colX += tableCols.desc;
        doc.text('HSN Code', colX, curY + 5, { width: tableCols.hsn, align: 'center' });
        colX += tableCols.hsn;
        doc.text('Qty.', colX, curY + 5, { width: tableCols.qty, align: 'center' });
        colX += tableCols.qty;
        doc.text('Unit Price (Rs.)', colX, curY + 5, { width: tableCols.rate - 4, align: 'right' });
        colX += tableCols.rate;
        doc.text('Total Value (Rs.)', colX, curY + 5, { width: tableCols.total - 4, align: 'right' });
        colX += tableCols.total;
        doc.text('Remark (Delivery)', colX, curY + 5, { width: tableCols.remark, align: 'center' });

        curY += thHeight;

        // Table Rows
        const items = quote.items && quote.items.length > 0
          ? quote.items
          : [{ description: quote.lead?.productName || 'Material Handling Equipment', quantity: 1, unitRate: quote.taxableAmount || quote.subTotal, totalAmount: quote.taxableAmount || quote.subTotal }];

        items.forEach((it: any) => {
          const bullets = getItemBullets(it);

          // Extract model code
          let modelCode = '';
          let uom = 'NOS';
          let deliveryRemark = it.itemDeliveryRemark || quote.deliveryTerms || 'Ex-Works Wagholi Pune';
          if (it.itemSpecsJson) {
            try {
              const parsed = typeof it.itemSpecsJson === 'string' ? JSON.parse(it.itemSpecsJson) : it.itemSpecsJson;
              if (parsed.modelCode) modelCode = parsed.modelCode;
              if (parsed.uom) uom = parsed.uom;
              if (parsed.itemDeliveryRemark) deliveryRemark = parsed.itemDeliveryRemark;
            } catch {}
          }
          if (!modelCode && it.product?.itemCode) {
            modelCode = it.product.itemCode;
          }
          if (!modelCode && (it.description || '').includes('AEGL')) {
            const m = (it.description || '').match(/\((AEGL[^\)]+)\)/i);
            if (m) modelCode = m[1];
          }

          // Calculate height needed for this item
          const itemTitleHeight = 14;
          const bulletsHeight = bullets.length * 10.5;
          const modelBadgeHeight = modelCode ? 13 : 0;
          const rowHeight = Math.max(modelBadgeHeight + itemTitleHeight + bulletsHeight + 10, 60);

          doc.rect(margin, curY, contentWidth, rowHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

          // Left border / inner vertical dividers
          let divX = margin + tableCols.desc;
          doc.moveTo(divX, curY).lineTo(divX, curY + rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          divX += tableCols.hsn;
          doc.moveTo(divX, curY).lineTo(divX, curY + rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          divX += tableCols.qty;
          doc.moveTo(divX, curY).lineTo(divX, curY + rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          divX += tableCols.rate;
          doc.moveTo(divX, curY).lineTo(divX, curY + rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          divX += tableCols.total;
          doc.moveTo(divX, curY).lineTo(divX, curY + rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

          // Cell 1: Model badge + Title + Bullets
          let itemY = curY + 4;
          if (modelCode) {
            doc.roundedRect(margin + 4, itemY, 78, 10, 2).fill('#f1f5f9');
            doc.roundedRect(margin + 4, itemY, 78, 10, 2).strokeColor('#cbd5e1').lineWidth(0.4).stroke();
            doc.fillColor('#0f172a').fontSize(6.5).font('Helvetica-Bold').text(`Model: ${modelCode}`, margin + 6, itemY + 1.5);
            itemY += 12;
          }

          doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text(
            it.description,
            margin + 4,
            itemY,
            { width: tableCols.desc - 8 }
          );
          itemY += 11;

          doc.fillColor('#334155').fontSize(7).font('Helvetica');
          bullets.forEach((b) => {
            doc.text(b.startsWith('•') ? b : `• ${b}`, margin + 4, itemY, { width: tableCols.desc - 8 });
            itemY += 9.5;
          });

          // Cell 2: HSN
          const hsnVal = it.hsnCode || '84281019';
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(
            hsnVal,
            margin + tableCols.desc,
            curY + 14,
            { width: tableCols.hsn, align: 'center' }
          );

          // Cell 3: Qty
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
            `${it.quantity || 1} ${uom}`,
            margin + tableCols.desc + tableCols.hsn,
            curY + 14,
            { width: tableCols.qty, align: 'center' }
          );

          // Cell 4: Unit Price
          const rateVal = it.unitRate || it.taxableRate || 0;
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(
            `Rs. ${rateVal.toLocaleString('en-IN')}`,
            margin + tableCols.desc + tableCols.hsn + tableCols.qty,
            curY + 14,
            { width: tableCols.rate - 4, align: 'right' }
          );

          // Cell 5: Total Value
          const totalVal = it.taxableRate || it.totalAmount || (rateVal * (it.quantity || 1));
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
            `Rs. ${totalVal.toLocaleString('en-IN')}`,
            margin + tableCols.desc + tableCols.hsn + tableCols.qty + tableCols.rate,
            curY + 14,
            { width: tableCols.total - 4, align: 'right' }
          );

          // Cell 6: Remark
          doc.fillColor('#334155').fontSize(7).font('Helvetica').text(
            deliveryRemark,
            margin + contentWidth - tableCols.remark,
            curY + 14,
            { width: tableCols.remark, align: 'center' }
          );

          curY += rowHeight;
        });

        // Totals Rows
        const spanWidth = tableCols.desc + tableCols.hsn + tableCols.qty + tableCols.rate;

        // Sub Total
        const subTotalVal = quote.taxableAmount || quote.subTotal || 0;
        doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text('Sub Total:', margin, curY + 3, { width: spanWidth - 6, align: 'right' });
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${subTotalVal.toLocaleString('en-IN')}`, margin + spanWidth, curY + 3, { width: tableCols.total - 4, align: 'right' });
        curY += 14;

        // GST 18%
        const gstVal = (quote.cgstAmount || 0) + (quote.sgstAmount || 0) + (quote.igstAmount || 0) || Math.round(subTotalVal * 0.18);
        doc.rect(margin, curY, contentWidth, 14).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text('GST 18%:', margin, curY + 3, { width: spanWidth - 6, align: 'right' });
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(`Rs. ${gstVal.toLocaleString('en-IN')}`, margin + spanWidth, curY + 3, { width: tableCols.total - 4, align: 'right' });
        curY += 14;

        // Total
        const grandTotalVal = quote.grandTotal || (subTotalVal + gstVal);
        doc.rect(margin, curY, contentWidth, 16).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, 16).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text('Total:', margin, curY + 3.5, { width: spanWidth - 6, align: 'right' });
        doc.fillColor('#581c87').fontSize(8.5).font('Helvetica-Bold').text(`Rs. ${grandTotalVal.toLocaleString('en-IN')}`, margin + spanWidth, curY + 3.5, { width: tableCols.total - 4, align: 'right' });
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text('INR Total', margin + spanWidth + tableCols.total, curY + 3.5, { width: tableCols.remark, align: 'center' });
        curY += 19;

        // -------------------------------------------------------------
        // 5. GENERAL TERMS AND CONDITIONS (Exact CRM Table)
        // -------------------------------------------------------------
        const generalTerms = getGeneralTerms(quote);
        const termsRowHeight = 11.5;
        const totalTermsHeight = 16 + generalTerms.length * termsRowHeight;

        // Check if terms fit on this page, or add page
        if (curY + totalTermsHeight + 50 > pageHeight - margin) {
          doc.addPage({ size: 'A4', margin: 30 });
          curY = margin;
        }

        doc.rect(margin, curY, contentWidth, 15).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, 15).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(8).font('Helvetica-Bold').text(
          'GENERAL TERMS AND CONDITIONS',
          margin,
          curY + 3.5,
          { width: contentWidth, align: 'center', characterSpacing: 1 }
        );
        curY += 15;

        generalTerms.forEach(([termTitle, termVal], idx) => {
          const bg = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
          doc.rect(margin, curY, contentWidth, termsRowHeight).fill(bg);
          doc.rect(margin, curY, contentWidth, termsRowHeight).strokeColor('#e2e8f0').lineWidth(0.4).stroke();

          doc.fillColor('#000000').fontSize(7).font('Helvetica-Bold').text(termTitle, margin + 6, curY + 2, { width: 140 });
          doc.fillColor('#334155').fontSize(7).font('Helvetica').text(`: ${termVal}`, margin + 148, curY + 2, { width: contentWidth - 156 });
          curY += termsRowHeight;
        });

        // -------------------------------------------------------------
        // 6. BANKING DETAILS & SIGNATORY BLOCK (Exact CRM Footer)
        // -------------------------------------------------------------
        const footerHeight = 48;
        if (curY + footerHeight + 10 > pageHeight - margin) {
          doc.addPage({ size: 'A4', margin: 30 });
          curY = margin + 10;
        } else {
          curY += 8;
        }

        // Left Side: ICICI Bank Details
        const bankX = margin;
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('Company Banking Details for RTGS/NEFT:', bankX, curY);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Bank: ICICI Bank Limited | Branch: Pune Vimannagar', bankX, curY + 11);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Current A/c No.: 091505010175 | IFSC: ICIC0000915', bankX, curY + 21);

        // Right Side: Authorized Signatory
        const signX = margin + contentWidth - 180;
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text('For Aguatech Engineers Pvt. Ltd.', signX, curY, { width: 180, align: 'right' });
        doc.moveTo(signX + 20, curY + 28).lineTo(margin + contentWidth, curY + 28).strokeColor('#cbd5e1').dash(2, { space: 2 }).stroke();
        doc.undash();
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('(Authorized Signatory)', signX, curY + 31, { width: 180, align: 'right' });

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
        let headerTextX = margin;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 26, { width: 110 });
          } catch {}
          headerTextX = margin + 118;
        }

        doc.fillColor('#000000').fontSize(14).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', headerTextX, 26);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          headerTextX,
          42,
          { width: contentWidth - 118 }
        );
        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          headerTextX,
          53
        );
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          headerTextX,
          64
        );

        doc.rect(margin, 76, contentWidth, 0.5).fill('#cbd5e1');

        let curY = 80;
        doc.rect(margin, curY, contentWidth, 18).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, 18).strokeColor('#0f172a').lineWidth(1.2).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          'OFFICIAL ORDER ACKNOWLEDGEMENT (OA)',
          margin,
          curY + 4.5,
          { width: contentWidth, align: 'center', characterSpacing: 1.5 }
        );
        curY += 21;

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
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-GB') : '2-3 Weeks from PO', rX + 75, curY + 30);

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
          doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(it.product?.name || it.description, margin + 30, curY + 5, { width: contentWidth - 160 });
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
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Bank: ICICI Bank Limited | Branch: Pune Vimannagar', bankX, curY + 11);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Current A/c No.: 091505010175 | IFSC: ICIC0000915', bankX, curY + 21);

        const signX = margin + contentWidth - 180;
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text('For Aguatech Engineers Pvt. Ltd.', signX, curY, { width: 180, align: 'right' });
        doc.moveTo(signX + 20, curY + 28).lineTo(margin + contentWidth, curY + 28).strokeColor('#cbd5e1').dash(2, { space: 2 }).stroke();
        doc.undash();
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('(Authorized Signatory)', signX, curY + 31, { width: 180, align: 'right' });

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
            Title: `AMC Agreement ${amc.contractNumber} — Aguatech Engineers`,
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
        let headerTextX = margin;
        if (logoPath) {
          try {
            doc.image(logoPath, margin, 26, { width: 110 });
          } catch {}
          headerTextX = margin + 118;
        }

        doc.fillColor('#000000').fontSize(14).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', headerTextX, 26);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text(
          'Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India',
          headerTextX,
          42,
          { width: contentWidth - 118 }
        );
        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text(
          'Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352',
          headerTextX,
          53
        );
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          'GSTIN: 27AAWCA1592J1Z2 (State: Maharashtra, Code: 27)',
          headerTextX,
          64
        );

        doc.rect(margin, 76, contentWidth, 0.5).fill('#cbd5e1');

        let curY = 80;
        doc.rect(margin, curY, contentWidth, 18).fill('#f1f5f9');
        doc.rect(margin, curY, contentWidth, 18).strokeColor('#0f172a').lineWidth(1.2).stroke();
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          'ANNUAL MAINTENANCE CONTRACT (AMC) AGREEMENT',
          margin,
          curY + 4.5,
          { width: contentWidth, align: 'center', characterSpacing: 1.5 }
        );
        curY += 21;

        // Metadata Box
        const metaBoxHeight = 64;
        doc.rect(margin, curY, contentWidth, metaBoxHeight).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.moveTo(margin + contentWidth * 0.52, curY).lineTo(margin + contentWidth * 0.52, curY + metaBoxHeight).strokeColor('#cbd5e1').lineWidth(0.5).stroke();

        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CLIENT / SUBSCRIBER:', margin + 8, curY + 6);
        doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold').text(amc.customerName || 'Valued Customer', margin + 8, curY + 17);
        if (amc.phone) {
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(`Phone: ${amc.phone} | ${amc.email || ''}`, margin + 8, curY + 29);
        }

        const rX = margin + contentWidth * 0.52 + 8;
        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Contract No:', rX, curY + 6);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(amc.contractNumber, rX + 70, curY + 6);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Plan Type   :', rX, curY + 18);
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(amc.contractType === 'COMPREHENSIVE' ? 'Comprehensive' : 'Non-Comprehensive', rX + 70, curY + 18);

        doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text('Visits/Year :', rX, curY + 30);
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica-Bold').text(`${amc.serviceVisitsPerYear || 4} Routine + Unlimited Breakdown`, rX + 70, curY + 30);

        curY += metaBoxHeight + 8;

        // Equipment covered table
        doc.rect(margin, curY, contentWidth, 16).fill('#e2e8f0');
        doc.rect(margin, curY, contentWidth, 16).strokeColor('#0f172a').lineWidth(0.8).stroke();
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold');
        doc.text('Equipment / Machinery Model', margin + 6, curY + 4);
        doc.text('Annual AMC Fee (Rs.)', margin + contentWidth - 110, curY + 4, { width: 100, align: 'right' });
        curY += 16;

        doc.rect(margin, curY, contentWidth, 20).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(amc.equipmentName || 'Industrial Material Handling Equipment', margin + 6, curY + 5);
        doc.fillColor('#000000').fontSize(7.5).font('Helvetica-Bold').text(
          (amc.totalAmount || 0).toLocaleString('en-IN'),
          margin + contentWidth - 110,
          curY + 5,
          { width: 100, align: 'right' }
        );
        curY += 24;

        // SLA
        doc.rect(margin, curY, contentWidth, 40).fill('#f8fafc');
        doc.rect(margin, curY, contentWidth, 40).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('SERVICE LEVEL AGREEMENT (SLA):', margin + 6, curY + 4);
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text(
          '1. Routine quarterly visits including lubrication, hydraulic testing, and safety limit switch inspection.\n2. Priority on-site technician response within 4 hours (Pune region) / 24 hours (Rest of Maharashtra).\n3. 24x7 Direct Technical Helpdesk: +91-7030914656 / service@aguatech.in',
          margin + 6,
          curY + 14,
          { width: contentWidth - 12 }
        );
        curY += 46;

        // Signatory Footer
        const bankX = margin;
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('Company Banking Details for RTGS/NEFT:', bankX, curY);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Bank: ICICI Bank Limited | Branch: Pune Vimannagar', bankX, curY + 11);
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('Current A/c No.: 091505010175 | IFSC: ICIC0000915', bankX, curY + 21);

        const signX = margin + contentWidth - 180;
        doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text('For Aguatech Engineers Pvt. Ltd.', signX, curY, { width: 180, align: 'right' });
        doc.moveTo(signX + 20, curY + 28).lineTo(margin + contentWidth, curY + 28).strokeColor('#cbd5e1').dash(2, { space: 2 }).stroke();
        doc.undash();
        doc.fillColor('#475569').fontSize(7.2).font('Helvetica').text('(Authorized Signatory)', signX, curY + 31, { width: 180, align: 'right' });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
