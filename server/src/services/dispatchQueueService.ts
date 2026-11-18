import { prisma } from '../db';

export interface OutboundDispatchItem {
  id: string;
  type: 'QUOTATION' | 'SALES_ORDER' | 'AMC_CONTRACT' | 'SERVICE_REPORT' | 'PAYMENT_REMINDER' | 'GENERAL';
  refId?: string;
  referenceNumber?: string;
  to: string;
  cc?: string;
  replyTo?: string;
  fromEmail?: string;
  senderName?: string;
  subject: string;
  html: string;
  inReplyTo?: string;
  references?: string;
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

      // Keep up to 200 items in queue history
      queue.unshift(newItem);
      if (queue.length > 200) {
        queue = queue.slice(0, 200);
      }

      await prisma.systemConfig.upsert({
        where: { key: this.QUEUE_KEY },
        update: { value: JSON.stringify(queue) },
        create: {
          key: this.QUEUE_KEY,
          value: JSON.stringify(queue),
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
   * Retrieve all pending items waiting for dispatch
   */
  public static async getPendingItems(): Promise<OutboundDispatchItem[]> {
    try {
      const cfg = await prisma.systemConfig.findUnique({
        where: { key: this.QUEUE_KEY }
      });
      if (!cfg?.value) return [];
      const queue: OutboundDispatchItem[] = JSON.parse(cfg.value);
      return queue.filter((item) => item.status === 'PENDING');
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

        await prisma.systemConfig.update({
          where: { key: this.QUEUE_KEY },
          data: { value: JSON.stringify(queue) }
        });
      }

      // Update specific CRM model based on type
      if (report.success && report.refId) {
        if (target?.type === 'QUOTATION' || report.type === 'QUOTATION') {
          const quote = await prisma.quotation.findUnique({ where: { id: report.refId } });
          if (quote) {
            let updatedNotes = quote.specificationsNotes;
            try {
              const parsed = JSON.parse(quote.specificationsNotes || '{}');
              parsed.lastDispatch = {
                dispatchedAt: new Date().toISOString(),
                fromEmail: target?.fromEmail || 'info@aguatech.in',
                toEmail: target?.to,
                ccEmail: target?.cc,
                googleMessageId: report.messageId,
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
