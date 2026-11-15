import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';
import { DispatchQueueService } from '../services/dispatchQueueService';

const router = Router();

// GET all Sales Orders
router.get('/', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.salesOrder.findMany({
      orderBy: { orderDate: 'desc' },
      include: {
        quotation: { include: { items: { include: { product: true } } } },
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
          include: { quotation: { include: { items: { include: { product: true } } } } }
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

    const challanItemsText = order.quotation?.items && order.quotation.items.length > 0
      ? order.quotation.items.map(it => `${it.description} (Qty: ${it.quantity})`).join(' | ')
      : 'Industrial Material Handling Equipment (Qty: 1 Unit)';

    // Create Delivery Challan
    const challan = await prisma.deliveryChallan.create({
      data: {
        challanNumber,
        salesOrderId: order.id,
        transporterName,
        vehicleNumber,
        driverPhone,
        eWayBillNumber: invoice.eWayBillNumber,
        dispatchAddress: 'Aguatech Engineers Pvt. Ltd., M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune - 412207',
        itemsSummary: challanItemsText,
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

// DELETE Void / Delete a test or cancelled Sales Order
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason = 'Internal testing / Voided order', deletedByName = 'Administrator', deletedByRole = 'ADMIN', reasonCategory = 'TEST_DEVELOPMENT_CLEANUP' } = req.body;

    const order = await prisma.salesOrder.findUnique({
      where: { id },
      include: {
        invoices: true,
        challans: true,
        quotation: true
      }
    });

    if (!order) {
      return res.status(404).json({ error: 'Sales Order not found' });
    }

    // Log deletion in audit register before deleting
    await AuditService.logDeletion({
      entityType: 'SALES_ORDER',
      entityId: id,
      entityNumber: order.orderNumber,
      partyName: order.customerCompany || order.customerName,
      amount: order.totalAmount,
      reasonCategory,
      reasonText: reason,
      deletedByName,
      deletedByRole,
      details: order
    });

    // Delete any linked invoices and challans first
    if (order.invoices.length > 0) {
      await prisma.salesInvoice.deleteMany({ where: { salesOrderId: id } });
    }
    if (order.challans.length > 0) {
      await prisma.deliveryChallan.deleteMany({ where: { salesOrderId: id } });
    }

    // If linked to quotation, revert quotation status back to APPROVED so it can be re-evaluated
    if (order.quotationId) {
      await prisma.quotation.update({
        where: { id: order.quotationId },
        data: { status: 'APPROVED' }
      });
    }

    // Delete the sales order
    await prisma.salesOrder.delete({ where: { id } });

    // If linked to a lead, log activity
    if (order.quotation?.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: order.quotation.leadId,
          type: 'STAGE_CHANGED',
          summary: `Sales Order ${order.orderNumber} Deleted / Voided`,
          content: `Sales Order (${order.orderNumber}) deleted from system.\nReason: "${reason}".\nDeleted by: ${deletedByName}.`,
          authorName: deletedByName,
          authorRole: 'ADMIN'
        }
      });
    }

    return res.json({
      success: true,
      message: `Sales Order ${order.orderNumber} successfully deleted/voided. Reason recorded in audit register: "${reason}".`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT edit / update Sales Order
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerPoNumber,
      customerPoDate,
      totalAmount,
      advanceReceived,
      balanceAmount,
      paymentTerms,
      deliveryTerms,
      status,
      deliveryPromiseDate,
      specialInstructions,
      editReason = 'Order terms updated'
    } = req.body;

    const existing = await prisma.salesOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Sales Order not found' });

    const updated = await prisma.salesOrder.update({
      where: { id },
      data: {
        customerPoNumber: customerPoNumber !== undefined ? customerPoNumber : existing.customerPoNumber,
        customerPoDate: customerPoDate ? new Date(customerPoDate) : existing.customerPoDate,
        totalAmount: totalAmount !== undefined ? Number(totalAmount) : existing.totalAmount,
        advanceReceived: advanceReceived !== undefined ? Number(advanceReceived) : existing.advanceReceived,
        balanceAmount: balanceAmount !== undefined ? Number(balanceAmount) : existing.balanceAmount,
        paymentTerms: paymentTerms !== undefined ? paymentTerms : existing.paymentTerms,
        deliveryTerms: deliveryTerms !== undefined ? deliveryTerms : existing.deliveryTerms,
        status: status !== undefined ? status : existing.status,
        deliveryPromiseDate: deliveryPromiseDate ? new Date(deliveryPromiseDate) : existing.deliveryPromiseDate,
        specialInstructions: specialInstructions !== undefined ? `${specialInstructions} [Edited: ${editReason}]` : existing.specialInstructions
      }
    });

    return res.json({ success: true, salesOrder: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT edit / update Tax Invoice
router.put('/invoices/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerGst,
      billingAddress,
      shippingAddress,
      eWayBillNumber,
      transporterName,
      vehicleNumber,
      lrNumber,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal,
      paymentStatus,
      notes,
      editReason = 'Invoice details updated during test/production check'
    } = req.body;

    const existing = await prisma.salesInvoice.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Invoice not found' });

    const updated = await prisma.salesInvoice.update({
      where: { id },
      data: {
        customerGst: customerGst !== undefined ? customerGst : existing.customerGst,
        billingAddress: billingAddress !== undefined ? billingAddress : existing.billingAddress,
        shippingAddress: shippingAddress !== undefined ? shippingAddress : existing.shippingAddress,
        eWayBillNumber: eWayBillNumber !== undefined ? eWayBillNumber : existing.eWayBillNumber,
        transporterName: transporterName !== undefined ? transporterName : existing.transporterName,
        vehicleNumber: vehicleNumber !== undefined ? vehicleNumber : existing.vehicleNumber,
        lrNumber: lrNumber !== undefined ? lrNumber : existing.lrNumber,
        taxableAmount: taxableAmount !== undefined ? Number(taxableAmount) : existing.taxableAmount,
        cgstAmount: cgstAmount !== undefined ? Number(cgstAmount) : existing.cgstAmount,
        sgstAmount: sgstAmount !== undefined ? Number(sgstAmount) : existing.sgstAmount,
        igstAmount: igstAmount !== undefined ? Number(igstAmount) : existing.igstAmount,
        grandTotal: grandTotal !== undefined ? Number(grandTotal) : existing.grandTotal,
        paymentStatus: paymentStatus !== undefined ? paymentStatus : existing.paymentStatus,
        notes: notes !== undefined ? `${notes} [Edited: ${editReason}]` : existing.notes
      }
    });

    return res.json({ success: true, invoice: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Void / Delete a test Tax Invoice
router.delete('/invoices/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { 
      reason,
      reasonText,
      deletedByName = 'Finance Controller',
      deletedByRole = 'ACCOUNTS',
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP'
    } = req.body;

    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const invoice = await prisma.salesInvoice.findUnique({
      where: { id },
      include: { salesOrder: true }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Log deletion in audit register before deleting
    await AuditService.logDeletion({
      entityType: 'INVOICE',
      entityId: id,
      entityNumber: invoice.invoiceNumber,
      partyName: invoice.salesOrder?.customerCompany || invoice.salesOrder?.customerName || 'Customer',
      amount: invoice.grandTotal,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole,
      details: invoice
    });

    await prisma.salesInvoice.delete({ where: { id } });

    // If sales order has no remaining invoices, revert status to CONFIRMED
    const remainingInvoices = await prisma.salesInvoice.count({
      where: { salesOrderId: invoice.salesOrderId }
    });

    if (remainingInvoices === 0 && invoice.salesOrder) {
      await prisma.salesOrder.update({
        where: { id: invoice.salesOrderId },
        data: { status: 'CONFIRMED' }
      });
    }

    return res.json({
      success: true,
      message: `Invoice ${invoice.invoiceNumber} deleted/voided. Reason recorded in audit register: "${reason}".`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Void / Delete a test Delivery Challan
router.delete('/challans/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      reason = 'Test entry created during development, need to delete',
      deletedByName = 'Logistics Lead',
      deletedByRole = 'OPERATIONS',
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP'
    } = req.body;

    const challan = await prisma.deliveryChallan.findUnique({
      where: { id },
      include: { salesOrder: true }
    });
    if (!challan) {
      return res.status(404).json({ error: 'Challan not found' });
    }

    // Log deletion in audit register before deleting
    await AuditService.logDeletion({
      entityType: 'CHALLAN',
      entityId: id,
      entityNumber: challan.challanNumber,
      partyName: challan.salesOrder?.customerCompany || challan.dispatchAddress || 'Client',
      amount: 0,
      reasonCategory,
      reasonText: reason,
      deletedByName,
      deletedByRole,
      details: challan
    });

    await prisma.deliveryChallan.delete({ where: { id } });

    return res.json({
      success: true,
      message: `Delivery Challan ${challan.challanNumber} deleted/voided. Reason recorded in audit register: "${reason}".`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST dispatch official Order Acknowledgement (OA) to customer via Email
router.post('/:id/send-order-acknowledgement', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { recipientEmail, ccEmail = 'marketing@aguatech.in', notes } = req.body;

    const order = await prisma.salesOrder.findUnique({
      where: { id },
      include: {
        quotation: {
          include: { items: { include: { product: true } } }
        },
        customer: true
      }
    });

    if (!order) {
      return res.status(404).json({ error: 'Sales Order not found' });
    }

    const targetEmail = recipientEmail || order.customer?.email || order.quotation?.customerEmail;
    if (!targetEmail) {
      return res.status(400).json({ error: 'Customer email address is required to dispatch Order Acknowledgement' });
    }

    const itemsSummary = (order.quotation?.items || [])
      .map(
        (it, idx) =>
          `<tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${idx + 1}</td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>${it.product?.name || it.description}</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${it.quantity}</td>
            <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right;">₹${it.totalAmount.toLocaleString('en-IN')}</td>
          </tr>`
      )
      .join('');

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 650px; line-height: 1.6;">
        <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
          <h2 style="color: #1e3a8a; margin: 0;">Aguatech Engineers Pvt. Ltd.</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; color: #64748b;">Industrial Material Handling Equipment & Automation Works</p>
        </div>
        <p>Dear ${order.customerName || 'Valued Customer'},</p>
        <p>We gratefully acknowledge receipt of your Purchase Order and are pleased to issue our official <strong>Order Acknowledgement (OA)</strong>.</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
          <tr>
            <td style="padding: 6px; background-color: #f8fafc; font-weight: bold; width: 40%;">Sales Order No:</td>
            <td style="padding: 6px;">${order.orderNumber}</td>
          </tr>
          <tr>
            <td style="padding: 6px; background-color: #f8fafc; font-weight: bold;">Customer PO Reference:</td>
            <td style="padding: 6px;">${order.customerPoNumber || 'Ref Under Processing'} (${order.customerPoDate ? new Date(order.customerPoDate).toLocaleDateString('en-IN') : 'Confirmed'})</td>
          </tr>
          <tr>
            <td style="padding: 6px; background-color: #f8fafc; font-weight: bold;">Order Commercial Total:</td>
            <td style="padding: 6px;">₹${order.totalAmount.toLocaleString('en-IN')} (Inclusive of Taxes)</td>
          </tr>
          <tr>
            <td style="padding: 6px; background-color: #f8fafc; font-weight: bold;">Advance Received:</td>
            <td style="padding: 6px; color: #059669; font-weight: bold;">₹${order.advanceReceived.toLocaleString('en-IN')}</td>
          </tr>
          <tr>
            <td style="padding: 6px; background-color: #f8fafc; font-weight: bold;">Balance Payable:</td>
            <td style="padding: 6px;">₹${order.balanceAmount.toLocaleString('en-IN')} (${order.paymentTerms || 'Against PDI prior to dispatch'})</td>
          </tr>
          <tr>
            <td style="padding: 6px; background-color: #f8fafc; font-weight: bold;">Committed Delivery:</td>
            <td style="padding: 6px;">${order.deliveryPromiseDate ? new Date(order.deliveryPromiseDate).toLocaleDateString('en-IN') : '2-3 Weeks from PO'} (${order.deliveryTerms || 'Ex-Works Wagholi Pune'})</td>
          </tr>
        </table>

        ${itemsSummary ? `
        <h4 style="margin: 16px 0 8px 0; color: #0f172a;">Equipment Booked for Production:</h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="padding: 6px; border: 1px solid #e2e8f0; width: 40px;">#</th>
              <th style="padding: 6px; border: 1px solid #e2e8f0; text-align: left;">Item Description</th>
              <th style="padding: 6px; border: 1px solid #e2e8f0; width: 60px;">Qty</th>
              <th style="padding: 6px; border: 1px solid #e2e8f0; text-align: right; width: 100px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemsSummary}
          </tbody>
        </table>` : ''}

        ${notes ? `<p style="background: #f8fafc; padding: 10px; border-left: 3px solid #0284c7; font-size: 12px;"><strong>Special Remarks:</strong> ${notes}</p>` : ''}

        <p>Production scheduling has been initiated at our Wagholi Pune plant. Pre-Dispatch Inspection (PDI) will be coordinated prior to factory release.</p>
        <p>Warm regards,<br/><strong>Sales Operations Team</strong><br/>Aguatech Engineers Pvt. Ltd.<br/>Wagholi, Pune | +91-7030914656</p>
      </div>
    `;

    const subject = `Order Acknowledgement ${order.orderNumber} (Ref PO: ${order.customerPoNumber || 'Confirmed'}) - Aguatech Engineers Pvt. Ltd.`;

    await DispatchQueueService.enqueue({
      type: 'SALES_ORDER',
      refId: order.id,
      referenceNumber: order.orderNumber,
      to: targetEmail,
      cc: ccEmail,
      fromEmail: 'info@aguatech.in',
      senderName: 'Aguatech Order Operations',
      subject,
      html: htmlContent
    });

    return res.json({
      success: true,
      orderNumber: order.orderNumber,
      recipient: targetEmail,
      message: `Order Acknowledgement ${order.orderNumber} successfully queued for dispatch to ${targetEmail}!`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
