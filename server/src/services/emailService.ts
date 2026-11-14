import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { FirstResponseService } from './firstResponseService';
import { CatalogService } from './catalogService';
import { renderQuotedOriginalThread } from './threadFormatter';

export interface EmailDispatchOptions {
  to: string;
  buyerName: string;
  productName: string;
  source: string;
  companyName?: string;
  city?: string;
  state?: string;
  quantity?: number | string;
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
      const port = Number(process.env.SMTP_PORT) || 465;
      const user = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
      const rawPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
      const pass = rawPass.replace(/\s+/g, '');

      if (user && pass) {
        this.transporter = nodemailer.createTransport({
          host: host === 'smtp.gmail.com' ? 'smtp.gmail.com' : host,
          port: port,
          secure: port === 465,
          family: 4,
          auth: { user, pass },
          tls: {
            rejectUnauthorized: false
          },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 20000
        } as any);
      }
    }
    return this.transporter;
  }

  /**
   * Internal company mailboxes that route into the central Gmail account.
   * These must NEVER be placed in CC, because Google automatically saves
   * all sent emails in the Sent/Outbox folder; placing them in CC causes
   * Gmail to deliver redundant copies into your own Inbox!
   */
  public static getInternalMailboxes(): Set<string> {
    const authUser = (process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com').toLowerCase();
    const fromEmail = (process.env.SMTP_FROM_EMAIL || 'info@aguatech.in').toLowerCase();
    return new Set([
      authUser,
      fromEmail,
      'info@aguatech.in',
      'marketing@aguatech.in',
      'aguatechengineers@gmail.com'
    ]);
  }

  public static async testSmtpDiagnostic(): Promise<any> {
    const net = await import('net');
    const dns = await import('dns').then(m => m.promises);

    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
    const rawPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
    const pass = rawPass.replace(/\s+/g, '');
    const fromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';

    // Test raw TCP connectivity to ports 465 and 587
    const testSocket = (targetHost: string, targetPort: number, family: number = 4) => {
      return new Promise<{ port: number; family: number; reachable: boolean; error?: string }>((resolve) => {
        const sock = net.createConnection({ host: targetHost, port: targetPort, family, timeout: 4000 }, () => {
          sock.destroy();
          resolve({ port: targetPort, family, reachable: true });
        });
        sock.on('timeout', () => {
          sock.destroy();
          resolve({ port: targetPort, family, reachable: false, error: 'TIMEOUT' });
        });
        sock.on('error', (err) => {
          resolve({ port: targetPort, family, reachable: false, error: err.message });
        });
      });
    };

    const tcpResults = await Promise.all([
      testSocket('smtp.gmail.com', 465, 4),
      testSocket('smtp.gmail.com', 587, 4),
      testSocket('smtp.gmail.com', 465, 6),
      testSocket('smtp.gmail.com', 587, 6)
    ]);

    const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();
    let brevoStatus: any = { configured: !!brevoApiKey };
    if (brevoApiKey) {
      try {
        const brevoRes = await fetch('https://api.brevo.com/v3/account', {
          headers: { 'api-key': brevoApiKey, 'Accept': 'application/json' }
        });
        const brevoData: any = await brevoRes.json();
        if (brevoRes.ok) {
          brevoStatus = {
            configured: true,
            verified: true,
            email: brevoData.email,
            companyName: brevoData.companyName,
            plan: brevoData.plan?.[0]?.type || 'Active'
          };
        } else {
          brevoStatus = { configured: true, verified: false, error: brevoData.message || 'Invalid API key' };
        }
      } catch (be: any) {
        brevoStatus = { configured: true, verified: false, error: be.message };
      }
    }

    if (brevoStatus.verified) {
      return {
        ok: true,
        verified: true,
        channel: 'BREVO_HTTPS_API',
        brevoStatus,
        user,
        fromEmail,
        tcpResults
      };
    }

    if (!pass) {
      return { ok: false, error: 'NO_PASSWORD', message: 'Neither SMTP_PASS nor GMAIL_APP_PASSWORD is set in environment.', tcpResults, brevoStatus };
    }

    // Try creating transport with family: 4 explicitly
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      family: 4,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000
    } as any);

    try {
      const verified = await transporter.verify();
      return { ok: true, verified, user, fromEmail, host, port, passLength: pass.length, tcpResults, brevoStatus };
    } catch (err: any) {
      // Also try port 587 with STARTTLS and family: 4
      try {
        const transporter587 = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 587,
          secure: false,
          family: 4,
          auth: { user, pass },
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 15000
        } as any);
        const verified587 = await transporter587.verify();
        return { ok: true, verified: verified587, viaPort587: true, user, fromEmail, tcpResults, brevoStatus };
      } catch (err587: any) {
        return {
          ok: false,
          error: err.message,
          error587: err587.message,
          code: err.code,
          command: err.command,
          user,
          fromEmail,
          passLength: pass.length,
          tcpResults,
          brevoStatus
        };
      }
    }
  }

  /**
   * Option 1: Send via Brevo (Sendinblue) Transactional HTTPS REST API (Port 443)
   * Completely bypasses cloud firewall SMTP port blocks (such as Railway Free/Hobby).
   */
  public static async sendViaBrevo(options: {
    to: string;
    buyerName?: string;
    subject: string;
    html: string;
    cc?: string;
    replyTo?: string;
    senderName?: string;
    fromEmail?: string;
    attachments?: Array<{ filename: string; path?: string; content?: string; contentType?: string }>;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const apiKey = (process.env.BREVO_API_KEY || '').trim();
    if (!apiKey) {
      return { success: false, error: 'BREVO_API_KEY_NOT_CONFIGURED' };
    }

    try {
      const fromEmail = options.fromEmail || process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
      const senderName = options.senderName || 'Aguatech Engineers Pvt. Ltd.';

      // Parse CC list into Brevo format
      const ccArray: Array<{ email: string }> = [];
      if (options.cc) {
        options.cc.split(',').forEach(c => {
          const trimmed = c.trim();
          if (trimmed && trimmed.includes('@')) {
            ccArray.push({ email: trimmed });
          }
        });
      }

      // Parse Reply-To
      const replyToEmail = options.replyTo ? options.replyTo.split(',')[0].trim() : fromEmail;

      // Prepare attachments as base64
      const attachmentList: Array<{ name: string; content: string }> = [];
      if (options.attachments && options.attachments.length > 0) {
        const fs = await import('fs');
        for (const att of options.attachments) {
          try {
            if (att.content) {
              attachmentList.push({ name: att.filename, content: att.content });
            } else if (att.path && fs.existsSync(att.path)) {
              const fileBuf = fs.readFileSync(att.path);
              attachmentList.push({ name: att.filename, content: fileBuf.toString('base64') });
            }
          } catch (e: any) {
            console.warn(`Could not attach ${att.filename} for Brevo:`, e.message);
          }
        }
      }

      const payload: any = {
        sender: { name: senderName, email: fromEmail },
        to: [{ email: options.to, name: options.buyerName || options.to }],
        subject: options.subject,
        htmlContent: options.html,
        replyTo: { email: replyToEmail, name: senderName }
      };

      if (ccArray.length > 0) {
        payload.cc = ccArray;
      }
      if (attachmentList.length > 0) {
        payload.attachment = attachmentList;
      }

      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data: any = await res.json();
      if (res.ok && data.messageId) {
        console.log(`🚀 [BREVO HTTPS API] Successfully delivered email to ${options.to} via Port 443! MessageId: ${data.messageId}`);
        return { success: true, messageId: data.messageId };
      } else {
        const errMsg = data.message || JSON.stringify(data);
        console.warn('⚠️ [BREVO HTTPS API] Returned error:', errMsg);
        return { success: false, error: errMsg };
      }
    } catch (err: any) {
      console.error('⚠️ [BREVO HTTPS API] Network exception:', err.message);
      return { success: false, error: err.message };
    }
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

      const fromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';

      // Option 1: Try Brevo HTTPS REST API (Port 443) if configured
      if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim()) {
        const brevoResult = await this.sendViaBrevo({
          to: options.to,
          subject: options.subject,
          html: options.html,
          cc: options.cc,
          replyTo: options.replyTo,
          senderName: options.senderName,
          fromEmail
        });
        if (brevoResult.success) {
          return true;
        }
        console.warn('⚠️ Brevo HTTPS API failed, falling back to SMTP transporter...');
      }

      const transporter = this.getTransporter();
      if (!transporter) {
        console.warn('⚠️ SMTP Transporter unconfigured. Email skipped.');
        return false;
      }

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
        from: `${displayFrom} <${fromEmail}>`,
        to: options.to,
        cc: options.cc,
        replyTo: options.replyTo || fromEmail,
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
    const { to, buyerName, productName, source, rawEmailBody, inquiryDate, buyerDetailsJson, originalSubject, customSubject, customHtml } = options;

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

    const authUser = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
    const fromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const senderEmail = fromEmail;

    // Dynamic sales person capture from User Management
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const rawRepEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';
    const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

    // Option 2: CC includes marketing@aguatech.in (web hosting record) and the assigned salesperson
    // aguatechengineers@gmail.com and info@aguatech.in are strictly excluded
    const ccList = Array.from(new Set(['marketing@aguatech.in', repEmail]))
      .filter(e => e && e !== fromEmail && e !== authUser && e !== 'aguatechengineers@gmail.com' && e !== 'info@aguatech.in');
    const cc = ccList.join(', ');

    // Reply-To ensures customer replies go to the salesperson, info@aguatech.in, and marketing
    const replyToList = Array.from(new Set([repEmail, fromEmail, 'marketing@aguatech.in']))
      .filter(Boolean);
    const replyTo = replyToList.join(', ');

    const categoryKey = FirstResponseService.detectProductCategory(productName);

    // Unified generation using 282-model catalog matcher + tailored technical checklist
    const generatedPackage = !customHtml || !customSubject
      ? FirstResponseService.generateFirstResponsePackage({
          buyerName,
          productName,
          source,
          companyName: options.companyName,
          city: options.city,
          state: options.state,
          quantity: options.quantity,
          email: to,
          inquiryDate,
          originalSubject,
          originalMessageId: options.originalMessageId,
          rawEmailBody,
          buyerDetailsJson
        }, options.assignedSalesPerson, {
          forceStrategy: options.isReEngagement ? 'RE_ENGAGEMENT' : 'RECENT'
        })
      : null;

    const subject = customSubject || generatedPackage?.emailSubject || `Re: Inquiry for ${productName} — Aguatech Engineers Pvt. Ltd. (Pune)`;
    const htmlContent = customHtml || generatedPackage!.emailHtml;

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
        bodySnippet: `🛡️ [SAFE TESTING MODE ACTIVE] External customer email delivery paused. Technical inquiry draft & catalog attachment simulated for ${to} from ${fromEmail} (CC: ${cc}, Reply-To: ${replyTo}, Sales: ${repName}). Stored in CRM discussion log.`
      };
    }

    const transporter = this.getTransporter();

    // If live SMTP credentials are configured and live emails explicitly enabled, send real email
    if (transporter && (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD) || process.env.BREVO_API_KEY) {
      try {
        // Option 1: Send via Brevo HTTPS REST API (Port 443) if configured
        if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim()) {
          const brevoRes = await this.sendViaBrevo({
            to,
            buyerName,
            subject,
            html: htmlContent,
            cc,
            replyTo,
            senderName: `${repName} | Aguatech Engineers`,
            fromEmail,
            attachments: attachments.map(a => ({ filename: a.filename, path: a.path, contentType: a.contentType }))
          });

          if (brevoRes.success) {
            return {
              success: true,
              messageId: brevoRes.messageId,
              status: 'SENT',
              recipient: to,
              subject,
              bodySnippet: `Sent formal introductory email with catalog attachment for "${productName}" to ${to} (CC: ${cc}, Reply-To: ${replyTo}, Sales: ${repName}) via Brevo HTTPS API.`
            };
          }
          console.warn('⚠️ Brevo HTTPS send failed, falling back to direct SMTP transporter...', brevoRes.error);
        }

        const mailPayload: any = {
          from: `"${repName} | Aguatech Engineers" <${fromEmail}>`,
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
    const authUser = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
    const fromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const senderEmail = fromEmail;

    // Dynamic sales person assignment
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = options.assignedSalesPerson?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || '+91-7030914657';
    const rawRepEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';
    const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

    // Option 2: CC includes marketing@aguatech.in (web hosting record) and the assigned salesperson
    const ccList = Array.from(new Set(['marketing@aguatech.in', repEmail]))
      .filter(e => e && e !== fromEmail && e !== authUser && e !== 'aguatechengineers@gmail.com' && e !== 'info@aguatech.in');
    const ccEmail = ccList.join(', ');

    const replyToList = Array.from(new Set([repEmail, fromEmail, 'marketing@aguatech.in']))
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
        bodySnippet: `🛡️ [SAFE TESTING MODE ACTIVE] External customer email delivery paused. 2026 Portfolio re-engagement email simulated for ${to} from ${fromEmail} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName}). Stored in CRM discussion log.`
      };
    }

    const transporter = this.getTransporter();
    if (transporter && (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD) || process.env.BREVO_API_KEY) {
      try {
        // Option 1: Send via Brevo HTTPS REST API (Port 443) if configured
        if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim()) {
          const brevoRes = await this.sendViaBrevo({
            to,
            buyerName,
            subject,
            html: htmlContent,
            cc: ccEmail,
            replyTo,
            senderName: `${repName} | Aguatech Engineers`,
            fromEmail,
            attachments: attachments.map(a => ({ filename: a.filename, path: a.path, contentType: a.contentType }))
          });

          if (brevoRes.success) {
            return {
              success: true,
              messageId: brevoRes.messageId,
              status: 'SENT',
              recipient: to,
              subject,
              bodySnippet: `Sent formal 2026 introductory email with catalog attachment for "${productName}" to ${to} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName}) via Brevo HTTPS API.`
            };
          }
          console.warn('⚠️ Brevo HTTPS send failed, falling back to direct SMTP transporter...', brevoRes.error);
        }

        const mailPayload: any = {
          from: `"${repName} | Aguatech Engineers" <${fromEmail}>`,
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

  /**
   * Template 3: Official 2026 Company Profile, Introduction Letter & Multi-Product Catalog Dispatch
   * Used for cold outreach, corporate networking, reference clients, and leads without specific equipment inquiries.
   * Attaches:
   *   1. Introduction Letter.pdf
   *   2. AEPL BROCHURE.pdf (Full Aguatech MHE Catalog)
   *   3. Dingli Post.png (Dingli Access Work Platforms)
   *   4. Stakon - AEPL Dealership.png (Stakon Electric Stackers & BOPT)
   */
  public static async sendCompanyProfileAndCatalogEmail(options: {
    to: string;
    buyerName: string;
    companyName?: string;
    assignedSalesPerson?: any;
    customSubject?: string;
    customMessage?: string;
  }): Promise<EmailDispatchResult> {
    const { to, buyerName, companyName, customSubject } = options;

    if (!to || to.includes('noreply@noreply.tradeindia.com') || to.startsWith('noreply@')) {
      return {
        success: false,
        status: 'SKIPPED_MASKED',
        recipient: to,
        subject: 'Company Profile : Aguatech Engineers Pvt. Ltd.',
        bodySnippet: 'Skipped masked email',
        error: 'TradeIndia masked email cannot receive direct replies.'
      };
    }

    const authUser = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
    const fromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const senderEmail = fromEmail;
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Manager - Marketing & Sales';
    const repPhone = options.assignedSalesPerson?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || '7030914437';
    const rawRepEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';
    const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

    // Option 2: CC includes marketing@aguatech.in (web hosting record) and the assigned salesperson
    const ccList = Array.from(new Set(['marketing@aguatech.in', repEmail]))
      .filter(e => e && e !== fromEmail && e !== authUser && e !== 'aguatechengineers@gmail.com' && e !== 'info@aguatech.in');
    const ccEmail = ccList.join(', ');

    const replyToList = Array.from(new Set([repEmail, fromEmail, 'marketing@aguatech.in']))
      .filter(Boolean);
    const replyTo = replyToList.join(', ');

    const subject = customSubject || 'Company Profile : Aguatech Engineers Pvt. Ltd. ( Boom Lift, Scissor Lift, Material Handling Equipment, Reach Stackers, and Battery-Operated Pallet Trucks )';

    // Locate attachments
    const profileDirs = [
      path.resolve(__dirname, '../assets/company_profile'),
      path.resolve(__dirname, '../../src/assets/company_profile'),
      path.resolve(process.cwd(), 'server/src/assets/company_profile'),
      path.resolve(process.cwd(), 'src/assets/company_profile'),
      '/app/server/dist/assets/company_profile',
      '/app/dist/assets/company_profile'
    ];
    const resolvedDir = profileDirs.find(d => fs.existsSync(d));
    const attachments: Array<{ filename: string; path: string; contentType?: string }> = [];

    if (resolvedDir) {
      const targetFiles = [
        { filename: 'Introduction Letter.pdf', contentType: 'application/pdf' },
        { filename: 'AEPL BROCHURE.pdf', contentType: 'application/pdf' },
        { filename: 'Dingli Post.png', contentType: 'image/png' },
        { filename: 'Stakon - AEPL Dealership.png', contentType: 'image/png' }
      ];
      for (const tf of targetFiles) {
        const fullPath = path.join(resolvedDir, tf.filename);
        if (fs.existsSync(fullPath)) {
          attachments.push({ filename: tf.filename, path: fullPath, contentType: tf.contentType });
        }
      }
    }

    const greetingName = buyerName ? `<strong>${buyerName}</strong>` : 'Sir / Madam';
    const companyBadge = companyName ? ` (${companyName})` : '';

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
    .email-container { max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 28px 30px; border-bottom: 4px solid #0284c7; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
    .header p { margin: 5px 0 0 0; font-size: 13px; color: #94a3b8; }
    .content { padding: 28px 30px; }
    .badge-bar { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: rgba(59, 130, 246, 0.2); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.4); }
    .badge-green { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-orange { background: rgba(249, 115, 22, 0.2); color: #fb923c; border: 1px solid rgba(249, 115, 22, 0.4); }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin: 16px 0; font-size: 13px; }
    .footer { background: #0f172a; color: #94a3b8; padding: 20px 30px; font-size: 12px; border-top: 1px solid #1e293b; }
    .footer a { color: #60a5fa; text-decoration: none; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1>AGUATECH ENGINEERS PVT. LTD.</h1>
      <p>Precision Industrial Engineering & Material Handling Solutions (Wagholi, Pune)</p>
      <div class="badge-bar">
        <span class="badge">ISO 9001:2015 CERTIFIED</span>
        <span class="badge badge-green">125% LOAD PROOF TESTED</span>
        <span class="badge badge-orange">AUTHORIZED DEALER: DINGLI & STAKON</span>
      </div>
    </div>

    <div class="content">
      <p style="font-size: 14px; margin-top: 0;">Dear ${greetingName}${companyBadge},</p>
      <p style="font-size: 14px; color: #334155;">
        Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>!
      </p>
      <p style="font-size: 14px; color: #334155;">
        This is <strong>${repName}</strong> from Aguatech Engineers Pvt. Ltd., Pune. Thank you for connecting with us.
      </p>
      <p style="font-size: 14px; color: #334155;">
        We are pleased to introduce ourselves as a leading manufacturer, supplier, and service provider of <strong>Material Handling Equipment (MHE)</strong>. Please find attached our comprehensive company profile, official introduction letter, and product brochures for your kind reference.
      </p>

      <div class="box" style="border-left: 4px solid #2563eb;">
        <strong style="color: #1e40af;">🏗️ Authorized Dealer for DINGLI Access Work Platforms (AWP):</strong>
        <p style="margin: 6px 0 0 0; color: #334155;">
          Offering a complete range of Scissor Lifts, Boom Lifts, and Vertical Mast Lifts designed for safe, efficient, and reliable elevated work applications across construction, maintenance, and warehousing.
        </p>
      </div>

      <div class="box" style="border-left: 4px solid #16a34a;">
        <strong style="color: #15803d;">⚡ Authorized Dealer for STAKON Electric Stacking Solutions:</strong>
        <p style="margin: 6px 0 0 0; color: #334155;">
          Providing a full range of Electric Stackers, Heavy Reach Stackers, and Battery-Operated Pallet Trucks (BOPT) catering to diverse shop floor and warehouse handling requirements.
        </p>
      </div>

      <p style="font-size: 14px; color: #334155;">
        We kindly request you to share our company profile with your <strong>Procurement, Stores, Projects, and Maintenance teams</strong> for any current or upcoming requirements.
      </p>
      <p style="font-size: 14px; color: #334155;">
        Should you have any ongoing or upcoming projects requiring Material Handling or Access Equipment, we would be delighted to understand your requirements and offer the most suitable, cost-effective, and engineered solutions.
      </p>
      <p style="font-size: 14px; color: #334155;">
        We look forward to the opportunity to work with your esteemed organization and establish a long-term, mutually beneficial business relationship.
      </p>

      <div style="background: #f1f5f9; border-radius: 8px; padding: 12px 16px; margin: 18px 0; font-size: 12px; color: #475569;">
        <strong>📎 Attached Official Corporate Documents (${attachments.length} files):</strong>
        <ul style="margin: 6px 0 0 0; padding-left: 18px;">
          <li>Introduction Letter.pdf (Executive Introduction & Credentials)</li>
          <li>AEPL BROCHURE.pdf (Full 2026 Material Handling Equipment Catalog)</li>
          <li>Dingli Post.png (Dingli Aerial Work Platforms Official Authorization)</li>
          <li>Stakon - AEPL Dealership.png (Stakon Electric Stackers & BOPT Range)</li>
        </ul>
      </div>

      <p style="font-size: 13.5px; color: #1e293b; margin-top: 24px;">
        <strong>Thanks & Regards</strong><br>
        <strong>${repName}</strong> | <strong>${repPhone}</strong><br>
        <span style="color: #64748b;">${repDesignation}</span><br>
        <strong>AGUATECH ENGINEERS PVT. LTD.</strong><br>
        <span style="font-size: 12px; color: #64748b;">
          Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.<br>
          Website: <a href="https://www.aguatech.in" target="_blank" style="color: #0284c7; text-decoration: none;">www.aguatech.in</a> | Email: <a href="mailto:${repEmail}" style="color: #0284c7; text-decoration: none;">${repEmail}</a>
        </span>
      </p>
    </div>

    <div class="footer">
      <div>AGUATECH ENGINEERS PVT. LTD. — Tier-1 MHE Manufacturer & Dealership Hub</div>
      <div style="margin-top: 4px; color: #64748b;">CIN: U29100PN2021PTC206312 | GSTIN: 27AANCA1592J1Z2 | ISO 9001:2015</div>
    </div>
  </div>
</body>
</html>
    `;

    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';

    if (!isLiveEmailEnabled) {
      return {
        success: true,
        messageId: `sim-intro-${Date.now()}`,
        status: 'SIMULATED',
        recipient: to,
        subject,
        bodySnippet: `🛡️ [Simulation] Company Profile & 2026 Catalogs (${attachments.length} attachments) prepared for ${to} from ${fromEmail} (CC: ${ccEmail}, Reply-To: ${replyTo}).`
      };
    }

    const transporter = this.getTransporter();

    if (transporter && (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)) {
      try {
        const mailPayload: any = {
          from: `"${repName} | Aguatech Engineers" <${fromEmail}>`,
          to,
          cc: ccEmail,
          replyTo,
          subject,
          html: htmlContent,
          attachments
        };

        const info = await transporter.sendMail(mailPayload);

        return {
          success: true,
          messageId: info.messageId,
          status: 'SENT',
          recipient: to,
          subject,
          bodySnippet: `Sent Company Profile, Introduction Letter & Catalogs (${attachments.length} attachments) to ${to} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName})`
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'FAILED',
          recipient: to,
          subject,
          bodySnippet: `Failed to deliver intro email to ${to}: ${err.message}`,
          error: err.message
        };
      }
    }

    return {
      success: true,
      messageId: `sim-intro-${Date.now()}`,
      status: 'SIMULATED',
      recipient: to,
      subject,
      bodySnippet: `[Simulation Mode] Company Profile & Catalog prepared for ${to}. Set SMTP_PASS to send live.`
    };
  }
}
