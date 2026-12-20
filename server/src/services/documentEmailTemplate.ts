export interface QuotationRevisionInfo {
  revisionCode?: string;
  previousQuotationNumber?: string;
  previousGrandTotal?: number;
  editReason?: string;
  changes?: string[];
}

export interface QuotationEmailOptions {
  quote: any;
  format: 'STANDARD' | 'TECHNO_COMMERCIAL';
  coverNote?: string;
  senderName?: string;
  revisionInfo?: QuotationRevisionInfo | null;
  salesRep?: {
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
}

export interface CustomerReplyEmailOptions {
  quote: any;
  replyBody: string;
  senderName?: string;
  intentLabel?: string;
  attachedPdfFilename?: string;
  customerReplyFrom?: string;
  customerReplyDate?: string;
  customerReplySnippet?: string;
  salesRep?: {
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
}

export interface SalesOrderEmailOptions {
  order: any;
  coverNote?: string;
  senderName?: string;
  salesRep?: {
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
}

export interface ProformaInvoiceEmailOptions {
  order: any;
  coverNote?: string;
  senderName?: string;
  piNumber?: string;
  piDate?: string;
  milestoneTitle?: string;
  milestonePercent?: number;
  advanceAmount?: number;
  advancePercent?: number;
  shippingAddress?: string;
  paymentTermsSchedule?: string;
  salesRep?: {
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
}

export interface AmcEmailOptions {
  amc: any;
  coverNote?: string;
  senderName?: string;
}

// Helper: Escape HTML
function escapeHtml(str: string | null | undefined): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Helper: Convert multiline plain text cover note to styled HTML paragraphs while stripping redundant repeated signatures
function formatCoverNoteHtml(text: string | null | undefined, defaultIntro: string): string {
  if (!text || !text.trim()) {
    return `<p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #334155;">${defaultIntro}</p>`;
  }

  // Split on double or single newlines
  const paragraphs = text
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return `<p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #334155;">${defaultIntro}</p>`;
  }

  const cleanedParagraphs: string[] = [];

  for (const para of paragraphs) {
    const rawLines = para.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    // Filter out lines that duplicate the Commercial Overview card, Sales Rep card, or standalone Company Footer
    const nonRedundantLines = rawLines.filter((line) => {
      const lower = line.toLowerCase();
      if (lower.startsWith('commercial total:') || lower.startsWith('basic price:') || lower.startsWith('revised basic price:')) return false;
      if (lower.startsWith('warm regards') || lower.startsWith('best regards') || lower === 'regards,' || lower === 'regards' || lower.startsWith('thanks & regards') || lower.startsWith('thanks & best regards')) return false;
      if (lower.startsWith('register office & works:') || lower.startsWith('works:') || lower.startsWith('regd office:')) return false;
      if (/^aguatech engineers (pvt\.?|private) (ltd\.?|limited)\.?$/i.test(line.trim())) return false;
      return true;
    });

    if (nonRedundantLines.length === 0) continue;

    // Check if it looks like bullet points or key-value list
    if (nonRedundantLines.length > 1 && nonRedundantLines.every((l) => l.startsWith('•') || l.startsWith('-') || l.includes(':'))) {
      const listItems = nonRedundantLines
        .map((l) => {
          const clean = l.replace(/^[•\-]\s*/, '');
          return `<li style="margin-bottom: 4px;">${escapeHtml(clean)}</li>`;
        })
        .join('');
      cleanedParagraphs.push(`<ul style="margin: 0 0 14px 0; padding-left: 20px; font-size: 13.5px; line-height: 1.6; color: #334155;">${listItems}</ul>`);
    } else {
      const innerHtml = nonRedundantLines.map((l) => escapeHtml(l)).join('<br/>');
      cleanedParagraphs.push(`<p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #334155;">${innerHtml}</p>`);
    }
  }

  if (cleanedParagraphs.length === 0) {
    return `<p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #334155;">${defaultIntro}</p>`;
  }

  return cleanedParagraphs.join('');
}

export class DocumentEmailTemplate {
  /**
   * Standardized Social Media Block for all transactional & quotation emails
   */
  public static renderSocialMediaBox(): string {
    return `
      <!-- Official Social Media Channels -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin: 18px 0;">
        <div style="font-size: 11.5px; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
          📲 Connect With Us on Social Media:
        </div>
        <div>
          <a href="https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/" target="_blank" style="display: inline-block; margin: 3px 6px 3px 0; padding: 6px 12px; background: #0a66c2; color: #ffffff !important; text-decoration: none; border-radius: 5px; font-size: 11.5px; font-weight: 700;">
            <img src="https://aguatech-flowerp.pages.dev/icons/linkedin.png" width="14" height="14" alt="LinkedIn" style="vertical-align: middle; margin-right: 5px; border: 0;" />
            <span style="vertical-align: middle;">LinkedIn</span>
          </a>
          <a href="https://www.instagram.com/team_aepl/" target="_blank" style="display: inline-block; margin: 3px 6px 3px 0; padding: 6px 12px; background: #e1306c; color: #ffffff !important; text-decoration: none; border-radius: 5px; font-size: 11.5px; font-weight: 700;">
            <img src="https://aguatech-flowerp.pages.dev/icons/instagram.png" width="14" height="14" alt="Instagram" style="vertical-align: middle; margin-right: 5px; border: 0;" />
            <span style="vertical-align: middle;">Instagram</span>
          </a>
          <a href="https://www.facebook.com/aguatechengineers" target="_blank" style="display: inline-block; margin: 3px 6px 3px 0; padding: 6px 12px; background: #1877f2; color: #ffffff !important; text-decoration: none; border-radius: 5px; font-size: 11.5px; font-weight: 700;">
            <img src="https://aguatech-flowerp.pages.dev/icons/facebook.png" width="14" height="14" alt="Facebook" style="vertical-align: middle; margin-right: 5px; border: 0;" />
            <span style="vertical-align: middle;">Facebook</span>
          </a>
        </div>
      </div>
    `;
  }

  /**
   * Standardized Social Media Footer Link Row
   */
  public static renderFooterSocialBar(): string {
    return `
      <div style="margin: 8px 0 0 0; padding-top: 8px; border-top: 1px solid #334155; font-size: 11px;">
        <span style="color: #94a3b8; font-weight: 600; margin-right: 8px;">Follow Us:</span>
        <a href="https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/" target="_blank" style="color: #60a5fa; text-decoration: none; margin-right: 12px;">LinkedIn</a> &bull;
        <a href="https://www.instagram.com/team_aepl/" target="_blank" style="color: #f472b6; text-decoration: none; margin: 0 12px;">Instagram</a> &bull;
        <a href="https://www.facebook.com/aguatechengineers" target="_blank" style="color: #60a5fa; text-decoration: none; margin-left: 12px;">Facebook</a>
      </div>
    `;
  }

  /**
   * Builds executive HTML email for Quotation dispatch
   */
  public static buildQuotationEmail(options: QuotationEmailOptions): string {
    const { quote, format, coverNote, senderName, salesRep, revisionInfo } = options;
    const isTechno = format === 'TECHNO_COMMERCIAL';
    const isRevised = Boolean(revisionInfo?.revisionCode);
    const revBadge = revisionInfo?.revisionCode || '';

    const repName = salesRep?.name || senderName || 'Yogesh Patil';
    const repDesignation = salesRep?.designation || 'Sales Operations & Engineering';
    const repPhone = salesRep?.phone || '+91-7030914656 / +91-7030914657';
    const repCleanPhone = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914656';
    const repEmail = salesRep?.email || 'marketing@aguatech.in';

    const customerDisplayName = quote.customerCompany || quote.customerName || 'Valued Customer';
    const defaultIntro = isRevised
      ? `Dear ${escapeHtml(customerDisplayName)},<br/><br/>Further to our recent discussion and commercial review, we are pleased to submit our <strong>revised negotiated ${isTechno ? 'techno-commercial proposal' : 'commercial quotation'} ${escapeHtml(quote.quotationNumber)}</strong> for your kind evaluation and approval.`
      : `Dear ${escapeHtml(customerDisplayName)},<br/><br/>We take immense pleasure in submitting our formal ${isTechno ? 'techno-commercial engineering proposal' : 'commercial quotation'} <strong>${escapeHtml(quote.quotationNumber)}</strong> for your kind evaluation regarding your material handling requirement.`;

    const formattedCover = formatCoverNoteHtml(coverNote, defaultIntro);

    const items = quote.items && quote.items.length > 0
      ? quote.items
      : [{ description: quote.lead?.productName || 'Industrial Material Handling Equipment', quantity: 1, totalAmount: quote.grandTotal }];

    const grandTotalStr = (quote.grandTotal || 0).toLocaleString('en-IN');
    const rawBasic = (quote.taxableAmount && quote.taxableAmount > 0)
      ? quote.taxableAmount
      : ((quote.subTotal && quote.subTotal > 0)
        ? quote.subTotal
        : (quote.grandTotal ? Math.round(quote.grandTotal / 1.18) : 0));
    const basicPriceStr = Number(rawBasic).toLocaleString('en-IN');
    const discountAmt = Math.max(0, Number(quote.discountAmount) || 0);
    const subTotalBeforeDiscount = Number(quote.subTotal) > 0 ? Number(quote.subTotal) : Number(rawBasic) + discountAmt;
    let discountLabelEmail = 'Special Discount';
    try {
      const specsParsed = quote.specificationsNotes ? JSON.parse(quote.specificationsNotes) : {};
      if (specsParsed?.discountType === 'PERCENT' && Number(specsParsed?.discountValue) > 0) {
        discountLabelEmail = `Special Discount (${specsParsed.discountValue}%)`;
      }
    } catch {}
    const pdfFilename = `Aguatech_Quotation_${quote.quotationNumber.replace(/[\/\\:]/g, '_')}.pdf`;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quotation ${escapeHtml(quote.quotationNumber)} - Aguatech Engineers</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.07); border: 1px solid #e2e8f0;">

    <!-- 1. Executive Brand Header -->
    <div style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 28px 30px; border-bottom: 4px solid #0284c7;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="vertical-align: middle;">
            <h1 style="margin: 0; font-size: 21px; font-weight: 700; letter-spacing: 0.5px; color: #ffffff;">AGUATECH ENGINEERS PVT. LTD.</h1>
            <p style="margin: 4px 0 0 0; font-size: 12.5px; color: #94a3b8;">Manufacturers of Material Handling Equipment, Hydraulic &amp; Winch Lifts</p>
            <div style="margin-top: 10px;">
              <span style="display: inline-block; padding: 3px 9px; border-radius: 14px; font-size: 10px; font-weight: 700; text-transform: uppercase; background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); margin-right: 6px;">125% PROOF LOAD TESTED</span>
              <span style="display: inline-block; padding: 3px 9px; border-radius: 14px; font-size: 10px; font-weight: 700; text-transform: uppercase; background: rgba(249, 115, 22, 0.2); color: #fb923c; border: 1px solid rgba(249, 115, 22, 0.4);">DEALER: DINGLI &amp; STAKON</span>
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- 2. Proposal Classification Strip -->
    <div style="background-color: ${isRevised ? '#1e293b' : '#0f172a'}; padding: 10px 30px; border-bottom: 2px solid ${isRevised ? '#f59e0b' : '#1e293b'};">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="font-size: 12px; font-weight: 700; color: ${isRevised ? '#fbbf24' : '#38bdf8'}; text-transform: uppercase; letter-spacing: 0.5px;">
            ${isRevised
              ? `📄 REVISED NEGOTIATED ${isTechno ? 'TECHNO-COMMERCIAL PROPOSAL' : 'COMMERCIAL QUOTATION'} (${escapeHtml(revBadge)})`
              : isTechno
                ? '📄 OFFICIAL TECHNO-COMMERCIAL ENGINEERING PROPOSAL'
                : '📄 OFFICIAL COMMERCIAL QUOTATION'}
          </td>
          <td style="text-align: right; font-size: 12px; font-weight: 700; color: #f8fafc;">
            Ref: <span style="color: ${isRevised ? '#fbbf24' : '#38bdf8'};">${escapeHtml(quote.quotationNumber)}</span>
          </td>
        </tr>
      </table>
    </div>

    <!-- 3. Main Email Body -->
    <div style="padding: 28px 30px;">

      <!-- Formatted Cover Note Section -->
      <div style="margin-bottom: 22px;">
        ${formattedCover}
      </div>

      <!-- Commercial Executive Summary Card -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid ${isRevised ? '#f59e0b' : '#0284c7'}; border-radius: 8px; padding: 18px 20px; margin: 20px 0;">
        <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
          ${isRevised ? `💼 Revised Commercial Proposal Overview (${escapeHtml(revBadge)})` : '💼 Commercial Proposal Overview'}
        </h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 5px 0; color: #64748b; width: 38%;"><strong>Quotation Reference:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">
              ${escapeHtml(quote.quotationNumber)}
              ${isRevised && revisionInfo?.previousQuotationNumber ? `<span style="font-size: 11.5px; font-weight: 600; color: #b45309; margin-left: 6px;">(Supersedes ${escapeHtml(revisionInfo.previousQuotationNumber)})</span>` : ''}
            </td>
          </tr>
          ${discountAmt > 0 ? `
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Basic Sub Total:</strong></td>
            <td style="padding: 5px 0; color: #334155;">₹${subTotalBeforeDiscount.toLocaleString('en-IN')}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #15803d;"><strong>${escapeHtml(discountLabelEmail)}:</strong></td>
            <td style="padding: 5px 0; color: #15803d; font-weight: 700;">- ₹${discountAmt.toLocaleString('en-IN')}</td>
          </tr>` : ''}
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>${isRevised ? 'Revised Basic Price:' : 'Basic Price:'}</strong></td>
            <td style="padding: 5px 0; color: #166534; font-weight: 800; font-size: 15px;">₹${basicPriceStr} <span style="font-size: 12px; font-weight: normal; color: #475569;">(+ 18% GST additional)</span></td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Payment Terms:</strong></td>
            <td style="padding: 5px 0; color: #1e293b;">${escapeHtml(quote.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI')}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Delivery Terms:</strong></td>
            <td style="padding: 5px 0; color: #1e293b;">${escapeHtml((() => {
              const remarks: string[] = [];
              for (const it of items) {
                const d = String(it.description || '').toLowerCase();
                if (/\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/.test(d)) continue;
                let r = String(it.itemDeliveryRemark || '').trim();
                if (!r && it.itemSpecsJson) {
                  try {
                    const p = typeof it.itemSpecsJson === 'string' ? JSON.parse(it.itemSpecsJson) : it.itemSpecsJson;
                    if (p?.itemDeliveryRemark) r = String(p.itemDeliveryRemark).trim();
                  } catch {}
                }
                if (r && r !== '-' && r.toLowerCase() !== 'n/a' && r.toLowerCase() !== 'ex-works wagholi pune' && !remarks.includes(r)) {
                  remarks.push(r);
                }
              }
              if (remarks.length > 0) return remarks.join(' / ');
              return quote.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance';
            })())}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Factory Warranty:</strong></td>
            <td style="padding: 5px 0; color: #1e293b;">${escapeHtml(quote.warrantyTerms || '12 Months Comprehensive Factory Warranty')}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Offer Validity:</strong></td>
            <td style="padding: 5px 0; color: #1e293b;">${quote.validityDays || 30} Days from date of submission</td>
          </tr>
        </table>
      </div>

      <!-- Attached Official PDF Notice Box -->
      <div style="background-color: #eff6ff; border: 1.5px dashed #3b82f6; border-radius: 8px; padding: 14px 18px; margin: 22px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 36px; vertical-align: top; font-size: 24px;">📎</td>
            <td style="vertical-align: top;">
              <div style="font-size: 13.5px; font-weight: 700; color: #1e40af;">Official Document Attached</div>
              <div style="font-size: 12.5px; color: #1e3a8a; margin-top: 2px;">
                <strong>${escapeHtml(pdfFilename)}</strong>
              </div>
              <div style="font-size: 11.5px; color: #475569; margin-top: 4px;">
                Contains complete itemized pricing, technical specifications matrix, division of scope, bank RTGS details, and authorized factory approval.
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Portal & Verified Links -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <div style="font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase; margin-bottom: 8px;">
          🌐 Explore Verified Portals &amp; Master Catalogs:
        </div>
        <div>
          <a href="https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf" target="_blank" style="display: inline-block; margin: 4px 6px 4px 0; padding: 6px 12px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 5px; font-size: 12px; font-weight: 600;">📥 Master 2026 Catalog (PDF)</a>
          <a href="https://www.aguatech.in/" target="_blank" style="display: inline-block; margin: 4px 6px 4px 0; padding: 6px 12px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 5px; font-size: 12px; font-weight: 600;">🌐 Corporate Website</a>
          <a href="https://www.indiamart.com/aguatechengineers/" target="_blank" style="display: inline-block; margin: 4px 6px 4px 0; padding: 6px 12px; background: #eff6ff; color: #1d4ed8; text-decoration: none; border: 1px solid #bfdbfe; border-radius: 5px; font-size: 12px; font-weight: 600;">🏬 IndiaMART TrustSEAL</a>
          <a href="https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/" target="_blank" style="display: inline-block; margin: 4px 6px 4px 0; padding: 6px 12px; background: #fff7ed; color: #c2410c; text-decoration: none; border: 1px solid #fdba74; border-radius: 5px; font-size: 12px; font-weight: 600;">🏭 TradeIndia Showcase</a>
          <a href="https://wa.me/91${repCleanPhone}?text=Hi%20${encodeURIComponent(repName)},%20we%20have%20reviewed%20Quotation%20${encodeURIComponent(quote.quotationNumber)}" target="_blank" style="display: inline-block; margin: 4px 0; padding: 6px 12px; background: #16a34a; color: #ffffff; text-decoration: none; border-radius: 5px; font-size: 12px; font-weight: 600;">💬 Direct WhatsApp</a>
        </div>
      </div>

      ${DocumentEmailTemplate.renderSocialMediaBox()}

      <!-- Sales Representative Contact Card -->
      <div style="border-top: 1px solid #e2e8f0; padding-top: 18px; margin-top: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="vertical-align: top;">
              <div style="font-size: 14px; font-weight: 700; color: #0f172a;">${escapeHtml(repName)}</div>
              <div style="font-size: 12.5px; color: #64748b;">${escapeHtml(repDesignation)}</div>
              <div style="font-size: 12.5px; color: #0f172a; font-weight: 600; margin-top: 4px;">Aguatech Engineers Pvt. Ltd.</div>
              <div style="font-size: 12px; color: #334155; margin-top: 4px;">
                📞 Mobile / WhatsApp: <a href="tel:+91${repCleanPhone}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${escapeHtml(repPhone)}</a><br/>
                ✉️ Email: <a href="mailto:${escapeHtml(repEmail)}" style="color: #0284c7; text-decoration: none;">${escapeHtml(repEmail)}</a> | <a href="mailto:info@aguatech.in" style="color: #0284c7; text-decoration: none;">info@aguatech.in</a>
              </div>
            </td>
          </tr>
        </table>
      </div>

    </div>

    <!-- 4. Official Footer -->
    <div style="background: #0f172a; color: #94a3b8; padding: 20px 30px; font-size: 11.5px; border-top: 1px solid #1e293b; line-height: 1.5;">
      <strong style="color: #ffffff;">AGUATECH ENGINEERS PVT. LTD. — HEAD OFFICE &amp; WORKS</strong><br/>
      M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, MH, India.<br/>
      GSTIN: 27AAWCA1592J1Z2 | CIN: U29100PN2021PTC206352 | <a href="https://www.aguatech.in/" target="_blank" style="color: #38bdf8; text-decoration: none;">aguatech.in</a>
      ${DocumentEmailTemplate.renderFooterSocialBar()}
    </div>

  </div>
</body>
</html>
    `;
  }

  /**
   * Builds executive HTML email for Sales Order Acknowledgement (OA)
   */
  public static buildSalesOrderEmail(options: SalesOrderEmailOptions): string {
    const { order, coverNote, senderName, salesRep } = options;
    const repName = salesRep?.name || senderName || 'Aguatech Order Operations';
    const grandTotalStr = (order.totalAmount || 0).toLocaleString('en-IN');
    const advanceStr = (order.advanceReceived || 0).toLocaleString('en-IN');
    const balanceStr = (order.balanceAmount || order.totalAmount - (order.advanceReceived || 0)).toLocaleString('en-IN');
    const pdfFilename = `Aguatech_Order_Acknowledgement_${order.orderNumber.replace(/[\/\\:]/g, '_')}.pdf`;

    const defaultIntro = `Dear ${escapeHtml(order.customerCompany || order.customerName || 'Valued Customer')},<br/><br/>We gratefully acknowledge receipt of your Purchase Order and are pleased to issue our official <strong>Order Acknowledgement (OA)</strong>. Production scheduling has been initiated at our Wagholi Pune plant.`;
    const formattedCover = formatCoverNoteHtml(coverNote, defaultIntro);

    return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.07); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 28px 30px; border-bottom: 4px solid #16a34a;">
      <h1 style="margin: 0; font-size: 21px; font-weight: 700; color: #ffffff;">AGUATECH ENGINEERS PVT. LTD.</h1>
      <p style="margin: 4px 0 0 0; font-size: 12.5px; color: #94a3b8;">Order Processing &amp; Production Management Division</p>
      <div style="margin-top: 10px;">
        <span style="display: inline-block; padding: 3px 9px; border-radius: 14px; font-size: 10px; font-weight: 700; background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4);">ORDER CONFIRMED &amp; BOOKED FOR PRODUCTION</span>
      </div>
    </div>
    <div style="background-color: #0f172a; padding: 10px 30px; border-bottom: 1px solid #1e293b; color: #ffffff; font-size: 12px; font-weight: 700;">
      OFFICIAL ORDER ACKNOWLEDGEMENT (OA) — REF: <span style="color: #38bdf8;">${escapeHtml(order.orderNumber)}</span>
    </div>
    <div style="padding: 28px 30px;">
      ${formattedCover}
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #16a34a; border-radius: 8px; padding: 18px 20px; margin: 20px 0;">
        <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">📋 Order Status &amp; Commercial Summary</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 5px 0; color: #64748b; width: 40%;"><strong>Order Acknowledgement No:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">${escapeHtml(order.orderNumber)}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Customer PO Reference:</strong></td>
            <td style="padding: 5px 0; color: #0284c7; font-weight: 700;">${escapeHtml(order.customerPoNumber || 'Confirmed PO')}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Order Commercial Total:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">₹${grandTotalStr} (Inclusive of Taxes)</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Advance Received:</strong></td>
            <td style="padding: 5px 0; color: #166534; font-weight: 800;">₹${advanceStr}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Balance Payable at PDI:</strong></td>
            <td style="padding: 5px 0; color: #b45309; font-weight: 700;">₹${balanceStr}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Committed Dispatch Date:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">${order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-IN') : '4-5 Weeks from PO'}</td>
          </tr>
        </table>
      </div>
      <div style="background-color: #eff6ff; border: 1.5px dashed #3b82f6; border-radius: 8px; padding: 14px 18px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 36px; vertical-align: top; font-size: 24px;">📎</td>
            <td style="vertical-align: top;">
              <div style="font-size: 13.5px; font-weight: 700; color: #1e40af;">Official Order Acknowledgement Attached</div>
              <div style="font-size: 12.5px; color: #1e3a8a; margin-top: 2px;"><strong>${escapeHtml(pdfFilename)}</strong></div>
            </td>
          </tr>
        </table>
      </div>
      <p style="font-size: 13px; color: #475569;">
        Our engineering and production team will keep you updated regarding stage-wise milestones. Pre-Dispatch Inspection (PDI) at our Wagholi works will be coordinated prior to factory release.
      </p>
      <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 20px;">
        <div style="font-size: 13.5px; font-weight: 700; color: #0f172a;">${escapeHtml(repName)}</div>
        <div style="font-size: 12px; color: #64748b;">Aguatech Engineers Pvt. Ltd. | Works: Wagholi, Pune – 412207 | +91-7030914656</div>
      </div>
      ${DocumentEmailTemplate.renderSocialMediaBox()}
    </div>
    <div style="background: #0f172a; color: #94a3b8; padding: 16px 30px; font-size: 11px; text-align: center;">
      Aguatech Engineers Pvt. Ltd. | 125% Proof Load Tested | <a href="https://www.aguatech.in/" target="_blank" style="color: #38bdf8; text-decoration: none;">aguatech.in</a>
      ${DocumentEmailTemplate.renderFooterSocialBar()}
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Builds executive HTML email for Proforma Invoice (PI) Advance Payment
   */
  public static buildProformaInvoiceEmail(options: ProformaInvoiceEmailOptions): string {
    const {
      order,
      coverNote,
      senderName,
      salesRep,
      piNumber,
      milestoneTitle,
      milestonePercent,
      advanceAmount,
      advancePercent = 50,
      shippingAddress,
      paymentTermsSchedule
    } = options;
    const repName = salesRep?.name || senderName || 'Aguatech Accounts & Finance';
    
    // Parse order metadata
    let orderMeta: Record<string, any> = {};
    if (order.specialInstructions) {
      try {
        orderMeta = JSON.parse(order.specialInstructions);
      } catch {
        orderMeta = { notes: order.specialInstructions };
      }
    }

    const effectivePiNum = piNumber || orderMeta.piNumber || (order.orderNumber ? order.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');
    const taxableTotal = (order.quotation?.taxableAmount || (order.quotation?.items && order.quotation.items.length > 0 ? order.quotation.items.reduce((s: number, it: any) => s + (it.taxableRate || it.totalAmount || 0), 0) : order.totalAmount)) || order.totalAmount;
    
    let effAdvanceAmt = 0;
    if (advanceAmount !== undefined && Number(advanceAmount) > 0) {
      effAdvanceAmt = Number(advanceAmount);
    } else if (milestonePercent !== undefined && Number(milestonePercent) > 0) {
      effAdvanceAmt = Math.round(taxableTotal * (Number(milestonePercent) / 100));
    } else if (orderMeta.advancePercent) {
      effAdvanceAmt = Math.round(taxableTotal * (orderMeta.advancePercent / 100));
    } else {
      effAdvanceAmt = Math.round(taxableTotal * 0.5);
    }

    const effectivePercentNum = milestonePercent !== undefined
      ? Number(milestonePercent)
      : (orderMeta.advancePercent || advancePercent || 50);

    const grandTotalStr = (order.totalAmount || 0).toLocaleString('en-IN');
    const advanceStr = effAdvanceAmt.toLocaleString('en-IN');
    const pdfFilename = `Aguatech_Proforma_Invoice_${effectivePiNum.replace(/[\/\\:]/g, '_')}.pdf`;

    const effectiveSchedule = paymentTermsSchedule || orderMeta.paymentTermsSchedule || order.paymentTerms || orderMeta.termsPayment || `${effectivePercentNum}% Advance with PO & balance before dispatch`;
    const effectiveStageName = milestoneTitle || (effectivePercentNum ? `Stage ${effectivePercentNum}% Milestone Advance` : 'Advance Payment');
    const effectiveShipAddr = shippingAddress || orderMeta.shippingAddress || (order as any).customer?.shippingAddress || (order as any).customer?.billingAddress || 'Customer Registered Works Site';

    const defaultIntro = `Dear ${escapeHtml(order.customerCompany || order.customerName || 'Valued Customer')},<br/><br/>Thank you for your Purchase Order. As per agreed commercial terms (<strong>${escapeHtml(effectiveSchedule)}</strong>), please find attached our official <strong>Proforma Invoice ${escapeHtml(effectivePiNum)}</strong> for processing the <strong>${escapeHtml(effectiveStageName)}</strong> amounting to <strong>₹${advanceStr}</strong> (${effectivePercentNum}% milestone demand) so our manufacturing plant can initiate work and dispatch staging without delay.`;
    const formattedCover = formatCoverNoteHtml(coverNote, defaultIntro);

    return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.07); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(135deg, #14532d 0%, #166534 100%); color: #ffffff; padding: 28px 30px; border-bottom: 4px solid #22c55e;">
      <h1 style="margin: 0; font-size: 21px; font-weight: 700; color: #ffffff;">AGUATECH ENGINEERS PVT. LTD.</h1>
      <p style="margin: 4px 0 0 0; font-size: 12.5px; color: #bbf7d0;">Finance &amp; Commercial Operations Division</p>
      <div style="margin-top: 10px;">
        <span style="display: inline-block; padding: 3px 9px; border-radius: 14px; font-size: 10px; font-weight: 700; background: rgba(255, 255, 255, 0.2); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.4);">${escapeHtml(effectiveStageName.toUpperCase())}</span>
      </div>
    </div>
    <div style="background-color: #14532d; padding: 10px 30px; border-bottom: 1px solid #166534; color: #ffffff; font-size: 12px; font-weight: 700;">
      PROFORMA INVOICE REF: <span style="color: #86efac;">${escapeHtml(effectivePiNum)}</span> | PO REF: <span style="color: #ffffff;">${escapeHtml(order.customerPoNumber || 'Confirmed Order')}</span>
    </div>
    <div style="padding: 28px 30px;">
      ${formattedCover}

      <!-- Highlighted Advance / Milestone Payment Banner Box -->
      <div style="background: #fefce8; border: 2px solid #facc15; border-radius: 10px; padding: 18px 20px; margin: 20px 0;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #ca8a04; padding-bottom: 10px; margin-bottom: 10px;">
          <span style="font-size: 13.5px; font-weight: 800; color: #854d0e; text-transform: uppercase; letter-spacing: 0.5px;">${escapeHtml(effectiveStageName)} Amount:</span>
          <span style="font-size: 19px; font-weight: 900; color: #713f12; font-family: monospace;">₹${advanceStr}</span>
        </div>
        <div style="font-size: 12px; color: #854d0e;">
          <strong>Basis:</strong> ${effectivePercentNum}% on basic order value | <strong>Total Order Value:</strong> ₹${grandTotalStr}
        </div>
      </div>

      <!-- Commercial Summary -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #15803d; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
        <h3 style="margin: 0 0 10px 0; font-size: 13.5px; font-weight: 700; color: #0f172a;">📋 Order &amp; Invoice Reference</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
          <tr>
            <td style="padding: 4px 0; color: #64748b; width: 42%;"><strong>Proforma Invoice No:</strong></td>
            <td style="padding: 4px 0; color: #0f172a; font-weight: 700;">${escapeHtml(effectivePiNum)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;"><strong>Order Acceptance (OA) Ref:</strong></td>
            <td style="padding: 4px 0; color: #0f172a; font-weight: 700;">${escapeHtml(order.orderNumber)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;"><strong>Customer PO No &amp; Date:</strong></td>
            <td style="padding: 4px 0; color: #0284c7; font-weight: 700;">${escapeHtml(order.customerPoNumber || 'Confirmed PO')} (${order.customerPoDate ? new Date(order.customerPoDate).toLocaleDateString('en-IN') : 'Confirmed'})</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;"><strong>Payment Terms Schedule:</strong></td>
            <td style="padding: 4px 0; color: #0f172a; font-weight: 600;">${escapeHtml(effectiveSchedule)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;"><strong>Delivery Plant / Destination:</strong></td>
            <td style="padding: 4px 0; color: #334155;">${escapeHtml(effectiveShipAddr)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;"><strong>Customer GSTIN:</strong></td>
            <td style="padding: 4px 0; color: #0f172a; font-family: monospace; font-weight: 700;">${escapeHtml(orderMeta.customerGst || order.quotation?.customerGst || (order as any).customer?.gstin || '27AAKFV4299E1ZO')}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;"><strong>Committed Dispatch:</strong></td>
            <td style="padding: 4px 0; color: #15803d; font-weight: 700;">${order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-IN') : 'Within 1-2 Weeks after advance'}</td>
          </tr>
        </table>
      </div>

      <!-- Bank Details Box -->
      <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
        <h4 style="margin: 0 0 8px 0; font-size: 13px; font-weight: 800; color: #166534; text-transform: uppercase;">🏦 Aguatech Engineers Banking Details (RTGS / NEFT / IMPS)</h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; color: #14532d;">
          <tr>
            <td style="padding: 3px 0; width: 35%;"><strong>Beneficiary Name:</strong></td>
            <td style="padding: 3px 0; font-weight: 700;">AGUATECH ENGINEERS PVT. LTD.</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;"><strong>Bank Name &amp; Branch:</strong></td>
            <td style="padding: 3px 0; font-weight: 600;">ICICI Bank Limited, Vimannagar Branch, Pune</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;"><strong>Current Account No.:</strong></td>
            <td style="padding: 3px 0; font-family: monospace; font-weight: 800; font-size: 13.5px; color: #047857;">091505010175</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;"><strong>IFSC Code:</strong></td>
            <td style="padding: 3px 0; font-family: monospace; font-weight: 800; font-size: 13.5px; color: #047857;">ICIC0000915</td>
          </tr>
        </table>
        <p style="margin: 10px 0 0 0; font-size: 11.5px; color: #15803d; font-style: italic;">
          * Kindly share the Bank UTR / Payment Advice copy to <strong>accounts@aguatech.in</strong> or <strong>info@aguatech.in</strong> for immediate payment reconciliation and production clearance.
        </p>
      </div>

      <!-- PDF Attachment Notice -->
      <div style="background-color: #f0fdf4; border: 1.5px dashed #22c55e; border-radius: 8px; padding: 14px 18px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 36px; vertical-align: top; font-size: 24px;">📄</td>
            <td style="vertical-align: top;">
              <div style="font-size: 13.5px; font-weight: 700; color: #15803d;">Official Proforma Invoice PDF Attached</div>
              <div style="font-size: 12.5px; color: #166534; margin-top: 2px;"><strong>${escapeHtml(pdfFilename)}</strong></div>
            </td>
          </tr>
        </table>
      </div>

      <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 20px;">
        <div style="font-size: 13.5px; font-weight: 700; color: #0f172a;">${escapeHtml(repName)}</div>
        <div style="font-size: 12px; color: #64748b;">Aguatech Engineers Pvt. Ltd. | Works: Wagholi, Pune – 412207 | +91-7030914656</div>
      </div>
      ${DocumentEmailTemplate.renderSocialMediaBox()}
    </div>
    <div style="background: #0f172a; color: #94a3b8; padding: 16px 30px; font-size: 11px; text-align: center;">
      Aguatech Engineers Pvt. Ltd. | GSTIN: 27AAWCA1592J1Z2 | PAN: AAWCA1592J | <a href="https://www.aguatech.in/" target="_blank" style="color: #38bdf8; text-decoration: none;">aguatech.in</a>
      ${DocumentEmailTemplate.renderFooterSocialBar()}
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Builds executive HTML email for AMC Contract dispatch
   */
  public static buildAmcEmail(options: AmcEmailOptions): string {
    const { amc, coverNote, senderName } = options;
    const repName = senderName || 'Aguatech Service Engine';
    const pdfFilename = `Aguatech_AMC_Agreement_${amc.contractNumber.replace(/[\/\\:]/g, '_')}.pdf`;
    const defaultIntro = `Dear ${escapeHtml(amc.customerName || 'Valued Customer')},<br/><br/>We are delighted to submit our official <strong>Annual Maintenance Contract (AMC) Agreement ${escapeHtml(amc.contractNumber)}</strong> for your machinery. Our factory-trained service engineers ensure round-the-clock equipment reliability and scheduled preventive maintenance.`;
    const formattedCover = formatCoverNoteHtml(coverNote, defaultIntro);

    return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.07); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 28px 30px; border-bottom: 4px solid #0284c7;">
      <h1 style="margin: 0; font-size: 21px; font-weight: 700; color: #ffffff;">AGUATECH ENGINEERS PVT. LTD.</h1>
      <p style="margin: 4px 0 0 0; font-size: 12.5px; color: #94a3b8;">Customer Service &amp; Annual Maintenance Division</p>
      <div style="margin-top: 10px;">
        <span style="display: inline-block; padding: 3px 9px; border-radius: 14px; font-size: 10px; font-weight: 700; background: rgba(59, 130, 246, 0.2); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.4);">24x7 BREAKDOWN RESPONSE</span>
      </div>
    </div>
    <div style="background-color: #0f172a; padding: 10px 30px; color: #ffffff; font-size: 12px; font-weight: 700;">
      ANNUAL MAINTENANCE CONTRACT (AMC) — CONTRACT NO: <span style="color: #38bdf8;">${escapeHtml(amc.contractNumber)}</span>
    </div>
    <div style="padding: 28px 30px;">
      ${formattedCover}
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #0284c7; border-radius: 8px; padding: 18px 20px; margin: 20px 0;">
        <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">🛠️ AMC Agreement Scope</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 5px 0; color: #64748b; width: 40%;"><strong>Contract Plan:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">${amc.contractType === 'COMPREHENSIVE' ? 'Comprehensive (Labor + Spares)' : 'Non-Comprehensive (Preventive + Labor)'}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Equipment Covered:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">${escapeHtml(amc.equipmentName || 'Industrial MHE Lift')}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Routine Preventive Visits:</strong></td>
            <td style="padding: 5px 0; color: #166534; font-weight: 700;">${amc.serviceVisitsPerYear || 4} Visits / Year + Unlimited Breakdown Calls</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;"><strong>Annual AMC Fee:</strong></td>
            <td style="padding: 5px 0; color: #0f172a; font-weight: 800;">₹${(amc.totalAmount || 0).toLocaleString('en-IN')}</td>
          </tr>
        </table>
      </div>
      <div style="background-color: #eff6ff; border: 1.5px dashed #3b82f6; border-radius: 8px; padding: 14px 18px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 36px; vertical-align: top; font-size: 24px;">📎</td>
            <td style="vertical-align: top;">
              <div style="font-size: 13.5px; font-weight: 700; color: #1e40af;">Official AMC Agreement Attached</div>
              <div style="font-size: 12.5px; color: #1e3a8a; margin-top: 2px;"><strong>${escapeHtml(pdfFilename)}</strong></div>
            </td>
          </tr>
        </table>
      </div>
      <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 20px;">
        <div style="font-size: 13.5px; font-weight: 700; color: #0f172a;">${escapeHtml(repName)}</div>
        <div style="font-size: 12px; color: #64748b;">Customer Service Division | Helpline: +91-7030914656 | service@aguatech.in</div>
      </div>
      ${DocumentEmailTemplate.renderSocialMediaBox()}
    </div>
    <div style="background: #0f172a; color: #94a3b8; padding: 16px 30px; font-size: 11px; text-align: center;">
      Aguatech Engineers Pvt. Ltd. | Pune Works: Wagholi, Pune – 412207 | <a href="https://www.aguatech.in/" target="_blank" style="color: #38bdf8; text-decoration: none;">aguatech.in</a>
      ${DocumentEmailTemplate.renderFooterSocialBar()}
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Builds executive branded HTML email for Customer Inbox Replies & Next-Step Commercial Responses
   */
  public static buildCustomerReplyEmail(options: CustomerReplyEmailOptions): string {
    const {
      quote,
      replyBody,
      senderName,
      intentLabel,
      attachedPdfFilename,
      customerReplyFrom,
      customerReplyDate,
      customerReplySnippet,
      salesRep
    } = options;

    const repName = salesRep?.name || senderName || 'Yogesh Patil';
    const repDesignation = salesRep?.designation || 'Sales Operations & Engineering';
    const repPhone = salesRep?.phone || '+91-7030914656 / +91-7030914657';
    const repCleanPhone = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914656';
    const repEmail = salesRep?.email || 'marketing@aguatech.in';

    const customerDisplayName = quote.customerName || quote.customerCompany || 'Valued Customer';
    const defaultIntro = `Dear ${escapeHtml(customerDisplayName)},<br/><br/>Thank you for your email regarding Quotation <strong>${escapeHtml(quote.quotationNumber)}</strong>. Please find our response below.`;
    const formattedReply = formatCoverNoteHtml(replyBody, defaultIntro);

    const attachedBoxHtml = attachedPdfFilename
      ? `
      <div style="background-color: #eff6ff; border: 1.5px dashed #3b82f6; border-radius: 8px; padding: 12px 16px; margin: 18px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 30px; vertical-align: top; font-size: 20px;">📎</td>
            <td style="vertical-align: top;">
              <div style="font-size: 13px; font-weight: 700; color: #1e40af;">Attached Official Quotation PDF</div>
              <div style="font-size: 12px; color: #1e3a8a; margin-top: 2px;"><strong>${escapeHtml(attachedPdfFilename)}</strong></div>
            </td>
          </tr>
        </table>
      </div>`
      : '';

    const quotedCustomerHtml = customerReplySnippet && customerReplySnippet.trim().length > 0
      ? `
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
        <div style="font-size: 11.5px; color: #64748b; margin-bottom: 8px;">
          On ${escapeHtml(customerReplyDate || 'recent email')}, ${escapeHtml(customerReplyFrom || quote.customerEmail || customerDisplayName)} wrote:
        </div>
        <blockquote style="margin: 0; padding: 10px 14px; border-left: 3px solid #cbd5e1; background: #f8fafc; color: #475569; font-size: 12.5px; line-height: 1.55; white-space: pre-wrap;">${escapeHtml(customerReplySnippet.slice(0, 1200))}</blockquote>
      </div>`
      : '';

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Re: Quotation ${escapeHtml(quote.quotationNumber)} - Aguatech Engineers</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.07); border: 1px solid #e2e8f0;">

    <!-- Executive Brand Header -->
    <div style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 22px 28px; border-bottom: 4px solid #0284c7;">
      <h1 style="margin: 0; font-size: 19px; font-weight: 700; letter-spacing: 0.4px; color: #ffffff;">AGUATECH ENGINEERS PVT. LTD.</h1>
      <p style="margin: 3px 0 0 0; font-size: 12px; color: #94a3b8;">Manufacturers of Material Handling Equipment, Hydraulic &amp; Winch Lifts | Wagholi, Pune</p>
    </div>

    <!-- Thread Reference Bar -->
    <div style="background-color: #0f172a; padding: 9px 28px; border-bottom: 1px solid #1e293b;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="font-size: 11.5px; font-weight: 700; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.4px;">
            💬 ${escapeHtml(intentLabel || 'COMMERCIAL FOLLOW-UP & RESPONSE')}
          </td>
          <td style="text-align: right; font-size: 11.5px; font-weight: 700; color: #f8fafc;">
            Quotation Ref: <span style="color: #38bdf8;">${escapeHtml(quote.quotationNumber)}</span>
          </td>
        </tr>
      </table>
    </div>

    <!-- Main Custom Reply Body -->
    <div style="padding: 26px 28px;">
      <div style="margin-bottom: 20px;">
        ${formattedReply}
      </div>

      ${attachedBoxHtml}

      <!-- Executive Contact Card -->
      <div style="border-top: 1px solid #e2e8f0; padding-top: 18px; margin-top: 22px;">
        <p style="margin: 0 0 4px 0; font-size: 13px; color: #475569;">Warm Regards,</p>
        <div style="font-size: 15px; font-weight: 700; color: #0f172a;">${escapeHtml(repName)}</div>
        <div style="font-size: 12.5px; color: #0284c7; font-weight: 600;">${escapeHtml(repDesignation)}</div>
        <div style="font-size: 13px; font-weight: 700; color: #1e293b; margin-top: 2px;">Aguatech Engineers Pvt. Ltd.</div>
        <div style="font-size: 12px; color: #475569; margin-top: 6px; line-height: 1.55;">
          📞 Mobile / WhatsApp: <strong>${escapeHtml(repPhone)}</strong> &nbsp;|&nbsp;
          <a href="https://wa.me/91${repCleanPhone}?text=Hi%20${encodeURIComponent(repName)},%20regarding%20Quotation%20${encodeURIComponent(quote.quotationNumber)}" target="_blank" style="color: #16a34a; font-weight: 700; text-decoration: none;">Chat on WhatsApp</a><br/>
          ✉️ Email: <a href="mailto:${escapeHtml(repEmail)}" style="color: #0284c7; text-decoration: none;">${escapeHtml(repEmail)}</a> | <a href="mailto:info@aguatech.in" style="color: #0284c7; text-decoration: none;">info@aguatech.in</a><br/>
          🌐 Website: <a href="https://www.aguatech.in/" target="_blank" style="color: #0284c7; text-decoration: none;">www.aguatech.in</a>
        </div>
      </div>

      ${DocumentEmailTemplate.renderSocialMediaBox()}

      ${quotedCustomerHtml}
    </div>

    <!-- Footer -->
    <div style="background: #0f172a; color: #94a3b8; padding: 14px 28px; font-size: 11px; text-align: center;">
      Aguatech Engineers Pvt. Ltd. | Works &amp; Sales Office: Wagholi, Pune – 412207 | 125% Proof Load Tested | <a href="https://www.aguatech.in/" target="_blank" style="color: #38bdf8; text-decoration: none;">www.aguatech.in</a>
      ${DocumentEmailTemplate.renderFooterSocialBar()}
    </div>
  </div>
</body>
</html>`;
  }
}

