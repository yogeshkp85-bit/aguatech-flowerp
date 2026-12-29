import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { prisma } from '../db';
import { WhatsAppService } from '../services/whatsappService';
import { EmailService } from '../services/emailService';
import { FirstResponseService, PRODUCT_TECH_PROFILES } from '../services/firstResponseService';
import { SettingsService } from '../services/settingsService';
import { LeadDistributionService } from '../services/leadDistributionService';
import { FollowupEngineService } from '../services/followupEngineService';
import { LeadWhatsAppSyncService } from '../services/leadWhatsAppSyncService';
import { UserService } from '../services/userService';
import { LeadAutomationOrchestrator } from '../services/leadAutomation';
import { EmailValidatorService } from '../services/emailValidatorService';
import { EmailThreadService } from '../services/emailThreadService';
import { getGuaranteedUniqueQuotationNumber } from './quotations';
import { UserMailboxService } from '../services/userMailboxService';

const router = Router();

async function resolveLeadSalesRep(lead: any) {
  let rep = lead?.assignedUser || null;
  if (!rep && lead?.assignedUserId) {
    rep = await prisma.user.findUnique({ where: { id: lead.assignedUserId }, select: UserService.PUBLIC_USER_SELECT });
  }
  if (!rep && !lead?.assignedUserId && lead?.assignedTo && lead.assignedTo !== 'Sales Engineering Team') {
    rep = await prisma.user.findFirst({ where: { name: lead.assignedTo.trim() }, select: UserService.PUBLIC_USER_SELECT });
  }
  return rep;
}

// GET all leads with filters (including assignee and followup cadences)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { source, stage, search, leadType, assignedUserId, followupFilter } = req.query;

    const andClauses: any[] = [];
    const assigneeWhere: any = {};

    if (source && source !== 'ALL') andClauses.push({ source: String(source) });
    if (leadType && leadType !== 'ALL') andClauses.push({ leadType: String(leadType) });
    if (stage && stage !== 'ALL') {
      if (stage === 'QUOTATION_SENT') {
        andClauses.push({ pipelineStage: { in: ['QUOTATION_SENT', 'QUOTATION_APPROVED'] } });
      } else if (stage === 'QUOTATION_DRAFT') {
        andClauses.push({ pipelineStage: { in: ['QUOTATION_DRAFT', 'QUOTATION_PREPARED'] } });
      } else {
        andClauses.push({ pipelineStage: String(stage) });
      }
    }
    if (assignedUserId && assignedUserId !== 'ALL') {
      const userObj = await prisma.user.findUnique({ where: { id: String(assignedUserId) } });
      if (userObj) {
        const userFilter = {
          OR: [
            { assignedUserId: String(assignedUserId) },
            { AND: [{ assignedUserId: null }, { assignedTo: userObj.name }] }
          ]
        };
        andClauses.push(userFilter);
        Object.assign(assigneeWhere, userFilter);
      } else {
        andClauses.push({ assignedUserId: String(assignedUserId) });
        assigneeWhere.assignedUserId = String(assignedUserId);
      }
    }

    // Filter by follow-up urgency (OVERDUE, DUE_TODAY, UPCOMING, AUTO)
    if (followupFilter && followupFilter !== 'ALL') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      if (followupFilter === 'OVERDUE') {
        andClauses.push({ nextFollowupDate: { lt: startOfToday }, followupStatus: { not: 'COMPLETED' } });
      } else if (followupFilter === 'DUE_TODAY') {
        andClauses.push({ nextFollowupDate: { gte: startOfToday, lte: endOfToday } });
      } else if (followupFilter === 'UPCOMING') {
        andClauses.push({ nextFollowupDate: { gt: endOfToday } });
      } else if (followupFilter === 'AUTO') {
        andClauses.push({ followupType: 'AUTO' });
      } else if (followupFilter === 'MANUAL') {
        andClauses.push({ followupType: 'MANUAL' });
      }
    }

    if (search) {
      andClauses.push({
        OR: [
          { buyerName: { contains: String(search) } },
          { productName: { contains: String(search) } },
          { phone: { contains: String(search) } },
          { email: { contains: String(search) } },
          { companyName: { contains: String(search) } }
        ]
      });
    }

    const where: any = andClauses.length > 0 ? { AND: andClauses } : {};

    const limitQuery = req.query.limit ? String(req.query.limit).trim().toUpperCase() : '500';
    let takeLimit: number | undefined;
    if (limitQuery === 'ALL' || limitQuery === '0' || limitQuery === 'ALL_LEADS' || limitQuery === 'UNLIMITED') {
      takeLimit = undefined; // Return all leads without SQL limit
    } else {
      const parsed = parseInt(limitQuery, 10);
      takeLimit = !isNaN(parsed) && parsed > 0 ? parsed : 500;
    }

    const [leads, stageGroups, typeGroups] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: [
          { inquiryDate: 'desc' },
          { createdAt: 'desc' }
        ],
        take: takeLimit,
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
              phone: true,
              whatsappPhone: true,
              designation: true,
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
              createdAt: true
            }
          }
        }
      }),
      prisma.lead.groupBy({
        by: ['pipelineStage'],
        where: assigneeWhere,
        _count: { id: true }
      }),
      prisma.lead.groupBy({
        by: ['leadType'],
        where: assigneeWhere,
        _count: { id: true }
      })
    ]);

    const stageCounts: Record<string, number> = {
      NEW: 0,
      EMAIL_SENT: 0,
      CONTACTED: 0,
      QUALIFIED: 0,
      QUOTATION_DRAFT: 0,
      PENDING_MGR_APPROVAL: 0,
      PENDING_MGMT_APPROVAL: 0,
      QUOTATION_APPROVED: 0,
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

// POST reset today's daily email quota counter back to 0/350
router.post('/config/reset-daily-quota', async (req: Request, res: Response) => {
  try {
    const startOfToday = FollowupEngineService.getStartOfTodayIST();
    const deleted = await prisma.leadActivity.deleteMany({
      where: {
        type: 'EMAIL_SENT',
        createdAt: { gte: startOfToday }
      }
    });
    const stats = await FollowupEngineService.getDailyEmailStats();
    return res.json({ ok: true, deletedCount: deleted.count, message: 'Daily email quota successfully reset to 0/350.', stats });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// GET full audit of leads marked as sent via Brevo
router.get('/config/brevo-audit', async (req: Request, res: Response) => {
  try {
    const startOfToday = FollowupEngineService.getStartOfTodayIST();
    const allSentLeads = await prisma.lead.findMany({
      where: { pipelineStage: 'EMAIL_SENT' },
      orderBy: { autoReplyEmailSentAt: 'desc' },
      select: {
        id: true,
        buyerName: true,
        companyName: true,
        email: true,
        phone: true,
        productName: true,
        source: true,
        autoReplyEmailSentAt: true,
        autoReplyEmailStatus: true,
        assignedTo: true
      }
    });

    const todayLeads = allSentLeads.filter(l => l.autoReplyEmailSentAt && new Date(l.autoReplyEmailSentAt) >= startOfToday);
    const beforeTodayLeads = allSentLeads.filter(l => !l.autoReplyEmailSentAt || new Date(l.autoReplyEmailSentAt) < startOfToday);

    return res.json({
      ok: true,
      totalCount: allSentLeads.length,
      todayCount: todayLeads.length,
      beforeTodayCount: beforeTodayLeads.length,
      todayLeads,
      beforeTodayLeads
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// POST revert Brevo-dispatched leads back to "New Inquiries" (un-sent state)
router.post('/config/revert-brevo-batch', async (req: Request, res: Response) => {
  try {
    const mode = String(req.body?.mode || req.query?.mode || 'TODAY').toUpperCase();
    const explicitIds: string[] | undefined = Array.isArray(req.body?.leadIds) ? req.body.leadIds : undefined;
    const startOfToday = FollowupEngineService.getStartOfTodayIST();

    let leadIds: string[] = [];

    if (explicitIds && explicitIds.length > 0) {
      leadIds = explicitIds;
    } else {
      const whereLeadClause: any = {
        pipelineStage: 'EMAIL_SENT'
      };

      if (mode === 'TODAY') {
        whereLeadClause.autoReplyEmailSentAt = { gte: startOfToday };
      }

      const leadsToRevert = await prisma.lead.findMany({
        where: whereLeadClause,
        select: { id: true }
      });
      leadIds = leadsToRevert.map(l => l.id);
    }

    if (leadIds.length === 0) {
      const stats = await FollowupEngineService.getDailyEmailStats();
      return res.json({ ok: true, revertedCount: 0, message: 'No leads found to revert.', stats });
    }

    const updateResult = await prisma.lead.updateMany({
      where: { id: { in: leadIds } },
      data: {
        pipelineStage: 'NEW',
        autoReplyEmailSent: false,
        autoReplyEmailSentAt: null,
        autoReplyEmailStatus: null,
        autoFollowupCount: 0,
        autoFollowupLastSentAt: null,
        followupStatus: 'PENDING'
      }
    });

    const deletedActivities = await prisma.leadActivity.deleteMany({
      where: {
        type: 'EMAIL_SENT',
        leadId: { in: leadIds }
      }
    });

    const stats = await FollowupEngineService.getDailyEmailStats();

    return res.json({
      ok: true,
      mode: explicitIds ? 'TARGETED_LIST' : mode,
      revertedCount: updateResult.count,
      deletedActivitiesCount: deletedActivities.count,
      message: `Successfully returned ${updateResult.count} inquiries back to "New Inquiries" (no email sent state).`,
      stats
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// GET auto-dispatch settings (Safe Review-First mode + live email env gate status + quota statistics)
router.get('/config/debug-quota', async (req: Request, res: Response) => {
  try {
    const startOfToday = FollowupEngineService.getStartOfTodayIST();
    const totalCount = await prisma.leadActivity.count({ where: { type: 'EMAIL_SENT' } });
    const todayCount = await prisma.leadActivity.count({ where: { type: 'EMAIL_SENT', createdAt: { gte: startOfToday } } });
    const todayGroup = await prisma.leadActivity.groupBy({
      by: ['leadId'],
      where: { type: 'EMAIL_SENT', createdAt: { gte: startOfToday } }
    });
    const recentActivities = await prisma.leadActivity.findMany({
      where: { type: 'EMAIL_SENT' },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, leadId: true, createdAt: true, summary: true, content: true }
    });
    return res.json({
      serverTime: new Date().toISOString(),
      startOfToday: startOfToday.toISOString(),
      totalCount,
      todayCount,
      todayGroupCount: todayGroup.length,
      recentActivities
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/config/auto-dispatch', async (req: Request, res: Response) => {
  const stats = await FollowupEngineService.getDailyEmailStats();
  return res.json({
    ...SettingsService.getSettings(),
    liveCustomerEmailsEnabled: process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true',
    smtpConfigured: Boolean(process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD),
    stats
  });
});

// POST update auto-dispatch settings (Toggle safe review mode vs live send)
router.post('/config/auto-dispatch', async (req: Request, res: Response) => {
  const updated = SettingsService.updateSettings(req.body);
  // If auto-dispatch was enabled, trigger an immediate background scan
  if (updated.autoDispatchEnabled) {
    FollowupEngineService.runAutonomousFollowupScan().catch((e) => {
      console.warn('Notice: Background followup scan on toggle:', e.message);
    });
  }
  const stats = await FollowupEngineService.getDailyEmailStats();
  return res.json({
    ...updated,
    liveCustomerEmailsEnabled: process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true',
    smtpConfigured: Boolean(process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD),
    stats
  });
});

// POST trigger an immediate follow-up & backlog scan cycle
router.post('/config/run-followup-scan', async (req: Request, res: Response) => {
  try {
    const result = await FollowupEngineService.runAutonomousFollowupScan({ force: true });
    const stats = await FollowupEngineService.getDailyEmailStats();
    return res.json({ success: true, ...result, stats });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET diagnose SMTP connection and credentials
router.get('/config/test-smtp', async (req: Request, res: Response) => {
  try {
    const diag = await EmailService.testSmtpDiagnostic();
    return res.json(diag);
  } catch (err: any) {
    return res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// GET all product tech profiles and questionnaires
router.get('/config/templates', async (req: Request, res: Response) => {
  return res.json({ profiles: PRODUCT_TECH_PROFILES });
});

// GET next pending leads for external office dispatch relay (Option 3)
router.get('/config/dispatch-pending', async (req: Request, res: Response) => {
  try {
    const stats = await FollowupEngineService.getDailyEmailStats();
    const timeInfo = FollowupEngineService.getISTTimeInfo();
    if (process.env.ALLOW_AUTO_FOLLOWUP_AND_FIRST_EMAIL !== 'true') {
      return res.json({
        ok: true,
        reason: 'ZERO_PENDING_FRESH_LEADS',
        autoFirstEmailPaused: true,
        message: 'Automatic 1st-time lead emails & monthly bulk campaigns are stopped (Parallel local CRM active). Only Quotations & manual communication emails are dispatched.',
        stats,
        timeInfo,
        leads: []
      });
    }
    if (stats.remainingQuota <= 0) {
      return res.json({ ok: false, reason: 'DAILY_QUOTA_EXHAUSTED', stats, leads: [] });
    }
    const staleLockCutoff = new Date(Date.now() - 5 * 60 * 1000);
    const queuedTimeoutCutoff = new Date(Date.now() - 10 * 60 * 1000);
    const limit = Math.min(Number(req.query.limit) || 5, stats.remainingQuota, 10);

    // Stale dispatch lock recovery: if any lead was marked DISPATCHING > 5 mins ago and never reported, release it
    await prisma.lead.updateMany({
      where: {
        autoReplyEmailStatus: 'DISPATCHING',
        autoReplyEmailSent: true,
        autoReplyEmailSentAt: { lt: staleLockCutoff }
      },
      data: {
        autoReplyEmailSent: false,
        autoReplyEmailStatus: 'PENDING'
      }
    });

    // Also recover leads that were marked QUEUED_FOR_DISPATCH but sat for > 10 minutes without being sent
    await prisma.lead.updateMany({
      where: {
        autoReplyEmailStatus: 'QUEUED_FOR_DISPATCH',
        autoReplyEmailSent: false,
        updatedAt: { lt: queuedTimeoutCutoff }
      },
      data: {
        autoReplyEmailStatus: 'PENDING'
      }
    });

    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    // FRESH LEADS (≤90 Days) ALWAYS TAKE 100% PRECEDENCE!
    // 1. Freshest inquiries ALWAYS come first (Today -> Yesterday -> This Week -> Last 90 Days).
    // 2. Exclude failed/bounced/sent leads so bad email addresses never block the queue.
    // 3. Handles both null and non-null autoReplyEmailStatus (SQL null-safety guard)
    const freshCandidates = await prisma.lead.findMany({
      where: {
        pipelineStage: { in: ['NEW', 'EMAIL_SENT', 'CONTACTED'] },
        autoReplyEmailSent: false,
        email: { not: null },
        isMaskedEmail: false,
        AND: [
          {
            OR: [
              { autoReplyEmailStatus: null },
              { autoReplyEmailStatus: { notIn: ['DISPATCHING', 'QUEUED_FOR_DISPATCH', 'SENT', 'FAILED', 'BOUNCED', 'INVALID'] } }
            ]
          },
          {
            OR: [
              { inquiryDate: { gte: ninetyDaysAgo } },
              { inquiryDate: null, createdAt: { gte: ninetyDaysAgo } }
            ]
          }
        ]
      },
      include: { assignedUser: true },
      orderBy: [
        { inquiryDate: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' }
      ],
      take: limit
    });

    let pendingLeads = freshCandidates;
    let batchStrategy: 'RECENT' | 'RE_ENGAGEMENT' = 'RECENT';

    // -------------------------------------------------------------------------
    // CRITICAL DELIVERABILITY & INBOX HYGIENE ENFORCEMENT:
    // AUTOMATED DISPATCH IS STRICTLY LIMITED TO FRESH ACTIVE INQUIRIES (<= 90 DAYS).
    // NEVER automatically spray cold emails to old backlog leads (>90 days) in loops!
    // Historical inquiries from months/years ago often have abandoned, deleted, or
    // full mailboxes that cause Gmail bounce floods and clutter the user's inbox.
    // Re-engagement of historical leads must ONLY be done manually on explicit user click.
    // -------------------------------------------------------------------------
    if (freshCandidates.length === 0) {
      return res.json({
        ok: true,
        reason: 'ZERO_PENDING_FRESH_LEADS',
        message: 'All fresh active inquiries processed. Automatic historical backlog cold emailing is disabled to prevent mailbox bounces.',
        stats,
        timeInfo,
        leads: []
      });
    }

    // PRE-FLIGHT EMAIL HYGIENE & MX RECORD VALIDATION:
    // Filter out invalid formats, fake domains, and typos BEFORE claiming or dispatching!
    const validatedLeads: typeof pendingLeads = [];
    for (const lead of pendingLeads) {
      if (!lead.email) continue;
      const val = await EmailValidatorService.validateEmail(lead.email);

      if (!val.isValid) {
        console.warn(`🛑 Pre-Flight Verification Failed for Lead ${lead.buyerName} <${lead.email}>: ${val.reason}. Marking INVALID.`);
        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            autoReplyEmailSent: false,
            autoReplyEmailStatus: 'INVALID'
          }
        });
        await prisma.leadActivity.create({
          data: {
            leadId: lead.id,
            type: 'EMAIL_FAILED',
            summary: `🛑 Pre-Flight Verification Failed (${val.reason})`,
            content: `Automated email dispatch blocked to protect info@aguatech.in domain reputation.\nReason: ${val.reason}.\nCustomer phone: ${lead.phone || 'N/A'}. WhatsApp outreach recommended.`,
            authorName: 'Pre-Flight Email Sentinel',
            authorRole: 'SYSTEM'
          }
        });
        continue;
      }

      // If domain typo was auto-corrected (e.g. gmai.com -> gmail.com), save fixed email!
      if (val.wasCorrected && val.sanitizedEmail !== lead.email) {
        console.log(`✨ Typo Auto-Corrected for Lead ${lead.buyerName}: ${lead.email} -> ${val.sanitizedEmail} (${val.correctionReason})`);
        await prisma.lead.update({
          where: { id: lead.id },
          data: { email: val.sanitizedEmail }
        });
        lead.email = val.sanitizedEmail;
      }

      validatedLeads.push(lead);
    }

    pendingLeads = validatedLeads;

    // ATOMIC RESERVATION LOCK:
    // Immediately mark claimed leads as DISPATCHING & autoReplyEmailSent = true.
    // This guarantees NO OTHER process, thread, or concurrent window can ever fetch these same leads!
    const claimedIds = pendingLeads.map((l) => l.id);
    if (claimedIds.length > 0) {
      await prisma.lead.updateMany({
        where: { id: { in: claimedIds } },
        data: {
          autoReplyEmailSent: true,
          autoReplyEmailStatus: 'DISPATCHING',
          autoReplyEmailSentAt: new Date()
        }
      });
    }

    const authUser = EmailService.resolvePrimaryMailbox();
    const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';

    const payloads = await Promise.all(pendingLeads.map(async (lead) => {
      const inqDate = lead.inquiryDate || lead.createdAt;
      const isOlderThan90Days = (Date.now() - inqDate.getTime()) > 90 * 24 * 60 * 60 * 1000;
      const leadStrategy: 'RECENT' | 'RE_ENGAGEMENT' = isOlderThan90Days ? 'RE_ENGAGEMENT' : 'RECENT';

      const rep = lead.assignedUser;
      const repName = rep?.name?.trim() || (lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team' ? lead.assignedTo.trim() : 'Yogesh Patil');
      const rawRepEmail = rep?.email?.trim() || 'marketing@aguatech.in';
      const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();

      const resolvedSender = await UserMailboxService.resolveSenderForUser({
        userId: rep?.id || lead.assignedUserId || undefined,
        email: repEmail,
        fallbackFromEmail: defaultFromEmail
      });
      const effectiveFromEmail = resolvedSender.usePersonal ? resolvedSender.email : defaultFromEmail;

      // CC only individual assigned sales rep (if central info@ sends) or info@aguatech.in (if personal @aguatech.in sends).
      // Exclude marketing@aguatech.in (Google Group) from bulk CC to prevent 5.7.1 Google Groups spam bounces.
      const ccCandidate = resolvedSender.usePersonal ? defaultFromEmail : repEmail;
      const ccList = Array.from(new Set([ccCandidate]))
        .filter((e) => {
          const lower = (e || '').trim().toLowerCase();
          return (
            Boolean(lower) &&
            lower !== effectiveFromEmail.toLowerCase() &&
            lower !== authUser.toLowerCase() &&
            lower !== 'aguatechengineers@gmail.com' &&
            lower !== 'admin@aguatech.in' &&
            lower !== 'marketing@aguatech.in' &&
            (resolvedSender.usePersonal || lower !== 'info@aguatech.in')
          );
        });
      const replyToList = Array.from(new Set([repEmail, defaultFromEmail, 'marketing@aguatech.in']))
        .filter(Boolean);

      let originalSubject: string | undefined;
      let originalMessageId: string | undefined;
      if (lead.buyerDetailsJson) {
        try {
          const meta = JSON.parse(lead.buyerDetailsJson);
          originalSubject = meta.originalSubject || meta.subject;
          originalMessageId = meta.messageId;
        } catch (e) { }
      }

      const pkg = FirstResponseService.generateFirstResponsePackage({
        buyerName: lead.buyerName,
        productName: lead.productName,
        source: lead.source,
        companyName: lead.companyName || undefined,
        city: lead.city || undefined,
        state: lead.state || undefined,
        quantity: lead.quantity || undefined,
        email: lead.email!,
        inquiryDate: inqDate,
        originalSubject,
        originalMessageId,
        rawEmailBody: lead.rawEmailBody || undefined,
        buyerDetailsJson: lead.buyerDetailsJson || undefined
      }, rep, { forceStrategy: leadStrategy });

      // Safe Deliverability Guard:
      // Introductory emails deliver official 20-page technical catalogs via high-speed Cloudflare CDN link buttons
      // embedded directly in the email HTML body (100% instant deliverability, zero SMTP attachment bandwidth penalty).
      // Physical PDF attachments are kept empty to prevent Gmail lockdown and ENOENT path mismatches.
      const attachments: any[] = [];

      const threadState = EmailThreadService.extractFromLead(lead);
      const effectiveInReplyTo = threadState.lastMessageId || originalMessageId;
      const effectiveReferences = threadState.references.length > 0
        ? threadState.references.join(' ')
        : effectiveInReplyTo;
      const effectiveSubject = threadState.rootSubject
        ? EmailThreadService.formatReplySubject(threadState.rootSubject, pkg.emailSubject)
        : pkg.emailSubject;

      return {
        leadId: lead.id,
        to: lead.email!,
        buyerName: lead.buyerName,
        productName: lead.productName,
        subject: effectiveSubject,
        html: pkg.emailHtml,
        fromEmail: effectiveFromEmail,
        smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
        smtpPass: resolvedSender.appPassword,
        senderName: `${repName} | Aguatech Engineers`,
        cc: ccList.join(', '),
        replyTo: replyToList.join(', '),
        originalMessageId: effectiveInReplyTo,
        references: effectiveReferences,
        strategy: leadStrategy,
        attachments
      };
    }));

    return res.json({
      ok: true,
      count: payloads.length,
      strategy: batchStrategy,
      timeInfo,
      stats,
      leads: payloads
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// POST report result from office dispatch relay
router.post('/config/dispatch-report', async (req: Request, res: Response) => {
  try {
    const { leadId, success, messageId, subject, status = 'SENT', error } = req.body;
    if (!leadId) {
      return res.status(400).json({ ok: false, error: 'leadId is required' });
    }

    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      return res.status(404).json({ ok: false, error: 'Lead not found' });
    }

    if (success) {
      const nextFollowupDate = new Date();
      nextFollowupDate.setDate(nextFollowupDate.getDate() + 3);

      // Automatically advance lead stage from NEW to EMAIL_SENT upon successful delivery
      const nextStage = lead.pipelineStage === 'NEW' ? 'EMAIL_SENT' : lead.pipelineStage;

      await prisma.lead.update({
        where: { id: leadId },
        data: {
          pipelineStage: nextStage,
          autoReplyEmailSent: true,
          autoReplyEmailSentAt: new Date(),
          autoReplyEmailStatus: status,
          autoFollowupCount: 1,
          autoFollowupLastSentAt: new Date(),
          nextFollowupDate,
          followupDueDays: 3,
          followupStatus: 'PENDING'
        }
      });

      await EmailThreadService.recordMessageInThread({
        leadId,
        messageId,
        subject: subject || undefined,
        direction: 'OUTBOUND'
      });

      await prisma.leadActivity.create({
        data: {
          leadId,
          type: 'EMAIL_SENT',
          summary: `⚡ 1st Technical Specs Auto-Dispatched via Office SMTP Relay (${messageId || 'Google SMTP'})`,
          content: `Automated technical suitability inquiry email delivered to ${lead.email} for ${lead.productName}.\nDispatched via Office Direct SMTP Relay.\nNext follow-up booked for ${nextFollowupDate.toLocaleDateString('en-IN')}.`,
          authorName: 'Aguatech Office Relay Agent',
          authorRole: 'SYSTEM'
        }
      });

      LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
        leadId,
        autoReplyEmailSent: true,
        autoReplyEmailSentAt: new Date(),
        pipelineStage: nextStage
      });

      return res.json({ ok: true, leadId, updated: true });
    } else {
      console.warn(`Office Relay failed for lead ${leadId}:`, error);
      await prisma.lead.update({
        where: { id: leadId },
        data: {
          autoReplyEmailSent: false,
          autoReplyEmailStatus: 'FAILED'
        }
      });
      return res.json({ ok: false, leadId, error });
    }
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// DELETE lead by ID (cleans up activities and quotations first)
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.leadActivity.deleteMany({ where: { leadId: id } });
    await prisma.quotation.deleteMany({ where: { leadId: id } });
    await prisma.lead.delete({ where: { id } });
    LeadAutomationOrchestrator.broadcastEvent('LEAD_DELETED', { leadId: id });
    return res.json({ ok: true, deletedId: id });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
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
        tickets: true,
        assignedUser: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            whatsappPhone: true,
            designation: true,
            role: true,
            department: true
          }
        }
      }
    });

    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    return res.json({ lead });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH update general lead details
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Lead not found' });

    const {
      buyerName,
      companyName,
      email,
      phone,
      city,
      state,
      productName,
      inquiryDate,
      pipelineStage,
      notes,
      buyerDetailsJson,
      autoReplyEmailStatus,
      autoReplyEmailSent,
      autoFollowupStopped,
      editorName
    } = req.body;

    const dataToUpdate: any = {};
    const changes: string[] = [];

    if (buyerName !== undefined && buyerName.trim() !== (existing.buyerName || '')) {
      dataToUpdate.buyerName = buyerName.trim();
      changes.push(`Buyer Name: "${existing.buyerName}" -> "${buyerName.trim()}"`);
    }
    if (companyName !== undefined && companyName.trim() !== (existing.companyName || '')) {
      dataToUpdate.companyName = companyName.trim();
      changes.push(`Company: "${existing.companyName || ''}" -> "${companyName.trim()}"`);
    }
    if (email !== undefined) {
      const cleanEmail = email.trim();
      if (cleanEmail.toLowerCase() !== (existing.email || '').toLowerCase()) {
        dataToUpdate.email = cleanEmail;
        changes.push(`Email: "${existing.email || ''}" -> "${cleanEmail}"`);
        // If email was previously BOUNCED or FAILED, and email changed, reset bounce flag
        if (existing.autoReplyEmailStatus === 'BOUNCED' || existing.autoReplyEmailStatus === 'FAILED' || existing.autoFollowupStopped) {
          dataToUpdate.autoReplyEmailStatus = 'DRAFT_PENDING_APPROVAL';
          dataToUpdate.autoFollowupStopped = false;
          dataToUpdate.followupStatus = 'PENDING';
          changes.push('Bounce/Failed flag reset: outreach sequence re-armed for corrected email address.');
        }
      }
    }
    if (phone !== undefined && phone.trim() !== (existing.phone || '')) {
      dataToUpdate.phone = phone.trim();
      changes.push(`Phone: "${existing.phone || ''}" -> "${phone.trim()}"`);
    }
    if (city !== undefined && city.trim() !== (existing.city || '')) {
      dataToUpdate.city = city.trim();
      changes.push(`City: "${existing.city || ''}" -> "${city.trim()}"`);
    }
    if (state !== undefined && state.trim() !== (existing.state || '')) {
      dataToUpdate.state = state.trim();
      changes.push(`State: "${existing.state || ''}" -> "${state.trim()}"`);
    }
    if (productName !== undefined && productName.trim() !== (existing.productName || '')) {
      dataToUpdate.productName = productName.trim();
      changes.push(`Equipment: "${existing.productName}" -> "${productName.trim()}"`);
    }
    if (inquiryDate !== undefined) dataToUpdate.inquiryDate = new Date(inquiryDate);
    if (pipelineStage !== undefined && pipelineStage !== existing.pipelineStage) {
      dataToUpdate.pipelineStage = pipelineStage;
      changes.push(`Pipeline Stage: "${existing.pipelineStage}" -> "${pipelineStage}"`);
    }
    if (notes !== undefined && notes !== existing.notes) {
      dataToUpdate.notes = notes;
      changes.push('Updated custom notes/specs');
    }
    if (autoReplyEmailStatus !== undefined) dataToUpdate.autoReplyEmailStatus = autoReplyEmailStatus;
    if (autoReplyEmailSent !== undefined) dataToUpdate.autoReplyEmailSent = Boolean(autoReplyEmailSent);
    if (autoFollowupStopped !== undefined) dataToUpdate.autoFollowupStopped = Boolean(autoFollowupStopped);
    if (buyerDetailsJson !== undefined) {
      dataToUpdate.buyerDetailsJson = typeof buyerDetailsJson === 'string'
        ? buyerDetailsJson
        : JSON.stringify(buyerDetailsJson);
    }

    const updated = await prisma.lead.update({
      where: { id: req.params.id },
      data: dataToUpdate,
      include: {
        activities: { orderBy: { createdAt: 'desc' } },
        quotations: { include: { items: true } },
        tickets: true,
        assignedUser: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            whatsappPhone: true,
            designation: true,
            role: true,
            department: true
          }
        }
      }
    });

    if (changes.length > 0) {
      try {
        await prisma.leadActivity.create({
          data: {
            leadId: updated.id,
            type: 'NOTE',
            summary: 'Lead Contact Information Updated',
            content: changes.join('\n'),
            authorName: editorName || 'Sales Operations',
            authorRole: 'USER'
          }
        });
      } catch (actErr: any) {
        console.warn('Could not record activity for lead update:', actErr.message);
      }
    }

    LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
      leadId: updated.id,
      lead: updated
    });

    return res.json({ lead: updated, changesCount: changes.length });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper to safely parse CSV line taking quotes into account
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' || char === "'") {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

// POST Create New Lead (Direct, Reference, Customer Recommendation, Networking) — Supports single & multi-product RFQs
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      buyerName,
      companyName,
      phone,
      email,
      city,
      state,
      country = 'IN',
      source = 'DIRECT_NETWORKING', // REFERENCE, DIRECT_NETWORKING, EXISTING_CLIENT, EXHIBITION, INDIAMART, TRADEINDIA
      leadType = 'DIRECT',          // DIRECT, REFERENCE, BUY_LEAD
      leadPurpose = 'QUOTATION',    // INTRODUCTION, QUOTATION
      productName,
      productItems,                 // Optional multi-product array: [{ productName, quantity, unitPrice, customSpecs, hsnCode, selectedProductCode }]
      customSpecs,
      quantity = '1',
      probableValue,
      expectedPoValue,
      expectedPoDate,
      quotationRef,
      quotationDate,
      quotationFormat = 'STANDARD', // STANDARD, TECHNICAL, SCISSOR_LIFT, TURNKEY
      createQuotationNow = true,
      senderEmail,
      followupType = 'MANUAL',      // AUTO, MANUAL
      followupIntervalDays = 7,
      nextFollowupDate: customFollowupDate,
      inquiryDate,
      pipelineStage = 'CONTACTED',
      assignedTo = 'Sales Engineering Team',
      assignedUserId,
      referredBy,
      notes
    } = req.body;

    // Normalize product items (handles both multi-product RFQ array and single-product payload)
    const rawItems = Array.isArray(productItems)
      ? productItems
        .filter((it: any) => it && String(it.productName || '').trim().length > 0)
        .map((it: any) => ({
          selectedProductCode: String(it.selectedProductCode || '').trim(),
          productName: String(it.productName).trim(),
          quantity: Math.max(1, Math.round(Number(String(it.quantity || '1').replace(/[^0-9.]/g, '')) || 1)),
          unitPrice: Math.max(0, Number(String(it.unitPrice || '').replace(/[^0-9.]/g, '')) || 0),
          customSpecs: String(it.customSpecs || '').trim(),
          hsnCode: String(it.hsnCode || '').trim() || '84279000'
        }))
      : [];

    const fallbackSingleName = String(productName || '').trim();
    const normalizedItems = rawItems.length > 0
      ? rawItems
      : fallbackSingleName
        ? [{
          selectedProductCode: '',
          productName: fallbackSingleName,
          quantity: Math.max(1, Math.round(Number(String(quantity || '1').replace(/[^0-9.]/g, '')) || 1)),
          unitPrice: 0,
          customSpecs: String(customSpecs || '').trim(),
          hsnCode: '84279000'
        }]
        : [];

    if (!buyerName || !String(buyerName).trim()) {
      return res.status(400).json({ error: 'Contact Person Name is required.' });
    }

    const isIntroduction = leadPurpose === 'INTRODUCTION' || (!fallbackSingleName && normalizedItems.length === 0);

    const totalUnitQty = normalizedItems.length > 0
      ? normalizedItems.reduce((sum: number, it: any) => sum + (Number(it.quantity) || 1), 0)
      : 1;
    const itemsPricedTotal = normalizedItems.reduce(
      (sum: number, it: any) => sum + ((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0)),
      0
    );

    const summaryProductName = normalizedItems.length > 1
      ? `${normalizedItems.length} Products: ${normalizedItems.map((it: any) => `${it.productName} (${it.quantity})`).join(' + ')}`
      : (normalizedItems.length === 1 ? normalizedItems[0].productName : (fallbackSingleName || 'Company Introduction & General MHE Catalog'));

    const combinedCustomSpecs = normalizedItems
      .map((it: any) => (it.customSpecs ? (normalizedItems.length > 1 ? `${it.productName}: ${it.customSpecs}` : it.customSpecs) : ''))
      .filter(Boolean)
      .join(' | ') || String(customSpecs || '').trim();

    const parsedProbableNum = Number(String(probableValue || expectedPoValue || '').replace(/[^0-9.]/g, '')) || 0;
    const effectiveProbableValue = probableValue
      ? String(probableValue)
      : (itemsPricedTotal > 0 ? String(itemsPricedTotal) : undefined);

    let finalAssignedTo = assignedTo;
    let finalAssignedUserId = assignedUserId;
    if (finalAssignedUserId) {
      const u = await prisma.user.findUnique({ where: { id: finalAssignedUserId } });
      if (u) finalAssignedTo = u.name;
    } else if (finalAssignedTo && finalAssignedTo !== 'Sales Engineering Team') {
      const u = await prisma.user.findFirst({ where: { name: finalAssignedTo.trim() } });
      if (u) {
        finalAssignedUserId = u.id;
        finalAssignedTo = u.name;
      }
    }

    const now = new Date();
    let finalInquiryDate = now;
    if (inquiryDate) {
      if (typeof inquiryDate === 'string' && inquiryDate.length === 10) {
        // Date-only string like 'YYYY-MM-DD' - attach current local time so it records real local timestamp instead of UTC midnight
        const [y, m, d] = inquiryDate.split('-').map(Number);
        finalInquiryDate = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
      } else {
        const parsed = new Date(inquiryDate);
        finalInquiryDate = isNaN(parsed.getTime()) ? now : parsed;
      }
    } else if (quotationDate) {
      if (typeof quotationDate === 'string' && quotationDate.length === 10) {
        const [y, m, d] = quotationDate.split('-').map(Number);
        finalInquiryDate = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
      } else {
        const parsed = new Date(quotationDate);
        finalInquiryDate = isNaN(parsed.getTime()) ? now : parsed;
      }
    }

    const calculatedNextFollowup = new Date();
    calculatedNextFollowup.setDate(calculatedNextFollowup.getDate() + (Number(followupIntervalDays) || 7));
    const finalNextFollowup = customFollowupDate ? new Date(customFollowupDate) : calculatedNextFollowup;

    const multiItemNote = normalizedItems.length > 1
      ? `Items (${normalizedItems.length}): ${normalizedItems.map((it: any, idx: number) => `${idx + 1}) ${it.productName} x${it.quantity}`).join('; ')}`
      : '';

    const lead = await prisma.lead.create({
      data: {
        source,
        leadType,
        inquiryDate: finalInquiryDate,
        buyerName,
        companyName: companyName || buyerName,
        email: email || undefined,
        phone: phone || undefined,
        city: city || 'Pune',
        state: state || 'Maharashtra',
        country,
        productName: summaryProductName,
        quantity: String(totalUnitQty || quantity || '1'),
        probableValue: effectiveProbableValue,
        expectedPoValue: expectedPoValue ? Number(expectedPoValue) : (itemsPricedTotal > 0 ? itemsPricedTotal : undefined),
        expectedPoDate: expectedPoDate || undefined,
        quotationRef: quotationRef || undefined,
        pipelineStage,
        assignedTo: finalAssignedTo,
        assignedUserId: finalAssignedUserId || undefined,
        assignedAt: new Date(),
        referredBy: referredBy || undefined,
        notes: [
          notes,
          multiItemNote,
          combinedCustomSpecs ? `Custom Specs: ${combinedCustomSpecs}` : '',
          senderEmail ? `Designated Sales Email: ${senderEmail}` : ''
        ].filter(Boolean).join(' • ') || undefined,
        buyerDetailsJson: JSON.stringify({
          leadPurpose: isIntroduction ? 'INTRODUCTION' : 'QUOTATION',
          customSpecs: combinedCustomSpecs || '',
          productItems: normalizedItems,
          quotationFormat,
          senderEmail: senderEmail || '',
          referredBy: referredBy || '',
          quotationDate: quotationDate || new Date().toISOString()
        }),
        followupType: followupType === 'AUTO' ? 'AUTO' : 'MANUAL',
        followupStatus: 'PENDING',
        followupDueDays: Number(followupIntervalDays) || 7,
        nextFollowupDate: finalNextFollowup,
        autoFollowupStopped: followupType !== 'AUTO'
      }
    });

    // Auto-create Formal Engineering Quotation in CPQ Engine if requested and quotationRef provided (only when equipment specified)
    let createdQuote: any = null;
    if (createQuotationNow && quotationRef?.trim() && normalizedItems.length > 0 && !isIntroduction) {
      try {
        const quoteTotal = parsedProbableNum > 0
          ? parsedProbableNum
          : (itemsPricedTotal > 0 ? itemsPricedTotal : 250000);

        // Fetch master catalog products so auto-created quotes inherit exact Model No., HSN & specs
        const catalogProducts = await prisma.productMaster.findMany();
        const findCatalogProduct = (code?: string, name?: string) => {
          const cleanCode = String(code || '').trim().toLowerCase();
          const compactCode = cleanCode.replace(/[\s\-_]+/g, '');
          if (cleanCode && cleanCode !== 'custom_equipment') {
            const byCode = catalogProducts.find(p => {
              const pc = p.itemCode.trim().toLowerCase();
              return pc === cleanCode || pc.replace(/[\s\-_]+/g, '') === compactCode || p.id === code;
            });
            if (byCode) return byCode;
          }
          const cleanName = String(name || '').trim().toLowerCase();
          if (cleanName) {
            const byName = catalogProducts.find(p => p.name.trim().toLowerCase() === cleanName);
            if (byName) return byName;
          }
          return undefined;
        };

        // Allocate line-item totals accurately across all 1..N requested products
        const unpricedCount = normalizedItems.filter((it: any) => (it.unitPrice || 0) <= 0).length;
        const remainingForUnpriced = Math.max(0, quoteTotal - itemsPricedTotal);

        let runningTotal = 0;
        const quotationItemsData = normalizedItems.map((it: any, idx: number) => {
          const matchedProd = findCatalogProduct(it.selectedProductCode, it.productName);
          const itemQty = Number(it.quantity) || 1;
          const rawLineTotal = it.unitPrice > 0 ? itemQty * it.unitPrice : 0;

          let lineTotal = 0;
          if (idx === normalizedItems.length - 1) {
            // Ensure line items sum cleanly to quoteTotal
            if (itemsPricedTotal > 0 && unpricedCount === 0) {
              lineTotal = quoteTotal !== itemsPricedTotal
                ? Math.max(0, quoteTotal - runningTotal)
                : rawLineTotal;
            } else if (unpricedCount > 0 && it.unitPrice <= 0) {
              lineTotal = Math.max(0, quoteTotal - runningTotal);
            } else {
              lineTotal = rawLineTotal;
            }
          } else if (itemsPricedTotal > 0 && unpricedCount === 0) {
            lineTotal = quoteTotal !== itemsPricedTotal
              ? Math.round(rawLineTotal * (quoteTotal / itemsPricedTotal))
              : rawLineTotal;
          } else if (it.unitPrice > 0) {
            lineTotal = rawLineTotal;
          } else {
            lineTotal = unpricedCount > 0 ? Math.round(remainingForUnpriced / unpricedCount) : Math.round(quoteTotal / normalizedItems.length);
          }

          runningTotal += lineTotal;
          const perUnitBasicRate = Math.max(0, Math.round((lineTotal / 1.18 / itemQty) * 100) / 100);
          const lineTaxable = Math.round(perUnitBasicRate * itemQty * 100) / 100;

          const baseScope = matchedProd?.description || '';
          const technicalScope = it.customSpecs
            ? (baseScope ? `• Custom Engineering Scope: ${it.customSpecs}\n${baseScope}` : `• Custom Engineering Scope: ${it.customSpecs}`)
            : (baseScope || 'Standard Aguatech Factory Specifications');

          return {
            productId: matchedProd?.id || undefined,
            description: `${it.productName}${it.customSpecs ? ` (Custom Scope: ${it.customSpecs})` : ''}`,
            hsnCode: (it.hsnCode && it.hsnCode !== '84279000') ? it.hsnCode : (matchedProd?.hsnCode || it.hsnCode || '84279000'),
            quantity: itemQty,
            unitRate: perUnitBasicRate,
            taxableRate: lineTaxable,
            gstPercent: matchedProd?.gstRate || 18.0,
            totalAmount: lineTotal,
            itemSpecsJson: JSON.stringify({
              modelCode: matchedProd?.itemCode || (it.selectedProductCode && it.selectedProductCode !== 'CUSTOM_EQUIPMENT' ? it.selectedProductCode : ''),
              technicalScope,
              uom: matchedProd?.unit || 'NOS',
              itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance'
            })
          };
        });

        const taxable = Math.round(quotationItemsData.reduce((s: number, it: any) => s + it.taxableRate, 0) * 100) / 100;
        const gstTotal = Math.max(0, Math.round((quoteTotal - taxable) * 100) / 100);
        const cleanState = String(state || 'Maharashtra').trim().toLowerCase();
        const isIntraState = !state || cleanState.includes('maha') || cleanState === 'mh';
        const cgstAmount = isIntraState ? Math.round((gstTotal / 2) * 100) / 100 : 0;
        const sgstAmount = isIntraState ? Math.round((gstTotal - cgstAmount) * 100) / 100 : 0;
        const igstAmount = isIntraState ? 0 : gstTotal;

        const specsNotes = JSON.stringify({
          formatPreference: (!quotationFormat || quotationFormat === 'STANDARD') ? 'STANDARD' : 'TECHNO_COMMERCIAL',
          requestedFormat: quotationFormat || 'STANDARD',
          productCategoryTitle: normalizedItems.length > 1
            ? 'MULTI-EQUIPMENT SCHEDULE & TECHNICAL SPECIFICATIONS'
            : 'EQUIPMENT TECHNICAL SPECIFICATIONS',
          customSpecs: combinedCustomSpecs || '',
          senderEmail: senderEmail || '',
          salesEngineer: finalAssignedTo,
          rows: [
            ...normalizedItems.map((it: any, i: number) => ({
              id: `item-${i + 1}`,
              category: 'A. REQUESTED EQUIPMENT SCHEDULE',
              parameter: normalizedItems.length > 1 ? `Equipment Item #${i + 1}` : 'Equipment Model',
              value: `${it.productName} (Qty: ${it.quantity})${it.customSpecs ? ` — ${it.customSpecs}` : ''}`
            })),
            { id: 'summary-qty', category: 'B. COMMERCIAL & ENGINEERING SUMMARY', parameter: 'Total Quantity', value: `${totalUnitQty} Unit(s) across ${normalizedItems.length} item(s)` },
            { id: 'summary-specs', category: 'B. COMMERCIAL & ENGINEERING SUMMARY', parameter: 'Custom Engineering Modifications', value: combinedCustomSpecs || 'Standard Aguatech Factory Specifications' },
            { id: 'summary-delivery', category: 'B. COMMERCIAL & ENGINEERING SUMMARY', parameter: 'Delivery Terms', value: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance' },
            { id: 'summary-warranty', category: 'B. COMMERCIAL & ENGINEERING SUMMARY', parameter: 'Warranty & Support', value: '12 Months Comprehensive Factory Warranty' }
          ]
        });

        const finalQuotationNum = await getGuaranteedUniqueQuotationNumber(quotationRef.trim());

        let attempts = 0;
        let effectiveNum = finalQuotationNum;
        while (attempts < 5) {
          try {
            createdQuote = await prisma.quotation.create({
              data: {
                quotationNumber: effectiveNum,
                lead: { connect: { id: lead.id } },
                customerName: buyerName,
                customerCompany: companyName || buyerName,
                customerEmail: email || '',
                customerPhone: phone || '',
                customerAddress: `${city || 'Pune'}, ${state || 'Maharashtra'}`,
                stateCode: isIntraState ? 'MH' : 'OT',
                status: 'DRAFT',
                subTotal: taxable,
                discountAmount: 0,
                taxableAmount: taxable,
                cgstAmount,
                sgstAmount,
                igstAmount,
                grandTotal: quoteTotal,
                paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
                deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
                specificationsNotes: specsNotes,
                items: {
                  create: quotationItemsData
                }
              },
              include: { items: true }
            });
            break;
          } catch (qErr: any) {
            if (qErr.code === 'P2002' && attempts < 4) {
              attempts++;
              effectiveNum = await getGuaranteedUniqueQuotationNumber();
              continue;
            }
            throw qErr;
          }
        }
      } catch (qErr: any) {
        console.warn('Notice: Could not auto-create quotation record:', qErr.message);
      }
    }

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'MANUAL_ENTRY',
        summary: `Lead registered via ${source === 'REFERENCE' ? 'Customer Reference' : 'Direct Regular Contact / Networking'}${normalizedItems.length > 1 ? ` (${normalizedItems.length} Products)` : ''}`,
        content: `Lead recorded by ${finalAssignedTo}. Product Scope: ${summaryProductName}.${combinedCustomSpecs ? ` Custom Changes: ${combinedCustomSpecs}.` : ''} ${referredBy ? `Referred By: ${referredBy}.` : ''} ${createdQuote ? `Formal Quotation ${createdQuote.quotationNumber} prepared in CPQ engine (${quotationFormat}) with ${normalizedItems.length} line item(s).` : ''}`
      }
    });

    if (lead.phone) {
      LeadWhatsAppSyncService.syncLeadToConversation(lead).catch(() => { });
    }

    return res.status(201).json({
      success: true,
      lead,
      quotation: createdQuote,
      message: `Direct / Reference Lead ${lead.buyerName} recorded successfully!${createdQuote ? ` Formal Quotation ${createdQuote.quotationNumber} linked.` : ''}`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Bulk Import Salesman Statement (CSV / Excel format)
router.post('/import-salesman-statement', async (req: Request, res: Response) => {
  try {
    const { csvText, defaultSalesPerson = 'AVP', defaultAssignedUserId } = req.body;
    if (!csvText || typeof csvText !== 'string') {
      return res.status(400).json({ error: 'csvText content is required' });
    }

    const rawLines = csvText.split('\n').map(l => l.trim()).filter(Boolean);
    if (rawLines.length === 0) {
      return res.status(400).json({ error: 'No data lines found in CSV.' });
    }

    // Find header index
    let headerIdx = -1;
    for (let i = 0; i < Math.min(10, rawLines.length); i++) {
      const lower = rawLines[i].toLowerCase();
      if (lower.includes('customer name') || lower.includes('customer') || lower.includes('quot. no')) {
        headerIdx = i;
        break;
      }
    }

    if (headerIdx === -1) {
      headerIdx = 0; // fallback
    }

    const headers = parseCsvLine(rawLines[headerIdx]).map(h => h.toLowerCase());
    const findCol = (nameHints: string[]) => {
      return headers.findIndex(h => nameHints.some(hint => h.includes(hint)));
    };

    const cSalesPerson = findCol(['sales person', 'salesperson', 'rep']);
    const cCustomer = findCol(['customer name', 'customer', 'client']);
    const cLocation = findCol(['location', 'city']);
    const cState = findCol(['state']);
    const cQuotNo = findCol(['quot. no', 'quot no', 'quote no']);
    const cQuotDate = findCol(['quot. date', 'quot date', 'date']);
    const cProduct = findCol(['product', 'equipment', 'scope']);
    const cQty = findCol(['qty']);
    const cRate = findCol(['rate']);
    const cValue = findCol(['value']);
    const cExpectedPo = findCol(['expected po', 'expected']);
    const cContactPerson = findCol(['contact person', 'contact name']);
    const cContactNo = findCol(['contact no', 'phone', 'mobile']);
    const cMailId = findCol(['mail', 'email']);
    const cStatus = findCol(['status (06', 'current status', 'status']);
    const cPoExpectedBy = findCol(['po expected by', 'expected by']);
    const cRemarks = findCol(['remarks', 'note']);

    const allUsers = await prisma.user.findMany({ where: { isActive: true } });
    const defaultMatchedUser = defaultAssignedUserId
      ? allUsers.find(u => u.id === String(defaultAssignedUserId)) || null
      : null;
    const resolveImportUser = (sp: string, usedDefault: boolean) => {
      if (usedDefault && defaultMatchedUser) return defaultMatchedUser;
      const clean = (sp || '').trim().toLowerCase();
      if (!clean) return defaultMatchedUser;
      if (defaultMatchedUser && clean === defaultMatchedUser.name.toLowerCase()) {
        return defaultMatchedUser;
      }
      return allUsers.find(u =>
        u.name.toLowerCase() === clean ||
        (clean === 'avp' && (u.designation?.toLowerCase().includes('avp') || u.name.toLowerCase().includes('akshay'))) ||
        u.name.toLowerCase().startsWith(clean)
      ) || null;
    };

    let importedCount = 0;
    let lastSalesPerson = defaultSalesPerson;
    let lastCustomerName = '';
    let lastLocation = 'Pune';
    let lastState = 'Maharashtra';

    for (let i = headerIdx + 1; i < rawLines.length; i++) {
      const line = rawLines[i];
      if (line.toLowerCase().includes('total') || line.startsWith(',,,,,,')) continue;

      const cols = parseCsvLine(line);
      const rawCustomer = cCustomer >= 0 ? cols[cCustomer] : '';
      const rawSales = cSalesPerson >= 0 ? cols[cSalesPerson] : '';
      const rawProduct = cProduct >= 0 ? cols[cProduct] : '';

      if (!rawCustomer && !rawProduct) continue;

      const customerName = rawCustomer || lastCustomerName;
      const salesPerson = rawSales || lastSalesPerson || defaultSalesPerson;
      const location = (cLocation >= 0 && cols[cLocation]) ? cols[cLocation] : lastLocation;
      const state = (cState >= 0 && cols[cState]) ? cols[cState] : lastState;

      if (rawCustomer) lastCustomerName = rawCustomer;
      if (rawSales) lastSalesPerson = rawSales;
      if (cLocation >= 0 && cols[cLocation]) lastLocation = cols[cLocation];
      if (cState >= 0 && cols[cState]) lastState = cols[cState];

      const product = rawProduct || 'Material Handling Equipment';
      const quotNo = cQuotNo >= 0 ? cols[cQuotNo] : '';
      const quotDate = cQuotDate >= 0 ? cols[cQuotDate] : '';
      const qtyStr = cQty >= 0 ? cols[cQty] : '1';
      const rateVal = cRate >= 0 ? Number(cols[cRate]?.replace(/[^0-9.]/g, '')) || 0 : 0;
      const val = cValue >= 0 ? Number(cols[cValue]?.replace(/[^0-9.]/g, '')) || 0 : 0;
      const expVal = cExpectedPo >= 0 ? Number(cols[cExpectedPo]?.replace(/[^0-9.]/g, '')) || val : val;
      const contactPerson = cContactPerson >= 0 ? cols[cContactPerson] : customerName;
      const contactNo = cContactNo >= 0 ? cols[cContactNo] : '';
      const mailId = cMailId >= 0 ? cols[cMailId] : '';
      const statusStr = cStatus >= 0 ? cols[cStatus] : 'Under Discussion';
      const poExpectedBy = cPoExpectedBy >= 0 ? cols[cPoExpectedBy] : '';
      const remarks = cRemarks >= 0 ? cols[cRemarks] : '';

      // Determine pipeline stage
      let pipelineStage = 'CONTACTED';
      const lowerStat = statusStr.toLowerCase();
      if (lowerStat.includes('received') || lowerStat.includes('order') || lowerStat.includes('won')) {
        pipelineStage = 'WON';
      } else if (lowerStat.includes('final price') || lowerStat.includes('po expected') || lowerStat.includes('submitted')) {
        pipelineStage = 'NEGOTIATING';
      } else if (quotNo) {
        pipelineStage = 'QUOTATION_SENT';
      } else if (lowerStat.includes('under discussion') || lowerStat.includes('under process')) {
        pipelineStage = 'CONTACTED';
      }

      // Check if lead with this customer and product already exists
      const existing = await prisma.lead.findFirst({
        where: {
          companyName: customerName,
          productName: product
        }
      });

      const matchedUser = resolveImportUser(salesPerson, !rawSales && salesPerson === defaultSalesPerson);
      const resolvedSalesName = matchedUser?.name || salesPerson;

      if (existing) {
        const updatedLead = await prisma.lead.update({
          where: { id: existing.id },
          data: {
            pipelineStage,
            assignedTo: resolvedSalesName,
            assignedUserId: matchedUser?.id || existing.assignedUserId,
            probableValue: val > 0 ? `₹${val.toLocaleString('en-IN')}` : existing.probableValue,
            expectedPoValue: expVal > 0 ? expVal : existing.expectedPoValue,
            expectedPoDate: poExpectedBy || existing.expectedPoDate,
            quotationRef: quotNo || existing.quotationRef,
            notes: remarks ? `${remarks} (Status: ${statusStr})` : existing.notes
          }
        });
        if (updatedLead.phone) {
          LeadWhatsAppSyncService.syncLeadToConversation(updatedLead).catch(() => { });
        }
      } else {
        const createdLead = await prisma.lead.create({
          data: {
            source: 'DIRECT_NETWORKING',
            leadType: 'DIRECT',
            inquiryDate: quotDate ? new Date(quotDate) : new Date(),
            buyerName: contactPerson || customerName,
            companyName: customerName,
            email: mailId || undefined,
            phone: contactNo || undefined,
            city: location,
            state,
            country: 'IN',
            productName: product,
            quantity: qtyStr,
            probableValue: val > 0 ? `₹${val.toLocaleString('en-IN')}` : undefined,
            expectedPoValue: expVal > 0 ? expVal : undefined,
            expectedPoDate: poExpectedBy || undefined,
            quotationRef: quotNo || undefined,
            pipelineStage,
            assignedTo: resolvedSalesName,
            assignedUserId: matchedUser?.id || undefined,
            referredBy: 'Salesman Direct Network',
            notes: remarks ? `${remarks} (Status: ${statusStr})` : `Discussion with ${contactPerson}`,
            followupType: 'MANUAL',
            followupStatus: 'PENDING',
            autoFollowupStopped: true
          }
        });
        if (createdLead.phone) {
          LeadWhatsAppSyncService.syncLeadToConversation(createdLead).catch(() => { });
        }
      }
      importedCount++;
    }

    return res.json({
      success: true,
      importedCount,
      message: `Successfully synchronized ${importedCount} opportunities into salesman statement and CRM leads!`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
router.patch('/:id/stage', async (req: Request, res: Response) => {
  try {
    const { stage, notes } = req.body;
    const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Lead not found' });

    const isUnderActiveDiscussion = [
      'CONTACTED',
      'QUALIFIED',
      'SPECS_QUALIFIED',
      'QUOTATION_DRAFT',
      'PENDING_MGR_APPROVAL',
      'PENDING_MGMT_APPROVAL',
      'QUOTATION_APPROVED',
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
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead || !lead.phone) return res.status(400).json({ error: 'Lead or phone number missing' });

    const assignedRep = await resolveLeadSalesRep(lead);
    const result = (message && String(message).trim())
      ? await WhatsAppService.sendCustomMessage({
        toPhone: lead.phone,
        message: String(message)
      })
      : await WhatsAppService.sendInstantIntroductoryWhatsApp({
        toPhone: lead.phone,
        buyerName: lead.buyerName,
        productName: lead.productName,
        source: lead.source,
        companyName: lead.companyName || undefined,
        email: lead.email || undefined,
        assignedSalesPerson: assignedRep
      });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'WHATSAPP_SENT',
        summary: `Custom WhatsApp message sent to ${lead.phone} (Sales: ${assignedRep?.name || lead.assignedTo || 'Sales Team'})`,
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
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead || (!lead.email && !lead.maskedEmail)) {
      return res.status(400).json({ error: 'Lead or email missing' });
    }

    const assignedRep = await resolveLeadSalesRep(lead);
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
      customHtml: body || undefined,
      assignedSalesPerson: assignedRep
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

// POST send Company Introduction Letter & 2026 Catalogs Email
router.post('/:id/send-introduction-email', async (req: Request, res: Response) => {
  try {
    const { customSubject, customMessage } = req.body || {};
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead || (!lead.email && !lead.maskedEmail)) {
      return res.status(400).json({ error: 'Lead or recipient email missing' });
    }

    const assignedRep = await resolveLeadSalesRep(lead);
    const recipient = lead.email || lead.maskedEmail || '';
    const threadState = EmailThreadService.extractFromLead(lead);
    const resolvedSubject = customSubject || (threadState.rootSubject ? EmailThreadService.formatReplySubject(threadState.rootSubject) : undefined);

    const result = await EmailService.sendCompanyProfileAndCatalogEmail({
      leadId: lead.id,
      to: recipient,
      buyerName: lead.buyerName,
      companyName: lead.companyName || undefined,
      assignedSalesPerson: assignedRep,
      customSubject: resolvedSubject,
      customMessage: customMessage || undefined,
      inReplyTo: threadState.lastMessageId,
      references: threadState.references.length > 0 ? threadState.references.join(' ') : threadState.lastMessageId
    });

    const isSimulated = result.status === 'SIMULATED';
    if (!isSimulated) {
      await EmailThreadService.recordMessageInThread({
        leadId: lead.id,
        messageId: result.messageId,
        subject: result.subject || resolvedSubject,
        direction: 'OUTBOUND'
      });
    }
    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'EMAIL_SENT',
        summary: isSimulated
          ? `🛡️ [Simulated] Company Profile & Catalog to ${recipient} (Safe Review Mode)`
          : `Sent Official Company Profile & 2026 Catalogs to ${recipient}`,
        content: result.bodySnippet,
        metadataJson: JSON.stringify(result)
      }
    });

    // Advance lead's pipeline stage if it's currently NEW
    if (lead.pipelineStage === 'NEW') {
      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          pipelineStage: 'CONTACTED',
          autoReplyEmailSent: !isSimulated,
          autoReplyEmailSentAt: !isSimulated ? new Date() : null,
          autoReplyEmailStatus: result.status
        }
      });
    }

    return res.json({
      success: true,
      message: isSimulated
        ? `🛡️ [Safe Review Mode Active] Company Introduction Email draft prepared for ${recipient}. No real email sent.`
        : `Official Company Profile, Introduction Letter & Catalogs dispatched to ${recipient}!`,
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

// GET dynamically generated First Response package for a specific lead
router.get('/:id/first-response', async (req: Request, res: Response) => {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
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
      } catch (e) { }
    }

    const assignedRep = await resolveLeadSalesRep(lead);

    // Always generate fresh with the assigned sales engineer's contact details, mobile, and verified equipment specs
    const firstResponsePackage = FirstResponseService.generateFirstResponsePackage({
      ...lead,
      originalMessageId,
      originalSubject
    }, assignedRep);

    return res.json({
      lead,
      firstResponse: firstResponsePackage
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send reviewed First Response Email (blocked automatically once lead moves past NEW stage unless forceResend is requested)
router.post('/:id/send-first-email', async (req: Request, res: Response) => {
  try {
    const { customSubject, customHtml, forceResend, recipientEmail } = req.body;
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead || (!lead.email && !lead.maskedEmail && !recipientEmail)) {
      return res.status(400).json({ error: 'Lead email not found' });
    }
    if (!forceResend && lead.pipelineStage && lead.pipelineStage !== 'NEW') {
      return res.status(400).json({
        error: `First email is stopped because lead stage is already "${lead.pipelineStage}" (discussion already started). Use forceResend to resend manually.`,
        firstEmailBlockedByStage: true,
        pipelineStage: lead.pipelineStage
      });
    }

    let originalMessageId: string | undefined;
    let originalSubject: string | undefined;
    if (lead.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(lead.buyerDetailsJson);
        originalMessageId = parsed.messageId;
        originalSubject = parsed.originalSubject || parsed.subject;
      } catch (e) { }
    }

    const assignedRep = await resolveLeadSalesRep(lead);

    const recipient = recipientEmail || lead.email || lead.maskedEmail || '';
    const generated = FirstResponseService.generateFirstResponsePackage({
      ...lead,
      originalMessageId,
      originalSubject
    }, assignedRep);
    const subject = customSubject || generated.emailSubject;

    const threadState = EmailThreadService.extractFromLead(lead);
    const effectiveInReplyTo = threadState.lastMessageId || originalMessageId;
    const effectiveReferences = threadState.references.length > 0
      ? threadState.references.join(' ')
      : effectiveInReplyTo;
    const lockedSubject = customSubject || (threadState.rootSubject ? EmailThreadService.formatReplySubject(threadState.rootSubject, generated.emailSubject) : undefined);

    const result = await EmailService.sendInstantIntroductoryEmail({
      to: recipient,
      buyerName: lead.buyerName,
      productName: lead.productName,
      source: lead.source,
      companyName: lead.companyName || undefined,
      city: lead.city || undefined,
      state: lead.state || undefined,
      quantity: lead.quantity || undefined,
      specsSummary: generated.categoryLabel,
      rawEmailBody: lead.rawEmailBody || undefined,
      inquiryDate: lead.inquiryDate || undefined,
      buyerDetailsJson: lead.buyerDetailsJson || undefined,
      originalSubject: originalSubject || undefined,
      originalMessageId: effectiveInReplyTo || undefined,
      references: effectiveReferences || undefined,
      customSubject: lockedSubject,
      customHtml: customHtml || undefined,
      assignedSalesPerson: assignedRep
    });

    const isSimulated = result.status === 'SIMULATED';
    const nextStage = (!isSimulated && lead.pipelineStage === 'NEW') ? 'EMAIL_SENT' : lead.pipelineStage;

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        pipelineStage: nextStage,
        autoReplyEmailSent: true,
        autoReplyEmailSentAt: new Date(),
        autoReplyEmailStatus: result.status || 'SENT'
      }
    });

    if (!isSimulated) {
      await EmailThreadService.recordMessageInThread({
        leadId: lead.id,
        messageId: result.messageId,
        subject: result.subject || subject,
        direction: 'OUTBOUND'
      });
    }

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'EMAIL_SENT',
        summary: forceResend
          ? `🔄 Technical Specs & Questionnaire Resent to ${recipient} (Buyer Request During Call)`
          : `⚡ 1st Technical Specs & Questionnaire Auto-Dispatched`,
        content: result.bodySnippet || `Dispatched technical specifications email to ${recipient}`,
        authorName: assignedRep?.name || 'Sales Desk',
        authorRole: 'USER'
      }
    });

    return res.json({
      ok: true,
      message: forceResend
        ? `✅ Technical Specifications successfully resent to ${recipient}!`
        : `Email dispatched to ${recipient}`,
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
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead || !lead.phone) {
      return res.status(400).json({ error: 'Lead phone not found' });
    }

    const assignedRep = await resolveLeadSalesRep(lead);

    const generated = FirstResponseService.generateFirstResponsePackage(lead, assignedRep);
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
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    const assignedRep = await resolveLeadSalesRep(lead);
    const repName = assignedRep?.name || (lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team' ? lead.assignedTo : 'Yogesh Patil');
    const repDesignation = assignedRep?.designation || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = assignedRep?.whatsappPhone || assignedRep?.phone || '+91-7030914657';
    const repEmail = assignedRep?.email || 'marketing@aguatech.in';
    const primaryPhone = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914657';
    const fromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const ccEmail = `marketing@aguatech.in${repEmail !== 'marketing@aguatech.in' ? `, ${repEmail}` : ''}`;
    const subject = `Introduction & 2026 Material Handling Portfolio: Aguatech Engineers Pvt. Ltd. (Authorised Dealer: Dingli & Stakon)`;

    return res.json({
      lead,
      preview: {
        from: `"${repName} | Aguatech Engineers" <${fromEmail}>`,
        to: lead.email || lead.maskedEmail,
        cc: ccEmail,
        subject,
        repName,
        repDesignation,
        repEmail,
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
      include: { assignedUser: { select: UserService.PUBLIC_USER_SELECT } }
    });
    if (!lead || (!lead.email && !lead.maskedEmail)) {
      return res.status(400).json({ error: 'Lead email not found or masked' });
    }

    const assignedRep = await resolveLeadSalesRep(lead);
    const recipient = lead.email || lead.maskedEmail || '';

    let originalMessageId: string | undefined;
    let originalSubject: string | undefined;
    if (lead.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(lead.buyerDetailsJson);
        originalMessageId = parsed.messageId;
        originalSubject = parsed.originalSubject || parsed.subject;
      } catch (e) { }
    }

    const result = await EmailService.sendReEngagementEmail({
      leadId: lead.id,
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
      assignedSalesPerson: assignedRep
    });

    const isSimulated = result.status === 'SIMULATED';
    const nextStage = (!isSimulated && lead.pipelineStage === 'NEW') ? 'EMAIL_SENT' : lead.pipelineStage;

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        pipelineStage: nextStage,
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
    const { targetUserId, internalNotes, reassignedByUserId, reassignedByName, reassignedByRole } = req.body;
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
      reassignedByUserId,
      reassignedByName,
      reassignedByRole
    });

    return res.json(result);
  } catch (err: any) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message });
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

// POST /api/leads/validate-email - Verify an email address (Syntax, MX records, typo fix)
router.post('/validate-email', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ ok: false, error: 'Email is required' });
    const result = await EmailValidatorService.validateEmail(email);
    return res.json({ ok: true, result });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
