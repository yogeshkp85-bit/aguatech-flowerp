import { Router } from 'express';
import { prisma } from '../db';
import { AiWhatsAppBotService } from '../services/aiWhatsAppBot';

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

// 6. Meta / Twilio Webhook Receiver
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

// 7. Simulate Customer Message (For Interactive UI Demo & Manual Testing)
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
