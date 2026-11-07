import { prisma } from '../db';
import { UserService } from './userService';
import { LeadAutomationOrchestrator } from './leadAutomation';

export interface ReassignPayload {
  leadId: string;
  targetUserId: string;
  reassignedByName?: string;
  reassignedByRole?: string;
  internalNotes: string; // Mandatory internal discussion note
}

export class LeadDistributionService {
  /**
   * Automatically select the next sales engineer in line via Round-Robin
   * Filters by active sales staff with lead assignment enabled, sorted by oldest lastLeadAssignedAt
   */
  public static async getNextRoundRobinSalesPerson(): Promise<{ id: string; name: string } | null> {
    try {
      const salesTeam = await UserService.getAvailableSalesTeam();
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
      return { id: selectedUser.id, name: selectedUser.name };
    } catch (err: any) {
      console.warn('Notice: Round-robin selection:', err.message);
      return null;
    }
  }

  /**
   * Reassign a lead from one team member to another with internal discussion notes
   */
  public static async reassignLead(payload: ReassignPayload): Promise<{ success: boolean; lead: any; message: string }> {
    const { leadId, targetUserId, reassignedByName = 'Sales Engineer', reassignedByRole = 'SALES', internalNotes } = payload;

    if (!internalNotes || internalNotes.trim().length === 0) {
      throw new Error('Internal discussion / handoff note is mandatory for lead reassignment.');
    }

    const [lead, targetUser] = await Promise.all([
      prisma.lead.findUnique({ where: { id: leadId } }),
      prisma.user.findUnique({ where: { id: targetUserId } })
    ]);

    if (!lead) {
      throw new Error(`Lead with ID ${leadId} not found.`);
    }

    if (!targetUser) {
      throw new Error(`Target user with ID ${targetUserId} not found.`);
    }

    const previousAssignee = lead.assignedTo || 'Unassigned';

    // Update lead assignment
    const updatedLead = await prisma.lead.update({
      where: { id: leadId },
      data: {
        assignedUserId: targetUser.id,
        assignedTo: targetUser.name,
        assignedAt: new Date(),
        reassignedBy: reassignedByName,
        reassignedNotes: internalNotes.trim()
      },
      include: {
        assignedUser: true
      }
    });

    // Update target user assigned leads counter
    await prisma.user.update({
      where: { id: targetUser.id },
      data: {
        assignedLeadsCount: { increment: 1 },
        lastLeadAssignedAt: new Date()
      }
    });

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
}
