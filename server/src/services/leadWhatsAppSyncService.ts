import { prisma } from '../db';
import { FirstResponseService } from './firstResponseService';
import { UserService } from './userService';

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

    // Resolve exact assigned representative credentials (strictly prefer assignedUserId over name to avoid namesake collisions)
    let assignedRep = lead.assignedUser;
    if (!assignedRep && lead.assignedUserId) {
      assignedRep = await prisma.user.findUnique({ where: { id: lead.assignedUserId } });
    }
    if (!assignedRep && !lead.assignedUserId && lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team') {
      assignedRep = await prisma.user.findFirst({ where: { name: lead.assignedTo.trim() } });
    }

    const convInclude = {
      messages: { orderBy: { createdAt: 'desc' as const } },
      lead: {
        include: {
          requirements: true,
          quotations: true,
          assignedUser: { select: UserService.PUBLIC_USER_SELECT }
        }
      }
    };

    // Check if conversation already exists by exact leadId first (never cross-overwrite another lead's thread!)
    let conv = await prisma.whatsAppConversation.findFirst({
      where: { leadId: lead.id },
      include: convInclude
    });

    // Only adopt an unlinked (leadId: null) phone conversation if no lead-specific thread exists
    if (!conv) {
      conv = await prisma.whatsAppConversation.findFirst({
        where: {
          leadId: null,
          OR: [
            { customerPhone: cleanPhone },
            { customerPhone: `+${cleanPhone}` },
            { customerPhone: formattedDisplayPhone },
            { customerPhone: lead.phone }
          ]
        },
        include: convInclude
      });
    }

    // If conversation already exists, ensure assigned representative details & bot signature are in 100% sync
    if (conv) {
      const targetUserId = assignedRep?.id || lead.assignedUserId || null;
      const targetUserName = assignedRep?.name || lead.assignedTo;
      const targetPhone = assignedRep?.whatsappPhone || assignedRep?.phone || null;

      const latestOutbound = conv.messages?.find((m: any) => m.direction === 'OUTBOUND');
      const repPhoneDigits = targetPhone ? targetPhone.replace(/[^0-9]/g, '').slice(-10) : '';
      const outboundBody = latestOutbound?.body || '';
      const missingRepName = Boolean(assignedRep?.name && !outboundBody.toLowerCase().includes(assignedRep.name.toLowerCase()));
      const hasSharedHelpline = outboundBody.includes('General Helpline:');
      const missingRepPhone = Boolean(repPhoneDigits.length >= 10 && !outboundBody.replace(/[^0-9]/g, '').includes(repPhoneDigits));

      const signatureMismatch = Boolean(
        assignedRep?.name &&
        latestOutbound &&
        (latestOutbound.aiGenerated || latestOutbound.senderType === 'AI_BOT') &&
        (missingRepName || hasSharedHelpline || missingRepPhone)
      );

      const needsConvSync =
        (!conv.leadId) ||
        Boolean(targetUserId && conv.assignedUserId !== targetUserId) ||
        Boolean(targetUserName && conv.assignedUserName !== targetUserName) ||
        Boolean(targetPhone && conv.channelNumber !== targetPhone) ||
        signatureMismatch;

      if (needsConvSync) {
        if (signatureMismatch && assignedRep) {
          try {
            const regenerated = FirstResponseService.generateFirstResponsePackage(lead, assignedRep);
            await prisma.whatsAppMessage.update({
              where: { id: latestOutbound.id },
              data: { body: regenerated.whatsAppText }
            });
          } catch (e) {}
        }

        conv = await prisma.whatsAppConversation.update({
          where: { id: conv.id },
          data: {
            leadId: conv.leadId || lead.id,
            assignedUserId: targetUserId || conv.assignedUserId,
            assignedUserName: targetUserName || conv.assignedUserName || 'Sales Engineering Team',
            channelNumber: targetPhone || conv.channelNumber
          },
          include: convInclude
        });
      }
      return conv;
    }

    // If conversation doesn't exist, create it with initial inquiry & AI-generated reply draft
    if (!conv) {
      // Generate enquiry reply package strictly personalized to assigned sales engineer
      let firstResponsePackage: any;
      try {
        firstResponsePackage = FirstResponseService.generateFirstResponsePackage(
          lead,
          assignedRep
        );
      } catch (e) {
        const fallbackName = assignedRep?.name || lead.assignedTo || 'Sales Engineering Team';
        const fallbackPhone = assignedRep?.whatsappPhone || assignedRep?.phone || '+91-7030914657';
        firstResponsePackage = {
          whatsAppText: `*AGUATECH ENGINEERS PVT. LTD.*\n\nDear *${lead.buyerName || 'Customer'}*,\n\nThank you for connecting with Aguatech Engineers regarding *${lead.productName}*.\n\nOur application engineer is reviewing your inquiry. Please let us know your required load capacity and lifting height.\n\nThanks & Regards,\n*${fallbackName}*\nWhatsApp: ${fallbackPhone}`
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
          assignedUserId: assignedRep?.id || lead.assignedUserId || null,
          assignedUserName: assignedRep?.name || lead.assignedTo || 'Sales Engineering Team',
          channelNumber: assignedRep?.whatsappPhone || assignedRep?.phone || '+91-7030914657',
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
              quotations: true,
              assignedUser: { select: UserService.PUBLIC_USER_SELECT }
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
        assignedUser: { select: UserService.PUBLIC_USER_SELECT }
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

    let filterUser: any = null;
    if (assignedUserId && assignedUserId !== 'ALL') {
      filterUser = await prisma.user.findUnique({ where: { id: assignedUserId } });
    }

    // 1. Build search filters for existing conversations using explicit AND clauses
    const convAnd: any[] = [];
    if (department && department !== 'ALL') {
      convAnd.push({ department });
    }
    if (assignedUserId && assignedUserId !== 'ALL') {
      convAnd.push({
        OR: [
          { lead: { assignedUserId } },
          { AND: [{ leadId: null }, { assignedUserId }] },
          ...(filterUser ? [
            { AND: [{ lead: { assignedUserId: null } }, { lead: { assignedTo: filterUser.name } }] },
            { AND: [{ leadId: null }, { assignedUserId: null }, { assignedUserName: filterUser.name }] }
          ] : [])
        ]
      });
    }

    const orClauses: any[] = [
      { customerName: { contains: trimmed } },
      { customerPhone: { contains: trimmed } },
      { channelNumber: { contains: trimmed } },
      { lead: { buyerName: { contains: trimmed } } },
      { lead: { companyName: { contains: trimmed } } },
      { lead: { productName: { contains: trimmed } } },
      { lead: { phone: { contains: trimmed } } }
    ];

    if (cleanDigits.length >= 6) {
      orClauses.push({ customerPhone: { contains: cleanDigits } });
      orClauses.push({ lead: { phone: { contains: cleanDigits } } });
      if (cleanDigits.length >= 10) {
        orClauses.push({ customerPhone: { contains: cleanDigits.slice(-10) } });
        orClauses.push({ lead: { phone: { contains: cleanDigits.slice(-10) } } });
      }
    }
    convAnd.push({ OR: orClauses });

    let existingConvs = await prisma.whatsAppConversation.findMany({
      where: convAnd.length > 0 ? { AND: convAnd } : {},
      include: {
        lead: {
          include: {
            requirements: true,
            quotations: true,
            assignedUser: { select: UserService.PUBLIC_USER_SELECT }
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

    // 2. Also search CRM Leads table strictly within assignee boundary to auto-sync any matching lead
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

    const leadAnd: any[] = [
      { phone: { not: null } },
      { OR: leadOrClauses }
    ];
    if (assignedUserId && assignedUserId !== 'ALL') {
      leadAnd.push({
        OR: [
          { assignedUserId },
          ...(filterUser ? [{ AND: [{ assignedUserId: null }, { assignedTo: filterUser.name }] }] : [])
        ]
      });
    }

    const matchingLeads = await prisma.lead.findMany({
      where: { AND: leadAnd },
      include: {
        assignedUser: { select: UserService.PUBLIC_USER_SELECT }
      },
      take: 20
    });

    for (const lead of matchingLeads) {
      const alreadyIncluded = existingConvs.some(c => c.leadId === lead.id);
      if (!alreadyIncluded) {
        const newConv = await this.syncLeadToConversation(lead);
        if (newConv) {
          existingConvs.unshift(newConv);
        }
      }
    }

    // Normalize ownership from authoritative linked lead.assignedUser and strictly post-filter
    const normalizedConvs = existingConvs
      .map((conv: any) => {
        const leadOwner = conv.lead?.assignedUser;
        if (leadOwner) {
          return {
            ...conv,
            assignedUserId: leadOwner.id,
            assignedUserName: leadOwner.name,
            channelNumber: leadOwner.whatsappPhone || leadOwner.phone || conv.channelNumber
          };
        }
        if (conv.lead) {
          return {
            ...conv,
            assignedUserId: conv.lead.assignedUserId || conv.assignedUserId,
            assignedUserName: (conv.lead.assignedTo && conv.lead.assignedTo !== 'Sales Engineering Team')
              ? conv.lead.assignedTo
              : conv.assignedUserName
          };
        }
        return conv;
      })
      .filter((conv: any) => {
        if (!assignedUserId || assignedUserId === 'ALL') return true;
        if (conv.assignedUserId) {
          return conv.assignedUserId === assignedUserId;
        }
        return Boolean(filterUser && conv.assignedUserName === filterUser.name);
      });

    return normalizedConvs;
  }
}
