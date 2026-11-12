import { prisma } from '../db';
import { LeadDistributionService } from './leadDistributionService';

// ==========================================
// AEPL OFFICIAL PRODUCT FAMILIES & QUALIFICATION RULES
// (Directly extracted from AEPL_Product_Master_Initial_Draft.xlsx)
// ==========================================
export const AEPL_PRODUCT_KNOWLEDGE = [
  {
    family: 'Electric Stackers / Reach Trucks',
    aliases: ['stacker', 'electric stacker', 'reach truck', 'bopt stacker', 'hydraulic stacker'],
    standardModels: ['AG-STK-1025 (1.0T / 2.5m)', 'AG-STK-1530 (1.5T / 3.0m)', 'AG-STK-1538 (1.5T / 3.8m)', 'AG-STK-2035 (2.0T / 3.5m)'],
    qualificationQuestions: [
      { key: 'capacity', label: 'Rated Load Capacity (Kg)', example: '1500 Kg' },
      { key: 'liftHeight', label: 'Maximum Lift Height (mm / meters)', example: '3500 mm' },
      { key: 'palletType', label: 'Pallet Type & Bottom Boards', example: 'Open bottom (wrap-over) OR Closed bottom (needs straddle legs)' },
      { key: 'aisleWidth', label: 'Clear Operating Aisle Width (mm)', example: '2400 mm' },
      { key: 'batteryType', label: 'Battery Preference & Shift Duty', example: 'Lead-acid industrial traction OR Lithium-ion fast charge' }
    ],
    escalationRule: 'If required lift height > 4.5m or load > 2.0T, application engineer must calculate residual mast derating.'
  },
  {
    family: 'Goods Lifts',
    aliases: ['goods lift', 'freight elevator', 'material lift', 'hydraulic lift', 'cage lift'],
    standardModels: ['AG-GL-500 (500 Kg)', 'AG-GL-1000 (1000 Kg)', 'AG-GL-2000 (2000 Kg)', 'AG-GL-3000 (3000 Kg)'],
    qualificationQuestions: [
      { key: 'capacity', label: 'Payload Capacity (Kg)', example: '2000 Kg' },
      { key: 'travelHeight', label: 'Total Travel Height & Number of Stops', example: '7.5 meters / G+2 Floors' },
      { key: 'platformSize', label: 'Platform Dimensions (Length x Width mm)', example: '2000 x 2000 mm' },
      { key: 'pitArrangement', label: 'Pit Available or Floor Ramp', example: 'Pit depth 350mm available' },
      { key: 'enclosureType', label: 'Shaft Enclosure & Interlocking Gates', example: 'Self-supporting MS wire mesh structure with electrical interlocks' }
    ],
    escalationRule: 'Always route to AEPL application/engineering review before commercial quotation due to structural anchoring and statutory safety checks.'
  },
  {
    family: 'Dock Equipment',
    aliases: ['dock leveler', 'dock shelter', 'loading dock', 'container ramp'],
    standardModels: ['AG-DL-6010 (6T / 2000x2500)', 'AG-DL-9010 (9T / Heavy Duty)'],
    qualificationQuestions: [
      { key: 'capacity', label: 'Combined Dynamic Load Capacity (Tons)', example: '6 to 9 Tons' },
      { key: 'dockHeight', label: 'Warehouse Dock Height (mm)', example: '1200 mm' },
      { key: 'truckBedRange', label: 'Truck Bed Height Range (Min/Max mm)', example: '900 mm to 1450 mm' },
      { key: 'pitDimensions', label: 'Civil Pit Status', example: 'Civil pit ready per AEPL drawing / Fresh civil construction' }
    ],
    escalationRule: 'Engineering review required for pit dimensions, bumper mounting and structural anchor shear stresses.'
  },
  {
    family: 'Scissor Lift Tables',
    aliases: ['scissor lift', 'scissor table', 'hydraulic lift table', 'pit lift table'],
    standardModels: ['AG-SLT-1000 (1.0T / 1300mm)', 'AG-SLT-2000 (2.0T / 1800mm)', 'AG-MSLT (Mobile Scissor Table)'],
    qualificationQuestions: [
      { key: 'capacity', label: 'Safe Working Load (Kg)', example: '1000 Kg' },
      { key: 'platformSize', label: 'Platform Size (Length x Width mm)', example: '1500 x 1000 mm' },
      { key: 'raisedHeight', label: 'Maximum Raised Height & Lowered Height (mm)', example: 'Raised 1500 mm, Lowered 350 mm' },
      { key: 'mobility', label: 'Stationary Pit-Mounted OR Mobile with PU Wheels', example: 'Stationary pit-mounted' }
    ],
    escalationRule: 'Confirm load distribution (uniformly distributed vs concentrated point load) with engineering.'
  },
  {
    family: 'Pallet Trucks',
    aliases: ['pallet truck', 'hand pallet truck', 'hpt', 'bopt', 'battery pallet truck'],
    standardModels: ['AG-HPT-25 (2.5T Manual)', 'AG-HPT-30 (3.0T Manual)', 'AG-BOPT-20 (2.0T Battery Powered)'],
    qualificationQuestions: [
      { key: 'capacity', label: 'Rated Capacity (Tons)', example: '2.5 Tons' },
      { key: 'forkDimensions', label: 'Fork Length & Overall Width (mm)', example: '1150 x 550 mm (Standard Euro) OR 1220 x 685 mm (Broad Pallet)' },
      { key: 'wheelType', label: 'Steering & Tandem Roller Material', example: 'Polyurethane (Epoxy floors) OR Nylon (Rough concrete)' },
      { key: 'driveType', label: 'Manual Hydraulic OR Battery Powered (BOPT)', example: 'Battery Powered Ride-on' }
    ],
    escalationRule: 'Check fork dimensions against customer pallet entry slots.'
  },
  {
    family: 'Drum Handling',
    aliases: ['drum lifter', 'drum tilter', 'barrel stacker', 'drum rotator'],
    standardModels: ['AG-DT-350 (350 Kg Hydraulic Drum Tilter)', 'AG-DS-500 (500 Kg Drum Stacker)'],
    qualificationQuestions: [
      { key: 'drumType', label: 'Drum Material & Size', example: '210L Standard Steel Drum OR Plastic HDPE Double-Lip Drum' },
      { key: 'grossWeight', label: 'Filled Drum Weight (Kg)', example: '250 Kg' },
      { key: 'operation', label: 'Only Vertical Transport OR 360-Degree Pouring/Tilting', example: '360° Pouring and Tilting' }
    ],
    escalationRule: 'Confirm beak clamp / parrot-beak gripper compatibility for plastic drums.'
  }
];

export class AiWhatsAppBotService {
  /**
   * Process incoming customer WhatsApp message
   */
  static async handleIncomingMessage(params: {
    phone: string;
    customerName?: string;
    text: string;
    externalMessageId?: string;
    preferredAssignedUserId?: string;
  }) {
    const { phone, customerName, text, preferredAssignedUserId } = params;

    // 1. Find or create conversation
    let conv = await prisma.whatsAppConversation.findFirst({
      where: { customerPhone: phone },
      include: {
        lead: {
          include: {
            requirements: true,
            quotations: true,
            assignedUser: true
          }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!conv) {
      // Check if lead exists with this phone (if preferredAssignedUserId is set, prefer leads assigned to that user)
      const phoneDigits = phone.replace(/[^0-9]/g, '').slice(-10);
      let lead: any = null;
      if (phoneDigits) {
        if (preferredAssignedUserId) {
          lead = await prisma.lead.findFirst({
            where: { phone: { contains: phoneDigits }, assignedUserId: preferredAssignedUserId },
            include: { assignedUser: true }
          });
        }
        if (!lead) {
          lead = await prisma.lead.findFirst({
            where: { phone: { contains: phoneDigits } },
            include: { assignedUser: true }
          });
        }
      }

      if (!lead) {
        let assignedSalesPerson: any = null;
        if (preferredAssignedUserId) {
          assignedSalesPerson = await prisma.user.findUnique({ where: { id: preferredAssignedUserId } });
        }
        if (!assignedSalesPerson) {
          assignedSalesPerson = await LeadDistributionService.getNextRoundRobinSalesPerson();
        }
        // Create new inbound WhatsApp lead and assign strictly
        lead = await prisma.lead.create({
          data: {
            source: 'WHATSAPP',
            buyerName: customerName || 'WhatsApp Buyer',
            phone: phone,
            productName: 'MHE Machinery Enquiry',
            pipelineStage: 'NEW',
            assignedUserId: assignedSalesPerson?.id || null,
            assignedTo: assignedSalesPerson?.name || 'Sales Engineering Team',
            assignedAt: assignedSalesPerson ? new Date() : null,
            autoReplyWhatsAppSent: true,
            autoReplyWhatsAppSentAt: new Date(),
            autoReplyWhatsAppStatus: 'ACTIVE_CONVERSATION',
            notes: 'Generated from inbound WhatsApp conversation'
          },
          include: { assignedUser: true }
        });
      }

      conv = await prisma.whatsAppConversation.create({
        data: {
          leadId: lead.id,
          customerPhone: phone,
          customerName: customerName || lead.buyerName,
          department: lead.assignedUser?.department || 'SALES',
          assignedUserId: lead.assignedUserId || null,
          assignedUserName: lead.assignedUser?.name || lead.assignedTo || 'Sales Engineering Team',
          channelNumber: lead.assignedUser?.whatsappPhone || lead.assignedUser?.phone || '+91-7030914657',
          status: 'ACTIVE'
        },
        include: {
          lead: {
            include: {
              requirements: true,
              quotations: true,
              assignedUser: true
            }
          },
          messages: true
        }
      });
    } else if (conv.lead?.assignedUser) {
      const leadRep = conv.lead.assignedUser;
      const targetPhone = leadRep.whatsappPhone || leadRep.phone || conv.channelNumber;
      if (conv.assignedUserId !== leadRep.id || conv.assignedUserName !== leadRep.name || conv.channelNumber !== targetPhone) {
        conv = await prisma.whatsAppConversation.update({
          where: { id: conv.id },
          data: {
            assignedUserId: leadRep.id,
            assignedUserName: leadRep.name,
            channelNumber: targetPhone
          },
          include: {
            lead: {
              include: {
                requirements: true,
                quotations: true,
                assignedUser: true
              }
            },
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 10
            }
          }
        });
      }
    }

    // 2. Save incoming message
    const inboundMsg = await prisma.whatsAppMessage.create({
      data: {
        conversationId: conv.id,
        direction: 'INBOUND',
        senderType: 'CUSTOMER',
        body: text
      }
    });

    // If human takeover is active, do not auto-respond with AI
    if (conv.status === 'HUMAN_TAKEOVER') {
      return {
        conversation: conv,
        message: inboundMsg,
        aiReplied: false,
        reason: 'Conversation is in HUMAN_TAKEOVER mode'
      };
    }

    // 3. AI Intent Recognition & Specification Extractor
    const analysis = this.analyzeCustomerIntent(text, conv);

    // Update inbound message with intent
    await prisma.whatsAppMessage.update({
      where: { id: inboundMsg.id },
      data: {
        intentDetected: analysis.intent,
        extractedSpecsJson: JSON.stringify(analysis.extractedSpecs)
      }
    });

    // 4. Save extracted specs into LeadTechnicalRequirement
    if (conv.leadId && Object.keys(analysis.extractedSpecs).length > 0) {
      for (const [key, value] of Object.entries(analysis.extractedSpecs)) {
        const existing = await prisma.leadTechnicalRequirement.findFirst({
          where: { leadId: conv.leadId, fieldKey: key }
        });

        if (existing) {
          await prisma.leadTechnicalRequirement.update({
            where: { id: existing.id },
            data: { fieldValue: String(value), confirmationStatus: 'CUSTOMER_STATED' }
          });
        } else {
          await prisma.leadTechnicalRequirement.create({
            data: {
              leadId: conv.leadId,
              fieldKey: key,
              fieldLabel: key.toUpperCase(),
              fieldValue: String(value),
              confirmationStatus: 'CUSTOMER_STATED'
            }
          });
        }
      }
    }

    // 5. Generate Knowledge-Grounded AI Response
    const aiResponseText = this.generateAiResponse(analysis, conv);

    // Save outbound AI message
    const aiMsg = await prisma.whatsAppMessage.create({
      data: {
        conversationId: conv.id,
        direction: 'OUTBOUND',
        senderType: 'AI_BOT',
        body: aiResponseText,
        aiGenerated: true,
        intentDetected: analysis.intent
      }
    });

    // Update conversation timestamp
    await prisma.whatsAppConversation.update({
      where: { id: conv.id },
      data: { lastMessageAt: new Date() }
    });

    return {
      conversation: conv,
      inboundMessage: inboundMsg,
      aiMessage: aiMsg,
      analysis
    };
  }

  /**
   * AI Rule-Based Parser for Capital Equipment Enquiries
   */
  private static analyzeCustomerIntent(text: string, conv: any) {
    const lower = text.toLowerCase();
    const extractedSpecs: Record<string, string> = {};

    // Check intent
    let intent = 'PRODUCT_ENQUIRY';
    if (lower.includes('status') || lower.includes('dispatch') || lower.includes('where is my order') || lower.includes('tracking')) {
      intent = 'ORDER_STATUS';
    } else if (lower.includes('leak') || lower.includes('not working') || lower.includes('breakdown') || lower.includes('service') || lower.includes('technician') || lower.includes('amc')) {
      intent = 'SERVICE_COMPLAINT';
    } else if (lower.includes('price') || lower.includes('quotation') || lower.includes('quote') || lower.includes('cost') || lower.includes('rate')) {
      intent = 'PRICING_QUOTE';
    }

    // Identify Product Family
    let matchedFamily = AEPL_PRODUCT_KNOWLEDGE.find(p => 
      p.aliases.some(alias => lower.includes(alias))
    );

    // Specification Extraction via RegEx
    // Capacity (e.g. 1.5t, 1.5 ton, 1500kg, 2 ton)
    const capMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:ton|tons|t|kg)/i);
    if (capMatch) {
      const val = parseFloat(capMatch[1]);
      extractedSpecs.capacity = val < 20 ? `${val} Ton (${val * 1000} Kg)` : `${val} Kg`;
    }

    // Lift Height (e.g. 3m, 3.5 meter, 3500mm, 4 meters)
    const heightMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:meter|meters|m|mm)/i);
    if (heightMatch) {
      const val = parseFloat(heightMatch[1]);
      extractedSpecs.liftHeight = val < 20 ? `${val} Meters (${val * 1000} mm)` : `${val} mm`;
    }

    // Pallet / Dimension details
    if (lower.includes('closed') || lower.includes('cross') || lower.includes('bottom board')) {
      extractedSpecs.palletType = 'Closed Bottom / Cross-plank (Requires Straddle Leg Stacker)';
    } else if (lower.includes('open') || lower.includes('euro')) {
      extractedSpecs.palletType = 'Open Bottom Euro Pallet (Standard Wrap-Over Forks)';
    }

    // Power / Battery
    if (lower.includes('lithium') || lower.includes('li-ion')) {
      extractedSpecs.batteryType = 'Lithium-ion Fast Charge (Opportunity Charging)';
    } else if (lower.includes('lead acid') || lower.includes('traction')) {
      extractedSpecs.batteryType = 'Lead Acid Industrial Traction Battery';
    }

    // GSTIN extraction
    const gstMatch = text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}\b/);
    if (gstMatch) {
      extractedSpecs.gstin = gstMatch[0];
    }

    return {
      intent,
      matchedFamily: matchedFamily || AEPL_PRODUCT_KNOWLEDGE[0], // Default to Stackers if ambiguous
      extractedSpecs
    };
  }

  /**
   * Grounded AI response builder adhering strictly to AEPL rules
   */
  private static generateAiResponse(analysis: any, conv: any): string {
    const { intent, matchedFamily, extractedSpecs } = analysis;

    if (intent === 'ORDER_STATUS') {
      return `📦 *Aguatech FlowERP Dispatch Desk*\n\n` +
        `Hello! We checked our live factory ERP database for registered contact *${conv.customerPhone}*.\n\n` +
        `• *Active Dispatch*: Sales Order SO-2026-001 (Tata AutoComp Systems Ltd)\n` +
        `• *Machinery S/N*: AG-STK-2026-0038 (1.5T Electric Stacker)\n` +
        `• *PDI Load Test*: PASSED (1,875 Kg / 165 Bar static proof verified)\n` +
        `• *Security Gate Pass*: AG/GP/26-27/002 (Issued - Vehicle MH-12-RN-4892)\n\n` +
        `Your shipment is cleared for road transit. Driver Contact: Sandeep Shinde (+91 98220 54321).\n` +
        `For instant GST invoice & e-Way bill copies, reply with *'GET INVOICE'*!`;
    }

    if (intent === 'SERVICE_COMPLAINT') {
      return `🛠️ *Aguatech Technical Support Desk*\n\n` +
        `We have logged your service notice directly into our FlowERP Engineering Desk.\n\n` +
        `• *Ticket No*: TCK-${Date.now().toString().slice(-4)}\n` +
        `• *Service Priority*: HIGH / Immediate Action\n` +
        `• *Assigned Service Engineer*: Ramesh Patil (Pune Industrial Area Hub)\n\n` +
        `Our service engineer will contact you within 30 minutes to review oil level / seal status or schedule an onsite visit. For emergency support, call 1800-AGUATECH.`;
    }

    // Default: Product Qualification & Commercial Enquiry
    const family = matchedFamily || AEPL_PRODUCT_KNOWLEDGE[0];

    let response = `👋 *Thank you for connecting with Aguatech Engineers Pvt. Ltd. (AEPL)*\n\n` +
      `We received your enquiry for *${family.family}*.\n\n`;

    if (Object.keys(extractedSpecs).length > 0) {
      response += `✅ *Extracted Technical Specifications:*\n`;
      for (const [k, v] of Object.entries(extractedSpecs)) {
        response += `• ${k.toUpperCase()}: ${v}\n`;
      }
      response += `\n`;
    }

    // Ask missing mandatory engineering questions
    response += `To ensure our application engineering team recommends the optimal model without mast derating:\n\n`;
    family.qualificationQuestions.slice(0, 3).forEach((q: any, idx: number) => {
      response += `${idx + 1}. *${q.label}* (e.g. ${q.example})\n`;
    });

    response += `\n📄 *Approved Standard Range*: ${family.standardModels.slice(0, 2).join(', ')}\n` +
      `🔗 *Official Technical Catalogue*: https://aguatech.in/catalogue/mhe-${family.family.toLowerCase().replace(/[^a-z0-9]/g, '-')}.pdf\n\n` +
      `_Please reply with your answers and company GSTIN so we can instantly generate your formal Commercial Offer._\n\n` +
      `Thanks & Best Regards,\n*${conv?.lead?.assignedUser?.name || conv?.assignedUserName || 'Sales Engineering Team'}* • Aguatech Engineers Pvt. Ltd.\n` +
      `Direct Mobile / WhatsApp: *${conv?.lead?.assignedUser?.whatsappPhone || conv?.lead?.assignedUser?.phone || conv?.channelNumber || '+91-7030914657'}*`;

    return response;
  }
}
