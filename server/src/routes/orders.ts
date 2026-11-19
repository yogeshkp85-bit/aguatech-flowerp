import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';
import { DispatchQueueService } from '../services/dispatchQueueService';
import { QuotationPdfService } from '../services/quotationPdfService';
import { DocumentEmailTemplate } from '../services/documentEmailTemplate';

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
      include: {
        quotation: { include: { items: true } },
        customer: true
      }
    });

    if (!order) return res.status(404).json({ error: 'Sales Order not found' });

    let orderMeta: Record<string, any> = {};
    if (order.specialInstructions) {
      try {
        orderMeta = JSON.parse(order.specialInstructions);
      } catch {}
    }

    const resolvedBillingAddress = orderMeta.billingAddress || order.quotation?.customerAddress || (order as any).customer?.billingAddress || 'Plot No 24 Sector 13 Auric, Shendra MIDC, Chhatrapati Sambhajinagar - 431154';
    const resolvedShippingAddress = orderMeta.shippingAddress || (order as any).customer?.shippingAddress || resolvedBillingAddress;
    const resolvedGst = orderMeta.customerGst || order.quotation?.customerGst || (order as any).customer?.gstin || '27AAGCN8366F1Z4';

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
        customerGst: resolvedGst,
        billingAddress: resolvedBillingAddress,
        shippingAddress: resolvedShippingAddress,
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
        notes: notes || orderMeta.notes || order.specialInstructions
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

// PUT edit / update Sales Order (Full Enterprise Edit: Billing/Shipping Address, PO, Advance & Contact Fields)
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerCompany,
      customerName,
      customerPhone,
      customerEmail,
      customerGst,
      billingAddress,
      shippingAddress,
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
      editReason = 'Sales Order details & address updated'
    } = req.body;

    const existing = await prisma.salesOrder.findUnique({
      where: { id },
      include: { quotation: true, customer: true }
    });
    if (!existing) return res.status(404).json({ error: 'Sales Order not found' });

    // Parse existing metadata from specialInstructions
    let instructionsObj: Record<string, any> = {};
    if (existing.specialInstructions) {
      try {
        instructionsObj = JSON.parse(existing.specialInstructions);
      } catch {
        instructionsObj = { notes: existing.specialInstructions };
      }
    }

    if (billingAddress !== undefined) instructionsObj.billingAddress = String(billingAddress).trim();
    if (shippingAddress !== undefined) instructionsObj.shippingAddress = String(shippingAddress).trim();
    if (customerGst !== undefined) instructionsObj.customerGst = String(customerGst).trim();
    if (customerEmail !== undefined) instructionsObj.customerEmail = String(customerEmail).trim();
    if (specialInstructions !== undefined) instructionsObj.notes = String(specialInstructions).trim();
    instructionsObj.lastEditedAt = new Date().toISOString();
    instructionsObj.lastEditedReason = editReason;

    const newAdvance = advanceReceived !== undefined ? Number(advanceReceived) : existing.advanceReceived;
    const newTotal = totalAmount !== undefined ? Number(totalAmount) : existing.totalAmount;
    const newBalance = balanceAmount !== undefined ? Number(balanceAmount) : Math.max(0, newTotal - newAdvance);

    const updated = await prisma.salesOrder.update({
      where: { id },
      data: {
        customerCompany: customerCompany !== undefined ? String(customerCompany).trim() : existing.customerCompany,
        customerName: customerName !== undefined ? String(customerName).trim() : existing.customerName,
        customerPhone: customerPhone !== undefined ? String(customerPhone).trim() : existing.customerPhone,
        customerPoNumber: customerPoNumber !== undefined ? String(customerPoNumber).trim() : existing.customerPoNumber,
        customerPoDate: customerPoDate ? new Date(customerPoDate) : existing.customerPoDate,
        totalAmount: newTotal,
        advanceReceived: newAdvance,
        balanceAmount: newBalance,
        paymentTerms: paymentTerms !== undefined ? String(paymentTerms).trim() : existing.paymentTerms,
        deliveryTerms: deliveryTerms !== undefined ? String(deliveryTerms).trim() : existing.deliveryTerms,
        status: status !== undefined ? String(status).trim() : existing.status,
        deliveryPromiseDate: deliveryPromiseDate ? new Date(deliveryPromiseDate) : existing.deliveryPromiseDate,
        specialInstructions: JSON.stringify(instructionsObj)
      },
      include: {
        quotation: { include: { items: { include: { product: true } } } },
        invoices: true,
        challans: true,
        customer: true
      }
    });

    // Also synchronize CustomerMaster if linked
    if (existing.customerId) {
      await prisma.customerMaster.update({
        where: { id: existing.customerId },
        data: {
          companyName: customerCompany !== undefined ? String(customerCompany).trim() : undefined,
          contactPerson: customerName !== undefined ? String(customerName).trim() : undefined,
          phone: customerPhone !== undefined ? String(customerPhone).trim() : undefined,
          email: customerEmail !== undefined ? String(customerEmail).trim() : undefined,
          gstin: customerGst !== undefined ? String(customerGst).trim() : undefined,
          billingAddress: billingAddress !== undefined ? String(billingAddress).trim() : undefined
        }
      }).catch(() => {});
    }

    // Also synchronize linked Quotation if present
    if (existing.quotationId) {
      await prisma.quotation.update({
        where: { id: existing.quotationId },
        data: {
          customerCompany: customerCompany !== undefined ? String(customerCompany).trim() : undefined,
          customerName: customerName !== undefined ? String(customerName).trim() : undefined,
          customerPhone: customerPhone !== undefined ? String(customerPhone).trim() : undefined,
          customerAddress: billingAddress !== undefined ? String(billingAddress).trim() : undefined,
          customerGst: customerGst !== undefined ? String(customerGst).trim() : undefined
        }
      }).catch(() => {});
    }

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
            <td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>${it.description || it.product?.name}</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${it.quantity}</td>
            <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right;">₹${it.totalAmount.toLocaleString('en-IN')}</td>
          </tr>`
      )
      .join('');

    // Generate official Order Acknowledgement PDF
    let pdfBuffer: Buffer | null = null;
    try {
      pdfBuffer = await QuotationPdfService.generateSalesOrderPdf(order);
    } catch (pdfErr: any) {
      console.error('⚠️ Could not generate Sales Order PDF:', pdfErr.message);
    }

    const htmlContent = DocumentEmailTemplate.buildSalesOrderEmail({
      order,
      coverNote: notes
    });

    const subject = `Order Acknowledgement ${order.orderNumber} (Ref PO: ${order.customerPoNumber || 'Confirmed'}) - Aguatech Engineers Pvt. Ltd.`;
    const pdfFilename = `Aguatech_Order_Acknowledgement_${order.orderNumber.replace(/[\/\\:]/g, '_')}.pdf`;
    const attachments = pdfBuffer
      ? [
          {
            filename: pdfFilename,
            content: pdfBuffer.toString('base64'),
            contentType: 'application/pdf'
          }
        ]
      : [];

    await DispatchQueueService.enqueue({
      type: 'SALES_ORDER',
      refId: order.id,
      referenceNumber: order.orderNumber,
      to: targetEmail,
      cc: ccEmail,
      fromEmail: 'info@aguatech.in',
      senderName: 'Aguatech Order Operations',
      subject,
      html: htmlContent,
      attachments
    });

    return res.json({
      success: true,
      orderNumber: order.orderNumber,
      recipient: targetEmail,
      pdfGenerated: !!pdfBuffer,
      message: `Order Acknowledgement ${order.orderNumber} with official PDF successfully queued for dispatch to ${targetEmail}!`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Download / View Official Order Acknowledgement PDF
router.get('/:id/pdf', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const order = await prisma.salesOrder.findUnique({
      where: { id },
      include: {
        quotation: { include: { items: { include: { product: true } } } },
        customer: true
      }
    });
    if (!order) return res.status(404).json({ error: 'Sales Order not found' });

    const pdfBuffer = await QuotationPdfService.generateSalesOrderPdf(order);
    const filename = `Aguatech_Order_Acknowledgement_${order.orderNumber.replace(/[\/\\:]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
