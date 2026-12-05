import { prisma } from '../db';
import { UserService } from './userService';
import { LeadAutomationOrchestrator } from './leadAutomation';
import { FirstResponseService } from './firstResponseService';

export interface ReassignPayload {
  leadId: string;
  targetUserId: string;
  reassignedByUserId?: string;
  reassignedByName?: string;
  reassignedByRole?: string;
  internalNotes: string; // Mandatory internal discussion note
}

export class LeadDistributionService {
  /**
   * Automatically select the next sales engineer in line via Round-Robin
   * Filters by active sales staff with lead assignment enabled, sorted by oldest lastLeadAssignedAt
   */
  public static async getNextRoundRobinSalesPerson(): Promise<{
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    whatsappPhone?: string | null;
    designation?: string | null;
  } | null> {
    try {
      const salesTeam = await UserService.getRoundRobinSalesTeam();
      if (!salesTeam || salesTeam.length === 0) {
        return null;
      }

      // True Round-Robin: Pick the sales engineer whose lastLeadAssignedAt is oldest (or null)
      const selectedUser = salesTeam[0];

      // Update their distribution counter & timestamp
      await prisma.user.update({
        where: { id: selectedUser.id },
        data: {
          assignedLeadsCount: { increment: 1 },
          lastLeadAssignedAt: new Date()
        }
      });

      console.log(`🎯 Lead Auto-Distributed (Round-Robin) to: ${selectedUser.name} (${selectedUser.email})`);
      return {
        id: selectedUser.id,
        name: selectedUser.name,
        email: selectedUser.email,
        phone: selectedUser.phone,
        whatsappPhone: selectedUser.whatsappPhone,
        designation: selectedUser.designation
      };
    } catch (err: any) {
      console.warn('Notice: Round-robin selection:', err.message);
      return null;
    }
  }

  /**
   * Determines whether a lead is still in the early/open pool (NEW or EMAIL_SENT)
   * where any team member may pick or reassign it freely.
   * Once contacted (CONTACTED or any subsequent pipeline stage), only ADMIN may reassign.
   */
  public static isLeadOpenForTeamReassignment(lead: {
    pipelineStage?: string | null;
    quotations?: Array<{ status?: string | null }> | null;
  } | null | undefined): { allowed: boolean; effectiveStage: string } {
    if (!lead) return { allowed: true, effectiveStage: 'NEW' };
    const rawStage = String(lead.pipelineStage || 'NEW').toUpperCase();
    const latestQuoteStatus = String(lead.quotations?.[0]?.status || '').toUpperCase();

    let effectiveStage = rawStage;
    if (
      latestQuoteStatus &&
      ['DRAFT', 'PENDING_SALES_MANAGER', 'PENDING_MANAGEMENT', 'APPROVED', 'SENT', 'ACCEPTED'].includes(latestQuoteStatus)
    ) {
      if (latestQuoteStatus === 'PENDING_SALES_MANAGER') effectiveStage = 'PENDING_MGR_APPROVAL';
      else if (latestQuoteStatus === 'PENDING_MANAGEMENT') effectiveStage = 'PENDING_MGMT_APPROVAL';
      else if (latestQuoteStatus === 'APPROVED' && rawStage !== 'QUOTATION_SENT') effectiveStage = 'QUOTATION_APPROVED';
      else if (latestQuoteStatus === 'DRAFT' && (rawStage === 'QUOTATION_SENT' || rawStage === 'QUALIFIED')) effectiveStage = 'QUOTATION_DRAFT';
    }

    const allowed = effectiveStage === 'NEW' || effectiveStage === 'EMAIL_SENT';
    return { allowed, effectiveStage };
  }

  /**
   * Reassign an existing lead to another sales team member with mandatory internal discussion notes.
   * RBAC & Stage Rule:
   *  - System Admin (role === 'ADMIN'): Can reassign ANY lead to ANY staff member at ANY time.
   *  - Non-Admin Staff: Can freely pick or reassign ANY lead ONLY while it is in NEW or EMAIL_SENT stage.
   *    Once contacted (CONTACTED or any later pipeline stage), reassignment is restricted to ADMIN only.
   */
  public static async reassignLead(payload: ReassignPayload): Promise<{ success: boolean; lead: any; message: string }> {
    const {
      leadId,
      targetUserId,
      reassignedByUserId,
      reassignedByName = 'Sales Engineer',
      reassignedByRole = 'SALES',
      internalNotes
    } = payload;

    if (!internalNotes || internalNotes.trim().length === 0) {
      throw new Error('Internal discussion / handoff note is mandatory for lead reassignment.');
    }

    const [lead, targetUser, actingUser] = await Promise.all([
      prisma.lead.findUnique({
        where: { id: leadId },
        include: {
          assignedUser: true,
          quotations: {
            select: { status: true },
            orderBy: { createdAt: 'desc' },
            take: 1
          }
        }
      }),
      prisma.user.findUnique({ where: { id: targetUserId } }),
      reassignedByUserId
        ? prisma.user.findUnique({ where: { id: reassignedByUserId } })
        : (reassignedByName
            ? prisma.user.findFirst({ where: { name: { equals: reassignedByName.trim() } } })
            : Promise.resolve(null))
    ]);

    if (!lead) {
      throw new Error(`Lead with ID ${leadId} not found.`);
    }

    if (!targetUser) {
      throw new Error(`Target user with ID ${targetUserId} not found.`);
    }

    // Resolve trusted acting role (prefer DB record over client-supplied role)
    const effectiveRole = actingUser?.role || reassignedByRole;
    const isSystemAdmin = effectiveRole === 'ADMIN';

    if (!isSystemAdmin) {
      const stageCheck = this.isLeadOpenForTeamReassignment(lead);
      if (!stageCheck.allowed) {
        const forbiddenErr: any = new Error(
          `Locked: Lead is already in "${stageCheck.effectiveStage}" stage. Once contacted or moved forward in the pipeline, only a System Admin can reassign this lead.`
        );
        forbiddenErr.statusCode = 403;
        throw forbiddenErr;
      }
    }

    if (lead.assignedUserId && targetUser.id === lead.assignedUserId) {
      const sameOwnerErr: any = new Error(
        `This lead is already assigned to ${targetUser.name}. Please select a different staff member.`
      );
      sameOwnerErr.statusCode = 400;
      throw sameOwnerErr;
    }

    const effectiveActorName = actingUser?.name || reassignedByName;
    const previousAssignee = lead.assignedUser?.name || lead.assignedTo || 'Unassigned';
    const previousUserId = lead.assignedUserId;

    // Update lead assignment
    const updatedLead = await prisma.lead.update({
      where: { id: leadId },
      data: {
        assignedUserId: targetUser.id,
        assignedTo: targetUser.name,
        assignedAt: new Date(),
        reassignedBy: effectiveActorName,
        reassignedNotes: internalNotes.trim()
      },
      include: {
        assignedUser: true
      }
    });

    // Update target & previous user assigned leads counters accurately
    await prisma.user.update({
      where: { id: targetUser.id },
      data: {
        assignedLeadsCount: { increment: 1 },
        lastLeadAssignedAt: new Date()
      }
    });
    if (previousUserId && previousUserId !== targetUser.id) {
      const remainingPrev = await prisma.lead.count({ where: { assignedUserId: previousUserId } });
      await prisma.user.update({
        where: { id: previousUserId },
        data: { assignedLeadsCount: remainingPrev }
      }).catch(() => {});
    }

    // Record activity in lead timeline with the internal discussion notes
    await prisma.leadActivity.create({
      data: {
        leadId,
        type: 'LEAD_REASSIGNED',
        summary: `Lead Reassigned: ${previousAssignee} ➔ ${targetUser.name}`,
        content: `Internal Discussion Note: "${internalNotes.trim()}"`,
        authorName: reassignedByName,
        authorRole: reassignedByRole,
        metadataJson: JSON.stringify({
          from: previousAssignee,
          to: targetUser.name,
          toUserId: targetUser.id,
          reassignedBy: reassignedByName,
          notes: internalNotes.trim(),
          timestamp: new Date()
        })
      }
    });

    // Cascade reassignment to any linked WhatsApp conversations & sync updated signature
    try {
      const cleanPhoneDigits = lead.phone ? lead.phone.replace(/[^0-9]/g, '').slice(-10) : '';
      const matchingConvs = await prisma.whatsAppConversation.findMany({
        where: {
          OR: [
            { leadId: leadId },
            ...(cleanPhoneDigits ? [{ AND: [{ leadId: null }, { customerPhone: { contains: cleanPhoneDigits } }] }] : [])
          ]
        }
      });

      if (matchingConvs.length > 0) {
        // Regenerate first response package with new sales engineer credentials
        const updatedPackage = FirstResponseService.generateFirstResponsePackage(updatedLead, targetUser);

        for (const conv of matchingConvs) {
          await prisma.whatsAppConversation.update({
            where: { id: conv.id },
            data: {
              leadId: conv.leadId || leadId,
              assignedUserId: targetUser.id,
              assignedUserName: targetUser.name,
              channelNumber: targetUser.whatsappPhone || targetUser.phone || '+91-7030914657'
            }
          });

          // Update latest AI/system OUTBOUND draft if present
          const latestOutbound = await prisma.whatsAppMessage.findFirst({
            where: {
              conversationId: conv.id,
              direction: 'OUTBOUND',
              OR: [{ aiGenerated: true }, { senderType: 'AI_BOT' }]
            },
            orderBy: { createdAt: 'desc' }
          });

          if (latestOutbound) {
            await prisma.whatsAppMessage.update({
              where: { id: latestOutbound.id },
              data: {
                body: updatedPackage.whatsAppText
              }
            });
          }
        }
      }
    } catch (waErr) {
      console.warn('Notice: Could not cascade lead reassignment to WhatsApp conversation:', waErr);
    }

    // Real-time WebSocket broadcast so all active sales portals refresh instantly
    LeadAutomationOrchestrator.broadcastEvent('LEAD_REASSIGNED', {
      leadId,
      assignedTo: targetUser.name,
      assignedUserId: targetUser.id,
      reassignedBy: reassignedByName,
      internalNotes: internalNotes.trim()
    });

    return {
      success: true,
      lead: updatedLead,
      message: `Lead successfully reassigned to ${targetUser.name} with internal handoff notes.`
    };
  }

  /**
   * Bulk reassign all active leads from a user across remaining active sales staff or to a specific user.
   * Triggered when Round-Robin is paused, user is deactivated, or via administrative rebalance.
   */
  public static async bulkReassignUserLeads(payload: {
    sourceUserId: string;
    mode: 'ROUND_ROBIN' | 'SPECIFIC_USER';
    targetUserId?: string;
    reassignOnlyActive?: boolean;
    internalNotes?: string;
    reassignedByName?: string;
    reassignedByRole?: string;
  }): Promise<{
    success: boolean;
    reassignedCount: number;
    distributionSummary: Record<string, number>;
    message: string;
  }> {
    const {
      sourceUserId,
      mode,
      targetUserId,
      reassignOnlyActive = true,
      internalNotes = 'Automatic lead rebalance on Round-Robin pause/deactivation',
      reassignedByName = 'System Administrator',
      reassignedByRole = 'ADMIN'
    } = payload;

    const sourceUser = await prisma.user.findUnique({ where: { id: sourceUserId } });
    if (!sourceUser) {
      throw new Error(`Source user ${sourceUserId} not found.`);
    }

    // 1. Fetch leads eligible for reassignment
    const whereClause: any = { assignedUserId: sourceUserId };
    if (reassignOnlyActive) {
      whereClause.pipelineStage = { in: ['NEW', 'CONTACTED', 'QUALIFIED', 'QUOTATION_SENT', 'NEGOTIATING'] };
    }

    const leads = await prisma.lead.findMany({
      where: whereClause
    });

    if (leads.length === 0) {
      return {
        success: true,
        reassignedCount: 0,
        distributionSummary: {},
        message: `No active leads found assigned to ${sourceUser.name}.`
      };
    }

    const distributionSummary: Record<string, number> = {};

    if (mode === 'SPECIFIC_USER') {
      if (!targetUserId) {
        throw new Error('targetUserId is required for SPECIFIC_USER reassignment mode.');
      }
      const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) {
        throw new Error(`Target user ${targetUserId} not found.`);
      }

      // Bulk update all leads to target user
      await prisma.lead.updateMany({
        where: { id: { in: leads.map(l => l.id) } },
        data: {
          assignedUserId: targetUser.id,
          assignedTo: targetUser.name,
          assignedAt: new Date(),
          reassignedBy: reassignedByName,
          reassignedNotes: internalNotes.trim()
        }
      });

      // Update counters
      await prisma.user.update({
        where: { id: targetUser.id },
        data: {
          assignedLeadsCount: { increment: leads.length },
          lastLeadAssignedAt: new Date()
        }
      });

      // Recalculate source user remaining count
      const remainingSourceCount = await prisma.lead.count({ where: { assignedUserId: sourceUserId } });
      await prisma.user.update({
        where: { id: sourceUserId },
        data: { assignedLeadsCount: remainingSourceCount }
      });

      // Cascade ownership & AI draft signature updates to linked WhatsApp conversations
      try {
        const linkedConvs = await prisma.whatsAppConversation.findMany({
          where: { leadId: { in: leads.map(l => l.id) } }
        });
        const leadMap = new Map(leads.map(l => [l.id, l]));
        for (const conv of linkedConvs) {
          await prisma.whatsAppConversation.update({
            where: { id: conv.id },
            data: {
              assignedUserId: targetUser.id,
              assignedUserName: targetUser.name,
              channelNumber: targetUser.whatsappPhone || targetUser.phone || '+91-7030914657'
            }
          });
          const convLead = conv.leadId ? leadMap.get(conv.leadId) : null;
          if (convLead) {
            const latestAiOutbound = await prisma.whatsAppMessage.findFirst({
              where: {
                conversationId: conv.id,
                direction: 'OUTBOUND',
                OR: [{ aiGenerated: true }, { senderType: 'AI_BOT' }]
              },
              orderBy: { createdAt: 'desc' }
            });
            if (latestAiOutbound) {
              const pkg = FirstResponseService.generateFirstResponsePackage(convLead, targetUser);
              await prisma.whatsAppMessage.update({
                where: { id: latestAiOutbound.id },
                data: { body: pkg.whatsAppText }
              });
            }
          }
        }
      } catch (waErr) {
        console.warn('Notice: Could not cascade bulk reassignment to WhatsApp:', waErr);
      }

      // Timeline activity logs
      for (const lead of leads) {
        try {
          await prisma.leadActivity.create({
            data: {
              leadId: lead.id,
              type: 'LEAD_REASSIGNED',
              summary: `Lead Reassigned: ${sourceUser.name} ➔ ${targetUser.name}`,
              content: `Reason: ${internalNotes.trim()}`,
              authorName: reassignedByName,
              authorRole: reassignedByRole
            }
          });
        } catch (e) {}
      }

      distributionSummary[targetUser.name] = leads.length;

      LeadAutomationOrchestrator.broadcastEvent('LEADS_BULK_REASSIGNED', {
        sourceUserId,
        sourceUserName: sourceUser.name,
        targetUserId: targetUser.id,
        targetUserName: targetUser.name,
        count: leads.length
      });

      return {
        success: true,
        reassignedCount: leads.length,
        distributionSummary,
        message: `Successfully reassigned ${leads.length} leads from ${sourceUser.name} to ${targetUser.name}.`
      };
    }

    // MODE: ROUND_ROBIN
    // Fetch remaining active sales personnel available for assignment (excluding the source user)
    const availableSalesTeam = await prisma.user.findMany({
      where: {
        id: { not: sourceUserId },
        isActive: true,
        isAvailableForLeadAssignment: true
      },
      orderBy: [
        { assignedLeadsCount: 'asc' },
        { lastLeadAssignedAt: 'asc' }
      ]
    });

    if (availableSalesTeam.length === 0) {
      throw new Error('No other active sales team members are currently available for Round-Robin redistribution.');
    }

    // Distribute leads evenly round-robin
    const userLeadMap: Record<string, string[]> = {};
    availableSalesTeam.forEach(u => {
      userLeadMap[u.id] = [];
      distributionSummary[u.name] = 0;
    });

    leads.forEach((lead, index) => {
      const recipient = availableSalesTeam[index % availableSalesTeam.length];
      userLeadMap[recipient.id].push(lead.id);
      distributionSummary[recipient.name] += 1;
    });

    // Execute updates per recipient
    for (const recipient of availableSalesTeam) {
      const leadIds = userLeadMap[recipient.id];
      if (leadIds.length === 0) continue;

      await prisma.lead.updateMany({
        where: { id: { in: leadIds } },
        data: {
          assignedUserId: recipient.id,
          assignedTo: recipient.name,
          assignedAt: new Date(),
          reassignedBy: reassignedByName,
          reassignedNotes: internalNotes.trim()
        }
      });

      await prisma.user.update({
        where: { id: recipient.id },
        data: {
          assignedLeadsCount: { increment: leadIds.length },
          lastLeadAssignedAt: new Date()
        }
      });

      for (const leadId of leadIds) {
        try {
          await prisma.leadActivity.create({
            data: {
              leadId,
              type: 'LEAD_REASSIGNED',
              summary: `Round-Robin Rebalance: ${sourceUser.name} ➔ ${recipient.name}`,
              content: `Reassigned on queue pause: "${internalNotes.trim()}"`,
              authorName: reassignedByName,
              authorRole: reassignedByRole
            }
          });
        } catch (e) {}
      }

      // Cascade Round-Robin ownership & WhatsApp signature updates
      try {
        const linkedConvs = await prisma.whatsAppConversation.findMany({
          where: { leadId: { in: leadIds } }
        });
        const leadMap = new Map(leads.map(l => [l.id, l]));
        for (const conv of linkedConvs) {
          await prisma.whatsAppConversation.update({
            where: { id: conv.id },
            data: {
              assignedUserId: recipient.id,
              assignedUserName: recipient.name,
              channelNumber: recipient.whatsappPhone || recipient.phone || '+91-7030914657'
            }
          });
          const convLead = conv.leadId ? leadMap.get(conv.leadId) : null;
          if (convLead) {
            const latestAiOutbound = await prisma.whatsAppMessage.findFirst({
              where: {
                conversationId: conv.id,
                direction: 'OUTBOUND',
                OR: [{ aiGenerated: true }, { senderType: 'AI_BOT' }]
              },
              orderBy: { createdAt: 'desc' }
            });
            if (latestAiOutbound) {
              const pkg = FirstResponseService.generateFirstResponsePackage(convLead, recipient);
              await prisma.whatsAppMessage.update({
                where: { id: latestAiOutbound.id },
                data: { body: pkg.whatsAppText }
              });
            }
          }
        }
      } catch (waErr) {
        console.warn('Notice: Could not cascade Round-Robin reassignment to WhatsApp:', waErr);
      }
    }

    // Recalculate source user remaining count
    const remainingCount = await prisma.lead.count({ where: { assignedUserId: sourceUserId } });
    await prisma.user.update({
      where: { id: sourceUserId },
      data: { assignedLeadsCount: remainingCount }
    });

    LeadAutomationOrchestrator.broadcastEvent('LEADS_BULK_REASSIGNED', {
      sourceUserId,
      sourceUserName: sourceUser.name,
      mode: 'ROUND_ROBIN',
      count: leads.length,
      distributionSummary
    });

    return {
      success: true,
      reassignedCount: leads.length,
      distributionSummary,
      message: `Successfully redistributed ${leads.length} leads across ${availableSalesTeam.length} sales engineers.`
    };
  }
}
