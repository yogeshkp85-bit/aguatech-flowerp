import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { FirstResponseService } from './firstResponseService';
import { CatalogService } from './catalogService';
import { renderQuotedOriginalThread } from './threadFormatter';
import { DispatchQueueService } from './dispatchQueueService';
import { UserMailboxService } from './userMailboxService';

export interface EmailDispatchOptions {
  leadId?: string;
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
  references?: string;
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
  status: 'SENT' | 'SIMULATED' | 'FAILED' | 'SKIPPED_MASKED' | 'QUEUED_FOR_DISPATCH';
  recipient: string;
  subject: string;
  bodySnippet: string;
  error?: string;
}

export class EmailService {
  private static transporter: nodemailer.Transporter | null = null;
  private static personalTransporters = new Map<string, { pass: string; transporter: nodemailer.Transporter }>();

  /**
   * Resolve primary Google Workspace mailbox (strictly enforces info@aguatech.in over legacy gmail alias)
   */
  public static resolvePrimaryMailbox(): string {
    const raw = (process.env.SMTP_USER || process.env.GMAIL_USER || 'info@aguatech.in').trim();
    if (!raw || raw.toLowerCase() === 'aguatechengineers@gmail.com') {
      return 'info@aguatech.in';
    }
    return raw;
  }

  /**
   * Initialize or retrieve SMTP transporter (bound strictly to Google Workspace info@aguatech.in)
   */
  private static getTransporter() {
    if (!this.transporter) {
      const host = process.env.SMTP_HOST || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT) || 465;
      const user = this.resolvePrimaryMailbox();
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
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 15000
        } as any);
      }
    }
    return this.transporter;
  }

  private static getTransporterForCredential(smtpUser?: string, smtpPass?: string): nodemailer.Transporter | null {
    const cleanUser = (smtpUser || '').toLowerCase().trim();
    const cleanPass = (smtpPass || '').replace(/\s+/g, '');
    if (cleanUser && cleanPass) {
      const cached = this.personalTransporters.get(cleanUser);
      if (cached && cached.pass === cleanPass) {
        return cached.transporter;
      }
      const personalTransporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        family: 4,
        auth: { user: cleanUser, pass: cleanPass },
        tls: { rejectUnauthorized: false },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 15000
      } as any);
      this.personalTransporters.set(cleanUser, { pass: cleanPass, transporter: personalTransporter });
      return personalTransporter;
    }
    return this.getTransporter();
  }

  /**
   * Internal company mailboxes that route into the central Workspace account.
   * These must NEVER be placed in CC, because Google automatically saves
   * all sent emails in the Sent/Outbox folder; placing them in CC causes
   * Gmail to deliver redundant copies into your own Inbox!
   */
  public static getInternalMailboxes(): Set<string> {
    const authUser = this.resolvePrimaryMailbox().toLowerCase();
    const fromEmail = (process.env.SMTP_FROM_EMAIL || 'info@aguatech.in').toLowerCase();
    return new Set([
      authUser,
      fromEmail,
      'info@aguatech.in',
      'marketing@aguatech.in',
      'admin@aguatech.in',
      'aguatechengineers@gmail.com'
    ]);
  }

  public static async testSmtpDiagnostic(): Promise<any> {
    const net = await import('net');
    const dns = await import('dns').then(m => m.promises);

    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = this.resolvePrimaryMailbox();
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

    if (!pass) {
      return { ok: false, error: 'NO_PASSWORD', message: 'Neither SMTP_PASS nor GMAIL_APP_PASSWORD is set in environment.', tcpResults };
    }

    // Direct Google Workspace SMTP connection (Port 465 SSL)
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
      return { ok: true, verified, channel: 'GMAIL_WORKSPACE_SMTP', user, fromEmail, host, port, passLength: pass.length, tcpResults };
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
        return { ok: true, verified: verified587, channel: 'GMAIL_WORKSPACE_SMTP', viaPort587: true, user, fromEmail, tcpResults };
      } catch (err587: any) {
        return {
          ok: false,
          channel: 'GMAIL_WORKSPACE_SMTP',
          error: err.message,
          error587: err587.message,
          code: err.code,
          command: err.command,
          user,
          fromEmail,
          passLength: pass.length,
          tcpResults
        };
      }
    }
  }

  /**
   * General purpose direct HTML email dispatch method returning full result + Message-ID (100% Google Workspace SMTP)
   */
  public static async sendEmailWithResult(options: {
    to: string;
    subject: string;
    html: string;
    cc?: string;
    replyTo?: string;
    fromEmail?: string;
    senderName?: string;
    smtpUser?: string;
    smtpPass?: string;
    inReplyTo?: string;
    references?: string;
    attachments?: Array<{
      filename: string;
      content?: string | Buffer;
      path?: string;
      contentType?: string;
      cid?: string;
      encoding?: string;
    }>;
  }): Promise<{ success: boolean; messageId?: string; status: 'SENT' | 'SIMULATED' | 'FAILED'; error?: string }> {
    try {
      const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';
      if (!isLiveEmailEnabled) {
        console.log(`🛡️ [SAFE TESTING MODE ACTIVE] Outbound email paused for ${options.to} ("${options.subject}"). Simulated log recorded.`);
        return { success: true, status: 'SIMULATED' };
      }

      const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
      let effectiveFromEmail = (options.fromEmail || options.smtpUser || defaultFromEmail).toLowerCase().trim();
      let effectiveSmtpUser = options.smtpUser;
      let effectiveSmtpPass = options.smtpPass;

      if (!effectiveSmtpPass && effectiveFromEmail && effectiveFromEmail !== defaultFromEmail.toLowerCase()) {
        const resolved = await UserMailboxService.resolveSenderByEmail(effectiveFromEmail);
        if (resolved.usePersonal && resolved.appPassword) {
          effectiveFromEmail = resolved.email;
          effectiveSmtpUser = resolved.email;
          effectiveSmtpPass = resolved.appPassword;
        } else {
          effectiveFromEmail = defaultFromEmail;
          effectiveSmtpUser = undefined;
          effectiveSmtpPass = undefined;
        }
      }

      const transporter = this.getTransporterForCredential(effectiveSmtpUser, effectiveSmtpPass);
      if (!transporter) {
        console.warn('⚠️ SMTP Transporter unconfigured. Email skipped.');
        return { success: false, status: 'FAILED', error: 'SMTP Transporter unconfigured' };
      }

      const displayFrom = options.senderName ? `"${options.senderName}"` : '"Aguatech Engineers Pvt. Ltd."';
      const attachments: any[] = [];
      if (options.attachments && Array.isArray(options.attachments)) {
        attachments.push(...options.attachments);
      }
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
      const mailPayload: any = {
        from: `${displayFrom} <${effectiveFromEmail}>`,
        to: options.to,
        cc: options.cc,
        replyTo: options.replyTo || effectiveFromEmail,
        subject: options.subject,
        html: options.html,
        attachments: attachments.length > 0 ? attachments : undefined
      };
      if (options.inReplyTo) {
        const refs = options.references || options.inReplyTo;
        mailPayload.inReplyTo = options.inReplyTo;
        mailPayload.references = refs;
        mailPayload.headers = {
          'In-Reply-To': options.inReplyTo,
          'References': refs
        };
      } else if (options.references) {
        mailPayload.references = options.references;
        mailPayload.headers = {
          'References': options.references
        };
      }
      const info = await transporter.sendMail(mailPayload);
      return { success: true, messageId: info?.messageId, status: 'SENT' };
    } catch (err: any) {
      console.error('⚠️ sendEmail failure:', err.message);
      return { success: false, status: 'FAILED', error: err.message };
    }
  }

  /**
   * General purpose direct HTML email dispatch method (100% Google Workspace SMTP)
   */
  public static async sendEmail(options: {
    to: string;
    subject: string;
    html: string;
    cc?: string;
    replyTo?: string;
    fromEmail?: string;
    senderName?: string;
    smtpUser?: string;
    smtpPass?: string;
    inReplyTo?: string;
    references?: string;
    attachments?: Array<{
      filename: string;
      content?: string | Buffer;
      path?: string;
      contentType?: string;
      cid?: string;
      encoding?: string;
    }>;
  }): Promise<boolean> {
    const res = await this.sendEmailWithResult(options);
    return res.success;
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

    const authUser = this.resolvePrimaryMailbox();
    const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';

    // Dynamic sales person capture from User Management
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const rawRepEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';
    const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

    const resolvedSender = await UserMailboxService.resolveSenderForUser({
      email: repEmail,
      fallbackFromEmail: defaultFromEmail
    });
    const fromEmail = resolvedSender.usePersonal ? resolvedSender.email : defaultFromEmail;
    const senderEmail = fromEmail;

    // CC only the individual assigned salesperson when sending from central info@ mailbox;
    // when sending from salesperson's personal @aguatech.in, CC info@aguatech.in so central CRM mailbox keeps visibility.
    const EXCLUDED_CC = new Set([
      fromEmail.toLowerCase(),
      authUser.toLowerCase(),
      'aguatechengineers@gmail.com',
      'admin@aguatech.in',
      'marketing@aguatech.in'
    ]);
    if (!resolvedSender.usePersonal) {
      EXCLUDED_CC.add('info@aguatech.in');
    }

    const ccCandidate = resolvedSender.usePersonal ? defaultFromEmail : repEmail;
    const ccList = ccCandidate && !EXCLUDED_CC.has(ccCandidate.toLowerCase())
      ? [ccCandidate]
      : [];
    const cc = ccList.join(', ');

    // Reply-To ensures customer replies go to the salesperson, info@aguatech.in, and marketing (excluding admin & legacy gmail)
    const replyToList = Array.from(new Set([repEmail, defaultFromEmail, 'marketing@aguatech.in']))
      .filter(e => e && !['aguatechengineers@gmail.com', 'admin@aguatech.in'].includes(e.toLowerCase()));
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

      // Attach 2026 STAKON Full PDF Catalog and DINGLI official color flyer
      const stakonCandidates = [
        path.resolve(__dirname, '../public/catalogs/stakon-full-catalog-2026.pdf'),
        path.resolve(__dirname, '../../public/catalogs/stakon-full-catalog-2026.pdf'),
        path.resolve(__dirname, '../../client/public/catalogs/stakon-full-catalog-2026.pdf'),
        path.resolve(process.cwd(), 'server/public/catalogs/stakon-full-catalog-2026.pdf'),
        '/app/server/public/catalogs/stakon-full-catalog-2026.pdf'
      ];
      const stakonCatalogPath = stakonCandidates.find((p) => fs.existsSync(p));
      const dingliCandidates = [
        path.resolve(__dirname, '../public/catalogs/dingli-awp-access-platforms-2026.jpg'),
        path.resolve(__dirname, '../../public/catalogs/dingli-awp-access-platforms-2026.jpg'),
        path.resolve(__dirname, '../../client/public/catalogs/dingli-awp-access-platforms-2026.jpg'),
        path.resolve(process.cwd(), 'server/public/catalogs/dingli-awp-access-platforms-2026.jpg'),
        '/app/server/public/catalogs/dingli-awp-access-platforms-2026.jpg'
      ];
      const dingliFlyerPath = dingliCandidates.find((p) => fs.existsSync(p));
      if (stakonCatalogPath) {
        attachments.push({
          filename: 'STAKON-Full-Equipment-Catalog-2026.pdf',
          path: stakonCatalogPath,
          contentType: 'application/pdf'
        });
      }
      if (dingliFlyerPath) {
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

    const transporter = resolvedSender.usePersonal
      ? this.getTransporterForCredential(resolvedSender.email, resolvedSender.appPassword)
      : this.getTransporter();

    // If live SMTP credentials are configured and live emails explicitly enabled, send real email via Google Workspace SMTP
    if (transporter && (resolvedSender.usePersonal || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)) {
      try {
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
          const refs = options.references || options.originalMessageId;
          mailPayload.inReplyTo = options.originalMessageId;
          mailPayload.references = refs;
          mailPayload.headers = {
            'In-Reply-To': options.originalMessageId,
            'References': refs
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
        if (customSubject || customHtml) {
          await DispatchQueueService.enqueue({
            type: 'GENERAL',
            refId: options.leadId || undefined,
            referenceNumber: `COMM-${Date.now().toString().slice(-6)}`,
            to,
            cc,
            replyTo,
            fromEmail,
            smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
            senderName: `${repName} | Aguatech Engineers`,
            subject,
            html: htmlContent,
            inReplyTo: options.originalMessageId,
            references: options.references || options.originalMessageId
          }).catch(() => {});
          return {
            success: true,
            messageId: `queued-${Date.now()}`,
            status: 'QUEUED_FOR_DISPATCH',
            recipient: to,
            subject,
            bodySnippet: `Queued manual communication email to ${to} for Office Dispatcher Relay.`
          };
        }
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
   * Template 2: Corporate Company Introduction & Equipment Portfolio Email (For Backlog / Historical Leads > 90 Days)
   * Pure corporate introduction showcasing Aguatech credentials & catalogs — NEVER mentions stale inquiry products or quoted threads
   */
  public static async sendReEngagementEmail(options: EmailDispatchOptions): Promise<EmailDispatchResult> {
    const { to, buyerName, productName, source, inquiryDate, originalSubject, originalMessageId, rawEmailBody, buyerDetailsJson } = options;

    if (!to || to.includes('noreply@noreply.tradeindia.com') || to.startsWith('noreply@')) {
      return {
        success: false,
        status: 'SKIPPED_MASKED',
        recipient: to,
        subject: 'Company Introduction & 2026 Material Handling Portfolio',
        bodySnippet: 'Skipped masked email',
        error: 'TradeIndia masked email cannot receive direct replies.'
      };
    }

    const companyName = 'AGUATECH ENGINEERS PVT. LTD.';
    const authUser = this.resolvePrimaryMailbox();
    const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';

    // Dynamic sales person assignment
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = options.assignedSalesPerson?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || '+91-7030914657';
    const rawRepEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';
    const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

    const resolvedSender = await UserMailboxService.resolveSenderForUser({
      email: repEmail,
      fallbackFromEmail: defaultFromEmail
    });
    const fromEmail = resolvedSender.usePersonal ? resolvedSender.email : defaultFromEmail;
    const senderEmail = fromEmail;

    // CC only the individual assigned salesperson (when sent from central info@), OR info@aguatech.in (when sent from personal @aguatech.in)
    const EXCLUDED_CC = new Set([
      fromEmail.toLowerCase(),
      authUser.toLowerCase(),
      'aguatechengineers@gmail.com',
      'admin@aguatech.in',
      'marketing@aguatech.in'
    ]);
    if (!resolvedSender.usePersonal) {
      EXCLUDED_CC.add('info@aguatech.in');
    }

    const ccCandidate = resolvedSender.usePersonal ? defaultFromEmail : repEmail;
    const ccList = ccCandidate && !EXCLUDED_CC.has(ccCandidate.toLowerCase())
      ? [ccCandidate]
      : [];
    const ccEmail = ccList.join(', ');

    const replyToList = Array.from(new Set([repEmail, defaultFromEmail, 'marketing@aguatech.in']))
      .filter(e => e && !['aguatechengineers@gmail.com', 'admin@aguatech.in'].includes(e.toLowerCase()));
    const replyTo = replyToList.join(', ');

    // Use unified FirstResponseService Strategy A generator for corporate company profile introduction
    const generatedPackage = (!options.customHtml || !options.customSubject)
      ? FirstResponseService.generateFirstResponsePackage({
        buyerName: buyerName || 'Valued Customer',
        productName: productName || 'Material Handling Equipment',
        source: source || 'DIRECT',
        companyName: options.companyName,
        city: options.city,
        state: options.state,
        quantity: options.quantity,
        email: to,
        inquiryDate,
        originalSubject,
        originalMessageId,
        rawEmailBody,
        buyerDetailsJson
      }, options.assignedSalesPerson, { forceStrategy: 'RE_ENGAGEMENT' })
      : null;

    let subject = options.customSubject || generatedPackage?.emailSubject;
    if (!subject) {
      if (options.companyName) {
        subject = `Company Introduction & 2026 Material Handling Portfolio | Aguatech Engineers — ${options.companyName}`;
      } else {
        subject = `Company Introduction & 2026 Material Handling Equipment Portfolio | Aguatech Engineers Pvt. Ltd. (Pune)`;
      }
    }

    const htmlContent = options.customHtml || generatedPackage!.emailHtml;

    // For corporate introduction, attach all 4 official company profile documents (Letter, Brochure, Dingli, Stakon)
    const attachments = this.getCompanyProfileAttachments();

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
        bodySnippet: `🛡️ [SAFE TESTING MODE ACTIVE] External customer email delivery paused. Corporate introduction email simulated for ${to} from ${fromEmail} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName}). Stored in CRM discussion log.`
      };
    }

    // Always enqueue in high-priority dispatch queue for external Office Dispatcher Relay
    // Guarantees reliable delivery via authenticated office Gmail without cloud SMTP port blocks!
    const threadInReplyTo = options.originalMessageId;
    const threadRefs = options.references || options.originalMessageId;
    await DispatchQueueService.enqueue({
      type: 'NEW_LEAD_INTRO',
      refId: options.leadId || undefined,
      referenceNumber: `REENG-${Date.now().toString().slice(-6)}`,
      to,
      cc: ccEmail,
      replyTo,
      fromEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      senderName: `${repName} | Aguatech Engineers`,
      subject,
      html: htmlContent,
      inReplyTo: threadInReplyTo,
      references: threadRefs,
      attachments
    });

    const transporter = resolvedSender.usePersonal
      ? this.getTransporterForCredential(resolvedSender.email, resolvedSender.appPassword)
      : this.getTransporter();
    if (transporter && (resolvedSender.usePersonal || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)) {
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
        if (threadInReplyTo) {
          mailPayload.inReplyTo = threadInReplyTo;
          mailPayload.references = threadRefs || threadInReplyTo;
          mailPayload.headers = {
            'In-Reply-To': threadInReplyTo,
            'References': threadRefs || threadInReplyTo
          };
        }

        const info = await transporter.sendMail(mailPayload);

        return {
          success: true,
          messageId: info.messageId,
          status: 'SENT',
          recipient: to,
          subject,
          bodySnippet: `Sent Corporate Introduction & Equipment Portfolio to ${to} (CC: ${ccEmail}, Reply-To: ${replyTo}, Sales: ${repName})`
        };
      } catch (err: any) {
        console.warn(`Direct SMTP timed out or blocked on cloud (${err.message}). Safely queued for delivery via Office Dispatcher Relay.`);
        return {
          success: true,
          messageId: `queued-${Date.now()}`,
          status: 'QUEUED_FOR_DISPATCH',
          recipient: to,
          subject,
          bodySnippet: `Dispatched to high-priority queue for immediate delivery to ${to} via Office Gmail Relay.`
        };
      }
    }

    return {
      success: true,
      messageId: `sim-re-engage-${Date.now()}`,
      status: 'SIMULATED',
      recipient: to,
      subject,
      bodySnippet: `[Simulation Mode] Corporate introduction email prepared for ${to} from ${senderEmail} (CC: ${ccEmail}).`
    };
  }

  /**
   * Helper to resolve official 4-document company profile attachments:
   * 1. Introduction Letter.pdf
   * 2. AEPL BROCHURE.pdf (Full Aguatech MHE Catalog)
   * 3. Dingli Post.png (Dingli Access Work Platforms)
   * 4. STAKON Full Equipment Catalog.pdf (Stakon Reach, Electric & Walkie Stackers, Pallet Trucks, Counterbalance & Tow Trucks)
   */
  public static getCompanyProfileAttachments(): Array<{ filename: string; path: string; contentType?: string }> {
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
        { filename: 'STAKON Full Equipment Catalog.pdf', contentType: 'application/pdf' }
      ];
      for (const tf of targetFiles) {
        const fullPath = path.join(resolvedDir, tf.filename);
        if (fs.existsSync(fullPath)) {
          attachments.push({ filename: tf.filename, path: fullPath, contentType: tf.contentType });
        }
      }
    }
    return attachments;
  }

  /**
   * Template 3: Official 2026 Company Profile, Introduction Letter & Multi-Product Catalog Dispatch
   * Used for cold outreach, corporate networking, reference clients, and leads without specific equipment inquiries.
   * Attaches:
   *   1. Introduction Letter.pdf
   *   2. AEPL BROCHURE.pdf (Full Aguatech MHE Catalog)
   *   3. Dingli Post.png (Dingli Access Work Platforms)
   *   4. STAKON Full Equipment Catalog.pdf (Stakon Reach, Electric & Walkie Stackers, Pallet Trucks, Counterbalance & Tow Trucks)
   */
  public static async sendCompanyProfileAndCatalogEmail(options: {
    leadId?: string;
    to: string;
    buyerName: string;
    companyName?: string;
    assignedSalesPerson?: any;
    customSubject?: string;
    customMessage?: string;
    inReplyTo?: string;
    references?: string;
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

    const authUser = this.resolvePrimaryMailbox();
    const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const repName = options.assignedSalesPerson?.name?.trim() || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Manager - Marketing & Sales';
    const repPhone = options.assignedSalesPerson?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || '7030914437';
    const repPhoneClean = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914437';
    const rawRepEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';
    const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

    const resolvedSender = await UserMailboxService.resolveSenderForUser({
      email: repEmail,
      fallbackFromEmail: defaultFromEmail
    });
    const fromEmail = resolvedSender.usePersonal ? resolvedSender.email : defaultFromEmail;
    const senderEmail = fromEmail;

    // CC only the individual assigned salesperson (or info@ if sent from personal); exclude administrative/legacy mailboxes
    const EXCLUDED_CC = new Set([
      fromEmail.toLowerCase(),
      authUser.toLowerCase(),
      'aguatechengineers@gmail.com',
      'admin@aguatech.in',
      'marketing@aguatech.in'
    ]);
    if (!resolvedSender.usePersonal) {
      EXCLUDED_CC.add('info@aguatech.in');
    }

    const ccCandidate = resolvedSender.usePersonal ? defaultFromEmail : repEmail;
    const ccList = ccCandidate && !EXCLUDED_CC.has(ccCandidate.toLowerCase())
      ? [ccCandidate]
      : [];
    const ccEmail = ccList.join(', ');

    const replyToList = Array.from(new Set([repEmail, defaultFromEmail, 'marketing@aguatech.in']))
      .filter(e => e && !['aguatechengineers@gmail.com', 'admin@aguatech.in'].includes(e.toLowerCase()));
    const replyTo = replyToList.join(', ');

    const subject = customSubject || 'Company Profile : Aguatech Engineers Pvt. Ltd. ( Boom Lift, Scissor Lift, Material Handling Equipment, Reach Stackers, and Battery-Operated Pallet Trucks )';

    // Locate attachments (4 official files)
    const attachments = this.getCompanyProfileAttachments();

    const greetingName = buyerName ? `<strong>${buyerName}</strong>` : 'Valued Customer';
    const companyBadge = companyName ? ` (${companyName})` : '';

    const verifiedPortals = {
      website: 'https://www.aguatech.in/',
      indiamart: 'https://www.indiamart.com/aguatechengineers/',
      tradeindia: 'https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/',
      catalog: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf'
    };

    const socialMediaChannels = {
      instagram: 'https://www.instagram.com/team_aepl/',
      linkedin: 'https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/',
      facebook: 'https://www.facebook.com/aguatechengineers'
    };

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
    .dealership-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 8px; padding: 16px 18px; margin: 20px 0; font-size: 13px; color: #166534; line-height: 1.65; }
    .portal-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; margin: 20px 0; }
    .portal-title { font-size: 13px; font-weight: 700; color: #1e293b; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px; }
    .portal-links-grid { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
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
        <span class="badge badge-green">125% LOAD TEST CERTIFIED</span>
        <span class="badge badge-orange">AUTHORIZED DEALER: DINGLI & STAKON</span>
      </div>
    </div>

    <div class="content">
      <p style="font-size: 14px; margin-top: 0;">Dear ${greetingName}${companyBadge},</p>
      <p style="font-size: 14px; color: #334155;">
        Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>, Pune!
      </p>
      <p style="font-size: 14px; color: #334155; line-height: 1.65;">
        This is <strong>${repName}</strong> (${repDesignation}). We are pleased to formally introduce <strong>Aguatech Engineers Pvt. Ltd.</strong> as a trusted manufacturer and engineering solutions provider for precision Material Handling Equipment (MHE), heavy-duty hydraulic lifting systems, and industrial access solutions based out of our Wagholi manufacturing plant in Pune (Maharashtra).
      </p>
      <p style="font-size: 14px; color: #334155; line-height: 1.65;">
        We are reaching out to present our official <strong>Company Profile &amp; Complete 2026 Equipment Portfolio</strong> to your esteemed organization for your ongoing factory operations, warehouse storage expansions, and upcoming capital projects.
      </p>

      <div class="dealership-box">
        <strong style="color: #15803d; font-size: 14px; display: block; margin-bottom: 8px;">OUR MANUFACTURING SCOPE &amp; AUTHORIZED DEALERSHIPS:</strong>
        <ul style="margin: 0; padding-left: 18px;">
          <li style="margin-bottom: 7px;">
            <strong>In-House AEPL Precision Manufacturing:</strong> Heavy-Duty Electro-Hydraulic Goods Lifts (up to 12m travel, 250 kg to 5,000 kg capacity), Hydraulic Scissor Lift Tables (Mobile &amp; Pit-Mounted 150 kg to 2,000 kg), Electro-Hydraulic Dock Levellers &amp; Container Loading Yard Ramps (2T to 10T dynamic load), Hand Pallet Trucks (1.0T–5.0T, SS-304 Pharma Cleanroom Grade, Reel Carriers), Drum Stacker-Cum-Tilters (300–600 kg), and Industrial EOT / Workstation Jib Cranes (500 kg to 5 Ton).
          </li>
          <li style="margin-bottom: 7px;">
            <strong>Authorized Dealer for DINGLI (Brand New 2026 Inventory):</strong> World-class Aerial Work Platforms, Electric Scissor Lifts, and Articulated / Telescopic Boom Lifts (6m to 24m+ working height) with pan-India delivery, warranty, and technical service support.
          </li>
          <li style="margin-bottom: 7px;">
            <strong>Authorized Distribution of STAKON (by JREW Engineering Ltd):</strong> 100% indigenous Full Electric Stackers (Walkie &amp; Stand-on, 1,000 kg to 2,000 kg / max 2.5T), Electric Reach Stackers, and Heavy-Duty Battery-Operated Pallet Trucks (BOPT).
          </li>
          <li>
            <strong>Quality &amp; Safety Compliance:</strong> Precision engineered design &amp; manufacturing with mandatory <strong>125% Safe Working Load (SWL)</strong> proof testing and test certification supplied with every machine.
          </li>
        </ul>
      </div>

      <!-- Verified 2026 Portals & Master Catalogs -->
      <div class="portal-box" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; margin: 20px 0;">
        <div class="portal-title" style="font-size: 13px; font-weight: 700; color: #1e293b; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px;">📁 Download Complete 2026 Product Catalogs &amp; Explore Verified Portals:</div>
        <div class="portal-links-grid" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;">
          <a href="${verifiedPortals.catalog}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #0284c7; color: #ffffff !important; border: 1px solid #0369a1;">
            📥 Complete 2026 Product Catalog (PDF)
          </a>
          <a href="${verifiedPortals.website}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #0284c7; color: #ffffff !important; border: 1px solid #0369a1;">
            🌐 Corporate Website &rarr;
          </a>
          <a href="${verifiedPortals.indiamart}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #eff6ff; color: #1d4ed8 !important; border: 1px solid #bfdbfe;">
            🏬 IndiaMART TrustSEAL Store &rarr;
          </a>
          <a href="${verifiedPortals.tradeindia}" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #fff7ed; color: #c2410c !important; border: 1px solid #fdba74;">
            🏭 TradeIndia Official Showcase &rarr;
          </a>
          <a href="https://wa.me/91${repPhoneClean}?text=Hi%20${encodeURIComponent(repName)},%20please%20send%20us%20your%202026%20MHE%20Company%20Profile" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #16a34a; color: #ffffff !important; border: 1px solid #15803d;">
            💬 WhatsApp Chat (${repName})
          </a>
        </div>
      </div>

      <!-- Official Social Media Channels -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 18px; margin: 18px 0;">
        <div style="font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
          📲 Connect &amp; Follow Aguatech Engineers Online:
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="${socialMediaChannels.linkedin}" target="_blank" style="display: inline-flex; align-items: center; padding: 7px 14px; background: #0a66c2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #0a66c2;">
            <img src="https://aguatech-flowerp.pages.dev/icons/linkedin.png" width="16" height="16" alt="LinkedIn" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span>LinkedIn Profile &rarr;</span>
          </a>
          <a href="${socialMediaChannels.instagram}" target="_blank" style="display: inline-flex; align-items: center; padding: 7px 14px; background: #e1306c; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #c13584;">
            <img src="https://aguatech-flowerp.pages.dev/icons/instagram.png" width="16" height="16" alt="Instagram" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span>Instagram @team_aepl &rarr;</span>
          </a>
          <a href="${socialMediaChannels.facebook}" target="_blank" style="display: inline-flex; align-items: center; padding: 7px 14px; background: #1877f2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #1877f2;">
            <img src="https://aguatech-flowerp.pages.dev/icons/facebook.png" width="16" height="16" alt="Facebook" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span>Facebook Page &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Attached Official Corporate Documents Notification -->
      <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin: 18px 0; font-size: 12.5px; color: #334155;">
        <strong style="color: #0f172a; font-size: 13px;">📎 Attached Official Corporate Documents (${attachments.length} files):</strong>
        <ul style="margin: 6px 0 0 0; padding-left: 20px; line-height: 1.6;">
          <li><strong>Introduction Letter.pdf</strong> (Executive Introduction &amp; Corporate Credentials)</li>
          <li><strong>AEPL BROCHURE.pdf</strong> (Full 2026 Material Handling Equipment Master Catalog)</li>
          <li><strong>Dingli Post.png</strong> (Dingli Aerial Work Platforms Official Dealership Authorization)</li>
          <li><strong>STAKON Full Equipment Catalog.pdf</strong> (Stakon Reach, Electric &amp; Walkie Stackers, Pallet Trucks, Counterbalance &amp; Tow Trucks)</li>
        </ul>
      </div>

      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">
        Whether you are planning new warehouse expansion, replacing ageing manual trolleys with powered electric equipment, or empanelling reliable OEM manufacturers in your approved vendor directory — we kindly request you to register Aguatech Engineers in your supplier list or forward this company profile to your <strong>Procurement, Stores, Projects, and Maintenance teams</strong>.
      </p>
      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">
        Should you have any ongoing or upcoming projects requiring Material Handling or Access Equipment, we would be delighted to understand your requirements and offer the most suitable, cost-effective, and engineered solutions.
      </p>
      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">
        We look forward to the opportunity to work with your esteemed organization and establish a long-term, mutually beneficial business relationship.
      </p>

      <!-- Signature with Assigned Sales Representative -->
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; line-height: 1.6;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">Thanks & Best Regards,</p>
        <p style="margin: 0 0 2px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${repName}</p>
        <p style="margin: 0 0 4px 0; font-size: 13px; color: #0369a1; font-weight: 600;">${repDesignation}</p>
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #0284c7; font-size: 14px;">AGUATECH ENGINEERS PVT. LTD.</p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          Direct Mobile / WhatsApp: <strong>+91-${repPhoneClean}</strong>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          Direct Email: <a href="mailto:${repEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${repEmail}</a>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          General Inquiries: <a href="mailto:info@aguatech.in" style="color: #0284c7; text-decoration: none; font-weight: 600;">info@aguatech.in</a> | <a href="mailto:marketing@aguatech.in" style="color: #0284c7; text-decoration: none; font-weight: 600;">marketing@aguatech.in</a>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 12px; color: #64748b;">
          Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
        </p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          Website: <a href="https://www.aguatech.in/" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 600;">www.aguatech.in</a>
        </p>
      </div>
    </div>

    <div class="footer">
      <div>AGUATECH ENGINEERS PVT. LTD. — Tier-1 MHE Manufacturer &amp; Dealership Hub</div>
      <div style="margin-top: 4px; color: #64748b;">CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2 | 125% Proof Load Tested | <a href="https://www.aguatech.in/" target="_blank" style="color: #60a5fa; text-decoration: none;">www.aguatech.in</a></div>
      <div style="margin: 8px 0 0 0; padding-top: 8px; border-top: 1px solid #334155; font-size: 11px;">
        <span style="color: #94a3b8; font-weight: 600; margin-right: 8px;">Follow Us:</span>
        <a href="https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/" target="_blank" style="color: #60a5fa; text-decoration: none; margin-right: 12px;">LinkedIn</a> &bull;
        <a href="https://www.instagram.com/team_aepl/" target="_blank" style="color: #f472b6; text-decoration: none; margin: 0 12px;">Instagram</a> &bull;
        <a href="https://www.facebook.com/aguatechengineers" target="_blank" style="color: #60a5fa; text-decoration: none; margin-left: 12px;">Facebook</a>
      </div>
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

    // Always enqueue in high-priority dispatch queue for external Office Dispatcher Relay
    // Guarantees reliable delivery via authenticated office Gmail without cloud SMTP port blocks!
    const introInReplyTo = options.inReplyTo;
    const introRefs = options.references || options.inReplyTo;
    await DispatchQueueService.enqueue({
      type: 'NEW_LEAD_INTRO',
      refId: options.leadId || undefined,
      referenceNumber: `INTRO-${Date.now().toString().slice(-6)}`,
      to,
      cc: ccEmail,
      replyTo,
      fromEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      senderName: `${repName} | Aguatech Engineers`,
      subject,
      html: htmlContent,
      inReplyTo: introInReplyTo,
      references: introRefs,
      attachments
    });

    const transporter = resolvedSender.usePersonal
      ? this.getTransporterForCredential(resolvedSender.email, resolvedSender.appPassword)
      : this.getTransporter();

    if (transporter && (resolvedSender.usePersonal || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)) {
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
        if (introInReplyTo) {
          mailPayload.inReplyTo = introInReplyTo;
          mailPayload.references = introRefs || introInReplyTo;
          mailPayload.headers = {
            'In-Reply-To': introInReplyTo,
            'References': introRefs || introInReplyTo
          };
        }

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
        console.warn(`Direct SMTP timed out or blocked on cloud container (${err.message}). Safely queued for delivery via Office Dispatcher Relay.`);
        return {
          success: true,
          messageId: `queued-${Date.now()}`,
          status: 'QUEUED_FOR_DISPATCH',
          recipient: to,
          subject,
          bodySnippet: `Dispatched to high-priority queue for immediate delivery to ${to} via Office Gmail Relay.`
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
