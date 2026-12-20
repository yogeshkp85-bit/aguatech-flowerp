import { Router, Request, Response } from 'express';
import nodemailer from 'nodemailer';
import { prisma } from '../db';
import {
  DEFAULT_MONTHLY_INTRO_TEMPLATE,
  MonthlyIntroCampaignService
} from '../services/monthlyIntroCampaignService';
import {
  DEFAULT_FIRST_TIME_EMAIL_TEMPLATE,
  FirstResponseService
} from '../services/firstResponseService';
import { UserMailboxService } from '../services/userMailboxService';
import { DispatchQueueService } from '../services/dispatchQueueService';

const router = Router();

// GET campaign status, config, per-salesperson batch plan, and live HTML sample preview
router.get('/monthly-intro', async (req: Request, res: Response) => {
  try {
    const previewRepEmail = typeof req.query.previewRepEmail === 'string'
      ? req.query.previewRepEmail.trim().toLowerCase()
      : '';

    const plan = await MonthlyIntroCampaignService.computeCampaignPlan();
    const chosenRep =
      plan.repBreakdown.find((r) => r.mailboxEmail === previewRepEmail) ||
      plan.repBreakdown.find((r) => r.isPersonalConnected) ||
      plan.repBreakdown[0];

    const preview = MonthlyIntroCampaignService.renderEmailHtml({
      template: plan.config.template,
      attachmentMode: plan.config.attachmentMode,
      repName: chosenRep?.repName || 'Yogesh Patil',
      repDesignation: chosenRep?.repDesignation || 'Manager Sales & Marketing',
      repPhone: chosenRep?.repPhone || '7030914657',
      repEmail: chosenRep?.repEmail || 'marketing@aguatech.in',
      isFallbackDesk: !chosenRep?.isPersonalConnected
    });

    return res.json({
      ok: true,
      ...plan,
      defaultTemplate: DEFAULT_MONTHLY_INTRO_TEMPLATE,
      preview: {
        repEmail: chosenRep?.mailboxEmail || 'info@aguatech.in',
        repName: chosenRep?.repName || 'Aguatech Engineers Sales Team',
        ...preview
      }
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// PUT save updated rules, daily caps, schedule day, and editable email template
router.put('/monthly-intro/config', async (req: Request, res: Response) => {
  try {
    const updated = await MonthlyIntroCampaignService.saveConfig(req.body || {});
    return res.json({ ok: true, config: updated });
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

// POST live render preview HTML from unsaved draft editor state
router.post('/monthly-intro/render-preview', async (req: Request, res: Response) => {
  try {
    const { template, attachmentMode, repName, repDesignation, repPhone, repEmail, isFallbackDesk } = req.body || {};
    const cfg = await MonthlyIntroCampaignService.getConfig();
    const rendered = MonthlyIntroCampaignService.renderEmailHtml({
      template: { ...cfg.template, ...(template || {}) },
      attachmentMode: attachmentMode || cfg.attachmentMode,
      repName: repName || 'Yogesh Patil',
      repDesignation: repDesignation || 'Manager Sales and AfterSales',
      repPhone: repPhone || '7030914656',
      repEmail: repEmail || 'marketing@aguatech.in',
      isFallbackDesk: Boolean(isFallbackDesk)
    });
    return res.json({ ok: true, ...rendered });
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

// POST send a single test sample email to verify formatting in Gmail
router.post('/monthly-intro/send-test', async (req: Request, res: Response) => {
  try {
    const { testEmail, senderEmail, template, attachmentMode } = req.body || {};
    const result = await MonthlyIntroCampaignService.sendTestSample({
      testEmail,
      senderEmail,
      templateOverride: template,
      attachmentModeOverride: attachmentMode
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

// POST manually run / launch today's permitted 40-Bcc batches (optionally filtered to 1 salesperson & N batches)
router.post('/monthly-intro/launch', async (req: Request, res: Response) => {
  try {
    const targetMailboxEmail = typeof req.body?.targetMailboxEmail === 'string'
      ? req.body.targetMailboxEmail.trim()
      : undefined;
    const rawMaxBatches = req.body?.maxBatchesPerRep ?? req.body?.maxBatches;
    const maxBatchesPerRep = rawMaxBatches !== undefined && Number(rawMaxBatches) > 0
      ? Math.floor(Number(rawMaxBatches))
      : undefined;

    const result = await MonthlyIntroCampaignService.runDailyBatchAllocation({
      triggerSource: 'MANUAL',
      targetMailboxEmail,
      maxBatchesPerRep
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// POST resend an already-queued batch (e.g. after updating broken links or template)
router.post('/monthly-intro/resend-batch', async (req: Request, res: Response) => {
  try {
    const batchId = typeof req.body?.batchId === 'string' ? req.body.batchId.trim() : '';
    if (!batchId) {
      return res.status(400).json({ ok: false, error: 'batchId is required' });
    }
    const recipientsOverride = Array.isArray(req.body?.recipients) ? req.body.recipients : undefined;
    const result = await MonthlyIntroCampaignService.resendBatch({ batchId, recipientsOverride });
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

// POST pause, resume, or reset monthly cycle
router.post('/monthly-intro/action', async (req: Request, res: Response) => {
  try {
    const action = req.body?.action;
    if (!['PAUSE', 'RESUME', 'RESET_CYCLE'].includes(action)) {
      return res.status(400).json({ ok: false, error: 'Invalid action' });
    }
    const state = await MonthlyIntroCampaignService.pauseOrResume(action);
    return res.json({ ok: true, state });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// =============================================================================
// FIRST-TIME LEAD EMAIL SAMPLE STUDIO & EDITABLE TEMPLATE
// =============================================================================
const SAMPLE_LEAD_PRESETS = [
  { key: 'STACKER', label: 'Full Electric Stacker (1500 Kg, 3.5m)', productName: 'Full Electric Stacker 1500 Kg', source: 'TradeIndia', buyerName: 'Ramesh Kulkarni', companyName: 'Apex Precision Engineering Pvt. Ltd.', city: 'Pune', state: 'Maharashtra' },
  { key: 'SCISSOR_LIFT', label: 'Electric Scissor Lift (12m Dingli)', productName: 'Electric Scissor Lift 12 Meter', source: 'IndiaMART', buyerName: 'Suresh Deshmukh', companyName: 'Mahindra Logistics Hub', city: 'Chakan, Pune', state: 'Maharashtra' },
  { key: 'PALLET_TRUCK', label: 'Hand Pallet Truck (2500 Kg)', productName: 'Hand Pallet Truck 2500 Kg', source: 'TradeIndia', buyerName: 'Anil Sharma', companyName: 'Sigma Auto Components', city: 'Aurangabad', state: 'Maharashtra' },
  { key: 'GOODS_LIFT', label: 'Hydraulic Goods Lift (2000 Kg, G+2)', productName: 'Electro-Hydraulic Goods Lift 2000 Kg', source: 'IndiaMART', buyerName: 'Vikram Joshi', companyName: 'Bharat Pharma Formulations', city: 'Navi Mumbai', state: 'Maharashtra' },
  { key: 'DRUM_HANDLING', label: 'Drum Stacker Cum Tilter (350 Kg)', productName: 'Drum Stacker Cum Tilter', source: 'Direct Email', buyerName: 'Nitin Patil', companyName: 'Kalyani Specialty Chemicals', city: 'Kurkumbh', state: 'Maharashtra' },
  { key: 'DOCK_LEVELER', label: 'Electro-Hydraulic Dock Leveler (10T)', productName: 'Hydraulic Dock Leveler 10 Ton', source: 'IndiaMART', buyerName: 'Prakash Verma', companyName: 'Tata Autocomp Supply Chain', city: 'Sanand', state: 'Gujarat' }
];

async function buildFirstTimePreviewData(params: {
  sampleKey?: string;
  repEmail?: string;
  buyerName?: string;
  companyName?: string;
  productName?: string;
  source?: string;
  templateOverride?: any;
}) {
  const preset = SAMPLE_LEAD_PRESETS.find((p) => p.key === params.sampleKey) || SAMPLE_LEAD_PRESETS[0];
  const repEmailInput = (params.repEmail || '').trim().toLowerCase();

  let repUser: any = null;
  if (repEmailInput && repEmailInput !== 'info@aguatech.in') {
    repUser = await prisma.user.findFirst({ where: { email: repEmailInput, isActive: true } });
  }
  if (!repUser) {
    repUser = await prisma.user.findFirst({ where: { email: 'marketing@aguatech.in', isActive: true } });
  }

  const pkg = FirstResponseService.generateFirstResponsePackage(
    {
      buyerName: params.buyerName || preset.buyerName,
      companyName: params.companyName || preset.companyName,
      productName: params.productName || preset.productName,
      source: params.source || preset.source,
      city: preset.city,
      state: preset.state,
      email: 'customer.sample@example.com',
      inquiryDate: new Date()
    },
    repUser
      ? {
        name: repUser.name,
        designation: repUser.designation,
        phone: repUser.phone,
        whatsappPhone: repUser.whatsappPhone,
        email: repUser.email
      }
      : null,
    {
      forceStrategy: 'RECENT',
      templateOverride: params.templateOverride
    }
  );

  return pkg;
}

router.get('/first-time-template', async (req: Request, res: Response) => {
  try {
    const template = await FirstResponseService.refreshFirstTimeTemplateCache();
    const sampleKey = typeof req.query.sampleKey === 'string' ? req.query.sampleKey : 'STACKER';
    const repEmail = typeof req.query.repEmail === 'string' ? req.query.repEmail : '';
    const pkg = await buildFirstTimePreviewData({ sampleKey, repEmail });

    return res.json({
      ok: true,
      template,
      defaultTemplate: DEFAULT_FIRST_TIME_EMAIL_TEMPLATE,
      presets: SAMPLE_LEAD_PRESETS,
      preview: {
        emailSubject: pkg.emailSubject,
        emailHtml: pkg.emailHtml,
        assignedRep: pkg.assignedRep,
        categoryLabel: pkg.categoryLabel
      }
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.put('/first-time-template', async (req: Request, res: Response) => {
  try {
    const saved = await FirstResponseService.saveFirstTimeTemplateConfig(req.body?.template || req.body || {});
    return res.json({ ok: true, template: saved });
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/first-time-template/render-preview', async (req: Request, res: Response) => {
  try {
    const { template, sampleKey, repEmail, buyerName, companyName, productName, source } = req.body || {};
    const pkg = await buildFirstTimePreviewData({
      sampleKey,
      repEmail,
      buyerName,
      companyName,
      productName,
      source,
      templateOverride: template
    });
    return res.json({
      ok: true,
      emailSubject: pkg.emailSubject,
      emailHtml: pkg.emailHtml,
      assignedRep: pkg.assignedRep,
      categoryLabel: pkg.categoryLabel
    });
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/first-time-template/send-test', async (req: Request, res: Response) => {
  try {
    const { testEmail, senderEmail, template, sampleKey, buyerName, companyName, productName, source } = req.body || {};
    const targetEmail = String(testEmail || '').trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid test recipient email address.' });
    }

    const pkg = await buildFirstTimePreviewData({
      sampleKey,
      repEmail: senderEmail,
      buyerName,
      companyName,
      productName,
      source,
      templateOverride: template
    });

    const requestedSender = String(senderEmail || pkg.assignedRep?.email || 'info@aguatech.in').trim().toLowerCase();
    const resolvedSender = requestedSender !== 'info@aguatech.in'
      ? await UserMailboxService.resolveSenderByEmail(requestedSender)
      : { usePersonal: false, email: 'info@aguatech.in', senderName: 'Aguatech Engineers Pvt. Ltd.', appPassword: undefined };

    const fromEmail = resolvedSender.usePersonal ? resolvedSender.email : (process.env.SMTP_FROM_EMAIL || 'info@aguatech.in');
    const senderLabel = `${pkg.assignedRep?.name || 'Aguatech Engineers'} | Aguatech Engineers`;
    const subject = `[1ST-TIME SAMPLE] ${pkg.emailSubject}`;

    const queued = await DispatchQueueService.enqueue({
      type: 'GENERAL',
      referenceNumber: `1ST-SAMPLE-${Date.now().toString().slice(-5)}`,
      to: targetEmail,
      replyTo: pkg.assignedRep?.email || fromEmail,
      fromEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      smtpPass: resolvedSender.usePersonal ? resolvedSender.appPassword : undefined,
      senderName: senderLabel,
      subject,
      html: pkg.emailHtml
    });

    const smtpUser = resolvedSender.usePersonal ? resolvedSender.email : (process.env.SMTP_USER || process.env.SMTP_FROM_EMAIL || 'info@aguatech.in');
    const smtpPass = resolvedSender.usePersonal ? resolvedSender.appPassword : (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD);
    if (smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          family: 4,
          auth: { user: smtpUser, pass: smtpPass.replace(/\s+/g, '') },
          tls: { rejectUnauthorized: false },
          connectionTimeout: 4500,
          greetingTimeout: 4500,
          socketTimeout: 8000
        } as any);
        const info = await transporter.sendMail({
          from: `"${senderLabel}" <${fromEmail}>`,
          to: targetEmail,
          replyTo: pkg.assignedRep?.email || fromEmail,
          subject,
          html: pkg.emailHtml
        });
        await DispatchQueueService.markDirectSent(queued.id, info.messageId);
        return res.json({
          ok: true,
          status: 'SENT',
          message: `1st-Time Lead Email sample sent directly to ${targetEmail} from ${fromEmail}!`
        });
      } catch {
        // Fall through to queued delivery via Office Dispatcher
      }
    }

    return res.json({
      ok: true,
      status: 'QUEUED_FOR_DISPATCH',
      message: `1st-Time Lead Email sample queued for immediate delivery to ${targetEmail} from ${fromEmail} via Office Dispatcher.`
    });
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

export default router;

