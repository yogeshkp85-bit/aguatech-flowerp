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
        take: 10
      });

      let count = 0;
      for (const lead of dueLeads) {
        if (!lead.email || lead.isMaskedEmail) continue;

        const nextCount = (lead.autoFollowupCount || 0) + 1;
        const subject = `Follow-up on your inquiry for ${lead.productName} — Aguatech Engineers`;
        const buyer = lead.buyerName || 'Valued Customer';
        const company = lead.companyName ? ` (${lead.companyName})` : '';

        const bodyHtml = `
          <div style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; line-height: 1.6;">
            <p>Dear ${buyer}${company},</p>
            <p>We hope you are doing well.</p>
            <p>We are following up regarding your recent inquiry for <strong>${lead.productName}</strong>.</p>
            <p>Our sales engineering team has kept your technical requirements on priority. Kindly let us know if you have any questions, require customized dimensions/capacity options, or would like to schedule a quick technical discussion.</p>
            <div style="margin: 20px 0; padding: 14px; background: #f1f5f9; border-left: 4px solid #2563eb; border-radius: 4px;">
              <strong>Aguatech Engineering Advantage:</strong>
              <ul style="margin: 8px 0 0 16px; padding: 0;">
                <li>Heavy-duty EN-series certified raw materials</li>
                <li>Comprehensive 100% factory pre-dispatch load test (PDI)</li>
                <li>Pan-India on-site commissioning & genuine spare parts backup</li>
              </ul>
            </div>
            <p>Looking forward to hearing from you.</p>
            <p>Best regards,<br>
            <strong>Sales Engineering Team</strong><br>
            Aguatech Engineers Pvt. Ltd.<br>
            Website: <a href="https://www.aguatech.in">www.aguatech.in</a><br>
            Contact: +91-7030914657</p>
          </div>
        `;

        const sent = await EmailService.sendEmail({
          to: lead.email,
          subject,
          html: bodyHtml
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
