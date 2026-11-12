import { Router } from 'express';
import { prisma } from '../db';
import { AiWhatsAppBotService } from '../services/aiWhatsAppBot';
import { WhatsAppService } from '../services/whatsappService';
import { LeadWhatsAppSyncService } from '../services/leadWhatsAppSyncService';
import { FirstResponseService } from '../services/firstResponseService';

const router = Router();

// 1. List WhatsApp Conversations with Department & User Filtering + Dynamic Lead Search
router.get('/conversations', async (req, res) => {
  try {
    const { department, assignedUserId, search } = req.query;

    // If search term is provided, execute full-pipeline search across conversations AND CRM leads
    if (search && String(search).trim()) {
      const results = await LeadWhatsAppSyncService.searchAndEnsureConversations(
        String(search).trim(),
        department ? String(department) : undefined,
        assignedUserId ? String(assignedUserId) : undefined
      );
      return res.json(results);
    }

    // Auto-ensure initial sync if thread count is low
    const existingCount = await prisma.whatsAppConversation.count();
    if (existingCount < 25) {
      await LeadWhatsAppSyncService.syncRecentLeads(50);
    }

    const where: any = {};
    if (department && department !== 'ALL') {
      where.department = String(department);
    }
    if (assignedUserId && assignedUserId !== 'ALL') {
      where.assignedUserId = String(assignedUserId);
    }

    const conversations = await prisma.whatsAppConversation.findMany({
      where,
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
      take: 100
    });

    res.json(conversations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1b. Explicit On-Demand Sync: Ingest all CRM marketplace leads into WhatsApp Conversations
router.post('/sync-crm-leads', async (req, res) => {
  try {
    const limit = Number(req.body.limit) || 150;
    const syncedCount = await LeadWhatsAppSyncService.syncRecentLeads(limit);
    const totalConversations = await prisma.whatsAppConversation.count();
    res.json({
      success: true,
      syncedCount,
      totalConversations,
      message: `Successfully synchronized ${syncedCount} CRM leads with verified phone numbers into WhatsApp Console.`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Get specific Conversation with full message history, specs, and dynamic AI reply package
router.get('/conversations/:id', async (req, res) => {
  try {
    const conversation = await prisma.whatsAppConversation.findUnique({
      where: { id: req.params.id },
      include: {
        lead: {
          include: {
            requirements: true,
            quotations: true,
            assignedUser: true
          }
        },
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    // Generate dynamic First Response Package if linked to a CRM lead
    let firstResponsePackage: any = null;
    if (conversation.lead) {
      try {
        firstResponsePackage = FirstResponseService.generateFirstResponsePackage(
          conversation.lead,
          conversation.lead.assignedUser
        );
      } catch (e) {}
    }

    res.json({
      ...conversation,
      firstResponsePackage
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Human Takeover / Agent Reply with Staff Signature & Channel Line
router.post('/conversations/:id/reply', async (req, res) => {
  try {
    const { body, senderName, senderType = 'SALES_ENGINEER', channelNumber } = req.body;
    if (!body) return res.status(400).json({ error: 'Message body is required' });

    const message = await prisma.whatsAppMessage.create({
      data: {
        conversationId: req.params.id,
        direction: 'OUTBOUND',
        senderType: senderType || 'SALES_ENGINEER',
        body,
        aiGenerated: false
      }
    });

    await prisma.whatsAppConversation.update({
      where: { id: req.params.id },
      data: {
        status: 'HUMAN_TAKEOVER',
        lastMessageAt: new Date(),
        assignedUserName: senderName || undefined,
        channelNumber: channelNumber || undefined
      }
    });

    res.json(message);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3b. Reassign Conversation to another Staff Member / Department
router.post('/conversations/:id/reassign', async (req, res) => {
  try {
    const { assignedUserId, assignedUserName, department, channelNumber } = req.body;
    const conversation = await prisma.whatsAppConversation.update({
      where: { id: req.params.id },
      data: {
        assignedUserId: assignedUserId || null,
        assignedUserName: assignedUserName || null,
        department: department || 'SALES',
        channelNumber: channelNumber || undefined
      }
    });
    res.json(conversation);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3c. Multi-User & Department Channels Directory
router.get('/channels', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }]
    });

    const conversations = await prisma.whatsAppConversation.findMany({
      select: { id: true, assignedUserId: true, department: true }
    });

    const userConvCount: Record<string, number> = {};
    const deptConvCount: Record<string, number> = {};

    conversations.forEach(c => {
      if (c.assignedUserId) {
        userConvCount[c.assignedUserId] = (userConvCount[c.assignedUserId] || 0) + 1;
      }
      const dept = c.department || 'SALES';
      deptConvCount[dept] = (deptConvCount[dept] || 0) + 1;
    });

    // Company Central Gateway / AI Bot Line
    const centralChannel = {
      id: 'CENTRAL_GATEWAY',
      name: 'Central AI Inbound Gateway & Qualifier',
      department: 'INBOUND_AI',
      role: 'INBOUND_AI',
      designation: '24/7 Autonomous Qualifier & Inquiry Dispatcher',
      phone: '+91-7030914657',
      whatsappPhone: '+91-7030914657',
      whatsappStatus: 'CONNECTED',
      isCentral: true,
      conversationsCount: deptConvCount['INBOUND_AI'] || 0,
      description: 'Central company WhatsApp line. Handles fresh leads from IndiaMART, TradeIndia, and website 24/7 before routing to sales.'
    };

    const channels = users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
      designation: u.designation || `${u.role} Representative`,
      phone: u.phone,
      whatsappPhone: u.whatsappPhone || u.phone || '+91-7030914657',
      whatsappStatus: u.whatsappStatus || 'CONNECTED',
      avatar: u.avatar,
      assignedLeadsCount: u.assignedLeadsCount,
      conversationsCount: userConvCount[u.id] || 0,
      isCentral: false,
      signature: `*${u.name}* • ${u.designation || u.role}\nAGUATECH ENGINEERS PVT. LTD.\nDirect WhatsApp: ${u.whatsappPhone || u.phone}`
    }));

    res.json({
      central: centralChannel,
      channels,
      departmentSummary: {
        ALL: conversations.length,
        SALES: deptConvCount['SALES'] || 0,
        SERVICE: deptConvCount['SERVICE'] || 0,
        ACCOUNTS: deptConvCount['ACCOUNTS'] || 0,
        MANAGEMENT: deptConvCount['MANAGEMENT'] || 0
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3d. Update Channel Settings (Phone / Status)
router.post('/channels/:userId/update', async (req, res) => {
  try {
    const { userId } = req.params;
    const { whatsappPhone, whatsappStatus } = req.body;

    if (userId === 'CENTRAL_GATEWAY') {
      await prisma.systemConfig.upsert({
        where: { key: 'WHATSAPP_BUSINESS_PHONE' },
        update: { value: whatsappPhone },
        create: { key: 'WHATSAPP_BUSINESS_PHONE', value: whatsappPhone }
      });
      return res.json({ success: true, message: 'Central WhatsApp line updated' });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        whatsappPhone,
        whatsappStatus: whatsappStatus || undefined
      }
    });

    res.json({ success: true, user: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3e. Test Dispatch from a Specific Channel
router.post('/channels/:userId/test', async (req, res) => {
  try {
    const { userId } = req.params;
    const { recipientPhone, testText } = req.body;

    if (!recipientPhone) {
      return res.status(400).json({ error: 'Recipient phone is required' });
    }

    let senderName = 'AEPL Central AI';
    let senderRole = 'Company Gateway';
    let senderPhone = '+91-7030914657';

    if (userId !== 'CENTRAL_GATEWAY') {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        senderName = user.name;
        senderRole = user.designation || user.role;
        senderPhone = user.whatsappPhone || user.phone || '+91-7030914657';
      }
    }

    const formattedTest = testText ||
      `*FlowERP Multi-Channel WhatsApp Verified Dispatch*\n\n` +
      `Channel Line: *${senderName}* (${senderRole})\n` +
      `Direct WhatsApp: *${senderPhone}*\n` +
      `Status: Channel Connected & Operational ✅\n\n` +
      `*AGUATECH ENGINEERS PVT. LTD. (AEPL)*\nWagholi, Pune, Maharashtra\nTimestamp: ${new Date().toLocaleTimeString('en-IN')}`;

    const dispatchRes = await WhatsAppService.sendCustomMessage({
      toPhone: recipientPhone,
      message: formattedTest
    });

    res.json({
      success: dispatchRes.success,
      channel: { senderName, senderRole, senderPhone },
      recipient: recipientPhone,
      message: formattedTest,
      status: dispatchRes.status
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Update Conversation Status
router.patch('/conversations/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const conversation = await prisma.whatsAppConversation.update({
      where: { id: req.params.id },
      data: { status }
    });
    res.json(conversation);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Convert WhatsApp Specs into a formal FlowERP Quotation
router.post('/conversations/:id/convert-to-quote', async (req, res) => {
  try {
    const conv = await prisma.whatsAppConversation.findUnique({
      where: { id: req.params.id },
      include: {
        lead: {
          include: { requirements: true }
        }
      }
    });

    if (!conv || !conv.lead) {
      return res.status(400).json({ error: 'Conversation has no associated lead' });
    }

    const year = new Date().getFullYear();
    const count = await prisma.quotation.count();
    const quotationNumber = `AG/QT/${year}-${(year + 1).toString().slice(-2)}/${(count + 1).toString().padStart(4, '0')}`;

    // Compile specification summary
    const specDetails = conv.lead.requirements
      .map(r => `${r.fieldKey.toUpperCase()}: ${r.fieldValue}`)
      .join(' | ') || 'Standard MHE Specification';

    const basePrice = 285000.0;
    const taxRate = 18.0;
    const taxAmount = (basePrice * taxRate) / 100;
    const totalAmount = basePrice + taxAmount;

    const quotation = await prisma.quotation.create({
      data: {
        leadId: conv.lead.id,
        quotationNumber,
        customerName: conv.customerName || conv.lead.buyerName || 'Valued Industrial Customer',
        customerPhone: conv.customerPhone,
        customerEmail: conv.lead.email || undefined,
        status: 'DRAFT',
        subTotal: basePrice,
        taxableAmount: basePrice,
        cgstAmount: taxAmount / 2,
        sgstAmount: taxAmount / 2,
        igstAmount: 0,
        grandTotal: totalAmount,
        paymentTerms: '50% Advance with PO, 50% Against Proforma Invoice Prior to Dispatch',
        deliveryTerms: 'Ex-Works Wagholi Pune (Freight to buyer scope)',
        warrantyTerms: '12 Months Comprehensive Standard Manufacturer Warranty',
        customerScope: 'Unloading at site, 415V 3-Phase power supply & certified forklift driver for commissioning',
        items: {
          create: [
            {
              description: `AEPL Electric Stacker - ${specDetails}`,
              quantity: 1,
              unitRate: basePrice,
              taxableRate: basePrice,
              gstPercent: taxRate,
              totalAmount: totalAmount,
              hsnCode: '8427',
              itemSpecsJson: JSON.stringify(conv.lead.requirements)
            }
          ]
        }
      },
      include: { items: true }
    });

    // Update lead stage to QUALIFIED
    await prisma.lead.update({
      where: { id: conv.lead.id },
      data: { pipelineStage: 'QUALIFIED' }
    });

    res.json(quotation);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Meta Webhook Verification Handshake (Required by Meta Cloud API)
router.get('/webhook', (req, res) => {
  try {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'aepl_flowerp_wa_2026';

    if (mode === 'subscribe' && token === verifyToken) {
      console.log(' Meta WhatsApp Webhook handshake successful with challenge:', challenge);
      return res.status(200).send(challenge);
    }
    console.warn(' Meta WhatsApp Webhook verification mismatch:', { mode, token, expected: verifyToken });
    return res.status(403).send('Verification token mismatch');
  } catch (err: any) {
    return res.status(500).send(err.message);
  }
});

// 7. Meta / Twilio Webhook Receiver
router.post('/webhook', async (req, res) => {
  try {
    // Meta Cloud API or Twilio payload format adapter
    const phone = req.body.From || req.body.phone || req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.from || '+919890012345';
    const text = req.body.Body || req.body.text || req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.text?.body || 'Hello AEPL';
    const customerName = req.body.ProfileName || req.body.customerName || 'WhatsApp Customer';

    const result = await AiWhatsAppBotService.handleIncomingMessage({
      phone,
      customerName,
      text
    });

    res.json({ success: true, result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Get WhatsApp Integration Configuration
router.get('/config', async (req, res) => {
  try {
    const configs = await prisma.systemConfig.findMany({
      where: {
        key: {
          in: [
            'WHATSAPP_PROVIDER',
            'WHATSAPP_PHONE_ID',
            'WHATSAPP_WABA_ID',
            'WHATSAPP_TOKEN',
            'WHATSAPP_VERIFY_TOKEN',
            'WHATSAPP_BUSINESS_PHONE',
            'ENABLE_LIVE_CUSTOMER_WHATSAPP'
          ]
        }
      }
    });

    const configMap: Record<string, string> = {};
    configs.forEach(c => { configMap[c.key] = c.value; });

    const provider = configMap['WHATSAPP_PROVIDER'] || 'META_CLOUD_API';
    const phoneId = configMap['WHATSAPP_PHONE_ID'] || process.env.WHATSAPP_PHONE_ID || '';
    const wabaId = configMap['WHATSAPP_WABA_ID'] || process.env.WHATSAPP_WABA_ID || '';
    const token = configMap['WHATSAPP_TOKEN'] || process.env.WHATSAPP_TOKEN || '';
    const verifyToken = configMap['WHATSAPP_VERIFY_TOKEN'] || process.env.WHATSAPP_VERIFY_TOKEN || 'aepl_flowerp_wa_2026';
    const businessPhone = configMap['WHATSAPP_BUSINESS_PHONE'] || process.env.SALES_MANAGER_PRIMARY_PHONE || '+91 7030914657';
    const isLive = (configMap['ENABLE_LIVE_CUSTOMER_WHATSAPP'] || process.env.ENABLE_LIVE_CUSTOMER_WHATSAPP) === 'true';

    // Auto-detect public host / tunnel or default
    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const webhookUrl = `${protocol}://${host}/api/whatsapp/webhook`;

    // Monthly Quota Guard Metrics
    const quota = await WhatsAppService.checkMonthlyQuota();

    return res.json({
      provider,
      phoneId,
      wabaId,
      hasToken: Boolean(token && token.trim().length > 0),
      maskedToken: token ? `${token.substring(0, 8)}...${token.slice(-6)}` : '',
      token: token,
      verifyToken,
      businessPhone,
      isLive,
      webhookUrl,
      status: isLive ? (phoneId && token ? 'CONNECTED_LIVE' : 'MISSING_CREDENTIALS') : 'SAFE_SIMULATION_ACTIVE',
      monthlyLimit: quota.monthlyLimit,
      currentMonthCount: quota.currentMonthCount,
      quotaRemaining: quota.quotaRemaining,
      monthLabel: quota.monthLabel,
      isQuotaExceeded: !quota.isWithinQuota,
      autoFallbackToWeb: quota.autoFallbackToWeb
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Save WhatsApp Integration Configuration
router.post('/config', async (req, res) => {
  try {
    const {
      provider = 'META_CLOUD_API',
      phoneId = '',
      wabaId = '',
      token = '',
      verifyToken = 'aepl_flowerp_wa_2026',
      businessPhone = '+91 7030914657',
      isLive = false,
      monthlyLimit = 1000,
      autoFallbackToWeb = true
    } = req.body;

    const entries = [
      { key: 'WHATSAPP_PROVIDER', value: String(provider) },
      { key: 'WHATSAPP_PHONE_ID', value: String(phoneId).trim() },
      { key: 'WHATSAPP_WABA_ID', value: String(wabaId).trim() },
      { key: 'WHATSAPP_TOKEN', value: String(token).trim() },
      { key: 'WHATSAPP_VERIFY_TOKEN', value: String(verifyToken).trim() },
      { key: 'WHATSAPP_BUSINESS_PHONE', value: String(businessPhone).trim() },
      { key: 'ENABLE_LIVE_CUSTOMER_WHATSAPP', value: isLive ? 'true' : 'false' },
      { key: 'WHATSAPP_MONTHLY_LIMIT', value: String(monthlyLimit || 1000) },
      { key: 'WHATSAPP_AUTO_FALLBACK_WEB', value: autoFallbackToWeb ? 'true' : 'false' }
    ];

    for (const item of entries) {
      await prisma.systemConfig.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: { key: item.key, value: item.value }
      });
    }

    // Sync to active Node process.env immediately
    process.env.WHATSAPP_PHONE_ID = String(phoneId).trim();
    process.env.WHATSAPP_TOKEN = String(token).trim();
    process.env.WHATSAPP_WABA_ID = String(wabaId).trim();
    process.env.WHATSAPP_VERIFY_TOKEN = String(verifyToken).trim();
    process.env.ENABLE_LIVE_CUSTOMER_WHATSAPP = isLive ? 'true' : 'false';

    return res.json({
      success: true,
      message: 'WhatsApp configuration updated successfully!',
      isLive,
      hasCredentials: Boolean(phoneId && token)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Send Live Test WhatsApp Message
router.post('/test-send', async (req, res) => {
  try {
    const { phone, message } = req.body;
    if (!phone) {
      return res.status(400).json({ error: 'Recipient phone number is required' });
    }

    const testMsg = message || ` *FlowERP WhatsApp Integration Test*\n\nThis is a verified test dispatch from Aguatech Engineers Pvt. Ltd. (AEPL) FlowERP system.\n\nTimestamp: ${new Date().toLocaleString('en-IN')}\nStatus: System Online & Operational `;

    const result = await WhatsAppService.sendCustomMessage({
      toPhone: phone,
      message: testMsg
    });

    return res.json({
      success: result.success,
      status: result.status,
      recipient: result.recipient,
      messageId: result.messageId,
      dispatchedText: result.formattedMessage,
      error: result.error
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Simulate Customer Message (For Interactive UI Demo & Manual Testing)
router.post('/simulate-incoming', async (req, res) => {
  try {
    const { phone, customerName, text } = req.body;
    if (!phone || !text) {
      return res.status(400).json({ error: 'phone and text are required' });
    }

    const result = await AiWhatsAppBotService.handleIncomingMessage({
      phone,
      customerName: customerName || 'Procurement In-Charge',
      text
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
