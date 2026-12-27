import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { INITIAL_KEYLINE_QUOTATIONS, INITIAL_CUSTOMER_ORDERS, KeylineQuotation, CustomerOrderStatus } from '../data/keylineData';
import fs from 'fs';
import path from 'path';
import { formatTodayDdMmYyyy, generateKeylineReportPdf, KeylinePdfTab } from '../services/keylinePdfService';

const router = Router();

// In-memory / dynamic cache initialized with the Keyline Quotations & Historic Customer Orders
let keylineQuotationsList: KeylineQuotation[] = [...INITIAL_KEYLINE_QUOTATIONS];
let customerOrdersList: CustomerOrderStatus[] = [...INITIAL_CUSTOMER_ORDERS];
let dispatchedOrdersList: Array<CustomerOrderStatus & { dispatchedAt?: string; dispatchNotes?: string }> = [];
let excludedQuotations = new Set<string>();
let excludedOrders = new Set<string>();
let keylineStoreHydrated = false;

const KEYLINE_DB_CONFIG_KEY = 'KEYLINE_PIPELINE_STATE';

function normalizeRefKey(v?: string | null): string {
  return (v || '').trim().toUpperCase();
}

export function mapDbOrderStatusToMis(status?: string | null): string {
  const s = normalizeRefKey(status);
  if (s === 'DISPATCHED' || s === 'COMPLETED') return 'Material Dispatched';
  if (s === 'PARTLY_DISPATCHED' || s === 'PARTIALLY_DISPATCHED') return 'Partly Dispatched';
  if (s === 'READY_FOR_DISPATCH' || s === 'READY') return 'Ready';
  if (s === 'UNDER_PDI') return 'Under PDI';
  if (s === 'HOLD') return 'Hold / Client Site Pending';
  if (s === 'IN_PRODUCTION') return 'Under Process';
  return 'Under MFG';
}

export function mapMisStatusToDbOrderStatus(status?: string | null): string {
  const s = normalizeRefKey(status);
  if (s === 'MATERIAL DISPATCHED' || s === 'DISPATCHED' || s === 'COMPLETED' || s === 'CLOSED') return 'DISPATCHED';
  if (s === 'PARTLY DISPATCHED' || s === 'PARTIALLY DISPATCHED') return 'PARTLY_DISPATCHED';
  if (s === 'READY' || s === 'READY FOR DISPATCH') return 'READY_FOR_DISPATCH';
  if (s === 'UNDER PDI') return 'UNDER_PDI';
  if (s.includes('HOLD')) return 'HOLD';
  if (s === 'UNDER PROCESS') return 'IN_PRODUCTION';
  return 'CONFIRMED';
}

function parseOrderInstructionsJson(raw?: string | null): Record<string, any> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch { }
  return { notes: raw };
}

async function findLinkedSalesOrder(params: { dbId?: string; poRef?: string; projectNo?: string }) {
  if (params.dbId) {
    const byId = await prisma.salesOrder.findUnique({ where: { id: params.dbId } }).catch(() => null);
    if (byId) return byId;
  }
  const cleanPo = (params.poRef || '').trim();
  const cleanPrj = (params.projectNo || '').trim();
  if (!cleanPo && !cleanPrj) return null;
  const orClauses: any[] = [];
  if (cleanPo && !GENERIC_ORDER_REFS.has(normalizeRefKey(cleanPo))) {
    orClauses.push({ customerPoNumber: { equals: cleanPo } }, { orderNumber: { equals: cleanPo } });
  }
  if (cleanPrj) {
    orClauses.push({ projectNumber: { equals: cleanPrj } });
  }
  if (orClauses.length === 0) return null;
  return prisma.salesOrder.findFirst({ where: { OR: orClauses } }).catch(() => null);
}

interface ErpInvoiceDispatchPayload {
  createTaxInvoice?: boolean;
  taxInvoiceNumber?: string;
  taxInvoiceDate?: string;
  challanNumber?: string;
  eWayBillNumber?: string;
  eWayBillDate?: string;
  transporterName?: string;
  transporterId?: string;
  vehicleNumber?: string;
  lrNumber?: string;
  customerGst?: string;
  billingAddress?: string;
  shippingAddress?: string;
  paymentTerms?: string;
  paymentStatus?: string;
  advanceReceived?: number;
  balanceAmount?: number;
  pfCharges?: number;
  discountAmount?: number;
  irnNumber?: string;
  ackNumber?: string;
  ackDate?: string;
  otherReferences?: string;
  remarks?: string;
  isDispatch?: boolean;
}

function extractErpInvoiceFields(src: any, isDispatch = false): ErpInvoiceDispatchPayload {
  if (!src || typeof src !== 'object') return { isDispatch };
  return {
    createTaxInvoice: Boolean(src.createTaxInvoice),
    taxInvoiceNumber: src.taxInvoiceNumber !== undefined ? String(src.taxInvoiceNumber).trim() : undefined,
    taxInvoiceDate: src.taxInvoiceDate !== undefined ? String(src.taxInvoiceDate).trim() : undefined,
    challanNumber: src.challanNumber !== undefined ? String(src.challanNumber).trim() : undefined,
    eWayBillNumber: src.eWayBillNumber !== undefined ? String(src.eWayBillNumber).trim() : undefined,
    eWayBillDate: src.eWayBillDate !== undefined ? String(src.eWayBillDate).trim() : undefined,
    transporterName: src.transporterName !== undefined ? String(src.transporterName).trim() : undefined,
    transporterId: src.transporterId !== undefined ? String(src.transporterId).trim() : undefined,
    vehicleNumber: src.vehicleNumber !== undefined ? String(src.vehicleNumber).trim() : undefined,
    lrNumber: src.lrNumber !== undefined ? String(src.lrNumber).trim() : undefined,
    customerGst: src.customerGst !== undefined ? String(src.customerGst).trim() : undefined,
    billingAddress: src.billingAddress !== undefined ? String(src.billingAddress).trim() : undefined,
    shippingAddress: src.shippingAddress !== undefined ? String(src.shippingAddress).trim() : undefined,
    paymentTerms: src.paymentTerms !== undefined ? String(src.paymentTerms).trim() : undefined,
    paymentStatus: src.paymentStatus !== undefined ? String(src.paymentStatus).trim() : undefined,
    advanceReceived: src.advanceReceived !== undefined && src.advanceReceived !== '' ? Number(src.advanceReceived) : undefined,
    balanceAmount: src.balanceAmount !== undefined && src.balanceAmount !== '' ? Number(src.balanceAmount) : undefined,
    pfCharges: src.pfCharges !== undefined && src.pfCharges !== '' ? Number(src.pfCharges) : undefined,
    discountAmount: src.discountAmount !== undefined && src.discountAmount !== '' ? Number(src.discountAmount) : undefined,
    irnNumber: src.irnNumber !== undefined ? String(irnNumberOrVal(src.irnNumber)).trim() : undefined,
    ackNumber: src.ackNumber !== undefined ? String(src.ackNumber).trim() : undefined,
    ackDate: src.ackDate !== undefined ? String(src.ackDate).trim() : undefined,
    otherReferences: src.otherReferences !== undefined ? String(src.otherReferences).trim() : undefined,
    remarks: src.dispatchRemarks !== undefined ? String(src.dispatchRemarks).trim() : (src.remarks !== undefined ? String(src.remarks).trim() : undefined),
    isDispatch
  };
}

function irnNumberOrVal(v: any): string {
  return v ? String(v) : '';
}

async function syncKeylineOrderInvoiceToSalesOperations(
  orderSnapshot: any,
  erp: ErpInvoiceDispatchPayload
): Promise<{
  salesOrderId: string;
  invoiceId?: string;
  invoiceNumber?: string;
  challanNumber?: string;
  grandTotal: number;
  advanceReceived: number;
  balanceAmount: number;
} | null> {
  const hasExplicitInvNo = Boolean(erp.taxInvoiceNumber && erp.taxInvoiceNumber.trim());
  const shouldSyncInvoice = hasExplicitInvNo || Boolean(erp.createTaxInvoice);
  if (!shouldSyncInvoice) return null;

  let linkedOrder = await findLinkedSalesOrder({
    dbId: orderSnapshot?.dbId,
    poRef: orderSnapshot?.poRef,
    projectNo: orderSnapshot?.projectNo
  });

  const cleanCustomer = (orderSnapshot?.customer || 'Customer').trim();
  const cleanPoRef = (orderSnapshot?.poRef || '').trim();
  const cleanProjNo = (orderSnapshot?.projectNo || '').trim();
  const totalQty = Math.max(1, Number(orderSnapshot?.qty) || 1);
  const baseAmt = Math.max(0, Number(orderSnapshot?.poAmount) || (Number(orderSnapshot?.unitPrice || 0) * totalQty) || 0);
  const pfVal = Math.max(0, Number(erp.pfCharges ?? orderSnapshot?.pfCharges) || 0);
  const discVal = Math.max(0, Number(erp.discountAmount ?? orderSnapshot?.discountAmount) || 0);
  const cleanGst = (erp.customerGst || orderSnapshot?.customerGst || '').trim();
  const isInterstate = cleanGst.length >= 2 && cleanGst.slice(0, 2) !== '27';

  // For legacy Udyog ERP orders, MIS poAmount is typically Basic PO Amount (excl. GST)
  const taxable = Math.round(baseAmt * 100) / 100;
  const taxBase = Math.max(0, taxable + pfVal - discVal);
  const cgst = isInterstate ? 0 : Math.round(taxBase * 0.09 * 100) / 100;
  const sgst = isInterstate ? 0 : Math.round(taxBase * 0.09 * 100) / 100;
  const igst = isInterstate ? Math.round(taxBase * 0.18 * 100) / 100 : 0;
  const grandTotal = linkedOrder && !orderSnapshot?.source?.includes?.('UDYOG') && linkedOrder.totalAmount > 0 && pfVal === 0 && discVal === 0
    ? linkedOrder.totalAmount
    : Math.round((taxBase + cgst + sgst + igst) * 100) / 100;

  const payStatus = (erp.paymentStatus || orderSnapshot?.paymentStatus || 'PARTIAL').toUpperCase();
  const advPaid = payStatus === 'PAID'
    ? grandTotal
    : (erp.advanceReceived !== undefined ? Math.max(0, Number(erp.advanceReceived) || 0) : Number(linkedOrder?.advanceReceived ?? orderSnapshot?.advanceReceived ?? 0));
  const balDue = payStatus === 'PAID'
    ? 0
    : (erp.balanceAmount !== undefined ? Math.max(0, Number(erp.balanceAmount) || 0) : Math.max(0, Math.round((grandTotal - advPaid) * 100) / 100));
  const payTerms = (erp.paymentTerms || orderSnapshot?.paymentTerms || linkedOrder?.paymentTerms || '50% Advance with PO, Balance prior to Dispatch').trim();
  const resolvedBillAddr = (erp.billingAddress || orderSnapshot?.billingAddress || '').trim() || 'As Per Customer Purchase Order';
  const resolvedShipAddr = (erp.shippingAddress || orderSnapshot?.shippingAddress || resolvedBillAddr).trim();

  if (!linkedOrder) {
    const candidateBase = cleanProjNo || cleanPoRef || `AG/ERP/SO/${Date.now().toString().slice(-6)}`;
    let uniqueOrderNumber = candidateBase;
    const clash = await prisma.salesOrder.findUnique({ where: { orderNumber: uniqueOrderNumber } }).catch(() => null);
    if (clash) {
      uniqueOrderNumber = `${candidateBase}-ERP-${Date.now().toString().slice(-4)}`;
    }
    const soMeta: Record<string, any> = {
      salesPerson: orderSnapshot?.salesPerson || 'Sales Team',
      poDate: orderSnapshot?.poDate || undefined,
      unitPrice: Number(orderSnapshot?.unitPrice) || (totalQty > 0 ? Math.round(baseAmt / totalQty) : baseAmt),
      totalQty,
      dispatchedQty: Math.max(0, Number(orderSnapshot?.dispatchedQty) || (erp.isDispatch ? totalQty : 0)),
      equipmentDescription: orderSnapshot?.equipment || 'Industrial Material Handling Equipment',
      customerGst: cleanGst,
      billingAddress: resolvedBillAddr,
      shippingAddress: resolvedShipAddr,
      pfCharges: pfVal,
      discountAmount: discVal,
      erpOrigin: 'UDYOG_ERP',
      misRemarks: erp.remarks || orderSnapshot?.remarks || ''
    };
    linkedOrder = await prisma.salesOrder.create({
      data: {
        orderNumber: uniqueOrderNumber,
        projectNumber: cleanProjNo || uniqueOrderNumber,
        customerName: cleanCustomer,
        customerCompany: cleanCustomer,
        customerPoNumber: cleanPoRef || uniqueOrderNumber,
        customerPoDate: orderSnapshot?.poDate ? new Date(orderSnapshot.poDate) : new Date(),
        totalAmount: grandTotal,
        advanceReceived: advPaid,
        balanceAmount: balDue,
        paymentTerms: payTerms,
        deliveryTerms: orderSnapshot?.deliveryDate || 'As Per Schedule',
        status: mapMisStatusToDbOrderStatus(orderSnapshot?.status),
        specialInstructions: JSON.stringify(soMeta)
      }
    });
  } else {
    const soMeta = parseOrderInstructionsJson(linkedOrder.specialInstructions);
    if (cleanGst) soMeta.customerGst = cleanGst;
    if (resolvedBillAddr) soMeta.billingAddress = resolvedBillAddr;
    if (resolvedShipAddr) soMeta.shippingAddress = resolvedShipAddr;
    if (orderSnapshot?.equipment) soMeta.equipmentDescription = orderSnapshot.equipment;
    soMeta.totalQty = totalQty;
    if (orderSnapshot?.dispatchedQty !== undefined) soMeta.dispatchedQty = Number(orderSnapshot.dispatchedQty) || 0;
    if (pfVal > 0) soMeta.pfCharges = pfVal;
    if (discVal > 0) soMeta.discountAmount = discVal;
    linkedOrder = await prisma.salesOrder.update({
      where: { id: linkedOrder.id },
      data: {
        ...(cleanProjNo ? { projectNumber: cleanProjNo } : {}),
        paymentTerms: payTerms,
        advanceReceived: advPaid,
        balanceAmount: balDue,
        totalAmount: grandTotal > 0 ? grandTotal : linkedOrder.totalAmount,
        status: mapMisStatusToDbOrderStatus(orderSnapshot?.status),
        specialInstructions: JSON.stringify(soMeta)
      }
    });
  }

  const invCount = await prisma.salesInvoice.count();
  const desiredInvNo = hasExplicitInvNo
    ? erp.taxInvoiceNumber!.trim()
    : `AG/INV/2026-27/${String(invCount + 1).padStart(3, '0')}`;
  const invDate = erp.taxInvoiceDate ? new Date(erp.taxInvoiceDate) : new Date();

  const invNotesMeta = {
    __invMeta: true,
    transporterId: erp.transporterId || orderSnapshot?.transporterId || '',
    eWayBillDate: erp.eWayBillDate || orderSnapshot?.eWayBillDate || '',
    paymentTerms: payTerms,
    advanceReceived: advPaid,
    balanceAmount: balDue,
    pfCharges: pfVal,
    discountAmount: discVal,
    irnNumber: erp.irnNumber || orderSnapshot?.irnNumber || '',
    ackNumber: erp.ackNumber || orderSnapshot?.ackNumber || '',
    ackDate: erp.ackDate || orderSnapshot?.ackDate || '',
    otherReferences: erp.otherReferences || orderSnapshot?.otherReferences || '',
    equipmentDescription: orderSnapshot?.equipment || 'Industrial Material Handling Equipment',
    qty: totalQty,
    unitPrice: Number(orderSnapshot?.unitPrice) || (totalQty > 0 ? Math.round(taxable / totalQty) : taxable),
    remarks: erp.remarks || orderSnapshot?.remarks || 'Recorded from MIS ERP Order Sync'
  };

  const existingByNo = await prisma.salesInvoice.findUnique({ where: { invoiceNumber: desiredInvNo } }).catch(() => null);
  let savedInvoice: any;
  if (existingByNo && existingByNo.salesOrderId === linkedOrder.id) {
    savedInvoice = await prisma.salesInvoice.update({
      where: { id: existingByNo.id },
      data: {
        invoiceDate: invDate,
        customerGst: cleanGst || existingByNo.customerGst || '27AAGCN8366F1Z4',
        billingAddress: resolvedBillAddr,
        shippingAddress: resolvedShipAddr,
        eWayBillNumber: erp.eWayBillNumber || existingByNo.eWayBillNumber || undefined,
        transporterName: erp.transporterName || existingByNo.transporterName || 'Direct / Customer Transport',
        vehicleNumber: erp.vehicleNumber || existingByNo.vehicleNumber || undefined,
        lrNumber: erp.lrNumber || existingByNo.lrNumber || undefined,
        taxableAmount: taxable,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        grandTotal,
        paymentStatus: payStatus,
        notes: JSON.stringify(invNotesMeta)
      }
    });
  } else if (!existingByNo) {
    savedInvoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber: desiredInvNo,
        invoiceDate: invDate,
        salesOrderId: linkedOrder.id,
        customerGst: cleanGst || '27AAGCN8366F1Z4',
        billingAddress: resolvedBillAddr,
        shippingAddress: resolvedShipAddr,
        eWayBillNumber: erp.eWayBillNumber || undefined,
        transporterName: erp.transporterName || 'Direct / Customer Transport',
        vehicleNumber: erp.vehicleNumber || undefined,
        lrNumber: erp.lrNumber || undefined,
        taxableAmount: taxable,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        grandTotal,
        paymentStatus: payStatus,
        notes: JSON.stringify(invNotesMeta)
      }
    });
  } else {
    throw new Error(`Tax Invoice "${desiredInvNo}" already exists under Sales Order ${existingByNo.salesOrderId}.`);
  }

  let savedChallanNo = (erp.challanNumber || '').trim();
  if (savedChallanNo || erp.isDispatch) {
    const dcCount = await prisma.deliveryChallan.count();
    if (!savedChallanNo) {
      savedChallanNo = `AG/DC/2026-27/${String(dcCount + 1).padStart(3, '0')}`;
    }
    const existingDc = await prisma.deliveryChallan.findUnique({ where: { challanNumber: savedChallanNo } }).catch(() => null);
    if (!existingDc) {
      await prisma.deliveryChallan.create({
        data: {
          challanNumber: savedChallanNo,
          salesOrderId: linkedOrder.id,
          challanDate: invDate,
          transporterName: erp.transporterName || savedInvoice.transporterName || 'Direct / Customer Transport',
          vehicleNumber: erp.vehicleNumber || savedInvoice.vehicleNumber || undefined,
          eWayBillNumber: erp.eWayBillNumber || savedInvoice.eWayBillNumber || undefined,
          dispatchAddress: resolvedShipAddr,
          itemsSummary: `${orderSnapshot?.equipment || 'Equipment'} (Qty: ${totalQty}) | PO: ${cleanPoRef} | Inv: ${savedInvoice.invoiceNumber}`,
          status: mapMisStatusToDbOrderStatus(orderSnapshot?.status)
        }
      }).catch(() => null);
    }
  }

  // Auto-create Machine Serial & Warranty on Dispatch if none exist yet for this invoice
  if (erp.isDispatch) {
    try {
      const existingWarranty = await prisma.warrantyRecord.findFirst({ where: { invoiceNumber: savedInvoice.invoiceNumber } }).catch(() => null);
      if (!existingWarranty) {
        const defaultProd = await prisma.productMaster.findFirst().catch(() => null);
        if (defaultProd) {
          const effProj = (linkedOrder.projectNumber || linkedOrder.orderNumber).replace(/\s+/g, '').toUpperCase();
          const serialNo = `${effProj}-01`;
          const clashSn = await prisma.machineSerialNumber.findUnique({ where: { serialNumber: serialNo } }).catch(() => null);
          const finalSn = clashSn ? `${serialNo}-${Date.now().toString().slice(-4)}` : serialNo;
          const warrantyEnd = new Date(invDate);
          warrantyEnd.setFullYear(warrantyEnd.getFullYear() + 1);
          const sn = await prisma.machineSerialNumber.create({
            data: {
              serialNumber: finalSn,
              productId: defaultProd.id,
              customerName: cleanCustomer,
              invoiceNumber: savedInvoice.invoiceNumber,
              manufactureDate: linkedOrder.orderDate || invDate,
              dispatchDate: invDate,
              warrantyEndDate: warrantyEnd,
              status: 'UNDER_WARRANTY'
            }
          });
          const wcCount = await prisma.warrantyRecord.count();
          const yr = invDate.getFullYear();
          const certNo = `AEPL/WC/${yr.toString().slice(-2)}-${(yr + 1).toString().slice(-2)}/${String(wcCount + 1).padStart(3, '0')}`;
          await prisma.warrantyRecord.create({
            data: {
              serialNumberId: sn.id,
              certificateNumber: certNo,
              customerName: cleanCustomer,
              customerCompany: cleanCustomer,
              salesOrderNumber: effProj,
              invoiceNumber: savedInvoice.invoiceNumber,
              challanNumber: savedChallanNo || undefined,
              dispatchDate: invDate,
              startDate: invDate,
              endDate: warrantyEnd,
              terms: '12 Months Comprehensive Standard Manufacturer Warranty',
              status: 'ACTIVE'
            }
          });
        }
      }
    } catch (snErr: any) {
      console.warn('[MIS ERP Invoice Sync] Non-fatal warranty sync note:', snErr?.message);
    }
  }

  return {
    salesOrderId: linkedOrder.id,
    invoiceId: savedInvoice.id,
    invoiceNumber: savedInvoice.invoiceNumber,
    challanNumber: savedChallanNo || undefined,
    grandTotal,
    advanceReceived: advPaid,
    balanceAmount: balDue
  };
}

function isHoldStatus(status?: string | null): boolean {
  const s = String(status || '').trim();
  return !isClosedLostStatus(s) && /\b(on[\s-]*hold|hold|deferred?)\b/i.test(s);
}

function isClosedLostStatus(status?: string | null): boolean {
  return /\b(closed|lost|cancelled|dropped)\b/i.test(String(status || '').trim());
}

/**
 * Computes a default Expected PO Date 18 days (within 15-20 days) after the quotation date.
 */
function computeDefaultExpectedPoDate(quotDateInput?: string | Date | null, offsetDays = 18): string {
  let base: Date;
  if (quotDateInput instanceof Date && !isNaN(quotDateInput.getTime())) {
    base = new Date(quotDateInput.getTime());
  } else {
    const raw = String(quotDateInput || '').trim();
    const dmy = raw.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
    if (dmy) {
      base = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    } else {
      const parsed = raw ? new Date(raw) : new Date();
      base = isNaN(parsed.getTime()) ? new Date() : parsed;
    }
  }
  base.setDate(base.getDate() + offsetDays);
  const dd = String(base.getDate()).padStart(2, '0');
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const yyyy = base.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function resolveEffectiveExpectedPoDate(
  savedValue: string | null | undefined,
  quotDateInput?: string | Date | null
): string {
  const trimmed = String(savedValue || '').trim();
  const baseDate = quotDateInput ? new Date(quotDateInput) : null;
  const isPostMidNov2026 = Boolean(baseDate && !isNaN(baseDate.getTime()) && baseDate >= new Date('2026-11-16T00:00:00Z'));
  if (!trimmed || (isPostMidNov2026 && /^november\s*end$/i.test(trimmed))) {
    return computeDefaultExpectedPoDate(quotDateInput);
  }
  return trimmed;
}

const NON_EQUIPMENT_LINE_REGEX = /\b(installation|commissioning|erection|service\s*charge|amc|annual\s*maintenance|freight|transport(?:ation)?|packing|forwarding|unloading|civil\s*work|testing\s*charge|calibration)\b/i;

function isNonEquipmentChargeLine(description?: string | null): boolean {
  if (!description) return false;
  return NON_EQUIPMENT_LINE_REGEX.test(description);
}

/**
 * Compute machinery product title & total machine unit quantity from quotation items,
 * excluding ancillary service/overhead lines (Installation, Commissioning, AMC, Freight, Packing).
 */
function summarizeQuotationEquipment(items?: Array<{ description?: string | null; quantity?: number | null }>): {
  product: string;
  qty: number;
} {
  if (!items || items.length === 0) {
    return { product: 'Industrial Equipment', qty: 1 };
  }
  const machineItems = items.filter(it => !isNonEquipmentChargeLine(it.description));
  const effectiveItems = machineItems.length > 0 ? machineItems : items;
  const product = (effectiveItems[0]?.description || 'Industrial Equipment').split('(')[0].trim() || 'Industrial Equipment';
  const qty = effectiveItems.reduce((s, it) => s + (Number(it.quantity) || 1), 0) || 1;
  return { product, qty };
}

function getQuoteAltKeys(raw?: string | null): string[] {
  const norm = normalizeRefKey(raw);
  if (!norm) return [];
  const alt = norm.includes('/') ? norm.replace(/\//g, '-') : norm.replace(/-/g, '/');
  return Array.from(new Set([norm, alt]));
}

const GENERIC_ORDER_REFS = new Set(['LOI', 'VERBAL', 'PO-VERBAL', 'PO-REF', 'N/A', '-', '—', 'NONE', 'NA']);

function isSpecificOrderRef(ref?: string | null): boolean {
  const norm = normalizeRefKey(ref);
  return Boolean(norm && !GENERIC_ORDER_REFS.has(norm));
}

function getOrderKeys(o: {
  poRef?: string | null;
  projectNo?: string | null;
  dbId?: string | null;
  orderNumber?: string | null;
  projectNumber?: string | null;
  customer?: string | null;
}): string[] {
  const keys: string[] = [];
  const prj = normalizeRefKey(o.projectNo || o.projectNumber);
  const dbId = normalizeRefKey(o.dbId);
  const ordNo = normalizeRefKey(o.orderNumber);
  const po = normalizeRefKey(o.poRef);
  const cust = normalizeRefKey(o.customer);

  if (dbId) keys.push(`DB:${dbId}`, dbId);
  if (prj) keys.push(`PRJ:${prj}`, prj);
  if (ordNo && isSpecificOrderRef(ordNo)) keys.push(ordNo);
  if (po) {
    if (cust) keys.push(`PO:${po}::${cust}`);
    if (isSpecificOrderRef(po)) keys.push(po);
  }
  return Array.from(new Set(keys.filter(Boolean)));
}

function getUniqueOrderMapKey(
  o: { poRef?: string | null; projectNo?: string | null; dbId?: string | null; orderNumber?: string | null; customer?: string | null },
  fallbackIdx?: number
): string {
  const dbId = normalizeRefKey(o.dbId);
  if (dbId) return `DB:${dbId}`;
  const prj = normalizeRefKey(o.projectNo);
  if (prj) return `PRJ:${prj}`;
  const po = normalizeRefKey(o.poRef || o.orderNumber);
  const cust = normalizeRefKey(o.customer);
  if (po && cust) return `PO:${po}::${cust}`;
  if (po && isSpecificOrderRef(po)) return po;
  return `ORD-${cust || 'ROW'}-${fallbackIdx ?? 0}`;
}

function sanitizeExcludedOrdersAndRestoreUniqueLoi() {
  for (const g of GENERIC_ORDER_REFS) {
    excludedOrders.delete(g);
  }
  // Ensure historical LOI/Verbal orders that were only hidden by prior PO-ref collisions stay intact unless explicitly closed
  const dispatchedSet = new Set(dispatchedOrdersList.flatMap(d => getOrderKeys(d)));
  const activePrjSet = new Set(customerOrdersList.map(o => normalizeRefKey(o.projectNo)).filter(Boolean));
  for (const baseOrd of INITIAL_CUSTOMER_ORDERS) {
    const prj = normalizeRefKey(baseOrd.projectNo);
    if (!prj || activePrjSet.has(prj)) continue;
    const keys = getOrderKeys(baseOrd);
    if (keys.some(k => excludedOrders.has(k) || dispatchedSet.has(k))) continue;
    customerOrdersList.push({ ...baseOrd });
  }
}

function mergeQuotationSpecNotes(
  rawSpecs: string | null | undefined,
  updates: {
    salesPerson?: string;
    expectedPoValue?: number;
    poExpectedBy?: string;
    statusCurrent?: string;
    remarks?: string;
  }
): string {
  let obj: Record<string, any> = {};
  if (rawSpecs && typeof rawSpecs === 'string') {
    try {
      const parsed = JSON.parse(rawSpecs);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed;
      } else {
        obj = { notes: rawSpecs };
      }
    } catch {
      obj = { notes: rawSpecs };
    }
  }
  if (updates.salesPerson !== undefined) obj.salesPerson = updates.salesPerson;
  if (updates.expectedPoValue !== undefined) obj.expectedPoValue = Number(updates.expectedPoValue);
  if (updates.poExpectedBy !== undefined) obj.poExpectedBy = updates.poExpectedBy;
  if (updates.statusCurrent !== undefined) obj.statusCurrent = updates.statusCurrent;
  if (updates.remarks !== undefined) obj.remarks = updates.remarks;
  obj.keylineUpdatedAt = new Date().toISOString();
  return JSON.stringify(obj);
}

function applyParsedKeylinePayload(parsed: any) {
  if (!parsed || typeof parsed !== 'object') return;
  if (Array.isArray(parsed.quotations)) {
    keylineQuotationsList = parsed.quotations;
  }
  if (Array.isArray(parsed.orders)) {
    const phantoms: any[] = [];
    const cleanOrders: any[] = [];
    for (const ord of parsed.orders) {
      const refStr = String(ord?.poRef || '');
      const isPhantom =
        ord?.customer === 'Customer' &&
        refStr.includes('::') &&
        Number(ord?.poAmount || 0) === 0 &&
        ord?.equipment === 'Industrial Equipment';
      if (isPhantom) {
        phantoms.push(ord);
      } else {
        cleanOrders.push(ord);
      }
    }
    // Carry any Sales Rep assigned on phantom duplicate back onto the real Udyog/Live order
    for (const ph of phantoms) {
      const [phPo, phCust] = String(ph.poRef || '').split('::');
      const target = cleanOrders.find(
        (o) =>
          normalizeRefKey(o.poRef) === normalizeRefKey(phPo) &&
          (!phCust || normalizeRefKey(o.customer).includes(normalizeRefKey(phCust)) || normalizeRefKey(phCust).includes(normalizeRefKey(o.customer)))
      );
      if (target && ph.salesPerson && (!target.salesPerson || String(target.salesPerson).trim().toLowerCase() === 'sales team')) {
        target.salesPerson = ph.salesPerson;
      }
    }
    customerOrdersList = cleanOrders;
  }
  if (Array.isArray(parsed.dispatchedOrders)) {
    dispatchedOrdersList = parsed.dispatchedOrders;
  }
  if (Array.isArray(parsed.excludedQuotations)) {
    excludedQuotations = new Set(parsed.excludedQuotations.map((k: string) => normalizeRefKey(k)).filter(Boolean));
  }
  if (Array.isArray(parsed.excludedOrders)) {
    excludedOrders = new Set(parsed.excludedOrders.map((k: string) => normalizeRefKey(k)).filter(Boolean));
  }
}

// Dynamic persistent file store to survive restarts and prevent test entries leaking
function getKeylineStorePath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'prisma/keyline_store.json'),
    path.resolve(process.cwd(), 'server/prisma/keyline_store.json'),
    path.resolve(__dirname, '../../prisma/keyline_store.json'),
    path.resolve(__dirname, '../../../prisma/keyline_store.json')
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  const prismaDir = [
    path.resolve(process.cwd(), 'server/prisma'),
    path.resolve(process.cwd(), 'prisma'),
    path.resolve(__dirname, '../../prisma')
  ].find(d => fs.existsSync(d));
  return prismaDir ? path.join(prismaDir, 'keyline_store.json') : candidates[0];
}

const KEYLINE_STORE_FILE = getKeylineStorePath();

function loadKeylineStoreFromFile() {
  try {
    if (fs.existsSync(KEYLINE_STORE_FILE)) {
      const raw = fs.readFileSync(KEYLINE_STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      applyParsedKeylinePayload(parsed);
    }
  } catch (e) {
    console.error('[Keyline Store] Error reading persistent file store:', e);
  }
}

async function ensureKeylineStoreLoaded() {
  if (keylineStoreHydrated) return;
  try {
    const row = await prisma.systemConfig.findUnique({ where: { key: KEYLINE_DB_CONFIG_KEY } });
    if (row?.value) {
      applyParsedKeylinePayload(JSON.parse(row.value));
      sanitizeExcludedOrdersAndRestoreUniqueLoi();
      keylineStoreHydrated = true;
      return;
    }
  } catch (e) {
    console.error('[Keyline Store] Error hydrating from SystemConfig:', e);
  }
  loadKeylineStoreFromFile();
  sanitizeExcludedOrdersAndRestoreUniqueLoi();
  keylineStoreHydrated = true;
}

async function saveKeylineStore() {
  const payload = {
    quotations: keylineQuotationsList,
    orders: customerOrdersList,
    dispatchedOrders: dispatchedOrdersList,
    excludedQuotations: Array.from(excludedQuotations),
    excludedOrders: Array.from(excludedOrders)
  };
  const serialized = JSON.stringify(payload, null, 2);

  try {
    const dir = path.dirname(KEYLINE_STORE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(KEYLINE_STORE_FILE, serialized, 'utf-8');
  } catch (e) {
    console.error('[Keyline Store] Error saving file store:', e);
  }

  try {
    await prisma.systemConfig.upsert({
      where: { key: KEYLINE_DB_CONFIG_KEY },
      update: {
        value: serialized,
        description: 'Keyline Management Pipeline, Active Customer Orders & Dispatched Archive State'
      },
      create: {
        key: KEYLINE_DB_CONFIG_KEY,
        value: serialized,
        description: 'Keyline Management Pipeline, Active Customer Orders & Dispatched Archive State'
      }
    });
  } catch (e) {
    console.error('[Keyline Store] Error saving SystemConfig store:', e);
  }
}

// Initialize baseline from file synchronously at startup (SystemConfig takes precedence on first async call)
loadKeylineStoreFromFile();

// Strict helper to detect and filter out test/demo/service-repair entries without blocking legitimate test facilities (e.g. ARAI key quotes)
function isTestEntry(data: {
  customerCompany?: string | null;
  customerName?: string | null;
  quotationNumber?: string | null;
  specificationsNotes?: string | null;
  notes?: string | null;
  email?: string | null;
  lead?: any;
}): boolean {
  const testPattern = /\b(test|dummy|demo|sample|fake)\b/i;
  const isRealTestFacility = (str: string) => /test(ing)?\s+(center|bench|facility|station|lab)/i.test(str);

  const isTestStr = (val?: string | null) => {
    if (!val) return false;
    if (isRealTestFacility(val)) return false;
    return testPattern.test(val);
  };

  // Explicit JSON / flag inspection on specificationsNotes
  if (data.specificationsNotes) {
    let parsedSpecs: any = null;
    try {
      parsedSpecs = JSON.parse(data.specificationsNotes);
    } catch { }

    if (parsedSpecs && typeof parsedSpecs === 'object') {
      if (parsedSpecs.isTestEntry === true || parsedSpecs.isTest === true) return true;
      // Service/Repair estimates (e.g. Warranty & AMC Desk SRV quotes) must NOT fetch into Machinery Key Quotations
      if (parsedSpecs.quotationType === 'SERVICE_REPAIR') return true;
      // Historical seeded sample SRV entries unless explicitly unmarked (isTestEntry === false)
      if (parsedSpecs.isTestEntry !== false && /\/SRV-\d+/i.test(data.quotationNumber || '')) return true;
    }

    if (/\[?TEST[\s_-]*ENTRY\]?|\[TEST\]/i.test(data.specificationsNotes)) return true;
  }

  // Service/Repair quotation series (AEPL/26/SRV-xxxx) belong to Service Hub, not Key Machinery Pipeline
  if (data.quotationNumber && (/[/\-]SRV-\d+/i.test(data.quotationNumber) || testPattern.test(data.quotationNumber))) {
    return true;
  }

  if (isTestStr(data.customerCompany)) return true;
  if (isTestStr(data.customerName)) return true;
  if (data.email && /test@|@test\./i.test(data.email)) return true;

  if (data.lead) {
    if (data.lead.source === 'TEST') return true;
    if (isTestStr(data.lead.companyName)) return true;
    if (isTestStr(data.lead.buyerName)) return true;
    if (data.lead.email && /test@|@test\./i.test(data.lead.email)) return true;
  }

  return false;
}

// GET Executive MIS Sales & Lead Funnel (lightweight DB aggregation to avoid full-table heap spikes)
router.get('/sales-funnel', async (_req: Request, res: Response) => {
  try {
    const [leadSourceGroups, quotations, ordersAgg] = await Promise.all([
      prisma.lead.groupBy({
        by: ['source'],
        _count: { _all: true }
      }),
      prisma.quotation.findMany({
        select: { grandTotal: true, status: true }
      }),
      prisma.salesOrder.aggregate({
        _count: { _all: true },
        _sum: { totalAmount: true }
      })
    ]);

    let totalLeads = 0;
    let indiamartCount = 0;
    let tradeindiaCount = 0;
    for (const grp of leadSourceGroups) {
      const cnt = grp._count._all;
      totalLeads += cnt;
      if (grp.source === 'INDIAMART') indiamartCount += cnt;
      else if (grp.source === 'TRADEINDIA') tradeindiaCount += cnt;
    }
    const directCount = Math.max(0, totalLeads - indiamartCount - tradeindiaCount);

    const totalQuotesValue = quotations.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const acceptedQuotes = quotations.filter(q => q.status === 'ACCEPTED');
    const acceptedQuotesValue = acceptedQuotes.reduce((acc, q) => acc + (q.grandTotal || 0), 0);

    const winRate = quotations.length > 0 ? Math.round((acceptedQuotes.length / quotations.length) * 100) : 0;

    return res.json({
      totalLeads,
      indiamartCount,
      tradeindiaCount,
      directCount,
      totalQuotes: quotations.length,
      totalQuotesValue,
      acceptedQuotesCount: acceptedQuotes.length,
      acceptedQuotesValue,
      winRate,
      confirmedOrdersCount: ordersAgg._count._all || 0,
      confirmedOrdersValue: ordersAgg._sum.totalAmount || 0
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Accounts Receivable (Debtors Aging Report)
router.get('/receivables', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.salesOrder.findMany({
      where: { balanceAmount: { gt: 0 } },
      include: { customer: true, invoices: true },
      orderBy: { orderDate: 'desc' }
    });

    const now = Date.now();
    let bucket0_30 = 0;
    let bucket31_60 = 0;
    let bucket61_90 = 0;
    let bucketOver90 = 0;

    const debtorsList = orders.map((o) => {
      const daysOld = Math.floor((now - new Date(o.orderDate).getTime()) / (1000 * 86400));
      const bal = o.balanceAmount;

      if (daysOld <= 30) bucket0_30 += bal;
      else if (daysOld <= 60) bucket31_60 += bal;
      else if (daysOld <= 90) bucket61_90 += bal;
      else bucketOver90 += bal;

      const paymentStatus = bal <= 0 ? 'PAID' : (o.advanceReceived > 0 ? 'PARTIAL' : 'UNPAID');

      return {
        id: o.id,
        orderNumber: o.orderNumber,
        customerPoNumber: o.customerPoNumber,
        customerName: o.customerCompany || o.customerName,
        phone: o.customerPhone,
        totalAmount: o.totalAmount,
        advanceReceived: o.advanceReceived,
        balanceAmount: o.balanceAmount,
        status: o.status,
        paymentStatus,
        paymentTerms: o.paymentTerms,
        daysOld,
        orderDate: o.orderDate
      };
    });

    const totalOutstanding = bucket0_30 + bucket31_60 + bucket61_90 + bucketOver90;

    return res.json({
      totalOutstanding,
      bucket0_30,
      bucket31_60,
      bucket61_90,
      bucketOver90,
      debtorsList
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT Update payment status / record received amount directly from Debtors Aging (AR)
router.put('/receivables/:salesOrderId/payment', async (req: Request, res: Response) => {
  try {
    const { salesOrderId } = req.params;
    const {
      paymentMode = 'PARTIAL',
      amountReceived,
      totalAdvancePaid,
      paymentDate,
      paymentRef,
      remarks
    } = req.body || {};

    const order = await prisma.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: { invoices: true }
    });
    if (!order) {
      return res.status(404).json({ error: 'Sales Order not found' });
    }

    const prevAdvance = Number(order.advanceReceived) || 0;
    const totalAmt = Number(order.totalAmount) || 0;
    let nextAdvance = prevAdvance;

    if (paymentMode === 'FULL_PAID') {
      nextAdvance = totalAmt;
    } else if (paymentMode === 'ADJUST_ADVANCE' && totalAdvancePaid !== undefined) {
      nextAdvance = Math.max(0, Math.min(totalAmt, Number(totalAdvancePaid) || 0));
    } else {
      const addAmt = Math.max(0, Number(amountReceived) || 0);
      if (addAmt <= 0) {
        return res.status(400).json({ error: 'Please enter a valid received payment amount.' });
      }
      nextAdvance = Math.min(totalAmt, prevAdvance + addAmt);
    }

    const nextBalance = Math.max(0, totalAmt - nextAdvance);
    const nextPaymentStatus = nextBalance <= 0 ? 'PAID' : (nextAdvance > 0 ? 'PARTIAL' : 'UNPAID');

    const instMeta = parseOrderInstructionsJson(order.specialInstructions);
    const history = Array.isArray(instMeta.paymentHistory) ? [...instMeta.paymentHistory] : [];
    history.push({
      date: paymentDate || new Date().toISOString().slice(0, 10),
      mode: paymentMode,
      amount: paymentMode === 'FULL_PAID' ? Math.max(0, totalAmt - prevAdvance) : (Number(amountReceived) || Math.max(0, nextAdvance - prevAdvance)),
      totalAdvanceAfter: nextAdvance,
      balanceAfter: nextBalance,
      ref: (paymentRef || '').trim(),
      remarks: (remarks || '').trim()
    });
    instMeta.paymentHistory = history;

    const updatedOrder = await prisma.salesOrder.update({
      where: { id: salesOrderId },
      data: {
        advanceReceived: nextAdvance,
        balanceAmount: nextBalance,
        specialInstructions: JSON.stringify(instMeta)
      }
    });

    if (order.invoices && order.invoices.length > 0) {
      await prisma.salesInvoice.updateMany({
        where: { salesOrderId },
        data: { paymentStatus: nextPaymentStatus }
      }).catch(() => { });
    }

    await syncSalesOrderToKeyline(salesOrderId);

    return res.json({
      success: true,
      salesOrder: updatedOrder,
      paymentStatus: nextPaymentStatus,
      message: nextBalance <= 0
        ? `Full payment recorded for ${order.orderNumber}. Balance cleared to ₹0 and synced across AR, Sales Orders & MIS.`
        : `Payment recorded for ${order.orderNumber}. New balance outstanding: ₹${nextBalance.toLocaleString('en-IN')}.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET AMC & Warranty Renewal Projections
router.get('/amc-forecast', async (_req: Request, res: Response) => {
  try {
    const amcs = await prisma.amcContract.findMany({
      include: { machineSerial: { include: { product: true } } }
    });

    const warranties = await prisma.warrantyRecord.findMany({
      include: { machineSerial: { include: { product: true } } }
    });

    const now = Date.now();
    const day30 = now + 30 * 86400000;
    const day60 = now + 60 * 86400000;
    const day90 = now + 90 * 86400000;

    const amcsDue30 = amcs.filter(a => new Date(a.endDate).getTime() <= day30);
    const amcsDue60 = amcs.filter(a => new Date(a.endDate).getTime() <= day60);
    const amcsDue90 = amcs.filter(a => new Date(a.endDate).getTime() <= day90);

    const projectedCashflow = amcsDue90.reduce((acc, a) => acc + a.contractValue, 0);

    return res.json({
      totalActiveWarranties: warranties.filter(w => w.status === 'ACTIVE').length,
      totalAmcContracts: amcs.length,
      amcsDueIn30Days: amcsDue30.length,
      amcsDueIn60Days: amcsDue60.length,
      amcsDueIn90Days: amcsDue90.length,
      projectedCashflow90Days: projectedCashflow,
      renewalList: amcsDue60.map(a => ({
        contractNumber: a.contractNumber,
        customerName: a.customerName,
        phone: a.customerPhone,
        equipment: a.machineSerial.product.name,
        serialNumber: a.machineSerial.serialNumber,
        expiryDate: a.endDate,
        contractValue: a.contractValue,
        status: a.renewalStatus
      }))
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Product Demand & Regional Customer Portfolio Analytics (lightweight column projection to prevent OOM)
router.get('/demand-analytics', async (_req: Request, res: Response) => {
  try {
    const leads = await prisma.lead.findMany({
      select: {
        productName: true,
        state: true,
        city: true,
        createdAt: true,
        source: true,
        requirementType: true
      },
      orderBy: { createdAt: 'desc' }
    });

    const totalLeads = leads.length;

    // 1. Product Demand Breakdown
    const productCounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {
      'Cranes & Jib Cranes': 0,
      'Scissor Lifts & Work Platforms': 0,
      'Stackers & Pallet Trucks': 0,
      'Goods Lifts & Dock Levelers': 0,
      'Other Material Handling': 0
    };

    // 2. Geographic / Area-wise Demand
    const stateCounts: Record<string, number> = {};
    const cityCounts: Record<string, number> = {};

    // 3. Monthly Demand Timeline
    const monthlyTrend: Record<string, number> = {};

    // 4. Source & Requirement Type
    const sourceCounts: Record<string, number> = {};
    const requirementTypeCounts: Record<string, number> = {};

    for (const lead of leads) {
      // Product
      const prod = lead.productName ? lead.productName.replace(/^["']+|["']+$/g, '').trim() : 'Unspecified Equipment';
      productCounts[prod] = (productCounts[prod] || 0) + 1;

      const lowerProd = prod.toLowerCase();
      if (lowerProd.includes('crane')) {
        categoryCounts['Cranes & Jib Cranes']++;
      } else if (lowerProd.includes('lift') || lowerProd.includes('platform') || lowerProd.includes('scissor')) {
        categoryCounts['Scissor Lifts & Work Platforms']++;
      } else if (lowerProd.includes('stacker') || lowerProd.includes('pallet') || lowerProd.includes('bopt') || lowerProd.includes('forklift')) {
        categoryCounts['Stackers & Pallet Trucks']++;
      } else if (lowerProd.includes('dock') || lowerProd.includes('leveler') || lowerProd.includes('goods lift')) {
        categoryCounts['Goods Lifts & Dock Levelers']++;
      } else {
        categoryCounts['Other Material Handling']++;
      }

      // State & City
      const state = lead.state ? lead.state.trim() : 'Other / Unassigned';
      stateCounts[state] = (stateCounts[state] || 0) + 1;

      const city = lead.city ? lead.city.trim() : 'Other Locations';
      cityCounts[city] = (cityCounts[city] || 0) + 1;

      // Month
      const date = new Date(lead.createdAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyTrend[monthKey] = (monthlyTrend[monthKey] || 0) + 1;

      // Source
      const src = lead.source || 'DIRECT';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;

      // Requirement Type
      const reqType = lead.requirementType || 'Business Use';
      requirementTypeCounts[reqType] = (requirementTypeCounts[reqType] || 0) + 1;
    }

    // Top Products
    const topProducts = Object.entries(productCounts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Top States
    const topStates = Object.entries(stateCounts)
      .map(([state, count]) => ({
        state,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Top Industrial Cities / Clusters
    const topCities = Object.entries(cityCounts)
      .map(([city, count]) => ({
        city,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return res.json({
      totalLeads,
      topProducts,
      categoryCounts,
      topStates,
      topCities,
      monthlyTrend,
      sourceCounts,
      requirementTypeCounts
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Drilldown details for any analytics card/slice
router.get('/drilldown', async (req: Request, res: Response) => {
  try {
    const { type, value, search, stage, source, state: filterState, limit = 200 } = req.query;

    const allLeads = await prisma.lead.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        buyerName: true,
        companyName: true,
        email: true,
        phone: true,
        city: true,
        state: true,
        source: true,
        productName: true,
        requirementType: true,
        pipelineStage: true,
        createdAt: true,
        assignedTo: true,
        assignedUser: {
          select: { id: true, name: true, phone: true, email: true, designation: true }
        }
      }
    });

    let filtered = allLeads;

    // Filter by Type
    if (type === 'category' && value) {
      const cat = String(value);
      filtered = filtered.filter((lead) => {
        const lowerProd = (lead.productName || '').toLowerCase();
        if (cat === 'Cranes & Jib Cranes') {
          return lowerProd.includes('crane');
        } else if (cat === 'Scissor Lifts & Work Platforms') {
          return lowerProd.includes('lift') || lowerProd.includes('platform') || lowerProd.includes('scissor');
        } else if (cat === 'Stackers & Pallet Trucks') {
          return lowerProd.includes('stacker') || lowerProd.includes('pallet') || lowerProd.includes('bopt') || lowerProd.includes('forklift');
        } else if (cat === 'Goods Lifts & Dock Levelers') {
          return lowerProd.includes('dock') || lowerProd.includes('leveler') || lowerProd.includes('goods lift');
        } else if (cat === 'Other Material Handling') {
          return !lowerProd.includes('crane') &&
            !lowerProd.includes('lift') &&
            !lowerProd.includes('platform') &&
            !lowerProd.includes('scissor') &&
            !lowerProd.includes('stacker') &&
            !lowerProd.includes('pallet') &&
            !lowerProd.includes('bopt') &&
            !lowerProd.includes('forklift') &&
            !lowerProd.includes('dock') &&
            !lowerProd.includes('leveler') &&
            !lowerProd.includes('goods lift');
        }
        return true;
      });
    } else if (type === 'state' && value) {
      const st = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => {
        const leadState = (l.state || 'Other / Unassigned').trim().toLowerCase();
        if (st.includes('other') || st.includes('unassigned')) {
          return !l.state || leadState.includes('other') || leadState.includes('unassigned');
        }
        return leadState.includes(st);
      });
    } else if (type === 'city' && value) {
      const ct = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => {
        const leadCity = (l.city || 'Other Locations').trim().toLowerCase();
        return leadCity.includes(ct);
      });
    } else if (type === 'product' && value) {
      const prodQ = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => (l.productName || '').toLowerCase().includes(prodQ));
    } else if (type === 'source' && value) {
      const srcQ = String(value).trim().toUpperCase();
      if (srcQ === 'DIRECT') {
        filtered = filtered.filter((l) => l.source !== 'INDIAMART' && l.source !== 'TRADEINDIA');
      } else {
        filtered = filtered.filter((l) => (l.source || '').toUpperCase() === srcQ);
      }
    } else if (type === 'requirement' && value) {
      const reqQ = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => (l.requirementType || 'Business Use').toLowerCase().includes(reqQ));
    }

    // Additional sub-filters
    if (stage && stage !== 'ALL') {
      filtered = filtered.filter((l) => l.pipelineStage === String(stage));
    }
    if (source && source !== 'ALL') {
      const s = String(source).toUpperCase();
      if (s === 'DIRECT') {
        filtered = filtered.filter((l) => l.source !== 'INDIAMART' && l.source !== 'TRADEINDIA');
      } else {
        filtered = filtered.filter((l) => (l.source || '').toUpperCase() === s);
      }
    }
    if (filterState && filterState !== 'ALL') {
      const st = String(filterState).toLowerCase();
      filtered = filtered.filter((l) => (l.state || '').toLowerCase().includes(st));
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      filtered = filtered.filter((l) =>
        (l.buyerName || '').toLowerCase().includes(q) ||
        (l.companyName || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.productName || '').toLowerCase().includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.state || '').toLowerCase().includes(q)
      );
    }

    const totalCount = filtered.length;

    // Stage counts
    const stageCounts: Record<string, number> = {};
    const sourceCounts: Record<string, number> = {};
    const stateCounts: Record<string, number> = {};

    for (const l of filtered) {
      const stg = l.pipelineStage || 'NEW';
      stageCounts[stg] = (stageCounts[stg] || 0) + 1;

      const src = l.source || 'DIRECT';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;

      const st = l.state || 'Unassigned';
      stateCounts[st] = (stateCounts[st] || 0) + 1;
    }

    const records = filtered.slice(0, Number(limit) || 200);

    return res.json({
      type,
      value,
      totalCount,
      displayedCount: records.length,
      stageCounts,
      sourceCounts,
      stateCounts,
      records
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Shared builder for live merged Keyline Quotations & Customer Orders
async function buildMergedKeylineData() {
  await ensureKeylineStoreLoaded();

  // 1. Fetch live quotations and orders from SQLite database
  const dbQuotations = await prisma.quotation.findMany({
    include: {
      items: true,
      customer: { select: { id: true, city: true, companyName: true } },
      lead: {
        select: {
          id: true,
          source: true,
          companyName: true,
          buyerName: true,
          assignedTo: true,
          assignedUser: { select: { name: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const dbOrders = await prisma.salesOrder.findMany({
    include: {
      customer: true,
      quotation: {
        include: {
          items: true,
          lead: {
            select: {
              assignedTo: true,
              assignedUser: { select: { name: true } }
            }
          }
        }
      }
    },
    orderBy: { orderDate: 'desc' }
  });

  // 2. Build live merged quotations list
  const keylineMap = new Map<string, any>();
  keylineQuotationsList.forEach((q, idx) => {
    const key = (q.quotNo || `TEMP-${idx}`).trim().toUpperCase();
    if (getQuoteAltKeys(key).some(k => excludedQuotations.has(k))) return;
    if (isTestEntry({ customerCompany: q.customerName, quotationNumber: q.quotNo, specificationsNotes: q.remarks })) return;
    keylineMap.set(key, { ...q, source: (q as any).source || 'UDYOG_ERP' });
  });

  dbQuotations.forEach((dbQ) => {
    const key = (dbQ.quotationNumber || '').trim().toUpperCase();
    if (!key || getQuoteAltKeys(key).some(k => excludedQuotations.has(k))) return;
    if (isTestEntry(dbQ)) return;

    let salesRep = 'Sales Team';
    let hasExplicitSavedSalesPerson = false;
    let createdByFallback = '';
    let expectedPo = dbQ.subTotal || dbQ.grandTotal;
    let poExpectedBy = computeDefaultExpectedPoDate(dbQ.createdAt);
    let statusCurrent = dbQ.status === 'APPROVED'
      ? 'Final Price Submitted'
      : (dbQ.status === 'ACCEPTED' ? 'Order Confirmed' : 'Under Discussion');
    let remarks = '';

    if (dbQ.specificationsNotes) {
      try {
        const parsed = JSON.parse(dbQ.specificationsNotes);
        if (parsed && typeof parsed === 'object') {
          if (parsed.salesPerson) {
            salesRep = String(parsed.salesPerson).trim();
            hasExplicitSavedSalesPerson = true;
          }
          if (parsed.createdByName) {
            createdByFallback = String(parsed.createdByName).trim();
          }
          if (parsed.expectedPoValue) expectedPo = Number(parsed.expectedPoValue) || expectedPo;
          if (parsed.poExpectedBy) poExpectedBy = parsed.poExpectedBy;
          if (parsed.statusCurrent) statusCurrent = parsed.statusCurrent;
          if (parsed.remarks !== undefined && parsed.remarks !== '') remarks = parsed.remarks;
        }
      } catch (_) {
        const repMatch = dbQ.specificationsNotes.match(/\[Sales Rep:\s*([^\]]+)\]/i);
        if (repMatch) {
          salesRep = repMatch[1].trim();
          hasExplicitSavedSalesPerson = true;
        }

        const poMatch = dbQ.specificationsNotes.match(/\[Expected PO:\s*₹?([0-9,]+)\]/i);
        if (poMatch) {
          const parsed = Number(poMatch[1].replace(/,/g, ''));
          if (parsed > 0) expectedPo = parsed;
        }

        const byMatch = dbQ.specificationsNotes.match(/\[PO Expected By:\s*([^\]]+)\]/i);
        if (byMatch) poExpectedBy = byMatch[1].trim();

        const statMatch = dbQ.specificationsNotes.match(/\[Status:\s*([^\]]+)\]/i);
        if (statMatch) statusCurrent = statMatch[1].trim();

        remarks = dbQ.specificationsNotes.replace(/\[[^\]]+\]/g, '').trim();
      }
    }

    if (!hasExplicitSavedSalesPerson) {
      if (dbQ.lead?.assignedUser?.name) {
        salesRep = dbQ.lead.assignedUser.name.trim();
      } else if (dbQ.lead?.assignedTo) {
        salesRep = dbQ.lead.assignedTo.replace('Sales Engineering Team', 'AVP').trim();
      } else if (createdByFallback) {
        salesRep = /^y\s*k\s*pattil$/i.test(createdByFallback) ? 'Y K Patil' : createdByFallback;
      }
    }

    const { product, qty } = summarizeQuotationEquipment(dbQ.items);
    const lineItems = (dbQ.items || []).map((it: any) => {
      const itemQty = Number(it.quantity) || 1;
      const itemVal = Number(it.taxableRate) || (Number(it.unitRate) || 0) * itemQty;
      return {
        id: it.id,
        description: String(it.description || 'Industrial Equipment').replace(/\s+/g, ' ').trim(),
        qty: itemQty,
        unitRate: Number(it.unitRate) || 0,
        value: itemVal
      };
    });

    const location = dbQ.customerAddress
      ? dbQ.customerAddress.split(',')[0].trim()
      : (dbQ.customer?.city || 'Pune');
    const state = dbQ.stateCode === 'KA'
      ? 'Karnataka'
      : (dbQ.stateCode === 'GJ' ? 'Gujarat' : 'Maharashtra');

    const liveEntry: any = {
      srNo: 0,
      dbId: dbQ.id,
      salesPerson: salesRep,
      customerName: dbQ.customerCompany || dbQ.customerName,
      location,
      state,
      quotNo: dbQ.quotationNumber,
      quotDate: dbQ.createdAt.toISOString().slice(0, 10),
      product,
      qty,
      rate: dbQ.subTotal / (qty || 1),
      value: dbQ.subTotal,
      expectedPoValue: expectedPo,
      contactPerson: dbQ.customerName,
      contactNo: dbQ.customerPhone || '',
      mailId: dbQ.customerEmail || '',
      statusPrev: 'Prior Review',
      statusCurrent,
      poExpectedBy: resolveEffectiveExpectedPoDate(poExpectedBy, dbQ.createdAt),
      remarks: remarks || `CPQ Quote created in FlowERP (Grand Total: ₹${dbQ.grandTotal.toLocaleString('en-IN')})`,
      meetingDate: '',
      source: 'LIVE_CPQ',
      liveStatus: dbQ.status,
      lineItems
    };

    if (keylineMap.has(key)) {
      const existing = keylineMap.get(key);
      keylineMap.set(key, {
        ...liveEntry,
        ...existing,
        poExpectedBy: resolveEffectiveExpectedPoDate(existing?.poExpectedBy || poExpectedBy, dbQ.createdAt),
        product: liveEntry.product,
        qty: liveEntry.qty,
        rate: liveEntry.rate,
        value: liveEntry.value,
        lineItems: liveEntry.lineItems,
        source: 'LIVE_CPQ',
        dbId: dbQ.id
      });
    } else {
      keylineMap.set(key, liveEntry);
    }
  });

  const mergedQuotations = Array.from(keylineMap.values()).map((q, index) => ({
    ...q,
    srNo: index + 1
  }));

  // 3. Build live merged orders list
  const orderMap = new Map<string, any>();
  customerOrdersList.forEach((o: any, idx) => {
    const oKeys = getOrderKeys(o);
    if (oKeys.some(k => excludedOrders.has(k))) return;
    const key = getUniqueOrderMapKey(o, idx);
    orderMap.set(key, { ...o, source: o.source || 'UDYOG_ERP' });
  });

  dbOrders.forEach((dbO: any) => {
    if (dbO.status === 'DISPATCHED' || dbO.status === 'COMPLETED' || dbO.status === 'CANCELLED') return;
    const dbCustomer = dbO.customerCompany || dbO.customerName;
    const dbKeys = getOrderKeys({
      poRef: dbO.customerPoNumber || dbO.orderNumber,
      projectNo: dbO.projectNumber,
      dbId: dbO.id,
      orderNumber: dbO.orderNumber,
      customer: dbCustomer
    });
    if (dbKeys.some(k => excludedOrders.has(k))) return;

    const key = getUniqueOrderMapKey({
      dbId: dbO.id,
      projectNo: dbO.projectNumber,
      poRef: dbO.customerPoNumber || dbO.orderNumber,
      customer: dbCustomer
    });
    if (!key) return;
    if (isTestEntry({ customerCompany: dbO.customerCompany, customerName: dbO.customerName, quotationNumber: dbO.orderNumber })) return;

    const orderItems = dbO.quotation?.items || [];
    const { product, qty } = summarizeQuotationEquipment(orderItems);
    const instMeta = parseOrderInstructionsJson(dbO.specialInstructions);
    const effectiveQty = Number(instMeta.totalQty || qty) || 1;
    const dispatchedQty = Math.min(effectiveQty, Number(instMeta.dispatchedQty) || 0);
    const remainingQty = Math.max(0, effectiveQty - dispatchedQty);
    const partialDispatches = Array.isArray(instMeta.partialDispatches) ? instMeta.partialDispatches : [];
    const resolvedUnitPrice = Number(instMeta.unitPrice) || (effectiveQty > 0 ? Math.round((Number(dbO.totalAmount) || 0) / effectiveQty) : Number(dbO.totalAmount) || 0);

    let resolvedOrderRep = instMeta.salesPerson ? String(instMeta.salesPerson).trim() : '';
    if (!resolvedOrderRep && dbO.quotation?.specificationsNotes) {
      try {
        const qMeta = JSON.parse(dbO.quotation.specificationsNotes);
        if (qMeta?.salesPerson) resolvedOrderRep = String(qMeta.salesPerson).trim();
        else if (qMeta?.createdByName) resolvedOrderRep = String(qMeta.createdByName).trim();
      } catch { }
    }
    if (!resolvedOrderRep && dbO.quotation?.lead?.assignedUser?.name) {
      resolvedOrderRep = dbO.quotation.lead.assignedUser.name.trim();
    } else if (!resolvedOrderRep && dbO.quotation?.lead?.assignedTo && dbO.quotation.lead.assignedTo !== 'Sales Engineering Team') {
      resolvedOrderRep = dbO.quotation.lead.assignedTo.trim();
    }

    const liveOrder: any = {
      srNo: 0,
      dbId: dbO.id,
      salesPerson: resolvedOrderRep || 'Sales Team',
      customer: dbO.customerCompany || dbO.customerName,
      poRef: dbO.customerPoNumber || dbO.orderNumber,
      poDate: dbO.customerPoDate ? new Date(dbO.customerPoDate).toISOString().slice(0, 10) : (instMeta.poDate || undefined),
      projectNo: dbO.projectNumber || undefined,
      poAmount: dbO.totalAmount,
      unitPrice: resolvedUnitPrice,
      qty: effectiveQty,
      dispatchedQty,
      remainingQty,
      partialDispatches,
      equipment: product,
      deliveryDate: dbO.deliveryTerms || 'As Per Schedule',
      mfg: 'A',
      status: mapDbOrderStatusToMis(dbO.status),
      remarks: instMeta.misRemarks || instMeta.notes || `Live Sales Order in FlowERP. Balance: ₹${dbO.balanceAmount.toLocaleString('en-IN')}`,
      source: 'LIVE_CPQ'
    };

    let existingKey = orderMap.has(key) ? key : '';
    if (!existingKey) {
      for (const [mk, mv] of orderMap.entries()) {
        const mvKeys = getOrderKeys(mv);
        if (dbKeys.some(dk => mvKeys.includes(dk))) {
          existingKey = mk;
          break;
        }
      }
    }

    if (existingKey) {
      const stored = orderMap.get(existingKey);
      const mergedQty = Number(stored?.qty || effectiveQty) || 1;
      const mergedDisp = Math.max(Number(stored?.dispatchedQty) || 0, dispatchedQty);
      orderMap.set(existingKey, {
        ...liveOrder,
        ...stored,
        salesPerson: stored?.salesPerson || liveOrder.salesPerson,
        poDate: stored?.poDate || liveOrder.poDate,
        poAmount: dbO.totalAmount ?? stored?.poAmount,
        unitPrice: stored?.unitPrice || resolvedUnitPrice,
        deliveryDate: dbO.deliveryTerms || stored?.deliveryDate,
        status: liveOrder.status,
        qty: mergedQty,
        dispatchedQty: mergedDisp,
        remainingQty: Math.max(0, mergedQty - mergedDisp),
        partialDispatches: partialDispatches.length > 0 ? partialDispatches : (stored?.partialDispatches || []),
        dbId: dbO.id,
        source: 'LIVE_CPQ'
      });
    } else {
      orderMap.set(key, liveOrder);
    }
  });

  const mergedOrders = Array.from(orderMap.values()).map((o, index) => ({
    ...o,
    srNo: index + 1
  }));

  const activeQuotations = mergedQuotations.filter(q => !isHoldStatus(q.statusCurrent) && !isClosedLostStatus(q.statusCurrent));
  const holdQuotations = mergedQuotations.filter(q => isHoldStatus(q.statusCurrent));
  const closedQuotations = mergedQuotations.filter(q => isClosedLostStatus(q.statusCurrent));

  const totalQuotationsValue = activeQuotations.reduce((acc, q) => acc + (Number(q.value) || 0), 0);
  const expectedPoValue = activeQuotations.reduce((acc, q) => acc + (Number(q.expectedPoValue) || 0), 0);
  const holdQuotationsValue = holdQuotations.reduce((acc, q) => acc + (Number(q.value) || 0), 0);
  const holdExpectedPoValue = holdQuotations.reduce((acc, q) => acc + (Number(q.expectedPoValue) || 0), 0);
  const closedQuotationsValue = closedQuotations.reduce((acc, q) => acc + (Number(q.value) || 0), 0);
  const closedExpectedPoValue = closedQuotations.reduce((acc, q) => acc + (Number(q.expectedPoValue) || 0), 0);
  const totalOrdersValue = mergedOrders.reduce((acc, o) => acc + (Number(o.poAmount) || 0), 0);

  return {
    summary: {
      totalQuotationsValue,
      expectedPoValue,
      totalOrdersValue,
      quotationsCount: activeQuotations.length,
      holdQuotationsCount: holdQuotations.length,
      holdQuotationsValue,
      holdExpectedPoValue,
      closedQuotationsCount: closedQuotations.length,
      closedQuotationsValue,
      closedExpectedPoValue,
      ordersCount: mergedOrders.length,
      dispatchedOrdersCount: dispatchedOrdersList.length,
      asOnDate: formatTodayDdMmYyyy(),
      liveDbQuotationsCount: activeQuotations.filter(q => q.source === 'LIVE_CPQ').length,
      liveDbOrdersCount: mergedOrders.filter(o => o.source === 'LIVE_CPQ').length
    },
    quotations: mergedQuotations,
    orders: mergedOrders,
    dispatchedOrders: dispatchedOrdersList
  };
}

// GET Keyline Pipeline & Management Review Data (Friday Review Report)
router.get('/keyline', async (_req: Request, res: Response) => {
  try {
    const data = await buildMergedKeylineData();
    return res.json({
      success: true,
      ...data
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Formatted Key Quotations / Hold / Closed-Lost Quotations / Orders PDF
router.get('/keyline/pdf', async (req: Request, res: Response) => {
  try {
    const data = await buildMergedKeylineData();
    const rawTab = String(req.query.tab || 'QUOTES').toUpperCase();
    const tab: KeylinePdfTab = rawTab === 'HOLD'
      ? 'HOLD'
      : rawTab === 'CLOSED'
        ? 'CLOSED'
        : rawTab === 'ORDERS'
          ? 'ORDERS'
          : 'QUOTES';
    const salesRep = String(req.query.salesRep || 'ALL').trim();
    const statusFilter = String(req.query.status || 'ALL').trim();
    const sourceFilter = String(req.query.source || 'ALL').trim();
    const search = String(req.query.search || '').trim();
    const ordersViewMode = String(req.query.ordersViewMode || 'ACTIVE').toUpperCase() === 'DISPATCHED' ? 'DISPATCHED' : 'ACTIVE';

    let items: any[] = [];
    if (tab === 'ORDERS') {
      const baseOrders = ordersViewMode === 'DISPATCHED' ? data.dispatchedOrders : data.orders;
      items = (baseOrders || []).filter((o: any) => {
        const sLower = search.toLowerCase();
        const matchesSearch = !sLower ||
          o.customer?.toLowerCase().includes(sLower) ||
          o.poRef?.toLowerCase().includes(sLower) ||
          o.projectNo?.toLowerCase().includes(sLower) ||
          o.equipment?.toLowerCase().includes(sLower) ||
          o.remarks?.toLowerCase().includes(sLower);
        const matchesRep = !salesRep || salesRep === 'ALL' ||
          o.remarks?.toLowerCase().includes(salesRep.toLowerCase()) ||
          o.customer?.toLowerCase().includes(salesRep.toLowerCase());
        return matchesSearch && matchesRep;
      });
    } else {
      items = (data.quotations || []).filter((q: any) => {
        const isClosed = isClosedLostStatus(q.statusCurrent);
        const isHold = isHoldStatus(q.statusCurrent);
        if (tab === 'CLOSED' && !isClosed) return false;
        if (tab === 'HOLD' && !isHold) return false;
        if (tab === 'QUOTES' && (isHold || isClosed)) return false;
        const sLower = search.toLowerCase();
        const matchesSearch = !sLower ||
          q.customerName?.toLowerCase().includes(sLower) ||
          q.product?.toLowerCase().includes(sLower) ||
          q.quotNo?.toLowerCase().includes(sLower) ||
          q.contactPerson?.toLowerCase().includes(sLower) ||
          q.location?.toLowerCase().includes(sLower);
        const matchesRep = !salesRep || salesRep === 'ALL' ||
          String(q.salesPerson || '').toLowerCase().includes(salesRep.toLowerCase());
        const matchesStatus = !statusFilter || statusFilter === 'ALL' ||
          String(q.statusCurrent || '').toLowerCase().includes(statusFilter.toLowerCase());
        const matchesSource = !sourceFilter || sourceFilter === 'ALL' ||
          (sourceFilter === 'LIVE_CPQ' ? q.source === 'LIVE_CPQ' : q.source !== 'LIVE_CPQ');
        return matchesSearch && matchesRep && matchesStatus && matchesSource;
      });
    }

    const updatedDateLabel = formatTodayDdMmYyyy();
    const pdfBuffer = await generateKeylineReportPdf({
      tab,
      salesRep,
      statusFilter,
      sourceFilter,
      search,
      ordersViewMode,
      items,
      updatedDateLabel
    });

    const repSlug = (!salesRep || salesRep === 'ALL' ? 'All_Reps' : salesRep.replace(/[^a-zA-Z0-9]+/g, '_')).replace(/^_+|_+$/g, '');
    const prefix = tab === 'HOLD'
      ? 'Aguatech_Hold_Quotations'
      : tab === 'CLOSED'
        ? 'Aguatech_Closed_Lost_Quotations'
        : tab === 'ORDERS'
          ? 'Aguatech_Customer_Orders'
          : 'Aguatech_Key_Quotations_Expected_PO';
    const filename = `${prefix}_${repSlug}_${updatedDateLabel}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(pdfBuffer);
  } catch (err: any) {
    console.error('[Keyline PDF] Error generating report PDF:', err);
    return res.status(500).json({ error: err.message });
  }
});

// POST Add New Keyline Opportunity (Quick add or link from Live FlowERP CPQ)
router.post('/keyline/opportunity', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const {
      salesPerson,
      customerName,
      location,
      state,
      product,
      qty,
      rate,
      value,
      expectedPoValue,
      contactPerson,
      contactNo,
      mailId,
      statusCurrent,
      poExpectedBy,
      remarks,
      quotationNumber
    } = req.body;

    if (!customerName || !product) {
      return res.status(400).json({ error: 'Customer Name and Product are required.' });
    }

    const calculatedValue = Number(value) || (Number(qty || 1) * Number(rate || 0));
    const targetExpectedPo = Number(expectedPoValue) || calculatedValue;
    const quotNo = quotationNumber?.trim() || `Q-AEPL-26-${String(keylineQuotationsList.length + 101).padStart(3, '0')}`;

    // If matching DB quotation exists, merge specs safely without wiping emailThread/lastDispatch JSON
    const altQuotNo = quotNo.includes('/') ? quotNo.replace(/\//g, '-') : quotNo.replace(/-/g, '/');
    const dbQ = await prisma.quotation.findFirst({
      where: {
        OR: [
          { quotationNumber: { equals: quotNo } },
          { quotationNumber: { equals: altQuotNo } }
        ]
      }
    });

    const resolvedDefaultPoBy = computeDefaultExpectedPoDate(dbQ?.createdAt);
    if (dbQ) {
      const mergedSpecs = mergeQuotationSpecNotes(dbQ.specificationsNotes, {
        salesPerson: salesPerson || 'AVP',
        expectedPoValue: targetExpectedPo,
        poExpectedBy: poExpectedBy || resolvedDefaultPoBy,
        statusCurrent: statusCurrent || 'Under Discussion',
        remarks: remarks || ''
      });

      await prisma.quotation.update({
        where: { id: dbQ.id },
        data: { specificationsNotes: mergedSpecs }
      });
    }

    const quotDateStr = new Date().toISOString().slice(0, 10);
    const newOpportunity: KeylineQuotation = {
      srNo: keylineQuotationsList.length + 1,
      salesPerson: salesPerson || 'AVP',
      customerName,
      location: location || 'Pune',
      state: state || 'Maharashtra',
      quotNo,
      quotDate: quotDateStr,
      product,
      qty: Number(qty) || 1,
      rate: Number(rate) || (calculatedValue / (Number(qty) || 1)),
      value: calculatedValue,
      expectedPoValue: targetExpectedPo,
      contactPerson: contactPerson || customerName,
      contactNo: contactNo || '',
      mailId: mailId || '',
      statusPrev: 'New Opportunity',
      statusCurrent: statusCurrent || 'Under Discussion',
      poExpectedBy: poExpectedBy || computeDefaultExpectedPoDate(quotDateStr),
      remarks: remarks || 'Added to Executive Keyline Review',
      meetingDate: ''
    };

    // Remove from excluded list if re-added
    for (const k of getQuoteAltKeys(quotNo)) {
      excludedQuotations.delete(k);
    }

    const existingIdx = keylineQuotationsList.findIndex(
      q => getQuoteAltKeys(q.quotNo).some(k => getQuoteAltKeys(quotNo).includes(k))
    );
    if (existingIdx >= 0) {
      keylineQuotationsList[existingIdx] = newOpportunity;
    } else {
      keylineQuotationsList.unshift(newOpportunity);
    }

    await saveKeylineStore();

    return res.status(201).json({
      success: true,
      message: 'New Opportunity added successfully to Friday Review pipeline.',
      opportunity: newOpportunity
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

async function handleUpdateKeylineOpportunity(req: Request, res: Response) {
  try {
    await ensureKeylineStoreLoaded();
    const rawQuotNo = String(req.params.quotNo || req.body.quotNo || req.query.quotNo || '').trim();
    if (!rawQuotNo) {
      return res.status(400).json({ error: 'Quotation number (quotNo) is required.' });
    }
    const decodedQuotNo = decodeURIComponent(rawQuotNo).trim();
    const altKeys = getQuoteAltKeys(decodedQuotNo);
    const { statusCurrent, poExpectedBy, remarks, expectedPoValue, value, salesPerson } = req.body;

    let item = keylineQuotationsList.find(q => getQuoteAltKeys(q.quotNo).some(k => altKeys.includes(k)));

    const dbQ = await prisma.quotation.findFirst({
      where: {
        OR: [
          { quotationNumber: { equals: decodedQuotNo } },
          ...altKeys.map(k => ({ quotationNumber: { equals: k } }))
        ]
      },
      include: { items: true, customer: true, lead: true }
    });

    if (!item && !dbQ) {
      return res.status(404).json({ error: `Quotation ${decodedQuotNo} not found.` });
    }

    if (item) {
      if (statusCurrent !== undefined) {
        item.statusPrev = item.statusCurrent;
        item.statusCurrent = statusCurrent;
      }
      if (poExpectedBy !== undefined) item.poExpectedBy = poExpectedBy;
      if (remarks !== undefined) item.remarks = remarks;
      if (expectedPoValue !== undefined) item.expectedPoValue = Number(expectedPoValue);
      if (value !== undefined) item.value = Number(value);
      if (salesPerson !== undefined) item.salesPerson = salesPerson;
    }

    // Persist changes directly back into prisma.quotation cleanly without losing JSON metadata
    if (dbQ) {
      const rep = salesPerson || (item ? item.salesPerson : 'Sales Team');
      const poVal = expectedPoValue !== undefined ? Number(expectedPoValue) : (item ? item.expectedPoValue : dbQ.subTotal);
      const poDate = poExpectedBy || resolveEffectiveExpectedPoDate(item?.poExpectedBy, dbQ.createdAt);
      const stat = statusCurrent || (item ? item.statusCurrent : 'Under Discussion');
      const cleanRem = remarks !== undefined ? remarks : (item ? item.remarks : '');

      const mergedSpecs = mergeQuotationSpecNotes(dbQ.specificationsNotes, {
        salesPerson: rep,
        expectedPoValue: poVal,
        poExpectedBy: poDate,
        statusCurrent: stat,
        remarks: cleanRem
      });

      await prisma.quotation.update({
        where: { id: dbQ.id },
        data: { specificationsNotes: mergedSpecs }
      });

      if (!item) {
        const qty = dbQ.items?.reduce((s, it) => s + (it.quantity || 1), 0) || 1;
        item = {
          srNo: 0,
          salesPerson: rep,
          customerName: dbQ.customerCompany || dbQ.customerName,
          location: dbQ.customerAddress?.split(',')[0].trim() || 'Pune',
          state: 'Maharashtra',
          quotNo: dbQ.quotationNumber,
          quotDate: dbQ.createdAt.toISOString().slice(0, 10),
          product: dbQ.items?.[0]?.description?.split('(')[0]?.trim() || 'Industrial Equipment',
          qty,
          rate: dbQ.subTotal / qty,
          value: value !== undefined ? Number(value) : dbQ.subTotal,
          expectedPoValue: Number(poVal),
          contactPerson: dbQ.customerName,
          contactNo: dbQ.customerPhone || '',
          mailId: dbQ.customerEmail || '',
          statusPrev: stat,
          statusCurrent: stat,
          poExpectedBy: poDate,
          remarks: cleanRem,
          meetingDate: ''
        };
      }
    }

    await saveKeylineStore();

    return res.json({
      success: true,
      message: 'Opportunity updated successfully and saved permanently.',
      opportunity: item
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

// PUT Update Keyline Opportunity (body/query safe for slash quotNos AND :quotNo param compatible)
router.put('/keyline/opportunity', handleUpdateKeylineOpportunity);
router.put('/keyline/opportunity/:quotNo', handleUpdateKeylineOpportunity);

async function handleDeleteKeylineOpportunity(req: Request, res: Response) {
  try {
    await ensureKeylineStoreLoaded();
    const rawQuotNo = String(req.params.quotNo || req.body?.quotNo || req.query?.quotNo || '').trim();
    if (!rawQuotNo) {
      return res.status(400).json({ error: 'Quotation number (quotNo) is required.' });
    }
    const decodedQuotNo = decodeURIComponent(rawQuotNo).trim();
    const altKeys = getQuoteAltKeys(decodedQuotNo);

    for (const k of altKeys) {
      excludedQuotations.add(k);
    }

    keylineQuotationsList = keylineQuotationsList.filter(
      q => !getQuoteAltKeys(q.quotNo).some(k => altKeys.includes(k))
    );

    await saveKeylineStore();

    return res.json({
      success: true,
      message: `Quotation ${decodedQuotNo} removed from Key Quotations list.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

// DELETE Exclude/Remove Opportunity from Key Quotations list
router.delete('/keyline/opportunity', handleDeleteKeylineOpportunity);
router.delete('/keyline/opportunity/:quotNo', handleDeleteKeylineOpportunity);

// POST Mark Opportunity as "PO Received" -> Remove from Key List & optionally add into Customer Order Status
router.post('/keyline/opportunity/po-received', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const {
      quotNo,
      moveToOrders = true,
      poRef,
      poDate,
      salesPerson,
      projectNo,
      poAmount,
      qty,
      equipment,
      deliveryDate,
      mfg = 'A',
      orderStatus = 'Under MFG',
      remarks
    } = req.body;

    if (!quotNo || !String(quotNo).trim()) {
      return res.status(400).json({ error: 'quotNo is required.' });
    }

    const decodedQuotNo = String(quotNo).trim();
    const altKeys = getQuoteAltKeys(decodedQuotNo);

    const existingOpp = keylineQuotationsList.find(q =>
      getQuoteAltKeys(q.quotNo).some(k => altKeys.includes(k))
    );

    const dbQ = await prisma.quotation.findFirst({
      where: {
        OR: [
          { quotationNumber: { equals: decodedQuotNo } },
          ...altKeys.map(k => ({ quotationNumber: { equals: k } }))
        ]
      },
      include: {
        items: true,
        customer: true,
        lead: {
          select: {
            assignedTo: true,
            assignedUser: { select: { name: true } }
          }
        }
      }
    });

    // Exclude from Key Quotations pipeline
    for (const k of altKeys) {
      excludedQuotations.add(k);
    }
    keylineQuotationsList = keylineQuotationsList.filter(
      q => !getQuoteAltKeys(q.quotNo).some(k => altKeys.includes(k))
    );

    // Sync live CPQ quotation to ACCEPTED
    if (dbQ) {
      const mergedSpecs = mergeQuotationSpecNotes(dbQ.specificationsNotes, {
        statusCurrent: 'PO Received',
        remarks: remarks || `PO Received (${poRef || decodedQuotNo}) — moved out of Key Pipeline`
      });
      await prisma.quotation.update({
        where: { id: dbQ.id },
        data: {
          status: 'ACCEPTED',
          specificationsNotes: mergedSpecs
        }
      });
    }

    let createdOrder: CustomerOrderStatus | null = null;
    if (moveToOrders) {
      const resolvedPoRef = (poRef || '').trim() || `PO-${decodedQuotNo}`;
      const resolvedPoDate = (poDate || '').trim() || new Date().toISOString().slice(0, 10);
      const resolvedCustomer = existingOpp?.customerName || dbQ?.customerCompany || dbQ?.customerName || 'Customer';
      const resolvedEquipment = equipment || existingOpp?.product || dbQ?.items?.[0]?.description?.split('(')[0]?.trim() || 'Industrial Equipment';
      const resolvedQty = Number(qty) || existingOpp?.qty || dbQ?.items?.reduce((s, it) => s + (it.quantity || 1), 0) || 1;
      const resolvedAmt = Number(poAmount) || existingOpp?.expectedPoValue || existingOpp?.value || dbQ?.subTotal || 0;
      const resolvedUnitPrice = resolvedQty > 0 ? Math.round(resolvedAmt / resolvedQty) : resolvedAmt;

      let resolvedRep = (salesPerson || existingOpp?.salesPerson || '').trim();
      if (!resolvedRep && dbQ?.specificationsNotes) {
        try {
          const parsedMeta = JSON.parse(dbQ.specificationsNotes);
          if (parsedMeta?.salesPerson) resolvedRep = String(parsedMeta.salesPerson).trim();
          else if (parsedMeta?.createdByName) resolvedRep = String(parsedMeta.createdByName).trim();
        } catch { }
      }
      if (!resolvedRep && dbQ?.lead?.assignedUser?.name) {
        resolvedRep = dbQ.lead.assignedUser.name.trim();
      } else if (!resolvedRep && dbQ?.lead?.assignedTo && dbQ.lead.assignedTo !== 'Sales Engineering Team') {
        resolvedRep = dbQ.lead.assignedTo.trim();
      }

      createdOrder = {
        srNo: 1,
        salesPerson: resolvedRep || 'Sales Team',
        customer: resolvedCustomer,
        poRef: resolvedPoRef,
        poDate: resolvedPoDate,
        projectNo: (projectNo || '').trim() || undefined,
        poAmount: resolvedAmt,
        unitPrice: resolvedUnitPrice,
        qty: resolvedQty,
        equipment: resolvedEquipment,
        deliveryDate: (deliveryDate || '').trim() || 'As Per Schedule',
        mfg: (mfg || 'A').trim(),
        status: orderStatus || 'Under MFG',
        remarks: (remarks || '').trim() || `Converted from Key Quote ${decodedQuotNo}`
      };

      const linkedDbOrder = await findLinkedSalesOrder({ poRef: resolvedPoRef, projectNo: createdOrder.projectNo });
      if (linkedDbOrder) {
        const instMeta = parseOrderInstructionsJson(linkedDbOrder.specialInstructions);
        instMeta.salesPerson = createdOrder.salesPerson;
        instMeta.poDate = resolvedPoDate;
        instMeta.unitPrice = resolvedUnitPrice;
        await prisma.salesOrder.update({
          where: { id: linkedDbOrder.id },
          data: {
            customerPoDate: new Date(resolvedPoDate),
            specialInstructions: JSON.stringify(instMeta)
          }
        }).catch(() => { });
        (createdOrder as any).dbId = linkedDbOrder.id;
      }

      for (const ok of getOrderKeys(createdOrder)) {
        excludedOrders.delete(ok);
      }

      const existingOrdIdx = customerOrdersList.findIndex(o =>
        normalizeRefKey(o.poRef) === normalizeRefKey(resolvedPoRef)
      );
      if (existingOrdIdx >= 0) {
        customerOrdersList[existingOrdIdx] = createdOrder;
      } else {
        customerOrdersList.unshift(createdOrder);
      }
    }

    await saveKeylineStore();

    return res.json({
      success: true,
      removedQuotNo: decodedQuotNo,
      createdOrder,
      message: moveToOrders
        ? `PO Received recorded for ${decodedQuotNo}: removed from Key List and added to Customer Order Status.`
        : `PO Received recorded for ${decodedQuotNo}: removed from Key List.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper to archive & remove a Customer Order when Material Dispatched / Closed
async function closeOrderAsDispatched(params: {
  orderKey?: string;
  poRef?: string;
  projectNo?: string;
  dbId?: string;
  customer?: string;
  markDispatched?: boolean;
  dispatchDate?: string;
  dispatchRemarks?: string;
  orderSnapshot?: any;
  erpInvoice?: ErpInvoiceDispatchPayload;
}) {
  const { orderKey, poRef, projectNo, dbId, customer, markDispatched = true, dispatchDate, dispatchNotes, orderSnapshot, erpInvoice } = {
    ...params,
    dispatchNotes: params.dispatchRemarks
  };
  const lookupKeys = Array.from(
    new Set([
      ...(orderKey && !GENERIC_ORDER_REFS.has(normalizeRefKey(orderKey)) ? [normalizeRefKey(orderKey)] : []),
      ...getOrderKeys({
        poRef: poRef || orderSnapshot?.poRef,
        projectNo: projectNo || orderSnapshot?.projectNo,
        dbId: dbId || orderSnapshot?.dbId,
        customer: customer || orderSnapshot?.customer
      })
    ].filter(Boolean))
  );

  const matchIdx = customerOrdersList.findIndex(o =>
    getOrderKeys(o).some(k => lookupKeys.includes(k))
  );

  const existing = matchIdx >= 0 ? customerOrdersList[matchIdx] : orderSnapshot;
  if (matchIdx >= 0) {
    customerOrdersList.splice(matchIdx, 1);
  }

  for (const k of lookupKeys) {
    excludedOrders.add(k);
  }
  if (existing) {
    for (const k of getOrderKeys(existing)) {
      excludedOrders.add(k);
    }
  }

  // Sync live SalesOrder in DB if present
  const linkedDbOrder = await findLinkedSalesOrder({
    dbId: dbId || (existing as any)?.dbId,
    poRef: poRef || (existing as any)?.poRef,
    projectNo: projectNo || (existing as any)?.projectNo
  });
  if (linkedDbOrder) {
    excludedOrders.add(normalizeRefKey(linkedDbOrder.id));
    excludedOrders.add(normalizeRefKey(linkedDbOrder.orderNumber));
    const instMeta = parseOrderInstructionsJson(linkedDbOrder.specialInstructions);
    const totalQty = Number(instMeta.totalQty || (existing as any)?.qty) || 1;
    instMeta.totalQty = totalQty;
    instMeta.dispatchedQty = totalQty;
    instMeta.misRemarks = dispatchNotes || (existing as any)?.remarks || instMeta.misRemarks;
    if (markDispatched !== false) {
      await prisma.salesOrder.update({
        where: { id: linkedDbOrder.id },
        data: {
          status: 'DISPATCHED',
          specialInstructions: JSON.stringify(instMeta)
        }
      }).catch(() => { });
    }
  }

  let closedRecord: (CustomerOrderStatus & { dispatchedAt?: string; dispatchNotes?: string; [k: string]: any }) | null = null;
  if (existing && markDispatched !== false) {
    const totalQty = Number((existing as any).qty) || 1;
    closedRecord = {
      ...existing,
      ...(erpInvoice?.taxInvoiceNumber ? { taxInvoiceNumber: erpInvoice.taxInvoiceNumber } : {}),
      ...(erpInvoice?.taxInvoiceDate ? { taxInvoiceDate: erpInvoice.taxInvoiceDate } : {}),
      ...(erpInvoice?.challanNumber ? { challanNumber: erpInvoice.challanNumber } : {}),
      ...(erpInvoice?.transporterName ? { transporterName: erpInvoice.transporterName } : {}),
      ...(erpInvoice?.transporterId ? { transporterId: erpInvoice.transporterId } : {}),
      ...(erpInvoice?.vehicleNumber ? { vehicleNumber: erpInvoice.vehicleNumber } : {}),
      ...(erpInvoice?.lrNumber ? { lrNumber: erpInvoice.lrNumber } : {}),
      ...(erpInvoice?.eWayBillNumber ? { eWayBillNumber: erpInvoice.eWayBillNumber } : {}),
      ...(erpInvoice?.eWayBillDate ? { eWayBillDate: erpInvoice.eWayBillDate } : {}),
      ...(erpInvoice?.customerGst ? { customerGst: erpInvoice.customerGst } : {}),
      ...(erpInvoice?.billingAddress ? { billingAddress: erpInvoice.billingAddress } : {}),
      ...(erpInvoice?.shippingAddress ? { shippingAddress: erpInvoice.shippingAddress } : {}),
      ...(erpInvoice?.paymentTerms ? { paymentTerms: erpInvoice.paymentTerms } : {}),
      ...(erpInvoice?.paymentStatus ? { paymentStatus: erpInvoice.paymentStatus } : {}),
      ...(erpInvoice?.advanceReceived !== undefined ? { advanceReceived: erpInvoice.advanceReceived } : {}),
      ...(erpInvoice?.balanceAmount !== undefined ? { balanceAmount: erpInvoice.balanceAmount } : {}),
      ...(erpInvoice?.pfCharges !== undefined ? { pfCharges: erpInvoice.pfCharges } : {}),
      ...(erpInvoice?.discountAmount !== undefined ? { discountAmount: erpInvoice.discountAmount } : {}),
      ...(erpInvoice?.irnNumber ? { irnNumber: erpInvoice.irnNumber } : {}),
      ...(erpInvoice?.ackNumber ? { ackNumber: erpInvoice.ackNumber } : {}),
      ...(erpInvoice?.ackDate ? { ackDate: erpInvoice.ackDate } : {}),
      ...(erpInvoice?.otherReferences ? { otherReferences: erpInvoice.otherReferences } : {}),
      status: 'Material Dispatched',
      dispatchedQty: totalQty,
      remainingQty: 0,
      remarks: dispatchNotes || existing.remarks || 'Material dispatched & order closed',
      dispatchedAt: dispatchDate || new Date().toISOString().slice(0, 10),
      dispatchNotes: dispatchNotes || 'Material Dispatched — Closed from In-Progress List'
    } as any;

    if (erpInvoice) {
      const syncedInv = await syncKeylineOrderInvoiceToSalesOperations(closedRecord, { ...erpInvoice, isDispatch: true });
      if (syncedInv) {
        closedRecord!.dbId = syncedInv.salesOrderId;
        closedRecord!.taxInvoiceNumber = syncedInv.invoiceNumber || closedRecord!.taxInvoiceNumber;
        if (syncedInv.challanNumber) closedRecord!.challanNumber = syncedInv.challanNumber;
        closedRecord!.advanceReceived = syncedInv.advanceReceived;
        closedRecord!.balanceAmount = syncedInv.balanceAmount;
        excludedOrders.add(normalizeRefKey(syncedInv.salesOrderId));
      }
    }

    const closedKeys = getOrderKeys(closedRecord as any);
    dispatchedOrdersList = dispatchedOrdersList.filter(d => !getOrderKeys(d).some(k => closedKeys.includes(k)));
    dispatchedOrdersList.unshift(closedRecord as any);
  }

  await saveKeylineStore();
  return closedRecord;
}

// Helper to record Partly Dispatched lot while keeping remaining quantity active in BOTH MIS & Sales Orders
async function recordPartialOrderDispatch(params: {
  orderKey?: string;
  poRef?: string;
  projectNo?: string;
  dbId?: string;
  customer?: string;
  dispatchQty?: number;
  dispatchDate?: string;
  invoiceOrDcRef?: string;
  dispatchRemarks?: string;
  orderSnapshot?: any;
  erpInvoice?: ErpInvoiceDispatchPayload;
}) {
  const { orderKey, poRef, projectNo, dbId, customer, dispatchDate, invoiceOrDcRef, dispatchRemarks, orderSnapshot, erpInvoice } = params;
  const lookupKeys = Array.from(
    new Set([
      ...(orderKey && !GENERIC_ORDER_REFS.has(normalizeRefKey(orderKey)) ? [normalizeRefKey(orderKey)] : []),
      ...getOrderKeys({
        poRef: poRef || orderSnapshot?.poRef,
        projectNo: projectNo || orderSnapshot?.projectNo,
        dbId: dbId || orderSnapshot?.dbId,
        customer: customer || orderSnapshot?.customer
      })
    ].filter(Boolean))
  );

  const matchIdx = customerOrdersList.findIndex(o => getOrderKeys(o).some(k => lookupKeys.includes(k)));
  const baseOrder: any = matchIdx >= 0
    ? { ...customerOrdersList[matchIdx] }
    : { ...(orderSnapshot || {}), srNo: customerOrdersList.length + 1 };

  const totalQty = Math.max(1, Number(baseOrder.qty) || 1);
  const prevDispatched = Math.max(0, Number(baseOrder.dispatchedQty) || 0);
  const lotQty = Math.max(1, Number(params.dispatchQty) || 1);
  const newDispatchedQty = Math.min(totalQty, prevDispatched + lotQty);
  const remainingQty = Math.max(0, totalQty - newDispatchedQty);

  const lotEntry = {
    date: dispatchDate || new Date().toISOString().slice(0, 10),
    qty: lotQty,
    ref: (invoiceOrDcRef || '').trim(),
    remarks: (dispatchRemarks || '').trim()
  };

  const history = Array.isArray(baseOrder.partialDispatches) ? [...baseOrder.partialDispatches] : [];
  history.push(lotEntry);

  const summaryRemark = dispatchRemarks?.trim()
    || `Partly Dispatched: ${newDispatchedQty}/${totalQty} units dispatched (${remainingQty} pending)${lotEntry.ref ? ` · Ref: ${lotEntry.ref}` : ''}`;

  if (remainingQty <= 0) {
    const closed = await closeOrderAsDispatched({
      orderKey,
      poRef: baseOrder.poRef || poRef,
      projectNo: baseOrder.projectNo || projectNo,
      dbId: baseOrder.dbId || dbId,
      customer: baseOrder.customer || customer,
      markDispatched: true,
      dispatchDate: lotEntry.date,
      dispatchRemarks: summaryRemark,
      orderSnapshot: { ...baseOrder, dispatchedQty: totalQty, remainingQty: 0, partialDispatches: history },
      erpInvoice
    });
    return { closed: true, order: closed, remainingQty: 0 };
  }

  const updatedOrder: any = {
    ...baseOrder,
    ...(erpInvoice?.taxInvoiceNumber ? { taxInvoiceNumber: erpInvoice.taxInvoiceNumber } : {}),
    ...(erpInvoice?.taxInvoiceDate ? { taxInvoiceDate: erpInvoice.taxInvoiceDate } : {}),
    ...(erpInvoice?.challanNumber ? { challanNumber: erpInvoice.challanNumber } : {}),
    ...(erpInvoice?.transporterName ? { transporterName: erpInvoice.transporterName } : {}),
    ...(erpInvoice?.transporterId ? { transporterId: erpInvoice.transporterId } : {}),
    ...(erpInvoice?.vehicleNumber ? { vehicleNumber: erpInvoice.vehicleNumber } : {}),
    ...(erpInvoice?.lrNumber ? { lrNumber: erpInvoice.lrNumber } : {}),
    ...(erpInvoice?.eWayBillNumber ? { eWayBillNumber: erpInvoice.eWayBillNumber } : {}),
    ...(erpInvoice?.eWayBillDate ? { eWayBillDate: erpInvoice.eWayBillDate } : {}),
    ...(erpInvoice?.customerGst ? { customerGst: erpInvoice.customerGst } : {}),
    ...(erpInvoice?.billingAddress ? { billingAddress: erpInvoice.billingAddress } : {}),
    ...(erpInvoice?.shippingAddress ? { shippingAddress: erpInvoice.shippingAddress } : {}),
    ...(erpInvoice?.paymentTerms ? { paymentTerms: erpInvoice.paymentTerms } : {}),
    ...(erpInvoice?.paymentStatus ? { paymentStatus: erpInvoice.paymentStatus } : {}),
    ...(erpInvoice?.advanceReceived !== undefined ? { advanceReceived: erpInvoice.advanceReceived } : {}),
    ...(erpInvoice?.balanceAmount !== undefined ? { balanceAmount: erpInvoice.balanceAmount } : {}),
    qty: totalQty,
    dispatchedQty: newDispatchedQty,
    remainingQty,
    partialDispatches: history,
    status: 'Partly Dispatched',
    remarks: summaryRemark
  };

  if (erpInvoice) {
    const syncedInv = await syncKeylineOrderInvoiceToSalesOperations(updatedOrder, { ...erpInvoice, isDispatch: true });
    if (syncedInv) {
      updatedOrder.dbId = syncedInv.salesOrderId;
      updatedOrder.taxInvoiceNumber = syncedInv.invoiceNumber || updatedOrder.taxInvoiceNumber;
      if (syncedInv.challanNumber) updatedOrder.challanNumber = syncedInv.challanNumber;
      updatedOrder.advanceReceived = syncedInv.advanceReceived;
      updatedOrder.balanceAmount = syncedInv.balanceAmount;
    }
  }

  if (matchIdx >= 0) {
    customerOrdersList[matchIdx] = updatedOrder;
  } else {
    customerOrdersList.unshift(updatedOrder);
  }

  const linkedDbOrder = await findLinkedSalesOrder({
    dbId: dbId || baseOrder.dbId,
    poRef: baseOrder.poRef || poRef,
    projectNo: baseOrder.projectNo || projectNo
  });
  if (linkedDbOrder) {
    const instMeta = parseOrderInstructionsJson(linkedDbOrder.specialInstructions);
    instMeta.totalQty = totalQty;
    instMeta.dispatchedQty = newDispatchedQty;
    instMeta.partialDispatches = history;
    instMeta.misRemarks = summaryRemark;
    await prisma.salesOrder.update({
      where: { id: linkedDbOrder.id },
      data: {
        status: 'PARTLY_DISPATCHED',
        specialInstructions: JSON.stringify(instMeta)
      }
    }).catch(() => { });
    updatedOrder.dbId = linkedDbOrder.id;
  }

  await saveKeylineStore();
  return { closed: false, order: updatedOrder, remainingQty };
}

// Exported 2-Way Sync Helper: called by orders.ts & quotations.ts so Sales Orders/Invoices and MIS stay 100% synced
export async function syncSalesOrderToKeyline(
  salesOrderId: string,
  opts?: {
    action?: 'UPSERT' | 'DELETE';
    poRefHint?: string;
    orderNumberHint?: string;
    projectNumberHint?: string;
    dispatchDate?: string;
    dispatchNotes?: string;
    invoiceNumber?: string;
    challanNumber?: string;
    isPartialDispatch?: boolean;
    dispatchedQty?: number;
    totalQty?: number;
  }
): Promise<void> {
  try {
    await ensureKeylineStoreLoaded();

    if (opts?.action === 'DELETE') {
      const delKeys = getOrderKeys({
        dbId: salesOrderId,
        poRef: opts.poRefHint || opts.orderNumberHint,
        orderNumber: opts.orderNumberHint,
        projectNo: opts.projectNumberHint
      });
      for (const k of delKeys) excludedOrders.add(k);
      customerOrdersList = customerOrdersList.filter(o => !getOrderKeys(o).some(k => delKeys.includes(k)));
      dispatchedOrdersList = dispatchedOrdersList.filter(d => !getOrderKeys(d).some(k => delKeys.includes(k)));
      await saveKeylineStore();
      return;
    }

    const dbO = await prisma.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: {
        quotation: {
          include: {
            items: true,
            lead: {
              select: {
                assignedTo: true,
                assignedUser: { select: { name: true } }
              }
            }
          }
        },
        invoices: true,
        challans: true
      }
    });
    if (!dbO) return;

    const instMeta = parseOrderInstructionsJson(dbO.specialInstructions);
    const { product, qty } = summarizeQuotationEquipment(dbO.quotation?.items);
    const effectiveQty = Number(opts?.totalQty || instMeta.totalQty || qty) || 1;
    const dispatchedQty = Math.min(effectiveQty, Number(opts?.dispatchedQty ?? instMeta.dispatchedQty) || 0);
    const remainingQty = Math.max(0, effectiveQty - dispatchedQty);
    const partialDispatches = Array.isArray(instMeta.partialDispatches) ? instMeta.partialDispatches : [];
    const resolvedUnitPrice = Number(instMeta.unitPrice) || (effectiveQty > 0 ? Math.round((Number(dbO.totalAmount) || 0) / effectiveQty) : Number(dbO.totalAmount) || 0);

    let resolvedOrderRep = instMeta.salesPerson ? String(instMeta.salesPerson).trim() : '';
    if (!resolvedOrderRep && dbO.quotation?.specificationsNotes) {
      try {
        const qMeta = JSON.parse(dbO.quotation.specificationsNotes);
        if (qMeta?.salesPerson) resolvedOrderRep = String(qMeta.salesPerson).trim();
        else if (qMeta?.createdByName) resolvedOrderRep = String(qMeta.createdByName).trim();
      } catch { }
    }
    if (!resolvedOrderRep && dbO.quotation?.lead?.assignedUser?.name) {
      resolvedOrderRep = dbO.quotation.lead.assignedUser.name.trim();
    } else if (!resolvedOrderRep && dbO.quotation?.lead?.assignedTo && dbO.quotation.lead.assignedTo !== 'Sales Engineering Team') {
      resolvedOrderRep = dbO.quotation.lead.assignedTo.trim();
    }

    // Exclude converted quotation from active Key Quotations if still present
    if (dbO.quotation?.quotationNumber) {
      const qAlt = getQuoteAltKeys(dbO.quotation.quotationNumber);
      for (const k of qAlt) excludedQuotations.add(k);
      keylineQuotationsList = keylineQuotationsList.filter(q => !getQuoteAltKeys(q.quotNo).some(k => qAlt.includes(k)));
    }

    const dbKeys = getOrderKeys({
      dbId: dbO.id,
      poRef: dbO.customerPoNumber || dbO.orderNumber,
      orderNumber: dbO.orderNumber,
      projectNo: dbO.projectNumber,
      customer: dbO.customerCompany || dbO.customerName
    });

    const latestInv = Array.isArray(dbO.invoices) && dbO.invoices.length > 0 ? dbO.invoices[dbO.invoices.length - 1] : undefined;
    const latestDc = Array.isArray(dbO.challans) && dbO.challans.length > 0 ? dbO.challans[dbO.challans.length - 1] : undefined;
    const syncedInvoiceNo = opts?.invoiceNumber || latestInv?.invoiceNumber;
    const syncedChallanNo = opts?.challanNumber || latestDc?.challanNumber;

    if (dbO.status === 'DISPATCHED' || dbO.status === 'COMPLETED' || dbO.status === 'CANCELLED') {
      const existingIdx = customerOrdersList.findIndex(o => getOrderKeys(o).some(k => dbKeys.includes(k)));
      const existingRec = existingIdx >= 0 ? customerOrdersList[existingIdx] : undefined;
      if (existingIdx >= 0) customerOrdersList.splice(existingIdx, 1);
      for (const k of dbKeys) excludedOrders.add(k);

      if (dbO.status !== 'CANCELLED') {
        const closedNote = opts?.dispatchNotes || (syncedInvoiceNo ? `Invoiced (${syncedInvoiceNo}${syncedChallanNo ? ` / DC ${syncedChallanNo}` : ''})` : instMeta.misRemarks || 'Material Dispatched via Sales Operations');
        const closedObj: any = {
          ...(existingRec || {}),
          srNo: 1,
          dbId: dbO.id,
          customer: dbO.customerCompany || dbO.customerName,
          poRef: dbO.customerPoNumber || dbO.orderNumber,
          projectNo: dbO.projectNumber || existingRec?.projectNo || undefined,
          poAmount: dbO.totalAmount,
          advanceReceived: dbO.advanceReceived,
          balanceAmount: dbO.balanceAmount,
          paymentTerms: dbO.paymentTerms || (existingRec as any)?.paymentTerms,
          ...(syncedInvoiceNo ? { taxInvoiceNumber: syncedInvoiceNo } : {}),
          ...(syncedChallanNo ? { challanNumber: syncedChallanNo } : {}),
          ...(latestInv?.invoiceDate ? { taxInvoiceDate: new Date(latestInv.invoiceDate).toISOString().slice(0, 10) } : {}),
          ...(latestInv?.transporterName ? { transporterName: latestInv.transporterName } : {}),
          ...(latestInv?.vehicleNumber ? { vehicleNumber: latestInv.vehicleNumber } : {}),
          ...(latestInv?.lrNumber ? { lrNumber: latestInv.lrNumber } : {}),
          ...(latestInv?.eWayBillNumber ? { eWayBillNumber: latestInv.eWayBillNumber } : {}),
          ...(latestInv?.customerGst || instMeta.customerGst ? { customerGst: latestInv?.customerGst || instMeta.customerGst } : {}),
          ...(latestInv?.billingAddress || instMeta.billingAddress ? { billingAddress: latestInv?.billingAddress || instMeta.billingAddress } : {}),
          ...(latestInv?.shippingAddress || instMeta.shippingAddress ? { shippingAddress: latestInv?.shippingAddress || instMeta.shippingAddress } : {}),
          qty: effectiveQty,
          dispatchedQty: effectiveQty,
          remainingQty: 0,
          partialDispatches,
          equipment: existingRec?.equipment || instMeta.equipmentDescription || product,
          deliveryDate: dbO.deliveryTerms || existingRec?.deliveryDate || 'As Per Schedule',
          mfg: existingRec?.mfg || 'A',
          status: 'Material Dispatched',
          remarks: closedNote,
          dispatchedAt: opts?.dispatchDate || new Date().toISOString().slice(0, 10),
          dispatchNotes: closedNote,
          source: 'LIVE_CPQ'
        };
        dispatchedOrdersList = dispatchedOrdersList.filter(d => !getOrderKeys(d).some(k => dbKeys.includes(k)));
        dispatchedOrdersList.unshift(closedObj);
      }
      await saveKeylineStore();
      return;
    }

    // Active / Partly Dispatched / Ready / Under PDI / Hold: keep visible in Active Customer Orders
    for (const k of dbKeys) excludedOrders.delete(k);
    dispatchedOrdersList = dispatchedOrdersList.filter(d => !getOrderKeys(d).some(k => dbKeys.includes(k)));

    const matchIdx = customerOrdersList.findIndex(o => getOrderKeys(o).some(k => dbKeys.includes(k)));
    const existing = matchIdx >= 0 ? customerOrdersList[matchIdx] : undefined;
    const syncedOrder: any = {
      ...(existing || {}),
      srNo: existing?.srNo || 1,
      dbId: dbO.id,
      salesPerson: existing?.salesPerson || resolvedOrderRep || 'Sales Team',
      customer: dbO.customerCompany || dbO.customerName,
      poRef: dbO.customerPoNumber || dbO.orderNumber,
      poDate: dbO.customerPoDate ? new Date(dbO.customerPoDate).toISOString().slice(0, 10) : (existing?.poDate || instMeta.poDate || undefined),
      projectNo: dbO.projectNumber || existing?.projectNo || undefined,
      poAmount: dbO.totalAmount,
      advanceReceived: dbO.advanceReceived,
      balanceAmount: dbO.balanceAmount,
      paymentTerms: dbO.paymentTerms || (existing as any)?.paymentTerms,
      ...(syncedInvoiceNo ? { taxInvoiceNumber: syncedInvoiceNo } : {}),
      ...(syncedChallanNo ? { challanNumber: syncedChallanNo } : {}),
      ...(latestInv?.invoiceDate ? { taxInvoiceDate: new Date(latestInv.invoiceDate).toISOString().slice(0, 10) } : {}),
      ...(latestInv?.transporterName ? { transporterName: latestInv.transporterName } : {}),
      ...(latestInv?.vehicleNumber ? { vehicleNumber: latestInv.vehicleNumber } : {}),
      ...(latestInv?.lrNumber ? { lrNumber: latestInv.lrNumber } : {}),
      ...(latestInv?.eWayBillNumber ? { eWayBillNumber: latestInv.eWayBillNumber } : {}),
      ...(latestInv?.customerGst || instMeta.customerGst ? { customerGst: latestInv?.customerGst || instMeta.customerGst } : {}),
      ...(latestInv?.billingAddress || instMeta.billingAddress ? { billingAddress: latestInv?.billingAddress || instMeta.billingAddress } : {}),
      ...(latestInv?.shippingAddress || instMeta.shippingAddress ? { shippingAddress: latestInv?.shippingAddress || instMeta.shippingAddress } : {}),
      unitPrice: resolvedUnitPrice,
      qty: effectiveQty,
      dispatchedQty,
      remainingQty,
      partialDispatches,
      equipment: existing?.equipment || instMeta.equipmentDescription || product,
      deliveryDate: dbO.deliveryTerms || existing?.deliveryDate || 'As Per Schedule',
      mfg: existing?.mfg || 'A',
      status: mapDbOrderStatusToMis(dbO.status),
      remarks: opts?.dispatchNotes || instMeta.misRemarks || instMeta.notes || existing?.remarks || `Live Sales Order (${dbO.orderNumber})`,
      source: 'LIVE_CPQ'
    };

    if (matchIdx >= 0) {
      customerOrdersList[matchIdx] = syncedOrder;
    } else {
      customerOrdersList.unshift(syncedOrder);
    }

    await saveKeylineStore();
  } catch (err: any) {
    console.warn('[Keyline Sync] Non-fatal sync warning:', err?.message);
  }
}

// POST Add New Customer Order Status entry
router.post('/keyline/order', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const { customer, poRef, poDate, salesPerson, projectNo, poAmount, qty, equipment, deliveryDate, mfg, status, remarks } = req.body;
    if (!customer || !poRef || !equipment) {
      return res.status(400).json({ error: 'Customer, P.O. Ref, and Equipment Description are required.' });
    }

    const totalAmt = Number(poAmount) || 0;
    const totalQty = Number(qty) || 1;
    const newOrder: CustomerOrderStatus = {
      srNo: 1,
      salesPerson: salesPerson ? String(salesPerson).trim() : 'Sales Team',
      customer: String(customer).trim(),
      poRef: String(poRef).trim(),
      poDate: poDate ? String(poDate).trim() : new Date().toISOString().slice(0, 10),
      projectNo: projectNo ? String(projectNo).trim() : undefined,
      poAmount: totalAmt,
      unitPrice: totalQty > 0 ? Math.round(totalAmt / totalQty) : totalAmt,
      qty: totalQty,
      equipment: String(equipment).trim(),
      deliveryDate: deliveryDate ? String(deliveryDate).trim() : 'As Per Schedule',
      mfg: (mfg || 'A').trim(),
      status: (status || 'Under MFG').trim(),
      remarks: (remarks || '').trim()
    };

    for (const k of getOrderKeys(newOrder)) {
      excludedOrders.delete(k);
    }

    const idx = customerOrdersList.findIndex(o => normalizeRefKey(o.poRef) === normalizeRefKey(newOrder.poRef));
    if (idx >= 0) {
      customerOrdersList[idx] = newOrder;
    } else {
      customerOrdersList.unshift(newOrder);
    }

    await saveKeylineStore();
    return res.status(201).json({
      success: true,
      order: newOrder,
      message: `Order ${newOrder.poRef} added to Customer Order Status.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT Update Customer Order Status (progress, delivery date, PO Ref, MFG, remarks — or close if Dispatched)
router.put('/keyline/order', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const {
      originalKey,
      dbId,
      customer,
      poRef,
      poDate,
      salesPerson,
      projectNo,
      poAmount,
      unitPrice,
      qty,
      dispatchedQty,
      equipment,
      deliveryDate,
      mfg,
      status,
      remarks,
      closeOrder,
      dispatchMode,
      dispatchQty,
      invoiceOrDcRef,
      dispatchDate,
      dispatchRemarks,
      dispatchedAt,
      isDispatchedRecord
    } = req.body;

    const originalStr = String(originalKey || '').trim();
    const compositeParts = originalStr.includes('::') ? originalStr.split('::') : [];
    const compPoNorm = compositeParts[0] ? normalizeRefKey(compositeParts[0]) : '';
    const compCustNorm = compositeParts[1] ? normalizeRefKey(compositeParts[1]) : '';

    const lookupKeys = Array.from(
      new Set([
        ...(originalKey && !originalStr.includes('::') && !GENERIC_ORDER_REFS.has(normalizeRefKey(originalKey)) ? [normalizeRefKey(originalKey)] : []),
        ...(compPoNorm && compCustNorm ? [`PO:${compPoNorm}::${compCustNorm}`] : []),
        ...(compPoNorm && isSpecificOrderRef(compPoNorm) ? [compPoNorm] : []),
        ...getOrderKeys({ poRef, projectNo, dbId, customer })
      ].filter(Boolean))
    );
    if (lookupKeys.length === 0) {
      return res.status(400).json({ error: 'Order identifier (poRef + customer / projectNo / dbId) is required.' });
    }

    if (dispatchMode === 'PARTIAL' && Number(dispatchQty) > 0) {
      const idx = customerOrdersList.findIndex(o => getOrderKeys(o).some(k => lookupKeys.includes(k)));
      const partialRes = await recordPartialOrderDispatch({
        orderKey: originalKey,
        poRef: poRef || (idx >= 0 ? customerOrdersList[idx].poRef : undefined),
        projectNo: projectNo || (idx >= 0 ? customerOrdersList[idx].projectNo : undefined),
        dbId,
        customer: customer || (idx >= 0 ? customerOrdersList[idx].customer : undefined),
        dispatchQty: Number(dispatchQty),
        dispatchDate,
        invoiceOrDcRef,
        dispatchRemarks: dispatchRemarks || remarks,
        orderSnapshot: idx >= 0 ? customerOrdersList[idx] : { customer, poRef, projectNo, poAmount, qty, equipment, deliveryDate, mfg },
        erpInvoice: extractErpInvoiceFields(req.body, true)
      });
      return res.json({
        success: true,
        closed: partialRes.closed,
        partial: !partialRes.closed,
        order: partialRes.order,
        closedOrder: partialRes.closed ? partialRes.order : undefined,
        message: partialRes.closed
          ? 'Final lot dispatched — full order quantity completed and moved to Dispatched Archive.'
          : `Partly Dispatched recorded (${partialRes.remainingQty} units still pending). Updated in both MIS & Sales Orders.`
      });
    }

    const isClosingStatus =
      Boolean(closeOrder) ||
      ['DISPATCHED', 'MATERIAL DISPATCHED', 'CLOSED'].includes(normalizeRefKey(status));

    if (isClosingStatus) {
      const idx = customerOrdersList.findIndex(o => getOrderKeys(o).some(k => lookupKeys.includes(k)));
      const snapshot = {
        ...(idx >= 0 ? customerOrdersList[idx] : {}),
        ...(dbId ? { dbId } : {}),
        ...(customer !== undefined ? { customer } : {}),
        ...(poRef !== undefined ? { poRef } : {}),
        ...(poDate !== undefined ? { poDate } : {}),
        ...(salesPerson !== undefined ? { salesPerson } : {}),
        ...(projectNo !== undefined ? { projectNo } : {}),
        ...(poAmount !== undefined ? { poAmount: Number(poAmount) } : {}),
        ...(unitPrice !== undefined ? { unitPrice: Number(unitPrice) } : {}),
        ...(qty !== undefined ? { qty: Number(qty) } : {}),
        ...(equipment !== undefined ? { equipment } : {}),
        ...(deliveryDate !== undefined ? { deliveryDate } : {}),
        ...(mfg !== undefined ? { mfg } : {}),
        remarks: dispatchRemarks || remarks || (idx >= 0 ? customerOrdersList[idx].remarks : '')
      };
      const closedRecord = await closeOrderAsDispatched({
        orderKey: originalKey,
        poRef: poRef || snapshot.poRef,
        projectNo: projectNo || snapshot.projectNo,
        dbId,
        markDispatched: true,
        dispatchDate,
        dispatchRemarks: dispatchRemarks || remarks,
        orderSnapshot: snapshot,
        erpInvoice: extractErpInvoiceFields(req.body, true)
      });
      return res.json({
        success: true,
        closed: true,
        closedOrder: closedRecord,
        message: 'Material Dispatched recorded — order closed and removed from In-Progress list.'
      });
    }

    const erpFields = extractErpInvoiceFields(req.body, false);
    const erpProps: Record<string, any> = {};
    for (const [k, v] of Object.entries(erpFields)) {
      if (k !== 'isDispatch' && k !== 'createTaxInvoice' && k !== 'remarks' && v !== undefined && v !== '') {
        erpProps[k] = v;
      }
    }

    const activeIdx = customerOrdersList.findIndex(o => getOrderKeys(o).some(k => lookupKeys.includes(k)));
    const dispIdx = dispatchedOrdersList.findIndex(o => getOrderKeys(o).some(k => lookupKeys.includes(k)));
    const isDispatchedTarget = (Boolean(isDispatchedRecord) && dispIdx >= 0) || (activeIdx < 0 && dispIdx >= 0);

    let updated: any;
    let movedToActive = false;

    if (isDispatchedTarget && dispIdx >= 0) {
      const existing: any = dispatchedOrdersList[dispIdx];
      const nextTotalQty = qty !== undefined ? Math.max(1, Number(qty) || 1) : (Number(existing.qty) || 1);
      const nextAmt = poAmount !== undefined ? Number(poAmount) : Number(existing.poAmount || 0);
      const nextDispQty = dispatchedQty !== undefined
        ? Math.min(nextTotalQty, Math.max(0, Number(dispatchedQty) || 0))
        : (Number(existing.dispatchedQty) || nextTotalQty);
      const nextStatus = status !== undefined ? status : (existing.status || 'Material Dispatched');
      const wantsReopen =
        status !== undefined &&
        !['MATERIALDISPATCHED', 'DISPATCHED', 'COMPLETED', 'CLOSED'].includes(normalizeRefKey(nextStatus));

      updated = {
        ...existing,
        ...erpProps,
        ...(req.body.taxInvoiceNumber === '' ? { taxInvoiceNumber: undefined } : {}),
        ...(salesPerson !== undefined ? { salesPerson: String(salesPerson).trim() || 'Sales Team' } : {}),
        ...(customer !== undefined ? { customer } : {}),
        ...(poRef !== undefined ? { poRef } : {}),
        ...(poDate !== undefined ? { poDate: poDate || undefined } : {}),
        ...(projectNo !== undefined ? { projectNo: projectNo || undefined } : {}),
        poAmount: nextAmt,
        unitPrice: unitPrice !== undefined ? Number(unitPrice) : (nextTotalQty > 0 ? Math.round(nextAmt / nextTotalQty) : nextAmt),
        qty: nextTotalQty,
        dispatchedQty: wantsReopen ? Math.min(nextTotalQty, nextDispQty) : nextDispQty,
        remainingQty: wantsReopen ? Math.max(0, nextTotalQty - nextDispQty) : 0,
        ...(equipment !== undefined ? { equipment } : {}),
        ...(deliveryDate !== undefined ? { deliveryDate } : {}),
        ...(dispatchedAt !== undefined ? { dispatchedAt } : {}),
        ...(mfg !== undefined ? { mfg } : {}),
        status: nextStatus,
        ...(remarks !== undefined ? { remarks, dispatchNotes: remarks } : {}),
        ...(dispatchRemarks !== undefined ? { dispatchNotes: dispatchRemarks } : {}),
        ...(dbId ? { dbId } : {})
      };

      if (wantsReopen) {
        dispatchedOrdersList.splice(dispIdx, 1);
        delete updated.dispatchedAt;
        customerOrdersList.unshift(updated);
        movedToActive = true;
      } else {
        dispatchedOrdersList[dispIdx] = updated;
      }
    } else if (activeIdx >= 0) {
      const existing: any = customerOrdersList[activeIdx];
      const nextTotalQty = qty !== undefined ? Math.max(1, Number(qty) || 1) : (Number(existing.qty) || 1);
      const nextAmt = poAmount !== undefined ? Number(poAmount) : Number(existing.poAmount || 0);
      const nextDispQty = dispatchedQty !== undefined
        ? Math.min(nextTotalQty, Math.max(0, Number(dispatchedQty) || 0))
        : Math.min(nextTotalQty, Number(existing.dispatchedQty) || 0);
      updated = {
        ...existing,
        ...erpProps,
        ...(req.body.taxInvoiceNumber === '' ? { taxInvoiceNumber: undefined } : {}),
        ...(salesPerson !== undefined ? { salesPerson: String(salesPerson).trim() || 'Sales Team' } : {}),
        ...(customer !== undefined ? { customer } : {}),
        ...(poRef !== undefined ? { poRef } : {}),
        ...(poDate !== undefined ? { poDate: poDate || undefined } : {}),
        ...(projectNo !== undefined ? { projectNo: projectNo || undefined } : {}),
        poAmount: nextAmt,
        unitPrice: unitPrice !== undefined ? Number(unitPrice) : (nextTotalQty > 0 ? Math.round(nextAmt / nextTotalQty) : nextAmt),
        qty: nextTotalQty,
        dispatchedQty: nextDispQty,
        remainingQty: Math.max(0, nextTotalQty - nextDispQty),
        ...(equipment !== undefined ? { equipment } : {}),
        ...(deliveryDate !== undefined ? { deliveryDate } : {}),
        ...(mfg !== undefined ? { mfg } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(remarks !== undefined ? { remarks } : {}),
        ...(dbId ? { dbId } : {})
      };
      customerOrdersList[activeIdx] = updated;
    } else {
      if (!customer || !equipment) {
        return res.status(404).json({
          error: 'Matching order not found for field update — please refresh the list and try again.'
        });
      }
      const nextTotalQty = Math.max(1, Number(qty) || 1);
      const nextAmt = Number(poAmount) || 0;
      const nextDispQty = Math.min(nextTotalQty, Math.max(0, Number(dispatchedQty) || 0));
      updated = {
        srNo: customerOrdersList.length + 1,
        ...(dbId ? { dbId } : {}),
        ...erpProps,
        salesPerson: salesPerson ? String(salesPerson).trim() : 'Sales Team',
        customer: customer || 'Customer',
        poRef: poRef || originalKey || 'PO-REF',
        poDate: poDate || undefined,
        projectNo: projectNo || undefined,
        poAmount: nextAmt,
        unitPrice: unitPrice !== undefined ? Number(unitPrice) : (nextTotalQty > 0 ? Math.round(nextAmt / nextTotalQty) : nextAmt),
        qty: nextTotalQty,
        dispatchedQty: nextDispQty,
        remainingQty: Math.max(0, nextTotalQty - nextDispQty),
        equipment: equipment || 'Industrial Equipment',
        deliveryDate: deliveryDate || 'As Per Schedule',
        mfg: mfg || 'A',
        status: status || 'Under MFG',
        remarks: remarks || ''
      };
      customerOrdersList.unshift(updated);
    }

    // If ERP Tax Invoice details were provided, materialize/update SalesOrder + SalesInvoice in Sales Operations!
    const syncedErpInv = await syncKeylineOrderInvoiceToSalesOperations(updated, erpFields);
    if (syncedErpInv) {
      updated.dbId = syncedErpInv.salesOrderId;
      if (syncedErpInv.invoiceNumber) updated.taxInvoiceNumber = syncedErpInv.invoiceNumber;
      if (syncedErpInv.challanNumber) updated.challanNumber = syncedErpInv.challanNumber;
      updated.advanceReceived = syncedErpInv.advanceReceived;
      updated.balanceAmount = syncedErpInv.balanceAmount;
      if (isDispatchedTarget && !movedToActive && dispIdx >= 0) {
        dispatchedOrdersList[dispIdx] = updated;
      } else if (!movedToActive && activeIdx >= 0) {
        customerOrdersList[activeIdx] = updated;
      }
    }

    // Sync key editable fields + status back to live SalesOrder if linked (matched by dbId, PO Ref, or Project No)
    const linkedSalesOrder = await findLinkedSalesOrder({
      dbId: dbId || updated.dbId,
      poRef: updated.poRef || poRef,
      projectNo: updated.projectNo || projectNo
    });
    if (linkedSalesOrder) {
      const instMeta = parseOrderInstructionsJson(linkedSalesOrder.specialInstructions);
      instMeta.totalQty = Number(updated.qty) || 1;
      instMeta.dispatchedQty = Number(updated.dispatchedQty) || 0;
      if (salesPerson !== undefined) instMeta.salesPerson = updated.salesPerson;
      if (poDate !== undefined) instMeta.poDate = poDate;
      if (updated.unitPrice !== undefined) instMeta.unitPrice = updated.unitPrice;
      if (remarks !== undefined) instMeta.misRemarks = String(remarks).trim();
      if (updated.equipment) instMeta.equipmentDescription = updated.equipment;
      await prisma.salesOrder.update({
        where: { id: linkedSalesOrder.id },
        data: {
          ...(customer !== undefined ? { customerCompany: String(customer).trim() } : {}),
          ...(poRef !== undefined ? { customerPoNumber: String(poRef).trim() } : {}),
          ...(poDate ? { customerPoDate: new Date(poDate) } : {}),
          ...(projectNo !== undefined ? { projectNumber: projectNo || null } : {}),
          ...(poAmount !== undefined ? {
            totalAmount: Number(poAmount),
            balanceAmount: Math.max(0, Number(poAmount) - (linkedSalesOrder.advanceReceived || 0))
          } : {}),
          ...(deliveryDate !== undefined ? { deliveryTerms: deliveryDate } : {}),
          ...(status !== undefined ? { status: mapMisStatusToDbOrderStatus(status) } : {}),
          specialInstructions: JSON.stringify(instMeta)
        }
      }).catch(() => { });
      updated.dbId = linkedSalesOrder.id;
    }

    await saveKeylineStore();

    return res.json({
      success: true,
      closed: false,
      isDispatchedRecord: isDispatchedTarget && !movedToActive,
      movedToActive,
      order: updated,
      message: movedToActive
        ? `Order "${updated.poRef}" updated and reopened to Active In-Progress list.`
        : isDispatchedTarget
          ? `Dispatched order "${updated.poRef}" corrected and synced across MIS & Sales Operations.`
          : 'Customer order status updated and synced across MIS & Sales Orders.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Close Order as Full Material Dispatched OR Record Partly Dispatched Lot
router.post('/keyline/order/dispatch', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const body = req.body || {};
    if (body.dispatchMode === 'PARTIAL') {
      const partialRes = await recordPartialOrderDispatch({
        orderKey: body.orderKey,
        poRef: body.poRef,
        projectNo: body.projectNo,
        dbId: body.dbId,
        customer: body.customer,
        dispatchQty: Number(body.dispatchQty) || 1,
        dispatchDate: body.dispatchDate,
        invoiceOrDcRef: body.invoiceOrDcRef || body.taxInvoiceNumber,
        dispatchRemarks: body.dispatchRemarks,
        orderSnapshot: body.orderSnapshot,
        erpInvoice: extractErpInvoiceFields(body, true)
      });
      return res.json({
        success: true,
        closed: partialRes.closed,
        partial: !partialRes.closed,
        order: partialRes.order,
        closedOrder: partialRes.closed ? partialRes.order : undefined,
        message: partialRes.closed
          ? 'Final lot dispatched — full order completed and closed.'
          : `Partly Dispatched recorded (${partialRes.remainingQty} units pending). Synced with Sales Orders.`
      });
    }

    const closedRecord = await closeOrderAsDispatched({
      ...body,
      erpInvoice: extractErpInvoiceFields(body, true)
    });
    return res.json({
      success: true,
      closed: true,
      closedOrder: closedRecord,
      message: 'Material Dispatched — Order closed from active In-Progress list and synced with Sales Orders.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Remove / Close an Order from active Customer Order Status
router.delete('/keyline/order', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const payload = { ...(req.query || {}), ...(req.body || {}) };
    const closedRecord = await closeOrderAsDispatched({
      orderKey: payload.orderKey as string,
      poRef: payload.poRef as string,
      projectNo: payload.projectNo as string,
      dbId: payload.dbId as string,
      markDispatched: payload.markDispatched !== false && payload.markDispatched !== 'false',
      dispatchDate: payload.dispatchDate as string,
      dispatchRemarks: payload.dispatchRemarks as string
    });
    return res.json({
      success: true,
      closedOrder: closedRecord,
      message: 'Order removed from active Customer Order Status list.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Reopen a closed/dispatched order back into Active In-Progress list
router.post('/keyline/order/reopen', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const { poRef, projectNo, dbId, customer } = req.body || {};
    const lookupKeys = getOrderKeys({ poRef, projectNo, dbId, customer });
    const idx = dispatchedOrdersList.findIndex(d => getOrderKeys(d).some(k => lookupKeys.includes(k)));
    if (idx < 0) {
      return res.status(404).json({ error: 'Dispatched order not found in archive.' });
    }
    const [restored] = dispatchedOrdersList.splice(idx, 1);
    for (const k of [...lookupKeys, ...getOrderKeys(restored)]) {
      excludedOrders.delete(k);
    }
    const activeOrder: CustomerOrderStatus = {
      ...restored,
      status: 'Ready',
      remarks: restored.remarks || 'Reopened to Active Orders'
    };
    customerOrdersList.unshift(activeOrder);
    const linkedReopenOrder = await findLinkedSalesOrder({
      dbId: (restored as any).dbId,
      poRef: activeOrder.poRef,
      projectNo: activeOrder.projectNo
    });
    if (linkedReopenOrder) {
      await prisma.salesOrder.update({
        where: { id: linkedReopenOrder.id },
        data: { status: 'READY_FOR_DISPATCH' }
      }).catch(() => { });
      (activeOrder as any).dbId = linkedReopenOrder.id;
    }
    await saveKeylineStore();
    return res.json({
      success: true,
      order: activeOrder,
      message: `Order ${activeOrder.poRef} restored to Active In-Progress list.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Reset Keyline Pipeline to Official Udyog ERP Baseline
router.post('/keyline/reset-baseline', async (_req: Request, res: Response) => {
  try {
    keylineQuotationsList = [...INITIAL_KEYLINE_QUOTATIONS];
    customerOrdersList = [...INITIAL_CUSTOMER_ORDERS];
    dispatchedOrdersList = [];
    excludedQuotations.clear();
    excludedOrders.clear();
    keylineStoreHydrated = true;
    await saveKeylineStore();
    return res.json({
      success: true,
      message: 'Pipeline reset to authentic Udyog ERP baseline (40 Key Proposals, 15 Active Orders).',
      quotationsCount: keylineQuotationsList.length,
      ordersCount: customerOrdersList.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper to parse CSV lines handling quotes and commas
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' || char === "'") {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

// POST Import or Update Keyline CSV Data (Direct Excel Upload & Sync)
router.post('/keyline/import-csv', async (req: Request, res: Response) => {
  try {
    await ensureKeylineStoreLoaded();
    const { csvText, type } = req.body; // type: 'QUOTATIONS' | 'ORDERS'
    if (!csvText) {
      return res.status(400).json({ error: 'CSV text content is required' });
    }

    const lines = csvText.split('\n').map((l: string) => l.trim()).filter(Boolean);
    let importedCount = 0;

    if (type === 'ORDERS') {
      let headerIdx = 0;
      for (let i = 0; i < Math.min(8, lines.length); i++) {
        const l = lines[i].toLowerCase();
        if (l.includes('customer') || l.includes('p.o.') || l.includes('equipment')) {
          headerIdx = i;
          break;
        }
      }

      const newOrders: CustomerOrderStatus[] = [];
      for (let i = headerIdx + 1; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes('total') || lines[i].startsWith(',,,,,,')) continue;
        const parts = parseCsvLine(lines[i]);
        if (parts.length >= 4 && (parts[1] || parts[0])) {
          const cust = parts[1] || parts[0];
          newOrders.push({
            srNo: newOrders.length + 1,
            customer: cust,
            poRef: parts[2] || 'PO-VERBAL',
            projectNo: parts[3] || undefined,
            poAmount: Number(parts[4]?.replace(/[^0-9.]/g, '')) || 0,
            qty: Number(parts[5]?.replace(/[^0-9.]/g, '')) || 1,
            equipment: parts[6] || 'MHE Equipment',
            deliveryDate: parts[7] || undefined,
            mfg: parts[8] || 'A',
            status: parts[11] || parts[9] || 'Under Process',
            remarks: parts[13] || parts[10] || ''
          });
          importedCount++;
        }
      }
      if (newOrders.length > 0) {
        customerOrdersList = newOrders;
      }
    } else {
      // Find header row dynamically
      let headerIdx = 0;
      for (let i = 0; i < Math.min(8, lines.length); i++) {
        const l = lines[i].toLowerCase();
        if (l.includes('customer name') || l.includes('sales person') || l.includes('quot. no')) {
          headerIdx = i;
          break;
        }
      }

      const newQuotes: KeylineQuotation[] = [];
      let lastSalesPerson = 'AVP';
      let lastCustomer = '';
      let lastLoc = 'Pune';
      let lastState = 'Maharashtra';

      for (let i = headerIdx + 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.toLowerCase().includes('total') || line.startsWith(',,,,,,')) continue;

        const parts = parseCsvLine(line);
        // Find if line has content
        if (parts.length < 5) continue;

        const rawSales = parts[1]?.trim() || '';
        const rawCust = parts[2]?.trim() || '';
        const rawProd = parts[7]?.trim() || parts[6]?.trim() || '';

        if (!rawCust && !rawProd) continue;

        const salesPerson = rawSales || lastSalesPerson;
        const customerName = rawCust || lastCustomer;
        const location = parts[3]?.trim() || lastLoc;
        const state = parts[4]?.trim() || lastState;

        if (rawSales) lastSalesPerson = rawSales;
        if (rawCust) lastCustomer = rawCust;
        if (parts[3]?.trim()) lastLoc = parts[3].trim();
        if (parts[4]?.trim()) lastState = parts[4].trim();

        const quotNo = parts[5]?.trim() || `Q-AEPL-26-${newQuotes.length + 101}`;
        const quotDate = parts[6]?.trim() || new Date().toISOString().slice(0, 10);
        const product = rawProd || 'Industrial Machinery';
        const qty = Number(parts[8]?.replace(/[^0-9.]/g, '')) || 1;
        const rate = Number(parts[9]?.replace(/[^0-9.]/g, '')) || 0;
        const value = Number(parts[10]?.replace(/[^0-9.]/g, '')) || (qty * rate);
        const expectedPoValue = Number(parts[11]?.replace(/[^0-9.]/g, '')) || value;
        const contactPerson = parts[12]?.trim() || customerName;
        const contactNo = parts[13]?.trim() || '';
        const mailId = parts[14]?.trim() || '';
        const statusPrev = parts[15]?.trim() || '';
        const statusCurrent = parts[16]?.trim() || parts[15]?.trim() || 'Under Discussion';
        const poExpectedBy = parts[17]?.trim() || computeDefaultExpectedPoDate(quotDate);
        const remarks = parts[18]?.trim() || '';
        const meetingDate = parts[19]?.trim() || '';

        newQuotes.push({
          srNo: newQuotes.length + 1,
          salesPerson,
          customerName,
          location,
          state,
          quotNo,
          quotDate,
          product,
          qty,
          rate: rate > 0 ? rate : (value / qty),
          value,
          expectedPoValue,
          contactPerson,
          contactNo,
          mailId,
          statusPrev,
          statusCurrent,
          poExpectedBy,
          remarks,
          meetingDate
        });
        importedCount++;
      }
      if (newQuotes.length > 0) {
        keylineQuotationsList = newQuotes;
      }
    }

    await saveKeylineStore();

    return res.json({
      success: true,
      importedCount,
      type: type || 'QUOTATIONS',
      totalActive: type === 'ORDERS' ? customerOrdersList.length : keylineQuotationsList.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
