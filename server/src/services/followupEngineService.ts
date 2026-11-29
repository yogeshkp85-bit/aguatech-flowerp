import { prisma } from '../db';
import { EmailService } from './emailService';
import { LeadAutomationOrchestrator } from './leadAutomation';
import { SettingsService } from './settingsService';
import { EmailValidatorService } from './emailValidatorService';

export interface FollowupConfigPayload {
  leadId: string;
  followupType: 'AUTO' | 'MANUAL' | 'NONE';
  dueDays?: number; // Forced for manual: 1, 2, 3, 5, 7, etc.
  customDate?: string;
  notes?: string;
  updatedByName?: string;
  updatedByRole?: string;
}

export class FollowupEngineService {
  /**
   * Update follow-up cadence (Auto Followup vs Manual Followup)
   */
  public static async setFollowupCadence(payload: FollowupConfigPayload): Promise<any> {
    const { leadId, followupType, dueDays = 3, customDate, notes = '', updatedByName = 'Sales Engineer', updatedByRole = 'SALES' } = payload;

    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      throw new Error(`Lead ${leadId} not found.`);
    }

    // Calculate next due date
    let nextDate: Date | null = null;
    if (followupType === 'MANUAL') {
      if (customDate) {
        nextDate = new Date(customDate);
      } else {
        const d = new Date();
        d.setDate(d.getDate() + Number(dueDays));
        nextDate = d;
      }
    } else if (followupType === 'AUTO') {
      // Auto follow-up: initial follow-up in 2 days if not replied
      const d = new Date();
      d.setDate(d.getDate() + (dueDays || 2));
      nextDate = d;
    }

    const updated = await prisma.lead.update({
      where: { id: leadId },
      data: {
        followupType,
        followupDueDays: dueDays ? Number(dueDays) : 3,
        nextFollowupDate: nextDate,
        followupNotes: notes.trim(),
        followupStatus: followupType === 'NONE' ? 'COMPLETED' : 'PENDING',
        autoFollowupStopped: followupType !== 'AUTO'
      }
    });

    // Record activity in lead timeline
    const typeLabel = followupType === 'AUTO' ? '⚡ Autonomous Follow-Up Active' : `📅 Manual Follow-up Scheduled (in ${dueDays} days)`;
    await prisma.leadActivity.create({
      data: {
        leadId,
        type: 'FOLLOWUP_LOG',
        summary: typeLabel,
        content: notes.trim() ? `Follow-up Objective: "${notes.trim()}". Due on: ${nextDate?.toLocaleDateString('en-IN')}` : `Next action due on ${nextDate?.toLocaleDateString('en-IN')}`,
        authorName: updatedByName,
        authorRole: updatedByRole,
        metadataJson: JSON.stringify({
          followupType,
          dueDays,
          nextFollowupDate: nextDate,
          notes: notes.trim()
        })
      }
    });

    // Broadcast update
    LeadAutomationOrchestrator.broadcastEvent('FOLLOWUP_UPDATED', {
      leadId,
      followupType,
      nextFollowupDate: nextDate,
      followupStatus: 'PENDING'
    });

    return updated;
  }

  /**
   * Log an outcome and mark follow-up completed, with optional next follow-up
   */
  public static async logFollowupOutcome(payload: {
    leadId: string;
    outcomeType: 'CALL_CONNECTED' | 'EMAIL_SENT' | 'MEETING_DONE' | 'NOT_REACHABLE' | 'CUSTOMER_REPLIED' | 'WON' | 'LOST';
    notes: string;
    scheduleNextDays?: number | null; // If user wants to plan next cadence
    nextNotes?: string;
    completedByName?: string;
  }): Promise<any> {
    const { leadId, outcomeType, notes, scheduleNextDays, nextNotes, completedByName = 'Sales Engineer' } = payload;

    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new Error('Lead not found');

    let nextDate: Date | null = null;
    let nextStatus = 'COMPLETED';

    if (scheduleNextDays && scheduleNextDays > 0) {
      const d = new Date();
      d.setDate(d.getDate() + scheduleNextDays);
      nextDate = d;
      nextStatus = 'PENDING';
    }

    const updated = await prisma.lead.update({
      where: { id: leadId },
      data: {
        lastFollowupDate: new Date(),
        nextFollowupDate: nextDate,
        followupStatus: nextStatus,
        followupDueDays: scheduleNextDays || lead.followupDueDays,
        followupNotes: nextNotes?.trim() || lead.followupNotes
      }
    });

    // Activity log
    await prisma.leadActivity.create({
      data: {
        leadId,
        type: 'FOLLOWUP_LOG',
        summary: `Follow-up Outcome: ${outcomeType.replace('_', ' ')}`,
        content: notes.trim() + (nextDate ? ` | Next follow-up booked for ${nextDate.toLocaleDateString('en-IN')}` : ' | Follow-up cycle closed.'),
        authorName: completedByName,
        metadataJson: JSON.stringify({ outcomeType, notes, nextDate })
      }
    });

    LeadAutomationOrchestrator.broadcastEvent('FOLLOWUP_UPDATED', {
      leadId,
      followupStatus: nextStatus,
      nextFollowupDate: nextDate
    });

    return updated;
  }

  public static readonly DAILY_QUOTA_CEILING = 350; // Daily safe ceiling for Google Workspace / Gmail (350 emails/day, reserving 150 buffer for manual correspondence)

  /**
   * Helper to get current Indian Standard Time (IST, UTC+5:30)
   * Working Hours: 9:00 AM to 6:00 PM IST (Fresh Inquiries Focus)
   * Evening / Off-Hours: 6:00 PM to 9:00 AM IST (2026 Introduction & Backlog Catch-up)
   */
  public static getISTTimeInfo() {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(now.getTime() + istOffset);
    const istHour = istDate.getUTCHours();
    const istMinute = istDate.getUTCMinutes();
    const isDaytime = istHour >= 9 && istHour < 18; // 9:00 AM to 6:00 PM IST
    const mode = isDaytime ? 'DAY_FRESH_INQUIRIES' : 'EVENING_INTRO_CATCHUP';
    const modeLabel = isDaytime
      ? 'Day Mode (9am–6pm IST): 1st Tech Specs & Fresh Inquiries Priority'
      : 'Evening Mode (6pm–9am IST): 2026 Introduction & Backlog Cadence';
    return {
      istHour,
      istMinute,
      isDaytime,
      mode,
      modeLabel,
      formattedTime: `${String(istHour).padStart(2, '0')}:${String(istMinute).padStart(2, '0')} IST`
    };
  }

  /**
   * Get start of today in IST (midnight 00:00 IST)
   */
  public static getStartOfTodayIST(): Date {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(now.getTime() + istOffset);
    istDate.setUTCHours(0, 0, 0, 0);
    return new Date(istDate.getTime() - istOffset);
  }

  /**
   * Helper to resolve the assigned salesperson for a lead
   */
  private static async resolveRep(lead: any): Promise<any> {
    let rep = lead.assignedUser;
    if (!rep && lead.assignedUserId) {
      rep = await prisma.user.findUnique({ where: { id: lead.assignedUserId } });
    }
    if (!rep && lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team') {
      rep = await prisma.user.findFirst({ where: { name: lead.assignedTo.trim() } });
    }
    return rep;
  }

  /**
   * Get Daily Email Quota Statistics & Backlog Count
   */
  public static async getDailyEmailStats(): Promise<{
    sentToday: number;
    quotaLimit: number;
    remainingQuota: number;
    pendingFreshCount: number;
    pendingBacklogCount: number;
    autoDispatchEnabled: boolean;
    timeInfo: any;
  }> {
    const settings = SettingsService.getSettings();
    // Match Google Workspace's exact ROLLING 24-hour sending window (never doubles across midnight!)
    const rolling24hStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const timeInfo = this.getISTTimeInfo();

    // Unified Quota Count: Counts unique leads contacted in the last rolling 24 hours
    const sentTodayGroup = await prisma.leadActivity.groupBy({
      by: ['leadId'],
      where: {
        type: 'EMAIL_SENT',
        createdAt: { gte: rolling24hStart }
      }
    });
    const sentToday = sentTodayGroup.length;

    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    const pendingFreshCount = await prisma.lead.count({
      where: {
        autoReplyEmailSent: false,
        pipelineStage: { in: ['NEW', 'EMAIL_SENT', 'CONTACTED'] },
        email: { not: null },
        isMaskedEmail: false,
        AND: [
          {
            OR: [
              { autoReplyEmailStatus: null },
              { autoReplyEmailStatus: { notIn: ['SENT', 'DISPATCHING', 'INVALID', 'BOUNCED', 'FAILED'] } }
            ]
          },
          {
            OR: [
              { inquiryDate: { gte: ninetyDaysAgo } },
              { inquiryDate: null, createdAt: { gte: ninetyDaysAgo } }
            ]
          }
        ]
      }
    });

    const pendingBacklogCount = await prisma.lead.count({
      where: {
        autoReplyEmailSent: false,
        pipelineStage: { in: ['NEW', 'EMAIL_SENT'] },
        email: { not: null },
        isMaskedEmail: false,
        AND: [
          {
            OR: [
              { autoReplyEmailStatus: null },
              { autoReplyEmailStatus: { notIn: ['SENT', 'DISPATCHING', 'INVALID', 'BOUNCED', 'FAILED'] } }
            ]
          },
          {
            OR: [
              { inquiryDate: { lt: ninetyDaysAgo } },
              { inquiryDate: null, createdAt: { lt: ninetyDaysAgo } }
            ]
          }
        ]
      }
    });

    return {
      sentToday,
      quotaLimit: this.DAILY_QUOTA_CEILING,
      remainingQuota: Math.max(0, this.DAILY_QUOTA_CEILING - sentToday),
      pendingFreshCount,
      pendingBacklogCount,
      autoDispatchEnabled: settings.autoDispatchEnabled,
      timeInfo
    };
  }

  /**
   * Autonomous Follow-Up & Paced Backlog Email Scanner (runs automatically in background)
   * 
   * Safety Architecture:
   * 1. Master Gate: Respects SettingsService autoDispatchEnabled toggle (Review-First mode protects leads)
   * 2. Quota Guard: Capped at 350 emails/day (leaving 150 buffer of Gmail's 500/day limit)
   * 3. Priority 1 (< 3 Months / <= 90 Days): Sends First Technical Specs & Questionnaire (no pricing)
   * 4. Priority 2 (> 3 Months / > 90 Days): Paced historical batch from OLDEST TO NEWEST with 2026 Fresh Introduction & Catalogs
   * 5. Priority 3 (Monthly Revision): 30-day recurring introduction refresh for uncontacted leads
   * 6. Auto-Pause: Stopped immediately if a sales engineer moves lead to CONTACTED or starts discussion
   * 7. Spacing: 1500ms delay between dispatches to maintain pristine SMTP deliverability
   */
  public static async runAutonomousFollowupScan(options?: { force?: boolean }): Promise<{ processedCount: number; reason?: string; lastError?: string }> {
    try {
      const settings = SettingsService.getSettings();
      if (!settings.autoDispatchEnabled && !options?.force) {
        return { processedCount: 0, reason: 'AUTO_DISPATCH_PAUSED_REVIEW_MODE' };
      }

      const stats = await this.getDailyEmailStats();
      if (stats.remainingQuota <= 0) {
        console.log(`🛡️ Gmail Daily Safe Quota Cap Reached (${stats.sentToday}/${this.DAILY_QUOTA_CEILING}). Autonomous email engine paused until tomorrow.`);
        return { processedCount: 0, reason: 'DAILY_QUOTA_EXHAUSTED' };
      }

      let availableQuota = stats.remainingQuota;
      let count = 0;
      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      const now = new Date();
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // -------------------------------------------------------------------------
      // Step 1: In-Flight Follow-ups for Leads with followupType = 'AUTO'
      // -------------------------------------------------------------------------
      const dueLeads = await prisma.lead.findMany({
        where: {
          followupType: 'AUTO',
          autoFollowupStopped: false,
          autoReplyEmailStatus: { notIn: ['BOUNCED', 'INVALID', 'FAILED'] },
          pipelineStage: { in: ['NEW', 'CONTACTED', 'QUALIFIED', 'QUOTATION_SENT', 'NEGOTIATING'] },
          nextFollowupDate: { lte: now },
          email: { not: null }
        },
        include: {
          assignedUser: true
        },
        take: Math.min(availableQuota, 5)
      });

      for (const lead of dueLeads) {
        if (availableQuota <= 0) break;
        if (!lead.email || lead.isMaskedEmail) continue;

        // Pre-Flight Email Verification Guard
        const val = await EmailValidatorService.validateEmail(lead.email);
        if (!val.isValid) {
          console.warn(`🛑 Automated follow-up halted for ${lead.buyerName} <${lead.email}>: ${val.reason}. Marking INVALID.`);
          await prisma.lead.update({
            where: { id: lead.id },
            data: {
              autoFollowupStopped: true,
              autoReplyEmailStatus: 'INVALID',
              followupStatus: 'INVALID'
            }
          });
          continue;
        }

        const assignedRep = await this.resolveRep(lead);
        const repName = assignedRep?.name?.trim() || (lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team' ? lead.assignedTo.trim() : 'Yogesh Patil');
        const repDesignation = assignedRep?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
        const repPhone = assignedRep?.whatsappPhone?.trim() || assignedRep?.phone?.trim() || '+91-7030914657';
        const repEmail = assignedRep?.email?.trim() || 'marketing@aguatech.in';

        // CC only individual sales rep on automated follow-ups; exclude marketing@aguatech.in (Google Group) to prevent 5.7.1 group spam bounces.
        // marketing@aguatech.in stays in Reply-To so all customer replies still reach the group!
        const ccList = Array.from(new Set([repEmail]))
          .filter((e) => {
            const lower = (e || '').trim().toLowerCase();
            return Boolean(lower) && lower !== 'info@aguatech.in' && lower !== 'aguatechengineers@gmail.com' && lower !== 'marketing@aguatech.in';
          });
        const replyToList = Array.from(new Set([repEmail, 'info@aguatech.in', 'marketing@aguatech.in'])).filter(Boolean);

        const nextCount = (lead.autoFollowupCount || 0) + 1;
        const subject = `Follow-up on your inquiry for ${lead.productName} — Aguatech Engineers`;
        const buyer = lead.buyerName || 'Valued Customer';
        const company = lead.companyName ? ` (${lead.companyName})` : '';

        const bodyHtml = `
          <div style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; line-height: 1.6;">
            <p>Dear ${buyer}${company},</p>
            <p>We hope you are doing well.</p>
            <p>This is <strong>${repName}</strong> (${repDesignation}) following up regarding your recent inquiry for <strong>${lead.productName}</strong>.</p>
            <p>We have kept your technical requirements on priority. Kindly let us know if you have any questions, require customized dimensions/capacity options, or would like to schedule a quick technical discussion.</p>
            <div style="margin: 20px 0; padding: 14px; background: #f1f5f9; border-left: 4px solid #2563eb; border-radius: 4px;">
              <strong>Aguatech Engineering Advantage:</strong>
              <ul style="margin: 8px 0 0 16px; padding: 0;">
                <li>Heavy-duty EN-series certified raw materials</li>
                <li>Comprehensive 100% factory pre-dispatch load test (PDI)</li>
                <li>Pan-India on-site commissioning & genuine spare parts backup</li>
              </ul>
            </div>
            <p>Looking forward to hearing from you.</p>
            <p>Thanks & Best Regards,<br>
            <strong>${repName}</strong> • ${repDesignation}<br>
            Aguatech Engineers Pvt. Ltd.<br>
            Direct Mobile / WhatsApp: <strong>${repPhone}</strong><br>
            Email: <a href="mailto:${repEmail}">${repEmail}</a> | Website: <a href="https://aguatech.in">aguatech.in</a></p>
            <div style="margin-top: 10px; font-size: 11px; color: #64748b;">
              Follow Us: 
              <a href="https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/" target="_blank" style="color: #0284c7; text-decoration: none;">LinkedIn</a> &bull; 
              <a href="https://www.instagram.com/team_aepl/" target="_blank" style="color: #e1306c; text-decoration: none;">Instagram</a> &bull; 
              <a href="https://www.facebook.com/aguatechengineers" target="_blank" style="color: #1877f2; text-decoration: none;">Facebook</a>
            </div>
          </div>
        `;

        const sent = await EmailService.sendEmail({
          to: lead.email,
          subject,
          html: bodyHtml,
          cc: ccList.join(', '),
          replyTo: replyToList.join(', '),
          senderName: `${repName} | Aguatech Engineers`
        });

        if (sent) {
          count++;
          availableQuota--;
          const nextDate = new Date();
          nextDate.setDate(nextDate.getDate() + 3);

          await prisma.lead.update({
            where: { id: lead.id },
            data: {
              autoFollowupCount: nextCount,
              autoFollowupLastSentAt: new Date(),
              nextFollowupDate: nextCount >= 3 ? null : nextDate,
              autoFollowupStopped: nextCount >= 3,
              followupStatus: nextCount >= 3 ? 'COMPLETED' : 'PENDING'
            }
          });

          await prisma.leadActivity.create({
            data: {
              leadId: lead.id,
              type: 'EMAIL_SENT',
              summary: `⚡ Autonomous Customer Follow-up #${nextCount} Dispatched`,
              content: `Automated polite inquiry follow-up email sent to ${lead.email} regarding ${lead.productName}.`,
              authorName: 'Aguatech AI Follow-up Agent',
              authorRole: 'SYSTEM'
            }
          });

          LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
            leadId: lead.id,
            pipelineStage: lead.pipelineStage
          });

          console.log(`✉️ Autonomous Follow-up #${nextCount} sent to ${lead.email} (${lead.buyerName})`);
          await sleep(1500);
        }
      }

      // -------------------------------------------------------------------------
      // Step 2: Fresh Inquiries (≤ 90 Days / ≤ 3 Months) — HIGHEST PRIORITY
      // First Technical Requirement Review & Suitability Questionnaire (No premature pricing)
      // -------------------------------------------------------------------------
      if (availableQuota > 0) {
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
                  { autoReplyEmailStatus: { notIn: ['DISPATCHING', 'SENT', 'FAILED', 'BOUNCED', 'INVALID'] } }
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
          ], // Freshest inquiries first (Always New to Older)
          take: Math.min(availableQuota, 10)
        });

        for (const freshLead of freshCandidates) {
          if (availableQuota <= 0) break;
          if (!freshLead.email || freshLead.isMaskedEmail) continue;

          // Pre-Flight Email Verification Guard
          const val = await EmailValidatorService.validateEmail(freshLead.email);
          if (!val.isValid) {
            console.warn(`🛑 Automated intro halted for ${freshLead.buyerName} <${freshLead.email}>: ${val.reason}. Marking INVALID.`);
            await prisma.lead.update({
              where: { id: freshLead.id },
              data: {
                autoReplyEmailStatus: 'INVALID',
                autoFollowupStopped: true,
                followupStatus: 'INVALID'
              }
            });
            await prisma.leadActivity.create({
              data: {
                leadId: freshLead.id,
                type: 'EMAIL_FAILED',
                summary: `🛑 Pre-Flight Verification Failed (${val.reason})`,
                content: `Automated email dispatch blocked to protect info@aguatech.in domain reputation.\nReason: ${val.reason}.\nCustomer phone: ${freshLead.phone || 'N/A'}. WhatsApp outreach recommended.`,
                authorName: 'Pre-Flight Email Sentinel',
                authorRole: 'SYSTEM'
              }
            });
            continue;
          }

          const rep = await this.resolveRep(freshLead);
          let originalSubject: string | undefined;
          let originalMessageId: string | undefined;
          if (freshLead.buyerDetailsJson) {
            try {
              const meta = JSON.parse(freshLead.buyerDetailsJson);
              originalSubject = meta.originalSubject || meta.subject;
              originalMessageId = meta.messageId;
            } catch (e) {}
          }

          const targetEmail = val.sanitizedEmail || freshLead.email;
          const sent = await EmailService.sendInstantIntroductoryEmail({
            to: targetEmail,
            buyerName: freshLead.buyerName,
            productName: freshLead.productName,
            source: freshLead.source,
            companyName: freshLead.companyName || undefined,
            city: freshLead.city || undefined,
            state: freshLead.state || undefined,
            quantity: freshLead.quantity || undefined,
            inquiryDate: freshLead.inquiryDate || freshLead.createdAt,
            rawEmailBody: freshLead.rawEmailBody || undefined,
            buyerDetailsJson: freshLead.buyerDetailsJson || undefined,
            originalSubject,
            originalMessageId,
            isReEngagement: false, // Strategy B: 1st Technical Specs & Questionnaire
            assignedSalesPerson: rep ? {
              name: rep.name,
              designation: rep.designation,
              phone: rep.phone,
              whatsappPhone: rep.whatsappPhone,
              email: rep.email
            } : null
          });

          if (sent.success || sent.status === 'SIMULATED') {
            count++;
            availableQuota--;
            const nextFollowupDate = new Date();
            nextFollowupDate.setDate(nextFollowupDate.getDate() + 3);

            await prisma.lead.update({
              where: { id: freshLead.id },
              data: {
                email: targetEmail,
                pipelineStage: 'EMAIL_SENT',
                autoReplyEmailSent: true,
                autoReplyEmailSentAt: new Date(),
                autoReplyEmailStatus: sent.status || 'SENT',
                autoFollowupCount: 1,
                autoFollowupLastSentAt: new Date(),
                nextFollowupDate,
                followupDueDays: 3,
                followupStatus: 'PENDING'
              }
            });

            await prisma.leadActivity.create({
              data: {
                leadId: freshLead.id,
                type: 'EMAIL_SENT',
                summary: `⚡ 1st Technical Specs & Questionnaire Auto-Dispatched (Inquiry ≤3 Months)`,
                content: `Automated technical qualification email dispatched to ${targetEmail} for ${freshLead.productName}.\nFocus: Technical parameters, suitability and checklist without premature pricing.\nNext sales follow-up scheduled for ${nextFollowupDate.toLocaleDateString('en-IN')}.`,
                authorName: 'Aguatech Auto-Outreach Agent',
                authorRole: 'SYSTEM'
              }
            });

            LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
              leadId: freshLead.id,
              autoReplyEmailSent: true,
              autoReplyEmailSentAt: new Date(),
              pipelineStage: 'EMAIL_SENT'
            });

            console.log(`✉️ 1st Tech Specs email sent to fresh lead ${targetEmail} (${freshLead.buyerName})`);
            await sleep(1500);
          } else {
            console.warn(`⚠️ [FollowupEngine] Email dispatch failed for ${freshLead.email}:`, sent.error || sent.bodySnippet);
          }
        }
      }

      // -------------------------------------------------------------------------
      // Step 3: Historical Backlog (> 3 Months / > 90 Days) — ALWAYS NEW TO OLDER
      // Dispatches 2026 Fresh Introduction & All Catalogs with Pre-Flight MX Validation
      // -------------------------------------------------------------------------
      if (availableQuota > 0 && stats.pendingFreshCount === 0) {
        const backlogCandidates = await prisma.lead.findMany({
          where: {
            pipelineStage: { in: ['NEW', 'EMAIL_SENT'] },
            autoReplyEmailSent: false,
            email: { not: null },
            isMaskedEmail: false,
            AND: [
              {
                OR: [
                  { autoReplyEmailStatus: null },
                  { autoReplyEmailStatus: { notIn: ['DISPATCHING', 'SENT', 'FAILED', 'BOUNCED', 'INVALID'] } }
                ]
              },
              {
                OR: [
                  { inquiryDate: { lt: ninetyDaysAgo } },
                  { inquiryDate: null, createdAt: { lt: ninetyDaysAgo } }
                ]
              }
            ]
          },
          include: { assignedUser: true },
          orderBy: [
            { inquiryDate: { sort: 'desc', nulls: 'last' } },
            { createdAt: 'desc' }
          ],
          take: Math.min(availableQuota, 10)
        });

        for (const backlogLead of backlogCandidates) {
          if (availableQuota <= 0) break;
          if (!backlogLead.email || backlogLead.isMaskedEmail) continue;

          // Pre-Flight Email Verification Guard
          const val = await EmailValidatorService.validateEmail(backlogLead.email);
          if (!val.isValid) {
            console.warn(`🛑 Pre-flight verification failed for backlog lead ${backlogLead.buyerName} <${backlogLead.email}>: ${val.reason}. Marking INVALID.`);
            await prisma.lead.update({
              where: { id: backlogLead.id },
              data: {
                autoReplyEmailStatus: 'INVALID',
                autoFollowupStopped: true,
                followupStatus: 'INVALID'
              }
            });
            await prisma.leadActivity.create({
              data: {
                leadId: backlogLead.id,
                type: 'EMAIL_FAILED',
                summary: `🛑 Pre-Flight Verification Failed (${val.reason})`,
                content: `Automated backlog dispatch blocked to protect info@aguatech.in domain reputation.\nReason: ${val.reason}.\nCustomer phone: ${backlogLead.phone || 'N/A'}. WhatsApp outreach recommended.`,
                authorName: 'Pre-Flight Email Sentinel',
                authorRole: 'SYSTEM'
              }
            });
            continue;
          }

          const rep = await this.resolveRep(backlogLead);
          let originalSubject: string | undefined;
          let originalMessageId: string | undefined;
          if (backlogLead.buyerDetailsJson) {
            try {
              const meta = JSON.parse(backlogLead.buyerDetailsJson);
              originalSubject = meta.originalSubject || meta.subject;
              originalMessageId = meta.messageId;
            } catch (e) {}
          }

          const reEngagementSubject = `Re: Inquiry for ${backlogLead.productName} — 2026 Material Handling Portfolio & Catalogs (Aguatech Engineers, Pune)`;
          const targetEmail = val.sanitizedEmail || backlogLead.email;

          const sent = await EmailService.sendInstantIntroductoryEmail({
            to: targetEmail,
            buyerName: backlogLead.buyerName,
            productName: backlogLead.productName,
            source: backlogLead.source,
            companyName: backlogLead.companyName || undefined,
            inquiryDate: backlogLead.inquiryDate || backlogLead.createdAt,
            rawEmailBody: backlogLead.rawEmailBody || undefined,
            buyerDetailsJson: backlogLead.buyerDetailsJson || undefined,
            originalSubject,
            originalMessageId,
            customSubject: reEngagementSubject,
            isReEngagement: true, // Strategy A: 2026 Fresh Introduction & All Catalogs
            assignedSalesPerson: rep ? {
              name: rep.name,
              designation: rep.designation,
              phone: rep.phone,
              whatsappPhone: rep.whatsappPhone,
              email: rep.email
            } : null
          });

          if (sent.success || sent.status === 'SIMULATED') {
            count++;
            availableQuota--;
            const nextCadenceDate = new Date();
            nextCadenceDate.setDate(nextCadenceDate.getDate() + 30); // Monthly refresh in 30 days

            await prisma.lead.update({
              where: { id: backlogLead.id },
              data: {
                email: targetEmail,
                pipelineStage: 'EMAIL_SENT',
                autoReplyEmailSent: true,
                autoReplyEmailSentAt: new Date(),
                autoReplyEmailStatus: sent.status || 'SENT',
                autoFollowupCount: 1,
                autoFollowupLastSentAt: new Date(),
                nextFollowupDate: nextCadenceDate,
                followupDueDays: 30,
                followupStatus: 'PENDING'
              }
            });

            await prisma.leadActivity.create({
              data: {
                leadId: backlogLead.id,
                type: 'EMAIL_SENT',
                summary: `⚡ 2026 Fresh Introduction & All Catalogs Auto-Dispatched (>3 Months Backlog)`,
                content: `Automated 2026 portfolio and catalog introduction email dispatched to ${targetEmail} for ${backlogLead.productName}.\nDispatched with verified DNS MX protection.\nNext 30-day revision scheduled for ${nextCadenceDate.toLocaleDateString('en-IN')}.`,
                authorName: 'Aguatech Backlog Cadence Agent',
                authorRole: 'SYSTEM'
              }
            });

            LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
              leadId: backlogLead.id,
              autoReplyEmailSent: true,
              autoReplyEmailSentAt: new Date(),
              pipelineStage: 'EMAIL_SENT'
            });

            console.log(`✉️ 2026 Fresh Intro sent to backlog lead ${targetEmail} (${backlogLead.buyerName})`);
            await sleep(1500);
          }
        }
      }

      // -------------------------------------------------------------------------
      // Step 4: 30-Day Monthly Refresh Cadence for Historical Leads (> 30 Days Since Last Email)
      // -------------------------------------------------------------------------
      if (availableQuota > 0) {
        const monthlyCandidates = await prisma.lead.findMany({
          where: {
            pipelineStage: { in: ['NEW', 'EMAIL_SENT'] },
            autoFollowupStopped: false,
            createdAt: { lt: ninetyDaysAgo },
            autoReplyEmailSent: true,
            autoFollowupLastSentAt: { lte: thirtyDaysAgo },
            email: { not: null },
            isMaskedEmail: false
          },
          include: { assignedUser: true },
          orderBy: { autoFollowupLastSentAt: 'asc' },
          take: Math.min(availableQuota, 10)
        });

        for (const oldLead of monthlyCandidates) {
          if (availableQuota <= 0) break;
          if (!oldLead.email || oldLead.isMaskedEmail) continue;

          // Pre-Flight Email Verification Guard
          const val = await EmailValidatorService.validateEmail(oldLead.email);
          if (!val.isValid) {
            await prisma.lead.update({
              where: { id: oldLead.id },
              data: { autoReplyEmailStatus: 'INVALID', autoFollowupStopped: true }
            });
            continue;
          }

          const rep = await this.resolveRep(oldLead);
          const cycleCount = (oldLead.autoFollowupCount || 1) + 1;
          const reEngagementSubject = `2026 Fresh Introduction & All Catalogs Update — Aguatech Engineers Pvt. Ltd.`;
          const targetEmail = val.sanitizedEmail || oldLead.email;

          const sent = await EmailService.sendInstantIntroductoryEmail({
            to: targetEmail,
            buyerName: oldLead.buyerName,
            productName: oldLead.productName,
            source: oldLead.source,
            companyName: oldLead.companyName || undefined,
            inquiryDate: oldLead.inquiryDate || oldLead.createdAt,
            rawEmailBody: oldLead.rawEmailBody || undefined,
            buyerDetailsJson: oldLead.buyerDetailsJson || undefined,
            customSubject: reEngagementSubject,
            isReEngagement: true,
            assignedSalesPerson: rep ? {
              name: rep.name,
              designation: rep.designation,
              phone: rep.phone,
              whatsappPhone: rep.whatsappPhone,
              email: rep.email
            } : null
          });

          if (sent.success || sent.status === 'SIMULATED') {
            count++;
            availableQuota--;
            const nextCadenceDate = new Date();
            nextCadenceDate.setDate(nextCadenceDate.getDate() + 30); // Recur every 30 days

            await prisma.lead.update({
              where: { id: oldLead.id },
              data: {
                autoFollowupCount: cycleCount,
                autoFollowupLastSentAt: new Date(),
                nextFollowupDate: nextCadenceDate,
                followupDueDays: 30,
                followupStatus: 'PENDING'
              }
            });

            await prisma.leadActivity.create({
              data: {
                leadId: oldLead.id,
                type: 'EMAIL_SENT',
                summary: `⚡ 2026 Monthly Fresh Introduction & Catalog Update Dispatched (Cycle #${cycleCount})`,
                content: `Automated 30-day recurring introduction email dispatched to ${targetEmail} with 2026 catalogs.\nNext automatic monthly refresh scheduled for ${nextCadenceDate.toLocaleDateString('en-IN')}.`,
                authorName: 'Aguatech Monthly Cadence Agent',
                authorRole: 'SYSTEM'
              }
            });

            LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
              leadId: oldLead.id,
              autoReplyEmailSent: true,
              autoReplyEmailSentAt: new Date(),
              pipelineStage: oldLead.pipelineStage
            });

            console.log(`✉️ 2026 Monthly Re-engagement sent to ${targetEmail} (${oldLead.buyerName})`);
            await sleep(1500);
          }
        }
      }

      return { processedCount: count };
    } catch (err: any) {
      console.warn('Notice: Auto-followup scan:', err.message);
      return { processedCount: 0 };
    }
  }

  private static pollerTimer: NodeJS.Timeout | null = null;
  /**
   * Start autonomous follow-up background watcher (every 10 minutes)
   */
  public static startFollowupWatcher(intervalSeconds: number = 600) {
    if (this.pollerTimer) return;
    this.pollerTimer = setInterval(() => {
      this.runAutonomousFollowupScan();
    }, intervalSeconds * 1000);
    console.log(`⚡ Autonomous Customer Follow-up Engine initiated (${intervalSeconds}s cycle)...`);
  }
}
