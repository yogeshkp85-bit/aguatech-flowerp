import { prisma } from '../db';
import { EmailThreadService } from './emailThreadService';
import { UserMailboxService } from './userMailboxService';

export interface OutboundDispatchItem {
  id: string;
  type: 'QUOTATION' | 'SALES_ORDER' | 'AMC_CONTRACT' | 'SERVICE_REPORT' | 'PAYMENT_REMINDER' | 'GENERAL' | 'NEW_LEAD_INTRO' | 'MONTHLY_INTRO_BCC';
  refId?: string;
  referenceNumber?: string;
  to: string;
  cc?: string;
  bcc?: string;
  replyTo?: string;
  fromEmail?: string;
  senderName?: string;
  smtpUser?: string;
  smtpPass?: string;
  subject: string;
  html: string;
  inReplyTo?: string;
  references?: string;
  startNewThread?: boolean;
  attachments?: Array<{
    filename: string;
    content?: string; // base64
    path?: string;
    contentType?: string;
    cid?: string;
  }>;
  status: 'PENDING' | 'DISPATCHING' | 'SENT' | 'FAILED';
  createdAt: string;
  dispatchedAt?: string;
  messageId?: string;
  error?: string;
}

export class DispatchQueueService {
  private static readonly QUEUE_KEY = 'OUTBOUND_DISPATCH_QUEUE';
  private static lastExternalPollAt: number = 0;

  public static isExternalRelayActive(maxAgeMs: number = 180_000): boolean {
    return this.lastExternalPollAt > 0 && Date.now() - this.lastExternalPollAt <= maxAgeMs;
  }

  private static compactQueueForStorage(queue: OutboundDispatchItem[]): OutboundDispatchItem[] {
    return queue.slice(0, 80).map((item) => {
      if (item.status === 'PENDING' || !Array.isArray(item.attachments)) {
        return item;
      }
      // Strip heavy base64 payloads once SENT/FAILED so SystemConfig JSON never bloats or OOMs
      return {
        ...item,
        html: item.html && item.html.length > 4000 ? item.html.slice(0, 4000) : item.html,
        attachments: item.attachments.map((a) => ({
          filename: a.filename,
          contentType: a.contentType
        }))
      };
    });
  }

  /**
   * Enqueue a high-priority document email for external Office Dispatcher Relay
   */
  public static async enqueue(item: Omit<OutboundDispatchItem, 'id' | 'status' | 'createdAt'>): Promise<OutboundDispatchItem> {
    const newItem: OutboundDispatchItem = {
      ...item,
      id: `disp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      fromEmail: item.fromEmail || process.env.SMTP_FROM_EMAIL || 'info@aguatech.in',
      senderName: item.senderName || 'Aguatech Engineers Pvt. Ltd.',
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    try {
      const cfg = await prisma.systemConfig.findUnique({
        where: { key: this.QUEUE_KEY }
      });

      let queue: OutboundDispatchItem[] = [];
      if (cfg?.value) {
        try {
          queue = JSON.parse(cfg.value);
        } catch {
          queue = [];
        }
      }

      // Guard against duplicate queue entries caused by user double-clicks / retries within 120s
      const nowMs = Date.now();
      const existingRecent = queue.find(
        (q) =>
          q.status === 'PENDING' &&
          q.type === newItem.type &&
          q.refId === newItem.refId &&
          (q.to || '').toLowerCase() === (newItem.to || '').toLowerCase() &&
          (q.subject || '') === (newItem.subject || '') &&
          nowMs - new Date(q.createdAt).getTime() < 120_000
      );
      if (existingRecent) {
        console.log(`🔁 [DISPATCH QUEUE] Reusing recent pending ${newItem.type} #${newItem.referenceNumber || existingRecent.id}`);
        return existingRecent;
      }

      queue.unshift(newItem);
      const compacted = this.compactQueueForStorage(queue);

      await prisma.systemConfig.upsert({
        where: { key: this.QUEUE_KEY },
        update: { value: JSON.stringify(compacted) },
        create: {
          key: this.QUEUE_KEY,
          value: JSON.stringify(compacted),
          description: 'High-priority outbound queue for Quotations, SO, AMC & Service Reports'
        }
      });

      console.log(`📥 [DISPATCH QUEUE] Enqueued ${newItem.type} #${newItem.referenceNumber || newItem.id} to ${newItem.to}`);
    } catch (err: any) {
      console.error('⚠️ Could not persist to dispatch queue:', err.message);
    }

    return newItem;
  }

  /**
   * Mark a queued item as already delivered by direct server SMTP so Office Dispatcher skips it
   */
  public static async markDirectSent(queueId: string, messageId?: string): Promise<void> {
    try {
      const cfg = await prisma.systemConfig.findUnique({ where: { key: this.QUEUE_KEY } });
      if (!cfg?.value) return;
      const queue: OutboundDispatchItem[] = JSON.parse(cfg.value);
      const target = queue.find((i) => i.id === queueId);
      if (!target) return;
      target.status = 'SENT';
      target.dispatchedAt = new Date().toISOString();
      target.messageId = messageId;
      await prisma.systemConfig.update({
        where: { key: this.QUEUE_KEY },
        data: { value: JSON.stringify(this.compactQueueForStorage(queue)) }
      });
    } catch { }
  }

  /**
   * Cancel any queued auto-intro or monthly bulk emails so Office Dispatcher only sends Quotations, SO & manual communication.
   */
  public static async cancelPausedAutoAndBulkItems(): Promise<{ cancelledCount: number }> {
    try {
      const cfg = await prisma.systemConfig.findUnique({ where: { key: this.QUEUE_KEY } });
      if (!cfg?.value) return { cancelledCount: 0 };
      const queue: OutboundDispatchItem[] = JSON.parse(cfg.value);
      let cancelledCount = 0;
      const updated = queue.map((item) => {
        if (item.status === 'PENDING' && (item.type === 'NEW_LEAD_INTRO' || item.type === 'MONTHLY_INTRO_BCC')) {
          cancelledCount++;
          return {
            ...item,
            status: 'FAILED' as const,
            error: 'Stopped by user (Parallel local CRM active — auto 1st-email & monthly bulk paused)'
          };
        }
        return item;
      });
      if (cancelledCount > 0) {
        await prisma.systemConfig.update({
          where: { key: this.QUEUE_KEY },
          data: { value: JSON.stringify(this.compactQueueForStorage(updated)) }
        });
        console.log(`🛑 [DISPATCH QUEUE] Cancelled ${cancelledCount} pending NEW_LEAD_INTRO / MONTHLY_INTRO_BCC item(s).`);
      }
      return { cancelledCount };
    } catch {
      return { cancelledCount: 0 };
    }
  }

  /**
   * Retrieve all pending items waiting for dispatch
   */
  public static async getPendingItems(): Promise<OutboundDispatchItem[]> {
    this.lastExternalPollAt = Date.now();
    try {
      const cfg = await prisma.systemConfig.findUnique({
        where: { key: this.QUEUE_KEY }
      });
      if (!cfg?.value) return [];
      const queue: OutboundDispatchItem[] = JSON.parse(cfg.value);
      const allowAutoAndBulk = process.env.ALLOW_AUTO_FOLLOWUP_AND_FIRST_EMAIL === 'true' || process.env.ALLOW_MONTHLY_BULK_CAMPAIGN === 'true';
      const pending = queue.filter((item) => {
        if (item.status !== 'PENDING') return false;
        if (item.type === 'NEW_LEAD_INTRO' && process.env.ALLOW_AUTO_FOLLOWUP_AND_FIRST_EMAIL !== 'true') return false;
        if (item.type === 'MONTHLY_INTRO_BCC' && process.env.ALLOW_MONTHLY_BULK_CAMPAIGN !== 'true') return false;
        return allowAutoAndBulk || (item.type !== 'NEW_LEAD_INTRO' && item.type !== 'MONTHLY_INTRO_BCC');
      });
      const enriched = await Promise.all(
        pending.map(async (item) => {
          const targetUserEmail = item.smtpUser || item.fromEmail;
          if (targetUserEmail) {
            const resolved = await UserMailboxService.resolveSenderByEmail(targetUserEmail);
            if (resolved.usePersonal && resolved.appPassword) {
              return {
                ...item,
                fromEmail: resolved.email,
                smtpUser: resolved.email,
                smtpPass: resolved.appPassword
              };
            }
          }

          // Dynamic upgrade for already-queued items created before personal Option B was enabled
          if (!item.smtpUser && item.refId) {
            if (item.type === 'NEW_LEAD_INTRO') {
              const lead = await prisma.lead.findUnique({
                where: { id: item.refId },
                select: { assignedUserId: true, assignedUser: { select: { id: true, email: true, name: true } } }
              }).catch(() => null);
              if (lead?.assignedUserId || lead?.assignedUser?.email) {
                const resolved = await UserMailboxService.resolveSenderForUser({
                  userId: lead.assignedUserId,
                  email: lead.assignedUser?.email
                });
                if (resolved.usePersonal && resolved.appPassword) {
                  const personalLower = resolved.email.toLowerCase();
                  const filteredCc = (item.cc || '')
                    .split(/[;,]+/)
                    .map((c) => c.trim())
                    .filter((c) => c && c.toLowerCase() !== personalLower && c.toLowerCase() !== 'info@aguatech.in' && c.toLowerCase() !== 'marketing@aguatech.in')
                    .join(', ');
                  return {
                    ...item,
                    cc: filteredCc,
                    fromEmail: resolved.email,
                    smtpUser: resolved.email,
                    smtpPass: resolved.appPassword
                  };
                }
              }
            } else if (item.type === 'QUOTATION') {
              const quote = await prisma.quotation.findUnique({
                where: { id: item.refId },
                select: { lead: { select: { assignedUserId: true, assignedUser: { select: { id: true, email: true } } } } }
              }).catch(() => null);
              if (quote?.lead?.assignedUserId || quote?.lead?.assignedUser?.email) {
                const resolved = await UserMailboxService.resolveSenderForUser({
                  userId: quote.lead.assignedUserId,
                  email: quote.lead.assignedUser?.email
                });
                if (resolved.usePersonal && resolved.appPassword) {
                  const personalLower = resolved.email.toLowerCase();
                  const ccList = (item.cc || '')
                    .split(/[;,]+/)
                    .map((c) => c.trim())
                    .filter((c) => c && c.toLowerCase() !== personalLower);
                  if (personalLower !== 'info@aguatech.in' && !ccList.some((c) => c.toLowerCase() === 'info@aguatech.in')) {
                    ccList.unshift('info@aguatech.in');
                  }
                  return {
                    ...item,
                    cc: ccList.join(', '),
                    fromEmail: resolved.email,
                    smtpUser: resolved.email,
                    smtpPass: resolved.appPassword
                  };
                }
              }
            }
          }

          return item;
        })
      );
      return enriched;
    } catch (err: any) {
      console.warn('⚠️ Could not fetch pending items from dispatch queue:', err.message);
      return [];
    }
  }

  /**
   * Report dispatch result from external Office Dispatcher and update CRM models
   */
  public static async reportResult(report: {
    queueId: string;
    success: boolean;
    messageId?: string;
    error?: string;
    type?: string;
    refId?: string;
  }): Promise<{ ok: boolean; message: string }> {
    try {
      const cfg = await prisma.systemConfig.findUnique({
        where: { key: this.QUEUE_KEY }
      });
      if (!cfg?.value) return { ok: false, message: 'Queue not found' };

      const queue: OutboundDispatchItem[] = JSON.parse(cfg.value);
      const target = queue.find((i) => i.id === report.queueId);
      if (target) {
        target.status = report.success ? 'SENT' : 'FAILED';
        target.dispatchedAt = new Date().toISOString();
        target.messageId = report.messageId;
        target.error = report.error;

        if (!report.success && report.refId && (target.type === 'NEW_LEAD_INTRO' || report.type === 'NEW_LEAD_INTRO')) {
          await prisma.lead.update({
            where: { id: report.refId },
            data: {
              autoReplyEmailSent: false,
              autoReplyEmailStatus: 'FAILED'
            }
          }).catch(() => {});
        }

        await prisma.systemConfig.update({
          where: { key: this.QUEUE_KEY },
          data: { value: JSON.stringify(this.compactQueueForStorage(queue)) }
        });
      }

      // Update specific CRM model based on type
      if (target?.type === 'MONTHLY_INTRO_BCC' || report.type === 'MONTHLY_INTRO_BCC') {
        try {
          const { MonthlyIntroCampaignService } = await import('./monthlyIntroCampaignService');
          await MonthlyIntroCampaignService.markBatchResult(report.queueId, report.success, report.messageId, report.error);
        } catch { }
      }

      if (report.success && report.refId) {
        if (target?.type === 'NEW_LEAD_INTRO' || report.type === 'NEW_LEAD_INTRO') {
          const lead = await prisma.lead.findUnique({ where: { id: report.refId } });
          if (lead) {
            const nextFollowupDate = new Date();
            nextFollowupDate.setDate(nextFollowupDate.getDate() + 3);

            await prisma.lead.update({
              where: { id: report.refId },
              data: {
                pipelineStage: lead.pipelineStage === 'NEW' ? 'EMAIL_SENT' : lead.pipelineStage,
                autoReplyEmailSent: true,
                autoReplyEmailSentAt: new Date(),
                autoReplyEmailStatus: 'SENT',
                autoFollowupCount: 1,
                autoFollowupLastSentAt: new Date(),
                nextFollowupDate,
                followupDueDays: 3,
                followupStatus: 'PENDING'
              }
            });

            await prisma.leadActivity.create({
              data: {
                leadId: lead.id,
                type: 'EMAIL_SENT',
                summary: `⚡ 1st Technical Specs Auto-Dispatched via Google Workspace (Speed-to-Lead)`,
                content: `Automated technical suitability inquiry email delivered to ${lead.email} for ${lead.productName}.\nDispatched via Office Direct SMTP Relay (${report.messageId || 'Google SMTP'}).\nNext follow-up booked for ${nextFollowupDate.toLocaleDateString('en-IN')}.`,
                authorName: target?.senderName || 'Aguatech Speed-to-Lead Agent',
                authorRole: 'SYSTEM'
              }
            });

            await EmailThreadService.recordMessageInThread({
              leadId: lead.id,
              messageId: report.messageId,
              subject: target?.subject,
              references: target?.references,
              direction: 'OUTBOUND'
            });

            try {
              const { LeadAutomationOrchestrator } = await import('./leadAutomation');
              LeadAutomationOrchestrator.broadcastEvent('LEAD_UPDATED', {
                leadId: lead.id,
                autoReplyEmailSent: true,
                autoReplyEmailSentAt: new Date(),
                pipelineStage: 'EMAIL_SENT'
              });
            } catch (bErr) {
              // ignore broadcast error
            }
          }
        } else if (target?.type === 'QUOTATION' || report.type === 'QUOTATION') {
          const quote = await prisma.quotation.findUnique({ where: { id: report.refId } });
          if (quote) {
            let updatedNotes = quote.specificationsNotes;
            try {
              const parsed = JSON.parse(quote.specificationsNotes || '{}');
              const prevLast = (parsed.lastDispatch && typeof parsed.lastDispatch === 'object') ? parsed.lastDispatch : {};
              parsed.lastDispatch = {
                ...prevLast,
                dispatchedAt: new Date().toISOString(),
                fromEmail: target?.fromEmail || prevLast.fromEmail || 'info@aguatech.in',
                toEmail: target?.to || prevLast.toEmail,
                ccEmail: target?.cc || prevLast.ccEmail,
                subject: target?.subject || prevLast.subject,
                quotationNumber: quote.quotationNumber,
                googleMessageId: report.messageId || prevLast.googleMessageId,
                status: 'DELIVERED_VIA_GOOGLE_SMTP'
              };
              updatedNotes = JSON.stringify(parsed);
            } catch {
              // keep as string
            }

            await prisma.quotation.update({
              where: { id: report.refId },
              data: {
                status: 'SENT',
                specificationsNotes: updatedNotes
              }
            });

            await EmailThreadService.recordMessageInThread({
              quotationId: quote.id,
              leadId: quote.leadId,
              messageId: report.messageId,
              subject: target?.subject,
              references: target?.references,
              resetThread: Boolean(target?.startNewThread),
              direction: 'OUTBOUND'
            });

            if (quote.leadId) {
              await prisma.lead.update({
                where: { id: quote.leadId },
                data: { pipelineStage: 'QUOTATION_SENT' }
              });

              await prisma.leadActivity.create({
                data: {
                  leadId: quote.leadId,
                  type: 'EMAIL_SENT',
                  summary: `Quotation ${quote.quotationNumber} Delivered via Google Workspace (${target?.to || quote.customerEmail})`,
                  content: `Proposal ${quote.quotationNumber} delivered successfully to ${target?.to || quote.customerEmail}.\nFrom: ${target?.fromEmail || 'info@aguatech.in'}\nCC: ${target?.cc || 'marketing@aguatech.in'}\nGoogle Message-ID: ${report.messageId}`,
                  authorName: target?.senderName || 'Office Email Dispatcher',
                  authorRole: 'SYSTEM'
                }
              });
            }
          }
        }
      }

      return { ok: true, message: `Report processed for queue item ${report.queueId}` };
    } catch (err: any) {
      console.error('⚠️ Could not process dispatch report:', err.message);
      return { ok: false, message: err.message };
    }
  }
}
