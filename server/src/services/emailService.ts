import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { FirstResponseService, PRODUCT_TECH_PROFILES } from './firstResponseService';
import { CatalogService } from './catalogService';
import { renderQuotedOriginalThread } from './threadFormatter';

export interface EmailDispatchOptions {
  to: string;
  buyerName: string;
  productName: string;
  source: string;
  companyName?: string;
  specsSummary?: string;
  rawEmailBody?: string;
  inquiryDate?: Date;
  buyerDetailsJson?: string;
  originalSubject?: string;
  originalMessageId?: string;
  customSubject?: string;
  customHtml?: string;
  isReEngagement?: boolean;
  assignedSalesPerson?: {
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    whatsappPhone?: string | null;
    email?: string | null;
  } | null;
}

export interface EmailDispatchResult {
  success: boolean;
  messageId?: string;
  status: 'SENT' | 'SIMULATED' | 'FAILED' | 'SKIPPED_MASKED';
  recipient: string;
  subject: string;
  bodySnippet: string;
  error?: string;
}

export class EmailService {
  private static transporter: nodemailer.Transporter | null = null;

  /**
   * Initialize or retrieve SMTP transporter (bound to aguatechengineers@gmail.com)
   */
  private static getTransporter() {
    if (!this.transporter) {
      const host = process.env.SMTP_HOST || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT) || 587;
      const user = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
      const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';

      if (user && pass) {
        this.transporter = nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: { user, pass }
        });
      }
    }
    return this.transporter;
  }

  /**
   * General purpose direct HTML email dispatch method
   */
  public static async sendEmail(options: { to: string; subject: string; html: string; cc?: string; replyTo?: string; senderName?: string }): Promise<boolean> {
    try {
      const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';
      if (!isLiveEmailEnabled) {
        console.log(`🛡️ [SAFE TESTING MODE ACTIVE] Outbound email paused for ${options.to} ("${options.subject}"). Simulated log recorded.`);
        return true;
      }

      const transporter = this.getTransporter();
      if (!transporter) {
        console.warn('⚠️ SMTP Transporter unconfigured. Email skipped.');
        return false;
      }

      const senderEmail = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
      const displayFrom = options.senderName ? `"${options.senderName}"` : '"Aguatech Engineers Pvt. Ltd."';
      const attachments: any[] = [];
      if (options.html.includes('cid:aepl-logo')) {
        const path = await import('path');
        const fs = await import('fs');
        const logoCandidates = [
          path.resolve(__dirname, '../assets/aepl-logo.png'),
          path.resolve(__dirname, '../../src/assets/aepl-logo.png')
        ];
        const logoPath = logoCandidates.find((p) => fs.existsSync(p));
        if (logoPath) {
          attachments.push({
            filename: 'aepl-logo.png',
            path: logoPath,
            cid: 'aepl-logo'
          });
        }
      }
      await transporter.sendMail({
        from: `${displayFrom} <${senderEmail}>`,
        to: options.to,
        cc: options.cc,
        replyTo: options.replyTo,
        subject: options.subject,
        html: options.html,
        attachments: attachments.length > 0 ? attachments : undefined
      });
      return true;
    } catch (err: any) {
      console.error('⚠️ sendEmail failure:', err.message);
      return false;
    }
  }

  /**
   * Helper to format the original notification into a clean, authentic quoted email thread
   */
  public static renderQuotedOriginalThread(options: {
    source: string;
    inquiryDate?: Date | string;
    originalSubject?: string;
    productName: string;
    buyerName: string;
    buyerDetailsJson?: string;
    rawEmailBody?: string;
    senderEmail?: string;
  }): string {
    return renderQuotedOriginalThread(options);
  }

  /**
   * Sends the professional B2B introductory email with questionnaire, dealerships & original thread quote
   */
  public static async sendInstantIntroductoryEmail(options: EmailDispatchOptions): Promise<EmailDispatchResult> {
    const { to, buyerName, productName, source, specsSummary, rawEmailBody, inquiryDate, buyerDetailsJson, originalSubject, customSubject, customHtml } = options;

    if (!to || to.includes('noreply@noreply.tradeindia.com') || to.startsWith('noreply@')) {
      return {
        success: false,
        status: 'SKIPPED_MASKED',
        recipient: to,
        subject: `Inquiry for ${productName}`,
        bodySnippet: 'Skipped sending email because TradeIndia masked email (noreply) bounces. Handled via WhatsApp.',
        error: 'TradeIndia masked email cannot receive direct replies.'
      };
    }

    const companyName = 'AGUATECH ENGINEERS PVT. LTD.';
    const senderEmail = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';

    // Dynamic sales person capture from User Management
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = options.assignedSalesPerson?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || '+91-7030914657';
    const repEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';

    // CC includes marketing@aguatech.in AND the assigned salesperson's direct email
    const ccList = Array.from(new Set(['marketing@aguatech.in', repEmail]))
      .filter(e => e && e !== senderEmail);
    const cc = ccList.join(', ');

    // Reply-To ensures replies go to the salesperson, marketing, and aguatechengineers
    const replyToList = Array.from(new Set([repEmail, 'marketing@aguatech.in', senderEmail]))
      .filter(Boolean);
    const replyTo = replyToList.join(', ');

    const primaryPhone = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914657';
    const website = 'https://www.aguatech.in';
    const indiamartUrl = 'https://www.indiamart.com/aguatechengineers/';
    const tradeindiaUrl = 'https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/';
    const worksAddress = 'M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.';

    // Generate subject line with Re: threading for authenticity
    let subject = customSubject;
    if (!subject) {
      if (originalSubject) {
        const cleanOrig = originalSubject.replace(/^(re|fwd|fw):\s*/i, '').trim();
        subject = `Re: ${cleanOrig} | Aguatech Engineers (Dingli & Stakon Dealer)`;
      } else {
        subject = `Re: Inquiry for ${productName} — Aguatech Engineers Pvt. Ltd. (Pune)`;
      }
    }

    // Get product questions
    const categoryKey = FirstResponseService.detectProductCategory(productName);
    const profile = PRODUCT_TECH_PROFILES[categoryKey] || PRODUCT_TECH_PROFILES.GENERAL_MHE;
    const questions = profile.questionnaire || [
      'What is your target load carrying / lifting capacity?',
      'What are the required platform / fork dimensions?',
      'What is the maximum lift / travel height required?',
      'What is the delivery site location / PIN code?'
    ];

    const questionsListHtml = questions.map((q, idx) => `<li style="margin-bottom: 6px;"><strong>${q}</strong></li>`).join('');

    // Quoted original thread block
    const quotedThreadHtml = this.renderQuotedOriginalThread({
      source,
      inquiryDate,
      originalSubject,
      productName,
      buyerName,
      buyerDetailsJson,
      rawEmailBody,
      senderEmail
    });

    const htmlContent = customHtml || `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 680px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; background: #ffffff;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); padding: 26px 28px; text-align: left; border-bottom: 4px solid #0284c7;">
          <h2 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">${companyName}</h2>
          <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 13px;">
            Authorized Dealer: <strong>DINGLI</strong> (AWP / Booms) &bull; Authorized Distributor: <strong>STAKON</strong> (Stackers & BOPT)
          </p>
          <div style="margin-top: 10px; font-size: 11px; color: #38bdf8;">
            ISO 9001:2015 Certified &bull; 125% Proof Load Tested &bull; Wagholi Works, Pune
          </div>
        </div>

        <!-- Content -->
        <div style="padding: 28px 28px 20px 28px;">
          <p style="font-size: 15px; margin-top: 0; color: #0f172a;">
            Dear <strong>${buyerName || 'Valued Customer'}</strong>,
          </p>

          <p style="font-size: 14px; color: #334155;">
            Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>!
          </p>

          <p style="font-size: 14px; color: #334155;">
            This is <strong>${repName}</strong> (${repDesignation}) from Aguatech Engineers Pvt. Ltd., Pune. Thank you for contacting us regarding your requirement for <strong>"${productName}"</strong> (original inquiry details referenced below for your records).
          </p>

          <p style="font-size: 14px; color: #334155;">
            We are pleased to introduce ourselves as a leading manufacturer, supplier, and service provider of heavy-duty Material Handling Equipment (MHE). Please find attached our technical equipment catalog and company credentials for your kind reference.
          </p>

          <!-- Dealerships Box -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; padding: 16px 18px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
              Authorized Dealerships & Manufacturing Capabilities:
            </p>
            <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #334155; line-height: 1.6;">
              <li style="margin-bottom: 8px;">
                <strong>Authorized Dealer for DINGLI:</strong> Offering a comprehensive range of Brand New 2026 Access Work Platforms (AWP / MEWP), including Electric Scissor Lifts, Telescopic & Articulated Boom Lifts (up to 40m), and Vertical Mast Lifts. Designed for safe, efficient, and reliable elevated work in installation, construction, and plant maintenance.
              </li>
              <li style="margin-bottom: 8px;">
                <strong>Authorized Distributor for STAKON (by JREW Engineering Ltd):</strong> Providing a complete range of 100% indigenous Full Electric Walkie & Stand-on Stackers, Reach Stackers, and Battery-Operated Pallet Trucks (BOPT) for high-efficiency warehousing.
              </li>
              <li>
                <strong>In-House AEPL Manufacturing:</strong> Hand Pallet Trucks (Standard 2.5T–5T, SS-304 Pharma Grade, Reel Carrier, High Lift 800mm), Hydraulic Scissor Lift Tables (Mobile & Pit-Mounted up to 20T), Industrial Goods Lifts (up to 24m), Electro-Hydraulic Dock Levellers & Mobile Yard Ramps (10T–15T), Drum Lifter-Cum-Tilters, and Shop-Floor Cranes.
              </li>
            </ul>
          </div>

          <!-- Visual Dealership Catalogs (Stakon & Dingli Flyers Attached) -->
          <div style="margin: 22px 0; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; text-align: center;">
            <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.5px;">
              ⭐ 2026 Official Dealership Product Flyers (Enclosed):
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; margin-top: 8px;">
              <tr>
                <td width="50%" style="padding: 6px; vertical-align: top;">
                  <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; text-align: center;">
                    <div style="font-weight: 700; color: #0284c7; font-size: 13px; margin-bottom: 4px;">STAKON Stack Conveniently</div>
                    <p style="font-size: 11px; color: #64748b; margin: 0 0 8px 0;">Reach Stackers &bull; Semi Electric &bull; Walkie & Platform Stackers</p>
                    <a href="https://aguatech-flowerp.pages.dev/catalogs/stakon-stacking-solutions-2026.jpg" target="_blank" style="display: inline-block; padding: 6px 12px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 11px; font-weight: 600;">
                      📥 View STAKON Flyer
                    </a>
                  </div>
                </td>
                <td width="50%" style="padding: 6px; vertical-align: top;">
                  <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; text-align: center;">
                    <div style="font-weight: 700; color: #ea580c; font-size: 13px; margin-bottom: 4px;">DINGLI Exceed New Height</div>
                    <p style="font-size: 11px; color: #64748b; margin: 0 0 8px 0;">Brand New 2026 Scissor Lifts &bull; Boom Lifts &bull; Vertical Lifts</p>
                    <a href="https://aguatech-flowerp.pages.dev/catalogs/dingli-awp-access-platforms-2026.jpg" target="_blank" style="display: inline-block; padding: 6px 12px; background: #ea580c; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 11px; font-weight: 600;">
                      📥 View DINGLI Flyer
                    </a>
                  </div>
                </td>
              </tr>
            </table>
          </div>

          <!-- Technical Questionnaire Box -->
          <div style="background: #fffbeb; border: 1px solid #fef3c7; border-left: 4px solid #f59e0b; padding: 16px 18px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #92400e;">
              📋 Engineering Qualification Checklist for "${productName}":
            </p>
            <p style="margin: 0 0 10px 0; font-size: 13px; color: #78350f;">
              To help our engineering desk provide you with the most accurate technical specification sheet, CAD layout drawing, and competitive commercial quotation, kindly confirm:
            </p>
            <ol style="margin: 0; padding-left: 20px; font-size: 13px; color: #78350f; line-height: 1.6;">
              ${questionsListHtml}
            </ol>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #b45309;">
              Tip: You can simply reply directly to this email with your answers or share your layout drawing.
            </p>
          </div>

          <!-- Digital Catalogs & Quick Connect -->
          <div style="background: #f1f5f9; padding: 14px 18px; border-radius: 6px; margin: 20px 0; font-size: 13px; color: #334155;">
            <p style="margin: 0 0 8px 0; font-weight: 700; color: #0f172a;">Explore Our Verified Catalogs & Fast Track Response:</p>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <a href="${website}" style="display: inline-block; padding: 6px 12px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 600;">Website: www.aguatech.in</a>
              <a href="${indiamartUrl}" style="display: inline-block; padding: 6px 12px; background: #1d4ed8; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 600;">IndiaMART Verified Catalog</a>
              <a href="${tradeindiaUrl}" style="display: inline-block; padding: 6px 12px; background: #c2410c; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 600;">TradeIndia Store</a>
              <a href="https://wa.me/91${primaryPhone}?text=Hi%20${encodeURIComponent(repName)},%20inquiring%20about%20${encodeURIComponent(productName)}" style="display: inline-block; padding: 6px 12px; background: #15803d; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 600;">💬 1-Click WhatsApp Chat (${repName})</a>
            </div>
          </div>

          <p style="font-size: 13px; color: #334155; line-height: 1.6;">
            We kindly request you to share our company profile with your <strong>Procurement, Stores, Projects, and Maintenance teams</strong> for any current or upcoming requirements.
          </p>

          <p style="font-size: 13px; color: #334155; line-height: 1.6;">
            Should you have any ongoing or upcoming projects requiring Material Handling or Access Equipment, we would be delighted to understand your requirements and offer the most suitable and cost-effective solutions.
          </p>

          <p style="font-size: 13px; color: #334155; margin-bottom: 0;">
            Thank you for your time and consideration. We look forward to hearing from you.
          </p>

          <!-- Signature with Assigned Sales Engineer Details -->
          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; line-height: 1.6;">
            <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">Thanks & Best Regards,</p>
            <p style="margin: 0 0 2px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${repName}</p>
            <p style="margin: 0 0 4px 0; font-size: 13px; color: #0369a1; font-weight: 600;">${repDesignation}</p>
            <p style="margin: 0 0 6px 0; font-weight: 700; color: #0284c7; font-size: 14px;">${companyName}</p>
            <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
              Direct Mobile / WhatsApp: <strong>${repPhone}</strong>
            </p>
            <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
              Direct Email: <a href="mailto:${repEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${repEmail}</a>
            </p>
            <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
              General Inquiries: <a href="mailto:marketing@aguatech.in" style="color: #0284c7; text-decoration: none; font-weight: 600;">marketing@aguatech.in</a> | <a href="mailto:${senderEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${senderEmail}</a>
            </p>
            <p style="margin: 0 0 3px 0; font-size: 12px; color: #64748b;">
              Works & Sales Office: ${worksAddress}
            </p>
            <p style="margin: 0; font-size: 12px; color: #64748b;">
              Website: <a href="${website}" style="color: #0284c7; text-decoration: none; font-weight: 600;">www.aguatech.in</a>
            </p>
          </div>

          <!-- Quoted Original Email Thread -->
          ${quotedThreadHtml}
        </div>

        <!-- Footer -->
        <div style="background-color: #0f172a; padding: 18px 28px; font-size: 11px; color: #94a3b8; border-top: 1px solid #1e293b; text-align: left;">
          <p style="margin: 0 0 4px 0;"><strong>${companyName}</strong> &bull; Wagholi Industrial Belt, Pune - 412207</p>
          <p style="margin: 0;">This email is a formal business reply to your commercial inquiry on ${source}. Direct replies to this thread reach ${repName} (${repEmail}) and management.</p>
        </div>
      </div>
    `;

    // Fetch official PDF catalog for this equipment category to attach
    const attachments: Array<{ filename: string; path: string; contentType: string }> = [];
    try {
      const catalogPath = await CatalogService.getCatalogPdfPath(categoryKey);
      if (catalogPath && fs.existsSync(catalogPath)) {
        attachments.push({
          filename: path.basename(catalogPath),
          path: catalogPath,
          contentType: 'application/pdf'
        });
      }

      // Attach 2026 STAKON and DINGLI official color flyers
      const stakonFlyerPath = path.resolve(__dirname, '../../client/public/catalogs/stakon-stacking-solutions-2026.jpg');
      const dingliFlyerPath = path.resolve(__dirname, '../../client/public/catalogs/dingli-awp-access-platforms-2026.jpg');
      if (fs.existsSync(stakonFlyerPath)) {
        attachments.push({
          filename: 'STAKON-Efficient-Stacking-Solutions-2026.jpg',
          path: stakonFlyerPath,
          contentType: 'image/jpeg'
        });
      }
      if (fs.existsSync(dingliFlyerPath)) {
        attachments.push({
          filename: 'DINGLI-Brand-New-2026-Equipment.jpg',
          path: dingliFlyerPath,
          contentType: 'image/jpeg'
        });
      }
    } catch (catErr: any) {
      console.warn('⚠️ Notice: Could not attach catalog PDF/Flyer:', catErr.message);
    }

    // HARD SAFE TESTING MODE: Unless ENABLE_LIVE_CUSTOMER_EMAILS=true is explicitly set in environment,
    // NEVER send live emails to customers. Always generate dummy notification / simulation log in CRM discussion history.
    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';

    if (!isLiveEmailEnabled) {
      return {
        success: true,
        messageId: `safe-sim-${Date.now()}`,
        status: 'SIMULATED',
        recipient: to,
        subject,
        bodySnippet: `🛡️ [SAFE TESTING MODE ACTIVE] External customer email delivery paused. Technical inquiry draft & catalog attachment simulated for ${to} from ${senderEmail} (CC: ${cc}, Reply-To: ${replyTo}, Sales: ${repName}). Stored in CRM discussion log.`
      };
    }

    const transporter = this.getTransporter();

    // If live SMTP credentials are configured and live emails explicitly enabled, send real email
    if (transporter && process.env.SMTP_PASS) {
      try {
        const mailPayload: any = {
          from: `"${repName} | Aguatech Engineers" <${senderEmail}>`,
          to,
          cc,
          replyTo,
          subject,
          html: htmlContent,
          attachments
        };

        if (options.originalMessageId) {
          mailPayload.inReplyTo = options.originalMessageId;
          mailPayload.references = options.originalMessageId;
          mailPayload.headers = {
            'In-Reply-To': options.originalMessageId,
            'References': options.originalMessageId
          };
        }

        const info = await transporter.sendMail(mailPayload);

        return {
          success: true,
          messageId: info.messageId,
          status: 'SENT',
          recipient: to,
          subject,
          bodySnippet: `Sent formal introductory email with catalog attachment for "${productName}" to ${to} (CC: ${cc}, Reply-To: ${replyTo}, Sales: ${repName}) from ${senderEmail}`
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'FAILED',
          recipient: to,
          subject,
          bodySnippet: `Failed to deliver to ${to}: ${err.message}`,
          error: err.message
        };
      }
    }

    // Default simulation (Safe development mode)
    return {
      success: true,
      messageId: `sim-mail-${Date.now()}`,
      status: 'SIMULATED',
      recipient: to,
      subject,
      bodySnippet: `[Simulation Mode] Threaded introductory email + ${attachments.length > 0 ? attachments[0].filename : 'PDF catalog'} prepared for ${to} from ${senderEmail} (CC: ${cc}, Reply-To: ${replyTo}, Sales: ${repName}). Set SMTP_PASS to send live.`
    };
  }

  /**
   * Template 2: Fresh Introduction & Re-Engagement Email (For Historical Customers: >60 Days – 2 Years)
   */
  public static async sendReEngagementEmail(options: EmailDispatchOptions): Promise<EmailDispatchResult> {
    const { to, buyerName, productName, source, inquiryDate, originalSubject, originalMessageId, rawEmailBody, buyerDetailsJson } = options;

    if (!to || to.includes('noreply@noreply.tradeindia.com') || to.startsWith('noreply@')) {
      return {
        success: false,
        status: 'SKIPPED_MASKED',
        recipient: to,
        subject: 'Introduction & 2026 MHE Portfolio',
        bodySnippet: 'Skipped masked email',
        error: 'TradeIndia masked email cannot receive direct replies.'
      };
    }

    const companyName = 'AGUATECH ENGINEERS PVT. LTD.';
    const senderEmail = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';

    // Dynamic sales person assignment
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = options.assignedSalesPerson?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || '+91-7030914657';
    const repEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';

    const ccList = Array.from(new Set(['marketing@aguatech.in', repEmail]))
      .filter(e => e && e !== senderEmail);
    const ccEmail = ccList.join(', ');

    const replyToList = Array.from(new Set([repEmail, 'marketing@aguatech.in', senderEmail]))
      .filter(Boolean);
    const replyTo = replyToList.join(', ');

    const primaryPhone = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914657';
    const website = 'https://www.aguatech.in';
    const indiamartUrl = 'https://www.indiamart.com/aguatechengineers/';
    const tradeindiaUrl = 'https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/';
    const worksAddress = 'M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.';

    let subject = options.customSubject;
    if (!subject) {
      if (originalSubject) {
        const cleanOrig = originalSubject.replace(/^(re|fwd|fw):\s*/i, '').trim();
        subject = `Re: ${cleanOrig} | Aguatech Engineers 2026 Portfolio & Complete Catalogs`;
      } else {
        subject = `Re: Inquiry for ${productName || 'Material Handling Equipment'} — 2026 Portfolio & Complete Catalogs (Aguatech Engineers, Pune)`;
      }
    }

    const inqDateStr = inquiryDate && !isNaN(new Date(inquiryDate).getTime())
      ? new Date(inquiryDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'earlier inquiry';

    // Format quoted original inquiry thread so customer immediately recalls previous interaction
    const quotedThreadHtml = this.renderQuotedOriginalThread({
      source,
      inquiryDate,
      originalSubject,
      productName,
      buyerName,
      buyerDetailsJson,
      rawEmailBody,
      senderEmail
    });

    const htmlContent = options.customHtml || `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 680px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; background: #ffffff;">
        <div style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); padding: 26px 28px; text-align: left; border-bottom: 4px solid #0284c7;">
          <h2 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700;">${companyName}</h2>
          <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 13px;">
            Authorized Dealer: <strong>DINGLI</strong> (Access Work Platforms) &bull; Authorized Distributor: <strong>STAKON</strong> (Stackers & BOPT)
          </p>
          <div style="margin-top: 10px; font-size: 11px; color: #38bdf8;">
            ISO 9001:2015 Certified &bull; 125% Proof Load Tested &bull; Wagholi Works, Pune
          </div>
        </div>

        <div style="padding: 28px;">
          <p style="font-size: 15px; margin-top: 0;">Dear <strong>${buyerName || 'Valued Customer'}</strong>,</p>
          <p style="font-size: 14px; color: #334155;">Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>, Pune!</p>
          
          <p style="font-size: 14px; color: #334155;">
            This is <strong>${repName}</strong> (${repDesignation}). We had the pleasure of receiving your inquiry regarding <strong>"${productName}"</strong> via <strong>${source}</strong> (referenced in the original email thread below for your convenience).
          </p>

          <p style="font-size: 14px; color: #334155;">
            As we enter 2026, we are reaching out to re-connect and present our expanded <strong>2026 range of Material Handling Equipment (MHE), Hydraulic Solutions, and Elevated Access Platforms</strong> for your plant, warehouse, and project requirements.
          </p>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; padding: 16px 18px; border-radius: 6px; margin: 20px 0; font-size: 13px; line-height: 1.6;">
            <p style="margin: 0 0 8px 0; font-weight: 700; color: #0f172a;">OUR EXPANDED 2026 CAPABILITIES:</p>
            <p style="margin: 0 0 6px 0;"><strong>1. In-House AEPL Manufacturing:</strong> Hand Pallet Trucks (Standard 2.5T–5T, SS-304, Reel Carrier), Hydraulic Scissor Lift Tables (Mobile & Pit-Mounted up to 20T), Goods Lifts (up to 24m), Dock Levellers & Yard Ramps (10T–15T), Drum Lifter-Cum-Tilters, and Shop-Floor Cranes.</p>
            <p style="margin: 0 0 6px 0;"><strong>2. Authorized Dealership for DINGLI (Brand New 2026 Inventory):</strong> Electric Scissor Lifts, Articulated & Telescopic Boom Lifts (8m to 40m working height), and Vertical Mast Lifts.</p>
            <p style="margin: 0;"><strong>3. Authorized Distribution of STAKON (by JREW Engineering Ltd):</strong> 100% indigenous Full Electric Stackers (Walkie & Stand-on), High-Reach Electric Stackers, and Heavy-Duty Battery-Operated Pallet Trucks (BOPT).</p>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 14px 18px; border-radius: 6px; margin: 20px 0; font-size: 13px;">
            <p style="margin: 0 0 6px 0; font-weight: 700; color: #1e40af;">How Can We Assist Your Facility This Year?</p>
            <p style="margin: 0; color: #1e3a8a;">
              Whether you are planning new warehouse expansion, replacing ageing manual trolleys with powered electric equipment, or upgrading elevated maintenance access — we invite you to share your upcoming requirements or forward this profile to your Procurement, Maintenance, and Projects teams.
            </p>
          </div>

          <!-- Verified Online Catalogs & Direct Links -->
          <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 18px 20px; margin: 24px 0;">
            <p style="margin: 0 0 12px 0; font-weight: 700; color: #0f172a; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">
              📁 Explore Our Verified 2026 Online Catalogs & Portals:
            </p>
            <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px;">
              <a href="${indiamartUrl}" style="display: inline-block; padding: 8px 14px; background: #1d4ed8; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700;">
                🏬 IndiaMART Verified Catalog
              </a>
              <a href="${tradeindiaUrl}" style="display: inline-block; padding: 8px 14px; background: #c2410c; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700;">
                🏭 TradeIndia Official Store
              </a>
              <a href="https://aguatech.in/catalogue.pdf" style="display: inline-block; padding: 8px 14px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700;">
                📥 2026 Aguatech Product PDF Catalog
              </a>
              <a href="https://wa.me/91${primaryPhone}?text=Hi%20${encodeURIComponent(repName)},%20please%20send%20us%20your%202026%20MHE%20Catalog" style="display: inline-block; padding: 8px 14px; background: #15803d; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700;">
                💬 1-Click WhatsApp Connect (${repName})
              </a>
            </div>

            <!-- Product Specific Direct Downloads -->
            <p style="margin: 0 0 8px 0; font-weight: 600; color: #334155; font-size: 12px;">
              Product-Specific Direct Specification Catalogs:
            </p>
            <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #475569; line-height: 1.6;">
              <li><strong>Goods Lifts & Mezzanine Lifts:</strong> <a href="https://aguatech.in/catalogs/aguatech-goods-lifts-specifications.pdf" style="color: #0284c7;">Download PDF Specs</a> | <a href="https://www.tradeindia.com/products/electro-hydraulic-goods-lift-c12339448.html" style="color: #c2410c;">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/goods-lift.html#2850499974733" style="color: #1d4ed8;">IndiaMART</a></li>
              <li><strong>Hydraulic Scissor Lift Tables (Mobile & Pit):</strong> <a href="https://aguatech.in/catalogs/aguatech-hydraulic-scissor-lifts.pdf" style="color: #0284c7;">Download PDF Specs</a> | <a href="https://www.tradeindia.com/products/powered-scissor-lift-table-c12339439.html" style="color: #c2410c;">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-scissor-lift.html#2850362981548" style="color: #1d4ed8;">IndiaMART</a></li>
              <li><strong>STAKON Full Electric Stackers & BOPT:</strong> <a href="https://aguatech.in/catalogs/aguatech-hydraulic-electric-stackers.pdf" style="color: #0284c7;">Download PDF Specs</a> | <a href="https://www.tradeindia.com/products/walkie-full-electric-stacker-c12339518.html" style="color: #c2410c;">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/electric-stacker.html#2851518326873" style="color: #1d4ed8;">IndiaMART</a></li>
              <li><strong>Dock Levellers & Mobile Yard Ramps:</strong> <a href="https://aguatech.in/catalogs/aguatech-dock-levelers.pdf" style="color: #0284c7;">Download PDF Specs</a> | <a href="https://www.tradeindia.com/products/hydraulic-dock-leveler-c12339442.html" style="color: #c2410c;">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2851351147555" style="color: #1d4ed8;">IndiaMART</a></li>
            </ul>
          </div>

          <!-- Signature -->
          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; line-height: 1.6;">
            <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">Thanks & Best Regards,</p>
            <p style="margin: 0 0 2px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${repName}</p>
            <p style="margin: 0 0 4px 0; font-size: 13px; color: #0369a1; font-weight: 600;">${repDesignation}</p>
            <p style="margin: 0 0 6px 0; font-weight: 700; color: #0284c7; font-size: 14px;">${companyName}</p>
            <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
              Direct Mobile / WhatsApp: <strong>${repPhone}</strong>
            </p>
            <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
              Direct Email: <a href="mailto:${repEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${repEmail}</a>
            </p>
            <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
              General Inquiries: <a href="mailto:marketing@aguatech.in" style="color: #0284c7; text-decoration: none; font-weight: 600;">marketing@aguatech.in</a> | <a href="mailto:${senderEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${senderEmail}</a>
            </p>
            <p style="margin: 0 0 3px 0; font-size: 12px; color: #64748b;">
              Works & Sales Office: ${worksAddress}
            </p>
            <p style="margin: 0; font-size: 12px; color: #64748b;">
              Website: <a href="${website}" style="color: #0284c7; text-decoration: none; font-weight: 600;">www.aguatech.in</a>
            </p>
          </div>

          <!-- Quoted Original Email Thread -->
          ${quotedThreadHtml}
        </div>
      </div>
    `;

    // Attach PDF catalog
    const categoryKey = FirstResponseService.detectProductCategory(productName || '');
    const attachments: Array<{ filename: string; path: string; contentType: string }> = [];
    try {
      const catalogPath = await CatalogService.getCatalogPdfPath(categoryKey);
      if (catalogPath && fs.existsSync(catalogPath)) {
        attachments.push({
          filename: path.basename(catalogPath),
          path: catalogPath,
          contentType: 'application/pdf'
        });
      }
    } catch (e: any) { }

    // HARD SAFE TESTING MODE: Unless ENABLE_LIVE_CUSTOMER_EMAILS=true is explicitly set,
    // NEVER send live emails to customers. Always generate dummy notification / simulation log in CRM discussion history.
    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';

    if (!isLiveEmailEnabled) {
      return {
        success: true,
        messageId: `safe-sim-reengage-${Date.now()}`,
        status: 'SIMULATED',
        recipient: to,
        subject,
        bodySnippet: `🛡️ [SAFE TESTING MODE ACTIVE] External customer email delivery paused. 2026 Portfolio re-engagement email simulated for ${to} from ${senderEmail} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName}). Stored in CRM discussion log.`
      };
    }

    const transporter = this.getTransporter();
    if (transporter && process.env.SMTP_PASS) {
      try {
        const mailPayload: any = {
          from: `"${repName} | Aguatech Engineers" <${senderEmail}>`,
          to,
          cc: ccEmail,
          replyTo,
          subject,
          html: htmlContent,
          attachments
        };

        if (originalMessageId) {
          mailPayload.inReplyTo = originalMessageId;
          mailPayload.references = originalMessageId;
          mailPayload.headers = {
            'In-Reply-To': originalMessageId,
            'References': originalMessageId
          };
        }

        const info = await transporter.sendMail(mailPayload);

        return {
          success: true,
          messageId: info.messageId,
          status: 'SENT',
          recipient: to,
          subject,
          bodySnippet: `Sent 2026 Portfolio re-engagement email to ${to} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName})`
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'FAILED',
          recipient: to,
          subject,
          bodySnippet: `Failed re-engagement to ${to}: ${err.message}`,
          error: err.message
        };
      }
    }

    return {
      success: true,
      messageId: `sim-re-engage-${Date.now()}`,
      status: 'SIMULATED',
      recipient: to,
      subject,
      bodySnippet: `[Simulation Mode] Re-engagement email prepared for ${to} from ${senderEmail} (CC: ${ccEmail}).`
    };
  }
}
