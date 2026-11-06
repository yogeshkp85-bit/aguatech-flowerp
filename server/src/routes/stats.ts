import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

router.get('/dashboard', async (_req: Request, res: Response) => {
  try {
    const totalLeads = await prisma.lead.count();
    const indiamartLeads = await prisma.lead.count({ where: { source: 'INDIAMART' } });
    const tradeindiaLeads = await prisma.lead.count({ where: { source: 'TRADEINDIA' } });

    const emailsSent = await prisma.lead.count({ where: { autoReplyEmailSent: true } });
    const whatsAppSent = await prisma.lead.count({ where: { autoReplyWhatsAppSent: true } });

    const activeWorkOrders = await prisma.workOrder.count({ where: { status: 'IN_PROGRESS' } });
    const machinesUnderWarranty = await prisma.warrantyRecord.count({ where: { status: 'ACTIVE' } });
    const amcsExpiring = await prisma.amcContract.count({ where: { renewalStatus: 'EXPIRING_SOON' } });

    const quotations = await prisma.quotation.findMany({ select: { grandTotal: true, status: true } });
    const pipelineValue = quotations.reduce((acc, q) => acc + (q.grandTotal || 0), 0);

    return res.json({
      totalLeads,
      indiamartLeads,
      tradeindiaLeads,
      emailsSent,
      whatsAppSent,
      responseRate: totalLeads > 0 ? Math.round(((emailsSent + whatsAppSent) / (totalLeads * 2)) * 100) : 100,
      activeWorkOrders,
      machinesUnderWarranty,
      amcsExpiring,
      pipelineValue
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
