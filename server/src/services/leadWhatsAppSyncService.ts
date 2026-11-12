import { prisma } from '../db';
import { FirstResponseService } from './firstResponseService';

export class LeadWhatsAppSyncService {
  /**
   * Cleans phone number string to extract pure digits and standard Indian format.
   * e.g., "+91-9618528786" -> "919618528786"
   * e.g., "9618528786" -> "919618528786"
   */
  public static cleanPhoneNumber(phone?: string | null): string | null {
    if (!phone) return null;
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 10) return null;
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return digits;
  }

  /**
   * Synchronizes a single Lead into a WhatsAppConversation record.
   * Creates initial INBOUND (Customer Inquired) and OUTBOUND (System-Generated Enquiry Reply) messages.
   */
  public static async syncLeadToConversation(lead: any): Promise<any | null> {
    const cleanPhone = this.cleanPhoneNumber(lead.phone);
    if (!cleanPhone) return null;

    const formattedDisplayPhone = `+91-${cleanPhone.slice(-10)}`;
    const customerDisplayName = lead.companyName
      ? `${lead.buyerName || 'Valued Client'} (${lead.companyName})`
      : (lead.buyerName || 'Valued Client');

    // Check if conversation already exists by leadId or clean phone
    let conv = await prisma.whatsAppConversation.findFirst({
      where: {
        OR: [
          { leadId: lead.id },
          { customerPhone: cleanPhone },
          { customerPhone: `+${cleanPhone}` },
          { customerPhone: formattedDisplayPhone },
          { customerPhone: lead.phone }
        ]
      },
      include: {
        messages: { orderBy: { createdAt: 'desc' } },
        lead: {
          include: {
            requirements: true,
            quotations: true
          }
        }
      }
    });

    // If conversation doesn't exist, create it with initial inquiry & AI-generated reply draft
    if (!conv) {
      // Generate enquiry reply package
      let firstResponsePackage: any;
      try {
        firstResponsePackage = FirstResponseService.generateFirstResponsePackage(
          lead,
          lead.assignedUser
        );
      } catch (e) {
        firstResponsePackage = {
          whatsAppText: `*AGUATECH ENGINEERS PVT. LTD.*\n\nDear *${lead.buyerName || 'Customer'}*,\n\nThank you for connecting with Aguatech Engineers regarding *${lead.productName}*.\n\nOur application engineer is reviewing your inquiry. Please let us know your required load capacity and lifting height.\n\nThanks & Regards,\n*Aguatech Sales Engineering Team*\nWhatsApp: +91-7030914657`
        };
      }

      const cleanInquiryText = lead.rawEmailBody
        ? lead.rawEmailBody.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 350)
        : `Requirement for ${lead.productName} (Qty: ${lead.quantity || '1 Unit'})`;

      const inquiryTimestamp = lead.inquiryDate ? new Date(lead.inquiryDate) : (lead.createdAt ? new Date(lead.createdAt) : new Date());
      const replyTimestamp = new Date(inquiryTimestamp.getTime() + 60000); // 1 minute after inquiry

      conv = await prisma.whatsAppConversation.create({
        data: {
          leadId: lead.id,
          customerPhone: formattedDisplayPhone,
          customerName: customerDisplayName,
          channel: 'WHATSAPP',
          department: 'SALES',
          assignedUserId: lead.assignedUserId || null,
          assignedUserName: lead.assignedTo || 'Sales Engineering Team',
          channelNumber: lead.assignedUser?.phone || '+91-7030914657',
          status: 'ACTIVE',
          lastMessageAt: replyTimestamp,
          messages: {
            create: [
              {
                direction: 'INBOUND',
                senderType: 'CUSTOMER',
                body: `${lead.source || 'Marketplace'} Inquiry for "${lead.productName}":\n"${cleanInquiryText}"`,
                createdAt: inquiryTimestamp
              },
              {
                direction: 'OUTBOUND',
                senderType: 'AI_BOT',
                aiGenerated: true,
                intentDetected: 'PRODUCT_ENQUIRY',
                body: firstResponsePackage.whatsAppText,
                createdAt: replyTimestamp
              }
            ]
          }
        },
        include: {
          messages: { orderBy: { createdAt: 'desc' } },
          lead: {
            include: {
              requirements: true,
              quotations: true
            }
          }
        }
      });
    }

    return conv;
  }

  /**
   * Synchronizes recent CRM leads with valid phone numbers in bulk.
   */
  public static async syncRecentLeads(limit: number = 100): Promise<number> {
    const leads = await prisma.lead.findMany({
      where: {
        phone: { not: null }
      },
      include: {
        assignedUser: true
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    });

    let synced = 0;
    for (const lead of leads) {
      try {
        const conv = await this.syncLeadToConversation(lead);
        if (conv) synced++;
      } catch (e) {
        // Continue syncing other leads on individual failure
      }
    }
    return synced;
  }

  /**
   * Searches both existing WhatsApp conversations and CRM leads.
   * If a matching lead isn't yet converted to a conversation, converts it dynamically.
   */
  public static async searchAndEnsureConversations(searchQuery: string, department?: string, assignedUserId?: string): Promise<any[]> {
    const trimmed = searchQuery.trim();
    const cleanDigits = trimmed.replace(/[^0-9]/g, '');

    // 1. Build search filters for existing conversations
    const convWhere: any = {};
    if (department && department !== 'ALL') {
      convWhere.department = department;
    }
    if (assignedUserId && assignedUserId !== 'ALL') {
      convWhere.assignedUserId = assignedUserId;
    }

    const orClauses: any[] = [
      { customerName: { contains: trimmed } },
      { customerPhone: { contains: trimmed } },
      { channelNumber: { contains: trimmed } }
    ];

    if (cleanDigits.length >= 6) {
      orClauses.push({ customerPhone: { contains: cleanDigits } });
      if (cleanDigits.length >= 10) {
        orClauses.push({ customerPhone: { contains: cleanDigits.slice(-10) } });
      }
    }
    convWhere.OR = orClauses;

    let existingConvs = await prisma.whatsAppConversation.findMany({
      where: convWhere,
      include: {
        lead: {
          include: {
            requirements: true,
            quotations: true
          }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { lastMessageAt: 'desc' },
      take: 50
    });

    // 2. Also search CRM Leads table to auto-sync any matching lead
    const leadOrClauses: any[] = [
      { buyerName: { contains: trimmed } },
      { companyName: { contains: trimmed } },
      { productName: { contains: trimmed } },
      { phone: { contains: trimmed } }
    ];

    if (cleanDigits.length >= 6) {
      leadOrClauses.push({ phone: { contains: cleanDigits } });
      if (cleanDigits.length >= 10) {
        leadOrClauses.push({ phone: { contains: cleanDigits.slice(-10) } });
      }
    }

    const matchingLeads = await prisma.lead.findMany({
      where: {
        phone: { not: null },
        OR: leadOrClauses
      },
      include: {
        assignedUser: true
      },
      take: 20
    });

    for (const lead of matchingLeads) {
      const alreadyIncluded = existingConvs.some(c => c.leadId === lead.id || (c.customerPhone && lead.phone && c.customerPhone.replace(/\D/g, '') === lead.phone.replace(/\D/g, '')));
      if (!alreadyIncluded) {
        const newConv = await this.syncLeadToConversation(lead);
        if (newConv) {
          existingConvs.unshift(newConv);
        }
      }
    }

    return existingConvs;
  }
}
