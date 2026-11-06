import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// ==========================================
// 1. PURCHASE ORDERS (PO) TO VENDORS
// ==========================================
router.get('/orders', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.purchaseOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: true,
        items: true,
        goodsReceiptNotes: true,
        bills: true
      }
    });
    return res.json({ orders });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/orders', async (req: Request, res: Response) => {
  try {
    const {
      vendorId,
      deliveryExpectedDate,
      paymentTerms = '45 Days Credit from MRN',
      deliveryTerms = 'Door Delivery Wagholi Plant',
      specialNotes,
      items // Array of { itemCode, description, hsnCode, quantity, unit, unitRate, taxPercent }
    } = req.body;

    const count = await prisma.purchaseOrder.count();
    const poNumber = `AG/PO/2026-27/${String(count + 1).padStart(3, '0')}`;

    let subTotal = 0;
    let taxAmount = 0;

    const processedItems = (items || []).map((it: any) => {
      const q = Number(it.quantity) || 1;
      const r = Number(it.unitRate) || 0;
      const taxable = q * r;
      const taxPct = Number(it.taxPercent) || 18.0;
      const itemTax = taxable * (taxPct / 100);
      subTotal += taxable;
      taxAmount += itemTax;

      return {
        itemCode: it.itemCode || 'RAW-MAT',
        description: it.description,
        hsnCode: it.hsnCode || '7208',
        quantity: q,
        unit: it.unit || 'Nos',
        unitRate: r,
        taxPercent: taxPct,
        totalAmount: taxable + itemTax
      };
    });

    const grandTotal = subTotal + taxAmount;

    const po = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        vendorId,
        deliveryExpectedDate: deliveryExpectedDate ? new Date(deliveryExpectedDate) : undefined,
        paymentTerms,
        deliveryTerms,
        subTotal,
        taxAmount,
        grandTotal,
        status: 'ISSUED',
        specialNotes,
        items: {
          create: processedItems
        }
      },
      include: { vendor: true, items: true }
    });

    return res.status(201).json({ order: po });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. GOODS RECEIPT NOTES (GRN / MRN)
// ==========================================
router.get('/grns', async (_req: Request, res: Response) => {
  try {
    const grns = await prisma.goodsReceiptNote.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        purchaseOrder: true,
        vendor: true
      }
    });
    return res.json({ grns });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/grns', async (req: Request, res: Response) => {
  try {
    const {
      purchaseOrderId,
      vendorId,
      vendorDcNumber,
      vendorInvoiceRef,
      vehicleNumber,
      inspectedBy = 'QC Store Inspector',
      inspectionStatus = 'ACCEPTED',
      itemsReceived,
      remarks
    } = req.body;

    const count = await prisma.goodsReceiptNote.count();
    const grnNumber = `AG/GRN/2026-27/${String(count + 1).padStart(3, '0')}`;

    const grn = await prisma.goodsReceiptNote.create({
      data: {
        grnNumber,
        purchaseOrderId,
        vendorId,
        vendorDcNumber,
        vendorInvoiceRef,
        vehicleNumber,
        inspectedBy,
        inspectionStatus,
        itemsReceived: itemsReceived || 'Material inspected and received into warehouse',
        remarks
      },
      include: { purchaseOrder: true, vendor: true }
    });

    // Update PO status
    await prisma.purchaseOrder.update({
      where: { id: purchaseOrderId },
      data: { status: 'COMPLETED' }
    });

    return res.status(201).json({ grn });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. VENDOR BILLS (INWARD INVOICES)
// ==========================================
router.get('/bills', async (_req: Request, res: Response) => {
  try {
    const bills = await prisma.vendorBill.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        purchaseOrder: true,
        vendor: true
      }
    });
    return res.json({ bills });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/bills', async (req: Request, res: Response) => {
  try {
    const {
      purchaseOrderId,
      vendorId,
      vendorBillRef,
      billDate,
      dueDate,
      taxableAmount,
      cgstAmount = 0,
      sgstAmount = 0,
      igstAmount = 0,
      grandTotal
    } = req.body;

    const count = await prisma.vendorBill.count();
    const billNumber = `AG/VBILL/2026-27/${String(count + 1).padStart(3, '0')}`;

    const bill = await prisma.vendorBill.create({
      data: {
        billNumber,
        purchaseOrderId: purchaseOrderId || undefined,
        vendorId,
        vendorBillRef,
        billDate: billDate ? new Date(billDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : undefined,
        taxableAmount: Number(taxableAmount),
        cgstAmount: Number(cgstAmount),
        sgstAmount: Number(sgstAmount),
        igstAmount: Number(igstAmount),
        grandTotal: Number(grandTotal || (Number(taxableAmount) + Number(cgstAmount) + Number(sgstAmount) + Number(igstAmount))),
        paymentStatus: 'UNPAID',
        matchStatus: '3WAY_MATCHED'
      },
      include: { purchaseOrder: true, vendor: true }
    });

    return res.status(201).json({ bill });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
