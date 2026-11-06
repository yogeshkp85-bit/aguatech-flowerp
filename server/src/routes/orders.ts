import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// GET all Sales Orders
router.get('/', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.salesOrder.findMany({
      orderBy: { orderDate: 'desc' },
      include: {
        quotation: { include: { items: true } },
        invoices: true,
        challans: true,
        customer: true
      }
    });
    return res.json({ orders });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all Tax Invoices
router.get('/invoices', async (_req: Request, res: Response) => {
  try {
    const invoices = await prisma.salesInvoice.findMany({
      orderBy: { invoiceDate: 'desc' },
      include: {
        salesOrder: {
          include: { quotation: { include: { items: true } } }
        }
      }
    });
    return res.json({ invoices });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all Delivery Challans
router.get('/challans', async (_req: Request, res: Response) => {
  try {
    const challans = await prisma.deliveryChallan.findMany({
      orderBy: { challanDate: 'desc' },
      include: {
        salesOrder: true
      }
    });
    return res.json({ challans });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST generate GST Tax Invoice & Delivery Challan from Sales Order
router.post('/:id/generate-invoice', async (req: Request, res: Response) => {
  try {
    const {
      eWayBillNumber,
      transporterName = 'VRL Logistics / SafeXpress',
      vehicleNumber = 'MH-12-RN-5842',
      lrNumber,
      driverPhone = '+91-9822301760',
      paymentStatus = 'PARTIAL',
      notes
    } = req.body;

    const order = await prisma.salesOrder.findUnique({
      where: { id: req.params.id },
      include: { quotation: { include: { items: true } } }
    });

    if (!order) return res.status(404).json({ error: 'Sales Order not found' });

    const invCount = await prisma.salesInvoice.count();
    const invoiceNumber = `AG/INV/2026-27/${String(invCount + 1).padStart(3, '0')}`;

    const dcCount = await prisma.deliveryChallan.count();
    const challanNumber = `AG/DC/2026-27/${String(dcCount + 1).padStart(3, '0')}`;

    const taxable = order.quotation?.taxableAmount || (order.totalAmount / 1.18);
    const cgst = order.quotation?.cgstAmount || 0;
    const sgst = order.quotation?.sgstAmount || 0;
    const igst = order.quotation?.igstAmount || 0;

    // Create Tax Invoice
    const invoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber,
        salesOrderId: order.id,
        customerGst: order.quotation?.customerGst || '27AABCU9603R1ZM',
        billingAddress: order.quotation?.customerAddress || 'Pune, Maharashtra',
        shippingAddress: order.quotation?.customerAddress || 'Pune, Maharashtra',
        eWayBillNumber: eWayBillNumber || `2810${Date.now().toString().slice(-8)}`,
        transporterName,
        vehicleNumber,
        lrNumber: lrNumber || `LR-${Math.floor(100000 + Math.random() * 900000)}`,
        taxableAmount: taxable,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        grandTotal: order.totalAmount,
        paymentStatus,
        notes
      }
    });

    // Create Delivery Challan
    const challan = await prisma.deliveryChallan.create({
      data: {
        challanNumber,
        salesOrderId: order.id,
        transporterName,
        vehicleNumber,
        driverPhone,
        eWayBillNumber: invoice.eWayBillNumber,
        dispatchAddress: 'Aguatech Engineers, Gat No 124, Wagholi Industrial Area, Pune - 412207',
        itemsSummary: `${order.quotation?.items?.[0]?.description || 'Industrial Equipment'} (Qty: 1 Unit)`,
        status: 'DISPATCHED'
      }
    });

    // Update Sales Order Status
    await prisma.salesOrder.update({
      where: { id: order.id },
      data: { status: 'DISPATCHED' }
    });

    return res.status(201).json({ invoice, challan });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
