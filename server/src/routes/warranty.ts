import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { WhatsAppService } from '../services/whatsappService';
import { EmailService } from '../services/emailService';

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

// POST create New Multi-Equipment Enterprise AMC Contract
router.post('/amcs', async (req: Request, res: Response) => {
  try {
    const {
      customerName,
      customerCompany,
      customerPhone,
      customerEmail,
      contractType = 'COMPREHENSIVE',
      startDate,
      endDate,
      contractValue,
      paymentStatus = 'PAID',
      preventiveVisitsCount = 4,
      equipmentFleet = [],
      sparesScope = {},
      visitSchedule = [],
      billingTerms = 'Quarterly in Advance'
    } = req.body;

    if (!customerName || !contractValue) {
      return res.status(400).json({ error: 'Customer name and contract value are required' });
    }

    const count = await prisma.amcContract.count();
    const year = new Date().getFullYear();
    const contractNumber = `AG/AMC/${year.toString().slice(-2)}-${(year + 1).toString().slice(-2)}/${String(count + 1).padStart(3, '0')}`;

    const parsedStart = startDate ? new Date(startDate) : new Date();
    const parsedEnd = endDate ? new Date(endDate) : new Date(Date.now() + 365 * 86400000);

    const amc = await prisma.amcContract.create({
      data: {
        contractNumber,
        customerName,
        customerCompany,
        customerPhone,
        customerEmail,
        contractType,
        startDate: parsedStart,
        endDate: parsedEnd,
        contractValue: Number(contractValue),
        paymentStatus,
        preventiveVisitsCount: Number(preventiveVisitsCount) || 4,
        visitsDoneCount: 0,
        renewalStatus: 'ACTIVE',
        equipmentFleetJson: typeof equipmentFleet === 'string' ? equipmentFleet : JSON.stringify(equipmentFleet),
        sparesScopeJson: typeof sparesScope === 'string' ? sparesScope : JSON.stringify(sparesScope),
        visitScheduleJson: typeof visitSchedule === 'string' ? visitSchedule : JSON.stringify(visitSchedule),
        billingTerms
      }
    });

    return res.status(201).json({ success: true, amc });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create/activate Warranty Certificate
router.post('/warranties', async (req: Request, res: Response) => {
  try {
    const {
      serialNumberId,
      customerName,
      customerCompany,
      customerPhone,
      customerEmail,
      salesOrderNumber,
      invoiceNumber,
      challanNumber,
      dispatchDate,
      commissioningDate,
      startDate,
      endDate,
      terms
    } = req.body;

    if (!serialNumberId || !customerName) {
      return res.status(400).json({ error: 'serialNumberId and customerName are required' });
    }

    const count = await prisma.warrantyRecord.count();
    const year = new Date().getFullYear();
    const certificateNumber = `AEPL/WC/${year.toString().slice(-2)}-${(year + 1).toString().slice(-2)}/${String(count + 1).padStart(3, '0')}`;

    const parsedStart = startDate ? new Date(startDate) : (commissioningDate ? new Date(commissioningDate) : new Date());
    const parsedEnd = endDate ? new Date(endDate) : new Date(parsedStart.getTime() + 365 * 86400000);

    const warranty = await prisma.warrantyRecord.upsert({
      where: { serialNumberId },
      update: {
        customerName,
        customerCompany,
        customerPhone,
        customerEmail,
        salesOrderNumber,
        invoiceNumber,
        challanNumber,
        dispatchDate: dispatchDate ? new Date(dispatchDate) : undefined,
        commissioningDate: commissioningDate ? new Date(commissioningDate) : undefined,
        startDate: parsedStart,
        endDate: parsedEnd,
        terms: terms || '12 Months Comprehensive Standard Manufacturer Warranty',
        status: 'ACTIVE'
      },
      create: {
        serialNumberId,
        certificateNumber,
        customerName,
        customerCompany,
        customerPhone,
        customerEmail,
        salesOrderNumber,
        invoiceNumber,
        challanNumber,
        dispatchDate: dispatchDate ? new Date(dispatchDate) : undefined,
        commissioningDate: commissioningDate ? new Date(commissioningDate) : undefined,
        startDate: parsedStart,
        endDate: parsedEnd,
        terms: terms || '12 Months Comprehensive Standard Manufacturer Warranty',
        status: 'ACTIVE'
      },
      include: {
        machineSerial: { include: { product: true } }
      }
    });

    return res.status(201).json({ success: true, warranty });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Outstanding Receivables Aging Report for Sales & Service Follow-up
router.get('/payment-recovery/receivables', async (_req: Request, res: Response) => {
  try {
    const invoices = await prisma.salesInvoice.findMany({
      orderBy: { invoiceDate: 'desc' },
      include: {
        salesOrder: {
          include: {
            quotation: {
              include: {
                lead: true,
                items: true
              }
            }
          }
        }
      }
    });

    const now = new Date();
    const items = invoices.map(inv => {
      const so = inv.salesOrder;
      const quote = so?.quotation;
      const lead = quote?.lead;

      // Due date: standard 30 days from invoice if not set
      const invoiceDate = new Date(inv.invoiceDate);
      const dueDate = new Date(invoiceDate.getTime() + 30 * 86400000);
      const diffMs = now.getTime() - dueDate.getTime();
      const overdueDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

      let agingBucket = 'CURRENT';
      if (overdueDays > 60) agingBucket = 'OVERDUE_60_PLUS';
      else if (overdueDays > 30) agingBucket = 'OVERDUE_31_60';
      else if (overdueDays > 15) agingBucket = 'OVERDUE_16_30';
      else if (overdueDays > 0) agingBucket = 'OVERDUE_1_15';

      const totalAmount = inv.grandTotal || so?.totalAmount || 0;
      const advanceReceived = so?.advanceReceived || (inv.paymentStatus === 'PAID' ? totalAmount : totalAmount * 0.5);
      const balanceAmount = inv.paymentStatus === 'PAID' ? 0 : Math.max(0, totalAmount - advanceReceived);

      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        salesOrderNumber: so?.orderNumber || 'N/A',
        customerPoNumber: so?.customerPoNumber || 'N/A',
        customerName: so?.customerName || inv.customerGst || 'Valued Buyer',
        customerCompany: so?.customerCompany || so?.customerName,
        customerPhone: so?.customerPhone,
        customerEmail: quote?.customerEmail || lead?.email || '',
        assignedSalesRep: lead?.assignedTo || 'Yogesh Patil',
        productName: quote?.items?.[0]?.description || 'Material Handling Equipment',
        invoiceDate: inv.invoiceDate,
        dueDate,
        overdueDays,
        agingBucket,
        totalAmount,
        advanceReceived,
        balanceAmount,
        paymentStatus: inv.paymentStatus || 'UNPAID',
        eWayBillNumber: inv.eWayBillNumber,
        vehicleNumber: inv.vehicleNumber
      };
    });

    const totalReceivable = items.reduce((sum, item) => sum + item.balanceAmount, 0);
    const overdueTotal = items.filter(it => it.overdueDays > 0).reduce((sum, item) => sum + item.balanceAmount, 0);

    return res.json({
      summary: {
        totalInvoices: items.length,
        totalReceivable,
        overdueTotal,
        currentBucket: items.filter(it => it.agingBucket === 'CURRENT').reduce((sum, it) => sum + it.balanceAmount, 0),
        bucket_1_15: items.filter(it => it.agingBucket === 'OVERDUE_1_15').reduce((sum, it) => sum + it.balanceAmount, 0),
        bucket_16_30: items.filter(it => it.agingBucket === 'OVERDUE_16_30').reduce((sum, it) => sum + it.balanceAmount, 0),
        bucket_31_60: items.filter(it => it.agingBucket === 'OVERDUE_31_60').reduce((sum, it) => sum + it.balanceAmount, 0),
        bucket_60_plus: items.filter(it => it.agingBucket === 'OVERDUE_60_PLUS').reduce((sum, it) => sum + it.balanceAmount, 0)
      },
      items
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Send Polite Payment Reminder (Stage 1 to Stage 4)
router.post('/payment-recovery/send-reminder', async (req: Request, res: Response) => {
  try {
    const {
      invoiceId,
      recipientEmail,
      recipientPhone,
      stage = 1,
      customNotes,
      ccEmail = 'marketing@aguatech.in'
    } = req.body;

    const invoice = await prisma.salesInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        salesOrder: {
          include: {
            quotation: true
          }
        }
      }
    });

    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const so = invoice.salesOrder;
    const customer = so?.customerName || 'Valued Customer';
    const invNo = invoice.invoiceNumber;
    const balance = Math.max(0, (invoice.grandTotal || 0) - (so?.advanceReceived || 0));
    const targetEmail = recipientEmail || invoice.salesOrder?.quotation?.customerEmail;

    if (!targetEmail) {
      return res.status(400).json({ error: 'Recipient email address is required' });
    }

    let subject = '';
    let stageLabel = '';
    let bodyText = '';

    if (stage === 1) {
      stageLabel = 'Stage 1: Pre-Due Courtesy Intimation';
      subject = `Courtesy Intimation: Aguatech Engineers Invoice ${invNo} falling due soon`;
      bodyText = `
        <p>Dear ${customer},</p>
        <p>Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>!</p>
        <p>We hope your recently ordered machinery (PO Ref: <strong>${so?.customerPoNumber || 'N/A'}</strong>) is meeting your operational expectations.</p>
        <p>This is a gentle courtesy intimation that Tax Invoice <strong>${invNo}</strong> for <strong>₹${(invoice.grandTotal || 0).toLocaleString('en-IN')}</strong> (Balance Outstanding: <strong>₹${balance.toLocaleString('en-IN')}</strong>) is falling due for payment clearance as per agreed commercial terms.</p>
        <p>To assist your finance department with timely processing, please find our official bank remittance coordinates below.</p>
      `;
    } else if (stage === 2) {
      stageLabel = 'Stage 2: Polite Due Date Reminder';
      subject = `Follow-up: Payment Status for Invoice ${invNo} - Aguatech Engineers`;
      bodyText = `
        <p>Dear ${customer},</p>
        <p>We are following up regarding Invoice <strong>${invNo}</strong> for <strong>₹${balance.toLocaleString('en-IN')}</strong> which was due for payment clearance.</p>
        <p>We understand corporate accounts schedules vary. Could you kindly let us know if this invoice has been approved for the next payment batch, or if any supporting paperwork (e.g., signed Delivery Challan / PDI certificate / vendor bank verification) is required from our end?</p>
      `;
    } else if (stage === 3) {
      stageLabel = 'Stage 3: Accounts Reconciliation Inquiry';
      subject = `Accounts Reconciliation: Outstanding Invoice ${invNo} - Aguatech Engineers Pvt. Ltd.`;
      bodyText = `
        <p>Dear Accounts & Finance Team,</p>
        <p>We are writing to reconcile our accounts regarding Invoice <strong>${invNo}</strong> dated <strong>${new Date(invoice.invoiceDate).toLocaleDateString()}</strong> for <strong>₹${balance.toLocaleString('en-IN')}</strong>, which is currently overdue.</p>
        <p>Our records show this balance remains pending against PO <strong>${so?.customerPoNumber || 'N/A'}</strong>. As a specialized capital machinery manufacturer, predictable cash cycles ensure smooth spare parts supply and timely scheduling of field service visits.</p>
        <p>Kindly advise the tentative payment date so we can update our books.</p>
      `;
    } else {
      stageLabel = 'Stage 4: Executive Escalation Notice';
      subject = `IMPORTANT: Overdue Balance Clearance for ${customer} (Invoice Ref: ${invNo})`;
      bodyText = `
        <p>Dear Management / Accounts In-Charge,</p>
        <p>Despite previous reminders, Invoice <strong>${invNo}</strong> amounting to <strong>₹${balance.toLocaleString('en-IN')}</strong> remains overdue for over 30 days.</p>
        <p>In accordance with our commercial policy, long-pending overdue balances may impact the dispatch of upcoming routine Preventive Maintenance (PM) service visits or ongoing warranty clearances.</p>
        <p>We value our relationship and request you release the outstanding payment via RTGS/NEFT this week and forward the UTR transaction reference.</p>
      `;
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 650px; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <div style="border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px;">
          <h2 style="color: #0f172a; margin: 0;">AGUATECH ENGINEERS PVT. LTD.</h2>
          <div style="font-size: 12px; color: #64748b;">MHE & Hydraulic Systems | Works: Wagholi, Pune – 412207</div>
        </div>

        ${bodyText}

        ${customNotes ? `<div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 10px 14px; margin: 16px 0; font-size: 13px;"><strong>Note from Operations:</strong> ${customNotes}</div>` : ''}

        <div style="background-color: #f1f5f9; border-radius: 8px; padding: 14px; margin: 20px 0; font-size: 12px;">
          <div style="font-weight: bold; color: #0f172a; margin-bottom: 6px;">AEPL Bank Details for NEFT / RTGS Remittance:</div>
          <div>• <strong>Account Name:</strong> AGUATECH ENGINEERS PVT. LTD.</div>
          <div>• <strong>Bank Name:</strong> HDFC Bank Ltd.</div>
          <div>• <strong>Account Number:</strong> 50200064892145</div>
          <div>• <strong>IFSC Code:</strong> HDFC0001812</div>
          <div>• <strong>Branch:</strong> Wagholi Branch, Pune – 412207</div>
        </div>

        <p style="font-size: 12px; color: #64748b;">
          Please reply with the bank UTR transaction receipt once transferred so our finance desk can issue your formal payment receipt.
        </p>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 20px; font-size: 11px; color: #94a3b8;">
          Aguatech Engineers Pvt. Ltd. | Phone: +91-7030914656 / +91-7030914657 | Email: marketing@aguatech.in
        </div>
      </div>
    `;

    await EmailService.sendEmail({
      to: targetEmail,
      subject,
      html: htmlContent,
      cc: ccEmail
    });

    return res.json({
      success: true,
      stageLabel,
      recipient: targetEmail,
      subject,
      message: `Polite Payment Reminder (${stageLabel}) successfully dispatched to ${targetEmail}!`
    });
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
    const prodName = amc.machineSerial ? amc.machineSerial.product.name : 'Material Handling Equipment';
    const serial = amc.machineSerial ? amc.machineSerial.serialNumber : 'Multi-Equipment Fleet';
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
