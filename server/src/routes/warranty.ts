import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { WhatsAppService } from '../services/whatsappService';

const router = Router();

// GET all warranties
router.get('/warranties', async (_req: Request, res: Response) => {
  try {
    const warranties = await prisma.warrantyRecord.findMany({
      orderBy: { endDate: 'asc' },
      include: {
        machineSerial: { include: { product: true } }
      }
    });
    return res.json({ warranties });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all AMC contracts
router.get('/amcs', async (_req: Request, res: Response) => {
  try {
    const amcs = await prisma.amcContract.findMany({
      orderBy: { endDate: 'asc' },
      include: {
        machineSerial: { include: { product: true } }
      }
    });
    return res.json({ amcs });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST send automated WhatsApp AMC renewal notice
router.post('/amcs/:id/send-renewal-alert', async (req: Request, res: Response) => {
  try {
    const amc = await prisma.amcContract.findUnique({
      where: { id: req.params.id },
      include: { machineSerial: { include: { product: true } } }
    });

    if (!amc || !amc.customerPhone) {
      return res.status(400).json({ error: 'AMC contract or customer phone missing' });
    }

    const company = process.env.COMPANY_NAME || 'AGUATECH ENGINEERS PVT. LTD.';
    const prodName = amc.machineSerial.product.name;
    const serial = amc.machineSerial.serialNumber;
    const expiryStr = amc.endDate.toISOString().split('T')[0];

    const message = 
`*Annual Maintenance Contract (AMC) Renewal Notice*
*${company}*

Dear *${amc.customerName}*,

This is a friendly reminder that your Comprehensive AMC for:
🚜 *Equipment:* ${prodName}
🔢 *Serial No:* ${serial}
📅 *Expiry Date:* ${expiryStr}

To ensure uninterrupted uptime, preventive maintenance, and zero breakdown delays, we request you to renew your AMC contract.

Special Renewal Value: *Rs. ${amc.contractValue.toLocaleString('en-IN')} + GST* (Includes 4 Scheduled PM Visits + Priority Breakdown Calls).

Kindly reply here to confirm renewal or call our Service Desk at +91-9822301760.`;

    const result = await WhatsAppService.sendInstantIntroductoryWhatsApp({
      toPhone: amc.customerPhone,
      buyerName: amc.customerName,
      productName: `AMC Renewal for ${prodName} (${serial})`,
      source: 'Aguatech Service Engine'
    });

    await prisma.amcContract.update({
      where: { id: amc.id },
      data: {
        lastReminderSentAt: new Date(),
        renewalStatus: 'EXPIRING_SOON'
      }
    });

    return res.json({ success: true, result, messageSent: message });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all service / complaint tickets
router.get('/tickets', async (_req: Request, res: Response) => {
  try {
    const tickets = await prisma.serviceTicket.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        lead: true,
        machineSerial: { include: { product: true } }
      }
    });
    return res.json({ tickets });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create new service ticket
router.post('/tickets', async (req: Request, res: Response) => {
  try {
    const { customerName, customerPhone, serialNumberId, issueDescription, severity = 'MEDIUM', technicianName } = req.body;

    const count = await prisma.serviceTicket.count();
    const ticketNumber = `TKT-2026-${String(count + 1).padStart(3, '0')}`;

    const ticket = await prisma.serviceTicket.create({
      data: {
        ticketNumber,
        customerName,
        customerPhone,
        serialNumberId: serialNumberId || undefined,
        issueDescription,
        severity,
        status: 'OPEN',
        technicianName: technicianName || 'Field Service Engineer'
      }
    });

    return res.status(201).json({ ticket });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH ticket status
router.patch('/tickets/:id', async (req: Request, res: Response) => {
  try {
    const { status, technicianName, resolutionNotes } = req.body;
    const ticket = await prisma.serviceTicket.update({
      where: { id: req.params.id },
      data: {
        status,
        technicianName,
        resolutionNotes
      }
    });
    return res.json({ ticket });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
