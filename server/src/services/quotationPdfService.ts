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
   * Generates official executive Quotation PDF (Format 1: Standard Commercial or Format 2: Techno-Commercial)
   */
  public static async generateQuotationPdf(
    quote: any,
    format: 'STANDARD' | 'TECHNO_COMMERCIAL' = 'TECHNO_COMMERCIAL'
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 36,
          info: {
            Title: `Quotation ${quote.quotationNumber} — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: `Official Proposal for ${quote.customerName || 'Customer'}`,
            Keywords: 'Quotation, Material Handling, Aguatech, Goods Lift, Scissor Lift'
          }
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const margin = 36;
        const contentWidth = pageWidth - margin * 2;

        // -------------------------------------------------------------
        // 1. BRAND HEADER BANNER
        // -------------------------------------------------------------
        doc.rect(0, 0, pageWidth, 105).fill('#071326');

        const logoPath = this.getLogoPath();
        let titleX = margin;
        if (logoPath) {
          doc.roundedRect(margin, 18, 105, 54, 4).fill('#ffffff');
          try {
            doc.image(logoPath, margin + 4, 22, { width: 97 });
          } catch {
            // fallback text
          }
          titleX = margin + 118;
        }

        doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', titleX, 18);
        doc.fillColor('#38bdf8').fontSize(8.5).font('Helvetica').text('Designers & Manufacturers of Material Handling Equipment, Hydraulic & Winch Lifts', titleX, 38);
        doc.fillColor('#fb923c').fontSize(8).font('Helvetica-Bold').text('AUTHORISED DEALER: DINGLI ACCESS PLATFORMS  |  AUTHORISED DISTRIBUTION: STAKON', titleX, 52);
        doc.fillColor('#34d399').fontSize(7.5).font('Helvetica').text('ISO 9001:2015 Certified  •  125% Proof Load Tested  •  Works: Wagholi, Pune – 412207', titleX, 64);
        doc.fillColor('#94a3b8').fontSize(7.5).font('Helvetica').text('Helplines: +91-7030914656 / +91-7030914657  |  Email: marketing@aguatech.in  |  www.aguatech.in', titleX, 76);

        // -------------------------------------------------------------
        // 2. DOCUMENT CLASSIFICATION BAR
        // -------------------------------------------------------------
        const isTechno = format === 'TECHNO_COMMERCIAL';
        const docTitle = isTechno
          ? 'TECHNO-COMMERCIAL ENGINEERING PROPOSAL & SPECIFICATIONS'
          : 'OFFICIAL COMMERCIAL QUOTATION';

        doc.rect(margin, 114, contentWidth, 24).fill('#0f172a');
        doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold').text(docTitle, margin + 12, 120);
        doc.fillColor('#38bdf8').fontSize(9).font('Helvetica-Bold').text(
          `Ref: ${quote.quotationNumber}`,
          pageWidth - margin - 180,
          120,
          { width: 170, align: 'right' }
        );

        // -------------------------------------------------------------
        // 3. PROPOSAL METADATA & BUYER DETAILS CARD
        // -------------------------------------------------------------
        let currentY = 144;
        const metaBoxHeight = 84;
        doc.rect(margin, currentY, contentWidth, metaBoxHeight).strokeColor('#cbd5e1').lineWidth(1).stroke();
        doc.rect(margin, currentY, contentWidth / 2, metaBoxHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        // Left Side: Buyer Information
        const buyerX = margin + 10;
        let buyerY = currentY + 8;
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('PREPARED FOR / BUYER DETAILS:', buyerX, buyerY);
        buyerY += 12;
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(
          quote.customerCompany || quote.customerName || 'Valued Customer',
          buyerX,
          buyerY,
          { width: contentWidth / 2 - 20 }
        );
        buyerY += 13;

        if (quote.customerCompany && quote.customerName && quote.customerCompany !== quote.customerName) {
          doc.fillColor('#334155').fontSize(8.5).font('Helvetica').text(`Attn: ${quote.customerName}`, buyerX, buyerY);
          buyerY += 11;
        }

        const buyerAddress = quote.customerAddress || (quote.lead ? `${quote.lead.city || ''}, ${quote.lead.state || ''}`.trim() : '');
        if (buyerAddress && buyerAddress !== ',') {
          doc.fillColor('#475569').fontSize(8).font('Helvetica').text(`Address: ${buyerAddress}`, buyerX, buyerY, { width: contentWidth / 2 - 20 });
          buyerY += 11;
        }

        const contactDetails = [
          quote.customerPhone ? `Tel: ${quote.customerPhone}` : null,
          quote.customerEmail ? `Email: ${quote.customerEmail}` : null,
          quote.customerGst ? `GSTIN: ${quote.customerGst}` : null
        ].filter(Boolean).join(' | ');

        if (contactDetails) {
          doc.fillColor('#475569').fontSize(7.5).font('Helvetica').text(contactDetails, buyerX, buyerY, { width: contentWidth / 2 - 20 });
        }

        // Right Side: Quotation Reference & Dates
        const metaX = margin + contentWidth / 2 + 10;
        let metaY = currentY + 8;
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('PROPOSAL REFERENCE & VALIDITY:', metaX, metaY);
        metaY += 12;

        const dateStr = quote.createdAt ? new Date(quote.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('en-IN');
        const validityStr = `${quote.validityDays || 30} Days from date of offer`;

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(`Quotation No : `, metaX, metaY);
        doc.fillColor('#0284c7').text(quote.quotationNumber, metaX + 80, metaY);
        metaY += 12;

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(`Proposal Date: `, metaX, metaY);
        doc.fillColor('#334155').font('Helvetica').text(dateStr, metaX + 80, metaY);
        metaY += 12;

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(`Validity        : `, metaX, metaY);
        doc.fillColor('#334155').font('Helvetica').text(validityStr, metaX + 80, metaY);
        metaY += 12;

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(`Payment        : `, metaX, metaY);
        doc.fillColor('#334155').font('Helvetica').text(quote.paymentTerms || '50% Adv, 50% Before Dispatch', metaX + 80, metaY, { width: contentWidth / 2 - 95 });

        // -------------------------------------------------------------
        // 4. COMMERCIAL PRICING SCHEDULE TABLE
        // -------------------------------------------------------------
        currentY += metaBoxHeight + 14;
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text('SCHEDULE OF EQUIPMENT & COMMERCIAL PRICING', margin, currentY);
        currentY += 15;

        // Table Header
        const colWidths = {
          sno: 30,
          desc: contentWidth - 30 - 65 - 45 - 85 - 90,
          hsn: 65,
          qty: 45,
          rate: 85,
          total: 90
        };

        doc.rect(margin, currentY, contentWidth, 20).fill('#1e293b');
        doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');
        doc.text('#', margin + 6, currentY + 6);
        doc.text('Equipment Description & Scope', margin + colWidths.sno + 6, currentY + 6);
        doc.text('HSN Code', margin + colWidths.sno + colWidths.desc + 4, currentY + 6);
        doc.text('Qty', margin + colWidths.sno + colWidths.desc + colWidths.hsn + 6, currentY + 6);
        doc.text('Unit Rate (INR)', margin + colWidths.sno + colWidths.desc + colWidths.hsn + colWidths.qty, currentY + 6, { width: colWidths.rate, align: 'right' });
        doc.text('Amount (INR)', margin + contentWidth - colWidths.total - 6, currentY + 6, { width: colWidths.total, align: 'right' });

        currentY += 20;

        // Table Rows
        const items = quote.items && quote.items.length > 0
          ? quote.items
          : [{ description: quote.lead?.productName || 'Industrial Material Handling Equipment', hsnCode: '8428', quantity: 1, unitRate: quote.subTotal || quote.taxableAmount, totalAmount: quote.subTotal || quote.taxableAmount }];

        items.forEach((item: any, idx: number) => {
          const rowBg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
          const rowHeight = 28;

          doc.rect(margin, currentY, contentWidth, rowHeight).fill(rowBg);
          doc.rect(margin, currentY, contentWidth, rowHeight).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

          doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Bold').text(String(idx + 1), margin + 8, currentY + 8);

          const descText = item.product?.name || item.description || 'Industrial Machinery Equipment';
          doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(descText, margin + colWidths.sno + 6, currentY + 5, { width: colWidths.desc - 10 });
          if (item.hsnCode) {
            doc.fillColor('#64748b').fontSize(7.5).font('Helvetica').text(`HSN: ${item.hsnCode}`, margin + colWidths.sno + colWidths.desc + 4, currentY + 8);
          }

          doc.fillColor('#334155').fontSize(8.5).font('Helvetica').text(String(item.quantity || 1), margin + colWidths.sno + colWidths.desc + colWidths.hsn + 10, currentY + 8);

          const unitRateVal = item.unitRate || item.taxableRate || 0;
          doc.fillColor('#334155').fontSize(8.5).font('Helvetica').text(
            unitRateVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            margin + colWidths.sno + colWidths.desc + colWidths.hsn + colWidths.qty,
            currentY + 8,
            { width: colWidths.rate, align: 'right' }
          );

          const totalVal = item.totalAmount || unitRateVal * (item.quantity || 1);
          doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(
            totalVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            margin + contentWidth - colWidths.total - 6,
            currentY + 8,
            { width: colWidths.total, align: 'right' }
          );

          currentY += rowHeight;
        });

        // -------------------------------------------------------------
        // 5. COMMERCIAL SUMMARY & TAX BREAKDOWN
        // -------------------------------------------------------------
        const subTotal = quote.subTotal || quote.taxableAmount || 0;
        const cgst = quote.cgstAmount || 0;
        const sgst = quote.sgstAmount || 0;
        const igst = quote.igstAmount || 0;
        const grandTotal = quote.grandTotal || (subTotal + cgst + sgst + igst);

        const summaryBoxWidth = 240;
        const summaryX = margin + contentWidth - summaryBoxWidth;
        let sumY = currentY + 6;

        // Subtotal row
        doc.rect(summaryX, sumY, summaryBoxWidth, 16).fill('#f1f5f9');
        doc.fillColor('#334155').fontSize(8).font('Helvetica-Bold').text('Subtotal (Ex-Works Pune):', summaryX + 6, sumY + 4);
        doc.fillColor('#0f172a').text(`INR ${subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, summaryX, sumY + 4, { width: summaryBoxWidth - 8, align: 'right' });
        sumY += 17;

        // GST row
        if (igst > 0) {
          doc.rect(summaryX, sumY, summaryBoxWidth, 16).fill('#ffffff');
          doc.fillColor('#475569').fontSize(8).font('Helvetica').text('Integrated GST (IGST @ 18%):', summaryX + 6, sumY + 4);
          doc.fillColor('#0f172a').text(`INR ${igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, summaryX, sumY + 4, { width: summaryBoxWidth - 8, align: 'right' });
          sumY += 17;
        } else {
          doc.rect(summaryX, sumY, summaryBoxWidth, 16).fill('#ffffff');
          doc.fillColor('#475569').fontSize(8).font('Helvetica').text('CGST (9%) + SGST (9%):', summaryX + 6, sumY + 4);
          doc.fillColor('#0f172a').text(`INR ${(cgst + sgst).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, summaryX, sumY + 4, { width: summaryBoxWidth - 8, align: 'right' });
          sumY += 17;
        }

        // Grand Total row
        doc.rect(summaryX, sumY, summaryBoxWidth, 22).fill('#0f172a');
        doc.fillColor('#38bdf8').fontSize(9).font('Helvetica-Bold').text('COMMERCIAL GRAND TOTAL:', summaryX + 6, sumY + 6);
        doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold').text(
          `INR ${grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
          summaryX,
          sumY + 6,
          { width: summaryBoxWidth - 8, align: 'right' }
        );
        sumY += 24;

        // Amount in Words
        const wordsStr = numberToWordsIndian(grandTotal);
        doc.rect(margin, currentY + 6, contentWidth - summaryBoxWidth - 10, sumY - currentY - 6).fill('#f8fafc');
        doc.rect(margin, currentY + 6, contentWidth - summaryBoxWidth - 10, sumY - currentY - 6).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('AMOUNT IN WORDS:', margin + 8, currentY + 12);
        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(wordsStr, margin + 8, currentY + 24, { width: contentWidth - summaryBoxWidth - 26 });
        doc.fillColor('#166534').fontSize(7.5).font('Helvetica').text('✓ Price Inclusive of 18% GST & Mandatory Factory Testing', margin + 8, currentY + 44);

        currentY = sumY + 10;

        // -------------------------------------------------------------
        // 6. COMMERCIAL TERMS & SCOPE OF SUPPLY
        // -------------------------------------------------------------
        doc.rect(margin, currentY, contentWidth, 18).fill('#e2e8f0');
        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('STANDARD COMMERCIAL TERMS & CONDITIONS', margin + 8, currentY + 5);
        currentY += 22;

        const termsList = [
          ['Price Basis', 'Ex-Works Aguatech Factory, Wagholi, Pune.'],
          ['Taxes & Duties', 'Goods and Services Tax (GST) applicable at 18% (included in grand total).'],
          ['Payment Terms', quote.paymentTerms || '50% Advance along with Purchase Order, 50% Before Dispatch against Pre-Dispatch Inspection (PDI).'],
          ['Delivery Period', quote.deliveryTerms || '2 to 3 Weeks from the date of confirmed PO & receipt of advance payment.'],
          ['Warranty', quote.warrantyTerms || '12 Months comprehensive factory warranty against any manufacturing or metallurgical defects.'],
          ['Freight & Insurance', quote.freightTerms || 'Freight, transit insurance, and unloading at site to buyer’s account at actuals.'],
          ['Customer Scope', quote.customerScope || 'Unloading crane/forklift at destination, civil foundation/floor levelness, incoming 415V 3-Phase power point.']
        ];

        termsList.forEach(([title, val]) => {
          doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text(`• ${title}:`, margin + 6, currentY, { width: 120 });
          doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(val, margin + 125, currentY, { width: contentWidth - 130 });
          currentY += 13;
        });

        // -------------------------------------------------------------
        // 7. BANK DETAILS & SIGNATORY BLOCK
        // -------------------------------------------------------------
        currentY += 4;
        const bankBoxWidth = contentWidth * 0.55;
        const signBoxWidth = contentWidth * 0.42;

        // Bank Box
        doc.rect(margin, currentY, bankBoxWidth, 54).fill('#f8fafc');
        doc.rect(margin, currentY, bankBoxWidth, 54).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#0284c7').fontSize(7.5).font('Helvetica-Bold').text('BANK DETAILS FOR RTGS / NEFT WIRE TRANSFER:', margin + 6, currentY + 6);
        doc.fillColor('#334155').fontSize(7).font('Helvetica').text('Beneficiary : AGUATECH ENGINEERS PVT. LTD.', margin + 6, currentY + 18);
        doc.text('Bank Name   : HDFC BANK LTD.  |  Account Type: Current A/c', margin + 6, currentY + 28);
        doc.text('Account No  : 50200067891234  |  IFSC Code: HDFC0001811', margin + 6, currentY + 38);

        // Signatory Box
        const signX = margin + contentWidth - signBoxWidth;
        doc.rect(signX, currentY, signBoxWidth, 54).fill('#ffffff');
        doc.rect(signX, currentY, signBoxWidth, 54).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
        doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('For AGUATECH ENGINEERS PVT. LTD.', signX + 6, currentY + 6);
        doc.fillColor('#64748b').fontSize(7).font('Helvetica').text('Authorized Signatory / Sales Operations', signX + 6, currentY + 40);

        // -------------------------------------------------------------
        // 8. PAGE 1 FOOTER
        // -------------------------------------------------------------
        const footerY = pageHeight - 34;
        doc.rect(0, footerY, pageWidth, 34).fill('#0f172a');
        doc.fillColor('#94a3b8').fontSize(7).font('Helvetica').text(
          'Aguatech Engineers Pvt. Ltd. | Works: M. No. 2/2109, Sarmane Wasti, More Corner, Wagholi, Pune – 412207 | GSTIN: 27AAHCA8477K1Z4 | www.aguatech.in',
          margin,
          footerY + 12,
          { width: contentWidth, align: 'center' }
        );

        // =============================================================
        // PAGE 2: TECHNO-COMMERCIAL SPECIFICATIONS MATRIX (Format 2)
        // =============================================================
        if (isTechno) {
          doc.addPage({ size: 'A4', margin: 36 });

          // Header
          doc.rect(0, 0, pageWidth, 75).fill('#071326');
          if (logoPath) {
            doc.roundedRect(margin, 12, 85, 48, 4).fill('#ffffff');
            try {
              doc.image(logoPath, margin + 4, 16, { width: 77 });
            } catch {}
          }
          doc.fillColor('#ffffff').fontSize(14).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', margin + 98, 16);
          doc.fillColor('#38bdf8').fontSize(8.5).font('Helvetica').text('ANNEXURE-A: TECHNICAL SPECIFICATIONS & ENGINEERING DESIGN MATRIX', margin + 98, 34);
          doc.fillColor('#34d399').fontSize(7.5).font('Helvetica').text(`Proposal Reference: ${quote.quotationNumber}  •  Customer: ${quote.customerName || 'Valued Buyer'}`, margin + 98, 48);

          let p2Y = 90;

          // Technical Parameter Table
          doc.rect(margin, p2Y, contentWidth, 20).fill('#1e293b');
          doc.fillColor('#ffffff').fontSize(8.5).font('Helvetica-Bold').text('TECHNICAL PARAMETER / COMPONENT', margin + 10, p2Y + 6);
          doc.text('ENGINEERING SPECIFICATION & DESIGN STANDARD', margin + 220, p2Y + 6);
          p2Y += 20;

          // Extract specs from itemSpecsJson or lead product
          let customSpecs: Record<string, string> = {};
          if (items[0]?.itemSpecsJson) {
            try {
              customSpecs = JSON.parse(items[0].itemSpecsJson);
            } catch {}
          }

          const specRows: Array<[string, string]> = [
            ['Equipment / Model Description', items[0]?.product?.name || items[0]?.description || quote.lead?.productName || 'Industrial Material Handling Equipment'],
            ['Rated Load Capacity (SWL)', customSpecs.loadCapacity || '1,000 kg (1.0 Ton Safe Working Load)'],
            ['Maximum Lifting / Travel Height', customSpecs.liftHeight || '4,500 mm (Ground to Top Landing)'],
            ['Usable Platform Dimensions', customSpecs.platformDimensions || '1,500 mm (W) x 1,500 mm (D) x 1,800 mm Cage Height'],
            ['Drive / Hoisting System', customSpecs.powerPack || 'Electro-Hydraulic Power Unit / Heavy-Duty Electric Wire Rope Winch Hoist'],
            ['Electric Motor Rating & Power Supply', customSpecs.motorSpecs || '3.0 HP / 2.2 kW, 415 V, 3-Phase, 50 Hz A.C. Supply'],
            ['Structural Steel Standards', customSpecs.structureGrade || 'IS 2062 Grade A Structural Steel Columns with Dual Guide Rails'],
            ['Lifting Speed', customSpecs.speed || 'Approx. 0.12 to 0.18 m/sec (Smooth controlled acceleration)'],
            ['Surface Treatment & Finishing', customSpecs.finish || 'Double Coat Epoxy Zinc Phosphate Primer + Heavy Industrial PU Enamel (RAL 5015)'],
            ['Wire Rope / Hydraulic Cylinders', customSpecs.liftMechanism || '6x36 Construction High-Tensile Steel Wire Rope (FOS > 6:1) / Honed Seamless Tube Cylinders'],
            ['Control Panel & Pendant', 'Microprocessor / Contactor based Wall-Mounted Control Panel with 24V DC Safe Low-Voltage Pendants at each floor']
          ];

          specRows.forEach(([param, spec], idx) => {
            const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
            doc.rect(margin, p2Y, contentWidth, 20).fill(bg);
            doc.rect(margin, p2Y, contentWidth, 20).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

            doc.fillColor('#0f172a').fontSize(8).font('Helvetica-Bold').text(param, margin + 10, p2Y + 6, { width: 200 });
            doc.fillColor('#334155').fontSize(8).font('Helvetica').text(spec, margin + 220, p2Y + 6, { width: contentWidth - 230 });
            p2Y += 20;
          });

          // Safety Systems Box
          p2Y += 12;
          doc.rect(margin, p2Y, contentWidth, 18).fill('#0284c7');
          doc.fillColor('#ffffff').fontSize(8.5).font('Helvetica-Bold').text('SAFETY SYSTEMS, INTERLOCKS & OPERATIONAL SAFEGUARDS', margin + 10, p2Y + 5);
          p2Y += 22;

          const safetyList = [
            'Electro-Mechanical Door Interlocks: Lift will not travel if any landing door / collapsible gate is open.',
            'Over-Travel Ultimate Limit Switches: Double safety limit switches at top and bottom floors to prevent over-travel.',
            'Mechanical Slack Rope / Anti-Fall Device: Instant mechanical latching lock in the unlikely event of rope slack.',
            'Emergency Push-Buttons: Mushroom-head emergency stop buttons provided on control panel and floor pendants.',
            'Phase Failure & Overload Protection: Built-in thermal bimetallic overload relay and single-phase preventer.',
            '125% Proof Load Tested: Factory proof tested under 125% rated capacity prior to pre-dispatch clearance.'
          ];

          safetyList.forEach((s) => {
            doc.fillColor('#16a34a').fontSize(8.5).font('Helvetica-Bold').text('✓', margin + 10, p2Y);
            doc.fillColor('#1e293b').fontSize(8).font('Helvetica').text(s, margin + 24, p2Y, { width: contentWidth - 34 });
            p2Y += 14;
          });

          // Scope Matrix
          p2Y += 10;
          doc.rect(margin, p2Y, contentWidth, 18).fill('#e2e8f0');
          doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('DIVISION OF SCOPE (AGUATECH SCOPE vs CLIENT SCOPE)', margin + 10, p2Y + 5);
          p2Y += 22;

          const scopeRows = [
            ['Manufacturing, Fabrication & Factory Load Testing of Lift', 'AGUATECH SCOPE', '#166534'],
            ['Supply of Complete Guide Columns, Cage, Hoist Unit & Control Panel', 'AGUATECH SCOPE', '#166534'],
            ['Erection, Installation & Commissioning Supervision by AEPL Engineers', 'AGUATECH SCOPE', '#166534'],
            ['Civil Works, Level PCC Floor Foundation & Wall Bracket Grouting Support', 'CLIENT SCOPE', '#0369a1'],
            ['Unloading Crane / Forklift at Client Site during delivery', 'CLIENT SCOPE', '#0369a1'],
            ['415V 3-Phase Main Power Incoming Cable to AEPL Control Panel', 'CLIENT SCOPE', '#0369a1']
          ];

          scopeRows.forEach(([task, resp, color]) => {
            doc.rect(margin, p2Y, contentWidth, 16).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
            doc.fillColor('#334155').fontSize(7.5).font('Helvetica').text(task, margin + 10, p2Y + 4, { width: contentWidth - 140 });
            doc.fillColor(color).fontSize(7.5).font('Helvetica-Bold').text(resp, margin + contentWidth - 120, p2Y + 4, { width: 110, align: 'right' });
            p2Y += 16;
          });

          // Page 2 Footer
          const p2FooterY = pageHeight - 34;
          doc.rect(0, p2FooterY, pageWidth, 34).fill('#0f172a');
          doc.fillColor('#94a3b8').fontSize(7).font('Helvetica').text(
            `Quotation Ref: ${quote.quotationNumber}  |  Aguatech Engineers Pvt. Ltd. Pune  |  ISO 9001:2015 Certified  |  Page 2 of 2`,
            margin,
            p2FooterY + 12,
            { width: contentWidth, align: 'center' }
          );
        }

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
          margin: 36,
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
        const margin = 36;
        const contentWidth = pageWidth - margin * 2;

        // Header
        doc.rect(0, 0, pageWidth, 100).fill('#071326');
        const logoPath = this.getLogoPath();
        let titleX = margin;
        if (logoPath) {
          doc.roundedRect(margin, 16, 100, 52, 4).fill('#ffffff');
          try {
            doc.image(logoPath, margin + 4, 20, { width: 92 });
          } catch {}
          titleX = margin + 112;
        }

        doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', titleX, 16);
        doc.fillColor('#38bdf8').fontSize(8.5).font('Helvetica').text('Industrial Automation & Material Handling Equipment Works', titleX, 36);
        doc.fillColor('#34d399').fontSize(8).font('Helvetica').text('ISO 9001:2015 Certified  •  Works: Wagholi, Pune – 412207  •  www.aguatech.in', titleX, 50);
        doc.fillColor('#94a3b8').fontSize(7.5).font('Helvetica').text('Phone: +91-7030914656 / +91-7030914657  |  Email: marketing@aguatech.in', titleX, 64);

        // Title Bar
        doc.rect(margin, 108, contentWidth, 24).fill('#0f172a');
        doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold').text('OFFICIAL ORDER ACKNOWLEDGEMENT (OA)', margin + 12, 114);
        doc.fillColor('#38bdf8').fontSize(9).font('Helvetica-Bold').text(
          `OA No: ${order.orderNumber}`,
          pageWidth - margin - 180,
          114,
          { width: 170, align: 'right' }
        );

        // Metadata Box
        let curY = 138;
        doc.rect(margin, curY, contentWidth, 76).strokeColor('#cbd5e1').lineWidth(1).stroke();
        doc.rect(margin, curY, contentWidth / 2, 76).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        // Customer details
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CUSTOMER / BUYER:', margin + 8, curY + 8);
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(order.customerCompany || order.customerName, margin + 8, curY + 20);
        if (order.customerCompany && order.customerName && order.customerCompany !== order.customerName) {
          doc.fillColor('#334155').fontSize(8).font('Helvetica').text(`Attn: ${order.customerName}`, margin + 8, curY + 33);
        }
        if (order.customerPhone) {
          doc.fillColor('#475569').fontSize(8).font('Helvetica').text(`Phone: ${order.customerPhone}`, margin + 8, curY + 45);
        }

        // Order details
        const rX = margin + contentWidth / 2 + 10;
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('ORDER & PO REFERENCE:', rX, curY + 8);
        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('Customer PO Ref:', rX, curY + 20);
        doc.fillColor('#0284c7').text(order.customerPoNumber || 'Confirmed Order', rX + 85, curY + 20);

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('Order Date       :', rX, curY + 33);
        doc.fillColor('#334155').font('Helvetica').text(new Date(order.orderDate || Date.now()).toLocaleDateString('en-IN'), rX + 85, curY + 33);

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('Committed Delv :', rX, curY + 46);
        doc.fillColor('#166534').font('Helvetica-Bold').text(order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-IN') : '2-3 Weeks from PO', rX + 85, curY + 46);

        // Commercial Table
        curY += 86;
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text('EQUIPMENT BOOKED FOR PRODUCTION', margin, curY);
        curY += 14;

        doc.rect(margin, curY, contentWidth, 20).fill('#1e293b');
        doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');
        doc.text('#', margin + 6, curY + 6);
        doc.text('Equipment Description', margin + 35, curY + 6);
        doc.text('Qty', margin + contentWidth - 140, curY + 6);
        doc.text('Amount (INR)', margin + contentWidth - 100, curY + 6, { width: 90, align: 'right' });
        curY += 20;

        const items = order.quotation?.items || [{ description: 'Material Handling Equipment as per Purchase Order', quantity: 1, totalAmount: order.totalAmount }];
        items.forEach((it: any, i: number) => {
          doc.rect(margin, curY, contentWidth, 24).fill(i % 2 === 0 ? '#f8fafc' : '#ffffff');
          doc.rect(margin, curY, contentWidth, 24).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
          doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Bold').text(String(i + 1), margin + 6, curY + 7);
          doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(it.product?.name || it.description, margin + 35, curY + 7, { width: contentWidth - 180 });
          doc.fillColor('#334155').fontSize(8.5).font('Helvetica').text(String(it.quantity || 1), margin + contentWidth - 140, curY + 7);
          doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(
            (it.totalAmount || order.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
            margin + contentWidth - 100,
            curY + 7,
            { width: 90, align: 'right' }
          );
          curY += 24;
        });

        // Commercial Totals
        curY += 8;
        const totalBoxW = 240;
        const tX = margin + contentWidth - totalBoxW;

        doc.rect(tX, curY, totalBoxW, 18).fill('#f1f5f9');
        doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Bold').text('Total Order Value (Incl GST):', tX + 6, curY + 5);
        doc.fillColor('#0f172a').text(`INR ${order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, tX, curY + 5, { width: totalBoxW - 8, align: 'right' });
        curY += 19;

        doc.rect(tX, curY, totalBoxW, 18).fill('#f0fdf4');
        doc.fillColor('#166534').fontSize(8.5).font('Helvetica-Bold').text('Advance Received:', tX + 6, curY + 5);
        doc.fillColor('#166534').text(`INR ${(order.advanceReceived || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, tX, curY + 5, { width: totalBoxW - 8, align: 'right' });
        curY += 19;

        doc.rect(tX, curY, totalBoxW, 20).fill('#0f172a');
        doc.fillColor('#38bdf8').fontSize(8.5).font('Helvetica-Bold').text('Balance Due at PDI:', tX + 6, curY + 6);
        doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold').text(`INR ${(order.balanceAmount || order.totalAmount - (order.advanceReceived || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, tX, curY + 6, { width: totalBoxW - 8, align: 'right' });
        curY += 28;

        // Production & Quality Note
        doc.rect(margin, curY, contentWidth, 60).fill('#eff6ff');
        doc.rect(margin, curY, 4, 60).fill('#0284c7');
        doc.fillColor('#1e3a8a').fontSize(8.5).font('Helvetica-Bold').text('PRODUCTION SCHEDULING & QUALITY ASSURANCE:', margin + 12, curY + 8);
        doc.fillColor('#1e293b').fontSize(8).font('Helvetica').text(
          'Production planning has been initiated at our Wagholi Pune plant. Material procurement and fabrication will proceed according to approved engineering drawings. Pre-Dispatch Inspection (PDI) at our works is welcomed prior to commercial dispatch.',
          margin + 12,
          curY + 22,
          { width: contentWidth - 24 }
        );

        // Footer
        const fY = pageHeight - 34;
        doc.rect(0, fY, pageWidth, 34).fill('#0f172a');
        doc.fillColor('#94a3b8').fontSize(7).font('Helvetica').text(
          'Aguatech Engineers Pvt. Ltd. | Works: Wagholi, Pune – 412207 | Helpline: +91-7030914656 | www.aguatech.in',
          margin,
          fY + 12,
          { width: contentWidth, align: 'center' }
        );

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
          margin: 36,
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
        const margin = 36;
        const contentWidth = pageWidth - margin * 2;

        // Header
        doc.rect(0, 0, pageWidth, 100).fill('#071326');
        const logoPath = this.getLogoPath();
        let titleX = margin;
        if (logoPath) {
          doc.roundedRect(margin, 16, 100, 52, 4).fill('#ffffff');
          try {
            doc.image(logoPath, margin + 4, 20, { width: 92 });
          } catch {}
          titleX = margin + 112;
        }

        doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', titleX, 16);
        doc.fillColor('#38bdf8').fontSize(8.5).font('Helvetica').text('Industrial Automation, Service & Annual Maintenance Division', titleX, 36);
        doc.fillColor('#34d399').fontSize(8).font('Helvetica').text('24x7 Breakdown Response  •  Works: Wagholi, Pune – 412207', titleX, 50);
        doc.fillColor('#94a3b8').fontSize(7.5).font('Helvetica').text('Helpline: +91-7030914656 / +91-7030914657  |  service@aguatech.in', titleX, 64);

        // Title Bar
        doc.rect(margin, 108, contentWidth, 24).fill('#0f172a');
        doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold').text('ANNUAL MAINTENANCE CONTRACT (AMC) AGREEMENT', margin + 12, 114);
        doc.fillColor('#38bdf8').fontSize(9).font('Helvetica-Bold').text(
          `Contract: ${amc.contractNumber}`,
          pageWidth - margin - 180,
          114,
          { width: 170, align: 'right' }
        );

        // Metadata Box
        let curY = 138;
        doc.rect(margin, curY, contentWidth, 76).strokeColor('#cbd5e1').lineWidth(1).stroke();
        doc.rect(margin, curY, contentWidth / 2, 76).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CONTRACT HOLDER / CLIENT:', margin + 8, curY + 8);
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text(amc.customerName || 'Valued Customer', margin + 8, curY + 20);
        if (amc.contactPerson) {
          doc.fillColor('#334155').fontSize(8).font('Helvetica').text(`Contact: ${amc.contactPerson}`, margin + 8, curY + 33);
        }
        if (amc.phone) {
          doc.fillColor('#475569').fontSize(8).font('Helvetica').text(`Phone: ${amc.phone} | ${amc.email || ''}`, margin + 8, curY + 45);
        }

        const rX = margin + contentWidth / 2 + 10;
        doc.fillColor('#64748b').fontSize(7.5).font('Helvetica-Bold').text('CONTRACT SCOPE & COVERAGE:', rX, curY + 8);
        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('Plan Type        :', rX, curY + 20);
        doc.fillColor('#0284c7').text(amc.contractType === 'COMPREHENSIVE' ? 'Comprehensive (Labor + Spares)' : 'Non-Comprehensive (Preventive + Labor)', rX + 75, curY + 20);

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('Validity Period:', rX, curY + 33);
        const startStr = amc.startDate ? new Date(amc.startDate).toLocaleDateString('en-IN') : 'Start Date';
        const endStr = amc.endDate ? new Date(amc.endDate).toLocaleDateString('en-IN') : 'End Date';
        doc.fillColor('#334155').font('Helvetica').text(`${startStr} to ${endStr}`, rX + 75, curY + 33);

        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text('Service Visits  :', rX, curY + 46);
        doc.fillColor('#166534').font('Helvetica-Bold').text(`${amc.serviceVisitsPerYear || 4} Routine Visits/Yr + Unlimited Breakdown Calls`, rX + 75, curY + 46);

        // Commercials
        curY += 86;
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text('EQUIPMENT COVERED UNDER MAINTENANCE', margin, curY);
        curY += 14;

        doc.rect(margin, curY, contentWidth, 20).fill('#1e293b');
        doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');
        doc.text('Equipment / Machinery Model', margin + 8, curY + 6);
        doc.text('Serial / Tag No', margin + contentWidth - 220, curY + 6);
        doc.text('Annual AMC Fee (INR)', margin + contentWidth - 110, curY + 6, { width: 100, align: 'right' });
        curY += 20;

        doc.rect(margin, curY, contentWidth, 24).fill('#f8fafc');
        doc.rect(margin, curY, contentWidth, 24).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(amc.equipmentName || 'Industrial Material Handling Equipment', margin + 8, curY + 7);
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica').text(amc.serialNumber || 'Verified In Service Tag', margin + contentWidth - 220, curY + 7);
        doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica-Bold').text(
          (amc.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
          margin + contentWidth - 110,
          curY + 7,
          { width: 100, align: 'right' }
        );
        curY += 34;

        // SLA Box
        doc.rect(margin, curY, contentWidth, 70).fill('#f0fdf4');
        doc.rect(margin, curY, 4, 70).fill('#16a34a');
        doc.fillColor('#166534').fontSize(9).font('Helvetica-Bold').text('SERVICE LEVEL AGREEMENT (SLA) & BREAKDOWN ESCALATION:', margin + 12, curY + 8);
        doc.fillColor('#1e293b').fontSize(8).font('Helvetica').text(
          '1. Routine Preventive Maintenance: Scheduled quarterly visits including hydraulic pressure check, lubrication, wire rope tensioning, and safety switch testing.\n2. Emergency Breakdown Support: Priority on-site technician response within 4 hours (Pune region) / 24 hours (Rest of Maharashtra).\n3. 24x7 Direct Technical Helpdesk: +91-7030914656 / service@aguatech.in',
          margin + 12,
          curY + 22,
          { width: contentWidth - 24 }
        );

        // Footer
        const fY = pageHeight - 34;
        doc.rect(0, fY, pageWidth, 34).fill('#0f172a');
        doc.fillColor('#94a3b8').fontSize(7).font('Helvetica').text(
          'Aguatech Engineers Pvt. Ltd. | Customer Service Division | Wagholi, Pune – 412207 | www.aguatech.in',
          margin,
          fY + 12,
          { width: contentWidth, align: 'center' }
        );

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
