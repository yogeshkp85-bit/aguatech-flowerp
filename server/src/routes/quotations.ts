import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { EmailService } from '../services/emailService';
import { DispatchQueueService } from '../services/dispatchQueueService';
import { AuditService } from '../services/auditService';
import { ImapPollerService } from '../services/imapPoller';
import { QuotationPdfService } from '../services/quotationPdfService';
import { DocumentEmailTemplate } from '../services/documentEmailTemplate';
import fs from 'fs';
import path from 'path';

const router = Router();

// GET all quotations
router.get('/', async (_req: Request, res: Response) => {
  try {
    const quotations = await prisma.quotation.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: true } },
        lead: {
          include: {
            assignedUser: {
              select: { id: true, name: true, email: true, role: true, designation: true }
            }
          }
        },
        customer: true,
        salesOrder: true
      }
    });
    return res.json({ quotations });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper: Compute a guaranteed unique sequential quotation number
export async function getGuaranteedUniqueQuotationNumber(requestedNum?: string): Promise<string> {
  const allQuotes = await prisma.quotation.findMany({
    select: { quotationNumber: true }
  });
  const existingSet = new Set(
    allQuotes.map((q) => (q.quotationNumber || '').toUpperCase().trim()).filter(Boolean)
  );

  // If requestedNum is explicitly provided and NOT currently taken, return it
  if (requestedNum && typeof requestedNum === 'string' && requestedNum.trim().length > 0) {
    const trimmed = requestedNum.trim();
    if (!existingSet.has(trimmed.toUpperCase())) {
      return trimmed;
    }
  }

  // Determine series preference
  const isAgSeries = requestedNum && /QT\//i.test(requestedNum);
  const isSrvSeries = requestedNum && /SRV/i.test(requestedNum);

  if (isAgSeries) {
    let maxAgNum = 0;
    for (const q of allQuotes) {
      const match = (q.quotationNumber || '').match(/QT\/.*?(\d+)$/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (!isNaN(n) && n > maxAgNum) maxAgNum = n;
      }
    }
    let candidate = maxAgNum + 1;
    let candidateStr = `AG/QT/2026-27/${String(candidate).padStart(3, '0')}`;
    while (existingSet.has(candidateStr.toUpperCase())) {
      candidate++;
      candidateStr = `AG/QT/2026-27/${String(candidate).padStart(3, '0')}`;
    }
    return candidateStr;
  }

  if (isSrvSeries) {
    let maxSrvNum = 0;
    for (const q of allQuotes) {
      const match = (q.quotationNumber || '').match(/SRV[-/](\d+)/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (!isNaN(n) && n > maxSrvNum) maxSrvNum = n;
      }
    }
    let candidate = maxSrvNum + 1;
    let candidateStr = `AEPL/26/SRV-${String(candidate).padStart(4, '0')}`;
    while (existingSet.has(candidateStr.toUpperCase())) {
      candidate++;
      candidateStr = `AEPL/26/SRV-${String(candidate).padStart(4, '0')}`;
    }
    return candidateStr;
  }

  // Default: Commercial Engineering Series (AEPL/26/CE-XXXX)
  let maxCeNum = 358;
  for (const q of allQuotes) {
    const match = (q.quotationNumber || '').match(/CE[-/](\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!isNaN(n) && n > maxCeNum) maxCeNum = n;
    }
  }
  let candidate = maxCeNum + 1;
  let candidateStr = `AEPL/26/CE-${String(candidate).padStart(4, '0')}`;
  while (existingSet.has(candidateStr.toUpperCase())) {
    candidate++;
    candidateStr = `AEPL/26/CE-${String(candidate).padStart(4, '0')}`;
  }
  return candidateStr;
}

// GET Next sequential quotation number (auto-increments from highest serial number)
router.get('/next-number', async (_req: Request, res: Response) => {
  try {
    const nextCeNumber = await getGuaranteedUniqueQuotationNumber('AEPL/26/CE-');
    const nextAgNumber = await getGuaranteedUniqueQuotationNumber('AG/QT/');
    const nextSrvNumber = await getGuaranteedUniqueQuotationNumber('AEPL/26/SRV-');

    return res.json({
      nextQuotationNumber: nextCeNumber,
      nextCeNumber,
      nextAgNumber,
      nextSrvNumber,
      lastQuotationNumber: nextCeNumber
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Delivery Settings & Live Email Dispatch Status
router.get('/delivery-settings', async (_req: Request, res: Response) => {
  try {
    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';
    const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';
    const marketingEmail = process.env.MARKETING_EMAIL || 'marketing@aguatech.in';

    return res.json({
      isLiveEmailEnabled,
      smtpUser,
      marketingEmail,
      mode: isLiveEmailEnabled ? 'LIVE_GOOGLE_SMTP' : 'SAFE_TESTING_SIMULATED',
      modeDescription: isLiveEmailEnabled
        ? '⚡ Live Outbound Active: Customer emails are dispatched directly to recipients via Google SMTP.'
        : '🛡️ Safe Testing Mode: Customer emails are simulated and logged in CRM without sending real emails.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Toggle Live Email Dispatch Mode
router.post('/toggle-live-email', async (req: Request, res: Response) => {
  try {
    const { enabled } = req.body;
    const targetState = typeof enabled === 'boolean'
      ? enabled
      : process.env.ENABLE_LIVE_CUSTOMER_EMAILS !== 'true';

    process.env.ENABLE_LIVE_CUSTOMER_EMAILS = targetState ? 'true' : 'false';

    try {
      const envPath = path.resolve(process.cwd(), '.env');
      if (fs.existsSync(envPath)) {
        let content = fs.readFileSync(envPath, 'utf8');
        if (content.includes('ENABLE_LIVE_CUSTOMER_EMAILS=')) {
          content = content.replace(/^ENABLE_LIVE_CUSTOMER_EMAILS=.*$/m, `ENABLE_LIVE_CUSTOMER_EMAILS=${process.env.ENABLE_LIVE_CUSTOMER_EMAILS}`);
        } else {
          content += `\nENABLE_LIVE_CUSTOMER_EMAILS=${process.env.ENABLE_LIVE_CUSTOMER_EMAILS}`;
        }
        fs.writeFileSync(envPath, content, 'utf8');
      }
    } catch (e) {
      console.warn('Could not persist ENABLE_LIVE_CUSTOMER_EMAILS to .env:', e);
    }

    return res.json({
      success: true,
      isLiveEmailEnabled: targetState,
      mode: targetState ? 'LIVE_GOOGLE_SMTP' : 'SAFE_TESTING_SIMULATED',
      message: targetState
        ? '⚡ Live Customer Email Dispatch is now ENABLED. All dispatched quotations will send real emails via Google SMTP.'
        : '🛡️ Safe Testing Mode ENABLED. All quotation dispatches are simulated safely without emailing customers.'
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

    const quotationNumber = await getGuaranteedUniqueQuotationNumber(req.body.quotationNumber);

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

    let quotation: any;
    let attempts = 0;
    let effectiveQuotationNumber = quotationNumber;

    while (attempts < 5) {
      try {
        quotation = await prisma.quotation.create({
          data: {
            quotationNumber: effectiveQuotationNumber,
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
        break;
      } catch (createErr: any) {
        if (createErr.code === 'P2002' && attempts < 4) {
          attempts++;
          effectiveQuotationNumber = await getGuaranteedUniqueQuotationNumber();
          continue;
        }
        throw createErr;
      }
    }

    // If linked to a lead, update lead stage to Quote Draft
    if (leadId) {
      await prisma.lead.update({
        where: { id: leadId },
        data: { pipelineStage: 'QUOTATION_DRAFT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quotationNumber} Prepared (Draft - Internal Review)`,
          content: `Commercial quotation generated for Rs. ${grandTotal.toLocaleString('en-IN')}. Lead stage set to Quote Draft. Ready for internal 1st Stage approval.`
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

    // Auto-update linked Service Ticket if quotation originated from a service ticket
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          const poDateFormatted = customerPoDate ? new Date(customerPoDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              status: 'IN_PROGRESS',
              serviceHeadNotes: `Customer PO Received (${customerPoNumber} dt ${poDateFormatted}). Advance: ₹${advance}. Service & repair authorized.`
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('Notice updating linked ticket on PO receive:', e.message);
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
    const {
      reason,
      reasonText,
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP',
      deletedByName = 'Sales Engineer',
      revertLeadStage = true
    } = req.body;

    const effectiveReason = (reasonText || reason || '').trim() || (reasonCategory === 'TEST_DEVELOPMENT_CLEANUP' ? 'Test entry created during development, need to delete' : '');

    if (!effectiveReason || effectiveReason.length < 3) {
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

    if (quotation.salesOrder) {
      if (reasonCategory === 'TEST_DEVELOPMENT_CLEANUP') {
        // Safe cleanup for test/development orders
        await prisma.salesInvoice.deleteMany({ where: { salesOrderId: quotation.salesOrder.id } }).catch(() => {});
        await prisma.deliveryChallan.deleteMany({ where: { salesOrderId: quotation.salesOrder.id } }).catch(() => {});
        await prisma.salesOrder.delete({ where: { id: quotation.salesOrder.id } }).catch(() => {});
      } else if (quotation.salesOrder.status === 'CONFIRMED') {
        return res.status(400).json({
          error: `Cannot delete quotation ${quotation.quotationNumber} because it is linked to Confirmed Sales Order ${quotation.salesOrder.orderNumber}. Void the sales order first.`
        });
      }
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
          content: `Quotation (${amountStr}) deleted from system.\nReason: "${effectiveReason}".\nDeleted by: ${deletedByName}.`,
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
          const quoteStages = ['QUOTATION_SENT', 'QUOTATION_DRAFT', 'QUOTATION_PREPARED', 'PENDING_MGR_APPROVAL', 'PENDING_MGMT_APPROVAL', 'QUOTATION_APPROVED'];
          if (currentLead && quoteStages.includes(currentLead.pipelineStage)) {
            await prisma.lead.update({
              where: { id: leadId },
              data: { pipelineStage: 'QUALIFIED' }
            });

            await prisma.leadActivity.create({
              data: {
                leadId,
                type: 'STAGE_CHANGED',
                summary: 'Lead Stage Reverted to Specs Qualified',
                content: `Lead pipeline stage automatically reverted from ${currentLead.pipelineStage} to Specs Qualified following deletion of quotation ${quotationNumber}.`,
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
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: req.body.deletedByRole || 'SALES',
      details: quotation
    });

    // If linked to a ServiceTicket, update its note
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              serviceHeadNotes: `Quotation ${quotationNumber} voided/deleted (${effectiveReason}).`
            }
          }).catch(() => {});
        }
      }
    } catch (e) {}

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
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'PENDING_MGR_APPROVAL' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quote.quotationNumber} Submitted for Sales Manager Approval`,
          content: `Submitted by ${submittedByName}. Lead stage shifted to 1st Appr (Mgr). Awaiting Stage 1 review and approval.`,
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
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'PENDING_MGMT_APPROVAL' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Stage 1 Approval Passed: Quotation ${quote.quotationNumber}`,
          content: `Approved by Sales Manager ${managerName}.\nNotes: "${notes}".\nLead stage shifted to 2nd Appr (MD). Forwarded to Management for final sign-off.`,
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

export async function syncProductsFromQuotationToMaster(quoteId: string, authorName = 'Executive Approval') {
  const quote = await prisma.quotation.findUnique({
    where: { id: quoteId },
    include: {
      items: {
        include: { product: true }
      }
    }
  });

  if (!quote || !quote.items || quote.items.length === 0) {
    return { created: [], updated: [] };
  }

  const created: string[] = [];
  const updated: string[] = [];

  for (const it of quote.items) {
    let specs: any = {};
    if (it.itemSpecsJson) {
      try {
        specs = JSON.parse(it.itemSpecsJson);
      } catch {
        specs = { technicalScope: it.itemSpecsJson };
      }
    }

    let modelCode = (specs.modelCode || it.product?.itemCode || '').trim();
    const title = it.description ? it.description.trim() : 'Industrial Equipment';

    if (!modelCode && it.description) {
      const parenMatch = it.description.match(/\(([^)]+)\)$/);
      if (parenMatch) {
        modelCode = parenMatch[1].trim();
      } else {
        const modelMatch = it.description.match(/Model(?:\s*No\.?)?:?\s*([A-Za-z0-9\-_\.\/]+)/i);
        if (modelMatch) {
          modelCode = modelMatch[1].trim();
        }
      }
    }

    if (!modelCode) {
      const slug = title.replace(/[^A-Za-z0-9]/g, '-').slice(0, 15).toUpperCase();
      modelCode = `AG-${slug}`;
    }

    const descLower = (title + ' ' + (specs.technicalScope || '')).toLowerCase();
    let category = 'MATERIAL_HANDLING';
    if (descLower.includes('crane') || descLower.includes('hoist') || descLower.includes('eot') || descLower.includes('gantry')) {
      category = 'CRANES_HOISTS';
    } else if (descLower.includes('scissor') || descLower.includes('goods lift') || descLower.includes('aerial') || descLower.includes('dock')) {
      category = 'HYDRAULIC_LIFTS';
    } else if (descLower.includes('stacker')) {
      category = 'STACKERS';
    } else if (descLower.includes('pump') || descLower.includes('valve') || descLower.includes('cylinder') || descLower.includes('power pack')) {
      category = 'HYDRAULIC_COMPONENTS';
    }

    const hsnCode = it.hsnCode || '84279000';
    const basePrice = Number(it.unitRate) || 0;
    const technicalScope = (specs.technicalScope || '').trim();
    const uom = specs.uom || 'NOS';

    let existingProd = null;
    if (it.productId) {
      const candidate = await prisma.productMaster.findUnique({ where: { id: it.productId } });
      if (candidate) {
        const cleanCandidate = (candidate.itemCode || '').replace(/[\s\-_]+/g, '').toUpperCase();
        const cleanModel = (modelCode || '').replace(/[\s\-_]+/g, '').toUpperCase();
        if (!cleanModel || cleanCandidate === cleanModel) {
          existingProd = candidate;
        }
      }
    }
    if (!existingProd && modelCode) {
      existingProd = await prisma.productMaster.findFirst({
        where: {
          itemCode: { equals: modelCode }
        }
      });
    }
    if (!existingProd && title) {
      existingProd = await prisma.productMaster.findFirst({
        where: {
          name: { equals: title }
        }
      });
    }

    if (existingProd) {
      let parsedExistingSpecs: any = {};
      try {
        if (existingProd.specsJson) parsedExistingSpecs = JSON.parse(existingProd.specsJson);
      } catch {}

      parsedExistingSpecs.lastQuotationNumber = quote.quotationNumber;
      parsedExistingSpecs.lastApprovedAt = new Date().toISOString();
      parsedExistingSpecs.lastApprovedBy = authorName;
      if (technicalScope) {
        parsedExistingSpecs.latestApprovedBullets = technicalScope;
      }

      await prisma.productMaster.update({
        where: { id: existingProd.id },
        data: {
          description: technicalScope || existingProd.description,
          hsnCode: hsnCode || existingProd.hsnCode,
          basePrice: basePrice > 0 ? basePrice : existingProd.basePrice,
          unit: uom || existingProd.unit,
          specsJson: JSON.stringify(parsedExistingSpecs)
        }
      });

      if (!it.productId || it.productId !== existingProd.id) {
        await prisma.quotationItem.update({
          where: { id: it.id },
          data: { productId: existingProd.id }
        });
      }

      updated.push(`${existingProd.itemCode} (${existingProd.name})`);
    } else {
      const newSpecsMeta = {
        source: 'QUOTATION_LEARNED',
        quotationNumber: quote.quotationNumber,
        learnedAt: new Date().toISOString(),
        approvedBy: authorName,
        bulletPoints: technicalScope
      };

      const newProd = await prisma.productMaster.create({
        data: {
          itemCode: modelCode,
          name: title,
          category,
          description: technicalScope || title,
          hsnCode,
          gstRate: Number(it.gstPercent) || 18.0,
          basePrice,
          unit: uom,
          specsJson: JSON.stringify(newSpecsMeta),
          stockQuantity: 0,
          reorderLevel: 2
        }
      });

      await prisma.quotationItem.update({
        where: { id: it.id },
        data: { productId: newProd.id }
      });

      created.push(`${newProd.itemCode} (${newProd.name})`);
    }
  }

  try {
    const { EquipmentMatcherService } = await import('../services/equipmentMatcherService');
    await EquipmentMatcherService.refreshFromDatabase();
  } catch {}

  return { created, updated };
}

// POST Stage 2 Final Approval by Management / MD
router.post('/:id/approve-management', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { adminName = 'Managing Director', notes = 'Final Management sign-off granted.' } = req.body;

    const quote = await prisma.quotation.findUnique({ 
      where: { id },
      include: {
        items: { include: { product: true } }
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'APPROVED' }
    });

    // Automatically sync new products and revised specifications to Product Master
    const syncResult = await syncProductsFromQuotationToMaster(id, adminName);

    if (quote.leadId) {
      const syncSummary = [];
      if (syncResult.created.length > 0) syncSummary.push(`Added ${syncResult.created.length} new product(s) to Master (${syncResult.created.join(', ')})`);
      if (syncResult.updated.length > 0) syncSummary.push(`Updated ${syncResult.updated.length} existing product(s) in Master (${syncResult.updated.join(', ')})`);

      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'QUOTATION_APPROVED' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Stage 2 Final Approval Passed: Quotation ${quote.quotationNumber} APPROVED`,
          content: `Approved by Management (${adminName}).\nNotes: "${notes}".\nQuotation is officially authorized for dispatch! Lead stage moved to Quote Approved.\n\n✨ Product Master Sync:\n${syncSummary.length > 0 ? syncSummary.join('\n') : 'All product specifications verified against Master.'}`,
          authorName: adminName,
          authorRole: 'ADMIN'
        }
      });
    }

    return res.json({ 
      success: true, 
      quotation: updated,
      productMasterSync: syncResult
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Manually sync quotation items into Product Master (e.g. for already approved quotes)
router.post('/:id/sync-products-to-master', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { authorName = 'Executive Sync' } = req.body;
    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const syncResult = await syncProductsFromQuotationToMaster(id, authorName);
    return res.json({
      success: true,
      quotationNumber: quote.quotationNumber,
      syncResult
    });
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
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'QUOTATION_DRAFT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quote.quotationNumber} Returned to Draft for Revision`,
          content: `Returned to Draft by ${reviewerName} (${reviewerRole}). Lead stage reverted to Quote Draft.\nRevision Feedback: "${reason}".`,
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
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const targetEmail = recipientEmail || quote.customerEmail;
    if (!targetEmail) {
      return res.status(400).json({ error: 'Customer recipient email is required to dispatch quotation' });
    }

    const formatLabel = selectedFormat === 'STANDARD'
      ? 'Format 1: Standard Commercial Quotation'
      : 'Format 2: Techno-Commercial Engineering Offer';

    const senderEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const dispatchMeta = {
      dispatchedAt: new Date().toISOString(),
      formatLabel,
      fromEmail: senderEmail,
      toEmail: targetEmail,
      ccEmail: cc || 'marketing@aguatech.in',
      dispatchedBy: senderName
    };

    let updatedNotes = quote.specificationsNotes;
    if (quote.specificationsNotes) {
      try {
        const parsed = JSON.parse(quote.specificationsNotes);
        if (parsed && typeof parsed === 'object') {
          parsed.lastDispatch = dispatchMeta;
          updatedNotes = JSON.stringify(parsed);
        } else {
          updatedNotes = `${quote.specificationsNotes}\n[Dispatched to ${targetEmail} from ${senderEmail}]`;
        }
      } catch {
        updatedNotes = `${quote.specificationsNotes}\n[Dispatched to ${targetEmail} from ${senderEmail}]`;
      }
    } else {
      updatedNotes = JSON.stringify({ lastDispatch: dispatchMeta });
    }

    const updated = await prisma.quotation.update({
      where: { id },
      data: {
        status: 'SENT',
        specificationsNotes: updatedNotes
      }
    });

    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';

    // Generate official executive PDF
    let pdfBuffer: Buffer | null = null;
    try {
      pdfBuffer = await QuotationPdfService.generateQuotationPdf(quote, selectedFormat);
    } catch (pdfErr: any) {
      console.error('⚠️ Could not generate Quotation PDF:', pdfErr.message);
    }

    // Build complete professional proposal email using Executive Aguatech Branded Template
    const subject = emailSubject || `Quotation ${quote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`;
    const htmlContent = DocumentEmailTemplate.buildQuotationEmail({
      quote,
      format: selectedFormat,
      coverNote: emailBody,
      senderName,
      salesRep: quote.lead?.assignedUser
    });

    const pdfFilename = `Aguatech_Quotation_${quote.quotationNumber.replace(/[\/\\:]/g, '_')}.pdf`;
    const queueAttachments = pdfBuffer
      ? [
          {
            filename: pdfFilename,
            content: pdfBuffer.toString('base64'),
            contentType: 'application/pdf'
          }
        ]
      : [];

    // Always enqueue in high-priority dispatch queue for external Office Dispatcher Relay
    await DispatchQueueService.enqueue({
      type: 'QUOTATION',
      refId: quote.id,
      referenceNumber: quote.quotationNumber,
      to: targetEmail,
      cc: cc || 'marketing@aguatech.in',
      fromEmail: senderEmail,
      senderName: senderName || 'Aguatech Engineers Pvt. Ltd.',
      subject,
      html: htmlContent,
      attachments: queueAttachments
    });

    // Also attempt immediate direct send if running in an environment with unblocked SMTP
    let directSendSuccess = false;
    if (isLiveEmailEnabled) {
      directSendSuccess = await EmailService.sendEmail({
        to: targetEmail,
        subject,
        html: htmlContent,
        cc,
        senderName: senderName || 'Aguatech Engineers Pvt. Ltd.',
        attachments: pdfBuffer
          ? [
              {
                filename: pdfFilename,
                content: pdfBuffer,
                contentType: 'application/pdf'
              }
            ]
          : undefined
      }).catch(() => false);
    }

    // Record in lead audit timeline and update lead pipeline stage to QUOTATION_SENT
    if (quote.leadId) {
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'QUOTATION_SENT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'EMAIL_SENT',
          summary: `Quotation Dispatched: ${quote.quotationNumber} (${formatLabel})`,
          content: `Quotation ${quote.quotationNumber} dispatched to customer.\nFrom: ${senderEmail}\nTo: ${targetEmail}\nCC: ${cc || 'marketing@aguatech.in'}\nFormat: ${formatLabel}\nCommercial Total: ₹${quote.grandTotal.toLocaleString('en-IN')}\nDelivery Mode: ${isLiveEmailEnabled ? `LIVE Dispatched via Google Workspace (${senderEmail})` : '🛡️ Safe Testing Mode (Simulated / No external mail sent)'}\nDispatched By: ${senderName}`,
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
      fromEmail: senderEmail,
      recipientEmail: targetEmail,
      pdfGenerated: !!pdfBuffer
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Download / View Official Quotation PDF (Format 1: Standard or Format 2: Techno-Commercial)
router.get('/:id/pdf', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const format = (req.query.format as string) === 'STANDARD' ? 'STANDARD' : 'TECHNO_COMMERCIAL';

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const pdfBuffer = await QuotationPdfService.generateQuotationPdf(quote, format);
    const filename = `Aguatech_Quotation_${quote.quotationNumber.replace(/[\/\\:]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Verify quotation dispatch status directly against Gmail IMAP
router.post('/:id/verify-gmail', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: { lead: true, customer: true }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const customerEmail = quote.customerEmail || quote.customer?.email || quote.lead?.email;
    const result = await ImapPollerService.verifyQuotationEmailInGmail({
      customerEmail: customerEmail || undefined,
      quotationNumber: quote.quotationNumber,
      customerCompany: quote.customerCompany || undefined,
      customerName: quote.customerName || undefined
    });

    if (result.found && result.matchedEmail) {
      let parsedSpecs: any = {};
      try {
        if (quote.specificationsNotes) {
          parsedSpecs = JSON.parse(quote.specificationsNotes);
        }
      } catch {
        parsedSpecs = {};
      }

      parsedSpecs.verifiedInGmail = {
        verifiedAt: new Date().toISOString(),
        status: result.status,
        uid: result.matchedEmail.uid,
        date: result.matchedEmail.date,
        formattedDate: result.matchedEmail.formattedDate,
        from: result.matchedEmail.from,
        to: result.matchedEmail.to,
        cc: result.matchedEmail.cc,
        subject: result.matchedEmail.subject,
        messageId: result.matchedEmail.messageId,
        channel: result.matchedEmail.channel,
        isSentFromAguatech: result.matchedEmail.isSentFromAguatech,
        isDeliveredToCustomer: result.matchedEmail.isDeliveredToCustomer,
        summaryNote: result.matchedEmail.summaryNote,
        mailboxSearched: result.mailboxSearched,
        totalMatches: result.allMatches?.length || 1
      };

      const updateData: any = {
        specificationsNotes: JSON.stringify(parsedSpecs)
      };

      // If quotation was in DRAFT or APPROVED and the email was actually delivered to customer, mark as SENT
      if ((quote.status === 'DRAFT' || quote.status === 'APPROVED') && result.matchedEmail.isDeliveredToCustomer) {
        updateData.status = 'SENT';
      }

      const updated = await prisma.quotation.update({
        where: { id },
        data: updateData,
        include: {
          items: { include: { product: true } },
          lead: true,
          customer: true,
          salesOrder: true
        }
      });

      if (quote.leadId) {
        await prisma.leadActivity.create({
          data: {
            leadId: quote.leadId,
            type: 'EMAIL_SENT',
            summary: `Gmail Delivery Verified: ${result.matchedEmail.subject}`,
            content: `Verified directly via Gmail (${result.mailboxSearched}):\n${result.matchedEmail.summaryNote}\nRecipient: ${result.matchedEmail.to}\nCC: ${result.matchedEmail.cc || 'None'}\nMessage-ID: ${result.matchedEmail.messageId}`,
            authorName: 'Gmail IMAP Verifier',
            authorRole: 'SYSTEM'
          }
        }).catch(() => {});
      }

      return res.json({
        success: true,
        verification: result,
        quotation: updated
      });
    }

    return res.json({
      success: false,
      verification: result,
      quotation: quote
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST generate GST Tax Invoice for completed service & repair quotation
router.post('/:id/generate-service-invoice', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      transporterName = 'Field Service Engineer Van / Hand Delivery',
      vehicleNumber = 'MH-12-SRV-01',
      notes = ''
    } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, salesOrder: { include: { invoices: true } } }
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    // Ensure a sales order exists for this quotation
    let salesOrderId = quotation.salesOrder?.id;
    if (!salesOrderId) {
      const orderCount = await prisma.salesOrder.count();
      const orderNumber = `AG/SO/2026-27/${String(orderCount + 1).padStart(3, '0')}`;
      const newSo = await prisma.salesOrder.create({
        data: {
          orderNumber,
          quotationId: quotation.id,
          customerId: quotation.customerId,
          customerName: quotation.customerName,
          customerCompany: quotation.customerCompany,
          customerPhone: quotation.customerPhone,
          customerPoNumber: `PO-SERVICE-APPROVED`,
          customerPoDate: new Date(),
          totalAmount: quotation.grandTotal,
          advanceReceived: 0,
          balanceAmount: quotation.grandTotal,
          paymentTerms: quotation.paymentTerms || '100% on completion of repair work & testing',
          deliveryTerms: quotation.deliveryTerms || 'Immediate / On-Site Service',
          status: 'DISPATCHED'
        }
      });
      salesOrderId = newSo.id;
    } else {
      await prisma.salesOrder.update({
        where: { id: salesOrderId },
        data: { status: 'DISPATCHED' }
      });
    }

    const invCount = await prisma.salesInvoice.count();
    const invoiceNumber = `AG/INV/2026-27/${String(invCount + 1).padStart(3, '0')}`;

    const taxable = quotation.taxableAmount || (quotation.grandTotal / 1.18);
    const cgst = quotation.cgstAmount || 0;
    const sgst = quotation.sgstAmount || 0;
    const igst = quotation.igstAmount || 0;

    const invoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber,
        salesOrderId,
        customerGst: quotation.customerGst || '27AABCU9603R1ZM',
        billingAddress: quotation.customerAddress || 'Factory Site, Maharashtra',
        shippingAddress: quotation.customerAddress || 'Factory Site, Maharashtra',
        transporterName,
        vehicleNumber,
        lrNumber: `SRV-REP-${Math.floor(10000 + Math.random() * 90000)}`,
        taxableAmount: taxable,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        grandTotal: quotation.grandTotal,
        paymentStatus: 'UNPAID',
        notes: notes || `GST Tax Invoice for Service & Repair Quotation ${quotation.quotationNumber}`
      }
    });

    // Update quotation status to INVOICED
    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: 'INVOICED' }
    });

    // Update linked Service Ticket if any
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              status: 'RESOLVED',
              workDoneSummary: `Service and parts replacement completed. GST Tax Invoice ${invoiceNumber} issued for ₹${quotation.grandTotal.toLocaleString('en-IN')}. Awaiting payment.`
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('Notice updating linked ticket on invoice:', e.message);
    }

    return res.status(201).json({
      success: true,
      message: `Tax Invoice ${invoiceNumber} issued successfully! Tracked in Payment Recovery Hub.`,
      invoice
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST record payment for service quotation and close out loop
router.post('/:id/record-payment', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      amount,
      paymentDate = new Date(),
      paymentMode = 'NEFT_RTGS',
      utrNumber = `UTR-${Date.now().toString().slice(-8)}`,
      notes = 'Service repair invoice payment received in full'
    } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        salesOrder: {
          include: { invoices: true }
        }
      }
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    const receivedAmt = Number(amount) || quotation.grandTotal;

    // 1. Update Invoices under this sales order to PAID
    if (quotation.salesOrder?.invoices && quotation.salesOrder.invoices.length > 0) {
      for (const inv of quotation.salesOrder.invoices) {
        await prisma.salesInvoice.update({
          where: { id: inv.id },
          data: {
            paymentStatus: 'PAID',
            notes: `${inv.notes || ''} | Received ₹${receivedAmt.toLocaleString('en-IN')} via ${paymentMode} UTR: ${utrNumber}`.trim()
          }
        });
      }
    }

    // 2. Update Sales Order balance to 0 and status to COMPLETED
    if (quotation.salesOrder) {
      await prisma.salesOrder.update({
        where: { id: quotation.salesOrder.id },
        data: {
          balanceAmount: 0,
          advanceReceived: quotation.grandTotal,
          status: 'COMPLETED'
        }
      });
    }

    // 3. Update Quotation status to PAID_CLOSED
    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: 'PAID_CLOSED' }
    });

    // 4. Create entry in Accounting Ledger
    await prisma.accountingLedger.create({
      data: {
        entryDate: new Date(paymentDate),
        type: 'PAYMENT_RECEIVED',
        accountName: `${quotation.customerCompany || quotation.customerName} (Service & Repairs)`,
        debit: 0,
        credit: receivedAmt,
        referenceNumber: utrNumber,
        description: `Full payment received for Service Quote ${quotation.quotationNumber} via ${paymentMode}. Ref: ${utrNumber}. ${notes}`
      }
    }).catch((err) => console.warn('Ledger entry notice:', err.message));

    // 5. Update linked Service Ticket to CLOSED
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              status: 'CLOSED',
              resolutionNotes: `Full payment of ₹${receivedAmt.toLocaleString('en-IN')} received via ${paymentMode} (UTR: ${utrNumber}). Service call officially closed.`
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('Notice updating linked ticket on payment:', e.message);
    }

    return res.json({
      success: true,
      message: `Payment of ₹${receivedAmt.toLocaleString('en-IN')} successfully recorded. Quotation, invoice, and service ticket closed.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
