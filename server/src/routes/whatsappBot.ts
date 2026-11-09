import { Router } from 'express';
import { prisma } from '../db';
import { AiWhatsAppBotService } from '../services/aiWhatsAppBot';
import { WhatsAppService } from '../services/whatsappService';

const router = Router();

// 1. List all WhatsApp Conversations
router.get('/conversations', async (req, res) => {
  try {
    const conversations = await prisma.whatsAppConversation.findMany({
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
      orderBy: { lastMessageAt: 'desc' }
    });

    res.json(conversations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Get specific Conversation with full message history and specs
router.get('/conversations/:id', async (req, res) => {
  try {
    const conversation = await prisma.whatsAppConversation.findUnique({
      where: { id: req.params.id },
      include: {
        lead: {
          include: {
            requirements: true,
            quotations: true
          }
        },
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json(conversation);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Human Takeover / Agent Reply
router.post('/conversations/:id/reply', async (req, res) => {
  try {
    const { body } = req.body;
    if (!body) return res.status(400).json({ error: 'Message body is required' });

    const message = await prisma.whatsAppMessage.create({
      data: {
        conversationId: req.params.id,
        direction: 'OUTBOUND',
        senderType: 'SALES_ENGINEER',
        body,
        aiGenerated: false
      }
    });

    await prisma.whatsAppConversation.update({
      where: { id: req.params.id },
      data: {
        status: 'HUMAN_TAKEOVER',
        lastMessageAt: new Date()
      }
    });

    res.json(message);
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
      status: isLive ? (phoneId && token ? 'CONNECTED_LIVE' : 'MISSING_CREDENTIALS') : 'SAFE_SIMULATION_ACTIVE'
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
      isLive = false
    } = req.body;

    const entries = [
      { key: 'WHATSAPP_PROVIDER', value: String(provider) },
      { key: 'WHATSAPP_PHONE_ID', value: String(phoneId).trim() },
      { key: 'WHATSAPP_WABA_ID', value: String(wabaId).trim() },
      { key: 'WHATSAPP_TOKEN', value: String(token).trim() },
      { key: 'WHATSAPP_VERIFY_TOKEN', value: String(verifyToken).trim() },
      { key: 'WHATSAPP_BUSINESS_PHONE', value: String(businessPhone).trim() },
      { key: 'ENABLE_LIVE_CUSTOMER_WHATSAPP', value: isLive ? 'true' : 'false' }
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
