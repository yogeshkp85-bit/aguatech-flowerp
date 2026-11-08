import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { WhatsAppService } from '../services/whatsappService';
import { EmailService } from '../services/emailService';
import { FirstResponseService, PRODUCT_TECH_PROFILES } from '../services/firstResponseService';
import { SettingsService } from '../services/settingsService';
import { LeadDistributionService } from '../services/leadDistributionService';
import { FollowupEngineService } from '../services/followupEngineService';

const router = Router();

// GET all leads with filters (including assignee and followup cadences)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { source, stage, search, leadType, assignedUserId, followupFilter } = req.query;

    const where: any = {};
    if (source && source !== 'ALL') where.source = String(source);
    if (leadType && leadType !== 'ALL') where.leadType = String(leadType);
    if (stage && stage !== 'ALL') where.pipelineStage = String(stage);
    if (assignedUserId && assignedUserId !== 'ALL') {
      const userObj = await prisma.user.findUnique({ where: { id: String(assignedUserId) } });
      if (userObj) {
        where.OR = [
          { assignedUserId: String(assignedUserId) },
          { assignedTo: userObj.name }
        ];
      } else {
        where.assignedUserId = String(assignedUserId);
      }
    }

    // Filter by follow-up urgency (OVERDUE, DUE_TODAY, UPCOMING, AUTO)
    if (followupFilter && followupFilter !== 'ALL') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      if (followupFilter === 'OVERDUE') {
        where.nextFollowupDate = { lt: startOfToday };
        where.followupStatus = { not: 'COMPLETED' };
      } else if (followupFilter === 'DUE_TODAY') {
        where.nextFollowupDate = { gte: startOfToday, lte: endOfToday };
      } else if (followupFilter === 'UPCOMING') {
        where.nextFollowupDate = { gt: endOfToday };
      } else if (followupFilter === 'AUTO') {
        where.followupType = 'AUTO';
      } else if (followupFilter === 'MANUAL') {
        where.followupType = 'MANUAL';
      }
    }

    if (search) {
      where.OR = [
        { buyerName: { contains: String(search) } },
        { productName: { contains: String(search) } },
        { phone: { contains: String(search) } },
        { email: { contains: String(search) } },
        { companyName: { contains: String(search) } }
      ];
    }

    const limitNum = req.query.limit ? Number(req.query.limit) : 500;

    const [leads, stageGroups, typeGroups] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: [
          { inquiryDate: 'desc' },
          { createdAt: 'desc' }
        ],
        take: limitNum,
        select: {
          id: true,
          source: true,
          leadType: true,
          inquiryDate: true,
          buyerName: true,
          companyName: true,
          email: true,
          phone: true,
          city: true,
          state: true,
          country: true,
          productName: true,
          quantity: true,
          probableValue: true,
          requirementType: true,
          buyerDetailsJson: true,
          isMaskedEmail: true,
          maskedEmail: true,
          autoReplyEmailSent: true,
          autoReplyEmailSentAt: true,
          autoReplyEmailStatus: true,
          autoReplyWhatsAppSent: true,
          autoReplyWhatsAppSentAt: true,
          autoReplyWhatsAppStatus: true,
          pipelineStage: true,
          assignedTo: true,
          assignedUserId: true,
          assignedAt: true,
          reassignedBy: true,
          reassignedNotes: true,
          followupType: true,
          followupStatus: true,
          followupDueDays: true,
          nextFollowupDate: true,
          lastFollowupDate: true,
          followupNotes: true,
          autoFollowupCount: true,
          autoFollowupLastSentAt: true,
          autoFollowupStopped: true,
          assignedUser: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              department: true
            }
          },
          notes: true,
          createdAt: true,
          updatedAt: true,
          quotations: {
            select: {
              id: true,
              quotationNumber: true,
              grandTotal: true,
              status: true,
              createdAt: true,
              items: true
            }
          },
          activities: {
            orderBy: { createdAt: 'desc' },
            take: 20
          }
        }
      }),
      prisma.lead.groupBy({
        by: ['pipelineStage'],
        _count: { id: true }
      }),
      prisma.lead.groupBy({
        by: ['leadType'],
        _count: { id: true }
      })
    ]);

    const stageCounts: Record<string, number> = {
      NEW: 0,
      CONTACTED: 0,
      QUALIFIED: 0,
      QUOTATION_SENT: 0,
      NEGOTIATING: 0,
      WON: 0,
      LOST: 0
    };
    stageGroups.forEach(g => {
      if (stageCounts[g.pipelineStage] !== undefined) {
        stageCounts[g.pipelineStage] = g._count.id;
      }
    });

    let directCount = 0;
    let buyLeadCount = 0;
    typeGroups.forEach(g => {
      if (g.leadType === 'BUY_LEAD') {
        buyLeadCount = g._count.id;
      } else {
        directCount += g._count.id;
      }
    });

    return res.json({
      leads,
      stageCounts,
      directCount,
      buyLeadCount,
      total: leads.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET single lead with full history
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: {
        activities: { orderBy: { createdAt: 'desc' } },
        quotations: { include: { items: true } },
        tickets: true
      }
    });

    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    return res.json({ lead });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH pipeline stage
router.patch('/:id/stage', async (req: Request, res: Response) => {
  try {
    const { stage, notes } = req.body;
    const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Lead not found' });

    const isUnderActiveDiscussion = [
      'CONTACTED',
      'QUALIFIED',
      'SPECS_QUALIFIED',
      'QUOTATION_SENT',
      'NEGOTIATING',
      'WON',
      'ORDER_WON'
    ].includes(stage);

    const updateData: any = { pipelineStage: stage };

    // When marked as Contacted or moved to active discussion:
    // 1. Immediately pause automated cold re-engagement blasts
    // 2. Switch to manual day-basis followup cadence
    if (isUnderActiveDiscussion) {
      updateData.autoFollowupStopped = true;
      updateData.followupType = 'MANUAL';
      if (!existing.nextFollowupDate) {
        const nextD = new Date();
        nextD.setDate(nextD.getDate() + 3); // Default 3-day manual cadence
        updateData.nextFollowupDate = nextD;
        updateData.followupDueDays = 3;
      }
    }

    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: updateData
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'STAGE_CHANGED',
        summary: `Pipeline stage moved to ${stage}`,
        content: notes || (isUnderActiveDiscussion
          ? `Lead marked as active discussion (${stage}). Automated cold outreach paused; switched to manual day-basis followup.`
          : `Lead transitioned to ${stage}`)
      }
    });

    return res.json({ lead });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send custom WhatsApp
router.post('/:id/send-whatsapp', async (req: Request, res: Response) => {
  try {
    const { message } = req.body;
    const lead = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!lead || !lead.phone) return res.status(400).json({ error: 'Lead or phone number missing' });

    const result = await WhatsAppService.sendInstantIntroductoryWhatsApp({
      toPhone: lead.phone,
      buyerName: lead.buyerName,
      productName: lead.productName,
      source: lead.source
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'WHATSAPP_SENT',
        summary: `Custom WhatsApp message sent to ${lead.phone}`,
        content: message || result.formattedMessage,
        metadataJson: JSON.stringify(result)
      }
    });

    return res.json({ success: true, result });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send custom Email
router.post('/:id/send-email', async (req: Request, res: Response) => {
  try {
    const { subject, body } = req.body;
    const lead = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!lead || (!lead.email && !lead.maskedEmail)) {
      return res.status(400).json({ error: 'Lead or email missing' });
    }

    const recipient = lead.email || lead.maskedEmail || '';
    const result = await EmailService.sendInstantIntroductoryEmail({
      to: recipient,
      buyerName: lead.buyerName,
      productName: lead.productName,
      source: lead.source,
      rawEmailBody: lead.rawEmailBody || undefined,
      inquiryDate: lead.inquiryDate || undefined,
      buyerDetailsJson: lead.buyerDetailsJson || undefined,
      customSubject: subject || undefined,
      customHtml: body || undefined
    });

    const isSimulated = result.status === 'SIMULATED';
    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'EMAIL_SENT',
        summary: isSimulated 
          ? `🛡️ [Simulated] Email to ${recipient}: ${subject || 'Custom Follow-up'} (Safe Testing Mode)` 
          : `Email sent to ${recipient}: ${subject || 'Custom Follow-up'}`,
        content: body || result.bodySnippet,
        metadataJson: JSON.stringify(result)
      }
    });

    return res.json({ 
      success: true, 
      message: isSimulated ? `🛡️ [Safe Testing Mode Active] Simulated email draft recorded for ${recipient}. No real email sent.` : undefined,
      result 
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST add manual note or call log
router.post('/:id/activities', async (req: Request, res: Response) => {
  try {
    const { type, summary, content } = req.body;
    const activity = await prisma.leadActivity.create({
      data: {
        leadId: req.params.id,
        type: type || 'NOTE',
        summary: summary || 'Sales Note',
        content: content || ''
      }
    });
    return res.status(201).json({ activity });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET auto-dispatch settings (Safe Review-First mode)
router.get('/config/auto-dispatch', async (req: Request, res: Response) => {
  return res.json(SettingsService.getSettings());
});

// POST update auto-dispatch settings (Toggle safe review mode vs live send)
router.post('/config/auto-dispatch', async (req: Request, res: Response) => {
  const updated = SettingsService.updateSettings(req.body);
  return res.json(updated);
});

// GET all product tech profiles and questionnaires
router.get('/config/templates', async (req: Request, res: Response) => {
  return res.json({ profiles: PRODUCT_TECH_PROFILES });
});

// GET dynamically generated First Response package for a specific lead
router.get('/:id/first-response', async (req: Request, res: Response) => {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: { assignedUser: true }
    });

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    let originalMessageId: string | undefined;
    let originalSubject: string | undefined;
    if (lead.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(lead.buyerDetailsJson);
        originalMessageId = parsed.messageId;
        originalSubject = parsed.originalSubject || parsed.subject;
      } catch (e) {}
    }

    // Always generate fresh with the assigned sales engineer's contact details, mobile, and verified equipment specs
    const firstResponsePackage = FirstResponseService.generateFirstResponsePackage({
      ...lead,
      originalMessageId,
      originalSubject
    }, lead.assignedUser);

    return res.json({
      lead,
      firstResponse: firstResponsePackage
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send reviewed First Response Email
router.post('/:id/send-first-email', async (req: Request, res: Response) => {
  try {
    const { customSubject, customHtml } = req.body;
    const lead = await prisma.lead.findUnique({ 
      where: { id: req.params.id },
      include: { assignedUser: true }
    });
    if (!lead || (!lead.email && !lead.maskedEmail)) {
      return res.status(400).json({ error: 'Lead email not found' });
    }

    let originalMessageId: string | undefined;
    let originalSubject: string | undefined;
    if (lead.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(lead.buyerDetailsJson);
        originalMessageId = parsed.messageId;
        originalSubject = parsed.originalSubject || parsed.subject;
      } catch (e) {}
    }

    const recipient = lead.email || lead.maskedEmail || '';
    const generated = FirstResponseService.generateFirstResponsePackage({
      ...lead,
      originalMessageId,
      originalSubject
    }, lead.assignedUser);
    const subject = customSubject || generated.emailSubject;

    const result = await EmailService.sendInstantIntroductoryEmail({
      to: recipient,
      buyerName: lead.buyerName,
      productName: lead.productName,
      source: lead.source,
      specsSummary: generated.categoryLabel,
      rawEmailBody: lead.rawEmailBody || undefined,
      inquiryDate: lead.inquiryDate || undefined,
      buyerDetailsJson: lead.buyerDetailsJson || undefined,
      originalSubject: originalSubject || undefined,
      originalMessageId: originalMessageId || undefined,
      customSubject: customSubject || undefined,
      customHtml: customHtml || undefined,
      assignedSalesPerson: lead.assignedUser
    });

    const isSimulated = result.status === 'SIMULATED';

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        autoReplyEmailSent: !isSimulated,
        autoReplyEmailSentAt: !isSimulated ? new Date() : null,
        autoReplyEmailStatus: result.status
      }
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'EMAIL_SENT',
        summary: isSimulated 
          ? `🛡️ [Simulated] First Technical Specs & Questionnaire Draft (Sales: ${lead.assignedTo || 'Sales Team'}) - No External Email Sent`
          : `First Technical Specs & Questionnaire Email sent to ${recipient} (Sales: ${lead.assignedTo || 'Sales Team'})`,
        content: customHtml || generated.emailHtml,
        metadataJson: JSON.stringify({ subject, recipient, status: result.status, assignedSalesPerson: lead.assignedTo })
      }
    });

    return res.json({ 
      success: true, 
      message: isSimulated 
        ? `🛡️ [Safe Testing Mode Active] Simulated technical specs email draft logged to CRM discussion history for ${recipient}. No real email was sent.` 
        : `First email dispatched to ${recipient}`, 
      result 
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send reviewed First Response WhatsApp
router.post('/:id/send-first-whatsapp', async (req: Request, res: Response) => {
  try {
    const { customMessage } = req.body;
    const lead = await prisma.lead.findUnique({ 
      where: { id: req.params.id },
      include: { assignedUser: true }
    });
    if (!lead || !lead.phone) {
      return res.status(400).json({ error: 'Lead phone not found' });
    }

    const generated = FirstResponseService.generateFirstResponsePackage(lead, lead.assignedUser);
    const message = customMessage || generated.whatsAppText;

    const result = await WhatsAppService.sendCustomMessage({
      toPhone: lead.phone,
      message
    });

    const isSimulated = result.status === 'SIMULATED';

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        autoReplyWhatsAppSent: !isSimulated,
        autoReplyWhatsAppSentAt: !isSimulated ? new Date() : null,
        autoReplyWhatsAppStatus: result.status
      }
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'WHATSAPP_SENT',
        summary: isSimulated 
          ? `🛡️ [Simulated] WhatsApp Introduction Logged for ${lead.phone} (Sales: ${lead.assignedTo || 'Sales Team'}) - No Live WhatsApp Sent`
          : `First Technical Specs & Questionnaire WhatsApp sent to ${lead.phone} (Sales: ${lead.assignedTo || 'Sales Team'})`,
        content: message,
        metadataJson: JSON.stringify(result)
      }
    });

    return res.json({ 
      success: true, 
      message: isSimulated 
        ? `🛡️ [Safe Testing Mode Active] Simulated WhatsApp outreach logged to CRM discussion history for ${lead.phone}. No message was sent.` 
        : `First WhatsApp sent to ${lead.phone}`, 
      result 
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET preview 2026 Fresh Introduction / Re-engagement Email for older leads (>30 days to 2 years)
router.get('/:id/reengage-preview', async (req: Request, res: Response) => {
  try {
    const lead = await prisma.lead.findUnique({ 
      where: { id: req.params.id },
      include: { assignedUser: true }
    });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    const repName = lead.assignedUser?.name || 'Yogesh Patil';
    const repPhone = lead.assignedUser?.phone || '+91-7030914657';
    const repEmail = lead.assignedUser?.email || 'marketing@aguatech.in';
    const companyName = 'AGUATECH ENGINEERS PVT. LTD.';
    const contactPhones = '+91-7030914657 / +91-7030914656 / +91-8956482548';
    const primaryPhone = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914657';
    const senderEmail = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
    const ccEmail = `marketing@aguatech.in${repEmail !== 'marketing@aguatech.in' ? `, ${repEmail}` : ''}`;
    const subject = `Introduction & 2026 Material Handling Portfolio: Aguatech Engineers Pvt. Ltd. (Authorised Dealer: Dingli & Stakon)`;

    return res.json({
      lead,
      preview: {
        from: `"${repName} | Aguatech Engineers" <${senderEmail}>`,
        to: lead.email || lead.maskedEmail,
        cc: ccEmail,
        subject,
        repName,
        contactPhones: repPhone,
        primaryPhone
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send 2026 Fresh Introduction / Re-engagement Email for older leads
router.post('/:id/send-reengage-email', async (req: Request, res: Response) => {
  try {
    const lead = await prisma.lead.findUnique({ 
      where: { id: req.params.id },
      include: { assignedUser: true }
    });
    if (!lead || (!lead.email && !lead.maskedEmail)) {
      return res.status(400).json({ error: 'Lead email not found or masked' });
    }

    const recipient = lead.email || lead.maskedEmail || '';

    let originalMessageId: string | undefined;
    let originalSubject: string | undefined;
    if (lead.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(lead.buyerDetailsJson);
        originalMessageId = parsed.messageId;
        originalSubject = parsed.originalSubject || parsed.subject;
      } catch (e) {}
    }

    const result = await EmailService.sendReEngagementEmail({
      to: recipient,
      buyerName: lead.buyerName,
      companyName: lead.companyName || undefined,
      productName: lead.productName,
      source: lead.source,
      rawEmailBody: lead.rawEmailBody || undefined,
      inquiryDate: lead.inquiryDate || undefined,
      buyerDetailsJson: lead.buyerDetailsJson || undefined,
      originalSubject: originalSubject || undefined,
      originalMessageId: originalMessageId || undefined,
      assignedSalesPerson: lead.assignedUser
    });

    const isSimulated = result.status === 'SIMULATED';

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'EMAIL_SENT',
        summary: isSimulated 
          ? `🛡️ [Simulated] 2026 Fresh Introduction & Re-engagement Draft for ${recipient} (Sales: ${lead.assignedTo}) - No External Email Sent`
          : `2026 Fresh Introduction & Re-engagement Portfolio dispatched to ${recipient} (Sales: ${lead.assignedTo})`,
        content: `Subject: ${result.subject}\n\n${result.bodySnippet}`,
        metadataJson: JSON.stringify(result)
      }
    });

    return res.json({ 
      success: true, 
      message: isSimulated 
        ? `🛡️ [Safe Testing Mode Active] Simulated 2026 portfolio email draft logged to CRM discussion history for ${recipient}. No real email was sent.` 
        : `Re-engagement introduction dispatched to ${recipient}`, 
      result 
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Reassign lead to another sales team member with mandatory internal discussion notes
router.post('/:id/reassign', async (req: Request, res: Response) => {
  try {
    const { targetUserId, internalNotes, reassignedByName, reassignedByRole } = req.body;
    if (!targetUserId) {
      return res.status(400).json({ error: 'targetUserId is required' });
    }
    if (!internalNotes || internalNotes.trim().length === 0) {
      return res.status(400).json({ error: 'Internal discussion note is mandatory for reassignment.' });
    }

    const result = await LeadDistributionService.reassignLead({
      leadId: req.params.id,
      targetUserId,
      internalNotes: internalNotes.trim(),
      reassignedByName,
      reassignedByRole
    });

    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Configure follow-up mode (Auto Followup vs Manual Cadence)
router.post('/:id/followup', async (req: Request, res: Response) => {
  try {
    const { followupType, dueDays, customDate, notes, updatedByName, updatedByRole } = req.body;
    if (!followupType || !['AUTO', 'MANUAL', 'NONE'].includes(followupType)) {
      return res.status(400).json({ error: 'followupType must be AUTO, MANUAL, or NONE' });
    }

    const lead = await FollowupEngineService.setFollowupCadence({
      leadId: req.params.id,
      followupType,
      dueDays,
      customDate,
      notes,
      updatedByName,
      updatedByRole
    });

    return res.json({ success: true, lead, message: 'Follow-up cadence configured successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Complete current follow-up & log outcome
router.post('/:id/followup-complete', async (req: Request, res: Response) => {
  try {
    const { outcomeType, notes, scheduleNextDays, nextNotes, completedByName } = req.body;
    if (!outcomeType) {
      return res.status(400).json({ error: 'outcomeType is required' });
    }

    const lead = await FollowupEngineService.logFollowupOutcome({
      leadId: req.params.id,
      outcomeType,
      notes: notes || 'Follow-up call completed',
      scheduleNextDays,
      nextNotes,
      completedByName
    });

    return res.json({ success: true, lead, message: 'Follow-up outcome logged successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
