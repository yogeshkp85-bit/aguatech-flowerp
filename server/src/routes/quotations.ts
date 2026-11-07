import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// GET all quotations
router.get('/', async (_req: Request, res: Response) => {
  try {
    const quotations = await prisma.quotation.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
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

// GET single quotation with all details
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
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
    const quotationNumber = `AG/QT/2026-27/${String(count + 1).padStart(3, '0')}`;

    let subTotal = 0;
    const processedItems = (items || []).map((item: any) => {
      const qty = Number(item.quantity) || 1;
      const rate = Number(item.unitRate) || 0;
      const taxable = qty * rate;
      subTotal += taxable;
      const gstPct = Number(item.gstPercent) || 18.0;
      const total = taxable + (taxable * (gstPct / 100));
      return {
        description: item.description,
        hsnCode: item.hsnCode || '8427',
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

export default router;
