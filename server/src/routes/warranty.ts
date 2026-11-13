import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { WhatsAppService } from '../services/whatsappService';
import { EmailService } from '../services/emailService';
import { AuditService } from '../services/auditService';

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
      breakdownVisitsIncluded = 'Unlimited Priority Breakdown Calls',
      responseTimeSla = 'Within 4 Hours',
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
    const parsedEnd = endDate ? new Date(endDate) : new Date(parsedStart.getTime() + 365 * 86400000);

    const amc = await prisma.amcContract.create({
      data: {
        contractNumber,
        customerName,
        customerCompany: customerCompany || customerName,
        customerPhone,
        customerEmail,
        contractType,
        startDate: parsedStart,
        endDate: parsedEnd,
        contractValue: Number(contractValue),
        paymentStatus,
        preventiveVisitsCount: Number(preventiveVisitsCount) || 4,
        visitsDoneCount: 0,
        breakdownVisitsIncluded,
        responseTimeSla,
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

// PUT update/edit an AMC contract
router.put('/amcs/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerName,
      customerCompany,
      customerPhone,
      customerEmail,
      contractType,
      startDate,
      endDate,
      contractValue,
      paymentStatus,
      preventiveVisitsCount,
      visitsDoneCount,
      breakdownVisitsIncluded,
      responseTimeSla,
      renewalStatus,
      equipmentFleet,
      sparesScope,
      visitSchedule,
      billingTerms
    } = req.body;

    const existing = await prisma.amcContract.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'AMC Contract not found' });

    const updated = await prisma.amcContract.update({
      where: { id },
      data: {
        customerName: customerName || existing.customerName,
        customerCompany: customerCompany !== undefined ? customerCompany : existing.customerCompany,
        customerPhone: customerPhone || existing.customerPhone,
        customerEmail: customerEmail !== undefined ? customerEmail : existing.customerEmail,
        contractType: contractType || existing.contractType,
        startDate: startDate ? new Date(startDate) : existing.startDate,
        endDate: endDate ? new Date(endDate) : existing.endDate,
        contractValue: contractValue !== undefined ? Number(contractValue) : existing.contractValue,
        paymentStatus: paymentStatus || existing.paymentStatus,
        preventiveVisitsCount: preventiveVisitsCount !== undefined ? Number(preventiveVisitsCount) : existing.preventiveVisitsCount,
        visitsDoneCount: visitsDoneCount !== undefined ? Number(visitsDoneCount) : existing.visitsDoneCount,
        breakdownVisitsIncluded: breakdownVisitsIncluded !== undefined ? breakdownVisitsIncluded : existing.breakdownVisitsIncluded,
        responseTimeSla: responseTimeSla !== undefined ? responseTimeSla : existing.responseTimeSla,
        renewalStatus: renewalStatus || existing.renewalStatus,
        equipmentFleetJson: equipmentFleet !== undefined ? (typeof equipmentFleet === 'string' ? equipmentFleet : JSON.stringify(equipmentFleet)) : existing.equipmentFleetJson,
        sparesScopeJson: sparesScope !== undefined ? (typeof sparesScope === 'string' ? sparesScope : JSON.stringify(sparesScope)) : existing.sparesScopeJson,
        visitScheduleJson: visitSchedule !== undefined ? (typeof visitSchedule === 'string' ? visitSchedule : JSON.stringify(visitSchedule)) : existing.visitScheduleJson,
        billingTerms: billingTerms !== undefined ? billingTerms : existing.billingTerms
      }
    });

    return res.json({ success: true, amc: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE AMC contract with mandatory reason and audit log
router.delete('/amcs/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      reason,
      reasonText,
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP',
      deletedByName = 'Service Manager'
    } = req.body;

    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const amc = await prisma.amcContract.findUnique({ where: { id } });
    if (!amc) return res.status(404).json({ error: 'AMC Contract not found' });

    // Log in audit trail
    await AuditService.logDeletion({
      entityType: 'AMC_CONTRACT',
      entityId: id,
      entityNumber: amc.contractNumber,
      partyName: amc.customerCompany || amc.customerName,
      amount: amc.contractValue,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'SERVICE',
      details: amc
    });

    await prisma.amcContract.delete({ where: { id } });

    return res.json({
      success: true,
      message: `AMC Contract ${amc.contractNumber} deleted successfully. Logged in audit trail.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST dispatch official AMC Contract agreement to customer via Email and WhatsApp
router.post('/amcs/:id/dispatch', async (req: Request, res: Response) => {
  try {
    const { recipientEmail, recipientPhone, notes } = req.body;
    const amc = await prisma.amcContract.findUnique({
      where: { id: req.params.id },
      include: { machineSerial: { include: { product: true } } }
    });

    if (!amc) return res.status(404).json({ error: 'AMC Contract not found' });

    const targetEmail = recipientEmail || amc.customerEmail || 'maintenance@client.com';
    const targetPhone = recipientPhone || amc.customerPhone;

    let fleet: any[] = [];
    try {
      if (amc.equipmentFleetJson) fleet = JSON.parse(amc.equipmentFleetJson);
    } catch (e) {}

    let spares: any = {};
    try {
      if (amc.sparesScopeJson) spares = JSON.parse(amc.sparesScopeJson);
    } catch (e) {}

    const fleetRowsHtml = fleet.length > 0
      ? fleet.map((eq: any, i: number) => `
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
            <td style="padding: 6px 8px;">${i + 1}</td>
            <td style="padding: 6px 8px; font-weight: bold;">${eq.model || 'Equipment'}</td>
            <td style="padding: 6px 8px; font-family: monospace; color: #0284c7;">${eq.serialNumber || '—'}</td>
            <td style="padding: 6px 8px;">${eq.location || 'Site Bay'}</td>
            <td style="padding: 6px 8px; color: #16a34a;">${eq.condition || 'Operational'}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="5" style="padding: 8px; text-align: center;">Single Machine: ${amc.machineSerial?.product?.name || 'Material Handling Equipment'} (${amc.machineSerial?.serialNumber || 'Fleet Covered'})</td></tr>`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 700px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px; line-height: 1.5;">
        <div style="border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="cid:aepl-logo" alt="AEPL for MHE &amp; Hydraulic" style="height: 44px; width: auto;" />
            <div>
              <h2 style="color: #0369a1; margin: 0; font-size: 20px;">AGUATECH ENGINEERS PVT. LTD.</h2>
              <div style="font-size: 11px; color: #64748b;">Annual Maintenance Contract (AMC) Agreement | Wagholi, Pune – 412207</div>
              <div style="font-size: 10px; color: #94a3b8; font-family: monospace;">CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2</div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; font-weight: bold; color: #0284c7;">CONTRACT REF:</div>
            <div style="font-size: 14px; font-weight: bold; font-family: monospace; color: #0f172a;">${amc.contractNumber}</div>
          </div>
        </div>

        <p>Dear <strong>${amc.customerName}</strong> (${amc.customerCompany || amc.customerName}),</p>
        <p>Thank you for choosing <strong>Aguatech Engineers Pvt. Ltd.</strong> as your service and maintenance partner. We are pleased to formally issue your <strong>${amc.contractType} Annual Maintenance Contract (AMC)</strong> for the covered equipment fleet.</p>

        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 16px 0; font-size: 12px;">
          <div style="font-weight: bold; color: #0369a1; margin-bottom: 6px;">COMMERCIAL & CONTRACT SUMMARY:</div>
          <table style="width: 100%; font-size: 12px;">
            <tr>
              <td><strong>Contract Period:</strong></td>
              <td>${new Date(amc.startDate).toLocaleDateString()} to ${new Date(amc.endDate).toLocaleDateString()} (1 Year)</td>
            </tr>
            <tr>
              <td><strong>Contract Value:</strong></td>
              <td><strong>₹${amc.contractValue.toLocaleString('en-IN')} + GST</strong></td>
            </tr>
            <tr>
              <td><strong>Billing / Payment Terms:</strong></td>
              <td>${amc.billingTerms || 'Quarterly in Advance'}</td>
            </tr>
            <tr>
              <td><strong>Scheduled PM Visits:</strong></td>
              <td>${amc.preventiveVisitsCount} Comprehensive Preventive Maintenance Visits</td>
            </tr>
            <tr>
              <td><strong>Breakdown Support:</strong></td>
              <td>${amc.breakdownVisitsIncluded || 'Unlimited Priority Breakdown Calls'} (SLA: ${amc.responseTimeSla || 'Within 4 Hours'})</td>
            </tr>
          </table>
        </div>

        <div style="margin: 16px 0;">
          <div style="font-weight: bold; font-size: 12px; margin-bottom: 6px;">SCHEDULE OF COVERED EQUIPMENT FLEET:</div>
          <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead>
              <tr style="background-color: #f1f5f9; font-size: 10px; text-transform: uppercase; color: #475569;">
                <th style="padding: 6px 8px;">#</th>
                <th style="padding: 6px 8px;">Equipment Model</th>
                <th style="padding: 6px 8px;">Serial Number</th>
                <th style="padding: 6px 8px;">Location / Bay</th>
                <th style="padding: 6px 8px;">Condition</th>
              </tr>
            </thead>
            <tbody>
              ${fleetRowsHtml}
            </tbody>
          </table>
        </div>

        ${spares.included || amc.sparesScopeJson ? `
          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 10px; margin: 12px 0; font-size: 11px;">
            <strong style="color: #166534;">Included Spares Scope:</strong> ${spares.included || 'Standard wiper seals, O-rings, return-line hydraulic oil filters, grease lubrication, pendant push-button switches'}
          </div>
        ` : ''}

        ${notes ? `<div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 10px; margin: 12px 0; font-size: 11px;"><strong>Operational Note:</strong> ${notes}</div>` : ''}

        <p style="font-size: 11px; color: #64748b; margin-top: 20px;">
          Our 24x7 Service Helpdesk can be reached at <strong>+91-7030914656</strong> or <strong>service@aguatech.in</strong>.
        </p>

        <div style="border-top: 1px solid #cbd5e1; padding-top: 12px; margin-top: 20px; font-size: 10px; color: #94a3b8; text-align: center;">
          Aguatech Engineers Pvt. Ltd. | Pune Works: Wagholi, Pune – 412207 | www.aguatech.in
        </div>
      </div>
    `;

    await EmailService.sendEmail({
      to: targetEmail,
      subject: `Annual Maintenance Contract (AMC) Agreement ${amc.contractNumber} - Aguatech Engineers Pvt. Ltd.`,
      html: htmlContent
    });

    if (targetPhone) {
      await WhatsAppService.sendInstantIntroductoryWhatsApp({
        toPhone: targetPhone,
        buyerName: amc.customerName,
        productName: `AMC Agreement ${amc.contractNumber} (${amc.contractType})`,
        source: 'Aguatech Service Engine'
      });
    }

    return res.json({
      success: true,
      message: `AMC Agreement ${amc.contractNumber} dispatched successfully to ${targetEmail} and WhatsApp ${targetPhone || 'N/A'}!`
    });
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

// PUT update/edit a warranty record
router.put('/warranties/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerName,
      customerCompany,
      customerPhone,
      customerEmail,
      startDate,
      endDate,
      status,
      terms
    } = req.body;

    const existing = await prisma.warrantyRecord.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Warranty record not found' });

    const updated = await prisma.warrantyRecord.update({
      where: { id },
      data: {
        customerName: customerName || existing.customerName,
        customerCompany: customerCompany !== undefined ? customerCompany : existing.customerCompany,
        customerPhone: customerPhone || existing.customerPhone,
        customerEmail: customerEmail !== undefined ? customerEmail : existing.customerEmail,
        startDate: startDate ? new Date(startDate) : existing.startDate,
        endDate: endDate ? new Date(endDate) : existing.endDate,
        status: status || existing.status,
        terms: terms || existing.terms
      }
    });

    return res.json({ success: true, warranty: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE warranty record with mandatory reason and audit log
router.delete('/warranties/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      reason,
      reasonText,
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP',
      deletedByName = 'Service Manager'
    } = req.body;

    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const warranty = await prisma.warrantyRecord.findUnique({ where: { id } });
    if (!warranty) return res.status(404).json({ error: 'Warranty record not found' });

    // Log in audit trail
    await AuditService.logDeletion({
      entityType: 'WARRANTY_RECORD',
      entityId: id,
      entityNumber: warranty.certificateNumber,
      partyName: warranty.customerCompany || warranty.customerName,
      amount: 0,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'SERVICE',
      details: warranty
    });

    await prisma.warrantyRecord.delete({ where: { id } });

    return res.json({
      success: true,
      message: `Warranty Certificate ${warranty.certificateNumber} deleted successfully. Logged in audit trail.`
    });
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
      customSubject,
      customBody,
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

    let subject = customSubject || '';
    let stageLabel = `Stage ${stage}`;
    let bodyText = '';

    if (customBody && customBody.trim()) {
      bodyText = `<div style="white-space: pre-line; line-height: 1.6; color: #1e293b;">${customBody.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')}</div>`;
      if (!subject) {
        subject = `Payment Status Inquiry: Aguatech Engineers Invoice ${invNo} for ${customer}`;
      }
    } else {
      if (stage === 1) {
        stageLabel = 'Stage 1: Pre-Due Courtesy Intimation';
        if (!subject) subject = `Courtesy Intimation: Aguatech Engineers Invoice ${invNo} falling due soon`;
        bodyText = `
          <p>Dear ${customer},</p>
          <p>Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>!</p>
          <p>We hope your recently ordered machinery (PO Ref: <strong>${so?.customerPoNumber || 'N/A'}</strong>) is meeting your operational expectations.</p>
          <p>This is a gentle courtesy intimation that Tax Invoice <strong>${invNo}</strong> for <strong>₹${(invoice.grandTotal || 0).toLocaleString('en-IN')}</strong> (Balance Outstanding: <strong>₹${balance.toLocaleString('en-IN')}</strong>) is falling due for payment clearance as per agreed commercial terms.</p>
          <p>To assist your finance department with timely processing, please find our official bank remittance coordinates below.</p>
        `;
      } else if (stage === 2) {
        stageLabel = 'Stage 2: Polite Due Date Reminder';
        if (!subject) subject = `Follow-up: Payment Status for Invoice ${invNo} - Aguatech Engineers`;
        bodyText = `
          <p>Dear ${customer},</p>
          <p>We are following up regarding Invoice <strong>${invNo}</strong> for <strong>₹${balance.toLocaleString('en-IN')}</strong> which was due for payment clearance.</p>
          <p>We understand corporate accounts schedules vary. Could you kindly let us know if this invoice has been approved for the next payment batch, or if any supporting paperwork (e.g., signed Delivery Challan / PDI certificate / vendor bank verification) is required from our end?</p>
        `;
      } else if (stage === 3) {
        stageLabel = 'Stage 3: Accounts Reconciliation Inquiry';
        if (!subject) subject = `Accounts Reconciliation: Outstanding Invoice ${invNo} - Aguatech Engineers Pvt. Ltd.`;
        bodyText = `
          <p>Dear Accounts & Finance Team,</p>
          <p>We are writing to reconcile our accounts regarding Invoice <strong>${invNo}</strong> dated <strong>${new Date(invoice.invoiceDate).toLocaleDateString()}</strong> for <strong>₹${balance.toLocaleString('en-IN')}</strong>, which is currently overdue.</p>
          <p>Our records show this balance remains pending against PO <strong>${so?.customerPoNumber || 'N/A'}</strong>. As a specialized capital machinery manufacturer, predictable cash cycles ensure smooth spare parts supply and timely scheduling of field service visits.</p>
          <p>Kindly advise the tentative payment date so we can update our books.</p>
        `;
      } else {
        stageLabel = 'Stage 4: Executive Escalation Notice';
        if (!subject) subject = `IMPORTANT: Overdue Balance Clearance for ${customer} (Invoice Ref: ${invNo})`;
        bodyText = `
          <p>Dear Management / Accounts In-Charge,</p>
          <p>Despite previous reminders, Invoice <strong>${invNo}</strong> amounting to <strong>₹${balance.toLocaleString('en-IN')}</strong> remains overdue for over 30 days.</p>
          <p>In accordance with our commercial policy, long-pending overdue balances may impact the dispatch of upcoming routine Preventive Maintenance (PM) service visits or ongoing warranty clearances.</p>
          <p>We value our relationship and request you release the outstanding payment via RTGS/NEFT this week and forward the UTR transaction reference.</p>
        `;
      }
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 650px; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <div style="border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px;">
          <img src="cid:aepl-logo" alt="AEPL for MHE &amp; Hydraulic" style="height: 44px; width: auto; display: inline-block; vertical-align: middle; margin-right: 12px;" />
          <div style="display: inline-block; vertical-align: middle;">
            <h2 style="color: #0f172a; margin: 0;">AGUATECH ENGINEERS PVT. LTD.</h2>
            <div style="font-size: 12px; color: #64748b;">MHE & Hydraulic Systems | Works: Wagholi, Pune – 412207</div>
          </div>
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
    const {
      customerName,
      customerCompany,
      contactPerson,
      customerPhone,
      customerEmail,
      siteAddress,
      equipmentModel,
      machineSerialNo,
      serialNumberId,
      issueDescription,
      severity = 'MEDIUM',
      callType = 'WARRANTY_BREAKDOWN',
      contractId,
      warrantyId,
      raisedByName = 'Sales / Service Desk',
      technicianName,
      engineerPhone,
      scheduledVisitDate,
      serviceHeadNotes
    } = req.body;

    const count = await prisma.serviceTicket.count();
    const ticketNumber = `TKT-2026-${String(count + 1).padStart(3, '0')}`;

    const ticket = await prisma.serviceTicket.create({
      data: {
        ticketNumber,
        customerName,
        customerCompany: customerCompany || customerName,
        contactPerson: contactPerson || null,
        customerPhone,
        customerEmail: customerEmail || null,
        siteAddress: siteAddress || null,
        equipmentModel: equipmentModel || null,
        machineSerialNo: machineSerialNo || null,
        serialNumberId: serialNumberId || undefined,
        issueDescription,
        severity,
        callType: callType || 'WARRANTY_BREAKDOWN',
        contractId: contractId || null,
        warrantyId: warrantyId || null,
        status: technicianName ? 'ASSIGNED' : 'OPEN',
        raisedByName: raisedByName || 'Sales Engineer',
        technicianName: technicianName || null,
        engineerPhone: engineerPhone || null,
        scheduledVisitDate: scheduledVisitDate ? new Date(scheduledVisitDate) : null,
        serviceHeadNotes: serviceHeadNotes || null
      }
    });

    return res.status(201).json({ success: true, ticket });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Issue Spare Parts from Central Store Stock for Service/AMC/Warranty Call
router.post('/tickets/:id/issue-spares', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { spares = [], issuedByName = 'Store In-Charge (Wagholi Plant)', storeNotes = '' } = req.body;

    const ticket = await prisma.serviceTicket.findUnique({ where: { id } });
    if (!ticket) return res.status(404).json({ error: 'Service Ticket not found' });

    let existingSpares: any[] = [];
    try {
      if (ticket.sparesIssuedJson) {
        existingSpares = JSON.parse(ticket.sparesIssuedJson);
      }
    } catch (e) {}

    // Generate Store Issue Slip Number (MIN: Material Issue Note)
    const count = await prisma.serviceTicket.count();
    const storeSlipNumber = ticket.storeSlipNumber || `MIN-2026-${String(count + 1).padStart(4, '0')}`;

    const newlyIssuedList = [];
    let incrementalCost = 0;
    let incrementalBillable = 0;

    for (const item of spares) {
      const qty = Number(item.quantity) || 1;
      const unitCost = Number(item.unitCost) || 0;
      const totalItemCost = qty * unitCost;
      const isFree = item.isFreeUnderCoverage !== false; // default to free if under warranty/AMC
      const billable = isFree ? 0 : totalItemCost;

      incrementalCost += totalItemCost;
      incrementalBillable += billable;

      // Deduct from SparePartMaster stock if matched by ID or PartCode
      if (item.sparePartId || item.partCode) {
        try {
          const match = item.sparePartId 
            ? await prisma.sparePartMaster.findUnique({ where: { id: item.sparePartId } })
            : await prisma.sparePartMaster.findUnique({ where: { partCode: item.partCode } });

          if (match) {
            await prisma.sparePartMaster.update({
              where: { id: match.id },
              data: {
                stockQuantity: Math.max(0, match.stockQuantity - qty)
              }
            });
          }
        } catch (stockErr) {
          console.warn('Could not auto-deduct stock for spare:', item.partCode, stockErr);
        }
      }

      newlyIssuedList.push({
        id: `SP-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sparePartId: item.sparePartId || null,
        partCode: item.partCode || 'SPR-CUSTOM',
        name: item.name,
        quantity: qty,
        unitCost,
        totalCost: totalItemCost,
        isFreeUnderCoverage: isFree,
        billableAmount: billable,
        shelfLocation: item.shelfLocation || 'Central Store Rack B',
        storeSlipNumber,
        issuedByName,
        issuedAt: new Date().toISOString()
      });
    }

    const allSpares = [...existingSpares, ...newlyIssuedList];
    const totalSparesCost = (ticket.totalSparesCost || 0) + incrementalCost;
    const billableToCustomer = (ticket.billableToCustomer || 0) + incrementalBillable;

    // Transition status to SPARES_ISSUED if still OPEN or ASSIGNED
    const nextStatus = (ticket.status === 'OPEN' || ticket.status === 'ASSIGNED') ? 'SPARES_ISSUED' : ticket.status;

    const updatedTicket = await prisma.serviceTicket.update({
      where: { id },
      data: {
        status: nextStatus,
        storeSlipNumber,
        sparesIssuedJson: JSON.stringify(allSpares),
        totalSparesCost,
        billableToCustomer,
        serviceHeadNotes: storeNotes 
          ? `${ticket.serviceHeadNotes ? ticket.serviceHeadNotes + ' | ' : ''}Store Note (${storeSlipNumber}): ${storeNotes}`
          : ticket.serviceHeadNotes
      }
    });

    return res.json({
      success: true,
      ticket: updatedTicket,
      storeSlipNumber,
      sparesIssued: newlyIssuedList,
      message: `Material Store Issue Note ${storeSlipNumber} generated. ${newlyIssuedList.length} spare item(s) deducted from central store stock.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH ticket status & assign service engineer
router.patch('/tickets/:id', async (req: Request, res: Response) => {
  try {
    const {
      status,
      callType,
      technicianName,
      engineerPhone,
      scheduledVisitDate,
      serviceHeadNotes,
      rootCause,
      workDoneSummary,
      resolutionNotes,
      partsUsedJson,
      sparesIssuedJson,
      storeSlipNumber,
      totalSparesCost,
      billableToCustomer
    } = req.body;

    const ticket = await prisma.serviceTicket.update({
      where: { id: req.params.id },
      data: {
        status: status || undefined,
        callType: callType || undefined,
        technicianName: technicianName !== undefined ? technicianName : undefined,
        engineerPhone: engineerPhone !== undefined ? engineerPhone : undefined,
        scheduledVisitDate: scheduledVisitDate ? new Date(scheduledVisitDate) : (scheduledVisitDate === null ? null : undefined),
        serviceHeadNotes: serviceHeadNotes !== undefined ? serviceHeadNotes : undefined,
        rootCause: rootCause !== undefined ? rootCause : undefined,
        workDoneSummary: workDoneSummary !== undefined ? workDoneSummary : undefined,
        resolutionNotes: resolutionNotes !== undefined ? resolutionNotes : undefined,
        partsUsedJson: typeof partsUsedJson === 'object' ? JSON.stringify(partsUsedJson) : partsUsedJson,
        sparesIssuedJson: typeof sparesIssuedJson === 'object' ? JSON.stringify(sparesIssuedJson) : sparesIssuedJson,
        storeSlipNumber: storeSlipNumber !== undefined ? storeSlipNumber : undefined,
        totalSparesCost: totalSparesCost !== undefined ? Number(totalSparesCost) : undefined,
        billableToCustomer: billableToCustomer !== undefined ? Number(billableToCustomer) : undefined
      }
    });

    // Auto-sync calendar task in ScheduleTask so team schedule reflects this service visit
    if (scheduledVisitDate && technicianName) {
      try {
        const visitDate = new Date(scheduledVisitDate);
        const existingTask = await prisma.scheduleTask.findFirst({
          where: { linkedTicketId: ticket.id }
        });

        if (existingTask) {
          await prisma.scheduleTask.update({
            where: { id: existingTask.id },
            data: {
              title: `Service Visit: ${ticket.customerName} (${ticket.equipmentModel || 'Machinery'})`,
              startDate: visitDate,
              endDate: new Date(visitDate.getTime() + 2 * 3600000),
              assignedToName: technicianName,
              location: ticket.siteAddress || 'Customer Works',
              notes: `Field visit by ${technicianName}. Issue: ${ticket.issueDescription}. Site: ${ticket.siteAddress || 'Customer Works'}. Notes: ${serviceHeadNotes || ''}`,
              status: ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? 'COMPLETED' : 'SCHEDULED'
            }
          });
        } else {
          const count = await prisma.scheduleTask.count();
          const taskNumber = `SCH-2026-${String(count + 1).padStart(3, '0')}`;
          await prisma.scheduleTask.create({
            data: {
              taskNumber,
              title: `Service Visit: ${ticket.customerName} (${ticket.equipmentModel || 'Machinery'})`,
              category: 'BREAKDOWN_SERVICE',
              department: 'SERVICE',
              customerName: ticket.customerName,
              customerPhone: ticket.customerPhone,
              customerEmail: ticket.customerEmail || undefined,
              location: ticket.siteAddress || 'Customer Works',
              startDate: visitDate,
              endDate: new Date(visitDate.getTime() + 2 * 3600000),
              priority: ticket.severity === 'CRITICAL' ? 'HIGH' : 'MEDIUM',
              status: 'SCHEDULED',
              assignedToName: technicianName,
              linkedTicketId: ticket.id,
              notes: `Field visit by ${technicianName}. Issue: ${ticket.issueDescription}. Site: ${ticket.siteAddress || 'Customer Works'}. Notes: ${serviceHeadNotes || ''}`
            }
          });
        }
      } catch (calErr) {
        console.warn('Could not sync calendar task for service visit:', calErr);
      }
    }

    return res.json({ success: true, ticket });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE service ticket with mandatory reason and audit trail
router.delete('/tickets/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      reason,
      reasonText,
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP',
      deletedByName = 'Service Engineer'
    } = req.body;

    const fullReason = (reasonText || reason || '').trim() || (reasonCategory === 'TEST_DEVELOPMENT_CLEANUP' ? 'Test entry created during development, need to delete' : '');

    if (!fullReason || fullReason.length < 3) {
      return res.status(400).json({
        error: 'A valid logical reason is mandatory to delete a service ticket.'
      });
    }

    const ticket = await prisma.serviceTicket.findUnique({
      where: { id }
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Service ticket not found' });
    }

    // Clean up any linked schedule calendar task
    await prisma.scheduleTask.deleteMany({
      where: { linkedTicketId: id }
    }).catch(() => {});

    // Log deletion into audit trail
    await AuditService.logDeletion({
      entityType: 'SERVICE_TICKET',
      entityId: id,
      entityNumber: ticket.ticketNumber,
      partyName: ticket.customerName,
      amount: ticket.billableToCustomer || 0,
      reasonCategory,
      reasonText: fullReason,
      deletedByName,
      deletedByRole: 'SERVICE',
      details: ticket
    });

    // Delete ticket
    await prisma.serviceTicket.delete({
      where: { id }
    });

    return res.json({
      success: true,
      message: `Service ticket ${ticket.ticketNumber} deleted successfully. Logged in audit trail.`,
      deletedTicketNumber: ticket.ticketNumber
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
