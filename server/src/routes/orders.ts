import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';
import { DispatchQueueService } from '../services/dispatchQueueService';
import { QuotationPdfService } from '../services/quotationPdfService';
import { DocumentEmailTemplate } from '../services/documentEmailTemplate';
import { syncSalesOrderToKeyline } from './reports';
import { OldErpDocSyncService } from '../services/oldErpDocSyncService';
import { UserMailboxService } from '../services/userMailboxService';

const router = Router();

function parseInvoiceNotesMeta(raw?: string | null): Record<string, any> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch { }
  return { remarks: String(raw).trim() };
}

function serializeInvoiceNotesMeta(meta: Record<string, any>): string {
  const cleaned: Record<string, any> = { __invMeta: true };
  for (const [k, v] of Object.entries(meta)) {
    if (v !== undefined && v !== null && v !== '') {
      cleaned[k] = v;
    }
  }
  return JSON.stringify(cleaned);
}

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
      customInvoiceNumber,
      customChallanNumber,
      invoiceDate,
      eWayBillNumber,
      eWayBillDate,
      transporterName = 'VRL Logistics / SafeXpress',
      transporterId,
      vehicleNumber = 'MH-12-RN-5842',
      lrNumber,
      driverPhone = '+91-9822301760',
      paymentStatus = 'PARTIAL',
      paymentTerms,
      advanceReceived,
      balanceAmount,
      customerGst,
      billingAddress,
      shippingAddress,
      pfCharges,
      discountAmount,
      taxableAmount: bodyTaxableAmount,
      cgstAmount: bodyCgstAmount,
      sgstAmount: bodySgstAmount,
      igstAmount: bodyIgstAmount,
      grandTotal: bodyGrandTotal,
      irnNumber,
      ackNumber,
      ackDate,
      otherReferences,
      isPartialDispatch = false,
      dispatchedQty,
      totalQty,
      dispatchNotes,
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
      } catch { }
    }

    const resolvedBillingAddress = (billingAddress && String(billingAddress).trim()) || orderMeta.billingAddress || order.quotation?.customerAddress || (order as any).customer?.billingAddress || 'Plot No 24 Sector 13 Auric, Shendra MIDC, Chhatrapati Sambhajinagar - 431154';
    const resolvedShippingAddress = (shippingAddress && String(shippingAddress).trim()) || orderMeta.shippingAddress || (order as any).customer?.shippingAddress || resolvedBillingAddress;
    const resolvedGst = (customerGst && String(customerGst).trim()) || orderMeta.customerGst || order.quotation?.customerGst || (order as any).customer?.gstin || '27AAGCN8366F1Z4';

    const invCount = await prisma.salesInvoice.count();
    const invoiceNumber = customInvoiceNumber && String(customInvoiceNumber).trim()
      ? String(customInvoiceNumber).trim()
      : `AG/INV/2026-27/${String(invCount + 1).padStart(3, '0')}`;

    const dcCount = await prisma.deliveryChallan.count();
    const challanNumber = customChallanNumber && String(customChallanNumber).trim()
      ? String(customChallanNumber).trim()
      : `AG/DC/2026-27/${String(dcCount + 1).padStart(3, '0')}`;

    const parsedInvoiceDate = invoiceDate ? new Date(invoiceDate) : new Date();

    const pfVal = pfCharges !== undefined ? Math.max(0, Number(pfCharges) || 0) : Number(orderMeta.pfCharges || 0);
    const discVal = discountAmount !== undefined ? Math.max(0, Number(discountAmount) || 0) : Number(order.quotation?.discountAmount || orderMeta.discountAmount || 0);

    const baseTaxable = bodyTaxableAmount !== undefined
      ? Number(bodyTaxableAmount) || 0
      : (order.quotation?.taxableAmount || (order.totalAmount / 1.18));
    const isInterstate = resolvedGst.length >= 2 && resolvedGst.slice(0, 2) !== '27';
    const taxable = Math.round(baseTaxable * 100) / 100;
    const effectiveTaxBase = Math.max(0, taxable + pfVal - discVal);
    const defaultGstRatio = order.quotation ? ((order.quotation.cgstAmount || order.quotation.sgstAmount || order.quotation.igstAmount) > 0 ? 0.18 : 0.18) : 0.18;
    const cgst = bodyCgstAmount !== undefined
      ? Number(bodyCgstAmount) || 0
      : (order.quotation && pfCharges === undefined && discountAmount === undefined
        ? (order.quotation.cgstAmount || 0)
        : (isInterstate ? 0 : Math.round(effectiveTaxBase * (defaultGstRatio / 2) * 100) / 100));
    const sgst = bodySgstAmount !== undefined
      ? Number(bodySgstAmount) || 0
      : (order.quotation && pfCharges === undefined && discountAmount === undefined
        ? (order.quotation.sgstAmount || 0)
        : (isInterstate ? 0 : Math.round(effectiveTaxBase * (defaultGstRatio / 2) * 100) / 100));
    const igst = bodyIgstAmount !== undefined
      ? Number(bodyIgstAmount) || 0
      : (order.quotation && pfCharges === undefined && discountAmount === undefined
        ? (order.quotation.igstAmount || 0)
        : (isInterstate ? Math.round(effectiveTaxBase * defaultGstRatio * 100) / 100 : 0));
    const computedGrandTotal = bodyGrandTotal !== undefined
      ? Number(bodyGrandTotal) || 0
      : (pfCharges !== undefined || discountAmount !== undefined
        ? Math.round((effectiveTaxBase + cgst + sgst + igst) * 100) / 100
        : order.totalAmount);

    const resolvedAdvancePaid = advanceReceived !== undefined
      ? Math.max(0, Number(advanceReceived) || 0)
      : (paymentStatus === 'PAID' ? computedGrandTotal : Number(order.advanceReceived || 0));
    const resolvedBalanceDue = paymentStatus === 'PAID'
      ? 0
      : (balanceAmount !== undefined ? Math.max(0, Number(balanceAmount) || 0) : Math.max(0, computedGrandTotal - resolvedAdvancePaid));
    const resolvedPaymentTerms = (paymentTerms && String(paymentTerms).trim()) || order.paymentTerms || '50% Advance with PO, Balance prior to Dispatch';

    const invNotesMeta = {
      transporterId: transporterId ? String(transporterId).trim() : '',
      eWayBillDate: eWayBillDate ? String(eWayBillDate).trim() : '',
      paymentTerms: resolvedPaymentTerms,
      advanceReceived: resolvedAdvancePaid,
      balanceAmount: resolvedBalanceDue,
      pfCharges: pfVal,
      discountAmount: discVal,
      irnNumber: irnNumber ? String(irnNumber).trim() : '',
      ackNumber: ackNumber ? String(ackNumber).trim() : '',
      ackDate: ackDate ? String(ackDate).trim() : '',
      otherReferences: otherReferences ? String(otherReferences).trim() : '',
      equipmentDescription: orderMeta.equipmentDescription || (order.quotation?.items?.[0]?.description || ''),
      remarks: notes ? String(notes).trim() : (orderMeta.notes || '')
    };

    // Create Tax Invoice
    const invoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber,
        invoiceDate: parsedInvoiceDate,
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
        grandTotal: computedGrandTotal,
        paymentStatus,
        notes: serializeInvoiceNotesMeta(invNotesMeta)
      }
    });

    const defaultOrderQty = (order.quotation?.items || []).reduce((s, it) => s + (Number(it.quantity) || 1), 0) || 1;
    const effectiveTotalQty = Math.max(1, Number(totalQty || orderMeta.totalQty || defaultOrderQty) || 1);
    const prevDispatched = Math.max(0, Number(orderMeta.dispatchedQty) || 0);
    const lotQty = isPartialDispatch
      ? Math.max(1, Number(dispatchedQty) || 1)
      : Math.max(1, effectiveTotalQty - prevDispatched);
    const newDispatchedQty = isPartialDispatch
      ? Math.min(effectiveTotalQty, prevDispatched + lotQty)
      : effectiveTotalQty;
    const remainingQty = Math.max(0, effectiveTotalQty - newDispatchedQty);
    const nextOrderStatus = isPartialDispatch && remainingQty > 0 ? 'PARTLY_DISPATCHED' : 'DISPATCHED';

    const effectiveProjectNo = (order.projectNumber && order.projectNumber.trim())
      ? order.projectNumber.trim()
      : order.orderNumber.trim();
    const projSerialPrefix = effectiveProjectNo.replace(/\s+/g, '').toUpperCase();

    // Auto-create Machine Serial Number(s) & Warranty Certificate(s) at delivery based on Sales Order & Project Number
    const createdSerials: string[] = [];
    const createdWarranties: Array<{ certificateNumber: string; serialNumber: string; id: string }> = [];
    try {
      const linkedWo = await prisma.workOrder.findFirst({
        where: { OR: [{ salesOrderId: order.id }, { projectNumber: effectiveProjectNo }] },
        include: { product: true }
      });

      let targetProductId: string | null =
        linkedWo?.productId ||
        order.quotation?.items?.[0]?.productId ||
        null;

      if (!targetProductId && order.quotation?.items?.[0]?.description) {
        const descWords = order.quotation.items[0].description.split(/\s+/).slice(0, 3).join(' ');
        const matchedProd = await prisma.productMaster.findFirst({
          where: { name: { contains: descWords } }
        }).catch(() => null);
        if (matchedProd) targetProductId = matchedProd.id;
      }
      if (!targetProductId) {
        const fallbackProd = await prisma.productMaster.findFirst().catch(() => null);
        if (fallbackProd) targetProductId = fallbackProd.id;
      }

      if (targetProductId) {
        const warrantyEnd = new Date(parsedInvoiceDate);
        warrantyEnd.setFullYear(warrantyEnd.getFullYear() + 1);
        const resolvedCustEmail = orderMeta.customerEmail || order.quotation?.customerEmail || (order as any).customer?.email || undefined;
        const resolvedCustCompany = order.customerCompany || order.customerName;

        // Reuse any pre-created IN_STOCK serial on this WorkOrder first (without existing warranty)
        const preCreatedSerials = linkedWo
          ? await prisma.machineSerialNumber.findMany({
            where: { workOrderId: linkedWo.id, warranty: null },
            orderBy: { manufactureDate: 'asc' }
          })
          : [];

        const startUnitIdx = prevDispatched + 1;
        const endUnitIdx = Math.max(startUnitIdx, prevDispatched + lotQty);

        for (let unitIdx = startUnitIdx; unitIdx <= endUnitIdx; unitIdx++) {
          const suffix = String(unitIdx).padStart(2, '0');
          const desiredSerial = `${projSerialPrefix}-${suffix}`;
          const reused = preCreatedSerials.shift();

          let machineSerialRecord: any = null;
          if (reused) {
            const clash = reused.serialNumber !== desiredSerial
              ? await prisma.machineSerialNumber.findUnique({ where: { serialNumber: desiredSerial } })
              : null;
            machineSerialRecord = await prisma.machineSerialNumber.update({
              where: { id: reused.id },
              data: {
                serialNumber: clash ? reused.serialNumber : desiredSerial,
                customerName: resolvedCustCompany,
                customerPhone: order.customerPhone || undefined,
                customerEmail: resolvedCustEmail,
                invoiceNumber,
                dispatchDate: parsedInvoiceDate,
                warrantyEndDate: warrantyEnd,
                status: 'UNDER_WARRANTY'
              }
            });
          } else {
            const existingSame = await prisma.machineSerialNumber.findUnique({ where: { serialNumber: desiredSerial } });
            const finalSerial = existingSame
              ? `${desiredSerial}-${Date.now().toString().slice(-4)}`
              : desiredSerial;

            machineSerialRecord = await prisma.machineSerialNumber.create({
              data: {
                serialNumber: finalSerial,
                productId: targetProductId,
                workOrderId: linkedWo?.id || undefined,
                customerName: resolvedCustCompany,
                customerPhone: order.customerPhone || undefined,
                customerEmail: resolvedCustEmail,
                invoiceNumber,
                manufactureDate: order.orderDate || parsedInvoiceDate,
                dispatchDate: parsedInvoiceDate,
                warrantyEndDate: warrantyEnd,
                status: 'UNDER_WARRANTY'
              }
            });
          }

          if (machineSerialRecord) {
            createdSerials.push(machineSerialRecord.serialNumber);

            const wcCount = await prisma.warrantyRecord.count();
            const yr = parsedInvoiceDate.getFullYear();
            const certNo = `AEPL/WC/${yr.toString().slice(-2)}-${(yr + 1).toString().slice(-2)}/${String(wcCount + 1).padStart(3, '0')}`;
            const soProjRef = effectiveProjectNo === order.orderNumber
              ? order.orderNumber
              : `${order.orderNumber} (Project: ${effectiveProjectNo})`;

            const warranty = await prisma.warrantyRecord.upsert({
              where: { serialNumberId: machineSerialRecord.id },
              update: {
                customerName: order.customerName,
                customerCompany: resolvedCustCompany,
                customerPhone: order.customerPhone || undefined,
                customerEmail: resolvedCustEmail,
                salesOrderNumber: soProjRef,
                invoiceNumber,
                challanNumber,
                dispatchDate: parsedInvoiceDate,
                startDate: parsedInvoiceDate,
                endDate: warrantyEnd,
                terms: '12 Months Comprehensive Standard Manufacturer Warranty',
                status: 'ACTIVE'
              },
              create: {
                serialNumberId: machineSerialRecord.id,
                certificateNumber: certNo,
                customerName: order.customerName,
                customerCompany: resolvedCustCompany,
                customerPhone: order.customerPhone || undefined,
                customerEmail: resolvedCustEmail,
                salesOrderNumber: soProjRef,
                invoiceNumber,
                challanNumber,
                dispatchDate: parsedInvoiceDate,
                startDate: parsedInvoiceDate,
                endDate: warrantyEnd,
                terms: '12 Months Comprehensive Standard Manufacturer Warranty',
                status: 'ACTIVE'
              }
            });

            createdWarranties.push({
              id: warranty.id,
              certificateNumber: warranty.certificateNumber || certNo,
              serialNumber: machineSerialRecord.serialNumber
            });
          }
        }
      }
    } catch (serialErr: any) {
      console.warn('Notice auto-creating serial/warranty on delivery:', serialErr.message);
    }

    const challanItemsText = order.quotation?.items && order.quotation.items.length > 0
      ? order.quotation.items.map(it => `${it.description} (Qty: ${it.quantity})`).join(' | ')
      : 'Industrial Material Handling Equipment (Qty: 1 Unit)';

    const serialSuffix = createdSerials.length > 0
      ? ` | Project/SO: ${effectiveProjectNo} | Machine S/N: ${createdSerials.join(', ')}`
      : ` | Project/SO: ${effectiveProjectNo}`;
    const partialLotSuffix = isPartialDispatch
      ? ` [Partly Dispatched Lot: ${lotQty} unit(s); Total ${newDispatchedQty}/${effectiveTotalQty}, Balance ${remainingQty}]`
      : '';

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
        itemsSummary: `${challanItemsText}${serialSuffix}${partialLotSuffix}`,
        status: nextOrderStatus
      }
    });

    const partialHistory = Array.isArray(orderMeta.partialDispatches) ? [...orderMeta.partialDispatches] : [];
    partialHistory.push({
      date: parsedInvoiceDate.toISOString().slice(0, 10),
      qty: lotQty,
      ref: `${invoiceNumber} / ${challanNumber}`,
      serials: createdSerials,
      remarks: dispatchNotes || notes || (isPartialDispatch ? 'Partial lot invoiced & dispatched' : 'Full order dispatched')
    });
    orderMeta.totalQty = effectiveTotalQty;
    orderMeta.dispatchedQty = newDispatchedQty;
    orderMeta.partialDispatches = partialHistory;
    if (createdSerials.length > 0) {
      orderMeta.machineSerials = Array.from(new Set([...(Array.isArray(orderMeta.machineSerials) ? orderMeta.machineSerials : []), ...createdSerials]));
    }
    orderMeta.misRemarks = isPartialDispatch && remainingQty > 0
      ? `Partly Dispatched: ${newDispatchedQty}/${effectiveTotalQty} units (${remainingQty} pending) · ${invoiceNumber}`
      : `Dispatched: ${invoiceNumber} / ${challanNumber}${createdSerials.length > 0 ? ` · S/N: ${createdSerials.join(', ')}` : ''}${dispatchNotes ? ` · ${dispatchNotes}` : ''}`;

    // Update ProjectMaster status on dispatch
    try {
      await prisma.projectMaster.updateMany({
        where: { projectNumber: effectiveProjectNo },
        data: {
          status: nextOrderStatus === 'DISPATCHED' ? 'DISPATCHED' : 'READY',
          generalRemarks: orderMeta.misRemarks
        }
      });
    } catch { }

    orderMeta.billingAddress = resolvedBillingAddress;
    orderMeta.shippingAddress = resolvedShippingAddress;
    orderMeta.customerGst = resolvedGst;
    if (pfVal > 0) orderMeta.pfCharges = pfVal;
    if (discVal > 0) orderMeta.discountAmount = discVal;

    // Update Sales Order Status & sync with MIS Customer Order Status
    const updatedOrder = await prisma.salesOrder.update({
      where: { id: order.id },
      data: {
        projectNumber: effectiveProjectNo,
        status: nextOrderStatus,
        paymentTerms: resolvedPaymentTerms,
        advanceReceived: resolvedAdvancePaid,
        balanceAmount: resolvedBalanceDue,
        totalAmount: computedGrandTotal,
        specialInstructions: JSON.stringify(orderMeta)
      }
    });

    await syncSalesOrderToKeyline(order.id, {
      dispatchDate: parsedInvoiceDate.toISOString().slice(0, 10),
      dispatchNotes: orderMeta.misRemarks,
      invoiceNumber,
      challanNumber,
      isPartialDispatch: nextOrderStatus === 'PARTLY_DISPATCHED',
      dispatchedQty: newDispatchedQty,
      totalQty: effectiveTotalQty
    });

    return res.status(201).json({
      invoice,
      challan,
      salesOrder: updatedOrder,
      projectNumber: effectiveProjectNo,
      createdSerials,
      createdWarranties
    });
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

    await syncSalesOrderToKeyline(id, {
      action: 'DELETE',
      poRefHint: order.customerPoNumber || order.orderNumber,
      orderNumberHint: order.orderNumber,
      projectNumberHint: order.projectNumber || undefined
    });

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

// PUT edit / update Sales Order (Full Enterprise Edit: Billing/Shipping Address, PO, Advance & Contact Fields, ERP SO No & 10 Terms)
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      orderNumber,
      orderDate,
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
      // 10 Terms & Conditions and Preamble Header
      termsPreamble,
      termsPriceBasis,
      termsGst,
      termsPacking,
      termsFreight,
      termsInsurance,
      termsPayment,
      termsInstallation,
      termsWarranty,
      termsLdClause,
      termsAnyOther,
      deviationClause,
      // Proforma Invoice (PI) & Advance Settings
      piNumber,
      piDate,
      advancePercent,
      advanceBasis,
      panNo,
      paymentTermsSchedule,
      editReason = 'Sales Order details & address updated'
    } = req.body;

    const existing = await prisma.salesOrder.findUnique({
      where: { id },
      include: { quotation: true, customer: true }
    });
    if (!existing) return res.status(404).json({ error: 'Sales Order not found' });

    // Handle Order Number changes (e.g. aligning with External ERP standard) — keep Project Number synced with SO Number
    let finalOrderNumber = existing.orderNumber;
    if (orderNumber && String(orderNumber).trim() !== existing.orderNumber) {
      const cleanNum = String(orderNumber).trim();
      const duplicate = await prisma.salesOrder.findFirst({
        where: { orderNumber: cleanNum, id: { not: id } }
      });
      if (duplicate) {
        return res.status(400).json({ error: `Sales Order number "${cleanNum}" is already used by another order.` });
      }
      finalOrderNumber = cleanNum;
    }
    const finalProjectNumber = finalOrderNumber;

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

    // Persist custom 10 Terms & Conditions and Confirmation Preamble Header
    if (termsPreamble !== undefined) instructionsObj.termsPreamble = String(termsPreamble).trim();
    if (termsPriceBasis !== undefined) instructionsObj.termsPriceBasis = String(termsPriceBasis).trim();
    if (termsGst !== undefined) instructionsObj.termsGst = String(termsGst).trim();
    if (termsPacking !== undefined) instructionsObj.termsPacking = String(termsPacking).trim();
    if (termsFreight !== undefined) instructionsObj.termsFreight = String(termsFreight).trim();
    if (termsInsurance !== undefined) instructionsObj.termsInsurance = String(termsInsurance).trim();
    if (termsInstallation !== undefined) instructionsObj.termsInstallation = String(termsInstallation).trim();
    if (termsWarranty !== undefined) instructionsObj.termsWarranty = String(termsWarranty).trim();
    if (termsLdClause !== undefined) instructionsObj.termsLdClause = String(termsLdClause).trim();
    if (termsAnyOther !== undefined) instructionsObj.termsAnyOther = String(termsAnyOther).trim();
    if (deviationClause !== undefined) instructionsObj.deviationClause = String(deviationClause).trim();

    // Keep payment terms synchronized across SalesOrder, OA (termsPayment), and PI (paymentTermsSchedule)
    const incomingPayTerms = paymentTerms !== undefined
      ? String(paymentTerms).trim()
      : (termsPayment !== undefined ? String(termsPayment).trim() : undefined);
    if (incomingPayTerms !== undefined) {
      instructionsObj.termsPayment = (termsPayment !== undefined && String(termsPayment).trim() && paymentTerms === undefined)
        ? String(termsPayment).trim()
        : incomingPayTerms;
      instructionsObj.paymentTermsSchedule = paymentTermsSchedule !== undefined
        ? String(paymentTermsSchedule).trim()
        : incomingPayTerms;
    } else if (paymentTermsSchedule !== undefined) {
      instructionsObj.paymentTermsSchedule = String(paymentTermsSchedule).trim();
    }
    if (deliveryTerms !== undefined) {
      instructionsObj.deliveryTerms = String(deliveryTerms).trim();
    }

    // Persist Proforma Invoice (PI) & Advance Metadata
    if (piNumber !== undefined) instructionsObj.piNumber = String(piNumber).trim();
    if (piDate !== undefined) instructionsObj.piDate = String(piDate).trim();
    if (advancePercent !== undefined) instructionsObj.advancePercent = Number(advancePercent);
    if (advanceBasis !== undefined) instructionsObj.advanceBasis = String(advanceBasis).trim();
    if (panNo !== undefined) instructionsObj.panNo = String(panNo).trim();

    instructionsObj.lastEditedAt = new Date().toISOString();
    instructionsObj.lastEditedReason = editReason;

    const newAdvance = advanceReceived !== undefined ? Number(advanceReceived) : existing.advanceReceived;
    const newTotal = totalAmount !== undefined ? Number(totalAmount) : existing.totalAmount;
    const newBalance = balanceAmount !== undefined ? Number(balanceAmount) : Math.max(0, newTotal - newAdvance);

    const updated = await prisma.salesOrder.update({
      where: { id },
      data: {
        orderNumber: finalOrderNumber,
        projectNumber: finalProjectNumber,
        orderDate: orderDate ? new Date(orderDate) : existing.orderDate,
        customerCompany: customerCompany !== undefined ? String(customerCompany).trim() : existing.customerCompany,
        customerName: customerName !== undefined ? String(customerName).trim() : existing.customerName,
        customerPhone: customerPhone !== undefined ? String(customerPhone).trim() : existing.customerPhone,
        customerPoNumber: customerPoNumber !== undefined ? String(customerPoNumber).trim() : existing.customerPoNumber,
        customerPoDate: customerPoDate ? new Date(customerPoDate) : existing.customerPoDate,
        totalAmount: newTotal,
        advanceReceived: newAdvance,
        balanceAmount: newBalance,
        paymentTerms: incomingPayTerms !== undefined ? incomingPayTerms : existing.paymentTerms,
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
      }).catch(() => { });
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
      }).catch(() => { });
    }

    // Keep linked WorkOrder & ProjectMaster projectNumber aligned with Sales Order Number
    try {
      await prisma.workOrder.updateMany({
        where: { salesOrderId: id },
        data: { projectNumber: finalProjectNumber }
      });
      if (existing.projectNumber && existing.projectNumber !== finalProjectNumber) {
        const oldPm = await prisma.projectMaster.findUnique({ where: { projectNumber: existing.projectNumber } });
        if (oldPm) {
          const targetExists = await prisma.projectMaster.findUnique({ where: { projectNumber: finalProjectNumber } });
          if (!targetExists) {
            await prisma.projectMaster.update({
              where: { id: oldPm.id },
              data: { projectNumber: finalProjectNumber }
            });
          }
        }
      }
    } catch { }

    await syncSalesOrderToKeyline(id);

    return res.json({ success: true, salesOrder: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT edit / update Tax Invoice (Allows Invoice No, Date, Status, Address, Vehicle alignment with External ERP)
router.put('/invoices/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      invoiceNumber,
      invoiceDate,
      customerGst,
      billingAddress,
      shippingAddress,
      eWayBillNumber,
      eWayBillDate,
      transporterName,
      transporterId,
      vehicleNumber,
      lrNumber,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal,
      pfCharges,
      discountAmount,
      advanceReceived,
      balanceAmount,
      paymentTerms,
      paymentStatus,
      irnNumber,
      ackNumber,
      ackDate,
      otherReferences,
      equipmentDescription,
      qty,
      unitPrice,
      notes,
      editReason = 'Invoice details updated during test/production check'
    } = req.body;

    const existing = await prisma.salesInvoice.findUnique({
      where: { id },
      include: { salesOrder: true }
    });
    if (!existing) return res.status(404).json({ error: 'Invoice not found' });

    // Handle custom invoice number changes (e.g. matching External ERP invoice standard)
    let finalInvoiceNumber = existing.invoiceNumber;
    if (invoiceNumber && String(invoiceNumber).trim() !== existing.invoiceNumber) {
      const cleanNum = String(invoiceNumber).trim();
      const duplicate = await prisma.salesInvoice.findFirst({
        where: { invoiceNumber: cleanNum, id: { not: id } }
      });
      if (duplicate) {
        return res.status(400).json({ error: `Invoice number "${cleanNum}" is already used by another invoice.` });
      }
      finalInvoiceNumber = cleanNum;
    }

    const prevMeta = parseInvoiceNotesMeta(existing.notes);
    const nextGrandTotal = grandTotal !== undefined ? Number(grandTotal) : existing.grandTotal;
    const nextPayStatus = paymentStatus !== undefined ? paymentStatus : existing.paymentStatus;
    const nextAdvance = advanceReceived !== undefined
      ? Math.max(0, Number(advanceReceived) || 0)
      : (nextPayStatus === 'PAID' ? nextGrandTotal : (prevMeta.advanceReceived !== undefined ? Number(prevMeta.advanceReceived) : Number(existing.salesOrder?.advanceReceived || 0)));
    const nextBalance = nextPayStatus === 'PAID'
      ? 0
      : (balanceAmount !== undefined ? Math.max(0, Number(balanceAmount) || 0) : Math.max(0, nextGrandTotal - nextAdvance));

    const mergedMeta: Record<string, any> = {
      ...prevMeta,
      ...(transporterId !== undefined ? { transporterId: String(transporterId).trim() } : {}),
      ...(eWayBillDate !== undefined ? { eWayBillDate: String(eWayBillDate).trim() } : {}),
      ...(paymentTerms !== undefined ? { paymentTerms: String(paymentTerms).trim() } : {}),
      ...(pfCharges !== undefined ? { pfCharges: Number(pfCharges) || 0 } : {}),
      ...(discountAmount !== undefined ? { discountAmount: Number(discountAmount) || 0 } : {}),
      advanceReceived: nextAdvance,
      balanceAmount: nextBalance,
      ...(irnNumber !== undefined ? { irnNumber: String(irnNumber).trim() } : {}),
      ...(ackNumber !== undefined ? { ackNumber: String(ackNumber).trim() } : {}),
      ...(ackDate !== undefined ? { ackDate: String(ackDate).trim() } : {}),
      ...(otherReferences !== undefined ? { otherReferences: String(otherReferences).trim() } : {}),
      ...(equipmentDescription !== undefined ? { equipmentDescription: String(equipmentDescription).trim() } : {}),
      ...(qty !== undefined ? { qty: Number(qty) || 1 } : {}),
      ...(unitPrice !== undefined ? { unitPrice: Number(unitPrice) || 0 } : {}),
      ...(notes !== undefined ? { remarks: String(notes).trim() } : {}),
      lastEditReason: editReason
    };

    const updated = await prisma.salesInvoice.update({
      where: { id },
      data: {
        invoiceNumber: finalInvoiceNumber,
        invoiceDate: invoiceDate ? new Date(invoiceDate) : existing.invoiceDate,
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
        grandTotal: nextGrandTotal,
        paymentStatus: nextPayStatus,
        notes: serializeInvoiceNotesMeta(mergedMeta)
      },
      include: {
        salesOrder: {
          include: {
            quotation: { include: { items: { include: { product: true } } } },
            customer: true
          }
        }
      }
    });

    // Sync payment / GST / addresses back onto linked SalesOrder
    if (existing.salesOrderId) {
      let soMeta: Record<string, any> = {};
      try {
        if (existing.salesOrder?.specialInstructions) soMeta = JSON.parse(existing.salesOrder.specialInstructions);
      } catch { }
      if (customerGst !== undefined) soMeta.customerGst = customerGst;
      if (billingAddress !== undefined) soMeta.billingAddress = billingAddress;
      if (shippingAddress !== undefined) soMeta.shippingAddress = shippingAddress;
      if (equipmentDescription !== undefined) soMeta.equipmentDescription = equipmentDescription;
      await prisma.salesOrder.update({
        where: { id: existing.salesOrderId },
        data: {
          ...(paymentTerms !== undefined ? { paymentTerms: String(paymentTerms).trim() } : {}),
          advanceReceived: nextAdvance,
          balanceAmount: nextBalance,
          specialInstructions: JSON.stringify(soMeta)
        }
      }).catch(() => { });
    }

    await syncSalesOrderToKeyline(updated.salesOrderId, {
      invoiceNumber: updated.invoiceNumber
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

    if (invoice.salesOrderId) {
      await syncSalesOrderToKeyline(invoice.salesOrderId);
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
    const safeOrderNo = order.orderNumber.replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '');
    const pdfFilename = `Order_Acknowledgement_${safeOrderNo}.pdf`;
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
    const safeOrderNo = order.orderNumber.replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '');
    const filename = `Order_Acknowledgement_${safeOrderNo}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Download / View Official ERP Proforma Invoice (PI) PDF
router.get('/:id/proforma-pdf', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      piNumber: queryPiNumber,
      piDate: queryPiDate,
      milestoneTitle,
      milestonePercent,
      advanceAmount,
      shippingAddress,
      billingAddress,
      paymentTermsSchedule
    } = req.query;

    const order = await prisma.salesOrder.findUnique({
      where: { id },
      include: {
        quotation: { include: { items: { include: { product: true } } } },
        customer: { include: { shippingAddresses: true } }
      }
    });
    if (!order) return res.status(404).json({ error: 'Sales Order not found' });

    let orderMeta: Record<string, any> = {};
    if (order.specialInstructions) {
      try { orderMeta = JSON.parse(order.specialInstructions); } catch { }
    }
    const piNum = (queryPiNumber as string) || orderMeta.piNumber || (order.orderNumber ? order.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');

    const pdfBuffer = await QuotationPdfService.generateProformaInvoicePdf(order, {
      piNumber: piNum,
      piDate: queryPiDate as string,
      milestoneTitle: milestoneTitle as string,
      milestonePercent: milestonePercent ? Number(milestonePercent) : undefined,
      advanceAmount: advanceAmount ? Number(advanceAmount) : undefined,
      shippingAddress: shippingAddress as string,
      billingAddress: billingAddress as string,
      paymentTermsSchedule: paymentTermsSchedule as string
    });
    const safePiNum = piNum.replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '');
    const filename = `Proforma_Invoice_${safePiNum}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST dispatch official Proforma Invoice (PI) to customer via Email for Advance Payment
router.post('/:id/send-proforma-invoice', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      recipientEmail,
      ccEmail = 'marketing@aguatech.in, accounts@aguatech.in',
      notes,
      piNumber: bodyPiNumber,
      piDate: bodyPiDate,
      milestoneTitle,
      milestonePercent,
      advanceAmount,
      shippingAddress,
      billingAddress,
      paymentTermsSchedule
    } = req.body;

    const order = await prisma.salesOrder.findUnique({
      where: { id },
      include: {
        quotation: {
          include: { items: { include: { product: true } } }
        },
        customer: { include: { shippingAddresses: true } }
      }
    });

    if (!order) {
      return res.status(404).json({ error: 'Sales Order not found' });
    }

    let orderMeta: Record<string, any> = {};
    if (order.specialInstructions) {
      try { orderMeta = JSON.parse(order.specialInstructions); } catch { }
    }
    const piNum = bodyPiNumber || orderMeta.piNumber || (order.orderNumber ? order.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');

    // Persist updated PI Number, PI Date, Shipping Address, and Payment Terms onto the Sales Order
    let updatedOrderRecord = order;
    if (bodyPiNumber || bodyPiDate || paymentTermsSchedule || shippingAddress || billingAddress) {
      const nextMeta: Record<string, any> = {
        ...orderMeta,
        ...(bodyPiNumber ? { piNumber: String(bodyPiNumber).trim() } : {}),
        ...(bodyPiDate ? { piDate: String(bodyPiDate).trim() } : {}),
        ...(shippingAddress ? { shippingAddress: String(shippingAddress).trim() } : {}),
        ...(billingAddress ? { billingAddress: String(billingAddress).trim() } : {}),
        ...(paymentTermsSchedule ? { paymentTermsSchedule: String(paymentTermsSchedule).trim(), termsPayment: String(paymentTermsSchedule).trim() } : {})
      };
      updatedOrderRecord = await prisma.salesOrder.update({
        where: { id },
        data: {
          ...(paymentTermsSchedule ? { paymentTerms: String(paymentTermsSchedule).trim() } : {}),
          specialInstructions: JSON.stringify(nextMeta)
        },
        include: {
          quotation: { include: { items: { include: { product: true } } } },
          customer: { include: { shippingAddresses: true } }
        }
      }).catch(() => order);
    }

    const targetEmail = recipientEmail || orderMeta.customerEmail || updatedOrderRecord.customer?.email || updatedOrderRecord.quotation?.customerEmail;
    if (!targetEmail) {
      return res.status(400).json({ error: 'Customer email address is required to dispatch Proforma Invoice' });
    }

    // Generate official Proforma Invoice PDF with milestone and shipping details
    let pdfBuffer: Buffer | null = null;
    try {
      pdfBuffer = await QuotationPdfService.generateProformaInvoicePdf(updatedOrderRecord, {
        piNumber: piNum,
        piDate: bodyPiDate,
        milestoneTitle,
        milestonePercent: milestonePercent !== undefined ? Number(milestonePercent) : undefined,
        advanceAmount: advanceAmount !== undefined ? Number(advanceAmount) : undefined,
        shippingAddress,
        billingAddress,
        paymentTermsSchedule
      });
    } catch (pdfErr: any) {
      console.error('⚠️ Could not generate Proforma Invoice PDF:', pdfErr.message);
    }

    const htmlContent = DocumentEmailTemplate.buildProformaInvoiceEmail({
      order: updatedOrderRecord,
      piNumber: piNum,
      piDate: bodyPiDate,
      milestoneTitle,
      milestonePercent: milestonePercent !== undefined ? Number(milestonePercent) : undefined,
      advanceAmount,
      shippingAddress,
      paymentTermsSchedule,
      coverNote: notes
    });

    const stageTag = milestoneTitle ? ` [${milestoneTitle}]` : '';
    const subject = `Proforma Invoice ${piNum}${stageTag} (PO Ref: ${order.customerPoNumber || 'Confirmed'}) - Aguatech Engineers Pvt. Ltd.`;
    const safePiNum = piNum.replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '');
    const pdfFilename = `Proforma_Invoice_${safePiNum}.pdf`;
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
      referenceNumber: piNum,
      to: targetEmail,
      cc: ccEmail,
      fromEmail: 'info@aguatech.in',
      senderName: 'Aguatech Accounts & Finance',
      subject,
      html: htmlContent,
      attachments
    });

    return res.json({
      success: true,
      piNumber: piNum,
      salesOrder: updatedOrderRecord,
      recipient: targetEmail,
      pdfGenerated: !!pdfBuffer,
      message: `Proforma Invoice ${piNum} with official PDF successfully queued for dispatch to ${targetEmail}!`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// OLD ERP DOCUMENT SYNC (OA / PI / TAX INVOICE PDF PARSER + MULTI-MAILBOX WATCH)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/old-erp-sync/queue', async (_req: Request, res: Response) => {
  try {
    const queue = await OldErpDocSyncService.loadQueue();
    const mailboxes = await UserMailboxService.getConnectedMailboxesForImap().catch(() => []);
    return res.json({
      success: true,
      queue,
      pendingCount: queue.filter(q => q.status === 'PENDING_REVIEW').length,
      watchedMailboxes: mailboxes.map(m => ({
        email: m.email,
        userName: m.userName,
        role: m.role
      }))
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/old-erp-sync/parse-pdf', async (req: Request, res: Response) => {
  try {
    const { fileName, fileBase64, emailSubject, emailFrom, emailTo, mailboxEmail } = req.body || {};
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return res.status(400).json({ error: 'fileBase64 is required' });
    }
    const cleanBase64 = fileBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (!buffer.length) {
      return res.status(400).json({ error: 'Uploaded PDF is empty or invalid base64' });
    }
    const result = await OldErpDocSyncService.ingestPdfDocument({
      buffer,
      fileName: fileName || `OldERP_${Date.now()}.pdf`,
      sourceType: 'MANUAL_UPLOAD',
      sourceMailbox: mailboxEmail || undefined,
      emailSubject: emailSubject || undefined,
      emailFrom: emailFrom || undefined,
      emailTo: Array.isArray(emailTo) ? emailTo : (typeof emailTo === 'string' && emailTo.trim() ? [emailTo.trim()] : undefined),
      emailDate: new Date().toISOString()
    });
    const queue = await OldErpDocSyncService.loadQueue();
    return res.json({
      success: true,
      duplicate: result.deduplicated,
      autoApplied: result.autoApplied,
      item: result.item,
      queue,
      pendingCount: queue.filter(q => q.status === 'PENDING_REVIEW').length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/old-erp-sync/scan-emails', async (_req: Request, res: Response) => {
  try {
    const scanResult = await OldErpDocSyncService.scanAllSynchronizedMailboxes();
    const queue = await OldErpDocSyncService.loadQueue();
    return res.json({
      success: true,
      ...scanResult,
      queue,
      pendingCount: queue.filter(q => q.status === 'PENDING_REVIEW').length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/old-erp-sync/:id/pdf', async (req: Request, res: Response) => {
  try {
    const buf = await OldErpDocSyncService.getPdfBlob(String(req.params.id));
    if (!buf) {
      return res.status(404).json({ error: 'PDF blob not found for this Old ERP queue item' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="old-erp-${req.params.id}.pdf"`);
    return res.send(buf);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/old-erp-sync/:id/apply', async (req: Request, res: Response) => {
  try {
    const result = await OldErpDocSyncService.applySyncItem(String(req.params.id), req.body || {});
    const queue = await OldErpDocSyncService.loadQueue();
    return res.json({
      success: true,
      ...result,
      queue,
      pendingCount: queue.filter(q => q.status === 'PENDING_REVIEW').length
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete('/old-erp-sync/:id', async (req: Request, res: Response) => {
  try {
    await OldErpDocSyncService.dismissItem(String(req.params.id));
    const queue = await OldErpDocSyncService.loadQueue();
    return res.json({
      success: true,
      queue,
      pendingCount: queue.filter(q => q.status === 'PENDING_REVIEW').length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
