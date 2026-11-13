import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { EmailService } from '../services/emailService';
import { AuditService } from '../services/auditService';

const router = Router();

// GET all quotations
router.get('/', async (_req: Request, res: Response) => {
  try {
    const quotations = await prisma.quotation.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: true } },
        lead: true,
        customer: true,
        salesOrder: true
      }
    });
    return res.json({ quotations });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Next sequential quotation number (auto-increments from highest serial number)
router.get('/next-number', async (_req: Request, res: Response) => {
  try {
    const quotations = await prisma.quotation.findMany({
      select: { quotationNumber: true }
    });

    let maxCeNum = 358; // Default base from existing series AEPL/26/CE-0358
    let maxAgNum = 0;
    let maxSrvNum = 0;

    for (const q of quotations) {
      const qNum = q.quotationNumber || '';
      // Pattern 1: AEPL/26/CE-0358 or AEPL/26/CE-358
      const ceMatch = qNum.match(/CE[-/](\d+)/i);
      if (ceMatch) {
        const n = parseInt(ceMatch[1], 10);
        if (!isNaN(n) && n > maxCeNum) maxCeNum = n;
      }
      // Pattern 2: AG/QT/2026-27/001
      const agMatch = qNum.match(/QT\/.*?(\d+)$/i);
      if (agMatch) {
        const n = parseInt(agMatch[1], 10);
        if (!isNaN(n) && n > maxAgNum) maxAgNum = n;
      }
      // Pattern 3: AEPL/26/SRV-0001 or SRV/26-27/001
      const srvMatch = qNum.match(/SRV[-/](\d+)/i);
      if (srvMatch) {
        const n = parseInt(srvMatch[1], 10);
        if (!isNaN(n) && n > maxSrvNum) maxSrvNum = n;
      }
    }

    const nextCeNumber = `AEPL/26/CE-${String(maxCeNum + 1).padStart(4, '0')}`;
    const nextAgNumber = `AG/QT/2026-27/${String(maxAgNum + 1).padStart(3, '0')}`;
    const nextSrvNumber = `AEPL/26/SRV-${String(maxSrvNum + 1).padStart(4, '0')}`;

    return res.json({
      nextQuotationNumber: nextCeNumber,
      nextCeNumber,
      nextAgNumber,
      nextSrvNumber,
      lastQuotationNumber: `AEPL/26/CE-${String(maxCeNum).padStart(4, '0')}`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET single quotation with all details
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { product: true } },
        lead: true,
        customer: true,
        salesOrder: true
      }
    });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });
    return res.json({ quotation });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create new comprehensive quotation
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      leadId,
      customerId,
      customerName,
      customerCompany,
      customerEmail,
      customerPhone,
      customerAddress,
      customerGst,
      stateCode = 'MH',
      discountAmount = 0,
      paymentTerms = '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
      deliveryTerms = 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance',
      validityDays = 30,
      warrantyTerms = '12 Months Comprehensive Factory Warranty against manufacturing defects',
      freightTerms = 'Freight, transit insurance and unloading charges extra at actuals',
      customerScope = 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
      inspectionTerms = 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
      specificationsNotes,
      items // Array of { description, hsnCode, quantity, unitRate, gstPercent, itemSpecsJson }
    } = req.body;

    const count = await prisma.quotation.count();
    const quotationNumber = req.body.quotationNumber?.trim() || `AG/QT/2026-27/${String(count + 1).padStart(3, '0')}`;

    let subTotal = 0;
    const processedItems = (items || []).map((item: any) => {
      const qty = Number(item.quantity) || 1;
      const rate = Number(item.unitRate) || 0;
      const taxable = qty * rate;
      subTotal += taxable;
      const gstPct = Number(item.gstPercent) || 18.0;
      const total = taxable + (taxable * (gstPct / 100));
      return {
        productId: item.productId || undefined,
        description: item.description,
        hsnCode: item.hsnCode || '84279000',
        quantity: qty,
        unitRate: rate,
        taxableRate: taxable,
        gstPercent: gstPct,
        totalAmount: total,
        itemSpecsJson: item.itemSpecsJson ? (typeof item.itemSpecsJson === 'string' ? item.itemSpecsJson : JSON.stringify(item.itemSpecsJson)) : undefined
      };
    });

    const taxableAmount = Math.max(0, subTotal - Number(discountAmount));
    const isIntraState = !stateCode || stateCode === 'MH' || stateCode === 'Maharashtra';

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isIntraState) {
      cgstAmount = taxableAmount * 0.09;
      sgstAmount = taxableAmount * 0.09;
    } else {
      igstAmount = taxableAmount * 0.18;
    }

    const grandTotal = Math.round(taxableAmount + cgstAmount + sgstAmount + igstAmount);

    const quotation = await prisma.quotation.create({
      data: {
        quotationNumber,
        leadId: leadId || undefined,
        customerId: customerId || undefined,
        customerName,
        customerCompany,
        customerEmail,
        customerPhone,
        customerAddress,
        customerGst,
        stateCode,
        subTotal,
        discountAmount: Number(discountAmount),
        taxableAmount,
        cgstAmount,
        sgstAmount,
        igstAmount,
        grandTotal,
        paymentTerms,
        deliveryTerms,
        validityDays: Number(validityDays),
        warrantyTerms,
        freightTerms,
        customerScope,
        inspectionTerms,
        specificationsNotes,
        status: 'DRAFT',
        items: {
          create: processedItems
        }
      },
      include: { items: true }
    });

    // If linked to a lead, update lead stage to Quotation Prepared
    if (leadId) {
      await prisma.lead.update({
        where: { id: leadId },
        data: { pipelineStage: 'QUOTATION_SENT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quotationNumber} Prepared (Draft - Internal Review)`,
          content: `Commercial quotation generated for Rs. ${grandTotal.toLocaleString('en-IN')}. [SAFE TESTING MODE] Saved as Draft. No external email was dispatched to customer.`
        }
      });
    }

    return res.status(201).json({ quotation });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST convert quotation to Sales Order with client PO fields
router.post('/:id/convert-to-order', async (req: Request, res: Response) => {
  try {
    const {
      customerPoNumber = `PO-${Math.floor(10000 + Math.random() * 90000)}`,
      customerPoDate = new Date(),
      advanceReceived = 0,
      deliveryPromiseDate,
      specialInstructions
    } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: { items: true }
    });

    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });

    const orderCount = await prisma.salesOrder.count();
    const orderNumber = `AG/SO/2026-27/${String(orderCount + 1).padStart(3, '0')}`;

    const total = quotation.grandTotal;
    const advance = Number(advanceReceived) || Math.round(total * 0.5);
    const balance = Math.max(0, total - advance);

    const salesOrder = await prisma.salesOrder.create({
      data: {
        orderNumber,
        quotationId: quotation.id,
        customerId: quotation.customerId,
        customerName: quotation.customerName,
        customerCompany: quotation.customerCompany,
        customerPhone: quotation.customerPhone,
        customerPoNumber,
        customerPoDate: new Date(customerPoDate),
        totalAmount: total,
        advanceReceived: advance,
        balanceAmount: balance,
        paymentTerms: quotation.paymentTerms,
        deliveryTerms: quotation.deliveryTerms,
        status: 'CONFIRMED',
        deliveryPromiseDate: deliveryPromiseDate ? new Date(deliveryPromiseDate) : new Date(Date.now() + 21 * 86400000),
        specialInstructions
      }
    });

    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: 'ACCEPTED' }
    });

    if (quotation.leadId) {
      await prisma.lead.update({
        where: { id: quotation.leadId },
        data: { pipelineStage: 'WON' }
      });
    }

    return res.status(201).json({ salesOrder });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT update/edit an existing quotation
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerName,
      customerCompany,
      customerEmail,
      customerPhone,
      customerAddress,
      customerGst,
      stateCode = 'MH',
      discountAmount = 0,
      paymentTerms,
      deliveryTerms,
      validityDays = 30,
      warrantyTerms,
      freightTerms,
      customerScope,
      inspectionTerms,
      specificationsNotes,
      status,
      items,
      editedByName = 'Sales Engineer',
      editReason = ''
    } = req.body;

    const existingQuote = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, lead: true, salesOrder: true }
    });

    if (!existingQuote) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (existingQuote.salesOrder && existingQuote.salesOrder.status === 'CONFIRMED') {
      return res.status(400).json({
        error: `Cannot edit quotation ${existingQuote.quotationNumber} because it is already converted to Confirmed Sales Order ${existingQuote.salesOrder.orderNumber}.`
      });
    }

    let subTotal = 0;
    const processedItems = (items || []).map((item: any) => {
      const qty = Number(item.quantity) || 1;
      const rate = Number(item.unitRate) || 0;
      const taxable = qty * rate;
      subTotal += taxable;
      const gstPct = Number(item.gstPercent) || 18.0;
      const total = taxable + (taxable * (gstPct / 100));
      return {
        productId: item.productId || undefined,
        description: item.description,
        hsnCode: item.hsnCode || '84279000',
        quantity: qty,
        unitRate: rate,
        taxableRate: taxable,
        gstPercent: gstPct,
        totalAmount: total,
        itemSpecsJson: item.itemSpecsJson ? (typeof item.itemSpecsJson === 'string' ? item.itemSpecsJson : JSON.stringify(item.itemSpecsJson)) : undefined
      };
    });

    const taxableAmount = Math.max(0, subTotal - Number(discountAmount));
    const isIntraState = !stateCode || stateCode === 'MH' || stateCode === 'Maharashtra';

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isIntraState) {
      cgstAmount = taxableAmount * 0.09;
      sgstAmount = taxableAmount * 0.09;
    } else {
      igstAmount = taxableAmount * 0.18;
    }

    const grandTotal = Math.round(taxableAmount + cgstAmount + sgstAmount + igstAmount);

    // Transaction: delete old items and recreate with new data
    const updatedQuotation = await prisma.$transaction(async (tx) => {
      await tx.quotationItem.deleteMany({
        where: { quotationId: id }
      });

      return await tx.quotation.update({
        where: { id },
        data: {
          customerName: customerName !== undefined ? customerName : existingQuote.customerName,
          customerCompany: customerCompany !== undefined ? customerCompany : existingQuote.customerCompany,
          customerEmail: customerEmail !== undefined ? customerEmail : existingQuote.customerEmail,
          customerPhone: customerPhone !== undefined ? customerPhone : existingQuote.customerPhone,
          customerAddress: customerAddress !== undefined ? customerAddress : existingQuote.customerAddress,
          customerGst: customerGst !== undefined ? customerGst : existingQuote.customerGst,
          stateCode: stateCode !== undefined ? stateCode : existingQuote.stateCode,
          subTotal,
          discountAmount: Number(discountAmount),
          taxableAmount,
          cgstAmount,
          sgstAmount,
          igstAmount,
          grandTotal,
          paymentTerms: paymentTerms !== undefined ? paymentTerms : existingQuote.paymentTerms,
          deliveryTerms: deliveryTerms !== undefined ? deliveryTerms : existingQuote.deliveryTerms,
          validityDays: Number(validityDays),
          warrantyTerms: warrantyTerms !== undefined ? warrantyTerms : existingQuote.warrantyTerms,
          freightTerms: freightTerms !== undefined ? freightTerms : existingQuote.freightTerms,
          customerScope: customerScope !== undefined ? customerScope : existingQuote.customerScope,
          inspectionTerms: inspectionTerms !== undefined ? inspectionTerms : existingQuote.inspectionTerms,
          specificationsNotes: specificationsNotes !== undefined ? specificationsNotes : existingQuote.specificationsNotes,
          status: status || existingQuote.status || 'DRAFT',
          items: {
            create: processedItems
          }
        },
        include: { items: true, lead: true }
      });
    });

    // If linked to a lead, log update in discussion timeline
    if (existingQuote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: existingQuote.leadId,
          type: 'NOTE',
          summary: `Quotation ${existingQuote.quotationNumber} Revised / Edited`,
          content: `Quotation updated to Rs. ${grandTotal.toLocaleString('en-IN')}.${editReason ? ` Modification Reason: "${editReason}".` : ''} Edited by: ${editedByName}.`
        }
      });
    }

    return res.json({ quotation: updatedQuotation });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE delete quotation with mandatory reasoning
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, deletedByName = 'Sales Engineer', revertLeadStage = true } = req.body;

    if (!reason || !reason.trim() || reason.trim().length < 3) {
      return res.status(400).json({
        error: 'A valid logical reason is mandatory to delete a quotation (e.g., Wrongly created by mistake, Internal testing, Superseded by revised quote).'
      });
    }

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, lead: true, salesOrder: true }
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (quotation.salesOrder && quotation.salesOrder.status === 'CONFIRMED') {
      return res.status(400).json({
        error: `Cannot delete quotation ${quotation.quotationNumber} because it is linked to Confirmed Sales Order ${quotation.salesOrder.orderNumber}. Void the sales order first.`
      });
    }

    const quotationNumber = quotation.quotationNumber;
    const leadId = quotation.leadId;
    const amountStr = quotation.grandTotal ? `Rs. ${quotation.grandTotal.toLocaleString('en-IN')}` : '';

    // If linked to lead, log deletion activity and optionally revert stage
    if (leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quotationNumber} Deleted / Voided`,
          content: `Quotation (${amountStr}) deleted from system.\nReason: "${reason.trim()}".\nDeleted by: ${deletedByName}.`,
          authorName: deletedByName,
          authorRole: 'SALES'
        }
      });

      // If revertLeadStage is true, check if any other quotation exists for this lead
      if (revertLeadStage) {
        const remainingQuotes = await prisma.quotation.count({
          where: {
            leadId,
            id: { not: id }
          }
        });

        if (remainingQuotes === 0) {
          const currentLead = await prisma.lead.findUnique({ where: { id: leadId } });
          if (currentLead && currentLead.pipelineStage === 'QUOTATION_SENT') {
            await prisma.lead.update({
              where: { id: leadId },
              data: { pipelineStage: 'QUALIFIED' }
            });

            await prisma.leadActivity.create({
              data: {
                leadId,
                type: 'STAGE_CHANGED',
                summary: 'Lead Stage Reverted to Specs Qualified',
                content: `Lead pipeline stage automatically reverted from Quotation Prepared to Specs Qualified following deletion of quotation ${quotationNumber}.`,
                authorName: 'System',
                authorRole: 'SYSTEM'
              }
            });
          }
        }
      }
    }

    // Record in audit log register
    await AuditService.logDeletion({
      entityType: 'QUOTATION',
      entityId: id,
      entityNumber: quotation.quotationNumber,
      partyName: quotation.customerCompany || quotation.customerName,
      amount: quotation.grandTotal,
      reasonCategory: req.body.reasonCategory || 'TEST_DEVELOPMENT_CLEANUP',
      reasonText: reason.trim(),
      deletedByName,
      deletedByRole: req.body.deletedByRole || 'SALES',
      details: quotation
    });

    // Delete quotation (cascade deletes quotation items)
    await prisma.quotation.delete({
      where: { id }
    });

    return res.json({
      success: true,
      message: `Quotation ${quotationNumber} deleted successfully. Logical reason recorded in audit logs.`,
      deletedQuotationNumber: quotationNumber
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Submit quotation for 2-stage approval (by Sales Engineer)
router.post('/:id/submit-for-approval', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { submittedByName = 'Sales Engineer' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'PENDING_SALES_MANAGER' }
    });

    if (quote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'NOTE_ADDED',
          summary: `Quotation ${quote.quotationNumber} Submitted for Sales Manager Approval`,
          content: `Submitted by ${submittedByName}. Awaiting Stage 1 (Sales Manager) review and approval.`,
          authorName: submittedByName,
          authorRole: 'SALES'
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Stage 1 Approval by Sales Manager
router.post('/:id/approve-manager', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { managerName = 'Sales Manager', notes = 'Approved commercial and technical scope.' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'PENDING_MANAGEMENT' }
    });

    if (quote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'NOTE_ADDED',
          summary: `Stage 1 Approval Passed: Quotation ${quote.quotationNumber}`,
          content: `Approved by Sales Manager ${managerName}.\nNotes: "${notes}".\nForwarded to Management for final Stage 2 sign-off.`,
          authorName: managerName,
          authorRole: 'MANAGER'
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Stage 2 Final Approval by Management / MD
router.post('/:id/approve-management', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { adminName = 'Managing Director', notes = 'Final Management sign-off granted.' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'APPROVED' }
    });

    if (quote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'NOTE_ADDED',
          summary: `Stage 2 Final Approval Passed: Quotation ${quote.quotationNumber} APPROVED`,
          content: `Approved by Management (${adminName}).\nNotes: "${notes}".\nQuotation is now officially unlocked and authorized for dispatch to client!`,
          authorName: adminName,
          authorRole: 'ADMIN'
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Reject / Request Revisions
router.post('/:id/reject-approval', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reviewerName = 'Reviewer', reviewerRole = 'MANAGER', reason = 'Revisions requested' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'DRAFT' }
    });

    if (quote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'NOTE_ADDED',
          summary: `Quotation ${quote.quotationNumber} Sent Back for Revision`,
          content: `Returned to Draft by ${reviewerName} (${reviewerRole}).\nRevision Feedback: "${reason}".`,
          authorName: reviewerName,
          authorRole: reviewerRole
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Dispatch Approved Quotation to Customer (Specifying Format 1 vs Format 2)
router.post('/:id/send-to-customer', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      selectedFormat = 'STANDARD', // 'STANDARD' (Format 1) | 'TECHNO_COMMERCIAL' (Format 2)
      recipientEmail,
      emailSubject,
      emailBody,
      cc,
      senderName = 'Sales Operations'
    } = req.body;

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, lead: true, customer: true }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const targetEmail = recipientEmail || quote.customerEmail;
    if (!targetEmail) {
      return res.status(400).json({ error: 'Customer recipient email is required to dispatch quotation' });
    }

    const formatLabel = selectedFormat === 'STANDARD'
      ? 'Format 1: Standard Commercial Quotation'
      : 'Format 2: Techno-Commercial Engineering Offer';

    const updated = await prisma.quotation.update({
      where: { id },
      data: {
        status: 'SENT',
        specificationsNotes: quote.specificationsNotes
          ? `${quote.specificationsNotes}\n[Dispatched as ${formatLabel}]`
          : `[Dispatched as ${formatLabel}]`
      }
    });

    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';

    // If live email delivery is turned on, send through EmailService
    if (isLiveEmailEnabled) {
      const subject = emailSubject || `Quotation ${quote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`;
      const htmlContent = emailBody || `
        <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 650px; line-height: 1.6;">
          <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
            <img src="cid:aepl-logo" alt="AEPL for MHE &amp; Hydraulic" style="height: 46px; width: auto; display: inline-block; vertical-align: middle; margin-right: 12px;" />
            <h2 style="color: #1e3a8a; display: inline-block; vertical-align: middle; margin: 0;">Aguatech Engineers Pvt. Ltd.</h2>
          </div>
          <p>Dear Sir / Madam,</p>
          <p>We are pleased to submit our official quotation <strong>${quote.quotationNumber}</strong> for your kind perusal.</p>
          <p><strong>Quotation Format:</strong> ${formatLabel}<br/>
          <strong>Quotation Value:</strong> ₹${quote.grandTotal.toLocaleString('en-IN')} (Inclusive of Taxes)<br/>
          <strong>Payment Terms:</strong> ${quote.paymentTerms || '50% Advance with PO, 50% Before Dispatch'}</p>
          <p>Please review the enclosed offer. Our technical sales team is available at your convenience for any discussions or technical clarifications.</p>
          <p>Warm regards,<br/><strong>Aguatech Engineers Pvt. Ltd.</strong><br/>Wagholi, Pune | +91-7030914656</p>
        </div>
      `;
      await EmailService.sendEmail({
        to: targetEmail,
        subject,
        html: htmlContent,
        cc
      });
    }

    // Record in lead audit timeline
    if (quote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'EMAIL_SENT',
          summary: `Quotation Dispatched: ${quote.quotationNumber} (${formatLabel})`,
          content: `Quotation ${quote.quotationNumber} dispatched to ${targetEmail} using ${formatLabel}.\nCommercial Total: ₹${quote.grandTotal.toLocaleString('en-IN')}\nDelivery Mode: ${isLiveEmailEnabled ? 'LIVE Dispatched via SMTP' : '🛡️ Safe Testing Mode (Simulated / No external mail sent)'}\nDispatched By: ${senderName}`,
          authorName: senderName,
          authorRole: 'SALES'
        }
      });
    }

    return res.json({
      success: true,
      quotation: updated,
      dispatchedMode: isLiveEmailEnabled ? 'LIVE' : 'SIMULATED_SAFE_MODE',
      formatLabel,
      recipientEmail: targetEmail
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
