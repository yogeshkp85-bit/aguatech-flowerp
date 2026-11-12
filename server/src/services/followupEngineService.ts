import { prisma } from '../db';
import { EmailService } from './emailService';
import { LeadAutomationOrchestrator } from './leadAutomation';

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

  /**
   * Autonomous Follow-Up Scanner (runs automatically in background)
   * Dispatches polite customer reminder emails for leads in AUTO mode waiting for reply
   */
  public static async runAutonomousFollowupScan(): Promise<{ processedCount: number }> {
    try {
      const now = new Date();
      const dueLeads = await prisma.lead.findMany({
        where: {
          followupType: 'AUTO',
          autoFollowupStopped: false,
          pipelineStage: { in: ['NEW', 'CONTACTED', 'QUALIFIED', 'QUOTATION_SENT', 'NEGOTIATING'] },
          nextFollowupDate: { lte: now },
          email: { not: null }
        },
        include: {
          assignedUser: true
        },
        take: 10
      });

      let count = 0;
      for (const lead of dueLeads) {
        if (!lead.email || lead.isMaskedEmail) continue;

        let assignedRep: any = lead.assignedUser;
        if (!assignedRep && lead.assignedUserId) {
          assignedRep = await prisma.user.findUnique({ where: { id: lead.assignedUserId } });
        }
        if (!assignedRep && lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team') {
          assignedRep = await prisma.user.findFirst({ where: { name: lead.assignedTo.trim() } });
        }

        const repName = assignedRep?.name?.trim() || (lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team' ? lead.assignedTo.trim() : 'Yogesh Patil');
        const repDesignation = assignedRep?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
        const repPhone = assignedRep?.whatsappPhone?.trim() || assignedRep?.phone?.trim() || '+91-7030914657';
        const repEmail = assignedRep?.email?.trim() || 'marketing@aguatech.in';

        const ccList = Array.from(new Set(['marketing@aguatech.in', repEmail])).filter(Boolean);
        const replyToList = Array.from(new Set([repEmail, 'marketing@aguatech.in'])).filter(Boolean);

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
            Email: <a href="mailto:${repEmail}">${repEmail}</a> | Website: <a href="https://www.aguatech.in">www.aguatech.in</a></p>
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
          // Schedule next follow-up after 3 days, max 3 followups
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

          console.log(`✉️ Autonomous Follow-up #${nextCount} sent to ${lead.email} (${lead.buyerName})`);
        }
      }

      // 2. Monthly Re-engagement for Old Leads (> 60 Days / > 2 Months Old)
      // Automatically sends the "2026 Fresh Introduction & All Catalogs Update" once every 30 days.
      // Automatically PAUSED if a salesperson has moved the lead to CONTACTED or active discussion.
      const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const oldReEngagementCandidates = await prisma.lead.findMany({
        where: {
          pipelineStage: 'NEW',
          followupType: { not: 'MANUAL' },
          autoFollowupStopped: false,
          createdAt: { lte: sixtyDaysAgo },
          OR: [
            { autoFollowupLastSentAt: null },
            { autoFollowupLastSentAt: { lte: thirtyDaysAgo } }
          ],
          email: { not: null },
          isMaskedEmail: false
        },
        include: {
          assignedUser: true
        },
        take: 10
      });

      for (const oldLead of oldReEngagementCandidates) {
        if (!oldLead.email || oldLead.isMaskedEmail) continue;

        let resolvedOldRep: any = oldLead.assignedUser;
        if (!resolvedOldRep && oldLead.assignedUserId) {
          resolvedOldRep = await prisma.user.findUnique({ where: { id: oldLead.assignedUserId } });
        }
        if (!resolvedOldRep && oldLead.assignedTo && oldLead.assignedTo !== 'Sales Engineering Team') {
          resolvedOldRep = await prisma.user.findFirst({ where: { name: oldLead.assignedTo.trim() } });
        }

        const cycleCount = (oldLead.autoFollowupCount || 0) + 1;
        const reEngagementSubject = `2026 Fresh Introduction & All Catalogs Update — Aguatech Engineers Pvt. Ltd.`;

        const sent = await EmailService.sendInstantIntroductoryEmail({
          to: oldLead.email,
          buyerName: oldLead.buyerName,
          productName: oldLead.productName,
          source: oldLead.source,
          inquiryDate: oldLead.inquiryDate || oldLead.createdAt,
          rawEmailBody: oldLead.rawEmailBody || undefined,
          customSubject: reEngagementSubject,
          isReEngagement: true,
          assignedSalesPerson: resolvedOldRep ? {
            name: resolvedOldRep.name,
            designation: resolvedOldRep.designation,
            phone: resolvedOldRep.phone,
            whatsappPhone: resolvedOldRep.whatsappPhone,
            email: resolvedOldRep.email
          } : null
        });

        if (sent.success || sent.status === 'SIMULATED') {
          count++;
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
              content: `Automated 30-day recurring introduction email dispatched to ${oldLead.email} with 2026 catalogs.\nNext automatic monthly refresh scheduled for ${nextCadenceDate.toLocaleDateString('en-IN')}.\nNote: Marking this lead as Contacted will automatically pause monthly blasts.`,
              authorName: 'Aguatech Monthly Cadence Agent',
              authorRole: 'SYSTEM'
            }
          });

          console.log(`✉️ 2026 Monthly Re-engagement sent to ${oldLead.email} (${oldLead.buyerName})`);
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
