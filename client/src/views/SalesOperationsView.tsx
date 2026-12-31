import React, { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import { AeplLogo } from '../components/AeplLogo';
import { SearchableSelect } from '../components/SearchableSelect';
import { buildApiUrl, downloadBackendFile } from '../utils/apiUrl';
export { AeplLogo };
import { 
  FileText, 
  ShoppingBag, 
  Receipt, 
  Truck, 
  Plus, 
  CheckCircle2, 
  Check,
  Clock, 
  Building2, 
  Printer, 
  ShieldCheck, 
  CreditCard,
  ChevronDown,
  ChevronUp,
  X,
  Trash2,
  ExternalLink,
  MapPin,
  PhoneCall,
  Sparkles,
  Edit3,
  AlertTriangle,
  FileSpreadsheet,
  QrCode,
  Info,
  Calendar,
  Layers,
  Award,
  Send,
  Factory,
  Eye,
  History,
  ShieldAlert,
  Search,
  RefreshCw,
  Cpu,
  Mail,
  Loader2,
  UserCheck,
  Inbox,
  MessageSquare,
  Save,
  FileCheck,
  Download,
  Hash,
  Copy,
  Paperclip,
  Image as ImageIcon
} from 'lucide-react';
import { Quotation, SalesOrder, SalesInvoice, DeliveryChallan, CustomerMaster, Product, Lead } from '../types';
import { useAuth } from '../context/AuthContext';
import { DeleteAuditModal } from '../components/DeleteAuditModal';
import { ProductModelSelector } from '../components/ProductModelSelector';
import { OldSystemSpecModal } from '../components/OldSystemSpecModal';
import { OldErpSyncModal, OldErpSyncQueueItem } from '../components/OldErpSyncModal';
import {
  OldSystemSpecRecord,
  getPreferredOldSystemDescription,
  matchOldSystemSpecsForItem,
  buildSpecRowsFromOldSystem
} from '../utils/oldSystemMatcher';
import { 
  SpecRow,
  FlexibleTechnicalSpecs,
  GeneralTermsAndConditions,
  DEFAULT_GENERAL_TERMS,
  TechnicalSpecsMatrix, 
  ProductPreset,
  PRESET_MAP, 
  detectPresetForProduct, 
  normalizeFlexibleSpecs,
  generateBulletsFromRows,
  parseItemSpecs,
  parseProductCatalogMeta,
  STACKER_PRESET, 
  CRANE_PRESET 
} from '../utils/quotationPresets';
import { printIsolatedElement } from '../utils/printUtils';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchingCatalogProduct(
  productsList: Product[],
  desc?: string,
  modelCode?: string,
  productId?: string
): Product | undefined {
  if (!productsList || productsList.length === 0) return undefined;
  if (productId) {
    const byId = productsList.find(p => p.id === productId);
    if (byId) return byId;
  }
  const cleanCode = (modelCode || '').trim().toLowerCase();
  const compactCode = cleanCode.replace(/[\s\-_]+/g, '');
  if (cleanCode && cleanCode !== 'custom_equipment') {
    const byItemCode = productsList.find(p => {
      const pc = (p.itemCode || '').trim().toLowerCase();
      return pc === cleanCode || pc.replace(/[\s\-_]+/g, '') === compactCode;
    });
    if (byItemCode) return byItemCode;

    const byErpCode = productsList.find(p => {
      const erp = (parseProductCatalogMeta(p.specsJson).erpCode || '').trim().toLowerCase();
      return erp && (erp === cleanCode || erp.replace(/[\s\-_]+/g, '') === compactCode);
    });
    if (byErpCode) return byErpCode;
  }
  const cleanDesc = (desc || '').trim().toLowerCase();
  if (cleanDesc) {
    const exactName = productsList.find(p => (p.name || '').trim().toLowerCase() === cleanDesc);
    if (exactName) return exactName;

    // Detect model code mentioned explicitly inside typed description (e.g. "ASP1000", "ASEP 2.0", "S1212AC+")
    const sortedByCodeLen = [...productsList].sort((a, b) => (b.itemCode?.length || 0) - (a.itemCode?.length || 0));
    const compactDesc = cleanDesc.replace(/[\s\-_]+/g, '');
    for (const p of sortedByCodeLen) {
      const code = (p.itemCode || '').trim().toLowerCase();
      if (code.length < 4) continue;
      const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(code)}(?:$|[^a-z0-9])`, 'i');
      if (rx.test(cleanDesc)) return p;
      const codeCompact = code.replace(/[\s\-_]+/g, '');
      if (codeCompact.length >= 5 && compactDesc.includes(codeCompact)) return p;
    }

    for (const p of productsList) {
      const erp = (parseProductCatalogMeta(p.specsJson).erpCode || '').trim().toLowerCase();
      if (erp.length < 6) continue;
      const rxErp = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(erp)}(?:$|[^a-z0-9])`, 'i');
      if (rxErp.test(cleanDesc)) return p;
      const erpCompact = erp.replace(/[\s\-_]+/g, '');
      if (erpCompact.length >= 7 && compactDesc.includes(erpCompact)) return p;
    }
  }
  return undefined;
}

function buildSpecRowsForProduct(prod: Product | undefined, preset: ProductPreset): SpecRow[] {
  const baseRows = preset.rows.map((r, idx) => ({
    ...r,
    id: `row-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`
  }));
  if (!prod) return baseRows;
  const meta = parseProductCatalogMeta(prod.specsJson);
  if (!meta.specRows || meta.specRows.length === 0) return baseRows;

  const modelRows: SpecRow[] = meta.specRows.map((sr, idx) => ({
    id: `cat-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
    category: sr.category || 'A. EQUIPMENT OVERVIEW',
    parameter: sr.parameter,
    value: sr.value
  }));
  const seenParams = new Set(modelRows.map(r => r.parameter.trim().toLowerCase()));
  const extraRows = baseRows.filter(br => !seenParams.has(br.parameter.trim().toLowerCase()));
  return [...modelRows, ...extraRows];
}

// Indian Currency Number to Words Formatter
export function numberToIndianWords(n: number): string {
  if (isNaN(n) || n === 0) return 'Rupees Zero Only.';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function numToWordsUnderThousand(num: number): string {
    let str = '';
    if (num >= 100) {
      str += ones[Math.floor(num / 100)] + ' Hundred ';
      num %= 100;
    }
    if (num >= 20) {
      str += tens[Math.floor(num / 10)] + ' ';
      num %= 10;
    }
    if (num > 0) {
      str += ones[num] + ' ';
    }
    return str.trim();
  }

  const integerPart = Math.floor(Math.abs(n));
  let remaining = integerPart;

  const crore = Math.floor(remaining / 10000000);
  remaining %= 10000000;
  const lakh = Math.floor(remaining / 100000);
  remaining %= 100000;
  const thousand = Math.floor(remaining / 1000);
  remaining %= 1000;
  const hundredAndBelow = remaining;

  const parts: string[] = [];
  if (crore > 0) parts.push(numToWordsUnderThousand(crore) + ' Crore');
  if (lakh > 0) parts.push(numToWordsUnderThousand(lakh) + ' Lakh');
  if (thousand > 0) parts.push(numToWordsUnderThousand(thousand) + ' Thousand');
  if (hundredAndBelow > 0) parts.push(numToWordsUnderThousand(hundredAndBelow));

  const result = parts.join(' ').replace(/\s+/g, ' ').trim();
  return result ? `Rupees ${result} Only.` : 'Rupees Zero Only.';
}


type SalesTab = 'quotations' | 'quotations_draft' | 'quotations_approved' | 'orders' | 'invoices' | 'audit';

interface SalesOperationsViewProps {
  initialLead?: Lead | null;
  onClearInitialLead?: () => void;
}

interface AuditModalConfig {
  isOpen: boolean;
  itemType: string;
  itemNumber: string;
  partyName?: string;
  amount?: string | number;
  isTestEntry?: boolean;
  onConfirm: (auditData: { reasonCategory: string; reasonText: string }) => Promise<void>;
}

export const SalesOperationsView: React.FC<SalesOperationsViewProps> = ({
  initialLead,
  onClearInitialLead
}) => {
  const { currentUser, users } = useAuth();
  const connectedSenderUsers = useMemo(
    () =>
      (users || []).filter(
        (u) => u.isActive && u.mailboxStatus?.hasGmailAppPassword && u.mailboxStatus?.sendEmailsFromPersonal
      ),
    [users]
  );

  const resolveDefaultSenderUserId = (q: Quotation, specsMeta: Record<string, any>): string => {
    const qLeadUserId = (q as any).lead?.assignedUserId || (q as any).lead?.assignedUser?.id;
    if (qLeadUserId && connectedSenderUsers.some((u) => u.id === qLeadUserId)) {
      return qLeadUserId;
    }
    if (currentUser?.id && connectedSenderUsers.some((u) => u.id === currentUser.id)) {
      return currentUser.id;
    }
    const creatorId = specsMeta?.salesRepId || specsMeta?.createdByUserId;
    if (creatorId && connectedSenderUsers.some((u) => u.id === creatorId)) {
      return creatorId;
    }
    if (currentUser?.email?.toLowerCase() === 'admin@aguatech.in') {
      const mktUser = connectedSenderUsers.find((u) => u.email?.toLowerCase() === 'marketing@aguatech.in');
      if (mktUser) return mktUser.id;
    }
    return 'INFO_FALLBACK';
  };
  const [activeTab, setActiveTab] = useState<SalesTab>('quotations');
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<'ALL' | 'DRAFT' | 'APPROVED'>('ALL');

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [challans, setChallans] = useState<DeliveryChallan[]>([]);
  const [customers, setCustomers] = useState<CustomerMaster[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [oldSystemSpecs, setOldSystemSpecs] = useState<OldSystemSpecRecord[]>([]);
  const [preferOldSystemSpecs, setPreferOldSystemSpecs] = useState<boolean>(true);
  const [oldSpecModalItemIdx, setOldSpecModalItemIdx] = useState<number | null>(null);
  const [oldErpQueue, setOldErpQueue] = useState<OldErpSyncQueueItem[]>([]);
  const [oldErpWatchedMailboxes, setOldErpWatchedMailboxes] = useState<Array<{ email: string; userName?: string; role?: string }>>([]);
  const [isOldErpModalOpen, setIsOldErpModalOpen] = useState<boolean>(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [staffMembers, setStaffMembers] = useState<Array<{ id: string; name: string; role?: string; designation?: string; email?: string; isActive?: boolean }>>([]);

  // Audit deletion & registry state
  const [auditModalConfig, setAuditModalConfig] = useState<AuditModalConfig | null>(null);
  const [deletedRecords, setDeletedRecords] = useState<any[]>([]);
  const [loadingDeletedRecords, setLoadingDeletedRecords] = useState<boolean>(false);
  const [auditSearchTerm, setAuditSearchTerm] = useState<string>('');

  // Table search & filter states
  const [quoteSearchTerm, setQuoteSearchTerm] = useState<string>('');
  const [quoteStaffFilter, setQuoteStaffFilter] = useState<string>('ALL');
  const [orderSearchTerm, setOrderSearchTerm] = useState<string>('');
  const [invoiceSearchTerm, setInvoiceSearchTerm] = useState<string>('');
  const [challanSearchTerm, setChallanSearchTerm] = useState<string>('');

  // Create & Edit Quotation Modal
  const [isCreateQuoteOpen, setIsCreateQuoteOpen] = useState<boolean>(false);
  const [editingQuote, setEditingQuote] = useState<Quotation | null>(null);
  const [editReason, setEditReason] = useState<string>('');
  const [inspectingQuote, setInspectingQuote] = useState<Quotation | null>(null);

  // Delete Quotation Modal
  const [deletingQuote, setDeletingQuote] = useState<Quotation | null>(null);
  const [deleteReasonPreset, setDeleteReasonPreset] = useState<string>('CREATED_BY_MISTAKE');
  const [deleteCustomReason, setDeleteCustomReason] = useState<string>('');
  const [isDeletingQuote, setIsDeletingQuote] = useState<boolean>(false);

  const quoteTableRef = useRef<HTMLDivElement>(null);
  const orderTableRef = useRef<HTMLDivElement>(null);

  const defaultInitialPreset = PRESET_MAP.HAND_PALLET_TRUCK;
  const [quoteFormData, setQuoteFormData] = useState<any>({
    customerId: '',
    shippingAddressId: '',
    plantName: '',
    customerName: '',
    customerCompany: '',
    customerEmail: '',
    customerPhone: '',
    customerAddress: '',
    customerGst: '',
    stateCode: 'MH',
    discountType: 'AMOUNT',
    discountValue: 0,
    discountAmount: 0,
    paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
    deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
    validityDays: 30,
    warrantyTerms: '12 Months Comprehensive Factory Warranty against manufacturing defects',
    freightTerms: 'Freight, transit insurance and unloading charges extra at actuals',
    customerScope: 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
    inspectionTerms: 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
    formatPreference: defaultInitialPreset.defaultFormat,
    flexibleSpecs: {
      formatPreference: defaultInitialPreset.defaultFormat,
      templateKey: defaultInitialPreset.key,
      productCategoryTitle: defaultInitialPreset.categoryTitle,
      standardCode: defaultInitialPreset.standardCode,
      rows: defaultInitialPreset.rows.map(r => ({ ...r })),
      installationCharges: defaultInitialPreset.installationCharges,
      installationIncluded: defaultInitialPreset.installationIncluded,
      siteScopeNotes: defaultInitialPreset.siteScopeNotes,
      generalTerms: { ...DEFAULT_GENERAL_TERMS }
    },
    technicalMatrix: { ...STACKER_PRESET },
    items: [
      {
        productId: '',
        modelCode: 'AHPT 2.5',
        description: 'AEPL Manual Hydraulic Hand Pallet Truck 2.5 Ton (AHPT 2.5)',
        technicalScope: defaultInitialPreset.defaultBullets,
        hsnCode: defaultInitialPreset.defaultHsn,
        quantity: 1,
        uom: 'NOS',
        unitRate: defaultInitialPreset.defaultRate,
        gstPercent: 18.0,
        itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
        scopeManuallyEdited: false,
        hsnManuallyEdited: false,
        rateManuallyEdited: false
      }
    ]
  });

  // Convert to order modal
  const [convertingQuote, setConvertingQuote] = useState<Quotation | null>(null);
  const [poNumber, setPoNumber] = useState<string>('');
  const [poDate, setPoDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [poAdvance, setPoAdvance] = useState<number>(0);
  const [poInstructions, setPoInstructions] = useState<string>('');
  const [poOrderNumber, setPoOrderNumber] = useState<string>('');
  const [poPiNumber, setPoPiNumber] = useState<string>('');

  // Milestone Proforma Invoice Dispatch Modal
  const [proformaModalOrder, setProformaModalOrder] = useState<SalesOrder | null>(null);
  const [proformaForm, setProformaForm] = useState<{
    piNumber: string;
    piDate: string;
    milestoneTitle: string;
    milestonePercent: number;
    demandAmount: number;
    recipientEmail: string;
    ccEmail: string;
    notes: string;
    shippingAddress: string;
    paymentTermsSchedule: string;
  }>({
    piNumber: '',
    piDate: '',
    milestoneTitle: '',
    milestonePercent: 20,
    demandAmount: 0,
    recipientEmail: '',
    ccEmail: 'marketing@aguatech.in, accounts@aguatech.in',
    notes: '',
    shippingAddress: '',
    paymentTermsSchedule: ''
  });

  // Generate invoice modal
  const [generatingOrder, setGeneratingOrder] = useState<SalesOrder | null>(null);
  const [customInvoiceNo, setCustomInvoiceNo] = useState<string>('');
  const [customInvoiceDate, setCustomInvoiceDate] = useState<string>('');
  const [customChallanNo, setCustomChallanNo] = useState<string>('');
  const [invoicePaymentStatus, setInvoicePaymentStatus] = useState<'PARTIAL' | 'PAID' | 'UNPAID'>('PARTIAL');
  const [invoiceIsPartialDispatch, setInvoiceIsPartialDispatch] = useState<boolean>(false);
  const [invoiceDispatchLotQty, setInvoiceDispatchLotQty] = useState<number>(1);
  const [invoiceDispatchTotalQty, setInvoiceDispatchTotalQty] = useState<number>(1);
  const [vehicleNo, setVehicleNo] = useState<string>('MH-12-RN-5842');
  const [transporter, setTransporter] = useState<string>('VRL Logistics / SafeXpress');
  const [transporterId, setTransporterId] = useState<string>('');
  const [lrNumber, setLrNumber] = useState<string>('');
  const [eWayBill, setEWayBill] = useState<string>('');
  const [eWayBillDate, setEWayBillDate] = useState<string>('');
  const [invCustomerGst, setInvCustomerGst] = useState<string>('');
  const [invBillingAddress, setInvBillingAddress] = useState<string>('');
  const [invShippingAddress, setInvShippingAddress] = useState<string>('');
  const [invPaymentTerms, setInvPaymentTerms] = useState<string>('50% Advance with PO, Balance prior to Dispatch');
  const [invAdvanceReceived, setInvAdvanceReceived] = useState<number>(0);
  const [invBalanceDue, setInvBalanceDue] = useState<number>(0);
  const [invPfCharges, setInvPfCharges] = useState<number>(0);
  const [invDiscountAmount, setInvDiscountAmount] = useState<number>(0);
  const [invIrnNumber, setInvIrnNumber] = useState<string>('');
  const [invAckNumber, setInvAckNumber] = useState<string>('');
  const [invAckDate, setInvAckDate] = useState<string>('');
  const [invOtherReferences, setInvOtherReferences] = useState<string>('');
  const [invNotes, setInvNotes] = useState<string>('');

  // Printable preview modals & document format switchers
  const [viewInvoice, setViewInvoice] = useState<SalesInvoice | null>(null);
  const [viewQuotation, setViewQuotation] = useState<Quotation | null>(null);
  const [viewChallan, setViewChallan] = useState<DeliveryChallan | null>(null);
  const [viewOrderAcceptance, setViewOrderAcceptance] = useState<SalesOrder | null>(null);
  const [viewProformaOrder, setViewProformaOrder] = useState<SalesOrder | null>(null);
  const [isSendingProformaEmail, setIsSendingProformaEmail] = useState<boolean>(false);
  const [quotationFormat, setQuotationFormat] = useState<'STANDARD' | 'TECHNO_COMMERCIAL'>('STANDARD');
  const [invoiceFormat, setInvoiceFormat] = useState<'TAX_INVOICE' | 'PROFORMA_INVOICE'>('TAX_INVOICE');
  const [invoiceCopyType, setInvoiceCopyType] = useState<'Original For Recipient' | 'Duplicate For Transporter' | 'Triplicate For Supplier'>('Original For Recipient');

  // Dedicated WhatsApp Document Share Modal State
  const [whatsAppShareModal, setWhatsAppShareModal] = useState<{
    isOpen: boolean;
    docType: 'QUOTATION' | 'ORDER_ACCEPTANCE' | 'PROFORMA_INVOICE' | 'TAX_INVOICE' | 'DELIVERY_CHALLAN';
    docTitle: string;
    docNumber: string;
    customerName: string;
    recipientPhone: string;
    message: string;
    pdfUrl?: string;
  } | null>(null);
  const [whatsAppCopied, setWhatsAppCopied] = useState<boolean>(false);

  // 2-Stage Approval Workflow State
  const [approvalActionModal, setApprovalActionModal] = useState<{
    quote: Quotation;
    action: 'SUBMIT' | 'APPROVE_MANAGER' | 'APPROVE_MANAGEMENT' | 'REJECT';
  } | null>(null);
  const [approvalNotes, setApprovalNotes] = useState<string>('');

  // Delete test sales orders and invoices state
  const [deletingOrder, setDeletingOrder] = useState<SalesOrder | null>(null);
  const [orderDeleteReason, setOrderDeleteReason] = useState<string>('Internal testing / Voided order');
  const [isDeletingOrder, setIsDeletingOrder] = useState<boolean>(false);

  // Edit Sales Order Modal State (Allows editing Address, PO No/Date, Commercials, Advance, ERP SO No & 10 Terms)
  const [editingOrder, setEditingOrder] = useState<SalesOrder | null>(null);
  const [orderEditForm, setOrderEditForm] = useState<{
    orderNumber: string;
    orderDate: string;
    customerCompany: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    customerGst: string;
    billingAddress: string;
    shippingAddress: string;
    customerPoNumber: string;
    customerPoDate: string;
    totalAmount: number;
    advanceReceived: number;
    balanceAmount: number;
    paymentTerms: string;
    deliveryTerms: string;
    status: string;
    specialInstructions: string;
    // 10 Terms & Conditions and Confirmation Header
    termsPreamble: string;
    termsPriceBasis: string;
    termsGst: string;
    termsPacking: string;
    termsFreight: string;
    termsInsurance: string;
    termsPayment: string;
    termsInstallation: string;
    termsWarranty: string;
    termsLdClause: string;
    termsAnyOther: string;
    deviationClause: string;
    // ERP Proforma Invoice (PI) & Advance Metadata
    piNumber: string;
    piDate: string;
    advancePercent: number;
    advanceBasis: string;
    panNo: string;
    editReason: string;
  }>({
    orderNumber: '',
    orderDate: '',
    customerCompany: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerGst: '',
    billingAddress: '',
    shippingAddress: '',
    customerPoNumber: '',
    customerPoDate: '',
    totalAmount: 0,
    advanceReceived: 0,
    balanceAmount: 0,
    paymentTerms: '',
    deliveryTerms: '',
    status: 'CONFIRMED',
    specialInstructions: '',
    termsPreamble: 'Terms and Conditions: As per terms outlined in our quotation, we confirm the same as under:',
    termsPriceBasis: 'Ex Works (Pune Factory)',
    termsGst: '18% Extra as applicable',
    termsPacking: '3% Extra',
    termsFreight: 'To Customer Scope',
    termsInsurance: 'To Customer Scope',
    termsPayment: '50% Advance & 50% Against delivery within 7 days',
    termsInstallation: 'Included',
    termsWarranty: '24 Months warranty against any Manufacturing Defect, not consider for misuse and consumable parts.',
    termsLdClause: 'NA / Nil',
    termsAnyOther: 'Nil',
    deviationClause: 'Please revert within 07 days in case of any deviation observed beyond which we shall not accept any change and our Order Acceptance as above will be the final document to proceed.',
    piNumber: '',
    piDate: '',
    advancePercent: 50,
    advanceBasis: 'BASIC',
    panNo: '',
    editReason: ''
  });
  const [isSavingOrder, setIsSavingOrder] = useState<boolean>(false);

  // Edit Tax Invoice Modal State (Allows updating Invoice No to External ERP standard, Date, Addresses, Vehicle)
  const [editingInvoice, setEditingInvoice] = useState<SalesInvoice | null>(null);
  const [invoiceEditForm, setInvoiceEditForm] = useState<{
    invoiceNumber: string;
    invoiceDate: string;
    customerGst: string;
    billingAddress: string;
    shippingAddress: string;
    paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
    paymentTerms: string;
    advanceReceived: number;
    balanceAmount: number;
    eWayBillNumber: string;
    eWayBillDate: string;
    transporterName: string;
    transporterId: string;
    vehicleNumber: string;
    lrNumber: string;
    taxableAmount: number;
    pfCharges: number;
    discountAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    grandTotal: number;
    irnNumber: string;
    ackNumber: string;
    ackDate: string;
    otherReferences: string;
    equipmentDescription: string;
    notes: string;
    editReason: string;
  }>({
    invoiceNumber: '',
    invoiceDate: '',
    customerGst: '',
    billingAddress: '',
    shippingAddress: '',
    paymentStatus: 'PARTIAL',
    paymentTerms: '',
    advanceReceived: 0,
    balanceAmount: 0,
    eWayBillNumber: '',
    eWayBillDate: '',
    transporterName: '',
    transporterId: '',
    vehicleNumber: '',
    lrNumber: '',
    taxableAmount: 0,
    pfCharges: 0,
    discountAmount: 0,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: 0,
    grandTotal: 0,
    irnNumber: '',
    ackNumber: '',
    ackDate: '',
    otherReferences: '',
    equipmentDescription: '',
    notes: '',
    editReason: ''
  });

  const parseInvoiceNotesMeta = (raw?: string | null): Record<string, any> => {
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch { }
    return { remarks: String(raw).trim() };
  };
  const [isSavingInvoice, setIsSavingInvoice] = useState<boolean>(false);

  // Dispatch Approved Quotation Modal State
  const [dispatchingQuote, setDispatchingQuote] = useState<Quotation | null>(null);
  const [dispatchSenderUserId, setDispatchSenderUserId] = useState<string>('INFO_FALLBACK');
  const [dispatchFormat, setDispatchFormat] = useState<'STANDARD' | 'TECHNO_COMMERCIAL'>('STANDARD');
  const [dispatchRecipientEmail, setDispatchRecipientEmail] = useState<string>('');
  const [dispatchPlantId, setDispatchPlantId] = useState<string>('');
  const [dispatchPlantName, setDispatchPlantName] = useState<string>('');
  const [dispatchCcEmail, setDispatchCcEmail] = useState<string>('marketing@aguatech.in');
  const [dispatchSubject, setDispatchSubject] = useState<string>('');
  const [dispatchCoverNote, setDispatchCoverNote] = useState<string>('');
  const [dispatchStartNewThread, setDispatchStartNewThread] = useState<boolean>(false);
  const [dispatchThreadInfo, setDispatchThreadInfo] = useState<{
    hasExistingThread: boolean;
    rootSubject?: string;
    inReplyTo?: string;
    referencesCount?: number;
  }>({ hasExistingThread: false });
  const [dispatchExtraFiles, setDispatchExtraFiles] = useState<Array<{
    id: string;
    filename: string;
    contentType: string;
    sizeBytes: number;
    contentBase64: string;
    previewUrl?: string;
  }>>([]);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);

  // Stage 4: Customer Inbox Replies & Smart Next-Email Composer Modal State
  const [inboxReplyQuote, setInboxReplyQuote] = useState<Quotation | null>(null);
  const [replySenderUserId, setReplySenderUserId] = useState<string>('INFO_FALLBACK');
  const [inboxLoading, setInboxLoading] = useState<boolean>(false);
  const [inboxReplies, setInboxReplies] = useState<any[]>([]);
  const [inboxLiveStatus, setInboxLiveStatus] = useState<any>(null);
  const [inboxSuggestion, setInboxSuggestion] = useState<any>(null);
  const [selectedInboxReply, setSelectedInboxReply] = useState<any>(null);
  const [inboxThreadInfo, setInboxThreadInfo] = useState<any>(null);
  const [inboxGmailThreads, setInboxGmailThreads] = useState<any[]>([]);
  const [selectedGmailThread, setSelectedGmailThread] = useState<any>(null);
  const [replyToEmail, setReplyToEmail] = useState<string>('');
  const [replyPlantId, setReplyPlantId] = useState<string>('');
  const [replyPlantName, setReplyPlantName] = useState<string>('');
  const [replyCcEmail, setReplyCcEmail] = useState<string>('marketing@aguatech.in');
  const [replySubject, setReplySubject] = useState<string>('');
  const [replyBody, setReplyBody] = useState<string>('');
  const [replyIntentLabel, setReplyIntentLabel] = useState<string>('COMMERCIAL COMMUNICATION');
  const [replyAttachPdf, setReplyAttachPdf] = useState<boolean>(false);
  const [replyPdfFormat, setReplyPdfFormat] = useState<'STANDARD' | 'TECHNO_COMMERCIAL'>('TECHNO_COMMERCIAL');
  const [replyExtraFiles, setReplyExtraFiles] = useState<Array<{
    id: string;
    filename: string;
    contentType: string;
    sizeBytes: number;
    contentBase64: string;
    previewUrl?: string;
  }>>([]);
  const [isSendingReply, setIsSendingReply] = useState<boolean>(false);

  const parseQuoteSpecsMeta = (q: Quotation | null | undefined): Record<string, any> => {
    if (!q?.specificationsNotes) return {};
    try {
      const parsed = JSON.parse(q.specificationsNotes);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  };

  const resolveClientEmailThread = (q: Quotation | null | undefined) => {
    const specsMeta = parseQuoteSpecsMeta(q);
    const stripPrefixes = (s?: string) => (s || '').replace(/^(?:\s*(?:re|fwd|fw)\s*:\s*)+/i, '').trim();

    let leadMeta: Record<string, any> = {};
    const leadObj: any = (q as any)?.lead;
    if (leadObj?.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(leadObj.buyerDetailsJson);
        if (parsed && typeof parsed === 'object') leadMeta = parsed;
      } catch {}
    }

    const qThread = specsMeta.emailThread || {};
    const lThread = leadMeta.emailThread || {};
    const detached = Boolean(qThread.detachedFromLead);

    const leadSource = String(leadObj?.source || '').toUpperCase();
    const isMarketplaceAlert = leadSource === 'INDIAMART' || leadSource === 'TRADEINDIA';

    const rootSubject = stripPrefixes(
      (!detached ? lThread.rootSubject : '') ||
      qThread.rootSubject ||
      specsMeta.verifiedInGmail?.subject ||
      specsMeta.lastDispatch?.subject ||
      (!detached ? leadMeta.lastSentSubject : '') ||
      (!detached && !isMarketplaceAlert ? (leadMeta.originalSubject || leadMeta.subject) : '')
    );

    const refs: string[] = [
      ...(Array.isArray(qThread.references) ? qThread.references : []),
      ...(!detached && Array.isArray(lThread.references) ? lThread.references : [])
    ].filter(Boolean);

    const inReplyTo = (
      qThread.lastMessageId ||
      (!detached ? lThread.lastMessageId : '') ||
      specsMeta.verifiedInGmail?.messageId ||
      specsMeta.lastDispatch?.googleMessageId ||
      (!detached ? leadMeta.lastSentMessageId : '') ||
      (!detached && !isMarketplaceAlert ? leadMeta.messageId : '') ||
      refs[refs.length - 1] ||
      undefined
    );

    const hasExistingThread = Boolean(rootSubject || inReplyTo || refs.length > 0);
    return {
      hasExistingThread,
      rootSubject: rootSubject || undefined,
      inReplyTo,
      referencesCount: new Set(refs).size || (inReplyTo ? 1 : 0)
    };
  };

  // Live Gmail Verification & Outbound Delivery Safety State
  const [isVerifyingGmail, setIsVerifyingGmail] = useState<boolean>(false);
  const [gmailVerificationResult, setGmailVerificationResult] = useState<any>(null);
  const [showGmailVerificationModal, setShowGmailVerificationModal] = useState<boolean>(false);
  const [activeVerifyingQuote, setActiveVerifyingQuote] = useState<Quotation | null>(null);
  const [deliverySettings, setDeliverySettings] = useState<{
    isLiveEmailEnabled: boolean;
    smtpUser: string;
    marketingEmail: string;
    mode: string;
    modeDescription: string;
  } | null>(null);
  const [isTogglingLiveEmail, setIsTogglingLiveEmail] = useState<boolean>(false);

  const fetchDeliverySettings = async () => {
    try {
      const res = await axios.get('/api/quotations/delivery-settings');
      setDeliverySettings(res.data);
    } catch (e) {}
  };

  const handleToggleLiveEmail = async (overrideTarget?: boolean) => {
    try {
      setIsTogglingLiveEmail(true);
      const targetState = typeof overrideTarget === 'boolean'
        ? overrideTarget
        : !deliverySettings?.isLiveEmailEnabled;

      const res = await axios.post('/api/quotations/toggle-live-email', { enabled: targetState });
      if (res.data.success) {
        setDeliverySettings(prev => prev ? {
          ...prev,
          isLiveEmailEnabled: res.data.isLiveEmailEnabled,
          mode: res.data.mode,
          modeDescription: res.data.message
        } : null);
        alert(res.data.message);
      }
    } catch (err: any) {
      alert(`Error toggling live email: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsTogglingLiveEmail(false);
    }
  };

  const handleVerifyQuotationInGmail = async (quote: Quotation) => {
    try {
      setIsVerifyingGmail(true);
      setActiveVerifyingQuote(quote);
      const res = await axios.post(`/api/quotations/${quote.id}/verify-gmail`);
      const verification = res.data.verification;
      setGmailVerificationResult(verification);
      setShowGmailVerificationModal(true);

      if (res.data.success && res.data.quotation) {
        setViewQuotation(res.data.quotation);
        setQuotations(prev => prev.map(q => q.id === quote.id ? res.data.quotation : q));
      }
    } catch (err: any) {
      alert(`Error verifying in Gmail: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsVerifyingGmail(false);
    }
  };

  const handleToggleQuotationTestFlag = async (quote: Quotation, currentlyTest: boolean) => {
    try {
      const res = await axios.patch(`/api/quotations/${quote.id}/test-flag`, {
        isTestEntry: !currentlyTest
      });
      if (res.data?.success && res.data.quotation) {
        setQuotations(prev => prev.map(q => (q.id === quote.id ? res.data.quotation : q)));
      }
    } catch (err: any) {
      alert(`Failed to update Test Entry flag: ${err.response?.data?.error || err.message}`);
    }
  };

  useEffect(() => {
    fetchSalesData();
    fetchDeliverySettings();
  }, []);

  // Pre-fill quotation when initialLead is passed (supports single & multi-product RFQs)
  useEffect(() => {
    if (initialLead) {
      let multiItems: Array<{ selectedProductCode?: string; productName: string; quantity?: number; unitPrice?: number; customSpecs?: string; hsnCode?: string }> = [];
      if (initialLead.buyerDetailsJson) {
        try {
          const parsed = JSON.parse(initialLead.buyerDetailsJson);
          if (Array.isArray(parsed.productItems)) {
            multiItems = parsed.productItems.filter((it: any) => it && String(it.productName || '').trim().length > 0);
          }
        } catch (e) {}
      }

      const primaryName = multiItems[0]?.productName || initialLead.productName || '';
      const primaryCode = multiItems[0]?.selectedProductCode || '';
      const primaryMatchedProd = findMatchingCatalogProduct(products, primaryName, primaryCode);
      const detected = detectPresetForProduct(primaryName, primaryMatchedProd?.itemCode || primaryCode);
      const primaryRows = buildSpecRowsForProduct(primaryMatchedProd, detected);
      const specRows = multiItems.length > 1
        ? [
            ...multiItems.map((it, idx) => ({
              id: `lead-item-${idx + 1}`,
              category: 'A. REQUESTED EQUIPMENT SCHEDULE',
              parameter: `Equipment Item #${idx + 1}`,
              value: `${it.selectedProductCode ? `[${it.selectedProductCode}] ` : ''}${it.productName} (Qty: ${Math.max(1, Math.round(Number(it.quantity) || 1))})${it.customSpecs ? ` — ${it.customSpecs}` : ''}`
            })),
            ...primaryRows
          ]
        : primaryRows;

      const flexibleSpecs: FlexibleTechnicalSpecs = {
        formatPreference: detected.defaultFormat,
        templateKey: detected.key,
        productCategoryTitle: multiItems.length > 1 ? 'MULTI-EQUIPMENT SCHEDULE & SPECIFICATIONS' : detected.categoryTitle,
        standardCode: detected.standardCode,
        rows: specRows,
        installationCharges: detected.installationCharges,
        installationIncluded: detected.installationIncluded,
        siteScopeNotes: detected.siteScopeNotes,
        generalTerms: { ...DEFAULT_GENERAL_TERMS }
      };

      const mappedItems = multiItems.length > 0
        ? multiItems.map((it) => {
            const desc = String(it.productName || '').trim() || 'Industrial Machinery Equipment';
            const matchedProd = findMatchingCatalogProduct(products, desc, it.selectedProductCode);
            const itemPreset = detectPresetForProduct(desc, matchedProd?.itemCode || it.selectedProductCode);
            const grossRate = Number(it.unitPrice) || 0;
            const basicRate = grossRate > 0
              ? Math.round((grossRate / 1.18) * 100) / 100
              : (matchedProd?.basePrice || itemPreset.defaultRate || 24500);
            const customNote = String(it.customSpecs || '').trim();
            const oldPref = preferOldSystemSpecs
              ? getPreferredOldSystemDescription(oldSystemSpecs, matchedProd, matchedProd?.itemCode || it.selectedProductCode, desc).match
              : undefined;
            const baseScope = oldPref?.record.formattedDescription || matchedProd?.description || itemPreset.defaultBullets;
            return {
              productId: matchedProd?.id || '',
              modelCode: matchedProd?.itemCode || (it.selectedProductCode && it.selectedProductCode !== 'CUSTOM_EQUIPMENT' ? it.selectedProductCode : ''),
              description: desc,
              technicalScope: customNote ? `• Custom Engineering Scope: ${customNote}\n${baseScope}` : baseScope,
              hsnCode: (it.hsnCode && it.hsnCode !== '84279000') ? it.hsnCode : (matchedProd?.hsnCode || itemPreset.defaultHsn || '84279000'),
              quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
              uom: matchedProd?.unit || 'NOS',
              unitRate: basicRate,
              gstPercent: matchedProd?.gstRate || 18.0,
              itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
              scopeManuallyEdited: Boolean(customNote),
              hsnManuallyEdited: false,
              rateManuallyEdited: grossRate > 0
            };
          })
        : (() => {
            const desc = initialLead.productName || 'Industrial Machinery Equipment';
            const matchedProd = primaryMatchedProd;
            const oldPref = preferOldSystemSpecs
              ? getPreferredOldSystemDescription(oldSystemSpecs, matchedProd, matchedProd?.itemCode, desc).match
              : undefined;
            const baseScope = oldPref?.record.formattedDescription || matchedProd?.description || detected.defaultBullets;
            return [
              {
                productId: matchedProd?.id || '',
                modelCode: matchedProd?.itemCode || '',
                description: desc,
                technicalScope: baseScope,
                hsnCode: matchedProd?.hsnCode || detected.defaultHsn || '84279000',
                quantity: Number(initialLead.quantity) || 1,
                uom: matchedProd?.unit || 'NOS',
                unitRate: matchedProd?.basePrice || detected.defaultRate || 24500,
                gstPercent: matchedProd?.gstRate || 18.0,
                itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
                scopeManuallyEdited: false,
                hsnManuallyEdited: false,
                rateManuallyEdited: false
              }
            ];
          })();

      setQuoteFormData({
        quotationNumber: initialLead.quotationRef || '',
        leadId: initialLead.id,
        customerId: '',
        customerName: initialLead.buyerName,
        customerCompany: initialLead.companyName || initialLead.buyerName,
        customerEmail: initialLead.email || '',
        customerPhone: initialLead.phone || '',
        customerAddress: `${initialLead.city || 'Pune'}, ${initialLead.state || 'MH'}`,
        customerGst: '',
        stateCode: initialLead.state?.toUpperCase().includes('MAHA') || initialLead.state === 'MH' ? 'MH' : 'OT',
        discountAmount: 0,
        paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
        deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
        validityDays: 30,
        warrantyTerms: '12 Months Comprehensive Factory Warranty against manufacturing defects',
        freightTerms: 'Freight, transit insurance and unloading charges extra at actuals',
        customerScope: 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
        inspectionTerms: 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
        formatPreference: detected.defaultFormat,
        flexibleSpecs: flexibleSpecs,
        specsManuallyEdited: false,
        items: mappedItems
      });
      setIsCreateQuoteOpen(true);
      setActiveTab('quotations');
      if (onClearInitialLead) onClearInitialLead();
    }
  }, [initialLead, products]);

  const fetchDeletedRecords = async () => {
    try {
      setLoadingDeletedRecords(true);
      const res = await axios.get('/api/audit/deleted-records');
      if (res.data?.records) {
        setDeletedRecords(res.data.records);
      }
    } catch (err) {
      console.warn('Failed to fetch deleted records:', err);
    } finally {
      setLoadingDeletedRecords(false);
    }
  };

  const fetchSalesData = async () => {
    try {
      const [qRes, oRes, iRes, cRes, custRes, prodRes, oldSpecRes, oldErpRes, usersRes, leadsRes] = await Promise.all([
        axios.get('/api/quotations'),
        axios.get('/api/orders'),
        axios.get('/api/orders/invoices'),
        axios.get('/api/orders/challans'),
        axios.get('/api/masters/customers'),
        axios.get('/api/masters/products'),
        axios.get('/api/masters/old-system-specs').catch(() => ({ data: { specs: [] } })),
        axios.get('/api/orders/old-erp-sync/queue').catch(() => ({ data: null })),
        axios.get('/api/users').catch(() => ({ data: { users: [] } })),
        axios.get('/api/leads').catch(() => ({ data: { leads: [] } }))
      ]);

      if (qRes.data.quotations) setQuotations(qRes.data.quotations);
      if (oRes.data.orders) setOrders(oRes.data.orders);
      if (iRes.data.invoices) setInvoices(iRes.data.invoices);
      if (cRes.data.challans) setChallans(cRes.data.challans);
      if (custRes.data.customers) setCustomers(custRes.data.customers);
      if (prodRes.data.products) setProducts(prodRes.data.products);
      if (oldSpecRes?.data?.specs) setOldSystemSpecs(oldSpecRes.data.specs);
      if (Array.isArray(oldErpRes?.data?.queue)) setOldErpQueue(oldErpRes.data.queue);
      if (Array.isArray(oldErpRes?.data?.watchedMailboxes)) setOldErpWatchedMailboxes(oldErpRes.data.watchedMailboxes);
      if (leadsRes?.data?.leads || Array.isArray(leadsRes?.data)) {
        setLeads(leadsRes.data.leads || leadsRes.data || []);
      }
      if (usersRes?.data?.users) {
        setStaffMembers(usersRes.data.users.filter((u: any) => u.isActive !== false));
      }
      fetchDeletedRecords();
    } catch (err) {
      console.error('Failed to fetch sales operations data:', err);
    }
  };

  // Unified customer options aggregating Master Customers, previous Quotations, and CRM Leads
  const unifiedCustomerOptions = useMemo(() => {
    const options: any[] = [];
    const seenKeys = new Set<string>();

    // 1. Registered Master Customers (highest priority)
    for (const c of customers) {
      const cleanComp = (c.companyName || '').trim();
      if (!cleanComp) continue;
      const key = cleanComp.toLowerCase();
      seenKeys.add(key);

      options.push({
        value: `cust_${c.id}`,
        label: cleanComp,
        sublabel: [c.contactPerson, c.phone, c.city || c.billingAddress].filter(Boolean).join(' • '),
        badge: c.gstin ? `GST: ${c.gstin}` : 'Master Customer',
        badgeColor: 'blue',
        meta: c.phone || undefined,
        group: 'Enterprise Master Customers',
        keywords: [c.companyName, c.contactPerson, c.phone, c.email, c.gstin, c.city, c.billingAddress].filter(Boolean).join(' ')
      });
    }

    // 2. Customers from existing Quotations (e.g. Pooja Interior, Kosmo, Sigma, etc.)
    for (const q of quotations) {
      const cleanComp = (q.customerCompany || q.customerName || '').trim();
      if (!cleanComp) continue;
      const key = cleanComp.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const contactName = (q as any).contactPerson || q.customerName;
      options.push({
        value: `quote_${q.id}`,
        label: cleanComp,
        sublabel: [contactName && contactName !== cleanComp ? contactName : '', q.customerPhone, q.customerAddress].filter(Boolean).join(' • '),
        badge: 'Quotation Prospect',
        badgeColor: 'purple',
        meta: q.customerPhone || undefined,
        group: 'Recent Quotation Clients (Pre-Sales)',
        keywords: [cleanComp, q.customerName, (q as any).contactPerson, q.customerPhone, q.customerEmail, q.customerGst, q.customerAddress].filter(Boolean).join(' ')
      });
    }

    // 3. Customers from CRM Inbound Leads
    for (const l of leads) {
      const cleanComp = (l.companyName || l.buyerName || '').trim();
      if (!cleanComp) continue;
      const key = cleanComp.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      options.push({
        value: `lead_${l.id}`,
        label: cleanComp,
        sublabel: [l.buyerName && l.buyerName !== cleanComp ? l.buyerName : '', l.phone, l.city, l.productName].filter(Boolean).join(' • '),
        badge: 'CRM Lead',
        badgeColor: 'emerald',
        meta: l.phone || undefined,
        group: 'CRM Inbound Leads',
        keywords: [cleanComp, l.buyerName, l.phone, l.email, l.city, l.productName].filter(Boolean).join(' ')
      });
    }

    return options;
  }, [customers, quotations, leads]);

  const resolveCustomerRecord = (customerId?: string | null, companyName?: string | null, embeddedCustomer?: CustomerMaster | null): CustomerMaster | undefined => {
    if (customerId) {
      const byId = customers.find(c => c.id === customerId);
      if (byId) return byId;
    }
    const cleanComp = (companyName || '').trim().toLowerCase();
    if (cleanComp) {
      const byName = customers.find(c => (c.companyName || '').trim().toLowerCase() === cleanComp);
      if (byName) return byName;
    }
    return embeddedCustomer || undefined;
  };

  const splitEmailTokens = (raw?: string | null): string[] => {
    if (!raw) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    String(raw).split(/[;,]+/).map(s => s.trim()).filter(s => s.length > 3 && s.includes('@')).forEach(em => {
      const low = em.toLowerCase();
      if (!seen.has(low)) {
        seen.add(low);
        out.push(em);
      }
    });
    return out;
  };

  const getPlantEmailSuggestions = (
    customer: CustomerMaster | undefined,
    selectedPlantId: string,
    selectedPlantName: string
  ) => {
    const plants = customer?.shippingAddresses || [];
    const contacts = customer?.contactPersons || [];
    const matchedPlant =
      (selectedPlantId && selectedPlantId !== '__NEW__' ? plants.find(p => p.id === selectedPlantId) : undefined) ||
      (selectedPlantName ? plants.find(p => (p.plantName || '').trim().toLowerCase() === selectedPlantName.trim().toLowerCase()) : undefined);

    const selectedPlantEmails: Array<{ email: string; label: string }> = [];
    const otherPlantEmails: Array<{ email: string; label: string; plantName: string }> = [];
    const seenSelected = new Set<string>();

    if (matchedPlant) {
      for (const em of splitEmailTokens(matchedPlant.plantEmails)) {
        const low = em.toLowerCase();
        if (!seenSelected.has(low)) {
          seenSelected.add(low);
          selectedPlantEmails.push({ email: em, label: matchedPlant.plantName });
        }
      }
      for (const cp of contacts) {
        if (!cp.email) continue;
        const belongsToPlant =
          cp.shippingAddressId === matchedPlant.id ||
          (cp.plantName && cp.plantName.trim().toLowerCase() === matchedPlant.plantName.trim().toLowerCase());
        if (belongsToPlant) {
          for (const em of splitEmailTokens(cp.email)) {
            const low = em.toLowerCase();
            if (!seenSelected.has(low)) {
              seenSelected.add(low);
              selectedPlantEmails.push({ email: em, label: cp.name ? `${cp.name} (${matchedPlant.plantName})` : matchedPlant.plantName });
            }
          }
        }
      }
    }

    const seenOther = new Set<string>(seenSelected);
    for (const p of plants) {
      if (matchedPlant && p.id === matchedPlant.id) continue;
      for (const em of splitEmailTokens(p.plantEmails)) {
        const low = em.toLowerCase();
        if (!seenOther.has(low)) {
          seenOther.add(low);
          otherPlantEmails.push({ email: em, label: p.plantName, plantName: p.plantName });
        }
      }
    }
    for (const cp of contacts) {
      if (!cp.email) continue;
      for (const em of splitEmailTokens(cp.email)) {
        const low = em.toLowerCase();
        if (!seenOther.has(low)) {
          seenOther.add(low);
          const pLabel = cp.plantName || 'General Contact';
          otherPlantEmails.push({ email: em, label: cp.name ? `${cp.name} (${pLabel})` : pLabel, plantName: pLabel });
        }
      }
    }
    if (customer?.email) {
      for (const em of splitEmailTokens(customer.email)) {
        const low = em.toLowerCase();
        if (!seenOther.has(low)) {
          seenOther.add(low);
          otherPlantEmails.push({ email: em, label: 'Customer Master', plantName: 'Corporate / Primary' });
        }
      }
    }

    return { plants, matchedPlant, selectedPlantEmails, otherPlantEmails };
  };

  const appendEmailToken = (current: string, emailToAdd: string) => {
    const tokens = splitEmailTokens(current);
    if (tokens.some(t => t.toLowerCase() === emailToAdd.toLowerCase())) return current;
    return tokens.length > 0 ? `${tokens.join(', ')}, ${emailToAdd}` : emailToAdd;
  };

  const handleSelectCustomer = (selectionKey: string) => {
    if (!selectionKey) return;

    if (selectionKey.startsWith('cust_')) {
      const custId = selectionKey.replace('cust_', '');
      const cust = customers.find(c => c.id === custId);
      if (cust) {
        const defaultPlant = cust.shippingAddresses?.find(p => p.isDefault) || cust.shippingAddresses?.[0];
        const plantEmailList = splitEmailTokens(defaultPlant?.plantEmails);
        setQuoteFormData({
          ...quoteFormData,
          customerId: cust.id,
          shippingAddressId: defaultPlant?.id || '',
          plantName: defaultPlant?.plantName || '',
          customerName: cust.contactPerson || cust.companyName,
          customerCompany: cust.companyName,
          customerEmail: plantEmailList.length > 0 ? plantEmailList.join(', ') : (cust.email || ''),
          customerPhone: cust.phone || '',
          customerAddress: defaultPlant?.address || cust.billingAddress || '',
          customerGst: defaultPlant?.branchGstin || cust.gstin || '',
          stateCode: defaultPlant?.stateCode || cust.stateCode || 'MH',
          paymentTerms: cust.paymentTerms || quoteFormData.paymentTerms
        });
      }
      return;
    }

    if (selectionKey.startsWith('quote_')) {
      const quoteId = selectionKey.replace('quote_', '');
      const prevQuote = quotations.find(q => q.id === quoteId);
      if (prevQuote) {
        setQuoteFormData({
          ...quoteFormData,
          customerId: prevQuote.customerId || '',
          customerCompany: prevQuote.customerCompany || prevQuote.customerName,
          customerName: (prevQuote as any).contactPerson || prevQuote.customerName,
          customerEmail: prevQuote.customerEmail || '',
          customerPhone: prevQuote.customerPhone || '',
          customerAddress: prevQuote.customerAddress || '',
          customerGst: prevQuote.customerGst || '',
          stateCode: prevQuote.stateCode || 'MH',
          paymentTerms: prevQuote.paymentTerms || quoteFormData.paymentTerms,
          deliveryTerms: prevQuote.deliveryTerms || quoteFormData.deliveryTerms
        });
      }
      return;
    }

    if (selectionKey.startsWith('lead_')) {
      const leadId = selectionKey.replace('lead_', '');
      const lead = leads.find(l => l.id === leadId);
      if (lead) {
        setQuoteFormData({
          ...quoteFormData,
          leadId: lead.id,
          customerCompany: lead.companyName || lead.buyerName,
          customerName: lead.buyerName || lead.companyName,
          customerEmail: lead.email || '',
          customerPhone: lead.phone || '',
          customerAddress: [(lead as any).address, lead.city, lead.state].filter(Boolean).join(', ') || '',
          customerGst: (lead as any).gstin || '',
          stateCode: (lead as any).stateCode || 'MH'
        });
      }
      return;
    }

    // Direct ID fallback for backwards compatibility
    const fallbackCust = customers.find(c => c.id === selectionKey);
    if (fallbackCust) {
      setQuoteFormData({
        ...quoteFormData,
        customerId: fallbackCust.id,
        customerName: fallbackCust.contactPerson || fallbackCust.companyName,
        customerCompany: fallbackCust.companyName,
        customerEmail: fallbackCust.email || '',
        customerPhone: fallbackCust.phone || '',
        customerAddress: fallbackCust.billingAddress || '',
        customerGst: fallbackCust.gstin || '',
        stateCode: fallbackCust.stateCode || 'MH',
        paymentTerms: fallbackCust.paymentTerms || quoteFormData.paymentTerms
      });
    }
  };

  const handleAddItem = () => {
    setQuoteFormData((prev: any) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: '',
          modelCode: '',
          description: '',
          technicalScope: '',
          hsnCode: '84279000',
          quantity: 1,
          uom: 'NOS',
          unitRate: 0,
          gstPercent: 18.0,
          itemDeliveryRemark: prev.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
          scopeManuallyEdited: false,
          hsnManuallyEdited: false,
          rateManuallyEdited: false
        }
      ]
    }));
  };

  const handleRemoveItem = (index: number) => {
    setQuoteFormData((prev: any) => {
      if (prev.items.length <= 1) return prev;
      const newItems = [...prev.items];
      newItems.splice(index, 1);
      return { ...prev, items: newItems };
    });
  };

const QUICK_SPEC_CHIP_GROUPS: Array<{
  label: string;
  param: string;
  aliases: RegExp;
  options: Array<{ label: string; targetParam?: string; value?: string }>;
}> = [
  {
    label: 'CAPACITY',
    param: 'Capacity',
    aliases: /^(?:•|\-|\*)?\s*(?:Capacity|Safe Working Load|SWL|Rated Capacity)\s*[:\-–]/i,
    options: [
      { label: '500 Kg' },
      { label: '1000 Kg' },
      { label: '1500 Kg' },
      { label: '2000 Kg' },
      { label: '2500 Kg' },
      { label: '3000 Kg' },
      { label: '5000 Kg' }
    ]
  },
  {
    label: 'OPERATION / DRIVE',
    param: 'Operation',
    aliases: /^(?:•|\-|\*)?\s*(?:Operation|Operations|Operation Mode|Drive)\s*[:\-–]/i,
    options: [
      { label: 'Manual' },
      { label: 'Semi-Electric' },
      { label: 'Battery Operated' },
      { label: 'Electro-Hydraulic' },
      { label: 'AC Powered' }
    ]
  },
  {
    label: 'POWER SUPPLY',
    param: 'Power Supply',
    aliases: /^(?:•|\-|\*)?\s*(?:Power Supply|Battery|Power Pack)\s*[:\-–]/i,
    options: [
      { label: 'Manual' },
      { label: '24V DC Battery' },
      { label: 'Single Phase 230V AC' },
      { label: '3-Phase 415V AC' }
    ]
  },
  {
    label: 'MOTOR TYPE',
    param: 'Motor Type',
    aliases: /^(?:•|\-|\*)?\s*(?:Motor Type|Motor)\s*[:\-–]/i,
    options: [
      { label: 'Standard' },
      { label: 'Flameproof' }
    ]
  },
  {
    label: 'LIFT HEIGHT',
    param: 'Max Height',
    aliases: /^(?:•|\-|\*)?\s*(?:Max Height|Max Lift Height|Lift Height|Total Lift Height|Travel Height)\s*[:\-–]/i,
    options: [
      { label: '190 mm' },
      { label: '800 mm' },
      { label: '1600 mm' },
      { label: '2500 mm' },
      { label: '3000 mm' },
      { label: '4500 mm' },
      { label: '6000 mm' }
    ]
  },
  {
    label: 'FORK / WHEELS / MAKE',
    param: 'Specification',
    aliases: /^(?:•|\-|\*)?\s*Specification\s*[:\-–]/i,
    options: [
      { label: '1150 x 550 mm Fork', targetParam: 'Fork Size', value: '1150 x 550 mm' },
      { label: 'Nylon Wheels', targetParam: 'Wheel', value: 'Nylon' },
      { label: 'PU Wheels', targetParam: 'Wheel', value: 'PU (Polyurethane)' },
      { label: 'Make - AEPL', targetParam: 'Make', value: 'AEPL' },
      { label: 'Warranty - 12 Months', targetParam: 'Warranty', value: '12 Months' }
    ]
  }
];

  const handleQuickSpecChipPick = (
    index: number,
    group: (typeof QUICK_SPEC_CHIP_GROUPS)[number],
    opt: (typeof QUICK_SPEC_CHIP_GROUPS)[number]['options'][number]
  ) => {
    const targetParam = opt.targetParam || group.param;
    const targetVal = opt.value || opt.label;
    const currentScope = String(quoteFormData.items[index]?.technicalScope || '');
    const lines = currentScope.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const paramRegex = opt.targetParam
      ? new RegExp(`^(?:•|\\-|\\*)?\\s*${opt.targetParam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:s)?\\s*[:\\-–]`, 'i')
      : group.aliases;

    const newLine = `• ${targetParam} - ${targetVal}`;
    const existingIdx = lines.findIndex((l) => paramRegex.test(l));
    if (existingIdx >= 0) {
      lines[existingIdx] = newLine;
    } else {
      lines.push(newLine);
    }
    handleItemChange(index, 'technicalScope', lines.join('\n'));
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    setQuoteFormData((prev: any) => {
      const newItems = [...prev.items];
      const currentItem = { ...newItems[index], [field]: val };

      if (field === 'technicalScope') {
        currentItem.scopeManuallyEdited = true;
      } else if (field === 'hsnCode') {
        currentItem.hsnManuallyEdited = true;
      } else if (field === 'unitRate') {
        currentItem.rateManuallyEdited = true;
      } else if (field === 'itemDeliveryRemark') {
        newItems[index] = currentItem;
        const isAncillary = /\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/i.test(String(currentItem.description || ''));
        if (!isAncillary) {
          const syncedRemarks: string[] = [];
          for (const it of newItems) {
            if (/\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/i.test(String(it.description || ''))) continue;
            const r = String(it.itemDeliveryRemark || '').trim();
            if (r && r !== '-' && r.toLowerCase() !== 'n/a' && !syncedRemarks.includes(r)) {
              syncedRemarks.push(r);
            }
          }
          if (syncedRemarks.length > 0) {
            const syncedVal = syncedRemarks.join(' / ');
            const currentSpecs = prev.flexibleSpecs || normalizeFlexibleSpecs(undefined, newItems[0]?.description, newItems[0]?.modelCode);
            const currentTerms = currentSpecs.generalTerms || { ...DEFAULT_GENERAL_TERMS };
            return {
              ...prev,
              deliveryTerms: syncedVal,
              flexibleSpecs: {
                ...currentSpecs,
                generalTerms: {
                  ...currentTerms,
                  deliveryPeriod: syncedVal
                }
              },
              items: newItems
            };
          }
        }
        return { ...prev, items: newItems };
      } else if (field === 'description' || field === 'modelCode') {
        const nextDesc = field === 'description' ? String(val || '') : String(currentItem.description || '');
        const nextModel = field === 'modelCode' ? String(val || '') : String(currentItem.modelCode || '');
        const trimmedDesc = nextDesc.trim();
        const trimmedModel = nextModel.trim();

        if (!trimmedDesc && !trimmedModel) {
          currentItem.productId = '';
          if (!currentItem.scopeManuallyEdited) currentItem.technicalScope = '';
        } else {
          const matchedProd = findMatchingCatalogProduct(
            products,
            nextDesc,
            nextModel,
            (field === 'modelCode' || !trimmedModel) ? undefined : currentItem.productId
          );

          if (matchedProd) {
            currentItem.productId = matchedProd.id;
            if (field === 'description' && !trimmedModel) {
              currentItem.modelCode = matchedProd.itemCode;
            }
            if (field === 'modelCode' && !trimmedDesc) {
              currentItem.description = matchedProd.name;
            }
          } else if (field === 'modelCode' || (field === 'description' && !trimmedModel)) {
            currentItem.productId = '';
          }

          const resolvedCode = matchedProd?.itemCode || nextModel;
          const resolvedName = nextDesc || matchedProd?.name || '';
          const detected = detectPresetForProduct(resolvedName, resolvedCode);

          if (!currentItem.scopeManuallyEdited && (matchedProd || detected.key !== 'CUSTOM' || !currentItem.technicalScope)) {
            const oldPref = preferOldSystemSpecs
              ? getPreferredOldSystemDescription(oldSystemSpecs, matchedProd, resolvedCode, resolvedName).match
              : undefined;
            currentItem.technicalScope = oldPref?.record.formattedDescription || matchedProd?.description || detected.defaultBullets;
          }
          if (!currentItem.hsnManuallyEdited && (matchedProd || detected.key !== 'CUSTOM')) {
            currentItem.hsnCode = matchedProd?.hsnCode || detected.defaultHsn || '84279000';
          }
          if (!currentItem.rateManuallyEdited && (matchedProd || detected.key !== 'CUSTOM')) {
            currentItem.unitRate = matchedProd?.basePrice || detected.defaultRate || 0;
          }

          if (index === 0 && !prev.specsManuallyEdited && (matchedProd || detected.key !== 'CUSTOM')) {
            const specRows = buildSpecRowsForProduct(matchedProd, detected);
            newItems[index] = currentItem;
            return {
              ...prev,
              formatPreference: detected.defaultFormat,
              flexibleSpecs: {
                formatPreference: detected.defaultFormat,
                templateKey: detected.key,
                productCategoryTitle: matchedProd
                  ? `${matchedProd.itemCode} — ${matchedProd.name.toUpperCase()} SPECIFICATIONS`
                  : detected.categoryTitle,
                standardCode: detected.standardCode,
                rows: specRows,
                installationCharges: detected.installationCharges,
                installationIncluded: detected.installationIncluded,
                siteScopeNotes: detected.siteScopeNotes
              },
              items: newItems
            };
          }
        }
      }

      newItems[index] = currentItem;
      return { ...prev, items: newItems };
    });
  };

  const handleProductSelect = (index: number, prod: Product) => {
    const detected = detectPresetForProduct(prod.name, prod.itemCode);
    const oldPref = preferOldSystemSpecs
      ? getPreferredOldSystemDescription(oldSystemSpecs, prod, prod.itemCode, prod.name).match
      : undefined;
    setQuoteFormData((prev: any) => {
      const newItems = [...prev.items];
      newItems[index] = {
        ...newItems[index],
        productId: prod.id,
        modelCode: prod.itemCode,
        description: prod.name,
        technicalScope: oldPref?.record.formattedDescription || prod.description || detected.defaultBullets,
        hsnCode: prod.hsnCode || detected.defaultHsn || '84279000',
        uom: prod.unit || newItems[index]?.uom || 'NOS',
        unitRate: prod.basePrice || detected.defaultRate || 0,
        gstPercent: prod.gstRate || 18.0,
        scopeManuallyEdited: false,
        hsnManuallyEdited: false,
        rateManuallyEdited: false
      };

      if (index === 0 && !prev.specsManuallyEdited) {
        const specRows = oldPref?.record?.specRows?.length
          ? buildSpecRowsFromOldSystem(oldPref.record, detected)
          : buildSpecRowsForProduct(prod, detected);
        return {
          ...prev,
          formatPreference: detected.defaultFormat,
          flexibleSpecs: {
            formatPreference: detected.defaultFormat,
            templateKey: detected.key,
            productCategoryTitle: `${prod.itemCode} — ${prod.name.toUpperCase()} SPECIFICATIONS`,
            standardCode: detected.standardCode,
            rows: specRows,
            installationCharges: detected.installationCharges,
            installationIncluded: detected.installationIncluded,
            siteScopeNotes: detected.siteScopeNotes
          },
          items: newItems
        };
      }

      return { ...prev, items: newItems };
    });
  };

  const handleAutoSyncItemSpecs = (index: number) => {
    setQuoteFormData((prev: any) => {
      const newItems = [...prev.items];
      const item = newItems[index];
      if (!item) return prev;

      const matchedProd = findMatchingCatalogProduct(products, item.description, item.modelCode, item.productId);
      const detected = detectPresetForProduct(item.description || matchedProd?.name || '', matchedProd?.itemCode || item.modelCode);
      const oldPref = preferOldSystemSpecs
        ? getPreferredOldSystemDescription(oldSystemSpecs, matchedProd, matchedProd?.itemCode || item.modelCode, item.description).match
        : undefined;

      newItems[index] = {
        ...item,
        productId: matchedProd?.id || item.productId || '',
        modelCode: item.modelCode?.trim() ? item.modelCode : (matchedProd?.itemCode || ''),
        technicalScope: oldPref?.record.formattedDescription || matchedProd?.description || detected.defaultBullets,
        hsnCode: matchedProd?.hsnCode || detected.defaultHsn || '84279000',
        unitRate: (!item.unitRate || Number(item.unitRate) === 0 || !item.rateManuallyEdited)
          ? (matchedProd?.basePrice || detected.defaultRate || item.unitRate)
          : item.unitRate,
        scopeManuallyEdited: false,
        hsnManuallyEdited: false
      };

      if (index === 0) {
        const specRows = oldPref?.record?.specRows?.length
          ? buildSpecRowsFromOldSystem(oldPref.record, detected)
          : buildSpecRowsForProduct(matchedProd, detected);
        return {
          ...prev,
          formatPreference: detected.defaultFormat,
          specsManuallyEdited: false,
          flexibleSpecs: {
            formatPreference: detected.defaultFormat,
            templateKey: detected.key,
            productCategoryTitle: matchedProd
              ? `${matchedProd.itemCode} — ${matchedProd.name.toUpperCase()} SPECIFICATIONS`
              : detected.categoryTitle,
            standardCode: detected.standardCode,
            rows: specRows,
            installationCharges: detected.installationCharges,
            installationIncluded: detected.installationIncluded,
            siteScopeNotes: detected.siteScopeNotes
          },
          items: newItems
        };
      }

      return { ...prev, items: newItems };
    });
  };

  const handleApplyOldSystemSpec = (
    itemIndex: number,
    opts: { record: OldSystemSpecRecord; mode: 'REPLACE' | 'APPEND'; syncFormat2Table: boolean }
  ) => {
    setQuoteFormData((prev: any) => {
      const newItems = [...prev.items];
      const target = newItems[itemIndex];
      if (!target) return prev;

      const existing = String(target.technicalScope || '').trim();
      const nextScope =
        opts.mode === 'APPEND' && existing
          ? `${existing}\n\n${opts.record.formattedDescription}`
          : opts.record.formattedDescription;

      newItems[itemIndex] = {
        ...target,
        technicalScope: nextScope,
        scopeManuallyEdited: true
      };

      if (itemIndex === 0 && opts.syncFormat2Table && opts.record.specRows.length > 0) {
        const detected = detectPresetForProduct(target.description || opts.record.oldItemName, target.modelCode || opts.record.oldCode);
        const oldRows = buildSpecRowsFromOldSystem(opts.record, detected);
        return {
          ...prev,
          specsManuallyEdited: true,
          flexibleSpecs: {
            ...(prev.flexibleSpecs || {}),
            formatPreference: prev.flexibleSpecs?.formatPreference || prev.formatPreference || detected.defaultFormat,
            templateKey: prev.flexibleSpecs?.templateKey || detected.key,
            productCategoryTitle: `${target.modelCode || opts.record.oldCode} — ${(target.description || opts.record.oldItemName).toUpperCase()} SPECIFICATIONS`,
            standardCode: prev.flexibleSpecs?.standardCode || detected.standardCode,
            rows: oldRows
          },
          items: newItems
        };
      }

      return { ...prev, items: newItems };
    });
  };

  const handleApplyPreset = (presetKey: string) => {
    const preset = PRESET_MAP[presetKey];
    if (!preset) return;
    setQuoteFormData((prev: any) => {
      const updatedItems = prev.items.map((it: any, idx: number) => {
        if (idx === 0) {
          const isGenericDesc = !it.description || it.description === 'Material Handling Equipment' || it.description === 'Industrial Equipment';
          return {
            ...it,
            description: isGenericDesc ? preset.label : it.description,
            hsnCode: preset.defaultHsn,
            unitRate: preset.defaultRate,
            technicalScope: preset.defaultBullets,
            scopeManuallyEdited: false,
            hsnManuallyEdited: false,
            rateManuallyEdited: false
          };
        }
        return it;
      });
      return {
        ...prev,
        formatPreference: preset.defaultFormat,
        specsManuallyEdited: false,
        flexibleSpecs: {
          formatPreference: preset.defaultFormat,
          templateKey: preset.key,
          productCategoryTitle: preset.categoryTitle,
          standardCode: preset.standardCode,
          rows: preset.rows.map(r => ({ ...r, id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` })),
          installationCharges: preset.installationCharges,
          installationIncluded: preset.installationIncluded,
          siteScopeNotes: preset.siteScopeNotes
        },
        items: updatedItems
      };
    });
  };

  const handleSpecRowChange = (id: string, field: 'category' | 'parameter' | 'value', val: string) => {
    setQuoteFormData((prev: any) => {
      const currentSpecs = prev.flexibleSpecs || normalizeFlexibleSpecs(undefined, prev.items?.[0]?.description, prev.items?.[0]?.modelCode);
      const updatedRows = (currentSpecs.rows || []).map((r: SpecRow) => {
        if (r.id === id) {
          return { ...r, [field]: val };
        }
        return r;
      });
      return {
        ...prev,
        specsManuallyEdited: true,
        flexibleSpecs: {
          ...currentSpecs,
          rows: updatedRows
        }
      };
    });
  };

  const handleAddSpecRow = (category = 'General Specifications') => {
    setQuoteFormData((prev: any) => {
      const currentSpecs = prev.flexibleSpecs || normalizeFlexibleSpecs(undefined, prev.items?.[0]?.description);
      const newRow: SpecRow = {
        id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        category: category,
        parameter: 'New Parameter',
        value: 'Standard / As per site requirement'
      };
      return {
        ...prev,
        flexibleSpecs: {
          ...currentSpecs,
          rows: [...(currentSpecs.rows || []), newRow]
        }
      };
    });
  };

  const handleDeleteSpecRow = (id: string) => {
    setQuoteFormData((prev: any) => {
      const currentSpecs = prev.flexibleSpecs || normalizeFlexibleSpecs(undefined, prev.items?.[0]?.description);
      return {
        ...prev,
        flexibleSpecs: {
          ...currentSpecs,
          rows: (currentSpecs.rows || []).filter((r: SpecRow) => r.id !== id)
        }
      };
    });
  };

  const handleSyncRowsToBullets = () => {
    const currentSpecs = quoteFormData.flexibleSpecs || normalizeFlexibleSpecs(undefined, quoteFormData.items?.[0]?.description);
    const bullets = generateBulletsFromRows(currentSpecs.rows || []);
    if (!bullets) return;
    setQuoteFormData((prev: any) => {
      const updatedItems = (prev.items || []).map((it: any, idx: number) => {
        if (idx === 0) {
          return { ...it, technicalScope: bullets };
        }
        return it;
      });
      return { ...prev, items: updatedItems };
    });
    alert('Synced specifications matrix parameters into Item Technical Scope bullet points!');
  };

  const handleFlexibleSpecsFieldChange = (field: string, val: any) => {
    setQuoteFormData((prev: any) => {
      const currentSpecs = prev.flexibleSpecs || normalizeFlexibleSpecs(undefined, prev.items?.[0]?.description);
      return {
        ...prev,
        flexibleSpecs: {
          ...currentSpecs,
          [field]: val
        }
      };
    });
  };

  const handleGeneralTermsChange = (field: keyof GeneralTermsAndConditions, val: any) => {
    setQuoteFormData((prev: any) => {
      const currentSpecs = prev.flexibleSpecs || normalizeFlexibleSpecs(undefined, prev.items?.[0]?.description);
      const currentTerms = currentSpecs.generalTerms || { ...DEFAULT_GENERAL_TERMS };
      const updatedTerms = {
        ...currentTerms,
        [field]: val
      };

      const topLevelSync: Record<string, any> = {};
      if (field === 'paymentTerms') topLevelSync.paymentTerms = val;
      if (field === 'deliveryPeriod') topLevelSync.deliveryTerms = val;
      if (field === 'warrantyTerms') topLevelSync.warrantyTerms = val;
      if (field === 'validityDays') topLevelSync.validityDays = Number(val) || 30;
      if (field === 'freightInsurance') topLevelSync.freightTerms = val;
      if (field === 'unloadingStorage') topLevelSync.customerScope = val;

      // Keep machinery item Remark (Delivery) column synced when Estimated Delivery Period is edited
      let syncedItems = prev.items;
      if (field === 'deliveryPeriod' && Array.isArray(prev.items)) {
        const oldDelivery = String(currentTerms.deliveryPeriod || prev.deliveryTerms || '').trim();
        syncedItems = prev.items.map((it: any) => {
          const isAncillary = /\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/i.test(String(it.description || ''));
          if (isAncillary) return it;
          const existing = String(it.itemDeliveryRemark || '').trim();
          if (!existing || existing === oldDelivery || existing.toLowerCase() === 'ex-works wagholi pune') {
            return { ...it, itemDeliveryRemark: val };
          }
          return it;
        });
      }

      return {
        ...prev,
        ...topLevelSync,
        items: syncedItems,
        flexibleSpecs: {
          ...currentSpecs,
          generalTerms: updatedTerms
        }
      };
    });
  };

  const handleMatrixChange = (field: keyof TechnicalSpecsMatrix, value: any) => {
    setQuoteFormData((prev: any) => ({
      ...prev,
      technicalMatrix: {
        ...(prev.technicalMatrix || STACKER_PRESET),
        [field]: value
      }
    }));
  };

  const calculateQuoteTotals = () => {
    const subtotal = quoteFormData.items.reduce((sum: number, it: any) => {
      const q = Number(it.quantity) || 0;
      const r = Number(it.unitRate) || 0;
      return sum + (q * r);
    }, 0);

    const dType = quoteFormData.discountType === 'PERCENT' ? 'PERCENT' : 'AMOUNT';
    const rawVal = Math.max(0, Number(quoteFormData.discountValue ?? quoteFormData.discountAmount) || 0);
    const discountAmt = dType === 'PERCENT'
      ? Math.min(subtotal, Math.round((subtotal * Math.min(100, rawVal)) / 100))
      : Math.min(subtotal, rawVal);
    const discountPct = subtotal > 0 ? Number(((discountAmt / subtotal) * 100).toFixed(2)) : 0;

    const taxable = Math.max(0, subtotal - discountAmt);
    const isMH = !quoteFormData.stateCode || quoteFormData.stateCode === 'MH';
    const cgst = isMH ? taxable * 0.09 : 0;
    const sgst = isMH ? taxable * 0.09 : 0;
    const igst = !isMH ? taxable * 0.18 : 0;
    const grandTotal = taxable + cgst + sgst + igst;

    return { subtotal, discountAmt, discountPct, taxable, cgst, sgst, igst, grandTotal, isMH };
  };

  const handleOpenViewQuotation = (q: Quotation) => {
    const firstItem = q.items?.[0];
    const firstItemSpecs = parseItemSpecs(firstItem?.itemSpecsJson);
    const firstModelCode = firstItemSpecs.modelCode || firstItem?.product?.itemCode || '';
    const specs = normalizeFlexibleSpecs(q.specificationsNotes, firstItem?.description, firstModelCode);
    setQuotationFormat(specs.formatPreference || 'STANDARD');
    setViewQuotation(q);
  };

  const handleOpenEditQuotation = (q: Quotation) => {
    setEditingQuote(q);
    setEditReason('');

    const firstItem = q.items?.[0];
    const firstItemSpecs = parseItemSpecs(firstItem?.itemSpecsJson);
    const firstModelCode = firstItemSpecs.modelCode || firstItem?.product?.itemCode || '';
    const flexible = normalizeFlexibleSpecs(q.specificationsNotes, firstItem?.description, firstModelCode);

    const sanitizePacking = (val?: string) => {
      if (!val || val.includes('Nil') || val.includes('Included')) return '3% Extra';
      return val;
    };

    const resolvedGeneralTerms: GeneralTermsAndConditions = {
      priceBasis: flexible.generalTerms?.priceBasis || DEFAULT_GENERAL_TERMS.priceBasis,
      taxTerms: flexible.generalTerms?.taxTerms || DEFAULT_GENERAL_TERMS.taxTerms,
      packingTerms: sanitizePacking(flexible.generalTerms?.packingTerms),
      freightInsurance: flexible.generalTerms?.freightInsurance || q.freightTerms || DEFAULT_GENERAL_TERMS.freightInsurance,
      validityDays: flexible.generalTerms?.validityDays || q.validityDays || DEFAULT_GENERAL_TERMS.validityDays,
      deliveryPeriod: flexible.generalTerms?.deliveryPeriod || q.deliveryTerms || DEFAULT_GENERAL_TERMS.deliveryPeriod,
      paymentTerms: flexible.generalTerms?.paymentTerms || q.paymentTerms || DEFAULT_GENERAL_TERMS.paymentTerms,
      installationCommissioning: flexible.generalTerms?.installationCommissioning || DEFAULT_GENERAL_TERMS.installationCommissioning,
      unloadingStorage: flexible.generalTerms?.unloadingStorage || q.customerScope || DEFAULT_GENERAL_TERMS.unloadingStorage,
      civilElectricalWorks: flexible.generalTerms?.civilElectricalWorks || DEFAULT_GENERAL_TERMS.civilElectricalWorks,
      warrantyTerms: flexible.generalTerms?.warrantyTerms || q.warrantyTerms || DEFAULT_GENERAL_TERMS.warrantyTerms,
      importantNote: flexible.generalTerms?.importantNote || DEFAULT_GENERAL_TERMS.importantNote
    };
    flexible.generalTerms = resolvedGeneralTerms;

    const mappedItems = (q.items && q.items.length > 0)
      ? q.items.map(it => {
          const specs = parseItemSpecs(it.itemSpecsJson);
          const itemModelCode = specs.modelCode || it.product?.itemCode || '';
          const matchedProd = findMatchingCatalogProduct(products, it.description, itemModelCode, it.productId);
          const detected = detectPresetForProduct(it.description || '', matchedProd?.itemCode || itemModelCode);
          return {
            productId: it.productId || matchedProd?.id || '',
            modelCode: itemModelCode || matchedProd?.itemCode || '',
            description: it.description,
            technicalScope: specs.technicalScope || matchedProd?.description || detected.defaultBullets,
            hsnCode: it.hsnCode || matchedProd?.hsnCode || detected.defaultHsn || '84279000',
            quantity: it.quantity,
            uom: specs.uom || 'NOS',
            unitRate: it.unitRate,
            gstPercent: it.gstPercent || 18.0,
            itemDeliveryRemark: specs.itemDeliveryRemark || q.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
            scopeManuallyEdited: Boolean(specs.technicalScope && specs.technicalScope.trim().length > 0),
            hsnManuallyEdited: Boolean(it.hsnCode && it.hsnCode.trim().length > 0),
            rateManuallyEdited: Number(it.unitRate) > 0
          };
        })
      : [
          {
            productId: '',
            modelCode: '',
            description: 'Material Handling Equipment',
            technicalScope: flexible.rows.map(r => `• ${r.parameter}: ${r.value}`).slice(0, 5).join('\n'),
            hsnCode: '84279000',
            quantity: 1,
            uom: 'NOS',
            unitRate: 24500,
            gstPercent: 18.0,
            itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
            scopeManuallyEdited: false,
            hsnManuallyEdited: false,
            rateManuallyEdited: false
          }
        ];

    const existingQNum = q.quotationNumber && /\d+$/i.test(q.quotationNumber.trim()) ? q.quotationNumber : '';

    setQuoteFormData({
      quotationNumber: existingQNum,
      leadId: q.leadId || '',
      customerId: q.customerId || '',
      shippingAddressId: q.shippingAddressId || '',
      plantName: q.plantName || '',
      customerName: q.customerName || '',
      customerCompany: q.customerCompany || '',
      customerEmail: q.customerEmail || '',
      customerPhone: q.customerPhone || '',
      customerAddress: q.customerAddress || '',
      customerGst: q.customerGst || '',
      stateCode: q.stateCode || 'MH',
      discountType: (flexible as any).discountType === 'PERCENT' ? 'PERCENT' : 'AMOUNT',
      discountValue: (flexible as any).discountType === 'PERCENT'
        ? Number((flexible as any).discountValue || 0)
        : Number(q.discountAmount || 0),
      discountAmount: q.discountAmount || 0,
      paymentTerms: resolvedGeneralTerms.paymentTerms,
      deliveryTerms: resolvedGeneralTerms.deliveryPeriod,
      validityDays: resolvedGeneralTerms.validityDays,
      warrantyTerms: resolvedGeneralTerms.warrantyTerms,
      freightTerms: resolvedGeneralTerms.freightInsurance,
      customerScope: resolvedGeneralTerms.unloadingStorage,
      inspectionTerms: q.inspectionTerms || 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
      formatPreference: flexible.formatPreference || 'STANDARD',
      flexibleSpecs: flexible,
      specsManuallyEdited: true,
      technicalMatrix: { ...STACKER_PRESET },
      items: mappedItems
    });
    setIsCreateQuoteOpen(true);
  };

  const handleOpenNewQuotation = async () => {
    setEditingQuote(null);
    setEditReason('');
    const defaultPreset = PRESET_MAP.HAND_PALLET_TRUCK;
    const defaultHptProd = findMatchingCatalogProduct(products, '', 'AHPT 2.5');
    const defaultOldMatch = preferOldSystemSpecs
      ? getPreferredOldSystemDescription(oldSystemSpecs, defaultHptProd, defaultHptProd?.itemCode || 'AHPT 2.5', defaultHptProd?.name).match
      : undefined;

    let nextQuotationNum = '';
    try {
      const nextRes = await axios.get('/api/quotations/next-number');
      nextQuotationNum = nextRes.data?.nextCeNumber || nextRes.data?.nextQuotationNumber || '';
    } catch {}
    if (nextQuotationNum && !/\d+$/i.test(nextQuotationNum.trim())) {
      nextQuotationNum = '';
    }

    setQuoteFormData({
      quotationNumber: nextQuotationNum,
      customerId: '',
      shippingAddressId: '',
      plantName: '',
      customerName: '',
      customerCompany: '',
      customerEmail: '',
      customerPhone: '',
      customerAddress: '',
      customerGst: '',
      stateCode: 'MH',
      discountType: 'AMOUNT',
      discountValue: 0,
      discountAmount: 0,
      paymentTerms: DEFAULT_GENERAL_TERMS.paymentTerms,
      deliveryTerms: DEFAULT_GENERAL_TERMS.deliveryPeriod,
      validityDays: DEFAULT_GENERAL_TERMS.validityDays,
      warrantyTerms: DEFAULT_GENERAL_TERMS.warrantyTerms,
      freightTerms: DEFAULT_GENERAL_TERMS.freightInsurance,
      customerScope: DEFAULT_GENERAL_TERMS.unloadingStorage,
      inspectionTerms: 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
      formatPreference: defaultPreset.defaultFormat,
      specsManuallyEdited: false,
      flexibleSpecs: {
        formatPreference: defaultPreset.defaultFormat,
        templateKey: defaultPreset.key,
        productCategoryTitle: defaultPreset.categoryTitle,
        standardCode: defaultPreset.standardCode,
        rows: buildSpecRowsForProduct(defaultHptProd, defaultPreset),
        installationCharges: defaultPreset.installationCharges,
        installationIncluded: defaultPreset.installationIncluded,
        siteScopeNotes: defaultPreset.siteScopeNotes,
        generalTerms: { ...DEFAULT_GENERAL_TERMS }
      },
      items: [
        {
          productId: defaultHptProd?.id || '',
          modelCode: defaultHptProd?.itemCode || 'AHPT 2.5',
          description: defaultHptProd?.name || 'AEPL Manual Hydraulic Hand Pallet Truck 2.5 Ton (AHPT 2.5)',
          technicalScope: defaultOldMatch?.record.formattedDescription || defaultHptProd?.description || defaultPreset.defaultBullets,
          hsnCode: defaultHptProd?.hsnCode || defaultPreset.defaultHsn,
          quantity: 1,
          uom: defaultHptProd?.unit || 'NOS',
          unitRate: defaultHptProd?.basePrice || defaultPreset.defaultRate,
          gstPercent: defaultHptProd?.gstRate || 18.0,
          itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
          scopeManuallyEdited: false,
          hsnManuallyEdited: false,
          rateManuallyEdited: false
        }
      ]
    });
    setIsCreateQuoteOpen(true);
  };

  const handleSaveQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const firstItem = quoteFormData.items?.[0];
      const flexibleToSave = quoteFormData.flexibleSpecs || normalizeFlexibleSpecs(undefined, firstItem?.description, firstItem?.modelCode);
      flexibleToSave.formatPreference = quoteFormData.formatPreference || flexibleToSave.formatPreference || 'STANDARD';

      const sanitizePacking = (val?: string) => {
        if (!val || val.includes('Nil') || val.includes('Included')) return '3% Extra';
        return val;
      };

      // Sync Estimated Delivery Period with equipment items' Remark (Delivery) column
      const equipmentDeliveryRemarks: string[] = [];
      for (const it of (quoteFormData.items || [])) {
        if (/\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/i.test(String(it.description || ''))) continue;
        const r = String(it.itemDeliveryRemark || '').trim();
        if (r && r !== '-' && r.toLowerCase() !== 'n/a' && r.toLowerCase() !== 'ex-works wagholi pune' && !equipmentDeliveryRemarks.includes(r)) {
          equipmentDeliveryRemarks.push(r);
        }
      }
      const syncedDeliveryPeriod = equipmentDeliveryRemarks.length > 0
        ? equipmentDeliveryRemarks.join(' / ')
        : (flexibleToSave.generalTerms?.deliveryPeriod || quoteFormData.deliveryTerms || DEFAULT_GENERAL_TERMS.deliveryPeriod);

      const generalTermsToSave: GeneralTermsAndConditions = {
        priceBasis: flexibleToSave.generalTerms?.priceBasis || DEFAULT_GENERAL_TERMS.priceBasis,
        taxTerms: flexibleToSave.generalTerms?.taxTerms || DEFAULT_GENERAL_TERMS.taxTerms,
        packingTerms: sanitizePacking(flexibleToSave.generalTerms?.packingTerms),
        freightInsurance: flexibleToSave.generalTerms?.freightInsurance || quoteFormData.freightTerms || DEFAULT_GENERAL_TERMS.freightInsurance,
        validityDays: Number(flexibleToSave.generalTerms?.validityDays || quoteFormData.validityDays) || DEFAULT_GENERAL_TERMS.validityDays,
        deliveryPeriod: syncedDeliveryPeriod,
        paymentTerms: flexibleToSave.generalTerms?.paymentTerms || quoteFormData.paymentTerms || DEFAULT_GENERAL_TERMS.paymentTerms,
        installationCommissioning: flexibleToSave.generalTerms?.installationCommissioning || DEFAULT_GENERAL_TERMS.installationCommissioning,
        unloadingStorage: flexibleToSave.generalTerms?.unloadingStorage || quoteFormData.customerScope || DEFAULT_GENERAL_TERMS.unloadingStorage,
        civilElectricalWorks: flexibleToSave.generalTerms?.civilElectricalWorks || DEFAULT_GENERAL_TERMS.civilElectricalWorks,
        warrantyTerms: flexibleToSave.generalTerms?.warrantyTerms || quoteFormData.warrantyTerms || DEFAULT_GENERAL_TERMS.warrantyTerms,
        importantNote: flexibleToSave.generalTerms?.importantNote || DEFAULT_GENERAL_TERMS.importantNote
      };
      flexibleToSave.generalTerms = generalTermsToSave;
      if (currentUser && !(flexibleToSave as any).createdByUserId) {
        (flexibleToSave as any).createdByUserId = currentUser.id;
        (flexibleToSave as any).createdByName = currentUser.name;
      }

      const liveTotals = calculateQuoteTotals();
      (flexibleToSave as any).discountType = quoteFormData.discountType === 'PERCENT' ? 'PERCENT' : 'AMOUNT';
      (flexibleToSave as any).discountValue = Number(quoteFormData.discountValue ?? quoteFormData.discountAmount) || 0;

      const payload = {
        ...quoteFormData,
        discountType: (flexibleToSave as any).discountType,
        discountValue: (flexibleToSave as any).discountValue,
        discountAmount: liveTotals.discountAmt,
        paymentTerms: generalTermsToSave.paymentTerms,
        deliveryTerms: generalTermsToSave.deliveryPeriod,
        validityDays: generalTermsToSave.validityDays,
        warrantyTerms: generalTermsToSave.warrantyTerms,
        freightTerms: generalTermsToSave.freightInsurance,
        customerScope: generalTermsToSave.unloadingStorage,
        specificationsNotes: JSON.stringify(flexibleToSave),
        items: quoteFormData.items.map((it: any) => {
          const hasExplicitCode = Boolean(String(it.modelCode || '').trim());
          const matchedProd = findMatchingCatalogProduct(products, it.description, it.modelCode, hasExplicitCode ? it.productId : undefined);
          return {
            productId: (hasExplicitCode ? it.productId : undefined) || matchedProd?.id || undefined,
            description: it.description,
            hsnCode: it.hsnCode || matchedProd?.hsnCode || '84279000',
            quantity: Number(it.quantity) || 1,
            unitRate: Number(it.unitRate) || 0,
            gstPercent: Number(it.gstPercent) || 18.0,
            itemSpecsJson: JSON.stringify({
              modelCode: it.modelCode || matchedProd?.itemCode || '',
              technicalScope: it.technicalScope || '',
              uom: it.uom || 'NOS',
              itemDeliveryRemark: it.itemDeliveryRemark || quoteFormData.deliveryTerms
            })
          };
        })
      };

      if (editingQuote) {
        const res = await axios.put(`/api/quotations/${editingQuote.id}`, {
          ...payload,
          editReason: editReason.trim() || 'Specification / Price adjustment',
          editedByName: currentUser?.name || 'Sales Engineer'
        });
        const updatedQuote = res.data.quotation;
        if (viewQuotation && viewQuotation.id === editingQuote.id) {
          handleOpenViewQuotation(updatedQuote);
        }
        setEditingQuote(null);
        setIsCreateQuoteOpen(false);
        fetchSalesData();

        if (res.data.isRevisedAfterSend && res.data.revisionInfo) {
          const rev = res.data.revisionInfo;
          const openNow = window.confirm(
            `✅ Negotiated Revision ${rev.revisionCode} Recorded!\n\n` +
            `Quotation Ref: ${rev.previousQuotationNumber} → ${rev.newQuotationNumber}\n` +
            `Commercial Total: ₹${Number(rev.previousGrandTotal || 0).toLocaleString('en-IN')} → ₹${Number(rev.newGrandTotal || 0).toLocaleString('en-IN')}\n` +
            `Reason: ${rev.editReason}\n\n` +
            `Click OK to open the Revised Email Composer now so you can customize the cover note and dispatch ${rev.newQuotationNumber} to the customer.`
          );
          if (openNow && updatedQuote) {
            handleOpenDispatchModal(updatedQuote);
          }
          return;
        } else {
          const syncInfo = res.data.productMasterSync;
          const syncNote = syncInfo && (syncInfo.created?.length > 0 || syncInfo.updated?.length > 0)
            ? `\n\n✨ Product Master Auto-Synced (${syncInfo.created?.length || 0} added, ${syncInfo.updated?.length || 0} updated).`
            : '';
          alert(`Formal Engineering Quotation ${updatedQuote?.quotationNumber || editingQuote.quotationNumber} updated successfully!${syncNote}`);
          return;
        }
      } else {
        const res = await axios.post('/api/quotations', payload);
        const syncInfo = res.data.productMasterSync;
        const syncNote = syncInfo && (syncInfo.created?.length > 0 || syncInfo.updated?.length > 0)
          ? `\n\n✨ Product Master Auto-Synced (${syncInfo.created?.length || 0} added, ${syncInfo.updated?.length || 0} updated).`
          : '';
        alert(`Formal Engineering Quotation generated successfully as Draft!${syncNote}\n\n🛡️ [Safe Testing Mode Active]: Saved internally in CPQ engine. No email was sent to customer.`);
        if (res.data.quotation) {
          handleOpenViewQuotation(res.data.quotation);
        }
      }
      setIsCreateQuoteOpen(false);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error saving quotation: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleConfirmDeleteQuotation = async () => {
    if (!deletingQuote) return;
    const presetLabels: Record<string, string> = {
      CREATED_BY_MISTAKE: 'Created by mistake / Wrongly entered',
      INTERNAL_TESTING: 'Internal system testing / Dummy quote',
      CLIENT_REQUIREMENTS_REVISED: 'Customer requirements revised / Superseded by new quote',
      CLIENT_CANCELLED: 'Customer cancelled requirement / Project deferred',
      OTHER: 'Other logical reason'
    };

    const presetText = presetLabels[deleteReasonPreset] || deleteReasonPreset;
    const finalReason = deleteCustomReason.trim() 
      ? `${presetText}: ${deleteCustomReason.trim()}` 
      : presetText;

    try {
      setIsDeletingQuote(true);
      await axios.delete(`/api/quotations/${deletingQuote.id}`, {
        data: {
          reason: finalReason,
          deletedByName: currentUser?.name || 'Sales Engineer',
          revertLeadStage: true
        }
      });

      alert(`Quotation ${deletingQuote.quotationNumber} deleted successfully.\nReason recorded in audit history.`);
      setDeletingQuote(null);
      setDeleteCustomReason('');
      fetchSalesData();
    } catch (err: any) {
      alert(`Error deleting quotation: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDeletingQuote(false);
    }
  };

  const handleExecuteApproval = async () => {
    if (!approvalActionModal) return;
    const { quote, action } = approvalActionModal;
    try {
      if (action === 'SUBMIT') {
        await axios.post(`/api/quotations/${quote.id}/submit-for-approval`, {
          submittedByName: currentUser?.name || 'Sales Engineer'
        });
        alert(`Quotation ${quote.quotationNumber} submitted for Stage 1 (Sales Manager) approval!`);
      } else if (action === 'APPROVE_MANAGER') {
        await axios.post(`/api/quotations/${quote.id}/approve-manager`, {
          managerName: currentUser?.name || 'Sales Manager',
          notes: approvalNotes || 'Approved technical and commercial scope.'
        });
        alert(`Stage 1 Approval granted! Quotation ${quote.quotationNumber} forwarded to Management for Stage 2 approval.`);
      } else if (action === 'APPROVE_MANAGEMENT') {
        const res = await axios.post(`/api/quotations/${quote.id}/approve-management`, {
          adminName: currentUser?.name || 'Managing Director',
          notes: approvalNotes || 'Final Management approval granted.'
        });
        const sync = res.data.productMasterSync;
        let syncMsg = '';
        if (sync && (sync.created?.length > 0 || sync.updated?.length > 0)) {
          const parts = [];
          if (sync.created?.length > 0) parts.push(`✨ Added ${sync.created.length} new product(s) to Product Master:\n• ${sync.created.join('\n• ')}`);
          if (sync.updated?.length > 0) parts.push(`🔄 Updated ${sync.updated.length} existing product(s) with latest specs & rates:\n• ${sync.updated.join('\n• ')}`);
          syncMsg = `\n\nAutomated Product Master Sync:\n${parts.join('\n\n')}`;
        }
        alert(`Stage 2 Final Approval granted! Quotation ${quote.quotationNumber} is now APPROVED for dispatch to customer!${syncMsg}`);
      } else if (action === 'REJECT') {
        await axios.post(`/api/quotations/${quote.id}/reject-approval`, {
          reviewerName: currentUser?.name || 'Reviewer',
          reviewerRole: currentUser?.role || 'MANAGER',
          reason: approvalNotes || 'Revision required before approval.'
        });
        alert(`Quotation ${quote.quotationNumber} returned to Draft state for revisions.`);
      }

      setApprovalActionModal(null);
      setApprovalNotes('');
      fetchSalesData();
      if (viewQuotation && viewQuotation.id === quote.id) {
        setViewQuotation(null);
      }
    } catch (err: any) {
      alert(`Approval workflow error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSyncQuoteProductsToMaster = async (quote: Quotation) => {
    try {
      const res = await axios.post(`/api/quotations/${quote.id}/sync-products-to-master`, {
        authorName: currentUser?.name || 'Executive Sync'
      });
      const sync = res.data.syncResult;
      let summary = 'All equipment items from this quotation are already present and up-to-date in Central Product Master.';
      if (sync && (sync.created?.length > 0 || sync.updated?.length > 0)) {
        const parts = [];
        if (sync.created?.length > 0) parts.push(`✨ Created ${sync.created.length} new product master(s):\n• ${sync.created.join('\n• ')}`);
        if (sync.updated?.length > 0) parts.push(`🔄 Updated ${sync.updated.length} existing product(s) with latest specifications & pricing:\n• ${sync.updated.join('\n• ')}`);
        summary = parts.join('\n\n');
      }
      alert(`Product Master Synchronized!\n\nQuotation: ${quote.quotationNumber}\n\n${summary}`);
      fetchSalesData();
    } catch (err: any) {
      alert(`Sync failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const buildDispatchCoverPreset = (
    q: Quotation,
    presetKey: 'POST_PHONE' | 'SPECIAL_PRICE' | 'SPECS_AMC' | 'FOLLOWUP' | 'STANDARD_INITIAL'
  ) => {
    const specsMeta = parseQuoteSpecsMeta(q);
    const rev = specsMeta.latestRevision;
    const customerGreeting = q.customerName
      ? (q.customerName.toLowerCase().includes('sir') || q.customerName.toLowerCase().includes('madam')
          ? `Dear ${q.customerName},`
          : `Dear ${q.customerName} Sir / Madam,`)
      : 'Dear Sir / Madam,';
    const equipName = q.items?.[0]?.description || 'Material Handling Equipment';
    const rawBasic = (q.taxableAmount && q.taxableAmount > 0)
      ? q.taxableAmount
      : ((q.subTotal && q.subTotal > 0)
        ? q.subTotal
        : (q.grandTotal ? Math.round((q.grandTotal || 0) / 1.18) : 0));
    const basicStr = `₹${Number(rawBasic).toLocaleString('en-IN')}`;
    const totalStr = `${basicStr} (+ 18% GST additional)`;

    if (presetKey === 'POST_PHONE') {
      const reasonLine = rev?.editReason && rev.editReason !== 'Post-negotiation commercial revision'
        ? `Incorporating ${rev.editReason.trim()}, please find enclosed our revised negotiated quotation ${q.quotationNumber} (${totalStr}) for ${equipName}.`
        : `As discussed over the phone, please find enclosed our revised negotiated quotation ${q.quotationNumber} (${totalStr}) for ${equipName}.`;
      return `${customerGreeting}\n\n${reasonLine}\n\nAll updated commercial terms, itemized scope, and technical specifications have been incorporated into the attached revised PDF quotation for your kind review and Purchase Order approval.\n\nPlease feel free to connect with us directly for any further clarification.`;
    }
    if (presetKey === 'SPECIAL_PRICE') {
      return `${customerGreeting}\n\nFurther to our commercial discussion, as a special goodwill gesture for your esteemed organization, we have revised our pricing to our best final negotiated offer of Basic ${basicStr} (+ 18% GST additional) under Quotation ${q.quotationNumber}.\n\nPlease find the revised official quotation PDF attached along with the updated commercial overview below.\n\nWe look forward to receiving your valued Purchase Order at the earliest so we can block immediate production slot and dispatch schedule.`;
    }
    if (presetKey === 'SPECS_AMC') {
      return `${customerGreeting}\n\nAs discussed during our review, please find enclosed our revised quotation ${q.quotationNumber} (${totalStr}) for ${equipName} with updated technical specifications and AMC / warranty support terms included.\n\nThe detailed schedule of equipment, engineering specifications, and terms are enclosed in the attached PDF for your kind evaluation and approval.\n\nKindly review and let us know if you would like to schedule a quick call to finalize the PO.`;
    }
    if (presetKey === 'FOLLOWUP') {
      return `${customerGreeting}\n\nWe hope you are doing well.\n\nPlease find re-attached our latest quotation ${q.quotationNumber} (${totalStr}) for ${equipName} for your ready reference.\n\nKindly let us know if you need any further technical clarifications, GA drawings, or commercial discussion to take this requirement forward.\n\nWe look forward to your positive response.`;
    }
    return `${customerGreeting}\n\nWe are pleased to submit our official quotation ${q.quotationNumber} regarding your machinery requirement.\n\nPlease review our enclosed proposal and the commercial overview below. The official approved quotation document is attached in PDF for your kind evaluation and purchase order processing.\n\nOur engineering sales team is at your disposal for any technical or commercial clarifications.`;
  };

  // Helper to resolve the assigned sales engineer's name and email for CC inclusion
  const resolveQuotationSalesEmail = React.useCallback((q: Quotation): { name: string; email: string } | null => {
    const leadAny = (q as any).lead;
    if (leadAny?.assignedUser?.email) {
      return {
        name: leadAny.assignedUser.name || leadAny.assignedTo || 'Sales Engineer',
        email: leadAny.assignedUser.email.trim().toLowerCase()
      };
    }
    if (leadAny?.assignedUserId) {
      const matched = staffMembers.find((u) => u.id === leadAny.assignedUserId);
      if (matched?.email) {
        return { name: matched.name, email: matched.email.trim().toLowerCase() };
      }
    }
    if (leadAny?.assignedTo && leadAny.assignedTo.trim() && leadAny.assignedTo.trim() !== 'Sales Engineering Team') {
      const cleanName = leadAny.assignedTo.trim();
      const matched = staffMembers.find((u) => u.name.trim().toLowerCase() === cleanName.toLowerCase());
      if (matched?.email) {
        return { name: matched.name, email: matched.email.trim().toLowerCase() };
      }
    }
    if (q.specificationsNotes) {
      try {
        const specs = JSON.parse(q.specificationsNotes);
        if (specs.createdByUserId) {
          const matched = staffMembers.find((u) => u.id === specs.createdByUserId);
          if (matched?.email) return { name: matched.name, email: matched.email.trim().toLowerCase() };
        }
        const rawName = (specs.salesEngineer || specs.createdByName || specs.approval?.submittedBy || specs.lastDispatch?.senderName || '').trim();
        if (rawName && rawName !== 'Sales Operations' && rawName !== 'Sales Engineer') {
          const matched = staffMembers.find((u) => u.name.trim().toLowerCase() === rawName.toLowerCase());
          if (matched?.email) return { name: matched.name, email: matched.email.trim().toLowerCase() };
        }
      } catch {}
    }
    if (currentUser?.email && currentUser.email.includes('@aguatech.in') && currentUser.email !== 'info@aguatech.in') {
      return { name: currentUser.name || 'Sales Engineer', email: currentUser.email.trim().toLowerCase() };
    }
    return null;
  }, [staffMembers, currentUser]);

  const handleOpenDispatchModal = (q: Quotation) => {
    const specsMeta = parseQuoteSpecsMeta(q);
    const isRevised = Boolean(specsMeta.isRevisedAfterSend || specsMeta.revisionCode || /-R\d+$/i.test(q.quotationNumber));
    const isAlreadySent = q.status === 'SENT' || Boolean(specsMeta.lastDispatch?.dispatchedAt);
    const preferredFormat = specsMeta.formatPreference === 'TECHNO_COMMERCIAL' || specsMeta.formatPreference === 'STANDARD'
      ? specsMeta.formatPreference
      : (quotationFormat || 'STANDARD');

    setDispatchingQuote(q);
    setDispatchSenderUserId(resolveDefaultSenderUserId(q, specsMeta));
    setDispatchFormat(preferredFormat);
    setDispatchRecipientEmail(q.customerEmail || specsMeta.lastDispatch?.toEmail || (q as any).lead?.email || '');
    const resolvedCust = resolveCustomerRecord(q.customerId, q.customerCompany || q.customerName, q.customer);
    const defaultPlant =
      (q.shippingAddressId && resolvedCust?.shippingAddresses?.find(p => p.id === q.shippingAddressId)) ||
      (q.plantName && resolvedCust?.shippingAddresses?.find(p => p.plantName?.trim().toLowerCase() === q.plantName?.trim().toLowerCase())) ||
      resolvedCust?.shippingAddresses?.find(p => p.isDefault) ||
      resolvedCust?.shippingAddresses?.[0];
    setDispatchPlantId(q.shippingAddressId || defaultPlant?.id || '');
    setDispatchPlantName(q.plantName || defaultPlant?.plantName || '');

    // Auto-resolve sales engineer and build default CC list (preserving existing CCs & guaranteeing salesperson)
    const salesRep = resolveQuotationSalesEmail(q);
    const existingCc = specsMeta.lastDispatch?.ccEmail || '';
    const ccList: string[] = [];
    const addUniqueEmail = (raw: string) => {
      raw.split(/[;,]+/).map(s => s.trim()).filter(Boolean).forEach(em => {
        if (!ccList.some(existing => existing.toLowerCase() === em.toLowerCase())) {
          ccList.push(em);
        }
      });
    };

    if (existingCc) {
      addUniqueEmail(existingCc);
    }
    // Guarantee marketing@aguatech.in is always in CC
    if (!ccList.some(e => e.toLowerCase() === 'marketing@aguatech.in')) {
      ccList.unshift('marketing@aguatech.in');
    }
    // Guarantee assigned individual sales engineer is included in CC
    if (salesRep?.email && !ccList.some(e => e.toLowerCase() === salesRep.email.toLowerCase())) {
      ccList.push(salesRep.email);
    }

    setDispatchCcEmail(ccList.join(', '));

    const threadInfo = resolveClientEmailThread(q);
    setDispatchThreadInfo(threadInfo);
    setDispatchStartNewThread(false);
    setDispatchExtraFiles([]);

    if (threadInfo.hasExistingThread && threadInfo.rootSubject) {
      setDispatchSubject(`Re: ${threadInfo.rootSubject}`);
    } else if (isRevised) {
      setDispatchSubject(`Re: Revised Negotiated Quotation ${q.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`);
    } else if (isAlreadySent) {
      setDispatchSubject(`Re: Quotation ${q.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`);
    } else {
      setDispatchSubject(`Quotation ${q.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`);
    }

    if (isRevised) {
      setDispatchCoverNote(buildDispatchCoverPreset(q, 'POST_PHONE'));
    } else if (isAlreadySent) {
      setDispatchCoverNote(buildDispatchCoverPreset(q, 'FOLLOWUP'));
    } else {
      setDispatchCoverNote(buildDispatchCoverPreset(q, 'STANDARD_INITIAL'));
    }
  };

  const handleOpenInboxRepliesModal = async (q: Quotation, liveScan = true) => {
    setInboxReplyQuote(q);
    setInboxLoading(true);
    setReplyToEmail(q.customerEmail || (q as any).lead?.email || '');
    const resolvedReplyCust = resolveCustomerRecord(q.customerId, q.customerCompany || q.customerName, q.customer);
    const defaultReplyPlant =
      (q.shippingAddressId && resolvedReplyCust?.shippingAddresses?.find(p => p.id === q.shippingAddressId)) ||
      (q.plantName && resolvedReplyCust?.shippingAddresses?.find(p => p.plantName?.trim().toLowerCase() === q.plantName?.trim().toLowerCase())) ||
      resolvedReplyCust?.shippingAddresses?.find(p => p.isDefault) ||
      resolvedReplyCust?.shippingAddresses?.[0];
    setReplyPlantId(q.shippingAddressId || defaultReplyPlant?.id || '');
    setReplyPlantName(q.plantName || defaultReplyPlant?.plantName || '');

    // Guarantee assigned sales engineer and marketing in CC for Customer Replies
    const salesRep = resolveQuotationSalesEmail(q);
    const replyCcList = ['marketing@aguatech.in'];
    if (salesRep?.email && !replyCcList.some(e => e.toLowerCase() === salesRep.email.toLowerCase())) {
      replyCcList.push(salesRep.email);
    }
    setReplyCcEmail(replyCcList.join(', '));
    const specsMeta = parseQuoteSpecsMeta(q);
    setReplySenderUserId(resolveDefaultSenderUserId(q, specsMeta));
    setReplyPdfFormat(specsMeta.formatPreference === 'STANDARD' ? 'STANDARD' : 'TECHNO_COMMERCIAL');
    setReplyExtraFiles([]);
    setInboxThreadInfo(null);
    setInboxGmailThreads([]);
    setSelectedGmailThread(null);

    try {
      const res = await axios.get(`/api/quotations/${q.id}/inbox-replies`, {
        params: { liveScan: liveScan ? 'true' : 'false' }
      });
      const data = res.data;
      setInboxReplies(data.replies || []);
      setInboxLiveStatus(data.liveScanStatus || null);
      setInboxSuggestion(data.suggestion || null);
      setSelectedInboxReply(data.latestReply || null);
      setInboxThreadInfo(data.emailThread || null);
      setInboxGmailThreads(Array.isArray(data.gmailThreadMatches) ? data.gmailThreadMatches : []);
      setReplyToEmail(data.latestReply?.fromEmail || data.customerEmail || q.customerEmail || '');
      if (data.suggestion) {
        setReplySubject(data.suggestion.suggestedSubject || `Re: Quotation ${q.quotationNumber} - Aguatech Engineers Pvt. Ltd.`);
        setReplyBody(data.suggestion.suggestedBody || '');
        setReplyIntentLabel(data.suggestion.intentLabel || 'COMMERCIAL COMMUNICATION');
        setReplyAttachPdf(Boolean(data.suggestion.recommendAttachPdf));
      }
    } catch (err: any) {
      alert(`Could not load customer inbox replies: ${err.response?.data?.error || err.message}`);
    } finally {
      setInboxLoading(false);
    }
  };

  const handleSendCustomerReply = async () => {
    if (!inboxReplyQuote) return;
    if (!replyToEmail.trim()) {
      alert('Please enter the customer recipient email address.');
      return;
    }
    if (!replyBody.trim()) {
      alert('Please enter your reply message before sending.');
      return;
    }
    try {
      setIsSendingReply(true);
      const res = await axios.post(`/api/quotations/${inboxReplyQuote.id}/send-reply`, {
        to: replyToEmail.trim(),
        cc: replyCcEmail.trim() || undefined,
        subject: replySubject.trim(),
        replyBody,
        attachLatestPdf: replyAttachPdf,
        format: replyPdfFormat,
        shippingAddressId: replyPlantId && replyPlantId !== '__NEW__' ? replyPlantId : undefined,
        plantName: replyPlantName.trim() || undefined,
        inReplyTo: selectedGmailThread?.messageId || selectedInboxReply?.messageId || undefined,
        reanchorThread: Boolean(selectedGmailThread),
        threadRootSubject: selectedGmailThread?.rootSubject || undefined,
        threadReferences: Array.isArray(selectedGmailThread?.references) ? selectedGmailThread.references : undefined,
        intentLabel: replyIntentLabel,
        customerReplyFrom: selectedInboxReply?.from || undefined,
        customerReplyDate: selectedInboxReply?.formattedDate || undefined,
        customerReplySnippet: selectedInboxReply?.cleanBody || undefined,
        senderName: currentUser?.name || 'Sales Operations',
        selectedSenderUserId: replySenderUserId,
        senderUserId: currentUser?.id,
        senderEmail: currentUser?.email,
        extraAttachments: replyExtraFiles.map(({ filename, contentType, contentBase64 }) => ({
          filename,
          contentType,
          contentBase64
        }))
      }, { timeout: 60000 });

      const replyFrom = res.data.fromEmail || 'info@aguatech.in';
      const mode = res.data.dispatchedMode === 'LIVE'
        ? `Live Dispatched via Google Workspace (${replyFrom})`
        : '🛡️ Safe Testing Mode (Simulated log recorded)';
      const plantSaved = res.data.savedPlantInfo;
      const plantNote = plantSaved?.newlyAddedEmails?.length > 0
        ? `\n📌 Saved ${plantSaved.newlyAddedEmails.length} new email(s) to Plant "${plantSaved.plantName}" for future selection.`
        : '';
      alert(
        `✅ Branded Customer Reply Sent!\n\n` +
        `From: ${res.data.fromEmail || 'info@aguatech.in'}\n` +
        `To: ${res.data.recipientEmail}\n` +
        `Subject: ${res.data.subject}\n` +
        `Official Quotation PDF Attached: ${res.data.attachedPdf ? 'Yes' : 'No'}\n` +
        (replyExtraFiles.length > 0 ? `Extra Photos / Files Attached: ${replyExtraFiles.length} (${replyExtraFiles.map(f => f.filename).join(', ')})\n` : '') +
        `Mode: ${mode}${plantNote}`
      );
      setReplyExtraFiles([]);
      setInboxReplyQuote(null);
      fetchSalesData();
    } catch (err: any) {
      fetchSalesData();
      const msg = err.response?.data?.error || err.message;
      alert(
        msg === 'Network Error'
          ? 'Network connection interrupted while sending reply. Please refresh and check the Reply History before retrying so a duplicate email is not sent.'
          : `Error sending reply: ${msg}`
      );
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleSelectAttachmentFiles = async (
    fileList: FileList | null,
    existing: typeof dispatchExtraFiles,
    setter: React.Dispatch<React.SetStateAction<typeof dispatchExtraFiles>>
  ) => {
    if (!fileList || fileList.length === 0) return;
    const MAX_FILES = 10;
    const MAX_TOTAL_BYTES = 15 * 1024 * 1024; // 15 MB raw total
    const incoming = Array.from(fileList);
    if (existing.length + incoming.length > MAX_FILES) {
      alert(`You can attach up to ${MAX_FILES} photos/files per email.`);
      return;
    }

    let runningBytes = existing.reduce((sum, f) => sum + f.sizeBytes, 0);
    const newlyAdded: typeof dispatchExtraFiles = [];

    for (const file of incoming) {
      if (runningBytes + file.size > MAX_TOTAL_BYTES) {
        alert(`Total attachment size cannot exceed 15 MB so Gmail delivers reliably. "${file.name}" was skipped.`);
        continue;
      }
      runningBytes += file.size;

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
        reader.readAsDataURL(file);
      });

      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const isImg = (file.type || '').startsWith('image/');
      newlyAdded.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        contentBase64: base64,
        previewUrl: isImg ? dataUrl : undefined
      });
    }

    if (newlyAdded.length > 0) {
      setter([...existing, ...newlyAdded]);
    }
  };

  const handleExecuteDispatchQuote = async () => {
    if (!dispatchingQuote) return;
    if (!dispatchRecipientEmail.trim()) {
      alert('Please enter a recipient customer email address.');
      return;
    }
    try {
      setIsDispatching(true);
      const res = await axios.post(`/api/quotations/${dispatchingQuote.id}/send-to-customer`, {
        selectedFormat: dispatchFormat,
        recipientEmail: dispatchRecipientEmail.trim(),
        cc: dispatchCcEmail.trim() || undefined,
        emailSubject: dispatchSubject.trim(),
        emailBody: dispatchCoverNote,
        senderName: currentUser?.name || 'Sales Operations',
        selectedSenderUserId: dispatchSenderUserId,
        senderUserId: currentUser?.id,
        senderEmail: currentUser?.email,
        shippingAddressId: dispatchPlantId && dispatchPlantId !== '__NEW__' ? dispatchPlantId : undefined,
        plantName: dispatchPlantName.trim() || undefined,
        startNewThread: dispatchStartNewThread,
        inReplyTo: dispatchStartNewThread ? undefined : dispatchThreadInfo.inReplyTo,
        extraAttachments: dispatchExtraFiles.map(({ filename, contentType, contentBase64 }) => ({
          filename,
          contentType,
          contentBase64
        }))
      }, { timeout: 60000 });

      const senderFrom = res.data.fromEmail || 'info@aguatech.in';
      const mode = res.data.dispatchedMode === 'LIVE' 
        ? `Live Dispatched via Google SMTP (${senderFrom})` 
        : '🛡️ Safe Testing Mode (Simulated log recorded, no real email sent)';
      const extraInfo = res.data.extraAttachmentsCount > 0
        ? `\nAttached Photos / Files (${res.data.extraAttachmentsCount}): ${(res.data.extraAttachmentNames || []).join(', ')}`
        : '';
      const plantSaved = res.data.savedPlantInfo;
      const plantNote = plantSaved?.newlyAddedEmails?.length > 0
        ? `\n📌 Auto-saved ${plantSaved.newlyAddedEmails.length} email(s) to Plant "${plantSaved.plantName}" (${plantSaved.newlyAddedEmails.join(', ')}) for future selection.`
        : (plantSaved?.plantName ? `\n🏭 Connected Plant: ${plantSaved.plantName}` : '');
      alert(`Quotation ${dispatchingQuote.quotationNumber} dispatched successfully!\n\nFrom: ${senderFrom}\nTo: ${res.data.recipientEmail}\nCC: ${dispatchCcEmail || 'marketing@aguatech.in'}\nSelected Document: ${res.data.formatLabel}${extraInfo}\nDelivery Mode: ${mode}\nQuotation status updated to SENT.${plantNote}`);
      
      setDispatchExtraFiles([]);
      setDispatchingQuote(null);
      fetchSalesData();
      if (viewQuotation && viewQuotation.id === dispatchingQuote.id) {
        setViewQuotation(null);
      }
    } catch (err: any) {
      fetchSalesData();
      const msg = err.response?.data?.error || err.message;
      alert(
        msg === 'Network Error'
          ? 'Network connection interrupted while dispatching quotation. Please check if the quotation status already changed to SENT before retrying to avoid duplicate emails.'
          : `Error dispatching quotation: ${msg}`
      );
    } finally {
      setIsDispatching(false);
    }
  };

  // --- WHATSAPP DOCUMENT SHARING HELPERS & BUILDERS ---
  const formatWhatsAppPhone = (phone?: string): string => {
    if (!phone) return '';
    const digits = phone.replace(/[^0-9]/g, '');
    if (!digits) return '';
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return digits;
  };

  const getPublicApiBase = (): string => {
    if (axios.defaults.baseURL) {
      return axios.defaults.baseURL.replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined') {
      if (window.location.hostname.includes('pages.dev')) {
        return 'https://aguatech-flowerp-production.up.railway.app';
      }
      return window.location.origin;
    }
    return 'https://aguatech-flowerp-production.up.railway.app';
  };

  const buildQuotationWhatsAppText = (q: Quotation): string => {
    const base = getPublicApiBase();
    const pdfUrl = `${base}/api/quotations/${q.id}/pdf`;
    const custName = q.customerCompany || q.customerName || 'Valued Customer';
    const person = (q as any).contactPerson ? ` (${(q as any).contactPerson})` : '';
    const quoteNum = q.quotationNumber || 'AEPL Quotation';
    const dateStr = q.createdAt 
      ? new Date(q.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    const eqItems = (q.items || []).filter(
      (it) => !/\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/i.test(it.description || '')
    );
    const eqDesc = eqItems.length > 0
      ? eqItems.map((it) => `• *${it.description || 'Equipment'}* (Qty: ${it.quantity || 1})`).join('\n')
      : `• *${q.items?.[0]?.description || 'Material Handling Equipment'}* (Qty: 1)`;

    // Basic Price without GST
    const basicPrice = q.taxableAmount || q.subTotal || (q.items?.reduce((acc, it) => acc + (it.totalAmount || (it.unitRate || 0) * (it.quantity || 1)), 0)) || q.grandTotal;
    const formattedBasic = Math.round(basicPrice).toLocaleString('en-IN');

    const delivery = q.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 3-4 Weeks from Confirmed PO & Advance';
    const payment = q.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI';
    const warranty = q.warrantyTerms || '12 Months Comprehensive Factory Warranty';
    const validity = q.validityDays ? `${q.validityDays} Days` : '30 Days';

    return `*AGUATECH ENGINEERS PVT. LTD.*
_Industrial Automation & Material Handling Equipment_

Dear *${custName}*${person},
Thank you for contacting Aguatech Engineers. We are pleased to submit our formal commercial engineering proposal:

📄 *Quotation Ref:* *${quoteNum}*
📅 *Offer Date:* ${dateStr}
⏳ *Validity:* ${validity}

⚙️ *Equipment & Scope:*
${eqDesc}

💰 *Commercial Basic Offer:* *₹${formattedBasic}* (+ 18% GST additional)
⏱️ *Delivery Terms:* ${delivery}
💳 *Payment Terms:* ${payment}
🛡️ *Factory Warranty:* ${warranty}

📥 *Download Official Quotation PDF:*
${pdfUrl}

Please review the attached proposal. For any technical specifications or commercial queries, feel free to reply directly here.

*Aguatech Engineers Pvt. Ltd.*
Wagholi Works, Pune | +91 70309 14657
marketing@aguatech.in | www.aguatech.in`;
  };

  const buildOrderAcceptanceWhatsAppText = (o: SalesOrder): string => {
    const base = getPublicApiBase();
    const pdfUrl = `${base}/api/orders/${o.id}/pdf`;
    const custName = o.customerCompany || o.customerName || 'Valued Client';
    const orderNum = o.orderNumber || 'SO';
    const dateStr = o.orderDate 
      ? new Date(o.orderDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const poRef = o.customerPoNumber 
      ? `${o.customerPoNumber}${o.customerPoDate ? ` dt. ${new Date(o.customerPoDate).toLocaleDateString('en-IN')}` : ''}`
      : 'Confirmed Order';

    const orderItems = (o as any).items || o.quotation?.items || [];
    const eqDesc = orderItems.length > 0
      ? orderItems.map((it: any) => `• *${it.description}* (Qty: ${it.quantity})`).join('\n')
      : '• *Material Handling Equipment*';

    const orderVal = (o.totalAmount || (o as any).grandTotal || 0).toLocaleString('en-IN');
    const delivery = o.deliveryPromiseDate 
      ? new Date(o.deliveryPromiseDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : (o.deliveryTerms || 'As per confirmed production schedule');

    return `*AGUATECH ENGINEERS PVT. LTD.*
_Order Acceptance (OA) & Production Confirmation_

Dear *${custName}*,
We gratefully acknowledge receipt of your Purchase Order and confirm acceptance for manufacturing:

📄 *Order Acceptance Ref:* *${orderNum}*
📑 *Your PO Ref:* *${poRef}*
📅 *OA Date:* ${dateStr}

⚙️ *Manufactured Equipment:*
${eqDesc}

💰 *Confirmed Order Value:* *₹${orderVal}*
⏱️ *Delivery Promise:* ${delivery}

📥 *Download Official Order Acceptance (OA) PDF:*
${pdfUrl}

Our design and production team is scheduling shop floor routing. For manufacturing progress updates, reach our works desk at +91 70309 14657.

*Aguatech Engineers Pvt. Ltd.*
Pune Works: projects@aguatech.in`;
  };

  const buildProformaWhatsAppText = (o: SalesOrder): string => {
    const base = getPublicApiBase();
    const pdfUrl = `${base}/api/orders/${o.id}/proforma-pdf`;
    const custName = o.customerCompany || o.customerName || 'Valued Client';
    let orderMeta: Record<string, any> = {};
    if (o.specialInstructions) {
      try { orderMeta = JSON.parse(o.specialInstructions); } catch {}
    }
    const piNum = orderMeta.piNumber || (o.orderNumber ? o.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/00001');
    const dateStr = orderMeta.piDate || (o.orderDate ? new Date(o.orderDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN'));
    const totalVal = (o.totalAmount || (o as any).grandTotal || 0).toLocaleString('en-IN');
    const advVal = (orderMeta.advanceAmountRequested || o.advanceReceived || Math.round((o.totalAmount || (o as any).grandTotal || 0) * 0.5)).toLocaleString('en-IN');
    const poRef = o.customerPoNumber ? `Ref PO: *${o.customerPoNumber}*` : 'Confirmed Order';

    const orderItems = (o as any).items || o.quotation?.items || [];
    const eqDesc = orderItems.length > 0
      ? orderItems.map((it: any) => `• *${it.description}* (Qty: ${it.quantity})`).join('\n')
      : '• *Material Handling Equipment*';

    return `*AGUATECH ENGINEERS PVT. LTD.*
_Official Proforma Invoice (PI) & Commercial Advance Request_

Dear *${custName}*,
Please find our official Proforma Invoice towards your equipment order:

📄 *Proforma Invoice No:* *${piNum}*
📑 *Order Reference:* ${poRef}
📅 *PI Date:* ${dateStr}

⚙️ *Scope of Supply:*
${eqDesc}

💰 *Total Order Value:* *₹${totalVal}*
💵 *Advance Amount Requested:* *₹${advVal}*

🏦 *Bank Transfer RTGS / NEFT Details:*
• Beneficiary: *AGUATECH ENGINEERS PVT. LTD.*
• Bank Name: *HDFC Bank Ltd.*
• Account No: *50200062334808*
• Account Type: *Current Account*
• IFSC Code: *HDFC0000039*
• Branch: *Bhandarkar Road, Pune*

📥 *Download Proforma Invoice PDF:*
${pdfUrl}

Kindly remit the advance payment and share the UTR reference with us for immediate material procurement and production scheduling.

*Aguatech Engineers Pvt. Ltd.*
Accounts Desk: accounts@aguatech.in | +91 70309 14657`;
  };

  const buildInvoiceWhatsAppText = (inv: SalesInvoice): string => {
    const custName = inv.salesOrder?.customerCompany || inv.salesOrder?.customerName || 'Valued Client';
    const invNum = inv.invoiceNumber;
    const dateStr = inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');
    const grandTotal = inv.grandTotal.toLocaleString('en-IN');
    const taxable = inv.taxableAmount.toLocaleString('en-IN');
    const gstTotal = (inv.cgstAmount + inv.sgstAmount + inv.igstAmount).toLocaleString('en-IN');

    return `*AGUATECH ENGINEERS PVT. LTD.*
_Official GST Tax Invoice & Dispatch Advice_

Dear *${custName}*,
We are pleased to inform you that your machinery shipment has been invoiced and dispatched:

📄 *Tax Invoice No:* *${invNum}*
📅 *Invoice Date:* ${dateStr}
📑 *Customer GSTIN:* ${inv.customerGst || 'N/A'}

💰 *Commercial Breakdown:*
• Taxable Basic: ₹${taxable}
• Total GST (18%): ₹${gstTotal}
• *Invoice Grand Total:* *₹${grandTotal}*

🚚 *Transit & Logistics:*
• Transporter: *${inv.transporterName || 'By Road'}*
• Vehicle No: *${inv.vehicleNumber || 'N/A'}*
• LR Number: *${inv.lrNumber || 'N/A'}*
• E-Way Bill No: *${inv.eWayBillNumber || 'N/A'}*

For gate entry documentation or transit inquiries, contact our logistics desk at +91 70309 14657.

*Aguatech Engineers Pvt. Ltd.*
Wagholi Works, Pune | dispatch@aguatech.in`;
  };

  const buildChallanWhatsAppText = (dc: DeliveryChallan): string => {
    const custName = dc.salesOrder?.customerCompany || dc.salesOrder?.customerName || 'Consignee Client';
    const dcNum = dc.challanNumber;
    const dateStr = dc.challanDate ? new Date(dc.challanDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');

    return `*AGUATECH ENGINEERS PVT. LTD.*
_Delivery Challan & Dispatch Gate Pass (Rule 55 - Capital Goods)_

Dear *${custName}*,
Your machinery shipment has been cleared and dispatched from our Wagholi Works:

📄 *Challan No:* *${dcNum}*
📅 *Dispatch Date:* ${dateStr}
⚙️ *Dispatched Equipment:* *${dc.itemsSummary || 'Capital Machinery & Material Handling Equipment'}*

🚚 *Transporter:* *${dc.transporterName || 'By Road'}*
🚛 *Vehicle Number:* *${dc.vehicleNumber || 'N/A'}*
📞 *Driver Contact:* *${dc.driverPhone || 'N/A'}*
🎫 *E-Way Bill:* *${dc.eWayBillNumber || 'N/A'}*

Please arrange for forklift/hydra unloading at site upon vehicle arrival.
For logistics support: +91 70309 14657

*Aguatech Engineers Pvt. Ltd.*
Wagholi Plant, Pune`;
  };

  const handleOpenWhatsAppShareForQuotation = (q: Quotation) => {
    const phone = q.customerPhone || '';
    const message = buildQuotationWhatsAppText(q);
    const base = getPublicApiBase();
    setWhatsAppShareModal({
      isOpen: true,
      docType: 'QUOTATION',
      docTitle: 'Quotation Proposal',
      docNumber: q.quotationNumber || 'Quotation',
      customerName: q.customerCompany || q.customerName || 'Customer',
      recipientPhone: phone,
      message,
      pdfUrl: `${base}/api/quotations/${q.id}/pdf`
    });
  };

  const handleOpenWhatsAppShareForOrder = (o: SalesOrder, mode: 'OA' | 'PI') => {
    const phone = o.customerPhone || '';
    const base = getPublicApiBase();
    if (mode === 'OA') {
      const message = buildOrderAcceptanceWhatsAppText(o);
      setWhatsAppShareModal({
        isOpen: true,
        docType: 'ORDER_ACCEPTANCE',
        docTitle: 'Order Acceptance (OA)',
        docNumber: o.orderNumber || 'SO',
        customerName: o.customerCompany || o.customerName || 'Customer',
        recipientPhone: phone,
        message,
        pdfUrl: `${base}/api/orders/${o.id}/pdf`
      });
    } else {
      let orderMeta: Record<string, any> = {};
      if (o.specialInstructions) {
        try { orderMeta = JSON.parse(o.specialInstructions); } catch {}
      }
      const piNum = orderMeta.piNumber || (o.orderNumber ? o.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/00001');
      const message = buildProformaWhatsAppText(o);
      setWhatsAppShareModal({
        isOpen: true,
        docType: 'PROFORMA_INVOICE',
        docTitle: 'Proforma Invoice (PI)',
        docNumber: piNum,
        customerName: o.customerCompany || o.customerName || 'Customer',
        recipientPhone: phone,
        message,
        pdfUrl: `${base}/api/orders/${o.id}/proforma-pdf`
      });
    }
  };

  const handleOpenWhatsAppShareForInvoice = (inv: SalesInvoice) => {
    const phone = inv.salesOrder?.customerPhone || '';
    const message = buildInvoiceWhatsAppText(inv);
    setWhatsAppShareModal({
      isOpen: true,
      docType: 'TAX_INVOICE',
      docTitle: 'GST Tax Invoice',
      docNumber: inv.invoiceNumber,
      customerName: inv.salesOrder?.customerCompany || inv.salesOrder?.customerName || 'Customer',
      recipientPhone: phone,
      message
    });
  };

  const handleOpenWhatsAppShareForChallan = (dc: DeliveryChallan) => {
    const phone = dc.driverPhone || dc.salesOrder?.customerPhone || '';
    const message = buildChallanWhatsAppText(dc);
    setWhatsAppShareModal({
      isOpen: true,
      docType: 'DELIVERY_CHALLAN',
      docTitle: 'Delivery Challan',
      docNumber: dc.challanNumber,
      customerName: dc.salesOrder?.customerCompany || dc.salesOrder?.customerName || 'Customer',
      recipientPhone: phone,
      message
    });
  };

  const handleCopyWhatsAppMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    setWhatsAppCopied(true);
    setTimeout(() => setWhatsAppCopied(false), 2500);
  };

  const handleSendWhatsApp = (phone: string, text: string) => {
    const clean = formatWhatsAppPhone(phone);
    if (!clean || clean.length < 10) {
      alert('Please enter a valid recipient 10-digit mobile number.');
      return;
    }
    const url = `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleExecuteDeleteOrder = async () => {
    if (!deletingOrder) return;
    try {
      setIsDeletingOrder(true);
      await axios.delete(`/api/orders/${deletingOrder.id}`, {
        data: {
          reason: orderDeleteReason,
          deletedByName: currentUser?.name || 'Administrator'
        }
      });
      alert(`Sales Order ${deletingOrder.orderNumber} deleted/voided successfully.`);
      setDeletingOrder(null);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error deleting Sales Order: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDeletingOrder(false);
    }
  };

  const handleLaunchProductionProject = async (order: any) => {
    try {
      const res = await axios.post('/api/production/work-orders/from-sales-order', {
        salesOrderId: order.id,
        supervisor: 'Rajesh Patil (Shop Floor Lead)',
        targetDate: order.deliveryPromiseDate
      });

      alert(`🏭 Production Project Launched Successfully!\n\n• Project Number: ${res.data.projectNumber}\n• Internal Part Number: ${res.data.partNumber}\n• Linked Sales Order: ${order.orderNumber}\n\nWork Order and multi-stage shop floor routing have been initialized!`);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error launching production project: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleExecuteDeleteInvoice = (inv: SalesInvoice) => {
    const isTest = (inv.notes && inv.notes.includes('TEST ENTRY')) || inv.invoiceNumber.includes('002') || inv.invoiceNumber.includes('003') || inv.invoiceNumber.includes('004');
    setAuditModalConfig({
      isOpen: true,
      itemType: 'GST Tax Invoice',
      itemNumber: inv.invoiceNumber,
      partyName: inv.salesOrder?.customerCompany || 'Customer',
      amount: `₹${Number(inv.grandTotal || 0).toLocaleString('en-IN')}`,
      isTestEntry: Boolean(isTest),
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/orders/invoices/${inv.id}`, {
          data: {
            reasonCategory,
            reason: reasonText,
            deletedByName: currentUser?.name || 'Administrator',
            deletedByRole: currentUser?.role || 'ADMIN'
          }
        });
        alert(`Invoice ${inv.invoiceNumber} deleted and logged to Audit Register.`);
        fetchSalesData();
        fetchDeletedRecords();
      }
    });
  };

  const handleExecuteDeleteChallan = (ch: DeliveryChallan) => {
    const isTest = (ch.itemsSummary && ch.itemsSummary.includes('TEST ENTRY')) || ch.challanNumber.includes('003') || ch.challanNumber.includes('004') || ch.challanNumber.includes('005');
    setAuditModalConfig({
      isOpen: true,
      itemType: 'Delivery Challan',
      itemNumber: ch.challanNumber,
      partyName: ch.salesOrder?.customerCompany || 'Consignee',
      amount: ch.vehicleNumber,
      isTestEntry: Boolean(isTest),
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/orders/challans/${ch.id}`, {
          data: {
            reasonCategory,
            reason: reasonText,
            deletedByName: currentUser?.name || 'Administrator',
            deletedByRole: currentUser?.role || 'ADMIN'
          }
        });
        alert(`Delivery Challan ${ch.challanNumber} deleted and logged to Audit Register.`);
        fetchSalesData();
        fetchDeletedRecords();
      }
    });
  };

  const handleTriggerDeleteOrder = (o: SalesOrder) => {
    setAuditModalConfig({
      isOpen: true,
      itemType: 'Sales Order',
      itemNumber: o.orderNumber,
      partyName: o.customerCompany,
      amount: `₹${Number(o.totalAmount || 0).toLocaleString('en-IN')}`,
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/orders/${o.id}`, {
          data: {
            reasonCategory,
            reason: reasonText,
            deletedByName: currentUser?.name || 'Administrator',
            deletedByRole: currentUser?.role || 'ADMIN'
          }
        });
        alert(`Sales Order ${o.orderNumber} deleted/voided and logged to Audit Register.`);
        fetchSalesData();
        fetchDeletedRecords();
      }
    });
  };

  const handleOpenEditOrderModal = (order: SalesOrder) => {
    let orderMeta: Record<string, any> = {};
    if (order.specialInstructions) {
      try {
        orderMeta = JSON.parse(order.specialInstructions);
      } catch {
        orderMeta = { notes: order.specialInstructions };
      }
    }

    const billAddr = orderMeta.billingAddress || order.quotation?.customerAddress || (order as any).customer?.billingAddress || '';
    const shipAddr = orderMeta.shippingAddress || (order as any).customer?.shippingAddress || billAddr;
    const gstNo = orderMeta.customerGst || order.quotation?.customerGst || (order as any).customer?.gstin || '';
    const emailVal = orderMeta.customerEmail || (order as any).customer?.email || (order as any).quotation?.customerEmail || '';
    const poDateStr = order.customerPoDate ? new Date(order.customerPoDate).toISOString().slice(0, 10) : '';
    const oaDateStr = order.orderDate ? new Date(order.orderDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    const piNumVal = orderMeta.piNumber || (order.orderNumber ? order.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');
    const piDateVal = orderMeta.piDate || oaDateStr;
    const advPercentVal = orderMeta.advancePercent !== undefined ? Number(orderMeta.advancePercent) : 50;
    const advBasisVal = orderMeta.advanceBasis || 'BASIC';
    const panNoVal = orderMeta.panNo || (gstNo.length === 15 ? gstNo.slice(2, 12) : 'AAKFV4299E');

    setEditingOrder(order);
    setOrderEditForm({
      orderNumber: order.orderNumber || '',
      orderDate: oaDateStr,
      customerCompany: order.customerCompany || '',
      customerName: order.customerName || '',
      customerPhone: order.customerPhone || '',
      customerEmail: emailVal,
      customerGst: gstNo,
      billingAddress: billAddr,
      shippingAddress: shipAddr,
      customerPoNumber: order.customerPoNumber || '',
      customerPoDate: poDateStr,
      totalAmount: order.totalAmount || 0,
      advanceReceived: order.advanceReceived || 0,
      balanceAmount: order.balanceAmount || Math.max(0, (order.totalAmount || 0) - (order.advanceReceived || 0)),
      paymentTerms: order.paymentTerms || '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
      deliveryTerms: order.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 3-4 Weeks from Confirmed PO & Advance',
      status: order.status || 'CONFIRMED',
      specialInstructions: orderMeta.notes || (order.specialInstructions && !order.specialInstructions.startsWith('{') ? order.specialInstructions : ''),
      termsPreamble: orderMeta.termsPreamble || 'Terms and Conditions: As per terms outlined in our quotation, we confirm the same as under:',
      termsPriceBasis: orderMeta.termsPriceBasis || (order.quotation as any)?.priceBasis || 'Ex Works (Pune Factory)',
      termsGst: orderMeta.termsGst || ((order.quotation as any)?.gstRate ? `${(order.quotation as any).gstRate}% Extra as applicable` : '18% Extra as applicable'),
      termsPacking: orderMeta.termsPacking || (order.quotation as any)?.packingCharges || '3% Extra',
      termsFreight: orderMeta.termsFreight || order.quotation?.freightTerms || 'To Customer Scope',
      termsInsurance: orderMeta.termsInsurance || (order.quotation as any)?.insuranceScope || 'To Customer Scope',
      termsPayment: orderMeta.termsPayment || order.paymentTerms || order.quotation?.paymentTerms || '50% Advance & 50% Against delivery within 7 days',
      termsInstallation: orderMeta.termsInstallation || (order.quotation as any)?.installationCharges || 'Included',
      termsWarranty: orderMeta.termsWarranty || order.quotation?.warrantyTerms || '24 Months warranty against any Manufacturing Defect, not consider for misuse and consumable parts.',
      termsLdClause: orderMeta.termsLdClause || 'NA / Nil',
      termsAnyOther: orderMeta.termsAnyOther || 'Nil',
      deviationClause: orderMeta.deviationClause || 'Please revert within 07 days in case of any deviation observed beyond which we shall not accept any change and our Order Acceptance as above will be the final document to proceed.',
      piNumber: piNumVal,
      piDate: piDateVal,
      advancePercent: advPercentVal,
      advanceBasis: advBasisVal,
      panNo: panNoVal,
      editReason: 'Customer PO, ERP SO Number, PI & commercial terms updated'
    });
  };

  const handleSaveOrderEdit = async () => {
    if (!editingOrder) return;
    try {
      setIsSavingOrder(true);
      const res = await axios.put(`/api/orders/${editingOrder.id}`, orderEditForm);
      const updatedOrder = res.data.salesOrder;

      // Update in local state
      setOrders((prev) => prev.map((o) => (o.id === editingOrder.id ? updatedOrder : o)));
      if (viewOrderAcceptance && viewOrderAcceptance.id === editingOrder.id) {
        setViewOrderAcceptance(updatedOrder);
      }
      if (viewProformaOrder && viewProformaOrder.id === editingOrder.id) {
        setViewProformaOrder(updatedOrder);
      }
      setEditingOrder(null);
      alert(`Sales Order ${updatedOrder.orderNumber} updated successfully!\nBilling, Shipping addresses, PI & OA commercial terms synchronized.`);
    } catch (err: any) {
      alert(`Failed to save Sales Order: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleOpenProformaModal = (order: SalesOrder) => {
    let orderMeta: Record<string, any> = {};
    if (order.specialInstructions) {
      try {
        orderMeta = JSON.parse(order.specialInstructions);
      } catch {
        orderMeta = { notes: order.specialInstructions };
      }
    }
    const piNum = orderMeta.piNumber || (order.orderNumber ? order.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');
    const recipient = orderMeta.customerEmail || order.customer?.email || order.quotation?.customerEmail || '';
    const shipAddr = orderMeta.shippingAddress || (order as any).customer?.shippingAddress || order.quotation?.customerAddress || (order as any).customer?.billingAddress || '';
    const terms = orderMeta.termsPayment || order.paymentTerms || order.quotation?.paymentTerms || (order as any).customer?.paymentTerms || '20% Advance with PO, 60% + GST Before Dispatch Against PDI and 20% after Commissioning';

    const basicTotal = (order.quotation?.taxableAmount || (order.quotation?.items && order.quotation.items.length > 0 ? order.quotation.items.reduce((s: number, it: any) => s + (it.taxableRate || it.totalAmount || 0), 0) : order.totalAmount)) || order.totalAmount;
    
    // Default to Milestone 1: 20% Advance with PO
    const initialPercent = 20;
    const initialAmount = Math.round(basicTotal * 0.20);

    setProformaForm({
      piNumber: piNum,
      piDate: orderMeta.piDate ? String(orderMeta.piDate).slice(0, 10) : (order.orderDate ? new Date(order.orderDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)),
      milestoneTitle: 'Stage 1: 20% Advance with PO',
      milestonePercent: initialPercent,
      demandAmount: initialAmount,
      recipientEmail: recipient,
      ccEmail: 'marketing@aguatech.in, accounts@aguatech.in',
      notes: '',
      shippingAddress: shipAddr,
      paymentTermsSchedule: terms
    });
    setProformaModalOrder(order);
  };

  const handleSelectMilestonePreset = (preset: 'STAGE1_20' | 'STAGE2_60' | 'STAGE3_20' | 'ADVANCE_50' | 'FULL_100') => {
    if (!proformaModalOrder) return;
    const basicTotal = (proformaModalOrder.quotation?.taxableAmount || (proformaModalOrder.quotation?.items && proformaModalOrder.quotation.items.length > 0 ? proformaModalOrder.quotation.items.reduce((s: number, it: any) => s + (it.taxableRate || it.totalAmount || 0), 0) : proformaModalOrder.totalAmount)) || proformaModalOrder.totalAmount;
    const grandTotal = proformaModalOrder.totalAmount || Math.round(basicTotal * 1.18);
    const gstTotal = Math.max(0, grandTotal - basicTotal);

    if (preset === 'STAGE1_20') {
      const amt = Math.round(basicTotal * 0.20);
      setProformaForm(prev => ({
        ...prev,
        milestoneTitle: 'Stage 1: 20% Advance with PO',
        milestonePercent: 20,
        demandAmount: amt
      }));
    } else if (preset === 'STAGE2_60') {
      const amt = Math.round(basicTotal * 0.60 + gstTotal);
      setProformaForm(prev => ({
        ...prev,
        milestoneTitle: 'Stage 2: 60% + GST Before Dispatch Against PDI',
        milestonePercent: 60,
        demandAmount: amt
      }));
    } else if (preset === 'STAGE3_20') {
      const amt = Math.round(basicTotal * 0.20);
      setProformaForm(prev => ({
        ...prev,
        milestoneTitle: 'Stage 3: 20% Final After Commissioning',
        milestonePercent: 20,
        demandAmount: amt
      }));
    } else if (preset === 'ADVANCE_50') {
      const amt = Math.round(basicTotal * 0.50);
      setProformaForm(prev => ({
        ...prev,
        milestoneTitle: '50% Advance with Purchase Order',
        milestonePercent: 50,
        demandAmount: amt
      }));
    } else if (preset === 'FULL_100') {
      setProformaForm(prev => ({
        ...prev,
        milestoneTitle: '100% Full Final Payment',
        milestonePercent: 100,
        demandAmount: grandTotal
      }));
    }
  };

  const handleSaveProformaDetailsOnly = async () => {
    if (!proformaModalOrder) return;
    try {
      setIsSendingProformaEmail(true);
      const res = await axios.put(`/api/orders/${proformaModalOrder.id}`, {
        piNumber: proformaForm.piNumber.trim(),
        piDate: proformaForm.piDate,
        paymentTerms: proformaForm.paymentTermsSchedule.trim(),
        termsPayment: proformaForm.paymentTermsSchedule.trim(),
        paymentTermsSchedule: proformaForm.paymentTermsSchedule.trim(),
        shippingAddress: proformaForm.shippingAddress.trim(),
        editReason: 'Updated ERP PI Number, PI Date & PO Payment Terms from Milestone PI Studio'
      });
      const updatedOrder = res.data.salesOrder;
      if (updatedOrder) {
        setOrders((prev) => prev.map((o) => (o.id === proformaModalOrder.id ? updatedOrder : o)));
        setProformaModalOrder(updatedOrder);
        if (viewProformaOrder && viewProformaOrder.id === proformaModalOrder.id) {
          setViewProformaOrder(updatedOrder);
        }
        if (viewOrderAcceptance && viewOrderAcceptance.id === proformaModalOrder.id) {
          setViewOrderAcceptance(updatedOrder);
        }
      }
      alert(`ERP PI Details saved on Sales Order ${proformaModalOrder.orderNumber}:\n• PI No.: ${proformaForm.piNumber.trim()}\n• PI Date: ${proformaForm.piDate}\n• Payment Terms synchronized across OA & PI.`);
    } catch (err: any) {
      alert(`Failed to save ERP PI details: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSendingProformaEmail(false);
    }
  };

  const handleExecuteSendProformaEmail = async () => {
    if (!proformaModalOrder) return;
    if (!proformaForm.recipientEmail?.trim()) {
      alert('Please enter a recipient customer email address.');
      return;
    }
    try {
      setIsSendingProformaEmail(true);
      const res = await axios.post(`/api/orders/${proformaModalOrder.id}/send-proforma-invoice`, {
        recipientEmail: proformaForm.recipientEmail.trim(),
        ccEmail: proformaForm.ccEmail.trim(),
        notes: proformaForm.notes,
        piNumber: proformaForm.piNumber.trim(),
        piDate: proformaForm.piDate,
        milestoneTitle: proformaForm.milestoneTitle.trim(),
        milestonePercent: proformaForm.milestonePercent,
        advanceAmount: proformaForm.demandAmount,
        shippingAddress: proformaForm.shippingAddress,
        paymentTermsSchedule: proformaForm.paymentTermsSchedule
      });
      if (res.data?.salesOrder) {
        const updatedOrder = res.data.salesOrder;
        setOrders((prev) => prev.map((o) => (o.id === proformaModalOrder.id ? updatedOrder : o)));
        if (viewProformaOrder && viewProformaOrder.id === proformaModalOrder.id) {
          setViewProformaOrder(updatedOrder);
        }
        if (viewOrderAcceptance && viewOrderAcceptance.id === proformaModalOrder.id) {
          setViewOrderAcceptance(updatedOrder);
        }
      }
      alert(`Proforma Invoice ${proformaForm.piNumber} [${proformaForm.milestoneTitle}] successfully emailed to ${proformaForm.recipientEmail.trim()}!\n\nMilestone demand of ₹${proformaForm.demandAmount.toLocaleString('en-IN')} queued for dispatch with official PDF.`);
      setProformaModalOrder(null);
    } catch (err: any) {
      alert(`Failed to send Proforma Invoice: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSendingProformaEmail(false);
    }
  };

  const handleSendProformaEmail = (order: SalesOrder) => {
    handleOpenProformaModal(order);
  };

  const handleOpenEditInvoiceModal = (inv: SalesInvoice) => {
    const invDateStr = inv.invoiceDate ? new Date(inv.invoiceDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    const invMeta = parseInvoiceNotesMeta(inv.notes);
    let soMeta: Record<string, any> = {};
    try {
      if (inv.salesOrder?.specialInstructions) soMeta = JSON.parse(inv.salesOrder.specialInstructions);
    } catch { }
    const gTotal = Number(inv.grandTotal || 0);
    const advVal = invMeta.advanceReceived !== undefined
      ? Number(invMeta.advanceReceived)
      : (inv.paymentStatus === 'PAID' ? gTotal : Number((inv.salesOrder as any)?.advanceReceived || 0));
    const balVal = invMeta.balanceAmount !== undefined
      ? Number(invMeta.balanceAmount)
      : (inv.paymentStatus === 'PAID' ? 0 : Math.max(0, gTotal - advVal));

    setEditingInvoice(inv);
    setInvoiceEditForm({
      invoiceNumber: inv.invoiceNumber || '',
      invoiceDate: invDateStr,
      customerGst: (inv as any).customerGst || (inv as any).customer?.gstin || (inv as any).salesOrder?.customerGst || soMeta.customerGst || '',
      billingAddress: (inv as any).billingAddress || (inv as any).customer?.billingAddress || soMeta.billingAddress || '',
      shippingAddress: (inv as any).shippingAddress || (inv as any).customer?.shippingAddress || soMeta.shippingAddress || (inv as any).billingAddress || '',
      paymentStatus: (inv.paymentStatus as any) || 'PARTIAL',
      paymentTerms: invMeta.paymentTerms || (inv.salesOrder as any)?.paymentTerms || '50% Advance with PO, Balance prior to Dispatch',
      advanceReceived: advVal,
      balanceAmount: balVal,
      eWayBillNumber: inv.eWayBillNumber || '',
      eWayBillDate: invMeta.eWayBillDate || '',
      transporterName: inv.transporterName || 'VRL Logistics / SafeXpress',
      transporterId: invMeta.transporterId || '',
      vehicleNumber: inv.vehicleNumber || 'MH-12-RN-5842',
      lrNumber: inv.lrNumber || '',
      taxableAmount: Number(inv.taxableAmount || 0),
      pfCharges: Number(invMeta.pfCharges || 0),
      discountAmount: Number(invMeta.discountAmount || inv.salesOrder?.quotation?.discountAmount || 0),
      cgstAmount: Number(inv.cgstAmount || 0),
      sgstAmount: Number(inv.sgstAmount || 0),
      igstAmount: Number(inv.igstAmount || 0),
      grandTotal: gTotal,
      irnNumber: invMeta.irnNumber || '',
      ackNumber: invMeta.ackNumber || '',
      ackDate: invMeta.ackDate || '',
      otherReferences: invMeta.otherReferences || '',
      equipmentDescription: invMeta.equipmentDescription || soMeta.equipmentDescription || '',
      notes: invMeta.remarks || '',
      editReason: 'Updated to match External ERP standards & voucher'
    });
  };

  const handleSaveInvoiceEdit = async () => {
    if (!editingInvoice) return;
    try {
      setIsSavingInvoice(true);
      const res = await axios.put(`/api/orders/invoices/${editingInvoice.id}`, invoiceEditForm);
      const updatedInvoice = res.data.invoice;

      // Update in local state
      setInvoices((prev) => prev.map((i) => (i.id === editingInvoice.id ? updatedInvoice : i)));
      if (viewInvoice && viewInvoice.id === editingInvoice.id) {
        setViewInvoice(updatedInvoice);
      }
      setEditingInvoice(null);
      alert(`Tax Invoice ${updatedInvoice.invoiceNumber} updated successfully!`);
    } catch (err: any) {
      alert(`Failed to save Tax Invoice: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingInvoice(false);
    }
  };

  const handleTriggerDeleteQuotation = (q: Quotation) => {
    setAuditModalConfig({
      isOpen: true,
      itemType: 'Engineering Quotation',
      itemNumber: q.quotationNumber,
      partyName: q.customerCompany || q.customerName,
      amount: `₹${Number(q.grandTotal || 0).toLocaleString('en-IN')}`,
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/quotations/${q.id}`, {
          data: {
            reasonCategory,
            reason: reasonText,
            deletedByName: currentUser?.name || 'Sales Engineer',
            deletedByRole: currentUser?.role || 'SALES_EXECUTIVE',
            revertLeadStage: true
          }
        });
        alert(`Quotation ${q.quotationNumber} deleted and logged to Audit Register.`);
        fetchSalesData();
        fetchDeletedRecords();
      }
    });
  };

  const handleExecuteConvertToOrder = async () => {
    if (!convertingQuote) return;
    try {
      await axios.post(`/api/quotations/${convertingQuote.id}/convert-to-order`, {
        orderNumber: poOrderNumber?.trim() || undefined,
        piNumber: poPiNumber?.trim() || undefined,
        customerPoNumber: poNumber || `PO-CLIENT-${Math.floor(1000 + Math.random() * 9000)}`,
        customerPoDate: poDate ? new Date(poDate) : new Date(),
        advanceReceived: Number(poAdvance) || Math.round(convertingQuote.grandTotal * 0.5),
        specialInstructions: poInstructions
      });

      alert(`Quotation ${convertingQuote.quotationNumber} successfully converted to Confirmed Sales Order!`);
      setConvertingQuote(null);
      setPoOrderNumber('');
      setPoPiNumber('');
      setPoNumber('');
      setPoDate(new Date().toISOString().slice(0, 10));
      setPoAdvance(0);
      setPoInstructions('');
      fetchSalesData();
      setActiveTab('orders');
    } catch (err: any) {
      alert(`Error converting: ${err.message}`);
    }
  };

  const handleExecuteGenerateInvoice = async () => {
    if (!generatingOrder) return;
    try {
      const res = await axios.post(`/api/orders/${generatingOrder.id}/generate-invoice`, {
        customInvoiceNumber: customInvoiceNo || undefined,
        customChallanNumber: customChallanNo || undefined,
        invoiceDate: customInvoiceDate || undefined,
        paymentStatus: invoicePaymentStatus,
        paymentTerms: invPaymentTerms || undefined,
        advanceReceived: invAdvanceReceived,
        balanceAmount: invoicePaymentStatus === 'PAID' ? 0 : invBalanceDue,
        customerGst: invCustomerGst || undefined,
        billingAddress: invBillingAddress || undefined,
        shippingAddress: invShippingAddress || undefined,
        pfCharges: invPfCharges || undefined,
        discountAmount: invDiscountAmount || undefined,
        irnNumber: invIrnNumber || undefined,
        ackNumber: invAckNumber || undefined,
        ackDate: invAckDate || undefined,
        otherReferences: invOtherReferences || undefined,
        notes: invNotes || undefined,
        isPartialDispatch: invoiceIsPartialDispatch,
        dispatchedQty: invoiceIsPartialDispatch ? invoiceDispatchLotQty : undefined,
        totalQty: invoiceDispatchTotalQty,
        vehicleNumber: vehicleNo,
        transporterName: transporter,
        transporterId: transporterId || undefined,
        lrNumber: lrNumber || undefined,
        eWayBillNumber: eWayBill || `2810${Date.now().toString().slice(-8)}`,
        eWayBillDate: eWayBillDate || undefined
      });

      const projRef = res.data?.projectNumber || (generatingOrder as any).projectNumber || generatingOrder.orderNumber;
      const serialsList: string[] = Array.isArray(res.data?.createdSerials) ? res.data.createdSerials : [];
      const serialSummary = serialsList.length > 0
        ? `\n• Machine Serial No(s): ${serialsList.join(', ')}\n• Warranty Certificate(s) auto-created in Warranty & AMC Desk`
        : '';

      alert(
        (invoiceIsPartialDispatch
          ? `Partly Dispatched GST Tax Invoice & DC generated! Order & MIS Reports updated.`
          : `Official GST Tax Invoice and Delivery Challan generated! Order & MIS Reports marked Dispatched.`) +
        `\n\n• Sales Order / Project No.: ${projRef}${serialSummary}`
      );
      setGeneratingOrder(null);
      setCustomInvoiceNo('');
      setCustomInvoiceDate('');
      setCustomChallanNo('');
      setInvoiceIsPartialDispatch(false);
      fetchSalesData();
      setActiveTab('invoices');
    } catch (err: any) {
      alert(`Error generating invoice: ${err.message}`);
    }
  };

  const totals = calculateQuoteTotals();

  // Resolve which staff member owns/prepared a quotation (from linked lead or specs metadata)
  const resolveQuotationStaff = React.useCallback((q: Quotation): { id: string | null; name: string | null } => {
    const leadAny = (q as any).lead;
    if (leadAny?.assignedUser?.id) {
      return { id: leadAny.assignedUser.id, name: (leadAny.assignedUser.name || '').trim() || null };
    }
    if (leadAny?.assignedUserId) {
      const matched = staffMembers.find((u) => u.id === leadAny.assignedUserId);
      if (matched) return { id: matched.id, name: matched.name.trim() };
      return { id: leadAny.assignedUserId, name: (leadAny.assignedTo || '').trim() || null };
    }
    if (leadAny?.assignedTo && leadAny.assignedTo.trim() && leadAny.assignedTo.trim() !== 'Sales Engineering Team') {
      const cleanName = leadAny.assignedTo.trim();
      const matched = staffMembers.find((u) => u.name.trim().toLowerCase() === cleanName.toLowerCase());
      return { id: matched?.id || null, name: matched?.name?.trim() || cleanName };
    }
    if (q.specificationsNotes) {
      try {
        const specs = JSON.parse(q.specificationsNotes);
        if (specs.createdByUserId) {
          const matched = staffMembers.find((u) => u.id === specs.createdByUserId);
          return { id: specs.createdByUserId, name: matched?.name?.trim() || specs.createdByName || null };
        }
        const rawName = (specs.salesEngineer || specs.createdByName || specs.approval?.submittedBy || specs.lastDispatch?.senderName || '').trim();
        if (rawName && rawName !== 'Sales Operations' && rawName !== 'Sales Engineer') {
          const matched = staffMembers.find((u) => u.name.trim().toLowerCase() === rawName.toLowerCase());
          return { id: matched?.id || null, name: matched?.name?.trim() || rawName };
        }
      } catch {}
    }
    return { id: null, name: null };
  }, [staffMembers]);

  const matchesQuotationStaff = React.useCallback((q: Quotation, staffKey: string): boolean => {
    if (staffKey === 'ALL') return true;
    const owner = resolveQuotationStaff(q);
    if (staffKey === 'UNASSIGNED') {
      return !owner.id && !owner.name;
    }
    if (staffKey === 'MY_QUOTES') {
      if (!currentUser) return true;
      const myName = (currentUser.name || '').trim().toLowerCase();
      return (owner.id === currentUser.id) || (Boolean(owner.name) && owner.name!.trim().toLowerCase() === myName);
    }
    const selectedMember = staffMembers.find((u) => u.id === staffKey);
    if (owner.id && owner.id === staffKey) return true;
    if (selectedMember && owner.name && owner.name.trim().toLowerCase() === selectedMember.name.trim().toLowerCase()) return true;
    return false;
  }, [resolveQuotationStaff, currentUser, staffMembers]);

  // Count quotations per staff member for dropdown badges
  const quotationStaffCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    let myCount = 0;
    let unassignedCount = 0;
    const myName = (currentUser?.name || '').trim().toLowerCase();

    quotations.forEach((q) => {
      const owner = resolveQuotationStaff(q);
      if (!owner.id && !owner.name) {
        unassignedCount++;
        return;
      }
      if (currentUser && (owner.id === currentUser.id || (owner.name && owner.name.trim().toLowerCase() === myName))) {
        myCount++;
      }
      const matchedMember = staffMembers.find(
        (u) => (owner.id && u.id === owner.id) || (owner.name && u.name.trim().toLowerCase() === owner.name.trim().toLowerCase())
      );
      if (matchedMember) {
        counts[matchedMember.id] = (counts[matchedMember.id] || 0) + 1;
      }
    });
    return { counts, myCount, unassignedCount };
  }, [quotations, resolveQuotationStaff, staffMembers, currentUser]);

  // Staff-scoped quotations (drives dynamic KPI cards + status tabs + table)
  const staffScopedQuotations = useMemo(() => {
    return quotations.filter((q) => matchesQuotationStaff(q, quoteStaffFilter));
  }, [quotations, quoteStaffFilter, matchesQuotationStaff]);

  // Split quotations into Draft vs Approved for counts and KPI cards
  const draftQuotations = useMemo(() => {
    return staffScopedQuotations.filter((q) => 
      q.status === 'DRAFT' || 
      q.status === 'PENDING_SALES_MANAGER' || 
      q.status === 'PENDING_MANAGEMENT' || 
      q.status === 'REJECTED'
    );
  }, [staffScopedQuotations]);

  const approvedQuotations = useMemo(() => {
    return staffScopedQuotations.filter((q) => 
      q.status === 'APPROVED' || 
      q.status === 'SENT' || 
      q.status === 'ACCEPTED'
    );
  }, [staffScopedQuotations]);

  const draftTotalValue = useMemo(() => {
    return draftQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
  }, [draftQuotations]);

  const approvedTotalValue = useMemo(() => {
    return approvedQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
  }, [approvedQuotations]);

  const allQuotesTotalValue = useMemo(() => {
    return staffScopedQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
  }, [staffScopedQuotations]);

  const resolveQuotationClientInfo = React.useCallback((q: Quotation) => {
    const rawQuoteComp = (q.customerCompany || '').trim();
    const rawQuoteName = (q.customerName || '').trim();
    const rawLeadComp = ((q as any).lead?.companyName || '').trim();
    const rawLeadBuyer = ((q as any).lead?.buyerName || '').trim();
    const rawCustComp = ((q as any).customer?.companyName || '').trim();
    const rawCustContact = ((q as any).customer?.contactPerson || '').trim();

    // Pick full Company Name (falling back to Lead/Customer master if missing or duplicated from contact person)
    let companyName = rawQuoteComp;
    if (!companyName || (rawQuoteName && companyName.toLowerCase() === rawQuoteName.toLowerCase() && rawLeadComp)) {
      companyName = rawLeadComp || rawCustComp || rawQuoteComp;
    }

    // Pick full Contact Person Name (falling back to Lead buyerName / Customer contactPerson if missing or duplicated from company)
    let contactPerson = rawQuoteName;
    if (!contactPerson || (companyName && contactPerson.toLowerCase() === companyName.toLowerCase() && rawLeadBuyer && rawLeadBuyer.toLowerCase() !== companyName.toLowerCase())) {
      contactPerson = rawLeadBuyer || rawCustContact || rawQuoteName;
    }
    if (!contactPerson) {
      contactPerson = rawLeadBuyer || rawCustContact || '';
    }

    const phone = (q.customerPhone || (q as any).lead?.phone || (q as any).customer?.phone || '').trim();
    const email = (q.customerEmail || (q as any).lead?.email || (q as any).customer?.email || '').trim();
    const hasDistinctContact = Boolean(
      contactPerson && (!companyName || contactPerson.toLowerCase() !== companyName.toLowerCase())
    );

    return {
      companyName,
      contactPerson,
      primaryTitle: companyName || contactPerson || 'Customer',
      hasDistinctContact,
      phone,
      email
    };
  }, []);

  // Filtered lists for live search across all tables
  const filteredQuotations = useMemo(() => {
    return staffScopedQuotations.filter((q) => {
      // 1. Status Filter (ALL vs DRAFT vs APPROVED)
      if (quoteStatusFilter === 'DRAFT') {
        const isDraft = q.status === 'DRAFT' || q.status === 'PENDING_SALES_MANAGER' || q.status === 'PENDING_MANAGEMENT' || q.status === 'REJECTED';
        if (!isDraft) return false;
      } else if (quoteStatusFilter === 'APPROVED') {
        const isApproved = q.status === 'APPROVED' || q.status === 'SENT' || q.status === 'ACCEPTED';
        if (!isApproved) return false;
      }

      // 2. Search Term Filter
      if (!quoteSearchTerm.trim()) return true;
      const term = quoteSearchTerm.toLowerCase();
      const owner = resolveQuotationStaff(q);
      const client = resolveQuotationClientInfo(q);
      const itemsMatch = q.items?.some(it => 
        it.description?.toLowerCase().includes(term) ||
        it.itemSpecsJson?.toLowerCase().includes(term)
      );
      return (
        q.quotationNumber?.toLowerCase().includes(term) ||
        client.companyName.toLowerCase().includes(term) ||
        client.contactPerson.toLowerCase().includes(term) ||
        client.phone.toLowerCase().includes(term) ||
        client.email.toLowerCase().includes(term) ||
        q.paymentTerms?.toLowerCase().includes(term) ||
        q.status?.toLowerCase().includes(term) ||
        owner.name?.toLowerCase().includes(term) ||
        itemsMatch
      );
    });
  }, [staffScopedQuotations, quoteStatusFilter, quoteSearchTerm, resolveQuotationStaff, resolveQuotationClientInfo]);

  const filteredOrders = orders.filter((o) => {
    if (!orderSearchTerm.trim()) return true;
    const term = orderSearchTerm.toLowerCase();
    return (
      o.orderNumber?.toLowerCase().includes(term) ||
      o.customerName?.toLowerCase().includes(term) ||
      o.customerCompany?.toLowerCase().includes(term) ||
      o.customerPoNumber?.toLowerCase().includes(term) ||
      o.status?.toLowerCase().includes(term)
    );
  });

  const filteredInvoices = invoices.filter((inv) => {
    if (!invoiceSearchTerm.trim()) return true;
    const term = invoiceSearchTerm.toLowerCase();
    return (
      inv.invoiceNumber?.toLowerCase().includes(term) ||
      inv.salesOrder?.customerName?.toLowerCase().includes(term) ||
      inv.salesOrder?.customerCompany?.toLowerCase().includes(term) ||
      inv.customerGst?.toLowerCase().includes(term) ||
      inv.eWayBillNumber?.toLowerCase().includes(term) ||
      inv.transporterName?.toLowerCase().includes(term) ||
      inv.vehicleNumber?.toLowerCase().includes(term) ||
      inv.lrNumber?.toLowerCase().includes(term)
    );
  });

  const filteredChallans = challans.filter((dc) => {
    if (!challanSearchTerm.trim()) return true;
    const term = challanSearchTerm.toLowerCase();
    return (
      dc.challanNumber?.toLowerCase().includes(term) ||
      dc.salesOrder?.customerName?.toLowerCase().includes(term) ||
      dc.salesOrder?.customerCompany?.toLowerCase().includes(term) ||
      dc.itemsSummary?.toLowerCase().includes(term) ||
      dc.transporterName?.toLowerCase().includes(term) ||
      dc.vehicleNumber?.toLowerCase().includes(term) ||
      dc.driverPhone?.toLowerCase().includes(term) ||
      dc.status?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="p-4 sm:p-8 max-w-[1750px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Sales Operations & Commercial Nerve Center</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              Lead-to-Cash
            </span>
          </h2>
          <p className="text-xs text-slate-400">Complete enterprise workflow: Engineering Quotations → Confirmed Sales Orders → GST Tax Invoices & Delivery Challans</p>
        </div>

        {/* Tab Switcher & New Quote Button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs gap-1">
            <button
              onClick={() => {
                setActiveTab('quotations');
                setQuoteStatusFilter('ALL');
              }}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'quotations' && quoteStatusFilter === 'ALL'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>All Quotes ({quotations.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('quotations_draft');
                setQuoteStatusFilter('DRAFT');
              }}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'quotations_draft' || (activeTab === 'quotations' && quoteStatusFilter === 'DRAFT')
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-300" />
              <span>Quotation Draft ({draftQuotations.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('quotations_approved');
                setQuoteStatusFilter('APPROVED');
              }}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'quotations_approved' || (activeTab === 'quotations' && quoteStatusFilter === 'APPROVED')
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>Quotation Approved ({approvedQuotations.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'orders' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Confirmed Sales Orders ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'invoices' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>GST Invoices & Challans ({invoices.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('audit');
                fetchDeletedRecords();
              }}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'audit' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Audit Register ({deletedRecords.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsOldErpModalOpen(true)}
              className={`px-3.5 py-2 rounded-xl border font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition ${
                oldErpQueue.some(q => q.status === 'PENDING_REVIEW')
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-200 shadow-lg shadow-amber-500/10'
                  : 'bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title="Review & Sync Order Acceptance (PR), Proforma (PI), & Tax Invoice PDFs from Old ERP / Emails"
            >
              <FileCheck className="w-4 h-4 text-emerald-400" />
              <span>Old ERP Sync</span>
              {oldErpQueue.filter(q => q.status === 'PENDING_REVIEW').length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                  {oldErpQueue.filter(q => q.status === 'PENDING_REVIEW').length}
                </span>
              )}
            </button>

            <button
              onClick={handleOpenNewQuotation}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-purple-500/20 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Quotation</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. QUOTATIONS TAB (All Quotes, Quotation Draft, or Quotation Approved) */}
      {(activeTab === 'quotations' || activeTab === 'quotations_draft' || activeTab === 'quotations_approved') && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-5 p-6">
          {/* Executive KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Card 1: All Quotations */}
            <div 
              onClick={() => {
                setActiveTab('quotations');
                setQuoteStatusFilter('ALL');
              }}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                quoteStatusFilter === 'ALL'
                  ? 'bg-purple-950/40 border-purple-500/60 shadow-lg shadow-purple-950/50'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">All Quotations</span>
                <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  <FileText className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white">{staffScopedQuotations.length}</span>
                <span className="text-[11px] text-purple-300 font-mono">₹{allQuotesTotalValue.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Total commercial proposals generated</p>
            </div>

            {/* Card 2: Quotation Draft */}
            <div 
              onClick={() => {
                setActiveTab('quotations_draft');
                setQuoteStatusFilter('DRAFT');
              }}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                quoteStatusFilter === 'DRAFT'
                  ? 'bg-amber-950/40 border-amber-500/60 shadow-lg shadow-amber-950/50'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <span>Quotation Draft</span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                </span>
                <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Edit3 className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-amber-300">{draftQuotations.length}</span>
                <span className="text-[11px] text-amber-400/90 font-mono">₹{draftTotalValue.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Internal reviews, preliminary specs &amp; revisions</p>
            </div>

            {/* Card 3: Quotation Approved */}
            <div 
              onClick={() => {
                setActiveTab('quotations_approved');
                setQuoteStatusFilter('APPROVED');
              }}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                quoteStatusFilter === 'APPROVED'
                  ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-950/50'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                  <span>Quotation Approved</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </span>
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-emerald-300">{approvedQuotations.length}</span>
                <span className="text-[11px] text-emerald-400/90 font-mono">₹{approvedTotalValue.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Management signed-off &amp; dispatched to client</p>
            </div>

            {/* Card 4: Converted to Sales Orders Shortcut */}
            <div 
              onClick={() => setActiveTab('orders')}
              className="p-3.5 rounded-xl border bg-slate-900/70 border-slate-800 hover:border-blue-500/50 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-300">Confirmed Sales Orders</span>
                <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:bg-blue-500/20 transition-colors">
                  <ShoppingBag className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-blue-300">{orders.length}</span>
                <span className="text-[11px] text-blue-400 font-mono">Active POs</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Customer purchase orders received → Production</p>
            </div>
          </div>

          {/* Section Subheader, Staff Filter, Status Tabs & Search Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
                <span>
                  {quoteStatusFilter === 'DRAFT'
                    ? 'Quotation Drafts (Internal Review & Revisions)'
                    : quoteStatusFilter === 'APPROVED'
                    ? 'Quotation Approved (Authorized & Dispatched to Client)'
                    : 'Engineering Proposals & Quotations'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  quoteStatusFilter === 'DRAFT'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : quoteStatusFilter === 'APPROVED'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                }`}>
                  {filteredQuotations.length} Records
                </span>
                {quoteStaffFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setQuoteStaffFilter('ALL')}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 flex items-center gap-1 transition-colors"
                    title="Clear staff member filter"
                  >
                    <UserCheck className="w-3 h-3" />
                    <span>
                      {quoteStaffFilter === 'MY_QUOTES'
                        ? `My Quotes (${currentUser?.name || 'Self'})`
                        : quoteStaffFilter === 'UNASSIGNED'
                        ? 'Unassigned / Legacy'
                        : staffMembers.find((u) => u.id === quoteStaffFilter)?.name || 'Staff Filtered'}
                    </span>
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </h3>
              <p className="text-xs text-slate-400">Includes equipment specifications, commercial terms, CGST/SGST/IGST, edit mistakes, delete with reasoning, and 1-click conversion to Sales Order</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {/* Staff Member Filter Dropdown */}
              <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs gap-1.5 shadow-sm">
                <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <select
                  value={quoteStaffFilter}
                  onChange={(e) => setQuoteStaffFilter(e.target.value)}
                  aria-label="Filter quotations by staff member"
                  className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer pr-1"
                >
                  <option value="ALL" className="bg-slate-900 text-white">
                    All Staff ({quotations.length})
                  </option>
                  {currentUser && (
                    <option value="MY_QUOTES" className="bg-slate-900 text-cyan-400 font-bold">
                      👤 My Quotations ({quotationStaffCounts.myCount})
                    </option>
                  )}
                  {staffMembers.map((u) => (
                    <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                      {u.name} ({quotationStaffCounts.counts[u.id] || 0})
                    </option>
                  ))}
                  {quotationStaffCounts.unassignedCount > 0 && (
                    <option value="UNASSIGNED" className="bg-slate-900 text-slate-400">
                      Unassigned / Legacy ({quotationStaffCounts.unassignedCount})
                    </option>
                  )}
                </select>
              </div>

              {/* Status Segmented Buttons */}
              <div className="inline-flex bg-slate-900 border border-slate-700/80 rounded-xl p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('quotations');
                    setQuoteStatusFilter('ALL');
                  }}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    quoteStatusFilter === 'ALL'
                      ? 'bg-purple-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All ({staffScopedQuotations.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('quotations_draft');
                    setQuoteStatusFilter('DRAFT');
                  }}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1 ${
                    quoteStatusFilter === 'DRAFT'
                      ? 'bg-amber-600 text-white shadow'
                      : 'text-amber-400/80 hover:text-amber-300'
                  }`}
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Draft ({draftQuotations.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('quotations_approved');
                    setQuoteStatusFilter('APPROVED');
                  }}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1 ${
                    quoteStatusFilter === 'APPROVED'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-emerald-400/80 hover:text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Approved ({approvedQuotations.length})</span>
                </button>
              </div>

              {/* Search Box */}
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search quote no, client, specs..."
                  value={quoteSearchTerm}
                  onChange={(e) => setQuoteSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
                {quoteSearchTerm && (
                  <button
                    onClick={() => setQuoteSearchTerm('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div 
            ref={quoteTableRef}
            className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner"
          >
            <table className="w-full text-left text-xs border-collapse min-w-[1495px] table-fixed">
              <colgroup>
                <col style={{ width: '165px' }} />
                <col style={{ width: '245px' }} />
                <col style={{ width: '245px' }} />
                <col style={{ width: '115px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '155px' }} />
                <col style={{ width: '90px' }} />
                <col style={{ width: '185px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-3 px-3.5 bg-slate-900">Quote No. &amp; Date</th>
                  <th className="py-3 px-3.5 bg-slate-900">Company &amp; Contact Person</th>
                  <th className="py-3 px-3.5 bg-slate-900">Equipment Description</th>
                  <th className="py-3 px-3.5 text-right bg-slate-900 text-cyan-300">Unit Price (₹)</th>
                  <th className="py-3 px-3.5 text-right bg-slate-900">Grand Total (₹)</th>
                  <th className="py-3 px-3.5 bg-slate-900">Payment Terms</th>
                  <th className="py-3 px-3.5 text-center bg-slate-900">Status</th>
                  <th className="py-3 px-3.5 text-center bg-slate-900">Formal Print</th>
                  <th className="py-3 px-3.5 text-center sticky right-0 bg-slate-900 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">
                    Actions & Approvals
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredQuotations.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No quotations found matching the current filter{quoteSearchTerm ? ` ("${quoteSearchTerm}")` : ''}.
                      <button
                        onClick={() => {
                          setQuoteSearchTerm('');
                          setQuoteStaffFilter('ALL');
                          setQuoteStatusFilter('ALL');
                        }}
                        className="ml-2 text-purple-400 hover:underline font-semibold"
                      >
                        Clear Filters
                      </button>
                    </td>
                  </tr>
                ) : filteredQuotations.map((q) => {
                  const staffOwner = resolveQuotationStaff(q);
                  const clientInfo = resolveQuotationClientInfo(q);
                  const specsMeta = parseQuoteSpecsMeta(q);
                  const revCode = specsMeta.revisionCode || (q.quotationNumber.match(/-(R\d+)$/i)?.[1]?.toUpperCase() || '');
                  const isPendingRevision = Boolean(specsMeta.pendingRevisionDispatch);
                  const replyCount = Array.isArray(specsMeta.replyHistory) ? specsMeta.replyHistory.length : 0;
                  const isTestQuote = Boolean(
                    specsMeta.isTestEntry === true ||
                    specsMeta.isTest === true ||
                    (specsMeta.isTestEntry !== false && (
                      String(q.quotationNumber || '').includes('SRV-0001') ||
                      String(q.quotationNumber || '').includes('SRV-0002') ||
                      /TEST[\s_-]*ENTRY|\[TEST\]/i.test(q.specificationsNotes || '') ||
                      (q as any).notes?.toUpperCase().includes('TEST') ||
                      (q as any).specialTerms?.toUpperCase().includes('TEST') ||
                      /\b(test|dummy|demo|sample)\b/i.test(q.customerCompany || q.customerName || '')
                    ))
                  );
                  return (
                  <tr key={q.id} className={`${isTestQuote ? 'bg-amber-950/15 border-l-2 border-l-amber-400 hover:bg-amber-950/25' : 'hover:bg-slate-850/60'} group`}>
                    <td className="py-3.5 px-3.5 font-mono font-bold text-purple-400 align-top">
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => setInspectingQuote(q)}
                            className="p-1 rounded hover:bg-purple-500/20 text-purple-400 hover:text-purple-300 transition-colors shrink-0"
                            title="Inspect complete quotation details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <span 
                            onClick={() => setInspectingQuote(q)}
                            className="cursor-pointer hover:underline break-all leading-tight"
                          >
                            {q.quotationNumber}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-normal pl-6">
                          Dt: {new Date(specsMeta.quotationDate || q.createdAt).toLocaleDateString('en-IN')}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 pl-6">
                          {revCode && (
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                isPendingRevision
                                  ? 'bg-amber-500/25 text-amber-200 border-amber-400/60 animate-pulse'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                              }`}
                              title={isPendingRevision ? 'Revised after sending — pending revised email dispatch' : `Negotiated Revision ${revCode}`}
                            >
                              {isPendingRevision ? `REV ${revCode} • Send` : `REV ${revCode}`}
                            </span>
                          )}
                          {isTestQuote && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 whitespace-nowrap">
                              🧪 Test Entry
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 align-top break-words">
                      <div 
                        onClick={() => setInspectingQuote(q)}
                        className="font-bold text-white cursor-pointer hover:text-purple-300 transition-colors leading-snug"
                      >
                        {clientInfo.primaryTitle}
                      </div>
                      {clientInfo.hasDistinctContact && (
                        <div className="text-[11px] text-slate-300 font-medium mt-0.5 leading-snug">
                          👤 {clientInfo.contactPerson}
                        </div>
                      )}
                      {clientInfo.phone && (
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">{clientInfo.phone}</div>
                      )}
                      {staffOwner.name && (
                        <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/25 text-[10px] font-semibold text-cyan-300">
                          <UserCheck className="w-2.5 h-2.5 shrink-0" />
                          <span>{staffOwner.name}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3.5 text-slate-300 align-top break-words leading-snug">
                      {q.items?.[0]?.description || 'Industrial Machinery Equipment'}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-cyan-300 text-right whitespace-nowrap align-top">
                      {(() => {
                        const items = Array.isArray(q.items) ? q.items : [];
                        const firstRate = Number(items[0]?.unitRate);
                        const qty0 = Math.max(1, Number(items[0]?.quantity) || 1);
                        const unitVal = firstRate > 0 ? firstRate : Math.round((Number(q.subTotal || q.grandTotal) || 0) / qty0);
                        return (
                          <div>
                            <div>₹{unitVal.toLocaleString('en-IN')}</div>
                            {items.length > 1 && (
                              <div className="text-[10px] text-slate-500">+{items.length - 1} item{items.length > 2 ? 's' : ''}</div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono font-bold text-emerald-400 text-right whitespace-nowrap align-top">
                      ₹{q.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3.5 text-slate-400 text-[11px] align-top break-words leading-snug">
                      {q.paymentTerms}
                    </td>
                    <td className="py-3.5 px-3 text-center align-top">
                      <div className="flex flex-col items-center gap-1.5">
                        <span className={`inline-block max-w-full px-2 py-0.5 rounded text-[10px] font-bold border leading-tight text-center break-words ${
                          q.status === 'ACCEPTED'
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                            : q.status === 'SENT'
                            ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                            : q.status === 'APPROVED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : q.status === 'PENDING_MANAGEMENT'
                            ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                            : q.status === 'PENDING_SALES_MANAGER'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                        }`}>
                          {q.status === 'DRAFT' && 'Draft (Unsubmitted)'}
                          {q.status === 'PENDING_SALES_MANAGER' && '⏳ Stage 1: Sales Mgr'}
                          {q.status === 'PENDING_MANAGEMENT' && '⏳ Stage 2: MD Review'}
                          {q.status === 'APPROVED' && '✅ Approved by Mgmt'}
                          {q.status === 'SENT' && 'Dispatched to Client'}
                          {q.status === 'ACCEPTED' && 'Converted to SO'}
                          {q.status === 'REJECTED' && 'Rejected'}
                          {!['DRAFT', 'PENDING_SALES_MANAGER', 'PENDING_MANAGEMENT', 'APPROVED', 'SENT', 'ACCEPTED', 'REJECTED'].includes(q.status) && q.status}
                        </span>
                        {(() => {
                          try {
                            if (q.specificationsNotes) {
                              const parsed = JSON.parse(q.specificationsNotes);
                              if (parsed?.verifiedInGmail) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyQuotationInGmail(q)}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-950 text-emerald-300 border border-sky-600/50 text-[9px] font-mono font-bold hover:bg-sky-900 transition-colors"
                                    title={parsed.verifiedInGmail.summaryNote || 'Confirmed in Gmail'}
                                  >
                                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                                    <span>Gmail Verified</span>
                                  </button>
                                );
                              }
                            }
                          } catch {}
                          return null;
                        })()}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center align-middle whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenViewQuotation(q)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-semibold text-xs inline-flex items-center gap-1.5 border border-slate-700 hover:border-purple-500/40 transition-all shadow-sm"
                          title="View printable official PDF quotation"
                        >
                          <Printer className="w-3.5 h-3.5 text-purple-400" />
                          <span>Print</span>
                        </button>
                        <button
                          onClick={() => handleOpenWhatsAppShareForQuotation(q)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 font-semibold text-xs inline-flex items-center gap-1.5 border border-emerald-600/50 hover:border-emerald-400 transition-all shadow-sm"
                          title="Share Quotation via WhatsApp directly to client"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                          <span>WhatsApp</span>
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center align-middle sticky right-0 bg-[#0c1220] group-hover:bg-[#151f33] z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors">
                      <div className="flex flex-col gap-1.5 w-full max-w-[165px] mx-auto">
                        {/* 1. Primary Action Row: Submit / Approval / Convert / Dispatch */}
                        {q.status === 'DRAFT' && (
                          <button
                            onClick={() => setApprovalActionModal({ quote: q, action: 'SUBMIT' })}
                            className="w-full py-1 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-semibold text-[11px] inline-flex items-center justify-center gap-1.5 border border-amber-500/30 transition-all shadow-sm"
                            title="Submit for 2-stage approval"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span>Submit Quote</span>
                          </button>
                        )}
                        {q.status === 'PENDING_SALES_MANAGER' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'APPROVE_MANAGER' })}
                              className="flex-1 py-1 px-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold text-[10px] inline-flex items-center justify-center gap-1 border border-emerald-500/30"
                              title="Approve as Sales Manager (Stage 1)"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Stage 1
                            </button>
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'REJECT' })}
                              className="py-1 px-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-semibold text-[10px] border border-rose-500/30"
                              title="Return to Draft for Revisions"
                            >
                              Revise
                            </button>
                          </div>
                        )}
                        {q.status === 'PENDING_MANAGEMENT' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'APPROVE_MANAGEMENT' })}
                              className="flex-1 py-1 px-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 font-semibold text-[10px] inline-flex items-center justify-center gap-1 border border-purple-500/30"
                              title="Grant Final Management Approval (Stage 2)"
                            >
                              <Award className="w-3 h-3 text-purple-400" /> Final
                            </button>
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'REJECT' })}
                              className="py-1 px-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-semibold text-[10px] border border-rose-500/30"
                              title="Return to Draft for Revisions"
                            >
                              Revise
                            </button>
                          </div>
                        )}
                        {q.status === 'APPROVED' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenDispatchModal(q)}
                              className="flex-1 py-1 px-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-[10px] inline-flex items-center justify-center gap-1 shadow"
                              title="Dispatch proposal to customer via email"
                            >
                              <Send className="w-3 h-3" /> Email
                            </button>
                            <button
                              onClick={() => {
                                setConvertingQuote(q);
                                setPoAdvance(Math.round(q.grandTotal * 0.5));
                              }}
                              className="flex-1 py-1 px-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px] inline-flex items-center justify-center gap-1 shadow"
                              title="Convert approved quote into Sales Order"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Issue PO
                            </button>
                          </div>
                        )}
                        {q.status === 'SENT' && (
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenDispatchModal(q)}
                                className={`py-1 px-1.5 rounded-lg font-semibold text-[10px] inline-flex items-center justify-center gap-1 border transition-all ${
                                  isPendingRevision
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 shadow-md shadow-amber-500/30 font-bold'
                                    : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-cyan-500/30'
                                }`}
                                title={isPendingRevision ? `Send Revised Negotiated Quotation (${revCode}) with customized email` : 'Re-dispatch quotation with custom cover note'}
                              >
                                <Send className="w-3 h-3" /> {isPendingRevision ? `Send ${revCode}` : 'Resend'}
                              </button>
                              <button
                                onClick={() => {
                                  setConvertingQuote(q);
                                  setPoAdvance(Math.round(q.grandTotal * 0.5));
                                }}
                                className="flex-1 py-1 px-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px] inline-flex items-center justify-center gap-1 shadow"
                                title="Convert sent quote into Sales Order"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Accept PO
                              </button>
                            </div>
                            <button
                              onClick={() => handleOpenInboxRepliesModal(q, true)}
                              className="w-full py-1 px-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 font-semibold text-[10px] inline-flex items-center justify-center gap-1.5 border border-indigo-500/40 transition-colors"
                              title="Read customer replies from info@aguatech.in Inbox & compose smart branded next email"
                            >
                              <Inbox className="w-3 h-3 text-indigo-300" />
                              <span>Inbox / Reply{replyCount > 0 ? ` (${replyCount})` : ''}</span>
                            </button>
                          </div>
                        )}
                        {q.status === 'ACCEPTED' && (
                          <div className="flex flex-col gap-1">
                            <div className="py-0.5 px-2 rounded bg-indigo-500/10 text-indigo-300 text-[10px] font-bold border border-indigo-500/20 text-center">
                              ✓ Converted to SO
                            </div>
                            <button
                              onClick={() => handleOpenInboxRepliesModal(q, true)}
                              className="w-full py-0.5 px-2 rounded-md bg-indigo-600/15 hover:bg-indigo-600/30 text-indigo-200 font-semibold text-[10px] inline-flex items-center justify-center gap-1 border border-indigo-500/30 transition-colors"
                              title="Read customer inbox replies & send branded follow-up"
                            >
                              <Inbox className="w-2.5 h-2.5 text-indigo-300" />
                              <span>Inbox / Reply</span>
                            </button>
                          </div>
                        )}

                        {/* 2. Secondary Row: Edit, Delete, and Gmail Check Buttons */}
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() => handleVerifyQuotationInGmail(q)}
                            disabled={isVerifyingGmail}
                            className="py-0.5 px-1.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-semibold text-[10px] inline-flex items-center justify-center gap-1 border border-sky-500/30 transition-colors"
                            title="Check and verify dispatch directly in Gmail mailbox"
                          >
                            <Search className="w-2.5 h-2.5 text-sky-400" />
                            <span>Gmail</span>
                          </button>
                          <button
                            onClick={() => handleOpenEditQuotation(q)}
                            disabled={q.status === 'ACCEPTED'}
                            className="flex-1 py-0.5 px-2 rounded-md bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 font-semibold text-[10px] inline-flex items-center justify-center gap-1 border border-blue-500/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Edit quotation pricing, specs, terms, and items"
                          >
                            <Edit3 className="w-3 h-3 text-blue-400" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleTriggerDeleteQuotation(q)}
                            disabled={q.status === 'ACCEPTED'}
                            className="flex-1 py-0.5 px-2 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-[10px] inline-flex items-center justify-center gap-1 border border-rose-500/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Delete quotation with audit reason"
                          >
                            <Trash2 className="w-3 h-3 text-rose-400" />
                            <span>Delete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleQuotationTestFlag(q, isTestQuote)}
                            className={`py-0.5 px-1.5 rounded-md font-bold text-[9px] border transition-colors ${
                              isTestQuote
                                ? 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border-amber-500/40'
                                : 'bg-slate-800 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 border-slate-700'
                            }`}
                            title={isTestQuote ? 'Unmark Test Entry flag' : 'Highlight as Test Entry & exclude from Key Quotations pipeline'}
                          >
                            {isTestQuote ? '🧪 Test' : 'Mark Test'}
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. CONFIRMED SALES ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Confirmed Industrial Sales Orders</h3>
              <p className="text-xs text-slate-400">Tracks Client PO References, advance received, delivery promise dates, and triggers GST Invoicing</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search SO no, client, PO ref..."
                  value={orderSearchTerm}
                  onChange={(e) => setOrderSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {orderSearchTerm && (
                  <button
                    onClick={() => setOrderSearchTerm('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {orderSearchTerm ? `${filteredOrders.length} of ${orders.length} Orders` : `${orders.length} Confirmed Orders`}
              </span>
            </div>
          </div>

          <div 
            ref={orderTableRef}
            className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner"
          >
            <table className="w-full text-left text-xs border-collapse min-w-[1455px] table-fixed">
              <colgroup>
                <col style={{ width: '165px' }} />
                <col style={{ width: '230px' }} />
                <col style={{ width: '155px' }} />
                <col style={{ width: '115px' }} />
                <col style={{ width: '115px' }} />
                <col style={{ width: '115px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '195px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-3 px-3.5 bg-slate-900">SO Number</th>
                  <th className="py-3 px-3.5 bg-slate-900">Company &amp; Contact</th>
                  <th className="py-3 px-3.5 bg-slate-900">Customer PO Ref</th>
                  <th className="py-3 px-3.5 text-right bg-slate-900 text-cyan-300">Unit Price (₹)</th>
                  <th className="py-3 px-3.5 text-right bg-slate-900">Order Value</th>
                  <th className="py-3 px-3.5 text-right bg-slate-900">Advance Paid</th>
                  <th className="py-3 px-3.5 text-right bg-slate-900">Balance</th>
                  <th className="py-3 px-3.5 bg-slate-900">Delivery Promise</th>
                  <th className="py-3 px-3.5 text-center bg-slate-900">Status</th>
                  <th className="py-3 px-3.5 text-center sticky right-0 bg-slate-900 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">
                    Action & Documents
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      No sales orders found matching "{orderSearchTerm}".
                      <button onClick={() => setOrderSearchTerm('')} className="ml-2 text-cyan-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredOrders.map((o) => {
                  const isTestOrder = Boolean(
                    (o as any).notes?.toUpperCase().includes('TEST') ||
                    (o as any).specialInstructions?.toUpperCase().includes('TEST') ||
                    (o as any).customerPoNumber?.toUpperCase().includes('TEST')
                  );
                  const hasDistinctOrderContact = Boolean(
                    o.customerName && o.customerCompany && o.customerName.trim().toLowerCase() !== o.customerCompany.trim().toLowerCase()
                  );
                  return (
                  <tr key={o.id} className="hover:bg-slate-850/60 group">
                    <td className="py-3.5 px-3.5 font-mono font-bold text-blue-400 align-top">
                      <div className="flex flex-col items-start gap-1">
                        <span className="break-all leading-tight">{o.orderNumber}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          OA Dt: {new Date(o.orderDate).toLocaleDateString('en-GB')}
                        </span>
                        <span className="text-[10px] font-semibold text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/25 px-1.5 py-0.5 rounded break-all">
                          Project: {(o as any).projectNumber || o.orderNumber}
                        </span>
                        {(() => {
                          try {
                            const meta = o.specialInstructions ? JSON.parse(o.specialInstructions) : null;
                            if (meta?.piNumber) {
                              return (
                                <span className="text-[9.5px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded break-all">
                                  PI: {meta.piNumber}{meta.piDate ? ` (${new Date(meta.piDate).toLocaleDateString('en-GB')})` : ''}
                                </span>
                              );
                            }
                          } catch {}
                          return null;
                        })()}
                        {isTestOrder && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 whitespace-nowrap">
                            🧪 Test Entry
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 align-top break-words">
                      <div className="font-bold text-white leading-snug">{o.customerCompany || o.customerName}</div>
                      {hasDistinctOrderContact && (
                        <div className="text-[11px] text-slate-300 font-medium mt-0.5 leading-snug">👤 {o.customerName}</div>
                      )}
                      {o.customerPhone && (
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">{o.customerPhone}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono font-semibold text-slate-200 align-top break-words">
                      <div className="leading-snug">{o.customerPoNumber || 'PO-DIRECT'}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        PO Dt: {new Date((o as any).customerPoDate || o.orderDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-cyan-300 text-right whitespace-nowrap align-top">
                      {(() => {
                        const qItems = Array.isArray((o as any).quotation?.items) ? (o as any).quotation.items : [];
                        const firstRate = Number(qItems[0]?.unitRate);
                        const totalQty = qItems.reduce((s: number, it: any) => s + (Number(it.quantity) || 1), 0) || 1;
                        const unitVal = firstRate > 0 ? firstRate : Math.round((Number(o.totalAmount) || 0) / totalQty);
                        return (
                          <div>
                            <div>₹{unitVal.toLocaleString('en-IN')}</div>
                            {qItems.length > 1 && (
                              <div className="text-[10px] text-slate-500">+{qItems.length - 1} item{qItems.length > 2 ? 's' : ''}</div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono font-bold text-white text-right whitespace-nowrap align-top">
                      ₹{o.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-emerald-400 font-semibold text-right whitespace-nowrap align-top">
                      ₹{o.advanceReceived.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-amber-400 text-right whitespace-nowrap align-top">
                      ₹{o.balanceAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-slate-300 align-top whitespace-nowrap">
                      {o.deliveryPromiseDate ? new Date(o.deliveryPromiseDate).toLocaleDateString() : '4-5 Weeks'}
                    </td>
                    <td className="py-3.5 px-3 text-center align-top">
                      <span className={`inline-block max-w-full px-2 py-0.5 rounded text-[10px] font-bold border leading-tight break-words ${
                        o.status === 'DISPATCHED'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                          : o.status === 'PARTLY_DISPATCHED'
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                          : o.status === 'READY_FOR_DISPATCH'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : o.status === 'HOLD'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center align-middle sticky right-0 bg-[#0c1220] group-hover:bg-[#151f33] z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors">
                      <div className="flex flex-col gap-1.5 w-full max-w-[170px] mx-auto">
                        {/* Row 1: Primary Action (Invoice & DC or Project) */}
                        <div className="flex items-center gap-1 justify-center">
                          {o.status !== 'DISPATCHED' ? (
                            <button
                              onClick={() => {
                                let ordMeta: any = {};
                                try {
                                  if ((o as any).specialInstructions) ordMeta = JSON.parse((o as any).specialInstructions);
                                } catch { }
                                const qItems = (o as any).quotation?.items || [];
                                const sumQty = qItems.reduce((s: number, it: any) => s + (Number(it.quantity) || 1), 0) || 1;
                                const totQty = Math.max(1, Number(ordMeta.totalQty || sumQty) || 1);
                                const prevDisp = Math.max(0, Number(ordMeta.dispatchedQty) || 0);
                                const ordBillAddr = ordMeta.billingAddress || (o as any).quotation?.customerAddress || (o as any).customer?.billingAddress || '';
                                const ordShipAddr = ordMeta.shippingAddress || (o as any).customer?.shippingAddress || ordBillAddr;
                                const ordGst = ordMeta.customerGst || (o as any).quotation?.customerGst || (o as any).customer?.gstin || '';
                                const advPaid = Number(o.advanceReceived || 0);
                                const balDue = Math.max(0, Number(o.balanceAmount ?? (Number(o.totalAmount || 0) - advPaid)));
                                setGeneratingOrder(o);
                                setCustomInvoiceNo('');
                                setCustomInvoiceDate(new Date().toISOString().slice(0, 10));
                                setCustomChallanNo('');
                                setInvoicePaymentStatus(balDue === 0 ? 'PAID' : (advPaid > 0 ? 'PARTIAL' : 'UNPAID'));
                                setInvoiceIsPartialDispatch(o.status === 'PARTLY_DISPATCHED' || totQty > 1);
                                setInvoiceDispatchTotalQty(totQty);
                                setInvoiceDispatchLotQty(Math.max(1, totQty - prevDisp));
                                setTransporterId('');
                                setLrNumber('');
                                setEWayBill('');
                                setEWayBillDate(new Date().toISOString().slice(0, 10));
                                setInvCustomerGst(ordGst);
                                setInvBillingAddress(ordBillAddr);
                                setInvShippingAddress(ordShipAddr);
                                setInvPaymentTerms((o as any).paymentTerms || '50% Advance with PO, Balance prior to Dispatch');
                                setInvAdvanceReceived(advPaid);
                                setInvBalanceDue(balDue);
                                setInvPfCharges(Number(ordMeta.pfCharges || 0));
                                setInvDiscountAmount(Number((o as any).quotation?.discountAmount || ordMeta.discountAmount || 0));
                                setInvIrnNumber('');
                                setInvAckNumber('');
                                setInvAckDate('');
                                setInvOtherReferences(Array.isArray(ordMeta.machineSerials) && ordMeta.machineSerials.length ? `S/N: ${ordMeta.machineSerials.join(', ')}` : '');
                                setInvNotes('');
                              }}
                              className="flex-1 px-2 py-1 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-[10px] flex items-center justify-center gap-1 shadow-sm"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Invoice & DC</span>
                            </button>
                          ) : (
                            <span className="flex-1 py-1 text-purple-400 font-bold text-[10px] flex items-center justify-center gap-1">
                              <Truck className="w-3 h-3" />
                              <span>Dispatched</span>
                            </span>
                          )}
                          <button
                            onClick={() => handleLaunchProductionProject(o)}
                            className="px-2 py-1 rounded-md bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="Launch Shop Floor Project & Routing"
                          >
                            <Factory className="w-3 h-3 text-emerald-400" />
                            <span>{(o as any).projectNumber ? (o as any).projectNumber : 'Project'}</span>
                          </button>
                        </div>

                        {/* Row 2: Print OA, Proforma Invoice (PI), Edit SO & Delete Order */}
                        <div className="flex items-center gap-1 justify-center flex-wrap">
                          <button
                            onClick={() => setViewOrderAcceptance(o)}
                            className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="View & Print Official Order Acceptance (OA)"
                          >
                            <Printer className="w-3 h-3 text-cyan-400" />
                            <span>OA</span>
                          </button>
                          <button
                            onClick={() => handleOpenWhatsAppShareForOrder(o, 'OA')}
                            className="px-2 py-0.5 rounded-md bg-emerald-950/50 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/50 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="Share Order Acceptance (OA) via WhatsApp"
                          >
                            <WhatsAppIcon className="w-3 h-3 text-emerald-400" />
                            <span>WA OA</span>
                          </button>
                          <button
                            onClick={() => setViewProformaOrder(o)}
                            className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="View & Print Official Proforma Invoice (PI)"
                          >
                            <FileCheck className="w-3 h-3 text-emerald-400" />
                            <span>PI</span>
                          </button>
                          <button
                            onClick={() => handleOpenWhatsAppShareForOrder(o, 'PI')}
                            className="px-2 py-0.5 rounded-md bg-teal-950/50 hover:bg-teal-900 text-teal-300 border border-teal-600/50 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="Share Proforma Invoice (PI) via WhatsApp"
                          >
                            <WhatsAppIcon className="w-3 h-3 text-teal-400" />
                            <span>WA PI</span>
                          </button>
                          <button
                            onClick={() => handleOpenProformaModal(o)}
                            className="flex-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-all shadow-sm"
                            title="Step-by-Step Milestone PI Generator (20% Advance, 60% PDI, 20% Commissioning)"
                          >
                            <CreditCard className="w-3 h-3 text-emerald-200" />
                            <span>Milestone PI</span>
                          </button>
                          <button
                            onClick={() => handleOpenEditOrderModal(o)}
                            className="px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="Edit Sales Order details, Client PO, Billing & Shipping Address"
                          >
                            <Edit3 className="w-3 h-3 text-amber-400" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleTriggerDeleteOrder(o)}
                            className="p-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                            title="Void / Delete Sales Order (with mandatory audit reason)"
                          >
                            <Trash2 className="w-3 h-3 text-rose-400" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. GST TAX INVOICES & DELIVERY CHALLANS TAB */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          {/* Tax Invoices Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  <span>GST Tax Invoices (Form GST INV-1 Compliant)</span>
                </h3>
                <p className="text-xs text-slate-400">Includes CGST/SGST/IGST breakdown, E-Way Bill Number, and transporter logistics</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search invoice no, GSTIN, E-Way..."
                    value={invoiceSearchTerm}
                    onChange={(e) => setInvoiceSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  {invoiceSearchTerm && (
                    <button
                      onClick={() => setInvoiceSearchTerm('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                  {invoiceSearchTerm ? `${filteredInvoices.length} of ${invoices.length} Invoices` : `${invoices.length} Invoices`}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)] min-h-[260px] border border-slate-800 rounded-xl relative shadow-inner">
              <table className="w-full text-left text-xs border-collapse min-w-[1475px] table-fixed">
                <colgroup>
                  <col style={{ width: '180px' }} />
                  <col style={{ width: '115px' }} />
                  <col style={{ width: '165px' }} />
                  <col style={{ width: '145px' }} />
                  <col style={{ width: '235px' }} />
                  <col style={{ width: '115px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '105px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '160px' }} />
                </colgroup>
                <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                  <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-3.5 bg-slate-900">Invoice No.</th>
                    <th className="py-3 px-3.5 bg-slate-900">Invoice Date</th>
                    <th className="py-3 px-3.5 bg-slate-900">Client GSTIN</th>
                    <th className="py-3 px-3.5 bg-slate-900">E-Way Bill No.</th>
                    <th className="py-3 px-3.5 bg-slate-900">Transporter &amp; Vehicle</th>
                    <th className="py-3 px-3.5 text-right bg-slate-900 text-cyan-300">Unit Price (₹)</th>
                    <th className="py-3 px-3.5 text-right bg-slate-900">Taxable Value</th>
                    <th className="py-3 px-3.5 text-right bg-slate-900">GST</th>
                    <th className="py-3 px-3.5 text-right bg-slate-900">Grand Total</th>
                    <th className="py-3 px-3.5 text-right sticky right-0 bg-slate-900 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        No invoices found matching "{invoiceSearchTerm}".
                        <button onClick={() => setInvoiceSearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : filteredInvoices.map((inv) => {
                    const isTest = Boolean(
                      (inv.notes && inv.notes.toUpperCase().includes('TEST')) ||
                      inv.invoiceNumber.includes('002') ||
                      inv.invoiceNumber.includes('003') ||
                      inv.invoiceNumber.includes('004')
                    );
                    return (
                      <tr key={inv.id} className="hover:bg-slate-850/60 group">
                        <td className="py-3.5 px-3.5 font-mono font-bold text-emerald-400 align-top">
                          <div className="flex flex-col items-start gap-1">
                            <span className="break-all leading-tight">{inv.invoiceNumber}</span>
                            {isTest && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 whitespace-nowrap">
                                🧪 Test Entry
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-slate-300 whitespace-nowrap align-top">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                        <td className="py-3.5 px-3.5 font-mono text-slate-300 whitespace-nowrap align-top">{inv.customerGst || '27AAACT2727Q1ZT'}</td>
                        <td className="py-3.5 px-3.5 font-mono font-semibold text-cyan-400 whitespace-nowrap align-top">{inv.eWayBillNumber || '281098451290'}</td>
                        <td className="py-3.5 px-3.5 align-top break-words">
                          <div className="font-semibold text-white leading-snug">{inv.transporterName}</div>
                          <div className="font-mono text-[10px] text-slate-400 mt-0.5">{inv.vehicleNumber} (LR: {inv.lrNumber})</div>
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-cyan-300 text-right whitespace-nowrap align-top">
                          {(() => {
                            const qItems = Array.isArray((inv as any).salesOrder?.quotation?.items) ? (inv as any).salesOrder.quotation.items : [];
                            const firstRate = Number(qItems[0]?.unitRate);
                            const totalQty = qItems.reduce((s: number, it: any) => s + (Number(it.quantity) || 1), 0) || 1;
                            const unitVal = firstRate > 0 ? firstRate : Math.round((Number(inv.taxableAmount) || 0) / totalQty);
                            return `₹${unitVal.toLocaleString('en-IN')}`;
                          })()}
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-slate-300 text-right whitespace-nowrap align-top">₹{inv.taxableAmount.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-3.5 font-mono text-slate-400 text-right whitespace-nowrap align-top">₹{(inv.cgstAmount + inv.sgstAmount + inv.igstAmount).toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-3.5 font-mono font-bold text-emerald-400 text-right whitespace-nowrap align-top">₹{inv.grandTotal.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap align-middle sticky right-0 bg-[#0c1220] group-hover:bg-[#151f33] z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenWhatsAppShareForInvoice(inv)}
                              className="px-2 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-600/50 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                              title="Share Tax Invoice details via WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                              <span>WhatsApp</span>
                            </button>
                            <button
                              onClick={() => handleOpenEditInvoiceModal(inv)}
                              className="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                              title="Edit Tax Invoice (match external ERP number, date, e-way bill, addresses, payment status)"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => setViewInvoice(inv)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-[11px] flex items-center gap-1.5 border border-slate-700"
                            >
                              <Printer className="w-3.5 h-3.5 text-emerald-400" />
                              <span>View / Print</span>
                            </button>
                            <button
                              onClick={() => handleExecuteDeleteInvoice(inv)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                              title="Delete Invoice (with mandatory audit reason)"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Delivery Challans Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Truck className="w-4 h-4 text-purple-400" />
                  <span>Delivery Challans (Rule 55 - Capital Goods Transport)</span>
                </h3>
                <p className="text-xs text-slate-400">Accompanies machinery shipment for transit checkposts and gate pass verification</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search DC no, items, vehicle, phone..."
                    value={challanSearchTerm}
                    onChange={(e) => setChallanSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  {challanSearchTerm && (
                    <button
                      onClick={() => setChallanSearchTerm('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                  {challanSearchTerm ? `${filteredChallans.length} of ${challans.length} Challans` : `${challans.length} Challans`}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)] min-h-[260px] border border-slate-800 rounded-xl relative shadow-inner">
              <table className="w-full text-left text-xs border-collapse min-w-[1310px] table-fixed">
                <colgroup>
                  <col style={{ width: '175px' }} />
                  <col style={{ width: '115px' }} />
                  <col style={{ width: '280px' }} />
                  <col style={{ width: '185px' }} />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '135px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '160px' }} />
                </colgroup>
                <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                  <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-3.5 bg-slate-900">DC Number</th>
                    <th className="py-3 px-3.5 bg-slate-900">Challan Date</th>
                    <th className="py-3 px-3.5 bg-slate-900">Dispatched Items</th>
                    <th className="py-3 px-3.5 bg-slate-900">Transporter</th>
                    <th className="py-3 px-3.5 bg-slate-900">Vehicle Number</th>
                    <th className="py-3 px-3.5 bg-slate-900">Driver Phone</th>
                    <th className="py-3 px-3.5 text-center bg-slate-900">Status</th>
                    <th className="py-3 px-3.5 text-right sticky right-0 bg-slate-900 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredChallans.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No delivery challans found matching "{challanSearchTerm}".
                        <button onClick={() => setChallanSearchTerm('')} className="ml-2 text-purple-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : filteredChallans.map((dc) => {
                    const isTest = Boolean(
                      (dc.itemsSummary && dc.itemsSummary.toUpperCase().includes('TEST')) ||
                      dc.challanNumber.includes('003') ||
                      dc.challanNumber.includes('004') ||
                      dc.challanNumber.includes('005')
                    );
                    return (
                      <tr key={dc.id} className="hover:bg-slate-850/60 group">
                        <td className="py-3.5 px-3.5 font-mono font-bold text-purple-400 align-top">
                          <div className="flex flex-col items-start gap-1">
                            <span className="break-all leading-tight">{dc.challanNumber}</span>
                            {isTest && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 whitespace-nowrap">
                                🧪 Test Entry
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-slate-300 whitespace-nowrap align-top">{new Date(dc.challanDate).toLocaleDateString()}</td>
                        <td className="py-3.5 px-3.5 font-medium text-slate-200 align-top break-words leading-snug">{dc.itemsSummary}</td>
                        <td className="py-3.5 px-3.5 text-slate-300 align-top break-words">{dc.transporterName}</td>
                        <td className="py-3.5 px-3.5 font-mono font-bold text-cyan-400 whitespace-nowrap align-top">{dc.vehicleNumber}</td>
                        <td className="py-3.5 px-3.5 font-mono text-emerald-400 whitespace-nowrap align-top">{dc.driverPhone}</td>
                        <td className="py-3.5 px-3 text-center align-top">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 whitespace-nowrap">
                            {dc.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap align-middle sticky right-0 bg-[#0c1220] group-hover:bg-[#151f33] z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenWhatsAppShareForChallan(dc)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-600/50 font-semibold text-[11px] flex items-center gap-1.5 transition-colors"
                              title="Share Delivery Challan transit details via WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                              <span>WhatsApp</span>
                            </button>
                            <button
                              onClick={() => setViewChallan(dc)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-semibold text-[11px] inline-flex items-center gap-1.5 border border-slate-700"
                            >
                              <Printer className="w-3.5 h-3.5 text-purple-400" />
                              <span>Print DC</span>
                            </button>
                            <button
                              onClick={() => handleExecuteDeleteChallan(dc)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                              title="Delete Delivery Challan (with mandatory audit reason)"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. AUDIT REGISTER (DELETED RECORDS LOG) TAB */}
      {activeTab === 'audit' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Enterprise Audit Register — Deleted Records Log</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  Statutory Audit &amp; Compliance
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Full trace audit log tracking every voided quotation, sales order, tax invoice, delivery challan, and production voucher with mandatory legal justification.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search audit records..."
                value={auditSearchTerm}
                onChange={(e) => setAuditSearchTerm(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
              />
              <button
                type="button"
                onClick={fetchDeletedRecords}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
              >
                <History className="w-3.5 h-3.5 text-rose-400" />
                <span>Refresh ({deletedRecords.length})</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)] min-h-[300px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1250px] table-fixed">
              <colgroup>
                <col style={{ width: '160px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '280px' }} />
                <col style={{ width: '160px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Record Type</th>
                  <th className="py-3 px-4">Document No.</th>
                  <th className="py-3 px-4">Client / Party</th>
                  <th className="py-3 px-4 text-right">Value / Ref</th>
                  <th className="py-3 px-4">Reason & Justification</th>
                  <th className="py-3 px-4 text-right">Deleted By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {deletedRecords
                  .filter(r => {
                    if (!auditSearchTerm.trim()) return true;
                    const term = auditSearchTerm.toLowerCase();
                    return (
                      (r.entityNumber && r.entityNumber.toLowerCase().includes(term)) ||
                      (r.partyName && r.partyName.toLowerCase().includes(term)) ||
                      (r.reasonText && r.reasonText.toLowerCase().includes(term)) ||
                      (r.deletedByName && r.deletedByName.toLowerCase().includes(term)) ||
                      (r.entityType && r.entityType.toLowerCase().includes(term))
                    );
                  })
                  .map((rec) => {
                    const isInvoice = rec.entityType?.includes('Invoice');
                    const isChallan = rec.entityType?.includes('Challan');
                    const isOrder = rec.entityType?.includes('Order');
                    const isQuote = rec.entityType?.includes('Quotation');

                    return (
                      <tr key={rec.id} className="hover:bg-slate-850/60 group">
                        <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap text-[11px]">
                          {new Date(rec.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isInvoice ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            isChallan ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                            isOrder ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                            isQuote ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {rec.entityType}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-white whitespace-nowrap">
                          {rec.entityNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-200">
                          {rec.partyName || '—'}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-300 text-right whitespace-nowrap">
                          {rec.amount ? (typeof rec.amount === 'number' ? `₹${rec.amount.toLocaleString('en-IN')}` : rec.amount) : '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          <div className="font-semibold text-rose-300">{rec.reasonCategory?.replace(/_/g, ' ')}</div>
                          <div className="text-[11px] text-slate-400">{rec.reasonText}</div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="font-semibold text-white">{rec.deletedByName || 'Administrator'}</div>
                          <div className="text-[10px] font-mono text-slate-400">{rec.deletedByRole || 'ADMIN'}</div>
                        </td>
                      </tr>
                    );
                  })}
                {deletedRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <ShieldAlert className="w-8 h-8 text-slate-600" />
                        <div className="text-sm font-semibold text-slate-400">Audit History Clean</div>
                        <div className="text-xs text-slate-500">No records have been deleted yet. When any test or mistaken record is deleted, it will be logged here.</div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE NEW QUOTATION MODAL (FULL-SCREEN STUDIO) */}
      {isCreateQuoteOpen && (
        <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-[97vw] xl:max-w-[1620px] bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-5 sm:p-7 space-y-6 max-h-[96vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    editingQuote 
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' 
                      : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                  }`}>
                    {editingQuote ? 'EDIT & REVISE QUOTATION' : 'NEW PROPOSAL STUDIO'}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    🛡️ SAFE TESTING (DRAFT)
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-400" />
                  <span>
                    {editingQuote 
                      ? `Edit Commercial Quotation: ${editingQuote.quotationNumber}` 
                      : 'Create Formal Engineering Quotation'}
                  </span>
                </h3>
                <p className="text-sm text-slate-400">
                  {editingQuote 
                    ? 'Update equipment items, unit rates, tax jurisdiction, or commercial clauses. Linked lead timeline will record revision.' 
                    : 'Full-screen engineering proposal workspace with live technical spec builder, hover catalog preview & GST calculation'}
                </p>
              </div>
              <button 
                onClick={() => {
                  setIsCreateQuoteOpen(false);
                  setEditingQuote(null);
                }} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuotation} className="space-y-6 text-xs">
              {/* Revision Reason Input when Editing */}
              {editingQuote && (() => {
                const editSpecsMeta = parseQuoteSpecsMeta(editingQuote);
                const isPostSendEdit = editingQuote.status === 'SENT' || Boolean(editSpecsMeta.lastDispatch?.dispatchedAt);
                const nextRevNum = Number(editSpecsMeta.revisionCount || 0) + 1;
                const baseNo = editSpecsMeta.baseQuotationNumber || editingQuote.quotationNumber.replace(/-R\d+$/i, '');
                return (
                  <div className={`p-4 rounded-xl border space-y-2 ${isPostSendEdit ? 'bg-amber-500/10 border-amber-500/40' : 'bg-blue-500/10 border-blue-500/30'}`}>
                    {isPostSendEdit && (
                      <div className="flex items-start gap-2 pb-2 mb-1 border-b border-amber-500/25 text-amber-200 text-[11px]">
                        <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-amber-300">Post-Send Negotiated Revision Detected:</span> Because <span className="font-mono font-bold">{editingQuote.quotationNumber}</span> was already dispatched to the customer, saving your changes will automatically tag it as <span className="font-mono font-bold text-white">{baseNo}-R{nextRevNum}</span> and open the customizable Revised Email Composer.
                        </div>
                      </div>
                    )}
                    <label className="text-xs font-bold text-white flex items-center gap-2">
                      <Edit3 className={`w-4 h-4 ${isPostSendEdit ? 'text-amber-400' : 'text-blue-400'}`} />
                      <span>{isPostSendEdit ? 'Negotiation / Revision Summary (Used to pre-fill Revised Email Cover Note):' : 'Reason for Quotation Revision / Modification:'}</span>
                    </label>
                    <input
                      type="text"
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                      placeholder={isPostSendEdit
                        ? 'e.g. Negotiated special price + 1-year AMC inclusive after warranty as discussed on phone...'
                        : 'e.g. Corrected mistake in unit rate, updated client specs, or revised payment terms...'}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                    />
                  </div>
                );
              })()}
              {/* Customer Details */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-400" />
                    <span>1. Customer, Plant &amp; GST Jurisdiction</span>
                  </span>
                  {unifiedCustomerOptions.length > 0 && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <SearchableSelect
                        actionMode
                        size="sm"
                        accentColor="blue"
                        className="w-full sm:w-96"
                        placeholder={`Search & Pick Existing Customer (${unifiedCustomerOptions.length} in Master & Quotes)...`}
                        searchPlaceholder="Search company, contact, phone, GSTIN, city..."
                        options={unifiedCustomerOptions}
                        onChange={(custId) => {
                          if (custId) handleSelectCustomer(custId);
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 block">Company / Entity Name *</label>
                      {quoteFormData.customerCompany && (
                        customers.some(c => c.companyName?.trim().toLowerCase() === quoteFormData.customerCompany.trim().toLowerCase()) ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 px-1.5 py-0.2 rounded flex items-center gap-1" title="Official Account in Enterprise Customer Master">
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> In Master
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-300 bg-amber-950/50 border border-amber-500/30 px-1.5 py-0.2 rounded flex items-center gap-1" title="Quotation Prospect (Inquiry). Maintained in pre-sales records and auto-promotes to Customer Master when PO is confirmed.">
                            <Sparkles className="w-2.5 h-2.5 text-amber-400" /> Quotation Prospect (Converts on PO)
                          </span>
                        )
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      value={quoteFormData.customerCompany}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerCompany: e.target.value })}
                      placeholder="e.g. Tata AutoComp Systems Ltd."
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Person Name</label>
                    <input
                      type="text"
                      value={quoteFormData.customerName}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerName: e.target.value })}
                      placeholder="e.g. Ramesh Shinde"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Phone / Mobile *</label>
                    <input
                      type="text"
                      required
                      value={quoteFormData.customerPhone}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerPhone: e.target.value })}
                      placeholder="+91-9822301760"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 block">Email Address (Comma-separated)</label>
                      {quoteFormData.plantName && (
                        <span className="text-[10px] text-cyan-300 font-mono">
                          Plant: {quoteFormData.plantName}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={quoteFormData.customerEmail}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerEmail: e.target.value })}
                      placeholder="purchase@tatacomponents.com, buyer@tatacomponents.com"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                    {(() => {
                      const matchedCust = resolveCustomerRecord(quoteFormData.customerId, quoteFormData.customerCompany);
                      const { selectedPlantEmails, otherPlantEmails } = getPlantEmailSuggestions(
                        matchedCust,
                        quoteFormData.shippingAddressId || '',
                        quoteFormData.plantName || ''
                      );
                      const chips = [...selectedPlantEmails, ...otherPlantEmails];
                      if (chips.length === 0) return null;
                      return (
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          <span className="text-[10px] text-slate-400">Select saved:</span>
                          {chips.map((item) => {
                            const active = splitEmailTokens(quoteFormData.customerEmail).some(
                              (e) => e.toLowerCase() === item.email.toLowerCase()
                            );
                            return (
                              <button
                                key={`${item.label}-${item.email}`}
                                type="button"
                                onClick={() => {
                                  const next = active
                                    ? splitEmailTokens(quoteFormData.customerEmail)
                                        .filter((e) => e.toLowerCase() !== item.email.toLowerCase())
                                        .join(', ')
                                    : appendEmailToken(quoteFormData.customerEmail, item.email);
                                  setQuoteFormData({ ...quoteFormData, customerEmail: next });
                                }}
                                className={`text-[10px] px-1.5 py-0.5 rounded border font-mono transition-colors ${
                                  active
                                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                                    : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border-slate-700'
                                }`}
                              >
                                {active ? '✓' : '+'} {item.email} ({item.label})
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Customer Plant / Works Site</label>
                    {(() => {
                      const matchedCust = resolveCustomerRecord(quoteFormData.customerId, quoteFormData.customerCompany);
                      const plants = matchedCust?.shippingAddresses || [];
                      const isCustomPlant =
                        quoteFormData.shippingAddressId === '__NEW__' ||
                        (Boolean(quoteFormData.plantName) &&
                          !plants.some((p) => p.id === quoteFormData.shippingAddressId || p.plantName.toLowerCase() === String(quoteFormData.plantName || '').toLowerCase()));
                      return (
                        <div className="space-y-1.5">
                          <select
                            value={isCustomPlant ? '__NEW__' : (quoteFormData.shippingAddressId || '')}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__NEW__') {
                                setQuoteFormData({
                                  ...quoteFormData,
                                  shippingAddressId: '__NEW__',
                                  plantName: ''
                                });
                              } else if (!val) {
                                setQuoteFormData({
                                  ...quoteFormData,
                                  shippingAddressId: '',
                                  plantName: ''
                                });
                              } else {
                                const pl = plants.find((p) => p.id === val);
                                if (pl) {
                                  const pEmails = splitEmailTokens(pl.plantEmails);
                                  setQuoteFormData({
                                    ...quoteFormData,
                                    shippingAddressId: pl.id,
                                    plantName: pl.plantName,
                                    customerAddress: pl.address || quoteFormData.customerAddress,
                                    customerGst: pl.branchGstin || quoteFormData.customerGst,
                                    stateCode: pl.stateCode || quoteFormData.stateCode,
                                    customerEmail: pEmails.length > 0 ? pEmails.join(', ') : quoteFormData.customerEmail
                                  });
                                }
                              }
                            }}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                          >
                            <option value="">-- Select Plant / Works ({plants.length} registered) --</option>
                            {plants.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.plantName} ({p.city || 'Works'}){p.plantEmails ? ` • ${splitEmailTokens(p.plantEmails).length} email(s)` : ''}
                              </option>
                            ))}
                            <option value="__NEW__">+ Add / Enter New Plant Name...</option>
                          </select>
                          {isCustomPlant && (
                            <input
                              type="text"
                              value={quoteFormData.plantName || ''}
                              onChange={(e) => setQuoteFormData({ ...quoteFormData, plantName: e.target.value })}
                              placeholder="e.g. Chakan Plant 2 / Ranjangaon Works"
                              className="w-full bg-slate-800 border border-cyan-500/40 rounded-lg px-2.5 py-1 text-cyan-200 text-xs"
                            />
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={quoteFormData.customerGst}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerGst: e.target.value.toUpperCase() })}
                      placeholder="27AAACT2727Q1ZT"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">State Code (MH vs Other State)</label>
                    <select
                      value={quoteFormData.stateCode}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, stateCode: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    >
                      <option value="MH">MH (Maharashtra - CGST 9% + SGST 9%)</option>
                      <option value="DL">DL (Delhi - IGST 18%)</option>
                      <option value="KA">KA (Karnataka - IGST 18%)</option>
                      <option value="GJ">GJ (Gujarat - IGST 18%)</option>
                      <option value="TN">TN (Tamil Nadu - IGST 18%)</option>
                      <option value="OT">Other Inter-State (IGST 18%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Quotation Number (Auto-allocated)</label>
                    <input
                      type="text"
                      value={quoteFormData.quotationNumber || ''}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, quotationNumber: e.target.value })}
                      placeholder="e.g. AEPL-26-CE-0391 or AEPL/26/CE-0391 (Auto if blank)"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-purple-300 font-mono font-bold"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-slate-400 block mb-1">Registered Billing Address</label>
                    <input
                      type="text"
                      value={quoteFormData.customerAddress}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerAddress: e.target.value })}
                      placeholder="Plot No. 12, Bhosari Industrial Area, MIDC Pune - 411026"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Machinery Items Table */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
                      <Truck className="w-4 h-4 text-purple-400" />
                      <span>2. Products, Technical Studio &amp; Pricing ({quoteFormData.items.length} {quoteFormData.items.length === 1 ? 'Product' : 'Products'})</span>
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pick a model with live hover specification preview, customize parameters with 1-click technical chips, and set pricing.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-slate-950 border border-amber-500/30 rounded-lg p-1 text-[10px]">
                      <span className="text-slate-400 font-semibold px-1.5">Auto Spec:</span>
                      <button
                        type="button"
                        onClick={() => setPreferOldSystemSpecs(true)}
                        title="Automatically fill Old System ERP Description when selecting products"
                        className={`px-2 py-1 rounded font-bold transition-colors ${
                          preferOldSystemSpecs
                            ? 'bg-amber-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Old System Preferred
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreferOldSystemSpecs(false)}
                        title="Use 2026 FlowERP Catalog Description by default"
                        className={`px-2 py-1 rounded font-bold transition-colors ${
                          !preferOldSystemSpecs
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        2026 FlowERP
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {quoteFormData.items.map((it: any, idx: number) => {
                    const detectedForRow = detectPresetForProduct(it.description || '', it.modelCode || '');
                    const matchedCatalogProd = findMatchingCatalogProduct(products, it.description, it.modelCode, it.productId);
                    const oldMatchesForRow = matchOldSystemSpecsForItem(oldSystemSpecs, {
                      product: matchedCatalogProd,
                      modelCode: it.modelCode,
                      description: it.description,
                      technicalScope: it.technicalScope
                    });
                    const bestOldForRow = oldMatchesForRow.find((m) => m.record.hasRealSpecs) || oldMatchesForRow[0];
                    const flow2026Spec = matchedCatalogProd?.description || detectedForRow.defaultBullets;
                    const legacyPrevSpec = matchedCatalogProd?.legacyDescription?.trim();
                    const scopeLower = (it.technicalScope || '').toLowerCase();
                    const isCrossMismatch =
                      Boolean((it.description || '').trim()) &&
                      (
                        ((detectedForRow.key === 'HAND_PALLET_TRUCK' || detectedForRow.key === 'MANUAL_STACKER') &&
                          (scopeLower.includes('curtis') || scopeLower.includes('ac traction') || scopeLower.includes('butterfly') || scopeLower.includes('24v/'))) ||
                        (detectedForRow.key === 'SEMI_ELECTRIC_STACKER' &&
                          (scopeLower.includes('curtis') || scopeLower.includes('ac traction') || scopeLower.includes('butterfly') || scopeLower.includes('fully electric'))) ||
                        ((detectedForRow.key === 'ELECTRIC_PALLET_TRUCK' || detectedForRow.key === 'ELECTRIC_STACKER') &&
                          (scopeLower.includes('cast iron hydraulic pump') || scopeLower.includes('3-position ergonomic hand lever'))) ||
                        ((detectedForRow.key === 'MOBILE_SCISSOR_LIFT' || detectedForRow.key === 'SCISSOR_LIFT' || detectedForRow.key === 'LOW_PROFILE_SCISSOR') &&
                          (it.hsnCode === '8427' || scopeLower.includes('curtis')))
                      );

                    const lineBasic = (Number(it.quantity) || 0) * (Number(it.unitRate) || 0);
                    const lineWithGst = Math.round(lineBasic * 1.18);

                    return (
                      <div key={idx} className="p-4 sm:p-5 rounded-xl bg-slate-850/80 border border-slate-700/80 space-y-4 shadow-sm">
                        {/* Search Master Catalog by Model Number or Name */}
                        <div className="pb-3 border-b border-slate-800/80">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <label className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white font-mono text-xs">
                                #{idx + 1}
                              </span>
                              <Cpu className="w-3.5 h-3.5 text-purple-400" />
                              <span>Pre-fill from AEPL Product Catalog (Hover to Preview 15+ Specs)</span>
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-right">
                                <span className="text-xs font-bold text-emerald-300 font-mono">
                                  ₹{lineWithGst.toLocaleString('en-IN')}
                                </span>
                                <span className="text-[10px] text-slate-400 ml-1.5 font-mono">
                                  Basic: ₹{lineBasic.toLocaleString('en-IN')}
                                </span>
                              </div>
                              {detectedForRow.key !== 'CUSTOM' && (
                                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                                  {detectedForRow.label} • HSN {detectedForRow.defaultHsn}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleAutoSyncItemSpecs(idx)}
                                className="px-2.5 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 text-xs font-bold flex items-center gap-1 transition-colors"
                                title="Auto-populate matching engineering specifications & HSN code for this model"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Auto-Match Specs & HSN</span>
                              </button>
                              {quoteFormData.items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(idx)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-colors"
                                  title="Remove this item"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                          <ProductModelSelector
                            products={products}
                            selectedProductId={it.productId}
                            modelCode={it.modelCode}
                            onSelectProduct={(prod) => handleProductSelect(idx, prod)}
                          />
                        </div>

                        <div className="grid grid-cols-12 gap-3 items-end">
                          <div className="col-span-6 md:col-span-2">
                            <label className="text-xs font-semibold text-purple-300 block mb-1">Model No.</label>
                            <input
                              type="text"
                              value={it.modelCode || ''}
                              onChange={(e) => handleItemChange(idx, 'modelCode', e.target.value)}
                              placeholder="e.g. AHPT 2.5"
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-purple-300 text-sm font-mono font-bold"
                            />
                          </div>
                          <div className="col-span-12 md:col-span-3">
                            <label className="text-xs font-semibold text-slate-300 block mb-1">
                              Equipment Description / Model *
                            </label>
                            <input
                              type="text"
                              required
                              value={it.description}
                              onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                              placeholder="e.g. Hand Pallet Truck 2.5 Ton"
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm font-semibold"
                            />
                          </div>
                          <div className="col-span-4 md:col-span-1">
                            <label className="text-xs text-slate-400 block mb-1">HSN</label>
                            <input
                              type="text"
                              value={it.hsnCode}
                              onChange={(e) => handleItemChange(idx, 'hsnCode', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white text-xs font-mono"
                            />
                          </div>
                          <div className="col-span-4 md:col-span-1">
                            <label className="text-xs text-slate-400 block mb-1">Qty</label>
                            <input
                              type="number"
                              min={1}
                              value={it.quantity}
                              onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white text-sm font-mono text-center"
                            />
                          </div>
                          <div className="col-span-4 md:col-span-1">
                            <label className="text-xs text-slate-400 block mb-1">UOM</label>
                            <select
                              value={it.uom || 'NOS'}
                              onChange={(e) => handleItemChange(idx, 'uom', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-2 text-white text-xs font-mono text-center"
                            >
                              <option value="NOS">NOS</option>
                              <option value="SET">SET</option>
                              <option value="UNIT">UNIT</option>
                              <option value="LOT">LOT</option>
                            </select>
                          </div>
                          <div className="col-span-6 md:col-span-2">
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Unit Rate (₹)</label>
                            <input
                              type="number"
                              value={it.unitRate}
                              onChange={(e) => handleItemChange(idx, 'unitRate', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm font-mono font-bold"
                            />
                          </div>
                          <div className="col-span-6 md:col-span-2">
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Delivery Remark</label>
                            <input
                              type="text"
                              value={it.itemDeliveryRemark || ''}
                              onChange={(e) => handleItemChange(idx, 'itemDeliveryRemark', e.target.value)}
                              placeholder="Ex-Stock / 4-5 Weeks"
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white text-xs"
                            />
                          </div>
                        </div>

                        {/* 2-Column Technical Specifications Studio: Left Spec Box + Right Quick-Pick Chips */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-800">
                          <div className="lg:col-span-6 space-y-2">
                            <div className="text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold uppercase tracking-wide text-slate-200">
                                Specification Square Box (Prints Directly On Quote)
                              </span>
                              {isCrossMismatch ? (
                                <button
                                  type="button"
                                  onClick={() => handleAutoSyncItemSpecs(idx)}
                                  className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1 hover:bg-amber-500/30"
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>Specs mismatch — sync for {detectedForRow.label}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-cyan-400 font-medium">
                                  {it.technicalScope
                                    ? `${it.technicalScope.split('\n').filter((l: string) => l.trim()).length} lines • Format: Parameter - Value`
                                    : '1 parameter per line • Click options on right to add'}
                                </span>
                              )}
                            </div>

                            {/* Old System vs FlowERP Description Selector Bar */}
                            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mr-1 flex items-center gap-1">
                                <History className="w-3 h-3" />
                                <span>Source:</span>
                              </span>
                              {bestOldForRow && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyOldSystemSpec(idx, {
                                      record: bestOldForRow.record,
                                      mode: 'REPLACE',
                                      syncFormat2Table: idx === 0 && bestOldForRow.record.specRows.length > 0
                                    })
                                  }
                                  title={`Apply Old System spec (${bestOldForRow.reason})`}
                                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors flex items-center gap-1 ${
                                    (it.technicalScope || '').trim() === bestOldForRow.record.formattedDescription.trim()
                                      ? 'bg-emerald-600 text-white border-emerald-400'
                                      : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border-amber-500/40'
                                  }`}
                                >
                                  <Check className="w-3 h-3" />
                                  <span>
                                    Old Spec ({bestOldForRow.record.oldCode})
                                    {bestOldForRow.tier === 'SIMILAR_SPEC' ? ' ~Similar' : ''}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setOldSpecModalItemIdx(idx)}
                                className="px-2 py-1 rounded-md bg-amber-600/25 hover:bg-amber-600 text-amber-200 hover:text-white border border-amber-500/40 text-[11px] font-bold flex items-center gap-1 transition-colors"
                                title="Search & compare all matching Old System descriptions"
                              >
                                <Search className="w-3 h-3" />
                                <span>Old Specs ({oldMatchesForRow.length})</span>
                              </button>
                              {flow2026Spec && (
                                <button
                                  type="button"
                                  onClick={() => handleItemChange(idx, 'technicalScope', flow2026Spec)}
                                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                                    (it.technicalScope || '').trim() === flow2026Spec.trim()
                                      ? 'bg-purple-600 text-white border-purple-400'
                                      : 'bg-slate-800 hover:bg-slate-700 text-purple-300 border-slate-700'
                                  }`}
                                >
                                  2026 FlowERP
                                </button>
                              )}
                              {legacyPrevSpec && legacyPrevSpec !== flow2026Spec && (
                                <button
                                  type="button"
                                  onClick={() => handleItemChange(idx, 'technicalScope', legacyPrevSpec)}
                                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                                    (it.technicalScope || '').trim() === legacyPrevSpec
                                      ? 'bg-cyan-600 text-white border-cyan-400'
                                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700'
                                  }`}
                                >
                                  Prev Catalog
                                </button>
                              )}
                            </div>

                            <textarea
                              rows={11}
                              value={it.technicalScope || ''}
                              onChange={(e) => handleItemChange(idx, 'technicalScope', e.target.value)}
                              placeholder="Enter or click Quick Technical Spec Options on the right:&#10;• Capacity - 2500 Kg&#10;• Fork Length - 1150 mm&#10;• Min Height - 90 mm&#10;• Max Height - 190 mm&#10;• Operation - Manual&#10;• Make - AEPL"
                              className={`w-full bg-slate-900 border rounded-xl p-3.5 text-white text-sm leading-relaxed font-mono min-h-[250px] resize-y shadow-inner focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 ${
                                isCrossMismatch ? 'border-amber-500/60' : 'border-slate-700'
                              }`}
                            />
                          </div>

                          <div className="lg:col-span-6 p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                            <div className="border-b border-slate-800 pb-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-purple-300 block">
                                Quick Technical Spec Options (Click to Pick)
                              </span>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Click any option below to add or update it inside the Specification Square Box on the left.
                              </p>
                            </div>

                            <div className="space-y-3">
                              {QUICK_SPEC_CHIP_GROUPS.map((group) => (
                                <div key={group.label} className="space-y-1.5">
                                  <div className="text-[11px] font-bold tracking-wider text-slate-400">
                                    {group.label}
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {group.options.map((opt) => {
                                      const valCheck = (opt.value || opt.label).toLowerCase();
                                      const isActiveChip = (it.technicalScope || '').toLowerCase().includes(valCheck);
                                      return (
                                        <button
                                          key={opt.label}
                                          type="button"
                                          onClick={() => handleQuickSpecChipPick(idx, group, opt)}
                                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                                            isActiveChip
                                              ? 'bg-purple-600 text-white border-purple-400 shadow-sm'
                                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                                          }`}
                                        >
                                          {opt.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Calculation Summary Bar */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center pt-3 border-t border-slate-800 text-xs gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-slate-400 font-semibold">Discount:</span>
                    <div className="inline-flex rounded-lg bg-slate-800 border border-slate-700 p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteFormData({
                            ...quoteFormData,
                            discountType: 'AMOUNT',
                            discountValue: totals.discountAmt,
                            discountAmount: totals.discountAmt
                          });
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                          quoteFormData.discountType !== 'PERCENT'
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        ₹ Cost
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const pctVal = totals.subtotal > 0 ? Number(((totals.discountAmt / totals.subtotal) * 100).toFixed(2)) : 0;
                          setQuoteFormData({
                            ...quoteFormData,
                            discountType: 'PERCENT',
                            discountValue: pctVal,
                            discountAmount: totals.discountAmt
                          });
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                          quoteFormData.discountType === 'PERCENT'
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        % Wise
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        type="number"
                        min={0}
                        max={quoteFormData.discountType === 'PERCENT' ? 100 : undefined}
                        step="any"
                        value={quoteFormData.discountValue ?? quoteFormData.discountAmount ?? 0}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const num = Math.max(0, Number(raw) || 0);
                          const computedAmt = quoteFormData.discountType === 'PERCENT'
                            ? Math.min(totals.subtotal, Math.round((totals.subtotal * Math.min(100, num)) / 100))
                            : Math.min(totals.subtotal, num);
                          setQuoteFormData({
                            ...quoteFormData,
                            discountValue: raw,
                            discountAmount: computedAmt
                          });
                        }}
                        className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono pr-6"
                      />
                      <span className="absolute right-2 text-[11px] font-mono text-slate-400 pointer-events-none">
                        {quoteFormData.discountType === 'PERCENT' ? '%' : '₹'}
                      </span>
                    </div>
                    {totals.discountAmt > 0 && (
                      <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                        -₹{totals.discountAmt.toLocaleString('en-IN')} ({totals.discountPct}%)
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 md:gap-5 mt-1 md:mt-0 font-mono">
                    {totals.discountAmt > 0 && (
                      <span className="text-slate-400">Basic: <strong className="text-slate-200">₹{totals.subtotal.toLocaleString('en-IN')}</strong></span>
                    )}
                    <span className="text-slate-400">Taxable: <strong className="text-white">₹{totals.taxable.toLocaleString('en-IN')}</strong></span>
                    {totals.isMH ? (
                      <span className="text-slate-400">CGST+SGST (18%): <strong className="text-emerald-400">₹{(totals.cgst + totals.sgst).toLocaleString('en-IN')}</strong></span>
                    ) : (
                      <span className="text-slate-400">IGST (18%): <strong className="text-emerald-400">₹{totals.igst.toLocaleString('en-IN')}</strong></span>
                    )}
                    <span className="text-sm font-bold text-white bg-purple-600/20 border border-purple-500/30 px-3 py-1 rounded-lg">
                      Total: ₹{totals.grandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* PROPOSAL DOCUMENT FORMAT SELECTOR */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" />
                      <span>Proposal Document Format & Output Style</span>
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Select which official company layout will be generated for printing, client presentation, and PDF export.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setQuoteFormData({ ...quoteFormData, formatPreference: 'STANDARD' })}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3.5 ${
                      quoteFormData.formatPreference === 'STANDARD'
                        ? 'bg-blue-600/15 border-blue-500 text-white ring-1 ring-blue-500 shadow-md'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl mt-0.5 shrink-0 ${quoteFormData.formatPreference === 'STANDARD' ? 'bg-blue-600 text-white shadow' : 'bg-slate-800 text-slate-400'}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white">Format 1: Standard Commercial Quotation</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold uppercase">Emerson Style</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Features clean commercial items schedule, HSN codes, unit rates, delivery remarks, and bulleted technical scope. <strong>Best for Hand Pallet Trucks, Manual Stackers, Scissor Lifts, and standard MHE.</strong>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuoteFormData({ ...quoteFormData, formatPreference: 'TECHNO_COMMERCIAL' })}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3.5 ${
                      quoteFormData.formatPreference === 'TECHNO_COMMERCIAL'
                        ? 'bg-purple-600/15 border-purple-500 text-white ring-1 ring-purple-500 shadow-md'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl mt-0.5 shrink-0 ${quoteFormData.formatPreference === 'TECHNO_COMMERCIAL' ? 'bg-purple-600 text-white shadow' : 'bg-slate-800 text-slate-400'}`}>
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white">Format 2: Techno-Commercial Engineering Offer</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold uppercase">Pleiad Style</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Features comprehensive technical specifications matrix (Sections A–G), client site responsibilities, and 12-point commercial terms. <strong>Best for EOT Cranes, Goods Lifts, Turnkey Systems & Custom Machinery.</strong>
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 1-CLICK ENGINEERING PRODUCT TEMPLATES */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>1-Click Engineering Product Templates ({Object.keys(PRESET_MAP).length} Machine Categories)</span>
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Select machinery category to populate technical parameters, HSN codes, market rate, and matching scope bullets.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {Object.entries(PRESET_MAP)
                    .filter(([key]) => !['STACKER', 'SCISSOR', 'GOODS', 'FLOOR'].includes(key))
                    .map(([key, p]) => {
                      const isSelected = quoteFormData.flexibleSpecs?.templateKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleApplyPreset(key)}
                          className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                            isSelected
                              ? 'bg-purple-600/20 border-purple-500 text-white shadow-md ring-1 ring-purple-500'
                              : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="text-base">{p.icon}</span>
                            <span className="font-bold text-xs truncate text-white">{p.label}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center justify-between font-mono">
                            <span>HSN: {p.defaultHsn}</span>
                            <span className="text-emerald-400 font-semibold">₹{(p.defaultRate).toLocaleString('en-IN')}</span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* DYNAMIC TECHNO-COMMERCIAL SPECIFICATIONS MATRIX EDITOR */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                      <span className="font-bold text-white text-xs uppercase tracking-wider">
                        {quoteFormData.flexibleSpecs?.productCategoryTitle || 'Techno-Commercial Specifications Matrix'}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {quoteFormData.flexibleSpecs?.standardCode || 'STANDARD SPECIFICATION'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Edit, add, or delete any technical parameter row. All changes are saved and reflect directly in the Format 2 printable offer.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSyncRowsToBullets}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
                      title="Sync top parameter rows into Format 1 item technical bullets"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      <span>🔄 Sync to Format 1 Bullets</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddSpecRow('General Specifications')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Parameter Row</span>
                    </button>
                  </div>
                </div>

                {/* Specification Rows Table */}
                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60 max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-xs divide-y divide-slate-800">
                    <thead className="bg-slate-900 text-slate-300 font-bold text-[11px] sticky top-0 z-10">
                      <tr>
                        <th className="p-2.5 w-12 text-center">#</th>
                        <th className="p-2.5 w-48">Category / Section</th>
                        <th className="p-2.5 w-64">Parameter Name</th>
                        <th className="p-2.5">Specification / Model Details</th>
                        <th className="p-2.5 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 text-[11px]">
                      {(quoteFormData.flexibleSpecs?.rows || []).map((row: SpecRow, rIdx: number) => (
                        <tr key={row.id || rIdx} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-2 text-center text-slate-500 font-mono">{rIdx + 1}</td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={row.category}
                              onChange={(e) => handleSpecRowChange(row.id, 'category', e.target.value)}
                              placeholder="Category (e.g. Overview)"
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-purple-300 text-xs font-semibold focus:border-purple-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={row.parameter}
                              onChange={(e) => handleSpecRowChange(row.id, 'parameter', e.target.value)}
                              placeholder="Parameter Name"
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs font-medium focus:border-blue-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={row.value}
                              onChange={(e) => handleSpecRowChange(row.id, 'value', e.target.value)}
                              placeholder="Specification Value"
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono focus:border-emerald-500"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteSpecRow(row.id)}
                              className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-colors"
                              title="Delete parameter row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Installation & Site Scope in Specifications */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-slate-400 text-xs">Installation & Commissioning Charges (₹)</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          id="installInc"
                          checked={quoteFormData.flexibleSpecs?.installationIncluded || false}
                          onChange={(e) => handleFlexibleSpecsFieldChange('installationIncluded', e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-purple-600 bg-slate-800 border-slate-700"
                        />
                        <label htmlFor="installInc" className="text-white text-[11px] cursor-pointer">
                          Included in Basic Price (₹0 extra)
                        </label>
                      </div>
                    </div>
                    <input
                      type="number"
                      value={quoteFormData.flexibleSpecs?.installationCharges ?? 0}
                      onChange={(e) => handleFlexibleSpecsFieldChange('installationCharges', Number(e.target.value))}
                      disabled={quoteFormData.flexibleSpecs?.installationIncluded}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 text-xs">Note on Site Scope & Client Facilities</label>
                    <textarea
                      rows={2}
                      value={quoteFormData.flexibleSpecs?.siteScopeNotes || ''}
                      onChange={(e) => handleFlexibleSpecsFieldChange('siteScopeNotes', e.target.value)}
                      placeholder="e.g. Level concrete floor (±3mm), 230V 15A power point to be provided by buyer at site."
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Commercial General Terms & Conditions (All 12 Clauses Live Editable) */}
              {(() => {
                const activeTerms: GeneralTermsAndConditions = {
                  priceBasis: quoteFormData.flexibleSpecs?.generalTerms?.priceBasis || DEFAULT_GENERAL_TERMS.priceBasis,
                  taxTerms: quoteFormData.flexibleSpecs?.generalTerms?.taxTerms || DEFAULT_GENERAL_TERMS.taxTerms,
                  packingTerms: (!quoteFormData.flexibleSpecs?.generalTerms?.packingTerms || quoteFormData.flexibleSpecs?.generalTerms?.packingTerms.includes('Nil') || quoteFormData.flexibleSpecs?.generalTerms?.packingTerms.includes('Included'))
                    ? '3% Extra'
                    : quoteFormData.flexibleSpecs.generalTerms.packingTerms,
                  freightInsurance: quoteFormData.flexibleSpecs?.generalTerms?.freightInsurance || quoteFormData.freightTerms || DEFAULT_GENERAL_TERMS.freightInsurance,
                  validityDays: Number(quoteFormData.flexibleSpecs?.generalTerms?.validityDays || quoteFormData.validityDays) || DEFAULT_GENERAL_TERMS.validityDays,
                  deliveryPeriod: quoteFormData.flexibleSpecs?.generalTerms?.deliveryPeriod || quoteFormData.deliveryTerms || DEFAULT_GENERAL_TERMS.deliveryPeriod,
                  paymentTerms: quoteFormData.flexibleSpecs?.generalTerms?.paymentTerms || quoteFormData.paymentTerms || DEFAULT_GENERAL_TERMS.paymentTerms,
                  installationCommissioning: quoteFormData.flexibleSpecs?.generalTerms?.installationCommissioning || DEFAULT_GENERAL_TERMS.installationCommissioning,
                  unloadingStorage: quoteFormData.flexibleSpecs?.generalTerms?.unloadingStorage || quoteFormData.customerScope || DEFAULT_GENERAL_TERMS.unloadingStorage,
                  civilElectricalWorks: quoteFormData.flexibleSpecs?.generalTerms?.civilElectricalWorks || DEFAULT_GENERAL_TERMS.civilElectricalWorks,
                  warrantyTerms: quoteFormData.flexibleSpecs?.generalTerms?.warrantyTerms || quoteFormData.warrantyTerms || DEFAULT_GENERAL_TERMS.warrantyTerms,
                  importantNote: quoteFormData.flexibleSpecs?.generalTerms?.importantNote || DEFAULT_GENERAL_TERMS.importantNote
                };

                return (
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-400" />
                        <div>
                          <span className="font-bold text-white text-xs uppercase tracking-wider block">
                            General Terms & Conditions (12 Live Clauses)
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Edit clauses directly for on-screen formal preview and printable client sheets
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 rounded-full font-semibold">
                        Printed on Quotation Page 2 / Schedule
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {/* 1. Price Basis */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">1. Price Basis</label>
                        <input
                          type="text"
                          value={activeTerms.priceBasis}
                          onChange={(e) => handleGeneralTermsChange('priceBasis', e.target.value)}
                          placeholder="e.g. Ex Works (Aguatech Wagholi, Pune)"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 2. TAX's */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">2. TAX's / GST</label>
                        <input
                          type="text"
                          value={activeTerms.taxTerms}
                          onChange={(e) => handleGeneralTermsChange('taxTerms', e.target.value)}
                          placeholder="e.g. GST 18% Extra as applicable"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 3. Packing & Forwarding (Default 3% Extra, Nil/Included removed) */}
                      <div className="bg-amber-500/5 p-2 rounded-lg border border-amber-500/30">
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-amber-300 block text-[11px] font-bold flex items-center gap-1.5">
                            <span>3. Packing & Forwarding</span>
                            <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-mono">3% Extra</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGeneralTermsChange('packingTerms', '3% Extra')}
                            className="text-[10px] text-amber-400 hover:text-amber-200 underline font-semibold"
                            title="Reset to 3% Extra"
                          >
                            Reset
                          </button>
                        </div>
                        <input
                          type="text"
                          value={activeTerms.packingTerms}
                          onChange={(e) => handleGeneralTermsChange('packingTerms', e.target.value)}
                          placeholder="3% Extra"
                          className="w-full bg-slate-800 border border-amber-500/50 rounded-lg px-2.5 py-1.5 text-amber-200 text-xs font-semibold focus:border-amber-400"
                        />
                      </div>

                      {/* 4. Freight & Insurance */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">4. Freight & Insurance</label>
                        <input
                          type="text"
                          value={activeTerms.freightInsurance}
                          onChange={(e) => handleGeneralTermsChange('freightInsurance', e.target.value)}
                          placeholder="e.g. Extra at actual - To Customer Scope"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 5. Validity */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">5. Validity (Days)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={activeTerms.validityDays}
                            onChange={(e) => handleGeneralTermsChange('validityDays', Number(e.target.value) || 30)}
                            className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono"
                          />
                          <span className="text-slate-400 text-xs">days from quote date</span>
                        </div>
                      </div>

                      {/* 6. Estimated Delivery Period */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">
                          6. Estimated Delivery Period <span className="text-[10px] font-normal text-cyan-400">(Auto-synced with Remark column)</span>
                        </label>
                        <input
                          type="text"
                          value={activeTerms.deliveryPeriod}
                          onChange={(e) => handleGeneralTermsChange('deliveryPeriod', e.target.value)}
                          placeholder="e.g. Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 7. Payment */}
                      <div className="md:col-span-2">
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">7. Payment Terms</label>
                        <input
                          type="text"
                          value={activeTerms.paymentTerms}
                          onChange={(e) => handleGeneralTermsChange('paymentTerms', e.target.value)}
                          placeholder="e.g. 50% Advance with Purchase Order, 50% Before Dispatch Against PDI"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 8. Installation & Commissioning */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">8. Installation & Commissioning</label>
                        <input
                          type="text"
                          value={activeTerms.installationCommissioning}
                          onChange={(e) => handleGeneralTermsChange('installationCommissioning', e.target.value)}
                          placeholder="e.g. At Actual additional"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 9. Unloading, Storage & Movement */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">9. Unloading, Storage & Movement</label>
                        <input
                          type="text"
                          value={activeTerms.unloadingStorage}
                          onChange={(e) => handleGeneralTermsChange('unloadingStorage', e.target.value)}
                          placeholder="e.g. Your Scope (Client scope at erection site)"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 10. All Civil & Electrical Works */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">10. All Civil & Electrical Works</label>
                        <input
                          type="text"
                          value={activeTerms.civilElectricalWorks}
                          onChange={(e) => handleGeneralTermsChange('civilElectricalWorks', e.target.value)}
                          placeholder="e.g. Not Included (In your scope - power isolator & foundation)"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 11. Warranty */}
                      <div>
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">11. Warranty</label>
                        <input
                          type="text"
                          value={activeTerms.warrantyTerms}
                          onChange={(e) => handleGeneralTermsChange('warrantyTerms', e.target.value)}
                          placeholder="e.g. 12 Months Comprehensive Factory Warranty against manufacturing defects"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>

                      {/* 12. Important Note */}
                      <div className="md:col-span-2 lg:col-span-3">
                        <label className="text-slate-300 block mb-1 text-[11px] font-semibold">12. Important Note</label>
                        <input
                          type="text"
                          value={activeTerms.importantNote}
                          onChange={(e) => handleGeneralTermsChange('importantNote', e.target.value)}
                          placeholder="e.g. Hydra crane, mobile crane and test weights are to be provided by buyer at site during installation."
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Safety Notice Banner */}
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-2.5 text-xs text-amber-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Safe Testing Mode:</strong> Generates a draft quotation internally with full tax calculation. No customer email will be sent without explicit authorization.
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateQuoteOpen(false);
                    setEditingQuote(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-6 py-2 rounded-xl text-white font-bold shadow-lg transition-all ${
                    editingQuote
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 shadow-blue-500/20'
                      : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-500/20'
                  }`}
                >
                  {editingQuote ? 'Save & Update Quotation' : 'Generate Draft Quotation (Internal Review)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OLD SYSTEM DESCRIPTION MATCHER & SELECTOR MODAL */}
      {oldSpecModalItemIdx !== null && quoteFormData.items[oldSpecModalItemIdx] && (
        <OldSystemSpecModal
          isOpen={oldSpecModalItemIdx !== null}
          onClose={() => setOldSpecModalItemIdx(null)}
          oldSpecs={oldSystemSpecs}
          itemIndex={oldSpecModalItemIdx}
          modelCode={quoteFormData.items[oldSpecModalItemIdx]?.modelCode}
          product={findMatchingCatalogProduct(
            products,
            quoteFormData.items[oldSpecModalItemIdx]?.description,
            quoteFormData.items[oldSpecModalItemIdx]?.modelCode,
            quoteFormData.items[oldSpecModalItemIdx]?.productId
          )}
          currentDescription={quoteFormData.items[oldSpecModalItemIdx]?.description}
          currentScope={quoteFormData.items[oldSpecModalItemIdx]?.technicalScope}
          isFirstItem={oldSpecModalItemIdx === 0}
          onApplySpec={(opts) => handleApplyOldSystemSpec(oldSpecModalItemIdx, opts)}
        />
      )}

      {/* OLD ERP DOCUMENT SYNC & EMAIL WATCHER MODAL */}
      <OldErpSyncModal
        isOpen={isOldErpModalOpen}
        onClose={() => setIsOldErpModalOpen(false)}
        queue={oldErpQueue}
        watchedMailboxes={oldErpWatchedMailboxes}
        quotations={quotations}
        orders={orders}
        customers={customers}
        onQueueUpdated={setOldErpQueue}
        onAppliedSuccess={() => {
          fetchSalesData();
        }}
      />

      {/* DELETE QUOTATION MODAL WITH MANDATORY REASONING */}
      {deletingQuote && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1424] border border-rose-500/40 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-bold text-white">Delete Quotation: {deletingQuote.quotationNumber}</h3>
              </div>
              <button
                onClick={() => setDeletingQuote(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quote details summary */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 text-xs space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Customer / Company:</span>
                <span className="font-bold text-white">{deletingQuote.customerCompany || deletingQuote.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Equipment:</span>
                <span className="font-semibold text-slate-200 truncate max-w-[240px]">{deletingQuote.items?.[0]?.description || 'Equipment'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Grand Total:</span>
                <span className="font-mono font-bold text-emerald-400">₹{deletingQuote.grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Mandatory Reason Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">
                Mandatory Logical Reason for Deletion: <span className="text-rose-400">*</span>
              </label>
              <select
                value={deleteReasonPreset}
                onChange={(e) => setDeleteReasonPreset(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 font-semibold"
              >
                <option value="CREATED_BY_MISTAKE">❌ Wrongly Created / Entry Error by Mistake</option>
                <option value="INTERNAL_TESTING">🧪 Internal System Testing / Dummy Quote</option>
                <option value="CLIENT_REQUIREMENTS_REVISED">🔄 Customer Requirements Revised (Superseded by New Quote)</option>
                <option value="CLIENT_CANCELLED">🚫 Customer Cancelled Inquired Requirement / Project Deferred</option>
                <option value="OTHER">📝 Other Logical Reason (Specify Details Below)</option>
              </select>
            </div>

            {/* Detailed Notes */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 block">
                Additional Audit Notes / Remarks:
              </label>
              <textarea
                value={deleteCustomReason}
                onChange={(e) => setDeleteCustomReason(e.target.value)}
                placeholder="Explain why this quotation is being voided or deleted..."
                rows={3}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Audit Compliance:</strong> Deleting this quotation will log an official deletion entry in the Customer Discussion History with your reason, and revert the pipeline stage back to <strong>Specs Qualified</strong> if no other quotes exist.
              </span>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingQuote(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteQuotation}
                disabled={isDeletingQuote}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingQuote ? 'Deleting...' : 'Confirm & Delete Quotation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Convert Quote to Sales Order Modal */}
      {convertingQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Issue Confirmed Sales Order</h3>
                <p className="text-xs text-slate-400">From Quotation {convertingQuote.quotationNumber}</p>
              </div>
              <button onClick={() => setConvertingQuote(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {(() => {
                const compName = (convertingQuote.customerCompany || convertingQuote.customerName || '').trim().toLowerCase();
                const isInMaster = customers.some(c => c.id === convertingQuote.customerId || c.companyName?.trim().toLowerCase() === compName);
                if (!isInMaster) {
                  return (
                    <div className="p-3 rounded-xl bg-purple-950/50 border border-purple-500/40 flex items-start gap-2.5 text-[11px] text-purple-200">
                      <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-purple-300">Automatic Master Promotion on PO</div>
                        <div className="text-purple-300/80 mt-0.5">
                          <em>{convertingQuote.customerCompany || convertingQuote.customerName}</em> will be officially registered into Enterprise Customer Master with an assigned debtor code upon issuing this order.
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-3">
                <div className="font-bold text-blue-300 text-xs flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5" />
                  <span>ERP &amp; Production Numbering Alignment (Legacy ERP)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">
                      Sales Order / OA Number
                    </label>
                    <input
                      type="text"
                      value={poOrderNumber}
                      onChange={(e) => setPoOrderNumber(e.target.value)}
                      placeholder="e.g. SO-26-928 or AG/SO/..."
                      className="w-full bg-slate-950 border border-blue-500/40 rounded-xl px-3 py-2 text-blue-200 font-mono text-xs focus:outline-none focus:border-blue-400"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      Leave blank to auto-generate AG/SO/...
                    </span>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">
                      Initial PI Number
                    </label>
                    <input
                      type="text"
                      value={poPiNumber}
                      onChange={(e) => setPoPiNumber(e.target.value)}
                      placeholder="e.g. PI-1049 or PI/2627/..."
                      className="w-full bg-slate-950 border border-blue-500/40 rounded-xl px-3 py-2 text-emerald-300 font-mono text-xs focus:outline-none focus:border-emerald-400"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      Leave blank to auto-link to SO number
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-400 block mb-1">Customer PO Number *</label>
                  <input
                    type="text"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    placeholder="e.g. PO-TA-2026-8842"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-400 block mb-1">Customer PO Date *</label>
                  <input
                    type="date"
                    value={poDate}
                    onChange={(e) => setPoDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Advance Amount Received (₹)</label>
                <input
                  type="number"
                  value={poAdvance}
                  onChange={(e) => setPoAdvance(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Total Order Value: ₹{convertingQuote.grandTotal.toLocaleString('en-IN')} (50% = ₹{Math.round(convertingQuote.grandTotal * 0.5).toLocaleString('en-IN')})
                </span>
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Special Manufacturing / Delivery Notes</label>
                <textarea
                  rows={2}
                  value={poInstructions}
                  onChange={(e) => setPoInstructions(e.target.value)}
                  placeholder="e.g. Paint color: Industrial Yellow, non-marking PU rollers"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setConvertingQuote(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteConvertToOrder}
                className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                Confirm Sales Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate Tax Invoice Modal */}
      {generatingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
              <div>
                <h3 className="text-base font-bold text-white">Generate GST Tax Invoice &amp; Delivery Challan</h3>
                <p className="text-xs text-slate-400">
                  Order / Project: <span className="text-cyan-300 font-mono font-bold">{generatingOrder.orderNumber}</span> · {generatingOrder.customerCompany || generatingOrder.customerName}
                </p>
              </div>
              <button onClick={() => setGeneratingOrder(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs overflow-y-auto">
              {/* Section 1: ERP Numbering & Date Overrides */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 text-[11px]">⚡ 1. ERP Voucher Numbering &amp; Invoice Date</span>
                  <span className="text-[10px] text-slate-400">Leave blank for auto Aguatech series</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Tax Invoice No. (External ERP)</label>
                    <input
                      type="text"
                      value={customInvoiceNo}
                      onChange={(e) => setCustomInvoiceNo(e.target.value)}
                      placeholder="e.g. TI-2627-0000102"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Invoice Date</label>
                    <input
                      type="date"
                      value={customInvoiceDate}
                      onChange={(e) => setCustomInvoiceDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Delivery Challan No.</label>
                    <input
                      type="text"
                      value={customChallanNo}
                      onChange={(e) => setCustomChallanNo(e.target.value)}
                      placeholder="e.g. DC/26-27/005"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Payment Paid, Balance Due & Payment Terms */}
              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                <div className="font-bold text-emerald-300 text-[11px]">💳 2. Payment Paid, Balance Dues &amp; Commercial Terms</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Payment Status</label>
                    <select
                      value={invoicePaymentStatus}
                      onChange={(e) => {
                        const st = e.target.value as 'PARTIAL' | 'PAID' | 'UNPAID';
                        const totalVal = Number(generatingOrder.totalAmount || 0);
                        setInvoicePaymentStatus(st);
                        if (st === 'PAID') {
                          setInvAdvanceReceived(totalVal);
                          setInvBalanceDue(0);
                        } else if (st === 'UNPAID') {
                          setInvAdvanceReceived(0);
                          setInvBalanceDue(totalVal);
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-semibold focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="PARTIAL">PARTIAL (Advance Received, Balance Pending)</option>
                      <option value="PAID">PAID (Payment Fully Settled)</option>
                      <option value="UNPAID">UNPAID (Pending Customer Payment)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Payment Paid / Advance (₹)</label>
                    <input
                      type="number"
                      value={invAdvanceReceived}
                      onChange={(e) => {
                        const paid = Math.max(0, Number(e.target.value) || 0);
                        const totalVal = Number(generatingOrder.totalAmount || 0);
                        const bal = Math.max(0, Math.round((totalVal - paid) * 100) / 100);
                        setInvAdvanceReceived(paid);
                        setInvBalanceDue(bal);
                        setInvoicePaymentStatus(bal <= 0 ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'UNPAID'));
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-emerald-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Balance Due (₹)</label>
                    <input
                      type="number"
                      value={invBalanceDue}
                      onChange={(e) => setInvBalanceDue(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-amber-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label className="font-semibold text-slate-300 block mb-1">Payment Terms</label>
                    <input
                      type="text"
                      value={invPaymentTerms}
                      onChange={(e) => setInvPaymentTerms(e.target.value)}
                      placeholder="e.g. 50% Adv, 50% Prior to Dispatch"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">P &amp; F Charges (₹)</label>
                    <input
                      type="number"
                      value={invPfCharges}
                      onChange={(e) => setInvPfCharges(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">Total Discount (₹)</label>
                    <input
                      type="number"
                      value={invDiscountAmount}
                      onChange={(e) => setInvDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Customer GSTIN & Billing/Shipping Addresses */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="font-bold text-slate-200 text-[11px]">🏢 3. Buyer GSTIN &amp; Consignee / Shipping Addresses</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Customer GSTIN</label>
                    <input
                      type="text"
                      value={invCustomerGst}
                      onChange={(e) => setInvCustomerGst(e.target.value.toUpperCase())}
                      placeholder="27AAGCN8366F1Z4"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Other References (e.g. Gate Pass / S/N)</label>
                    <input
                      type="text"
                      value={invOtherReferences}
                      onChange={(e) => setInvOtherReferences(e.target.value)}
                      placeholder="Optional internal ref or machine serial"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Billing Address (Bill To)</label>
                    <textarea
                      rows={2}
                      value={invBillingAddress}
                      onChange={(e) => setInvBillingAddress(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-400">Shipping Address (Ship To)</label>
                      <button
                        type="button"
                        onClick={() => setInvShippingAddress(invBillingAddress)}
                        className="text-[10px] text-cyan-400 hover:underline"
                      >
                        Copy Bill To
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={invShippingAddress}
                      onChange={(e) => setInvShippingAddress(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Dispatch Coverage (Full vs Partial) */}
              <div className="p-3 rounded-xl bg-cyan-950/25 border border-cyan-500/35 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-300 text-[11px]">📦 4. Dispatch Coverage (Syncs with MIS Reports)</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInvoiceIsPartialDispatch(false)}
                    className={`py-1.5 px-2.5 rounded-lg border font-bold text-[11px] transition ${
                      !invoiceIsPartialDispatch
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    🚚 Full Order Dispatch
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceIsPartialDispatch(true)}
                    className={`py-1.5 px-2.5 rounded-lg border font-bold text-[11px] transition ${
                      invoiceIsPartialDispatch
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    📦 Partly Dispatched (Lot)
                  </button>
                </div>
                {invoiceIsPartialDispatch && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] text-cyan-200 block mb-1">Qty Dispatched This Lot</label>
                      <input
                        type="number"
                        min={1}
                        value={invoiceDispatchLotQty}
                        onChange={(e) => setInvoiceDispatchLotQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full bg-slate-900 border border-cyan-500/40 rounded-lg px-2.5 py-1 text-white font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Total Order Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={invoiceDispatchTotalQty}
                        onChange={(e) => setInvoiceDispatchTotalQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 5: Transport, Vehicle, LR & E-Way Bill */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="font-bold text-slate-200 text-[11px]">🚛 5. Transportation, Vehicle, LR &amp; E-Way Bill Details</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Transporter Name *</label>
                    <input
                      type="text"
                      value={transporter}
                      onChange={(e) => setTransporter(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Transporter GSTIN / ID</label>
                    <input
                      type="text"
                      value={transporterId}
                      onChange={(e) => setTransporterId(e.target.value.toUpperCase())}
                      placeholder="e.g. 27AABCO1196R1ZT"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Vehicle / Truck No. *</label>
                    <input
                      type="text"
                      value={vehicleNo}
                      onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">LR / Consignment No.</label>
                    <input
                      type="text"
                      value={lrNumber}
                      onChange={(e) => setLrNumber(e.target.value)}
                      placeholder="e.g. LR-98124 (Auto if blank)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">E-Way Bill Number</label>
                    <input
                      type="text"
                      value={eWayBill}
                      onChange={(e) => setEWayBill(e.target.value)}
                      placeholder="Auto-generated if left blank"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">E-Way Bill Date</label>
                    <input
                      type="date"
                      value={eWayBillDate}
                      onChange={(e) => setEWayBillDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 6: Optional GST E-Invoice IRN / Ack & Remarks */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="font-bold text-slate-400 text-[11px]">🔐 6. Optional GST E-Invoice (IRN / Ack) &amp; Remarks</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">IRN Number</label>
                    <input
                      type="text"
                      value={invIrnNumber}
                      onChange={(e) => setInvIrnNumber(e.target.value)}
                      placeholder="GST Portal IRN hash (optional)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Ack Number</label>
                    <input
                      type="text"
                      value={invAckNumber}
                      onChange={(e) => setInvAckNumber(e.target.value)}
                      placeholder="e.g. 122635120329927"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-400 block mb-1">Ack Date</label>
                    <input
                      type="date"
                      value={invAckDate}
                      onChange={(e) => setInvAckDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-400 block mb-1">Invoice Remarks / Dispatch Declarations</label>
                  <input
                    type="text"
                    value={invNotes}
                    onChange={(e) => setInvNotes(e.target.value)}
                    placeholder="Optional notes, delivery challan remarks or ERP voucher note"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60">
              <button
                onClick={() => setGeneratingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteGenerateInvoice}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                Generate GST Invoice &amp; DC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Quotation Printable Preview Modal (Format 1: Emerson Standard vs Format 2: Pleiad Techno-Commercial) */}
      {viewQuotation && (() => {
        const currentSpecs: FlexibleTechnicalSpecs = normalizeFlexibleSpecs(
          viewQuotation.specificationsNotes,
          viewQuotation.items?.[0]?.description
        );

        const groupedCategories: { category: string; rows: SpecRow[] }[] = [];
        (currentSpecs.rows || []).forEach(r => {
          const cat = r.category || 'General Specifications';
          let existing = groupedCategories.find(g => g.category.trim().toLowerCase() === cat.trim().toLowerCase());
          if (!existing) {
            existing = { category: cat.trim(), rows: [] };
            groupedCategories.push(existing);
          }
          existing.rows.push(r);
        });

        const sanitizePacking = (val?: string) => {
          if (!val || val.includes('Nil') || val.includes('Included')) return '3% Extra';
          return val;
        };

        const viewEquipmentRemarks: string[] = [];
        for (const it of (viewQuotation.items || [])) {
          if (/\b(installation|commissioning|erection|freight|transport|unloading|packing|forwarding)\b/i.test(String(it.description || ''))) continue;
          let r = '';
          if (it.itemSpecsJson) {
            try {
              const sp = JSON.parse(it.itemSpecsJson);
              if (sp?.itemDeliveryRemark) r = String(sp.itemDeliveryRemark).trim();
            } catch {}
          }
          if (r && r !== '-' && r.toLowerCase() !== 'n/a' && r.toLowerCase() !== 'ex-works wagholi pune' && !viewEquipmentRemarks.includes(r)) {
            viewEquipmentRemarks.push(r);
          }
        }
        const resolvedViewDelivery = viewEquipmentRemarks.length > 0
          ? viewEquipmentRemarks.join(' / ')
          : (currentSpecs.generalTerms?.deliveryPeriod || viewQuotation.deliveryTerms || DEFAULT_GENERAL_TERMS.deliveryPeriod);

        const viewTerms: GeneralTermsAndConditions = {
          priceBasis: currentSpecs.generalTerms?.priceBasis || DEFAULT_GENERAL_TERMS.priceBasis,
          taxTerms: currentSpecs.generalTerms?.taxTerms || DEFAULT_GENERAL_TERMS.taxTerms,
          packingTerms: sanitizePacking(currentSpecs.generalTerms?.packingTerms),
          freightInsurance: currentSpecs.generalTerms?.freightInsurance || viewQuotation.freightTerms || DEFAULT_GENERAL_TERMS.freightInsurance,
          validityDays: Number(currentSpecs.generalTerms?.validityDays || viewQuotation.validityDays) || DEFAULT_GENERAL_TERMS.validityDays,
          deliveryPeriod: resolvedViewDelivery,
          paymentTerms: currentSpecs.generalTerms?.paymentTerms || viewQuotation.paymentTerms || DEFAULT_GENERAL_TERMS.paymentTerms,
          installationCommissioning: currentSpecs.generalTerms?.installationCommissioning || DEFAULT_GENERAL_TERMS.installationCommissioning,
          unloadingStorage: currentSpecs.generalTerms?.unloadingStorage || viewQuotation.customerScope || DEFAULT_GENERAL_TERMS.unloadingStorage,
          civilElectricalWorks: currentSpecs.generalTerms?.civilElectricalWorks || DEFAULT_GENERAL_TERMS.civilElectricalWorks,
          warrantyTerms: currentSpecs.generalTerms?.warrantyTerms || viewQuotation.warrantyTerms || DEFAULT_GENERAL_TERMS.warrantyTerms,
          importantNote: currentSpecs.generalTerms?.importantNote || DEFAULT_GENERAL_TERMS.importantNote
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
            <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
              {/* Header controls & format switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 print:hidden">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setQuotationFormat('STANDARD')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      quotationFormat === 'STANDARD' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Format 1: Standard Commercial Quotation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuotationFormat('TECHNO_COMMERCIAL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      quotationFormat === 'TECHNO_COMMERCIAL' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />
                    <span>Format 2: Techno-Commercial Engineering Offer</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {(viewQuotation.status === 'APPROVED' || viewQuotation.status === 'SENT') && (
                    <button
                      type="button"
                      onClick={() => handleOpenDispatchModal(viewQuotation)}
                      className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                      title="Dispatch proposal to customer (Choose Format 1 vs Format 2)"
                    >
                      <Send className="w-4 h-4" />
                      <span>Dispatch to Customer</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenEditQuotation(viewQuotation);
                      setViewQuotation(null);
                    }}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                    title="Edit quotation fields, items and technical specifications matrix"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit Quotation & Specs</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const safeCustName = (viewQuotation.customerCompany || viewQuotation.customerName || '').replace(/[\/\\:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
                      const safeQNum = (viewQuotation.quotationNumber || 'Quotation').replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '').trim();
                      const fallbackName = safeCustName ? `${safeQNum}_${safeCustName}.pdf` : `${safeQNum}.pdf`;
                      try {
                        await downloadBackendFile(`/api/quotations/${viewQuotation.id}/pdf?format=${quotationFormat}`, fallbackName);
                      } catch (err: any) {
                        alert('Could not download Quotation PDF: ' + (err?.response?.data?.error || err.message));
                      }
                    }}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition-colors"
                    title="Download Official PDF file with naming format: <QuotationNumber>_<CustomerCompany>.pdf"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenWhatsAppShareForQuotation(viewQuotation)}
                    className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition-colors"
                    title="Share official proposal via WhatsApp"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-white" />
                    <span>WhatsApp Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const safeCustName = (viewQuotation.customerCompany || viewQuotation.customerName || '').replace(/[\/\\:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
                      const safeQNum = (viewQuotation.quotationNumber || 'Quotation').replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '').trim();
                      const docTitle = safeCustName ? `${safeQNum}_${safeCustName}` : safeQNum;
                      printIsolatedElement('quotation-printable-document', docTitle);
                    }}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Quotation ({quotationFormat === 'STANDARD' ? 'Format 1' : 'Format 2'})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewQuotation(null)}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Draft vs Approved Notice Banner (Printed / Downloadable with Status Indicator) */}
              {viewQuotation.status !== 'APPROVED' && viewQuotation.status !== 'ACCEPTED' && viewQuotation.status !== 'SENT' ? (
                <div className="bg-amber-50 border-2 border-dashed border-amber-400 rounded-xl p-3 text-amber-950 text-xs shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
                  <div>
                    <div className="font-black tracking-wider uppercase text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>DRAFT PROPOSAL — FOR INTERNAL REVIEW & PRELIMINARY CUSTOMER DISCUSSION ONLY</span>
                    </div>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Current Status: <strong>{viewQuotation.status.replace(/_/g, ' ')}</strong>. You can print or download this draft for discussions. 2-Stage Executive Approval is required prior to formal finalization.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 print:hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenEditQuotation(viewQuotation);
                        setViewQuotation(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      title="Edit all fields, items, and technical specs"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Specs & Items</span>
                    </button>
                    {viewQuotation.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'SUBMIT' })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Submit for Approval</span>
                      </button>
                    )}
                  {viewQuotation.status === 'PENDING_SALES_MANAGER' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'APPROVE_MANAGER' })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Stage 1: Approve (Mgr)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'REJECT' })}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs border border-rose-300"
                      >
                        Request Revision
                      </button>
                    </>
                  )}
                  {viewQuotation.status === 'PENDING_MANAGEMENT' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'APPROVE_MANAGEMENT' })}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Stage 2: Final Approve (MD)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'REJECT' })}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs border border-rose-300"
                      >
                        Request Revision
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2 text-emerald-950 text-xs shadow-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-bold">OFFICIALLY APPROVED DOCUMENT</span>
                    <span className="text-[11px] text-emerald-800 font-mono hidden md:inline">— Fully passed Stage 1 (Sales Manager) & Stage 2 (Management)</span>
                  </div>
                  {currentSpecs.verifiedInGmail ? (
                    <div className="text-[11px] text-emerald-900 flex flex-wrap items-center gap-1.5 pl-6 font-medium">
                      <span className="inline-flex items-center gap-1 bg-emerald-200/90 text-emerald-950 font-bold px-1.5 py-0.5 rounded border border-emerald-400">
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        Verified in Gmail ({currentSpecs.verifiedInGmail.formattedDate || 'Confirmed'})
                      </span>
                      <span>Dispatched from: <strong className="font-mono text-emerald-950">{currentSpecs.verifiedInGmail.from}</strong></span>
                      <span>➔</span>
                      <span>To: <strong className="font-mono text-emerald-950">{currentSpecs.verifiedInGmail.to}</strong></span>
                      {currentSpecs.verifiedInGmail.cc && (
                        <span className="text-[10px] text-emerald-800 font-mono">(CC: {currentSpecs.verifiedInGmail.cc})</span>
                      )}
                    </div>
                  ) : viewQuotation.status === 'SENT' ? (
                    <div className="text-[11px] text-emerald-900 flex flex-wrap items-center gap-1.5 pl-6 font-medium">
                      <span>📧 Dispatched via: <strong className="font-mono text-emerald-950">{currentSpecs.lastDispatch?.fromEmail || 'info@aguatech.in'}</strong></span>
                      <span>➔</span>
                      <span>To: <strong className="font-mono text-emerald-950">{currentSpecs.lastDispatch?.toEmail || viewQuotation.customerEmail || 'Customer'}</strong></span>
                      <span className="text-[10px] text-emerald-700">(CC: {currentSpecs.lastDispatch?.ccEmail || 'marketing@aguatech.in'})</span>
                    </div>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 print:hidden shrink-0">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-mono font-bold text-[10px] uppercase">
                    {viewQuotation.status === 'SENT' ? 'Dispatched to Client' : 'Ready for Client Dispatch'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleVerifyQuotationInGmail(viewQuotation)}
                    disabled={isVerifyingGmail}
                    className="px-2.5 py-1 bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow transition-all"
                    title="Scan Gmail IMAP mailbox to check if this quotation or email was delivered to the customer"
                  >
                    {isVerifyingGmail ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Checking Gmail...</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-3.5 h-3.5 text-blue-200" />
                        <span>{currentSpecs.verifiedInGmail ? 'Re-verify Gmail' : '🔍 Verify in Gmail'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSyncQuoteProductsToMaster(viewQuotation)}
                    className="px-2.5 py-1 bg-purple-700 hover:bg-purple-600 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow transition-all"
                    title="Sync products and updated technical specifications from this approved quotation into Product Master"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Sync to Product Master</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDispatchModal(viewQuotation)}
                    className="px-3 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{viewQuotation.status === 'SENT' ? 'Resend' : 'Dispatch to Customer'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* LIVE GMAIL VERIFIED RECEIPT BANNER */}
            {currentSpecs.verifiedInGmail && (
              <div className="bg-gradient-to-r from-sky-950 via-slate-900 to-indigo-950 border border-sky-400/60 rounded-xl p-3.5 text-white shadow-lg space-y-2.5 print:hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-sky-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black text-xs">✓</span>
                    <span className="font-extrabold text-xs md:text-sm text-emerald-300">Live Confirmed in Gmail Mailbox!</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-900 text-sky-200 border border-sky-700">
                      IMAP Verified Receipt
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-sky-300">
                    <Clock className="w-3.5 h-3.5 text-sky-400" />
                    <span>Delivered: {currentSpecs.verifiedInGmail.formattedDate || new Date(currentSpecs.verifiedInGmail.date).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  <div className="bg-sky-900/40 rounded-lg p-2 border border-sky-800/60">
                    <div className="text-[10px] text-sky-300 font-bold uppercase tracking-wider">Dispatched From (Actual Sender)</div>
                    <div className="font-mono text-emerald-300 font-bold mt-0.5 text-xs truncate" title={currentSpecs.verifiedInGmail.from}>
                      {currentSpecs.verifiedInGmail.from}
                    </div>
                    <div className="text-[10px] text-sky-400 mt-0.5">
                      {currentSpecs.verifiedInGmail.channel === 'AGUATECH_CORPORATE_WEBMAIL'
                        ? '🌐 Aguatech Corporate Webmail (@aguatech.in)'
                        : '📧 Google Authenticated SMTP'}
                    </div>
                  </div>

                  <div className="bg-sky-900/40 rounded-lg p-2 border border-sky-800/60">
                    <div className="text-[10px] text-sky-300 font-bold uppercase tracking-wider">Delivered Recipient</div>
                    <div className="font-mono text-cyan-200 font-bold mt-0.5 text-xs truncate" title={currentSpecs.verifiedInGmail.to}>
                      {currentSpecs.verifiedInGmail.to}
                    </div>
                    {currentSpecs.verifiedInGmail.cc && (
                      <div className="text-[10px] text-slate-300 mt-0.5 truncate" title={currentSpecs.verifiedInGmail.cc}>
                        <span className="text-sky-400 font-semibold">CC:</span> <span className="font-mono text-sky-200">{currentSpecs.verifiedInGmail.cc}</span>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2 bg-slate-950/70 rounded-lg p-2 border border-sky-800/50 flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-sky-400 font-semibold text-[11px]">Subject: </span>
                      <span className="text-amber-200 font-medium font-mono">"{currentSpecs.verifiedInGmail.subject}"</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVerifyQuotationInGmail(viewQuotation)}
                      disabled={isVerifyingGmail}
                      className="px-2.5 py-1 bg-sky-800 hover:bg-sky-700 text-sky-100 rounded text-[11px] font-bold shrink-0 flex items-center gap-1 transition-all"
                    >
                      {isVerifyingGmail ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3 text-sky-300" />}
                      <span>Re-scan Gmail</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* WRAPPER FOR ISOLATED PRINTING: Contains ONLY the official quotation document */}
            <div id="quotation-printable-document" className="space-y-6">
              {/* FORMAT 1: STANDARD COMMERCIAL QUOTATION (Emerson Style) */}
              {quotationFormat === 'STANDARD' && (
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                  <div className="flex items-center gap-4">
                    <AeplLogo size="lg" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">AGUATECH ENGINEERS PVT. LTD.</h2>
                      <p className="text-[11px] text-slate-600 leading-tight">
                        Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352
                      </p>
                      <p className="text-[10px] text-slate-800 font-bold">
                        GSTIN: <span className="font-mono">27AAWCA1592J1Z2</span> (State: Maharashtra, Code: 27)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center font-black tracking-widest text-base border-y-2 border-slate-900 py-1 uppercase bg-slate-100">
                  QUOTATION
                </div>

                {/* Two-column Metadata Box */}
                <div className="grid grid-cols-2 text-xs border border-slate-800 divide-x divide-slate-800 break-inside-avoid">
                  <div className="p-3 space-y-1">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">To,</div>
                    <div className="font-bold text-slate-900 text-sm">M/s: {viewQuotation.customerCompany || viewQuotation.customerName}</div>
                    <div className="text-slate-700">{viewQuotation.customerAddress || 'Pune, Maharashtra'}</div>
                    <div className="pt-2 text-[11px] space-y-0.5 border-t border-slate-200 mt-2">
                      <p><span className="font-semibold text-slate-700">Contact Person:</span> {viewQuotation.customerName}</p>
                      <p><span className="font-semibold text-slate-700">Mob No.:</span> {viewQuotation.customerPhone || 'N/A'}</p>
                      <p><span className="font-semibold text-slate-700">Email:</span> {viewQuotation.customerEmail || 'N/A'}</p>
                      <p><span className="font-semibold text-slate-700">GSTIN:</span> {viewQuotation.customerGst || 'Unregistered'}</p>
                    </div>
                  </div>
                  <div className="p-3 text-xs space-y-1.5 bg-slate-50/50">
                    <div className="flex justify-between border-b border-slate-200 pb-1">
                      <span className="font-semibold text-slate-600">Quotation No.:</span>
                      <span className="font-mono font-bold text-slate-900">{viewQuotation.quotationNumber}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1">
                      <span className="font-semibold text-slate-600">Date:</span>
                      <span className="font-mono text-slate-900">{new Date().toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1">
                      <span className="font-semibold text-slate-600">Enquiry No.:</span>
                      <span className="font-mono text-slate-900">{viewQuotation.leadId ? 'Mail / Inbound Lead' : 'Direct Inquiry'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-600">Enquiry Date:</span>
                      <span className="font-mono text-slate-900">{new Date().toLocaleDateString('en-GB')}</span>
                    </div>
                  </div>
                </div>

                {/* Items Schedule */}
                <table className="w-full text-left text-xs border border-slate-800">
                  <thead className="bg-slate-200 text-slate-900 border-b border-slate-800 font-bold">
                    <tr>
                      <th className="p-2 border-r border-slate-800">Item type & Technical Scope</th>
                      <th className="p-2 border-r border-slate-800 text-center w-24">HSN Code</th>
                      <th className="p-2 border-r border-slate-800 text-center w-16">Qty.</th>
                      <th className="p-2 border-r border-slate-800 text-right w-28">Unit Price (₹)</th>
                      <th className="p-2 border-r border-slate-800 text-right w-28">Total Value (₹)</th>
                      <th className="p-2 text-center w-36">Remark (Delivery)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {viewQuotation.items?.map((it, idx) => {
                      const specs = parseItemSpecs(it.itemSpecsJson);
                      const modelCode = specs.modelCode || it.product?.itemCode || '';
                      const detected = detectPresetForProduct(it.description || '', modelCode);
                      const rawBullets = specs.technicalScope || it.product?.description || detected.defaultBullets || '';
                      const bullets = rawBullets
                        .split('\n')
                        .map(line => line.trim())
                        .filter(Boolean);

                      return (
                        <tr key={idx}>
                          <td className="p-2.5 border-r border-slate-300">
                            <div className="flex items-center flex-wrap gap-2">
                              {modelCode && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-800 font-mono text-[10px] font-bold">
                                  Model: {modelCode}
                                </span>
                              )}
                              <span className="font-bold text-slate-900 text-sm">{it.description}</span>
                            </div>
                            {bullets.length > 0 && (
                              <div className="text-[11px] text-slate-600 mt-1 space-y-0.5">
                                {bullets.map((b, bIdx) => (
                                  <p key={bIdx}>{b.startsWith('•') ? b : `• ${b}`}</p>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 text-center font-mono">{it.hsnCode || detected.defaultHsn || '84279000'}</td>
                          <td className="p-2.5 border-r border-slate-300 text-center font-bold">
                            {it.quantity} <span className="text-[10px] text-slate-500 font-normal">{specs.uom || 'NOS'}</span>
                          </td>
                          <td className="p-2.5 border-r border-slate-300 text-right font-mono">₹{it.unitRate.toLocaleString('en-IN')}</td>
                          <td className="p-2.5 border-r border-slate-300 text-right font-mono font-bold">₹{it.taxableRate.toLocaleString('en-IN')}</td>
                          <td className="p-2.5 text-center font-medium text-slate-700">{specs.itemDeliveryRemark || viewQuotation.deliveryTerms || '4-5 Weeks'}</td>
                        </tr>
                      );
                    })}
                    {(() => {
                      const discAmt = Math.max(0, Number(viewQuotation.discountAmount) || 0);
                      const itemsSum = (viewQuotation.items || []).reduce((s, it) => s + Number(it.taxableRate || (it.unitRate * it.quantity) || 0), 0);
                      const basicSub = Number(viewQuotation.subTotal) > 0 ? Number(viewQuotation.subTotal) : (itemsSum || Number(viewQuotation.taxableAmount || 0));
                      const specsD = parseQuoteSpecsMeta(viewQuotation);
                      const discLabel = specsD?.discountType === 'PERCENT' && Number(specsD?.discountValue) > 0
                        ? `Less: Special Discount (${specsD.discountValue}%):`
                        : 'Less: Special Discount:';
                      return (
                        <>
                          {discAmt > 0 && (
                            <>
                              <tr className="bg-slate-50 font-semibold">
                                <td colSpan={4} className="p-2 border-r border-slate-300 text-right text-slate-700">Basic Sub Total:</td>
                                <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-slate-900">₹{basicSub.toLocaleString('en-IN')}</td>
                                <td className="p-2"></td>
                              </tr>
                              <tr className="bg-emerald-50/70 font-semibold">
                                <td colSpan={4} className="p-2 border-r border-slate-300 text-right text-emerald-700">{discLabel}</td>
                                <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-emerald-700">- ₹{discAmt.toLocaleString('en-IN')}</td>
                                <td className="p-2"></td>
                              </tr>
                            </>
                          )}
                          <tr className="bg-slate-50 font-semibold">
                            <td colSpan={4} className="p-2 border-r border-slate-300 text-right text-slate-700">{discAmt > 0 ? 'Taxable Sub Total:' : 'Sub Total:'}</td>
                            <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-slate-900">₹{viewQuotation.taxableAmount.toLocaleString('en-IN')}</td>
                            <td className="p-2"></td>
                          </tr>
                        </>
                      );
                    })()}
                    <tr className="bg-slate-50 font-semibold">
                      <td colSpan={4} className="p-2 border-r border-slate-300 text-right text-slate-700">GST 18%:</td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-slate-900">
                        ₹{(viewQuotation.cgstAmount + viewQuotation.sgstAmount + viewQuotation.igstAmount || Math.round(viewQuotation.taxableAmount * 0.18)).toLocaleString('en-IN')}
                      </td>
                      <td className="p-2"></td>
                    </tr>
                    <tr className="bg-slate-200 font-bold text-sm text-slate-900">
                      <td colSpan={4} className="p-2.5 border-r border-slate-800 text-right">Total:</td>
                      <td className="p-2.5 border-r border-slate-800 text-right font-mono text-purple-700">₹{viewQuotation.grandTotal.toLocaleString('en-IN')}</td>
                      <td className="p-2.5 text-center text-xs font-mono font-semibold">INR Total</td>
                    </tr>
                  </tbody>
                </table>

                {/* Emerson General Terms and Conditions */}
                <div className="border border-slate-800 text-xs break-inside-avoid">
                  <div className="bg-slate-200 font-bold p-1.5 border-b border-slate-800 uppercase tracking-wider text-center text-slate-900">
                    GENERAL TERMS AND CONDITIONS
                  </div>
                  <div className="divide-y divide-slate-200 text-[11px]">
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Price</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.priceBasis}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">TAX's</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.taxTerms}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Packing & Forwarding</span>
                      <span className="col-span-8 text-slate-700 font-semibold">: {viewTerms.packingTerms}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Freight & Insurance</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.freightInsurance}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Validity</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.validityDays} days from quotation date</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Estimated Delivery Period</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.deliveryPeriod}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Payment</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.paymentTerms}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Installation & Commissioning</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.installationCommissioning}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Unloading, Storage & Movement</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.unloadingStorage}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">All Civil & Electrical Works</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.civilElectricalWorks}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Warranty</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.warrantyTerms}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Important Note</span>
                      <span className="col-span-8 text-slate-700">: {viewTerms.importantNote}</span>
                    </div>
                  </div>
                </div>

                {/* Signatory Footer */}
                <div className="flex justify-between items-end pt-6 text-xs break-inside-avoid">
                  <div>
                    <p className="font-bold text-slate-800">Company Banking Details for RTGS/NEFT:</p>
                    <p className="text-slate-600 text-[11px]">Bank: ICICI Bank Limited | Branch: Pune Vimannagar</p>
                    <p className="text-slate-600 text-[11px] font-mono">Current A/c No.: 091505010175 | IFSC: ICIC0000915</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">For Aguatech Engineers Pvt. Ltd.</p>
                    <div className="h-12 border-b border-dashed w-48 ml-auto my-2" />
                    <p className="text-slate-700 font-semibold">(Authorized Signatory)</p>
                  </div>
                </div>
              </div>
            )}

            {/* FORMAT 2: TECHNO-COMMERCIAL ENGINEERING OFFER (Pleiad Style) */}
            {quotationFormat === 'TECHNO_COMMERCIAL' && (
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b pb-3">
                  <div className="flex items-center gap-3">
                    <AeplLogo size="lg" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">AGUATECH ENGINEERS PVT. LTD.</h2>
                      <p className="text-[11px] text-slate-600 leading-tight">
                        Register Office & Works - M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune – 412207
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Phone: +91-7030914656 / 7030914655 | Email: aguatechengg@gmail.com
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs space-y-0.5 font-mono">
                    <p className="font-bold text-slate-900">GST No. : 27AAWCA1592J1Z2</p>
                    <p className="text-slate-600">CIN No. : U29100PN2021PTC206352</p>
                  </div>
                </div>

                {/* Reference & Recipient */}
                <div className="flex justify-between items-start text-xs border-b pb-3 pt-2">
                  <div>
                    <p><strong className="text-slate-900">Quot. No:</strong> <span className="font-mono font-bold text-slate-900">{viewQuotation.quotationNumber}</span></p>
                    <p className="mt-1"><strong className="text-slate-900">To, M/s.</strong> {viewQuotation.customerCompany || viewQuotation.customerName}</p>
                    <p className="text-slate-600">{viewQuotation.customerAddress || 'Pune, Maharashtra'}</p>
                  </div>
                  <div className="text-right">
                    <p><strong className="text-slate-900">Date:</strong> <span className="font-mono">{new Date().toLocaleDateString('en-GB')}</span></p>
                    <p className="mt-1"><strong>Kind Attn:</strong> {viewQuotation.customerName}</p>
                    <p><strong>Mob No.:</strong> {viewQuotation.customerPhone || 'N/A'}</p>
                    <p><strong>Mail ID:</strong> {viewQuotation.customerEmail || 'N/A'}</p>
                  </div>
                </div>

                <div className="text-xs text-slate-800 space-y-1">
                  <p className="font-bold">Dear Sir,</p>
                  <p>
                    This has reference to your inquiry and subsequent telephonic discussion regarding your requirement of <strong>"{viewQuotation.items?.[0]?.description || currentSpecs.productCategoryTitle || 'Industrial Equipment'}"</strong>. We are pleased to submit our techno-commercial offer as under.
                  </p>
                </div>

                {/* Dynamic Techno-Commercial Engineering Matrix */}
                <div className="border border-slate-800 text-xs">
                  <div className="bg-slate-800 text-white font-bold px-3 py-1.5 uppercase tracking-wider flex justify-between">
                    <span>{currentSpecs.productCategoryTitle || 'TECHNO-COMMERCIAL SPECIFICATIONS MATRIX'}</span>
                    <span className="font-mono text-[10px] text-slate-300">{currentSpecs.standardCode || 'STANDARD SPECIFICATION'}</span>
                  </div>
                  <table className="w-full text-left text-xs divide-y divide-slate-200">
                    <thead className="bg-slate-100 font-bold text-slate-800 text-[11px]">
                      <tr>
                        <th className="p-2 border-r border-slate-300 w-16 text-center">SR. NR.</th>
                        <th className="p-2 border-r border-slate-300 w-64">DETAILS / PARAMETER</th>
                        <th className="p-2">MODEL / SPECIFICATIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {groupedCategories.map((group, gIdx) => {
                        const catLetter = String.fromCharCode(65 + (gIdx % 26));
                        return (
                          <React.Fragment key={group.category || gIdx}>
                            <tr className="bg-slate-200/80 font-bold text-slate-900">
                              <td className="p-1.5 text-center border-r border-slate-300">{catLetter}</td>
                              <td colSpan={2} className="p-1.5 uppercase tracking-wide">{group.category}</td>
                            </tr>
                            {group.rows.map((r, rIdx) => (
                              <tr key={r.id || rIdx}>
                                <td className="p-1.5 text-center border-r border-slate-200 font-mono text-slate-600">{rIdx + 1}</td>
                                <td className="p-1.5 border-r border-slate-200 font-semibold text-slate-800">{r.parameter}</td>
                                <td className="p-1.5 font-medium text-slate-900">{r.value}</td>
                              </tr>
                            ))}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Price Schedule & Commercial Scope */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Price Schedule & Commercial Scope:</h4>
                  <table className="w-full text-left text-xs border border-slate-800">
                    <thead className="bg-slate-100 font-bold border-b border-slate-800">
                      <tr>
                        <th className="p-2 border-r border-slate-800 w-16 text-center">Sr. No.</th>
                        <th className="p-2 border-r border-slate-800">Description</th>
                        <th className="p-2 text-right w-44">Basic Unit Rate (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {(viewQuotation.items && viewQuotation.items.length > 0) ? (
                        viewQuotation.items.map((it, idx) => {
                          const itemSpecs = parseItemSpecs(it.itemSpecsJson);
                          const itemModelCode = itemSpecs.modelCode || it.product?.itemCode || '';
                          return (
                            <tr key={idx}>
                              <td className="p-2 text-center border-r border-slate-300 font-bold">{idx + 1}</td>
                              <td className="p-2 border-r border-slate-300">
                                <div className="font-bold text-slate-900">
                                  Design, Manufacturing & Supply of {itemModelCode ? `[${itemModelCode}] ` : ''}{it.description}
                                </div>
                                <div className="text-[11px] text-slate-600">
                                  Qty: {it.quantity} {itemSpecs.uom || 'NOS'} | HSN Code: {it.hsnCode || '84279000'} | Rate: ₹{it.unitRate.toLocaleString('en-IN')} | Delivery: {itemSpecs.itemDeliveryRemark || viewQuotation.deliveryTerms || '2 to 3 weeks'}
                                </div>
                              </td>
                              <td className="p-2 text-right font-mono font-bold text-slate-900">₹{it.taxableRate.toLocaleString('en-IN')}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td className="p-2 text-center border-r border-slate-300 font-bold">1</td>
                          <td className="p-2 border-r border-slate-300">
                            <div className="font-bold text-slate-900">Design, Manufacturing & Supply of {currentSpecs.productCategoryTitle || 'MHE & Engineering System'}</div>
                            <div className="text-[11px] text-slate-600">Qty: 1 Nos | HSN Code: 84279000 | Delivery: {viewQuotation.deliveryTerms || '2 to 3 weeks'}</div>
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-slate-900">₹{viewQuotation.taxableAmount.toLocaleString('en-IN')}</td>
                        </tr>
                      )}
                      <tr>
                        <td className="p-2 text-center border-r border-slate-300 font-bold">{(viewQuotation.items?.length || 1) + 1}</td>
                        <td className="p-2 border-r border-slate-300">
                          <div className="font-semibold text-slate-800">Installation, Erection & Commissioning Charges at Buyer Site</div>
                          <div className="text-[11px] text-slate-500">Includes erection supervision, alignment, and load testing</div>
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {currentSpecs.installationIncluded ? 'Included in Basic Price' : ((currentSpecs.installationCharges || 0) > 0 ? `₹${(currentSpecs.installationCharges || 0).toLocaleString('en-IN')}` : 'At Actual additional')}
                        </td>
                      </tr>
                      {Number(viewQuotation.discountAmount) > 0 && (() => {
                        const discAmt = Math.max(0, Number(viewQuotation.discountAmount) || 0);
                        const specsD = parseQuoteSpecsMeta(viewQuotation);
                        const discLabel = specsD?.discountType === 'PERCENT' && Number(specsD?.discountValue) > 0
                          ? `Less: Special Discount (${specsD.discountValue}%)`
                          : 'Less: Special Discount';
                        const basicSub = Number(viewQuotation.subTotal) > 0 ? Number(viewQuotation.subTotal) : Number(viewQuotation.taxableAmount || 0) + discAmt;
                        return (
                          <>
                            <tr className="bg-slate-50 font-semibold">
                              <td colSpan={2} className="p-2 border-r border-slate-300 text-right text-slate-700">Basic Sub Total:</td>
                              <td className="p-2 text-right font-mono font-bold text-slate-900">₹{basicSub.toLocaleString('en-IN')}</td>
                            </tr>
                            <tr className="bg-emerald-50/70 font-semibold">
                              <td colSpan={2} className="p-2 border-r border-slate-300 text-right text-emerald-700">{discLabel}:</td>
                              <td className="p-2 text-right font-mono font-bold text-emerald-700">- ₹{discAmt.toLocaleString('en-IN')}</td>
                            </tr>
                            <tr className="bg-slate-100 font-bold">
                              <td colSpan={2} className="p-2 border-r border-slate-300 text-right text-slate-900">Net Taxable Value (Ex-Works):</td>
                              <td className="p-2 text-right font-mono text-purple-700">₹{viewQuotation.taxableAmount.toLocaleString('en-IN')}</td>
                            </tr>
                          </>
                        );
                      })()}
                    </tbody>
                  </table>
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
                    <p className="font-bold">⚠️ Note on Site Scope:</p>
                    <p>{currentSpecs.siteScopeNotes || 'Hydra crane, mobile crane, unloading equipment, and 415V power point are to be provided by buyer at site during installation.'}</p>
                  </div>
                </div>

                {/* Client Responsibilities */}
                <div className="space-y-1.5 text-[11px] text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 break-inside-avoid">
                  <p className="font-bold text-slate-900 text-xs">CLIENT RESPONSIBILITIES (Customer to provide the following):</p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    <li>A clear, level and freely accessible site suitable for all forms of access and mobile cranes.</li>
                    <li>Power available to operate erection tools and commission crane (3 Phase 415V AC).</li>
                    <li>A suitable isolator fitted at operator level, with supply cable terminating in a terminal box at high level at a point to be advised.</li>
                    <li>Any special access or scaffolding required at site.</li>
                    <li>Please ensure civil foundation work is set to tolerances as per generally accepted standards.</li>
                    <li>Any civil work and grouting.</li>
                    <li>Unloading of the crane / hoist close to the actual erection site.</li>
                    <li>Test loads and slings for the load testing.</li>
                  </ul>
                </div>

                {/* 12 Commercial Terms & Conditions */}
                <div className="space-y-1 text-[11px] text-slate-700 break-inside-avoid">
                  <p className="font-bold text-slate-900 text-xs">Commercial Terms and Conditions:</p>
                  <ol className="list-decimal pl-5 space-y-1">
                    <li><strong>PRICE:</strong> Above prices are basic Ex-Works Pune.</li>
                    <li><strong>FREIGHT:</strong> Extra at actual to your account.</li>
                    <li><strong>PACKING & FORWARDING:</strong> {viewTerms.packingTerms || '3% Extra'}.</li>
                    <li><strong>TAXES:</strong> GST 18% Applicable Extra.</li>
                    <li><strong>WARRANTY:</strong> 12 months from the date delivery against any manufacturing defects. Not for misuse and consumable parts.</li>
                    <li><strong>DELIVERY:</strong> {viewQuotation.deliveryTerms || '7 to 8 weeks'} from the date of your confirmed formal PO with all Techno-commercial details and advance payment.</li>
                    <li><strong>PAYMENT:</strong> 50% Advance against PI, 40% + GST 18% before dispatch, 10% after commissioning within 1 week.</li>
                    <li><strong>VALIDITY:</strong> 30 days from the date of this quotation and subject to confirmation thereafter.</li>
                    <li><strong>INSURANCE:</strong> Transit insurance extra to your account.</li>
                    <li><strong>ADVANCE:</strong> Advance will not be refunded once order is placed and accepted.</li>
                    <li><strong>JURISDICTION:</strong> All the contracts referring this offer between buyer and seller are subject to Pune jurisdiction.</li>
                    <li><strong>PENALTY:</strong> We will not be in position to accept any penalty clause. However, we shall make every endeavor to supply the material within the stipulated period without any undue delay.</li>
                  </ol>
                </div>

                {/* Signatory Footer */}
                <div className="pt-4 border-t text-xs space-y-2 break-inside-avoid">
                  <p className="text-slate-600 text-[11px]">
                    In case of any query or clarification required please contact the undersigned. We trust you will find our offer competitive and oblige us with your valued order.
                  </p>
                  <div className="flex justify-between items-end pt-4">
                    <div>
                      <p className="font-bold text-slate-800">Regd. Office:</p>
                      <p className="text-slate-600 text-[11px]">M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune, Maharashtra - 412207</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">For Aguatech Engineers Pvt. Ltd.</p>
                      <div className="h-12 border-b border-dashed w-48 ml-auto my-2" />
                      <p className="text-slate-900 font-bold">Gajanan Lad / Yogesh Patil</p>
                      <p className="text-slate-600 text-[11px]">CEO / Managing Director</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      );
    })()}

      {/* Official Order Acceptance (OA) Printable Preview Modal (Matching Document 5: NLMK OA) */}
      {viewOrderAcceptance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            {/* Top print and close controls */}
            <div className="flex items-center justify-between border-b pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-black text-slate-900">OFFICIAL ORDER ACCEPTANCE (OA)</h2>
                <span className="text-xs font-mono bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold">
                  {viewOrderAcceptance.orderNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewProformaOrder(viewOrderAcceptance);
                    setViewOrderAcceptance(null);
                  }}
                  className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                  title="Switch to Proforma Invoice (PI) for Advance Payment Process"
                >
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>View PI (Advance)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditOrderModal(viewOrderAcceptance)}
                  className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                  title="Edit Billing Address, Site Shipping Address, PO Number/Date, Commercial Terms"
                >
                  <Edit3 className="w-4 h-4 text-amber-600" />
                  <span>Edit Address &amp; PO Fields</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShareForOrder(viewOrderAcceptance, 'OA')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  title="Share Order Acceptance (OA) via WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>WhatsApp Share</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const safeCustName = (viewOrderAcceptance.customerCompany || viewOrderAcceptance.customerName || '').replace(/[\/\\:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
                    const safeNum = (viewOrderAcceptance.orderNumber || 'Order_Acceptance').replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '').trim();
                    const fallbackName = safeCustName ? `${safeNum}_${safeCustName}.pdf` : `${safeNum}.pdf`;
                    try {
                      await downloadBackendFile(`/api/orders/${viewOrderAcceptance.id}/pdf`, fallbackName);
                    } catch (err: any) {
                      alert('Could not download Order Acceptance PDF: ' + (err?.response?.data?.error || err.message));
                    }
                  }}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  title="Download Official Order Acceptance (OA) PDF"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => printIsolatedElement('oa-printable-document', `Order_Acceptance_${viewOrderAcceptance.orderNumber}`)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Order Acceptance</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewOrderAcceptance(null)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* WRAPPER FOR ISOLATED PRINTING */}
            <div id="oa-printable-document" className="space-y-4 text-slate-900">
              {/* --- PAGE 1: HEADER, PARTIES, SALUTATION & SUPPLY SCHEDULE --- */}
            <div className="space-y-3">
              {/* Official Top Letterhead (Logo Left + Company Details Right) */}
              <div className="flex items-start justify-between gap-6 pb-2">
                <div className="pt-1 shrink-0">
                  <AeplLogo size="lg" />
                </div>
                <div className="text-left text-[11px] leading-snug max-w-[430px]">
                  <h2 className="text-base font-black text-slate-950 tracking-tight uppercase">AGUATECH ENGINEERS PVT. LTD.</h2>
                  <p className="text-slate-800">
                    Register Office &amp; Works - M. No.2/2109, Sarmane Wasti,<br />
                    Near Rohan Abhilasha Building, Wagholi-412207
                  </p>
                  <p className="text-slate-800">Phone: +91-7030914655 / 7030914656</p>
                  <p className="text-slate-800">E-Mail : aguatechengineers@gmail.com | marketing@aguatech.in</p>
                  <p className="font-bold text-slate-900">
                    GST No: <span className="font-mono">27AAWCA1592J1Z2</span> , PAN No : <span className="font-mono">AAWCA1592J</span>
                  </p>
                </div>
              </div>

              {/* Bordered ORDER ACCEPTANCE Banner */}
              <div className="text-center font-black tracking-wider text-sm border border-slate-900 bg-white text-slate-950 py-1 uppercase">
                ORDER ACCEPTANCE
              </div>

              {/* 3-Column Bill To / Ship To / OA & PO Metadata Grid */}
              {(() => {
                let orderMeta: Record<string, any> = {};
                if (viewOrderAcceptance.specialInstructions) {
                  try {
                    orderMeta = JSON.parse(viewOrderAcceptance.specialInstructions);
                  } catch {
                    orderMeta = { notes: viewOrderAcceptance.specialInstructions };
                  }
                }
                const billAddr = orderMeta.billingAddress || viewOrderAcceptance.quotation?.customerAddress || viewOrderAcceptance.customer?.billingAddress || '';
                const shipAddr = orderMeta.shippingAddress || viewOrderAcceptance.customer?.shippingAddress || billAddr;
                const gstNo = orderMeta.customerGst || viewOrderAcceptance.quotation?.customerGst || viewOrderAcceptance.customer?.gstin || '';
                const panNo = orderMeta.panNo || (gstNo.length === 15 ? gstNo.slice(2, 12) : '');
                const oaDateStr = new Date(viewOrderAcceptance.orderDate).toLocaleDateString('en-GB').replace(/\//g, '-');
                const poDateStr = (viewOrderAcceptance.customerPoDate
                  ? new Date(viewOrderAcceptance.customerPoDate)
                  : new Date(viewOrderAcceptance.orderDate)
                ).toLocaleDateString('en-GB').replace(/\//g, '-');

                return (
                  <div className="grid grid-cols-12 text-[11px] border border-slate-900 divide-x divide-slate-900">
                    {/* Bill To */}
                    <div className="col-span-4 p-2.5 flex flex-col justify-between space-y-1.5">
                      <div>
                        <div className="font-semibold text-slate-800">Bill To,</div>
                        <div className="font-bold text-slate-950 text-xs">{viewOrderAcceptance.customerCompany || viewOrderAcceptance.customerName}</div>
                        <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-snug">{billAddr}</div>
                      </div>
                      <div className="space-y-0.5 pt-1">
                        <p><span className="font-bold text-slate-900">Customer GST No :</span> <span className="font-mono">{gstNo}</span></p>
                        <p><span className="font-bold text-slate-900">PAN No :</span> <span className="font-mono">{panNo}</span></p>
                        <p><span className="font-bold text-slate-900">Contact Person :</span> {viewOrderAcceptance.customerName || ''}</p>
                        <p><span className="font-bold text-slate-900">Contact Number :</span> <span className="font-mono">{viewOrderAcceptance.customerPhone || ''}</span></p>
                      </div>
                    </div>

                    {/* Ship To */}
                    <div className="col-span-4 p-2.5 flex flex-col justify-between space-y-1.5">
                      <div>
                        <div className="font-semibold text-slate-800">Ship To,</div>
                        <div className="font-bold text-slate-950 text-xs">{viewOrderAcceptance.customerCompany || viewOrderAcceptance.customerName}</div>
                        <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-snug">{shipAddr}</div>
                      </div>
                      <div className="space-y-0.5 pt-1">
                        <p><span className="font-bold text-slate-900">Customer GST No :</span> <span className="font-mono">{gstNo}</span></p>
                        <p><span className="font-bold text-slate-900">PAN No :</span> <span className="font-mono">{panNo}</span></p>
                        <p><span className="font-bold text-slate-900">Contact Person :</span> {viewOrderAcceptance.customerName || ''}</p>
                        <p><span className="font-bold text-slate-900">Contact Number :</span> <span className="font-mono">{viewOrderAcceptance.customerPhone || ''}</span></p>
                      </div>
                    </div>

                    {/* O.A. & PO Metadata */}
                    <div className="col-span-4 flex flex-col divide-y divide-slate-900">
                      <div className="p-2.5 space-y-2 flex-1">
                        <p><span className="font-bold text-slate-900">O.A. No :</span> <span className="font-mono font-bold">{viewOrderAcceptance.orderNumber}</span></p>
                        <p><span className="font-bold text-slate-900">O.A. Date :</span> <span className="font-mono">{oaDateStr}</span></p>
                      </div>
                      <div className="p-2.5 space-y-2 flex-1">
                        <p><span className="font-bold text-slate-900">PO No :</span> <span className="font-mono font-bold">{viewOrderAcceptance.customerPoNumber || ''}</span></p>
                        <p><span className="font-bold text-slate-900">PO Date :</span> <span className="font-mono">{poDateStr}</span></p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Salutation */}
              <div className="text-[11px] text-slate-900 space-y-1 pt-1">
                <p className="font-bold">Dear Sir/Madam,</p>
                <p className="font-semibold leading-snug">
                  We thank you for your Purchase Order for the below mentioned equipment. We are pleased to accept your order and assure you of best quality, reliability &amp; Service.
                </p>
              </div>

              {/* Supply Schedule Table (Matching ERP OA PDF) */}
              {(() => {
                const oaItems = viewOrderAcceptance.quotation?.items || [];
                const oaBasicTotal = oaItems.length > 0
                  ? oaItems.reduce((s: number, it: any) => s + Number(it.taxableRate || (it.unitRate * (it.quantity || 1)) || 0), 0)
                  : Number(viewOrderAcceptance.quotation?.taxableAmount || viewOrderAcceptance.totalAmount || 0);
                return (
              <table className="w-full text-left text-[11px] border border-slate-900 border-collapse">
                <thead className="bg-slate-100 text-slate-950 border-b border-slate-900 font-bold">
                  <tr>
                    <th className="p-1.5 border-r border-slate-900 w-10 text-center">Sr.No</th>
                    <th className="p-1.5 border-r border-slate-900">Supply Name</th>
                    <th className="p-1.5 border-r border-slate-900 text-center w-24">Model No</th>
                    <th className="p-1.5 border-r border-slate-900 text-center w-20">HSN Code</th>
                    <th className="p-1.5 border-r border-slate-900 text-center w-16">Qty</th>
                    <th className="p-1.5 border-r border-slate-900 text-right w-24">Unit Price(Rs)</th>
                    <th className="p-1.5 border-r border-slate-900 text-right w-24">Total Value(Rs)</th>
                    <th className="p-1.5 text-center w-20">Delivery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {oaItems.length > 0 ? (
                    oaItems.map((it, idx) => {
                      const specs = parseItemSpecs(it.itemSpecsJson);
                      const modelCode = specs.modelCode || it.product?.itemCode || '';
                      const detected = detectPresetForProduct(it.description || '', modelCode);
                      const rawBullets = specs.technicalScope || it.product?.description || detected.defaultBullets || '';
                      const bullets = rawBullets.split('\n').map(l => l.trim().replace(/^•\s*/, '')).filter(Boolean);
                      const lineVal = Number(it.taxableRate || (it.unitRate * (it.quantity || 1)) || 0);
                      return (
                        <tr key={idx} className="align-top">
                          <td className="p-2 border-r border-slate-900 text-center font-bold">{idx + 1}</td>
                          <td className="p-2 border-r border-slate-900">
                            {modelCode && <div className="font-bold text-slate-950">{modelCode}</div>}
                            <div className="font-semibold text-slate-900">{it.description}</div>
                            {bullets.length > 0 && (
                              <div className="text-[10.5px] text-slate-800 mt-0.5 space-y-0.5 leading-snug">
                                {bullets.map((b, bIdx) => (
                                  <p key={bIdx}>{b}</p>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-2 border-r border-slate-900 text-center font-bold text-slate-950">
                            {modelCode}
                          </td>
                          <td className="p-2 border-r border-slate-900 text-center font-mono font-semibold text-slate-900">
                            {it.hsnCode || detected.defaultHsn || '84281019'}
                          </td>
                          <td className="p-2 border-r border-slate-900 text-center font-bold font-mono">
                            {Number(it.quantity || 1).toFixed(3)}
                          </td>
                          <td className="p-2 border-r border-slate-900 text-right font-mono font-semibold">
                            {Number(it.unitRate || 0).toFixed(2)}
                          </td>
                          <td className="p-2 border-r border-slate-900 text-right font-mono font-bold text-slate-950">
                            {lineVal.toFixed(2)}
                          </td>
                          <td className="p-2 text-center font-semibold text-slate-900">
                            {specs.itemDeliveryRemark || viewOrderAcceptance.deliveryTerms || '5-6 Weeks'}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr className="align-top">
                      <td className="p-2 border-r border-slate-900 text-center font-bold">1</td>
                      <td className="p-2 border-r border-slate-900">
                        <div className="font-bold text-slate-950">Industrial Material Handling Equipment</div>
                        <div className="text-[10.5px] text-slate-800 mt-0.5">Make - AEPL</div>
                      </td>
                      <td className="p-2 border-r border-slate-900 text-center font-mono font-bold">AEPL-STD</td>
                      <td className="p-2 border-r border-slate-900 text-center font-mono">84281019</td>
                      <td className="p-2 border-r border-slate-900 text-center font-bold font-mono">1.000</td>
                      <td className="p-2 border-r border-slate-900 text-right font-mono">{oaBasicTotal.toFixed(2)}</td>
                      <td className="p-2 border-r border-slate-900 text-right font-mono font-bold">{oaBasicTotal.toFixed(2)}</td>
                      <td className="p-2 text-center font-semibold">5-6 Weeks</td>
                    </tr>
                  )}
                  <tr className="bg-white font-bold text-xs text-slate-950 border-t border-slate-900">
                    <td colSpan={6} className="p-1.5 border-r border-slate-900 text-right">Total</td>
                    <td className="p-1.5 border-r border-slate-900 text-right font-mono">{oaBasicTotal.toFixed(2)}</td>
                    <td className="p-1.5"></td>
                  </tr>
                </tbody>
              </table>
                );
              })()}
            </div>

            {/* --- SPECIAL INSTRUCTIONS, 10 TERMS & CONDITIONS, 7-DAY DEVIATION & SIGNATURES --- */}
            <div className="space-y-3 pt-2">
              {/* Special Instructions (Yellow Highlighted Box matching Official OA PDF) */}
              <div className="px-2.5 py-1.5 bg-yellow-300 border border-slate-900 text-[11px] text-slate-950">
                <span className="font-bold">Special Instructions :</span>
                <span className="ml-1.5 font-semibold">
                  {(() => {
                    let orderMeta: Record<string, any> = {};
                    if (viewOrderAcceptance.specialInstructions) {
                      try {
                        orderMeta = JSON.parse(viewOrderAcceptance.specialInstructions);
                      } catch {
                        orderMeta = { notes: viewOrderAcceptance.specialInstructions };
                      }
                    }
                    return orderMeta.notes || (viewOrderAcceptance.specialInstructions && !viewOrderAcceptance.specialInstructions.startsWith('{') ? viewOrderAcceptance.specialInstructions.replace(/\[Edited:.*?\]/g, '').trim() : '') || 'Hydra Crane, Major Tools and tackles will be in your scope during Unloading at your site and Commissioning.';
                  })()}
                </span>
              </div>

              {/* 10 Terms and Conditions Table (Exact Order Matching Official OA PDF) */}
              {(() => {
                let orderMeta: Record<string, any> = {};
                if (viewOrderAcceptance.specialInstructions) {
                  try {
                    orderMeta = JSON.parse(viewOrderAcceptance.specialInstructions);
                  } catch {
                    orderMeta = { notes: viewOrderAcceptance.specialInstructions };
                  }
                }
                const preamble = orderMeta.termsPreamble || 'Terms and Conditions: As per terms outlined in our quotation, we confirm the same as under:';
                const pBasis = orderMeta.termsPriceBasis || (viewOrderAcceptance.quotation as any)?.priceBasis || 'Ex Works';
                const pGst = orderMeta.termsGst || ((viewOrderAcceptance.quotation as any)?.gstRate ? `${(viewOrderAcceptance.quotation as any).gstRate}% Applicable` : '18% Applicable');
                const pPacking = orderMeta.termsPacking || (viewOrderAcceptance.quotation as any)?.packingCharges || 'Nil';
                const pFreight = orderMeta.termsFreight || viewOrderAcceptance.quotation?.freightTerms || 'Included';
                const pInsurance = orderMeta.termsInsurance || (viewOrderAcceptance.quotation as any)?.insuranceScope || 'Included';
                const pLd = orderMeta.termsLdClause || 'NA';
                const pPayment = orderMeta.termsPayment || viewOrderAcceptance.paymentTerms || viewOrderAcceptance.quotation?.paymentTerms || '50% Advance & 50% after 15 days from invoice receipt';
                const pWarranty = orderMeta.termsWarranty || viewOrderAcceptance.quotation?.warrantyTerms || '12 Months warranty against any Manufacturing Defect, not consider for misuse and consumable parts.';
                const pInstall = orderMeta.termsInstallation || (viewOrderAcceptance.quotation as any)?.installationCharges || 'Included';
                const pAnyOther = orderMeta.termsAnyOther || 'NA';
                const pDeviation = orderMeta.deviationClause || 'Please revert within 07 days in case of any deviation observed beyond which we shall not accept any change and our Order Acceptance as above will be the final document to proceed.';

                return (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-950">{preamble}</div>
                    <table className="w-full text-left text-[11px] border border-slate-900 border-collapse">
                      <tbody className="divide-y divide-slate-900">
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">1</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Price Basis</td><td className="p-1.5">{pBasis}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">2</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">GST Extra</td><td className="p-1.5">{pGst}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">3</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Packing charges</td><td className="p-1.5">{pPacking}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">4</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Freight Charges</td><td className="p-1.5">{pFreight}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">5</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Transit Insurance</td><td className="p-1.5">{pInsurance}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">6</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">LD Clause</td><td className="p-1.5">{pLd}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">7</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Terms of Payment</td><td className="p-1.5">{pPayment}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">8</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Warrantee</td><td className="p-1.5">{pWarranty}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">9</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Installation and Commissioning</td><td className="p-1.5">{pInstall}</td></tr>
                        <tr><td className="p-1.5 font-bold w-10 text-center border-r border-slate-900">10</td><td className="p-1.5 font-bold w-52 border-r border-slate-900">Any other</td><td className="p-1.5">{pAnyOther}</td></tr>
                      </tbody>
                    </table>

                    {/* 7-Day Deviation Clause */}
                    <p className="text-[11px] font-bold text-slate-950 pt-1 leading-snug">
                      {pDeviation}
                    </p>
                  </div>
                );
              })()}

              {/* Dual Signature Box matching Official OA PDF */}
              <div className="grid grid-cols-2 border border-slate-900 divide-x divide-slate-900 text-xs min-h-[105px]">
                <div className="p-2.5 flex flex-col justify-between">
                  <p className="font-bold text-slate-950">Customer's Seal and Signature</p>
                  <div className="h-10" />
                </div>
                <div className="p-2.5 flex flex-col justify-between text-center">
                  <p className="font-bold text-blue-700">For, Aguatech Engineers Pvt Ltd</p>
                  <p className="font-bold text-slate-950 pt-10">(Authorised Signatory)</p>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* Official ERP Proforma Invoice (PI) Printable Preview Modal (Matching ERP PI Document 2) */}
      {viewProformaOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            {/* Top controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-black text-slate-900">OFFICIAL PROFORMA INVOICE (PI)</h2>
                {(() => {
                  let orderMeta: Record<string, any> = {};
                  if (viewProformaOrder.specialInstructions) {
                    try { orderMeta = JSON.parse(viewProformaOrder.specialInstructions); } catch {}
                  }
                  const piNum = orderMeta.piNumber || (viewProformaOrder.orderNumber ? viewProformaOrder.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');
                  return (
                    <span className="text-xs font-mono bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                      {piNum}
                    </span>
                  );
                })()}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewOrderAcceptance(viewProformaOrder);
                    setViewProformaOrder(null);
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors"
                  title="Switch to Order Acceptance (OA)"
                >
                  <Receipt className="w-4 h-4 text-blue-600" />
                  <span>Switch to OA</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditOrderModal(viewProformaOrder)}
                  className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                  title="Edit ERP PI Number, PI Date, OA Date, Customer PAN, Advance % and Payment Terms"
                >
                  <Edit3 className="w-4 h-4 text-amber-600" />
                  <span>Edit ERP PI / Terms</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenProformaModal(viewProformaOrder)}
                  disabled={isSendingProformaEmail}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  title="Generate Step-by-Step Milestone PI (20% Advance, 60% PDI, 20% Commissioning) & Email PDF"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Milestone PI Generator</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const safeCustName = (viewProformaOrder.customerCompany || viewProformaOrder.customerName || '').replace(/[\/\\:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
                    const safeNum = (viewProformaOrder.orderNumber || 'Proforma_Invoice').replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '').trim();
                    const fallbackName = safeCustName ? `PI_${safeNum}_${safeCustName}.pdf` : `PI_${safeNum}.pdf`;
                    try {
                      await downloadBackendFile(`/api/orders/${viewProformaOrder.id}/proforma-pdf`, fallbackName);
                    } catch (err: any) {
                      alert('Could not download Proforma Invoice PDF: ' + (err?.response?.data?.error || err.message));
                    }
                  }}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  title="Download Official PI PDF"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShareForOrder(viewProformaOrder, 'PI')}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  title="Share Proforma Invoice (PI) via WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>WhatsApp Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => printIsolatedElement('pi-printable-document', `Proforma_Invoice_${viewProformaOrder.orderNumber}`)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print PI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewProformaOrder(null)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* WRAPPER FOR ISOLATED PRINTING */}
            <div id="pi-printable-document" className="space-y-4 text-slate-900">
              {(() => {
                let orderMeta: Record<string, any> = {};
                if (viewProformaOrder.specialInstructions) {
                  try {
                    orderMeta = JSON.parse(viewProformaOrder.specialInstructions);
                  } catch {
                    orderMeta = { notes: viewProformaOrder.specialInstructions };
                  }
                }
                const billAddr = orderMeta.billingAddress || viewProformaOrder.quotation?.customerAddress || viewProformaOrder.customer?.billingAddress || '';
                const shipAddr = orderMeta.shippingAddress || viewProformaOrder.customer?.shippingAddress || billAddr;
                const gstNo = orderMeta.customerGst || viewProformaOrder.quotation?.customerGst || viewProformaOrder.customer?.gstin || '';
                const panNo = orderMeta.panNo || (gstNo.length === 15 ? gstNo.slice(2, 12) : '');
                const piNum = orderMeta.piNumber || (viewProformaOrder.orderNumber ? viewProformaOrder.orderNumber.replace(/^(AG\/SO|PR|SO)/i, 'PI') : 'PI/2627/0000112');
                const piDateStr = orderMeta.piDate ? new Date(orderMeta.piDate).toLocaleDateString('en-GB') : new Date(viewProformaOrder.orderDate).toLocaleDateString('en-GB');
                const poNumStr = viewProformaOrder.customerPoNumber || '';
                const poDateStr = viewProformaOrder.customerPoDate
                  ? new Date(viewProformaOrder.customerPoDate).toLocaleDateString('en-GB')
                  : (orderMeta.piDate ? new Date(orderMeta.piDate).toLocaleDateString('en-GB') : new Date(viewProformaOrder.orderDate).toLocaleDateString('en-GB'));
                const advPercent = orderMeta.advancePercent !== undefined ? Number(orderMeta.advancePercent) : 50;
                const advBasis = orderMeta.advanceBasis || 'basic';
                const piPaymentTerms = orderMeta.paymentTermsSchedule || orderMeta.termsPayment || viewProformaOrder.paymentTerms || `${advPercent}% Advance & remaining on dispatch`;
                const piFreight = orderMeta.termsFreight || viewProformaOrder.quotation?.freightTerms || 'Included';
                const piInsurance = orderMeta.termsInsurance || (viewProformaOrder.quotation as any)?.insuranceScope || 'Included';
                const piDelivery = orderMeta.deliveryTerms || viewProformaOrder.deliveryTerms || '';

                const items: any[] = (viewProformaOrder.quotation?.items && viewProformaOrder.quotation.items.length > 0)
                  ? (viewProformaOrder.quotation.items as any[])
                  : [{ description: 'Industrial Material Handling Equipment', quantity: 1, unitRate: viewProformaOrder.totalAmount, taxableRate: viewProformaOrder.totalAmount, totalAmount: viewProformaOrder.totalAmount }];

                const basicSubTotal: number = items.reduce((sum: number, it: any) => sum + Number(it.taxableRate || it.totalAmount || (it.unitRate * (it.quantity || 1)) || 0), 0);
                const isInterstate = gstNo.length >= 2 && !gstNo.startsWith('27');
                const cgstAmt: number = isInterstate ? 0 : Math.round(basicSubTotal * 0.09);
                const sgstAmt: number = isInterstate ? 0 : Math.round(basicSubTotal * 0.09);
                const igstAmt: number = isInterstate ? Math.round(basicSubTotal * 0.18) : 0;
                const exactTotal = basicSubTotal + cgstAmt + sgstAmt + igstAmt;
                const grandTotal: number = Math.round(exactTotal);
                const roundOffAdj: number = Number((grandTotal - exactTotal).toFixed(2));
                const advanceAmt: number = advBasis.toLowerCase().includes('grand') || advBasis.toLowerCase().includes('total')
                  ? Math.round(grandTotal * (advPercent / 100))
                  : Math.round(basicSubTotal * (advPercent / 100));

                return (
                  <div className="space-y-3">
                    {/* Official Header (Logo Left + Company Details Right) */}
                    <div className="flex items-start justify-between gap-6 pb-2">
                      <div className="pt-1 shrink-0">
                        <AeplLogo size="lg" />
                      </div>
                      <div className="text-left text-[11px] leading-snug max-w-[430px]">
                        <h2 className="text-base font-black text-slate-950 tracking-tight">Aguatech Engineers Pvt Ltd</h2>
                        <p className="text-slate-800">
                          Register Office &amp; Works - M. No.2/2109, Sarmane Wasti,<br />
                          Near Rohan Abhilasha Building, Wagholi-412207
                        </p>
                        <p className="text-slate-800">Phone: +91-7030914655 / 7030914656</p>
                        <p className="text-slate-800">E-Mail : aguatechengineers@gmail.com</p>
                        <p className="font-bold text-slate-900">
                          GST No: <span className="font-mono">27AAWCA1592J1Z2</span> , PAN No : <span className="font-mono">AAWCA1592J</span>
                        </p>
                      </div>
                    </div>

                    {/* Single Unified Outer Bordered Box for Banner + 3-Col Meta + Items + Totals + Bank */}
                    <div className="border border-slate-900">
                      {/* Light Green PROFORMA INVOICE Banner matching Official PI PDF */}
                      <div className="text-center font-black tracking-widest text-sm bg-[#b7e188] text-slate-950 py-1.5 uppercase border-b border-slate-900">
                        PROFORMA INVOICE
                      </div>

                      {/* 3-Column Bill To / Ship To / PI & PO Metadata Grid */}
                      <div className="grid grid-cols-12 text-[11px] border-b border-slate-900 divide-x divide-slate-900">
                        {/* Bill To */}
                        <div className="col-span-4 p-2.5 flex flex-col justify-between space-y-1.5">
                          <div>
                            <div className="font-semibold text-slate-800">Bill To,</div>
                            <div className="font-bold text-slate-950 text-xs">{viewProformaOrder.customerCompany || viewProformaOrder.customerName}</div>
                            <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-snug">{billAddr}</div>
                          </div>
                          <div className="space-y-0.5 pt-1">
                            <p><span className="font-bold text-slate-900">Customer GST No :</span> <span className="font-mono">{gstNo}</span></p>
                            <p><span className="font-bold text-slate-900">PAN No :</span> <span className="font-mono">{panNo}</span></p>
                            <p><span className="font-bold text-slate-900">Contact Person :</span> {viewProformaOrder.customerName || ''}</p>
                            <p><span className="font-bold text-slate-900">Contact Number :</span> <span className="font-mono">{viewProformaOrder.customerPhone || ''}</span></p>
                          </div>
                        </div>

                        {/* Ship To */}
                        <div className="col-span-4 p-2.5 flex flex-col justify-between space-y-1.5">
                          <div>
                            <div className="font-semibold text-slate-800">Ship To,</div>
                            <div className="font-bold text-slate-950 text-xs">{viewProformaOrder.customerCompany || viewProformaOrder.customerName}</div>
                            <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-snug">{shipAddr}</div>
                          </div>
                          <div className="space-y-0.5 pt-1">
                            <p><span className="font-bold text-slate-900">Customer GST No :</span> <span className="font-mono">{gstNo}</span></p>
                            <p><span className="font-bold text-slate-900">PAN No :</span> <span className="font-mono">{panNo}</span></p>
                            <p><span className="font-bold text-slate-900">Contact Person :</span> {viewProformaOrder.customerName || ''}</p>
                            <p><span className="font-bold text-slate-900">Contact Number :</span> <span className="font-mono">{viewProformaOrder.customerPhone || ''}</span></p>
                          </div>
                        </div>

                        {/* PI No / PO No Right Column */}
                        <div className="col-span-4 flex flex-col divide-y divide-slate-900">
                          <div className="p-2.5 space-y-2 flex-1">
                            <p><span className="font-bold text-slate-900">PI No :</span> <span className="font-mono font-bold">{piNum}</span></p>
                            <p><span className="font-bold text-slate-900">Date :</span> <span className="font-mono">{piDateStr}</span></p>
                          </div>
                          <div className="p-2.5 space-y-2 flex-1">
                            <p><span className="font-bold text-slate-900">PO No :</span> <span className="font-mono font-bold">{poNumStr}</span></p>
                            <p><span className="font-bold text-slate-900">Date :</span> <span className="font-mono">{poDateStr}</span></p>
                            {(viewProformaOrder as any).orderNumber && (
                              <p className="text-[10px] text-slate-600">
                                <span className="font-bold">SO / Project :</span> <span className="font-mono">{(viewProformaOrder as any).projectNumber || viewProformaOrder.orderNumber}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Unified Items + SubTotal/GST + Yellow Advance Grid matching Official PI PDF */}
                      <table className="w-full text-left text-[11px] border-collapse">
                        <thead className="bg-[#b7e188] text-slate-950 border-b border-slate-900 font-bold">
                          <tr>
                            <th className="p-1.5 border-r border-slate-900">Item Type/Name</th>
                            <th className="p-1.5 border-r border-slate-900 text-center w-24">Model No</th>
                            <th className="p-1.5 border-r border-slate-900 text-center w-20">HSN Code</th>
                            <th className="p-1.5 border-r border-slate-900 text-center w-16">Qty</th>
                            <th className="p-1.5 border-r border-slate-900 text-right w-24">Unit Price (Rs)</th>
                            <th className="p-1.5 text-right w-28">Total Value (Rs)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900">
                          {items.map((it: any, idx: number) => {
                            const specs = parseItemSpecs(it.itemSpecsJson);
                            const modelCode = specs.modelCode || it.product?.itemCode || '';
                            const detected = detectPresetForProduct(it.description || '', modelCode);
                            const rawBullets = specs.technicalScope || it.product?.description || detected.defaultBullets || '';
                            const bullets = rawBullets.split('\n').map(l => l.trim().replace(/^•\s*/, '')).filter(Boolean);
                            const unitPrice = Number(it.unitRate || it.taxableRate || viewProformaOrder.totalAmount || 0);
                            const totalVal = Number(it.taxableRate || it.totalAmount || (unitPrice * (it.quantity || 1)) || 0);

                            return (
                              <tr key={idx} className="align-top">
                                <td className="p-2 border-r border-slate-900">
                                  {modelCode && <div className="font-bold text-slate-950">{modelCode}</div>}
                                  <div className="font-semibold text-slate-900">{it.description || it.product?.name || 'Material Handling Equipment'}</div>
                                  {bullets.length > 0 && (
                                    <div className="text-[10.5px] text-slate-800 mt-0.5 space-y-0.5 leading-snug">
                                      {bullets.map((b, bIdx) => (
                                        <p key={bIdx}>{b}</p>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                <td className="p-2 border-r border-slate-900 text-center font-bold text-slate-950">
                                  {modelCode}
                                </td>
                                <td className="p-2 border-r border-slate-900 text-center font-mono text-slate-900">
                                  {it.hsnCode || detected.defaultHsn || '84281019'}
                                </td>
                                <td className="p-2 border-r border-slate-900 text-center font-mono font-semibold">
                                  {Number(it.quantity || 1).toFixed(3)}
                                </td>
                                <td className="p-2 border-r border-slate-900 text-right font-mono">
                                  {unitPrice.toFixed(2)}
                                </td>
                                <td className="p-2 text-right font-mono font-semibold text-slate-950">
                                  {totalVal.toFixed(2)}
                                </td>
                              </tr>
                            );
                          })}

                          {/* Totals Section integrated directly into right 2 columns of table */}
                          <tr>
                            <td colSpan={4} rowSpan={6} className="border-r border-slate-900 bg-white align-top p-2"></td>
                            <td className="p-1.5 border-r border-slate-900 font-bold text-right">Sub Total(Rs)</td>
                            <td className="p-1.5 text-right font-mono font-semibold">{basicSubTotal.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="p-1.5 border-r border-slate-900 font-bold text-right">CGST 9.00</td>
                            <td className="p-1.5 text-right font-mono">{cgstAmt.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="p-1.5 border-r border-slate-900 font-bold text-right">SGST 9.00</td>
                            <td className="p-1.5 text-right font-mono">{sgstAmt.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="p-1.5 border-r border-slate-900 font-bold text-right">IGST {isInterstate ? '18.00' : '0.00'}</td>
                            <td className="p-1.5 text-right font-mono">{igstAmt.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="p-1.5 border-r border-slate-900 font-bold text-right">ROUND OFF/ADJ</td>
                            <td className="p-1.5 text-right font-mono">{roundOffAdj.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="p-1.5 border-r border-slate-900 font-bold text-right">Grand Total:</td>
                            <td className="p-1.5 text-right font-mono font-bold text-slate-950">{grandTotal.toFixed(2)}</td>
                          </tr>

                          {/* Yellow Advance Payment + Freight/Insurance Rows matching Page 1 */}
                          <tr>
                            <td colSpan={4} rowSpan={2} className="p-2 border-r border-slate-900 bg-yellow-300 text-slate-950 align-middle">
                              <span className="font-bold">ADVANCE PAYMENT : </span>
                              <span className="font-mono font-black text-xs ml-2">{advanceAmt.toFixed(2)}</span>
                              <span className="font-semibold ml-2">({advPercent}% advance on {advBasis})</span>
                            </td>
                            <td className="p-1.5 border-r border-slate-900 font-bold">FREIGHT:</td>
                            <td className="p-1.5 text-right">{piFreight}</td>
                          </tr>
                          <tr>
                            <td className="p-1.5 border-r border-slate-900 font-bold">INSURANCE:</td>
                            <td className="p-1.5 text-right">{piInsurance}</td>
                          </tr>

                          <tr>
                            <td colSpan={4} className="p-1.5 border-r border-slate-900 bg-yellow-300 text-slate-950">
                              <span className="font-bold">PAYMENT TERMS : </span>
                              <span>{piPaymentTerms}</span>
                            </td>
                            <td colSpan={2} className="p-1.5 bg-yellow-300 text-slate-950 font-bold">
                              <span>ADVANCE RECEIVED(Rs) : </span>
                              <span className="font-mono ml-1">
                                {Number(viewProformaOrder.advanceReceived || 0) > 0
                                  ? Number(viewProformaOrder.advanceReceived).toFixed(2)
                                  : ''}
                              </span>
                            </td>
                          </tr>

                          <tr>
                            <td colSpan={6} className="p-2 bg-yellow-300 text-slate-950">
                              <span className="font-bold">TOTAL (INR) in words : </span>
                              <span className="font-semibold ml-2">{numberToIndianWords(advanceAmt)}</span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Bank Note & Signature Block (Page 2 of Official PI PDF) */}
                    <div className="border border-slate-900 divide-y divide-slate-900 text-[11px]">
                      <div className="p-2 font-bold text-slate-950 leading-snug">
                        <span className="underline">NOTE:</span> You can deposit the above amount in our Current Account with ICICI Bank, Vimannagar Branch, Account No. 091505010175 and IFSC Code ICIC0000915. Please email the Bank Advice copy immediately.
                      </div>
                      <div className="p-2 space-y-2 text-slate-950">
                        <p><strong className="text-red-700">Note :</strong></p>
                        <p><strong className="text-red-700">Delivery :</strong> {piDelivery}</p>
                        <p className="font-bold">
                          Interest will be charged at prevailing rate charges by our bankers if invoice is not paid on the agreed due date.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 divide-x divide-slate-900 min-h-[100px]">
                        <div className="p-2.5" />
                        <div className="p-2.5 flex flex-col justify-between text-center">
                          <p className="font-bold text-blue-700">For, Aguatech Engineers Pvt Ltd</p>
                          <p className="font-bold text-slate-950 pt-10">(Authorised Signatory)</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 3.5. STAGED MILESTONE PROFORMA INVOICE (PI) GENERATOR & EMAIL MODAL */}
      {proformaModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Staged Milestone Proforma Invoice (PI)</span>
                    <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-700">
                      SO Ref: {proformaModalOrder.orderNumber}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Generate milestone-based payment requests (Advance with PO, Pre-dispatch PDI, Handover Commissioning)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProformaModalOrder(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto text-xs">
              {/* Presets Bar */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Payment Milestone Presets (Click to Load):</span>
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Matches Agreed Contract Terms
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSelectMilestonePreset('STAGE1_20')}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      proformaForm.milestoneTitle.includes('20% Advance')
                        ? 'bg-blue-600/20 border-blue-500 text-blue-200 ring-1 ring-blue-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-[11px] flex items-center justify-between">
                      <span>1️⃣ 20% Advance</span>
                      <span className="font-mono text-blue-400">20%</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">With Purchase Order</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMilestonePreset('STAGE2_60')}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      proformaForm.milestoneTitle.includes('60%')
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200 ring-1 ring-emerald-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-[11px] flex items-center justify-between">
                      <span>2️⃣ 60% + GST Dispatch</span>
                      <span className="font-mono text-emerald-400">60% + Tax</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">Before Dispatch (PDI)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMilestonePreset('STAGE3_20')}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      proformaForm.milestoneTitle.includes('Commissioning')
                        ? 'bg-purple-600/20 border-purple-500 text-purple-200 ring-1 ring-purple-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-[11px] flex items-center justify-between">
                      <span>3️⃣ 20% Commissioning</span>
                      <span className="font-mono text-purple-400">20%</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">Post-Erection Handover</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMilestonePreset('ADVANCE_50')}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      proformaForm.milestoneTitle.includes('50% Advance')
                        ? 'bg-amber-600/20 border-amber-500 text-amber-200 ring-1 ring-amber-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-[11px] flex items-center justify-between">
                      <span>⚡ 50% Standard</span>
                      <span className="font-mono text-amber-400">50%</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">50% PO / 50% Dispatch</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMilestonePreset('FULL_100')}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      proformaForm.milestoneTitle.includes('100%')
                        ? 'bg-teal-600/20 border-teal-500 text-teal-200 ring-1 ring-teal-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-[11px] flex items-center justify-between">
                      <span>🎯 100% Full</span>
                      <span className="font-mono text-teal-400">100%</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">100% Advance Payment</div>
                  </button>
                </div>
              </div>

              {/* Form Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Milestone Stage Title *
                  </label>
                  <input
                    type="text"
                    value={proformaForm.milestoneTitle}
                    onChange={(e) => setProformaForm({ ...proformaForm, milestoneTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. Stage 1: 20% Advance with PO"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Milestone %
                    </label>
                    <input
                      type="number"
                      value={proformaForm.milestonePercent}
                      onChange={(e) => {
                        const pct = Number(e.target.value);
                        const basicTotal = (proformaModalOrder.quotation?.taxableAmount || (proformaModalOrder.quotation?.items && proformaModalOrder.quotation.items.length > 0 ? proformaModalOrder.quotation.items.reduce((s: number, it: any) => s + (it.taxableRate || it.totalAmount || 0), 0) : proformaModalOrder.totalAmount)) || proformaModalOrder.totalAmount;
                        setProformaForm({
                          ...proformaForm,
                          milestonePercent: pct,
                          demandAmount: Math.round(basicTotal * (pct / 100))
                        });
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Demand Amount (₹) *
                    </label>
                    <input
                      type="number"
                      value={proformaForm.demandAmount}
                      onChange={(e) => setProformaForm({ ...proformaForm, demandAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-emerald-500/50 text-emerald-300 font-mono font-bold focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Official PI Number (Can match Legacy ERP) *
                  </label>
                  <input
                    type="text"
                    value={proformaForm.piNumber}
                    onChange={(e) => setProformaForm({ ...proformaForm, piNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. PI-1049 or PI/2627/0000112"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    PI Date
                  </label>
                  <input
                    type="date"
                    value={proformaForm.piDate}
                    onChange={(e) => setProformaForm({ ...proformaForm, piDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
                    <span>Delivery Site / Plant Address (Ship-To)</span>
                    <span className="text-[10px] text-slate-500 font-normal">
                      Select factory plant location from customer master
                    </span>
                  </label>
                  {proformaModalOrder.customer?.shippingAddresses && proformaModalOrder.customer.shippingAddresses.length > 0 ? (
                    <select
                      value={proformaForm.shippingAddress}
                      onChange={(e) => setProformaForm({ ...proformaForm, shippingAddress: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-emerald-500 focus:outline-none mb-1.5"
                    >
                      <option value={proformaModalOrder.customer?.billingAddress || ''}>
                        Billing Address: {proformaModalOrder.customer?.billingAddress}
                      </option>
                      {proformaModalOrder.customer.shippingAddresses.map((sa: any) => (
                        <option key={sa.id} value={`${sa.plantName} - ${sa.address}, ${sa.city || ''} ${sa.state || ''} - ${sa.pincode || ''}`}>
                          Plant: {sa.plantName} ({sa.city || 'Works'}) {sa.isDefault ? '[Default Site]' : ''}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <input
                    type="text"
                    value={proformaForm.shippingAddress}
                    onChange={(e) => setProformaForm({ ...proformaForm, shippingAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-emerald-500 focus:outline-none"
                    placeholder="Enter delivery plant address"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">
                    Agreed Payment Terms Schedule (Printed on PI &amp; Email)
                  </label>
                  <input
                    type="text"
                    value={proformaForm.paymentTermsSchedule}
                    onChange={(e) => setProformaForm({ ...proformaForm, paymentTermsSchedule: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. 20% Advance with PO, 60% + GST Before Dispatch Against PDI and 20% after Commissioning"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Customer Recipient Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={proformaForm.recipientEmail}
                    onChange={(e) => setProformaForm({ ...proformaForm, recipientEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. purchase@haldiram.com"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    CC Email (Aguatech Accounts &amp; Marketing)
                  </label>
                  <input
                    type="text"
                    value={proformaForm.ccEmail}
                    onChange={(e) => setProformaForm({ ...proformaForm, ccEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">
                    Cover Note / Email Message (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={proformaForm.notes}
                    onChange={(e) => setProformaForm({ ...proformaForm, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. Attached is the Proforma Invoice for Stage 1 advance payment. Kindly release payment so raw material sourcing can start."
                  />
                </div>
              </div>

              {/* Financial Breakdown Summary Box */}
              {(() => {
                const grandTotal = proformaModalOrder.totalAmount || 0;
                const demand = Number(proformaForm.demandAmount) || 0;
                const prior = proformaModalOrder.advanceReceived || 0;
                const remaining = Math.max(0, grandTotal - demand - prior);
                return (
                  <div className="p-3.5 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 space-y-2">
                    <div className="flex items-center justify-between border-b border-yellow-500/20 pb-2">
                      <span className="font-bold uppercase tracking-wider text-[11px] text-amber-300">
                        {proformaForm.milestoneTitle || 'Milestone Demand'}:
                      </span>
                      <span className="text-base font-black font-mono text-amber-200">
                        ₹{demand.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block">Total Order Value:</span>
                        <span className="font-mono font-bold text-white">₹{grandTotal.toLocaleString('en-IN')}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Prior Advance Recd:</span>
                        <span className="font-mono font-bold text-emerald-400">₹{prior.toLocaleString('en-IN')}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Balance Remaining:</span>
                        <span className="font-mono font-bold text-cyan-300">₹{remaining.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setProformaModalOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
              >
                Cancel
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveProformaDetailsOnly}
                  disabled={isSendingProformaEmail}
                  className="px-3.5 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-200 border border-amber-500/40 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Save ERP PI Number, PI Date & Revised Payment Terms to Sales Order without emailing"
                >
                  <Check className="w-3.5 h-3.5 text-amber-300" />
                  <span>Save ERP PI Details</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const safeNum = (proformaForm.piNumber || proformaModalOrder.orderNumber || 'Milestone_PI').replace(/[\/\\]/g, '-').replace(/[:*?"<>|]/g, '').trim();
                    try {
                      await downloadBackendFile(
                        `/api/orders/${proformaModalOrder.id}/proforma-pdf?piNumber=${encodeURIComponent(proformaForm.piNumber)}&piDate=${encodeURIComponent(proformaForm.piDate)}&milestoneTitle=${encodeURIComponent(proformaForm.milestoneTitle)}&milestonePercent=${proformaForm.milestonePercent}&advanceAmount=${proformaForm.demandAmount}&shippingAddress=${encodeURIComponent(proformaForm.shippingAddress)}&paymentTermsSchedule=${encodeURIComponent(proformaForm.paymentTermsSchedule)}`,
                        `${safeNum}.pdf`
                      );
                    } catch (err: any) {
                      alert('Could not download Milestone PI PDF: ' + (err?.response?.data?.error || err.message));
                    }
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors border border-slate-700 shadow"
                  title="Open & Download Milestone Proforma Invoice PDF"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleExecuteSendProformaEmail}
                  disabled={isSendingProformaEmail}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50"
                >
                  {isSendingProformaEmail ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending Milestone PI...</span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      <span>Email Milestone PI to Customer</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. EDIT SALES ORDER & OA DETAILS MODAL */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Edit Sales Order &amp; OA Details</span>
                    <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-700">
                      {editingOrder.orderNumber}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Modify client PO reference, billing address, site delivery shipping address &amp; commercial terms
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Row 0: ERP SO / OA Number & OA Date Override */}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-amber-300">
                    Official Sales Order / OA Number &amp; Date (ERP Numbering)
                  </label>
                  <span className="text-[10px] text-amber-200/70 font-mono">
                    Can match separate ERP standard e.g. PR/26-27/0157 or SO-26-928
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <input
                      type="text"
                      value={orderEditForm.orderNumber}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, orderNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-200 font-mono font-bold text-xs focus:border-amber-400 focus:outline-none"
                      placeholder="e.g. PR/26-27/0157 or AG/SO/2026-27/003"
                    />
                  </div>
                  <div>
                    <input
                      type="date"
                      value={orderEditForm.orderDate}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, orderDate: e.target.value })}
                      title="Official Sales Order / OA Date"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-200 font-mono text-xs focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 1: Company & Contact */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Customer / Client Company <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.customerCompany}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, customerCompany: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. Valencia Polymers"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.customerName}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, customerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. JERALD Aranha"
                  />
                </div>
              </div>

              {/* Row 2: Phone, Email & GSTIN */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Phone / Mobile
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.customerPhone}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="+91-9821348614"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Customer Email
                  </label>
                  <input
                    type="email"
                    value={orderEditForm.customerEmail}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="purchase@company.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Customer GSTIN
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.customerGst}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      const derivedPan = val.length === 15 ? val.slice(2, 12) : orderEditForm.panNo;
                      setOrderEditForm({ ...orderEditForm, customerGst: val, panNo: derivedPan });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono font-bold focus:border-amber-500 focus:outline-none"
                    placeholder="27AAGCN8366F1Z4"
                  />
                </div>
              </div>

              {/* Row 3: Billing Address vs Shipping Address */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2 border-t border-slate-800">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      🏢 Billing Address (Bill To):
                    </label>
                    <span className="text-[10px] text-slate-400">Head office / Invoicing</span>
                  </div>
                  <textarea
                    rows={3}
                    value={orderEditForm.billingAddress}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, billingAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                    placeholder="Plot No, Industrial Estate, City, State - Pincode"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      🚚 Shipping / Site Delivery Address (Ship To):
                    </label>
                    <button
                      type="button"
                      onClick={() => setOrderEditForm({ ...orderEditForm, shippingAddress: orderEditForm.billingAddress })}
                      className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition-colors"
                      title="Copy Billing Address into Shipping Address"
                    >
                      Copy from Billing
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={orderEditForm.shippingAddress}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, shippingAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                    placeholder="Factory site, plant bay, or gate address for delivery"
                  />
                </div>
              </div>

              {/* Row 4: Client PO Number, PO Date & Synced Order Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Customer PO Reference Number
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.customerPoNumber}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, customerPoNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono font-bold focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. 26-27/92 or PO/2026/041"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Customer PO Date
                  </label>
                  <input
                    type="date"
                    value={orderEditForm.customerPoDate}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, customerPoDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-cyan-300 mb-1">
                    Order Status (Syncs with MIS)
                  </label>
                  <select
                    value={orderEditForm.status}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-cyan-500/40 text-white text-xs font-bold focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="CONFIRMED">Under MFG (Confirmed)</option>
                    <option value="IN_PRODUCTION">Under Process (In Production)</option>
                    <option value="UNDER_PDI">Under PDI</option>
                    <option value="READY_FOR_DISPATCH">Ready for Dispatch</option>
                    <option value="PARTLY_DISPATCHED">Partly Dispatched</option>
                    <option value="HOLD">Hold / Client Site Pending</option>
                    <option value="DISPATCHED">Material Dispatched (Closed)</option>
                  </select>
                </div>
              </div>

              {/* Row 5: Commercial Values (Total, Advance, Balance) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Total Order Value (₹)
                  </label>
                  <input
                    type="number"
                    value={orderEditForm.totalAmount}
                    onChange={(e) => {
                      const tot = Number(e.target.value) || 0;
                      setOrderEditForm({
                        ...orderEditForm,
                        totalAmount: tot,
                        balanceAmount: Math.max(0, tot - orderEditForm.advanceReceived)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono font-bold focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Advance Amount Paid (₹)
                  </label>
                  <input
                    type="number"
                    value={orderEditForm.advanceReceived}
                    onChange={(e) => {
                      const adv = Number(e.target.value) || 0;
                      setOrderEditForm({
                        ...orderEditForm,
                        advanceReceived: adv,
                        balanceAmount: Math.max(0, orderEditForm.totalAmount - adv)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-emerald-400 text-xs font-mono font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Remaining Balance (₹)
                  </label>
                  <input
                    type="number"
                    disabled
                    value={orderEditForm.balanceAmount}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 text-xs font-mono font-bold cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Row 6: Delivery Terms & Payment Terms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Estimated Delivery Period / Terms
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.deliveryTerms}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, deliveryTerms: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="Ex-Works Wagholi Pune. Dispatch within 3-4 Weeks from Confirmed PO & Advance"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Payment Terms (Syncs to OA, PI &amp; Ledger)
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.paymentTerms}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, paymentTerms: e.target.value, termsPayment: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. 100% Against Delivery Within 7 Days"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {[
                      '100% Against Delivery Within 7 Days',
                      '50% Advance with PO, 50% Before Dispatch Against PDI',
                      '20% Advance, 60% + GST Before Dispatch, 20% After Commissioning',
                      '100% Within 30 Days Credit'
                    ].map((presetTerm) => (
                      <button
                        key={presetTerm}
                        type="button"
                        onClick={() => setOrderEditForm({ ...orderEditForm, paymentTerms: presetTerm, termsPayment: presetTerm })}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9.5px] text-cyan-300 border border-slate-700 transition-colors"
                      >
                        {presetTerm.length > 32 ? presetTerm.slice(0, 32) + '…' : presetTerm}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 6.5: ERP Proforma Invoice (PI) & Advance Settings */}
              <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-300">
                      ERP Proforma Invoice (PI) &amp; Advance Payment Setup
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-300/70 font-mono">
                    PI for customer accounts advance processing
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      PI Number (ERP Match)
                    </label>
                    <input
                      type="text"
                      value={orderEditForm.piNumber}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, piNumber: e.target.value })}
                      placeholder="e.g. PI/2627/0000112"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-emerald-200 text-xs font-mono font-bold focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      PI Date
                    </label>
                    <input
                      type="date"
                      value={orderEditForm.piDate}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, piDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-white text-xs font-mono focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Customer PAN No
                    </label>
                    <input
                      type="text"
                      value={orderEditForm.panNo}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, panNo: e.target.value.toUpperCase() })}
                      placeholder="e.g. AAKFV4299E"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-emerald-200 text-xs font-mono font-bold focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Advance Required Percentage (%)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={orderEditForm.advancePercent}
                        onChange={(e) => setOrderEditForm({ ...orderEditForm, advancePercent: Number(e.target.value) || 0 })}
                        className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold focus:border-emerald-400 focus:outline-none"
                      />
                      <div className="flex gap-1.5">
                        {[25, 40, 50, 100].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setOrderEditForm({ ...orderEditForm, advancePercent: pct })}
                            className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                              orderEditForm.advancePercent === pct
                                ? 'bg-emerald-600 text-white border-emerald-500'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Calculation Basis
                    </label>
                    <select
                      value={orderEditForm.advanceBasis}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, advanceBasis: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-white text-xs focus:border-emerald-400 focus:outline-none"
                    >
                      <option value="BASIC">On Basic Order Value (Standard ERP: e.g. 50% of ₹45,000 = ₹22,500)</option>
                      <option value="GROSS">On Grand Total (Incl. GST: e.g. 50% of ₹53,100 = ₹26,550)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Row 7: Order Status & Audit Reason */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Order Status
                  </label>
                  <select
                    value={orderEditForm.status}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold focus:border-amber-500 focus:outline-none"
                  >
                    <option value="CONFIRMED">CONFIRMED (Advance Received)</option>
                    <option value="IN_PRODUCTION">IN PRODUCTION (Work Orders Active)</option>
                    <option value="READY_FOR_DISPATCH">READY FOR DISPATCH (PDI Passed)</option>
                    <option value="DISPATCHED">DISPATCHED (Invoiced &amp; DC Generated)</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="EXTERNAL_ERP_HANDLED">HANDLED IN SEPARATE ERP (Completed &amp; Closed via External ERP)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Audit Reason / Notes
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.editReason}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, editReason: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. PO reference updated, site delivery address adjusted"
                  />
                </div>
              </div>

              {/* Row 8: Special Instructions */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Special Instructions / Site Work Scope (Prints on OA)
                </label>
                <textarea
                  rows={2}
                  value={orderEditForm.specialInstructions}
                  onChange={(e) => setOrderEditForm({ ...orderEditForm, specialInstructions: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                  placeholder="e.g. Hydra crane, test weights and power point to be arranged by buyer during site installation."
                />
              </div>

              {/* Row 9: 10 Terms & Conditions and Confirmation Header Editor (OA Document) */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Order Acceptance (OA) Terms &amp; Commercial Conditions</span>
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Edit confirmation header &amp; 10 parameters as per final customer negotiation or received PO
                    </p>
                  </div>
                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-500">Presets:</span>
                    <button
                      type="button"
                      onClick={() => setOrderEditForm({
                        ...orderEditForm,
                        termsPreamble: 'Terms and Conditions: As per terms outlined in our quotation, we confirm the same as under:'
                      })}
                      className="px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                      title="Set default quotation reference preamble"
                    >
                      Quotation Terms
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderEditForm({
                        ...orderEditForm,
                        termsPreamble: 'Terms and Conditions: As per customer Purchase Order received and mutually accepted, we confirm the following:'
                      })}
                      className="px-2 py-0.5 rounded text-[10px] bg-blue-950 hover:bg-blue-900 text-blue-300 border border-blue-700 transition-colors"
                      title="Set customer PO preamble"
                    >
                      Customer PO Terms
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderEditForm({
                        ...orderEditForm,
                        termsPreamble: 'Terms and Conditions: As per final commercial discussion with customer, we confirm the agreed terms as under:'
                      })}
                      className="px-2 py-0.5 rounded text-[10px] bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-700 transition-colors"
                      title="Set final discussed terms preamble"
                    >
                      Final Discussed Terms
                    </button>
                  </div>
                </div>

                {/* Terms Confirmation Statement / Preamble */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Confirmation Statement / Header Preamble
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.termsPreamble}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, termsPreamble: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:border-cyan-500 focus:outline-none"
                    placeholder="Terms and Conditions: As per terms outlined in our quotation, we confirm the same as under:"
                  />
                </div>

                {/* 10 Commercial Parameters Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">1. Price Basis</label>
                    <input
                      type="text"
                      value={orderEditForm.termsPriceBasis}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsPriceBasis: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">2. GST</label>
                    <input
                      type="text"
                      value={orderEditForm.termsGst}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsGst: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">3. Packing charges</label>
                    <input
                      type="text"
                      value={orderEditForm.termsPacking}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsPacking: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">4. Freight charges</label>
                    <input
                      type="text"
                      value={orderEditForm.termsFreight}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsFreight: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">5. Transit insurance</label>
                    <input
                      type="text"
                      value={orderEditForm.termsInsurance}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsInsurance: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">6. Terms of payment</label>
                    <input
                      type="text"
                      value={orderEditForm.termsPayment}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsPayment: e.target.value, paymentTerms: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-semibold focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">7. Installation and commissioning</label>
                    <input
                      type="text"
                      value={orderEditForm.termsInstallation}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsInstallation: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">8. Warranty</label>
                    <input
                      type="text"
                      value={orderEditForm.termsWarranty}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsWarranty: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">9. LD Clause</label>
                    <input
                      type="text"
                      value={orderEditForm.termsLdClause}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsLdClause: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">10. Any other</label>
                    <input
                      type="text"
                      value={orderEditForm.termsAnyOther}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, termsAnyOther: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* 7-Day Deviation Clause Input */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Deviation Notice Period Clause
                  </label>
                  <input
                    type="text"
                    value={orderEditForm.deviationClause}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, deviationClause: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs italic focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOrderEdit}
                disabled={isSavingOrder}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white text-xs font-bold transition-all shadow-lg shadow-amber-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSavingOrder ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Order Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. EDIT TAX INVOICE & EXTERNAL ERP VOUCHER MODAL */}
      {editingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Edit Tax Invoice &amp; ERP Voucher</span>
                    <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-amber-950 text-amber-300 border border-amber-700">
                      {editingInvoice.invoiceNumber}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Synchronize Tax Invoice Number with External ERP series, Invoice Date, Payment Status &amp; E-Way Bill
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingInvoice(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Row 1: ERP Tax Invoice Number & Invoice Date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <div>
                  <label className="block text-xs font-bold text-amber-300 mb-1">
                    Tax Invoice Number (External ERP / Custom Series) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.invoiceNumber}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, invoiceNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-200 font-mono font-bold text-xs focus:border-amber-400 focus:outline-none"
                    placeholder="e.g. AEPL/24-25/104 or AG/INV/2026-27/001"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-300 mb-1">
                    Tax Invoice Date
                  </label>
                  <input
                    type="date"
                    value={invoiceEditForm.invoiceDate}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, invoiceDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-200 font-mono focus:border-amber-400 focus:outline-none text-xs"
                  />
                </div>
              </div>

              {/* Row 2: Customer GSTIN, Payment Status, Paid, Balance Due & Payment Terms */}
              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Customer GSTIN
                    </label>
                    <input
                      type="text"
                      value={invoiceEditForm.customerGst}
                      onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, customerGst: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono font-bold focus:border-amber-500 focus:outline-none"
                      placeholder="27AAGCN8366F1Z4"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Payment / Settlement Status
                    </label>
                    <select
                      value={invoiceEditForm.paymentStatus}
                      onChange={(e) => {
                        const st = e.target.value as 'PAID' | 'PARTIAL' | 'UNPAID';
                        const tot = Number(invoiceEditForm.grandTotal || 0);
                        setInvoiceEditForm({
                          ...invoiceEditForm,
                          paymentStatus: st,
                          advanceReceived: st === 'PAID' ? tot : (st === 'UNPAID' ? 0 : invoiceEditForm.advanceReceived),
                          balanceAmount: st === 'PAID' ? 0 : (st === 'UNPAID' ? tot : Math.max(0, tot - invoiceEditForm.advanceReceived))
                        });
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold focus:border-amber-500 focus:outline-none"
                    >
                      <option value="PARTIAL">PARTIAL (Advance Received, Balance Pending)</option>
                      <option value="PAID">PAID (Settled in Separate ERP / Direct Bank)</option>
                      <option value="UNPAID">UNPAID (Full Amount Pending)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Payment Terms
                    </label>
                    <input
                      type="text"
                      value={invoiceEditForm.paymentTerms}
                      onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, paymentTerms: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                      placeholder="e.g. 50% Adv, 50% Prior to Dispatch"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-emerald-300 mb-1">
                      Payment Paid / Advance Received (₹)
                    </label>
                    <input
                      type="number"
                      value={invoiceEditForm.advanceReceived}
                      onChange={(e) => {
                        const paid = Math.max(0, Number(e.target.value) || 0);
                        const bal = Math.max(0, Math.round((invoiceEditForm.grandTotal - paid) * 100) / 100);
                        setInvoiceEditForm({
                          ...invoiceEditForm,
                          advanceReceived: paid,
                          balanceAmount: bal,
                          paymentStatus: bal <= 0 ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'UNPAID')
                        });
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-emerald-300 font-mono font-bold text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-amber-300 mb-1">
                      Balance Due (₹)
                    </label>
                    <input
                      type="number"
                      value={invoiceEditForm.balanceAmount}
                      onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, balanceAmount: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 font-mono font-bold text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Billing Address vs Shipping Address */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    🏢 Billing Address (Bill To):
                  </label>
                  <textarea
                    rows={3}
                    value={invoiceEditForm.billingAddress}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, billingAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                    placeholder="Head office billing address"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      🚚 Shipping / Consignee Address (Ship To):
                    </label>
                    <button
                      type="button"
                      onClick={() => setInvoiceEditForm({ ...invoiceEditForm, shippingAddress: invoiceEditForm.billingAddress })}
                      className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition-colors"
                    >
                      Copy from Billing
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={invoiceEditForm.shippingAddress}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, shippingAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                    placeholder="Factory delivery site address"
                  />
                </div>
              </div>

              {/* Row 4 & 5: E-Way Bill, Transporter, Transporter ID, Vehicle & LR */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    E-Way Bill Number
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.eWayBillNumber}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, eWayBillNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="281098451290"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    E-Way Bill Date
                  </label>
                  <input
                    type="date"
                    value={invoiceEditForm.eWayBillDate}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, eWayBillDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Transporter Name
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.transporterName}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, transporterName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="VRL Logistics / SafeXpress"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Transporter GSTIN / ID
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.transporterId}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, transporterId: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="27AABCO1196R1ZT"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Vehicle / Truck Number
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.vehicleNumber}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, vehicleNumber: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="MH-12-RN-5842"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    LR / Consignment Note No
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.lrNumber}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, lrNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. LR-98124"
                  />
                </div>
              </div>

              {/* Row 6: Amounts (Taxable, P&F, Discount, CGST, SGST, IGST, Grand Total) */}
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Basic (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.taxableAmount}
                    onChange={(e) => {
                      const tax = Number(e.target.value) || 0;
                      setInvoiceEditForm({
                        ...invoiceEditForm,
                        taxableAmount: tax,
                        grandTotal: tax + invoiceEditForm.pfCharges - invoiceEditForm.discountAmount + invoiceEditForm.cgstAmount + invoiceEditForm.sgstAmount + invoiceEditForm.igstAmount
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">P &amp; F (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.pfCharges}
                    onChange={(e) => {
                      const pf = Number(e.target.value) || 0;
                      setInvoiceEditForm({
                        ...invoiceEditForm,
                        pfCharges: pf,
                        grandTotal: invoiceEditForm.taxableAmount + pf - invoiceEditForm.discountAmount + invoiceEditForm.cgstAmount + invoiceEditForm.sgstAmount + invoiceEditForm.igstAmount
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.discountAmount}
                    onChange={(e) => {
                      const disc = Number(e.target.value) || 0;
                      setInvoiceEditForm({
                        ...invoiceEditForm,
                        discountAmount: disc,
                        grandTotal: invoiceEditForm.taxableAmount + invoiceEditForm.pfCharges - disc + invoiceEditForm.cgstAmount + invoiceEditForm.sgstAmount + invoiceEditForm.igstAmount
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">CGST (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.cgstAmount}
                    onChange={(e) => {
                      const cgst = Number(e.target.value) || 0;
                      setInvoiceEditForm({
                        ...invoiceEditForm,
                        cgstAmount: cgst,
                        grandTotal: invoiceEditForm.taxableAmount + invoiceEditForm.pfCharges - invoiceEditForm.discountAmount + cgst + invoiceEditForm.sgstAmount + invoiceEditForm.igstAmount
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">SGST (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.sgstAmount}
                    onChange={(e) => {
                      const sgst = Number(e.target.value) || 0;
                      setInvoiceEditForm({
                        ...invoiceEditForm,
                        sgstAmount: sgst,
                        grandTotal: invoiceEditForm.taxableAmount + invoiceEditForm.pfCharges - invoiceEditForm.discountAmount + invoiceEditForm.cgstAmount + sgst + invoiceEditForm.igstAmount
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">IGST (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.igstAmount}
                    onChange={(e) => {
                      const igst = Number(e.target.value) || 0;
                      setInvoiceEditForm({
                        ...invoiceEditForm,
                        igstAmount: igst,
                        grandTotal: invoiceEditForm.taxableAmount + invoiceEditForm.pfCharges - invoiceEditForm.discountAmount + invoiceEditForm.cgstAmount + invoiceEditForm.sgstAmount + igst
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-emerald-400 mb-1">Gross Total (₹)</label>
                  <input
                    type="number"
                    value={invoiceEditForm.grandTotal}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, grandTotal: Number(e.target.value) || 0 })}
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 6B: E-Invoice IRN / Ack & Other References */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">IRN Number (GST E-Invoice)</label>
                  <input
                    type="text"
                    value={invoiceEditForm.irnNumber}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, irnNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="Optional GST Portal IRN"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Ack Number</label>
                  <input
                    type="text"
                    value={invoiceEditForm.ackNumber}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, ackNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="122635120329927"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Ack Date</label>
                  <input
                    type="date"
                    value={invoiceEditForm.ackDate}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, ackDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Other References (Machine S/N / Ref)</label>
                  <input
                    type="text"
                    value={invoiceEditForm.otherReferences}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, otherReferences: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. S/N: AEPL-01, PO Ref"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Equipment Description Override</label>
                  <input
                    type="text"
                    value={invoiceEditForm.equipmentDescription}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, equipmentDescription: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="Used on legacy ERP invoices without quote line items"
                  />
                </div>
              </div>

              {/* Row 7: Notes & Edit Reason */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Invoice Notes / Special Declarations
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.notes}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. As per ERP voucher ref #104"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Audit Log Reason
                  </label>
                  <input
                    type="text"
                    value={invoiceEditForm.editReason}
                    onChange={(e) => setInvoiceEditForm({ ...invoiceEditForm, editReason: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-amber-500 focus:outline-none"
                    placeholder="e.g. Updated to match External ERP standards & voucher"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
              <button
                type="button"
                onClick={() => setEditingInvoice(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveInvoiceEdit}
                disabled={isSavingInvoice}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white text-xs font-bold transition-all shadow-lg shadow-amber-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSavingInvoice ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Invoice Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Invoice Modal (Switch between Tax Invoice GST INV-1 & Proforma Invoice PI) */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            {/* Header switcher & print buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 print:hidden">
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setInvoiceFormat('TAX_INVOICE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    invoiceFormat === 'TAX_INVOICE' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tax Invoice (GST INV-1 / E-Invoice)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceFormat('PROFORMA_INVOICE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    invoiceFormat === 'PROFORMA_INVOICE' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Proforma Invoice (PI)</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {invoiceFormat === 'TAX_INVOICE' && (
                  <select
                    value={invoiceCopyType}
                    onChange={(e) => setInvoiceCopyType(e.target.value as any)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none"
                    title="Select statutory copy label for Tax Invoice print"
                  >
                    <option value="Original For Recipient">Original For Recipient</option>
                    <option value="Duplicate For Transporter">Duplicate For Transporter</option>
                    <option value="Triplicate For Supplier">Triplicate For Supplier</option>
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShareForInvoice(viewInvoice)}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition-colors"
                  title="Share Invoice details via WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>WhatsApp Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => printIsolatedElement('tax-invoice-printable-document', `${invoiceFormat === 'TAX_INVOICE' ? 'Tax_Invoice' : 'Proforma_Invoice'}_${viewInvoice.invoiceNumber}`)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print {invoiceFormat === 'TAX_INVOICE' ? 'Tax Invoice' : 'Proforma Invoice'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewInvoice(null)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* WRAPPER FOR ISOLATED PRINTING */}
            <div id="tax-invoice-printable-document" className="space-y-4 text-slate-900">
              {/* FORMAT 1: OFFICIAL TAX INVOICE (Matching Company / Tally GST E-Invoice Format) */}
            {invoiceFormat === 'TAX_INVOICE' && (() => {
              const so = viewInvoice.salesOrder;
              let soMeta: Record<string, any> = {};
              if (so?.specialInstructions) {
                try { soMeta = JSON.parse(so.specialInstructions); } catch {}
              }
              const invMeta = parseInvoiceNotesMeta(viewInvoice.notes);
              const custName = so?.customerCompany || so?.customerName || '';
              const contactPerson = so?.customerName || '';
              const contactPhone = so?.customerPhone || '';
              const billAddr = viewInvoice.billingAddress || soMeta.billingAddress || so?.quotation?.customerAddress || '';
              const shipAddr = viewInvoice.shippingAddress || soMeta.shippingAddress || billAddr;
              const custGst = viewInvoice.customerGst || soMeta.customerGst || so?.quotation?.customerGst || '';
              const gstStateCode = custGst.length >= 2 && /^\d{2}$/.test(custGst.slice(0, 2)) ? custGst.slice(0, 2) : '27';
              const gstStateName = gstStateCode === '27' ? 'Maharashtra' : (gstStateCode === '33' ? 'Tamil Nadu' : (gstStateCode === '24' ? 'Gujarat' : (gstStateCode === '29' ? 'Karnataka' : 'India')));
              const invDateStr = new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB');
              const poDateStr = so?.customerPoDate
                ? new Date(so.customerPoDate).toLocaleDateString('en-GB')
                : (so?.orderDate ? new Date(so.orderDate).toLocaleDateString('en-GB') : invDateStr);
              const refProjectNo = (so as any)?.projectNumber || so?.orderNumber || '';
              const items = so?.quotation?.items || [];
              const discountAmt = Number(invMeta.discountAmount ?? so?.quotation?.discountAmount ?? soMeta.discountAmount ?? 0);
              const pfCharges = Number(invMeta.pfCharges ?? soMeta.pfCharges ?? 0);
              const cgstVal = Number(viewInvoice.cgstAmount || 0);
              const sgstVal = Number(viewInvoice.sgstAmount || 0);
              const igstVal = Number(viewInvoice.igstAmount || 0);
              const cgstRatePct = cgstVal > 0 ? '9.00 %' : '0.00 %';
              const sgstRatePct = sgstVal > 0 ? '9.00 %' : '0.00 %';
              const igstRatePct = igstVal > 0 ? '18.00 %' : '0.00 %';
              const paymentTermsStr = invMeta.paymentTerms || so?.paymentTerms || 'As Agreed';
              const ewbDateStr = invMeta.eWayBillDate ? new Date(invMeta.eWayBillDate).toLocaleDateString('en-GB') : '';
              const irnStr = invMeta.irnNumber || '';
              const ackStr = invMeta.ackNumber || '';
              const ackDateStr = invMeta.ackDate ? new Date(invMeta.ackDate).toLocaleDateString('en-GB') : (ackStr ? invDateStr.replace(/\//g, '-') : '');
              const otherRefsStr = invMeta.otherReferences || (Array.isArray(soMeta.machineSerials) && soMeta.machineSerials.length > 0 ? `S/N: ${soMeta.machineSerials.join(', ')}` : '');
              const transporterIdStr = invMeta.transporterId || '';
              const fallbackDesc = invMeta.equipmentDescription || soMeta.equipmentDescription || 'Industrial Material Handling Equipment / MHE System';
              const fallbackQty = Math.max(1, Number(invMeta.qty || soMeta.totalQty || 1));
              const fallbackRate = Number(invMeta.unitPrice || (fallbackQty > 0 ? Number(viewInvoice.taxableAmount || 0) / fallbackQty : Number(viewInvoice.taxableAmount || 0)));
              const invTotalVal = Number(viewInvoice.grandTotal || 0);
              const paidAmt = invMeta.advanceReceived !== undefined
                ? Number(invMeta.advanceReceived)
                : (viewInvoice.paymentStatus === 'PAID' ? invTotalVal : Number((so as any)?.advanceReceived || 0));
              const dueAmt = viewInvoice.paymentStatus === 'PAID'
                ? 0
                : (invMeta.balanceAmount !== undefined ? Number(invMeta.balanceAmount) : Math.max(0, invTotalVal - paidAmt));

              return (
              <div className="space-y-1.5">
                {/* Top Title Bar above Outer Box */}
                <div className="grid grid-cols-3 items-center text-xs pb-0.5">
                  <div />
                  <div className="text-center font-bold text-base text-slate-950">Tax Invoice</div>
                  <div className="text-right font-semibold text-slate-800">{invoiceCopyType}</div>
                </div>

                {/* Single Outer Bordered Container */}
                <div className="border border-slate-900">
                  {/* Company Header + E-Invoice QR */}
                  <div className="grid grid-cols-12 p-2.5 border-b border-slate-900 items-start gap-2">
                    <div className="col-span-9 flex items-start gap-3">
                      <div className="pt-1 shrink-0">
                        <AeplLogo size="lg" />
                      </div>
                      <div className="text-[11px] leading-snug text-slate-900">
                        <h2 className="text-sm font-black text-slate-950">Aguatech Engineers Pvt. Ltd.</h2>
                        <p>
                          M. No.2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building,<br />
                          Wagholi, Pune, Maharashtra - 412207, India
                        </p>
                        <p><span className="font-semibold">GSTIN/UIN:</span> <span className="font-mono font-bold">27AAWCA1592J1Z2</span></p>
                        <p>State Name : Maharashtra, Code : 27</p>
                        <p>Contact : 7030914656 / 7030914657</p>
                        <p>E-Mail : aguatechengineers@gmail.com</p>
                      </div>
                    </div>
                    <div className="col-span-3 flex flex-col items-end text-right">
                      <span className="text-[11px] font-bold text-slate-900 mb-1">E-Invoice</span>
                      <div className="p-1 border border-slate-400 bg-white">
                        <QrCode className="w-16 h-16 text-slate-900" />
                      </div>
                    </div>
                  </div>

                  {/* Consignee/Buyer (Left 6 cols) + IRN & Invoice/Dispatch Meta (Right 6 cols) */}
                  <div className="grid grid-cols-12 text-[11px] border-b border-slate-900 divide-x divide-slate-900">
                    {/* Left Half */}
                    <div className="col-span-6 flex flex-col divide-y divide-slate-900">
                      <div className="p-2 space-y-1 flex-1">
                        <div className="text-slate-800 font-semibold">Consignee(Ship to)</div>
                        <div className="font-bold text-slate-950 text-xs">{custName}</div>
                        <div className="text-slate-900 whitespace-pre-line leading-snug">{shipAddr}</div>
                        <div className="grid grid-cols-12 pt-1">
                          <span className="col-span-4">GST Number :</span>
                          <span className="col-span-8 font-mono font-bold">{custGst}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-4">State :</span>
                          <span className="col-span-4">{gstStateName}</span>
                          <span className="col-span-4">Code : {gstStateCode}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-4">Contact Person :</span>
                          <span className="col-span-8">{contactPerson}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-4">Contact Number :</span>
                          <span className="col-span-8 font-mono">{contactPhone}</span>
                        </div>
                      </div>

                      <div className="p-2 space-y-1 flex-1">
                        <div className="text-slate-800 font-semibold">Buyer(Bill to)</div>
                        <div className="font-bold text-slate-950 text-xs">{custName}</div>
                        <div className="text-slate-900 whitespace-pre-line leading-snug">{billAddr}</div>
                        <div className="grid grid-cols-12 pt-1">
                          <span className="col-span-4">GST Number :</span>
                          <span className="col-span-8 font-mono font-bold">{custGst}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-4">State :</span>
                          <span className="col-span-4">{gstStateName}</span>
                          <span className="col-span-4">Code : {gstStateCode}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-4">Contact Person :</span>
                          <span className="col-span-8">{contactPerson}</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-4">Contact Number :</span>
                          <span className="col-span-8 font-mono">{contactPhone}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right Half */}
                    <div className="col-span-6 flex flex-col divide-y divide-slate-900">
                      <div className="p-2 text-[10px] space-y-0.5 font-mono">
                        <p className="break-all"><strong className="font-sans">IRN No.</strong> {irnStr || '—'}</p>
                        <div className="flex justify-between pt-0.5">
                          <span><strong className="font-sans">Ack No.:</strong> {ackStr || '—'}</span>
                          <span><strong className="font-sans">Ack Date:</strong> {ackDateStr || '—'}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-900">
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Invoice No.</div>
                          <div className="font-mono font-bold text-slate-950">{viewInvoice.invoiceNumber}</div>
                        </div>
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Date</div>
                          <div className="font-mono font-semibold text-slate-950">{invDateStr}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-900">
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">E-way Bill No.&amp; Date</div>
                          <div className="font-mono text-slate-900">{viewInvoice.eWayBillNumber || ''}{ewbDateStr ? ` / ${ewbDateStr}` : ''}</div>
                        </div>
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Terms of Payment</div>
                          <div className="text-slate-900 leading-tight">{paymentTermsStr}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-900">
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Reference No. &amp; Date (SO / Project)</div>
                          <div className="font-mono font-semibold text-slate-950">{refProjectNo}</div>
                        </div>
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Other References</div>
                          <div className="font-mono text-slate-900">{otherRefsStr}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-900">
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Buyer's Order No.</div>
                          <div className="font-mono font-bold text-slate-950">{so?.customerPoNumber || ''}</div>
                        </div>
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">PO Date</div>
                          <div className="font-mono text-slate-950">{poDateStr}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-900">
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Transporter Name</div>
                          <div className="text-slate-900">{viewInvoice.transporterName || ''}</div>
                        </div>
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Transporter ID</div>
                          <div className="font-mono text-slate-900">{transporterIdStr}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-900 flex-1">
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">LR No.</div>
                          <div className="font-mono text-slate-900">{viewInvoice.lrNumber || ''}</div>
                        </div>
                        <div className="p-1.5">
                          <div className="text-[10px] text-slate-600">Vehicle No.</div>
                          <div className="font-mono font-semibold text-slate-900">{viewInvoice.vehicleNumber || ''}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Items Table */}
                  <table className="w-full text-left text-[11px] border-b border-slate-900 border-collapse">
                    <thead className="bg-slate-50 text-slate-950 border-b border-slate-900 font-bold">
                      <tr>
                        <th className="p-1.5 border-r border-slate-900 w-10 text-center">SNo</th>
                        <th className="p-1.5 border-r border-slate-900">Description</th>
                        <th className="p-1.5 border-r border-slate-900 text-center w-20">HSN/SAC</th>
                        <th className="p-1.5 border-r border-slate-900 text-center w-16">Quantity</th>
                        <th className="p-1.5 border-r border-slate-900 text-center w-12">UOM</th>
                        <th className="p-1.5 border-r border-slate-900 text-right w-24">Rate</th>
                        <th className="p-1.5 text-right w-24">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {items.length > 0 ? (
                        items.map((it: any, idx: number) => {
                          const specs = parseItemSpecs(it.itemSpecsJson);
                          const modelCode = specs.modelCode || it.product?.itemCode || '';
                          const detected = detectPresetForProduct(it.description || '', modelCode);
                          const rawBullets = specs.technicalScope || it.product?.description || detected.defaultBullets || '';
                          const bullets = rawBullets.split('\n').map((l: string) => l.trim().replace(/^•\s*/, '')).filter(Boolean).slice(0, 4);
                          return (
                            <tr key={idx} className="align-top">
                              <td className="p-2 text-center border-r border-slate-900 font-bold">{idx + 1}</td>
                              <td className="p-2 border-r border-slate-900">
                                <div className="font-bold text-slate-950">
                                  {it.description}
                                </div>
                                {modelCode && <div className="text-[10.5px] font-mono text-slate-800">Model: {modelCode}</div>}
                                {bullets.length > 0 && (
                                  <div className="text-[10.5px] text-slate-800 mt-0.5 space-y-0.5">
                                    {bullets.map((b: string, bIdx: number) => (
                                      <p key={bIdx}>{b}</p>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="p-2 text-center border-r border-slate-900 font-mono">{it.hsnCode || detected.defaultHsn || '84281019'}</td>
                              <td className="p-2 text-center border-r border-slate-900 font-mono font-bold">{Number(it.quantity || 1).toFixed(2)}</td>
                              <td className="p-2 text-center border-r border-slate-900 font-mono">{specs.uom || 'NOS'}</td>
                              <td className="p-2 text-right border-r border-slate-900 font-mono">{Number(it.unitRate || 0).toFixed(2)}</td>
                              <td className="p-2 text-right font-mono font-semibold text-slate-950">{Number(it.taxableRate || 0).toFixed(2)}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr className="align-top">
                          <td className="p-2 text-center border-r border-slate-900 font-bold">1</td>
                          <td className="p-2 border-r border-slate-900">
                            <div className="font-bold text-slate-950">{fallbackDesc}</div>
                          </td>
                          <td className="p-2 text-center border-r border-slate-900 font-mono">84281019</td>
                          <td className="p-2 text-center border-r border-slate-900 font-mono font-bold">{fallbackQty.toFixed(2)}</td>
                          <td className="p-2 text-center border-r border-slate-900 font-mono">NOS</td>
                          <td className="p-2 text-right border-r border-slate-900 font-mono">{fallbackRate.toFixed(2)}</td>
                          <td className="p-2 text-right font-mono font-semibold text-slate-950">{Number(viewInvoice.taxableAmount || 0).toFixed(2)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  {/* Bank Details / Words (Left 6) + Tax Summary (Right 6) */}
                  <div className="grid grid-cols-12 text-[11px] border-b border-slate-900 divide-x divide-slate-900">
                    <div className="col-span-6 flex flex-col justify-between divide-y divide-slate-900">
                      <div className="p-2.5 space-y-0.5">
                        <p className="font-bold text-slate-950 underline">Company's Bank Details</p>
                        <div className="grid grid-cols-12 pt-0.5">
                          <span className="col-span-5 font-semibold">A/c Holder's Name :</span>
                          <span className="col-span-7 font-bold">Aguatech Engineers Pvt. Ltd.</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 font-semibold">Bank Name :</span>
                          <span className="col-span-7 font-bold">ICICI Bank Limited</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 font-semibold">A/c No. :</span>
                          <span className="col-span-7 font-mono font-bold">091505010175</span>
                        </div>
                        <div className="grid grid-cols-12">
                          <span className="col-span-5 font-semibold">Branch &amp; IFS Code :</span>
                          <span className="col-span-7 font-bold">Pune Vimannagar &amp; <span className="font-mono">ICIC0000915</span></span>
                        </div>
                      </div>
                      <div className="p-2.5">
                        <p className="text-slate-800">Amount Chargeable (in words):</p>
                        <p className="font-bold text-slate-950 mt-0.5">{numberToIndianWords(viewInvoice.grandTotal)}</p>
                      </div>
                      <div className="p-2 bg-slate-50/70 grid grid-cols-3 gap-2 text-[10.5px]">
                        <div>
                          <span className="text-slate-600 block">Payment Paid / Adv.</span>
                          <span className="font-mono font-bold text-emerald-800">₹ {paidAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 block">Balance Due</span>
                          <span className="font-mono font-bold text-rose-700">₹ {dueAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 block">Status</span>
                          <span className="font-bold text-slate-950">{viewInvoice.paymentStatus}</span>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-6 divide-y divide-slate-900">
                      <div className="grid grid-cols-12 p-1.5">
                        <span className="col-span-8 text-right font-bold pr-3">P &amp; F Charges</span>
                        <span className="col-span-4 text-right font-mono">{pfCharges.toFixed(2)}</span>
                      </div>
                      <div className="grid grid-cols-12 p-1.5">
                        <span className="col-span-8 text-right font-bold pr-3">Basic Amount</span>
                        <span className="col-span-4 text-right font-mono">{Number(viewInvoice.taxableAmount || 0).toFixed(2)}</span>
                      </div>
                      <div className="grid grid-cols-12 p-1.5">
                        <span className="col-span-8 text-right font-bold pr-3">Total Discount</span>
                        <span className="col-span-4 text-right font-mono">{discountAmt.toFixed(2)}</span>
                      </div>
                      <div className="grid grid-cols-12 p-1.5">
                        <span className="col-span-8 text-right font-bold pr-3">CGST Amount {cgstRatePct}</span>
                        <span className="col-span-4 text-right font-mono">{cgstVal.toFixed(2)}</span>
                      </div>
                      <div className="grid grid-cols-12 p-1.5">
                        <span className="col-span-8 text-right font-bold pr-3">SGST Amount {sgstRatePct}</span>
                        <span className="col-span-4 text-right font-mono">{sgstVal.toFixed(2)}</span>
                      </div>
                      <div className="grid grid-cols-12 p-1.5">
                        <span className="col-span-8 text-right font-bold pr-3">IGST Amount {igstRatePct}</span>
                        <span className="col-span-4 text-right font-mono">{igstVal.toFixed(2)}</span>
                      </div>
                      <div className="grid grid-cols-12 p-1.5 font-bold bg-slate-50 text-slate-950">
                        <span className="col-span-8 text-right pr-3">Gross Amount</span>
                        <span className="col-span-4 text-right font-mono">{Number(viewInvoice.grandTotal || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Declaration + Dual Signature Box */}
                  <div className="p-2 text-[10.5px] border-b border-slate-900">
                    <p className="font-bold underline">Declaration</p>
                    <p className="mt-0.5">We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</p>
                  </div>
                  <div className="grid grid-cols-2 text-xs min-h-[85px] p-2">
                    <div className="flex flex-col justify-between">
                      <p className="font-bold text-slate-950">Customer's Seal and Signature</p>
                    </div>
                    <div className="flex flex-col justify-between text-right">
                      <p className="font-bold text-slate-950">For Aguatech Engineers Pvt Ltd</p>
                      <p className="font-bold text-slate-950 pt-8">Authorized Signatory</p>
                    </div>
                  </div>
                </div>
              </div>
              );
            })()}

            {/* FORMAT 2: PROFORMA INVOICE (Unified Company Format) */}
            {invoiceFormat === 'PROFORMA_INVOICE' && (() => {
              const so = viewInvoice.salesOrder;
              let soMeta: Record<string, any> = {};
              if (so?.specialInstructions) {
                try { soMeta = JSON.parse(so.specialInstructions); } catch {}
              }
              const custName = so?.customerCompany || so?.customerName || '';
              const contactPerson = so?.customerName || '';
              const contactPhone = so?.customerPhone || '';
              const billAddr = viewInvoice.billingAddress || soMeta.billingAddress || so?.quotation?.customerAddress || '';
              const shipAddr = viewInvoice.shippingAddress || soMeta.shippingAddress || billAddr;
              const custGst = viewInvoice.customerGst || soMeta.customerGst || so?.quotation?.customerGst || '';
              const panNo = soMeta.panNo || (custGst.length === 15 ? custGst.slice(2, 12) : '');
              const piNum = soMeta.piNumber || (viewInvoice.invoiceNumber.startsWith('INV-') ? viewInvoice.invoiceNumber.replace('INV-', 'PI-') : viewInvoice.invoiceNumber.startsWith('AG/INV/') ? viewInvoice.invoiceNumber.replace('AG/INV/', 'AG/PI/') : viewInvoice.invoiceNumber);
              const invDateStr = new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB');
              const poDateStr = so?.customerPoDate ? new Date(so.customerPoDate).toLocaleDateString('en-GB') : invDateStr;
              const items = so?.quotation?.items || [];
              const advPercent = soMeta.advancePercent !== undefined ? Number(soMeta.advancePercent) : 50;
              const advAmt = Math.round(Number(viewInvoice.taxableAmount || 0) * (advPercent / 100));

              return (
              <div className="space-y-3">
                {/* Official Header */}
                <div className="flex items-start justify-between gap-6 pb-2">
                  <div className="pt-1 shrink-0">
                    <AeplLogo size="lg" />
                  </div>
                  <div className="text-left text-[11px] leading-snug max-w-[430px]">
                    <h2 className="text-base font-black text-slate-950 tracking-tight">Aguatech Engineers Pvt Ltd</h2>
                    <p className="text-slate-800">
                      Register Office &amp; Works - M. No.2/2109, Sarmane Wasti,<br />
                      Near Rohan Abhilasha Building, Wagholi-412207
                    </p>
                    <p className="text-slate-800">Phone: +91-7030914655 / 7030914656</p>
                    <p className="text-slate-800">E-Mail : aguatechengineers@gmail.com</p>
                    <p className="font-bold text-slate-900">
                      GST No: <span className="font-mono">27AAWCA1592J1Z2</span> , PAN No : <span className="font-mono">AAWCA1592J</span>
                    </p>
                  </div>
                </div>

                <div className="border border-slate-900">
                  <div className="text-center font-black tracking-widest text-sm bg-[#b7e188] text-slate-950 py-1.5 uppercase border-b border-slate-900">
                    PROFORMA INVOICE
                  </div>

                  {/* 3-Column Bill To / Ship To / PI & PO Grid */}
                  <div className="grid grid-cols-12 text-[11px] border-b border-slate-900 divide-x divide-slate-900">
                    <div className="col-span-4 p-2.5 flex flex-col justify-between space-y-1.5">
                      <div>
                        <div className="font-semibold text-slate-800">Bill To,</div>
                        <div className="font-bold text-slate-950 text-xs">{custName}</div>
                        <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-snug">{billAddr}</div>
                      </div>
                      <div className="space-y-0.5 pt-1">
                        <p><span className="font-bold text-slate-900">Customer GST No :</span> <span className="font-mono">{custGst}</span></p>
                        <p><span className="font-bold text-slate-900">PAN No :</span> <span className="font-mono">{panNo}</span></p>
                        <p><span className="font-bold text-slate-900">Contact Person :</span> {contactPerson}</p>
                        <p><span className="font-bold text-slate-900">Contact Number :</span> <span className="font-mono">{contactPhone}</span></p>
                      </div>
                    </div>

                    <div className="col-span-4 p-2.5 flex flex-col justify-between space-y-1.5">
                      <div>
                        <div className="font-semibold text-slate-800">Ship To,</div>
                        <div className="font-bold text-slate-950 text-xs">{custName}</div>
                        <div className="text-slate-800 whitespace-pre-line mt-0.5 leading-snug">{shipAddr}</div>
                      </div>
                      <div className="space-y-0.5 pt-1">
                        <p><span className="font-bold text-slate-900">Customer GST No :</span> <span className="font-mono">{custGst}</span></p>
                        <p><span className="font-bold text-slate-900">PAN No :</span> <span className="font-mono">{panNo}</span></p>
                        <p><span className="font-bold text-slate-900">Contact Person :</span> {contactPerson}</p>
                        <p><span className="font-bold text-slate-900">Contact Number :</span> <span className="font-mono">{contactPhone}</span></p>
                      </div>
                    </div>

                    <div className="col-span-4 flex flex-col divide-y divide-slate-900">
                      <div className="p-2.5 space-y-2 flex-1">
                        <p><span className="font-bold text-slate-900">PI No :</span> <span className="font-mono font-bold">{piNum}</span></p>
                        <p><span className="font-bold text-slate-900">Date :</span> <span className="font-mono">{invDateStr}</span></p>
                      </div>
                      <div className="p-2.5 space-y-2 flex-1">
                        <p><span className="font-bold text-slate-900">PO No :</span> <span className="font-mono font-bold">{so?.customerPoNumber || ''}</span></p>
                        <p><span className="font-bold text-slate-900">Date :</span> <span className="font-mono">{poDateStr}</span></p>
                      </div>
                    </div>
                  </div>

                  {/* Items & Integrated Totals */}
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-[#b7e188] text-slate-950 border-b border-slate-900 font-bold">
                      <tr>
                        <th className="p-1.5 border-r border-slate-900">Item Type/Name</th>
                        <th className="p-1.5 border-r border-slate-900 text-center w-24">Model No</th>
                        <th className="p-1.5 border-r border-slate-900 text-center w-20">HSN Code</th>
                        <th className="p-1.5 border-r border-slate-900 text-center w-16">Qty</th>
                        <th className="p-1.5 border-r border-slate-900 text-right w-24">Unit Price (Rs)</th>
                        <th className="p-1.5 text-right w-28">Total Value (Rs)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {items.length > 0 ? items.map((it: any, idx: number) => {
                        const specs = parseItemSpecs(it.itemSpecsJson);
                        const modelCode = specs.modelCode || it.product?.itemCode || '';
                        const detected = detectPresetForProduct(it.description || '', modelCode);
                        const rawBullets = specs.technicalScope || it.product?.description || detected.defaultBullets || '';
                        const bullets = rawBullets.split('\n').map((l: string) => l.trim().replace(/^•\s*/, '')).filter(Boolean).slice(0, 4);
                        return (
                          <tr key={idx} className="align-top">
                            <td className="p-2 border-r border-slate-900">
                              {modelCode && <div className="font-bold text-slate-950">{modelCode}</div>}
                              <div className="font-semibold text-slate-900">{it.description}</div>
                              {bullets.length > 0 && (
                                <div className="text-[10.5px] text-slate-800 mt-0.5 space-y-0.5">
                                  {bullets.map((b: string, bIdx: number) => <p key={bIdx}>{b}</p>)}
                                </div>
                              )}
                            </td>
                            <td className="p-2 border-r border-slate-900 text-center font-bold">{modelCode}</td>
                            <td className="p-2 border-r border-slate-900 text-center font-mono">{it.hsnCode || detected.defaultHsn || '84281019'}</td>
                            <td className="p-2 border-r border-slate-900 text-center font-mono font-bold">{Number(it.quantity || 1).toFixed(3)}</td>
                            <td className="p-2 border-r border-slate-900 text-right font-mono">{Number(it.unitRate || 0).toFixed(2)}</td>
                            <td className="p-2 text-right font-mono font-semibold">{Number(it.taxableRate || 0).toFixed(2)}</td>
                          </tr>
                        );
                      }) : (
                        <tr className="align-top">
                          <td className="p-2 border-r border-slate-900 font-bold">Industrial Material Handling Equipment</td>
                          <td className="p-2 border-r border-slate-900 text-center font-mono">AEPL-STD</td>
                          <td className="p-2 border-r border-slate-900 text-center font-mono">84281019</td>
                          <td className="p-2 border-r border-slate-900 text-center font-mono font-bold">1.000</td>
                          <td className="p-2 border-r border-slate-900 text-right font-mono">{Number(viewInvoice.taxableAmount || 0).toFixed(2)}</td>
                          <td className="p-2 text-right font-mono font-semibold">{Number(viewInvoice.taxableAmount || 0).toFixed(2)}</td>
                        </tr>
                      )}
                      <tr>
                        <td colSpan={4} rowSpan={6} className="border-r border-slate-900 bg-white"></td>
                        <td className="p-1.5 border-r border-slate-900 font-bold text-right">Sub Total(Rs)</td>
                        <td className="p-1.5 text-right font-mono font-semibold">{Number(viewInvoice.taxableAmount || 0).toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-900 font-bold text-right">CGST {viewInvoice.cgstAmount > 0 ? '9.00' : '0.00'}</td>
                        <td className="p-1.5 text-right font-mono">{Number(viewInvoice.cgstAmount || 0).toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-900 font-bold text-right">SGST {viewInvoice.sgstAmount > 0 ? '9.00' : '0.00'}</td>
                        <td className="p-1.5 text-right font-mono">{Number(viewInvoice.sgstAmount || 0).toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-900 font-bold text-right">IGST {viewInvoice.igstAmount > 0 ? '18.00' : '0.00'}</td>
                        <td className="p-1.5 text-right font-mono">{Number(viewInvoice.igstAmount || 0).toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-900 font-bold text-right">ROUND OFF/ADJ</td>
                        <td className="p-1.5 text-right font-mono">0.00</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-900 font-bold text-right">Grand Total:</td>
                        <td className="p-1.5 text-right font-mono font-bold text-slate-950">{Number(viewInvoice.grandTotal || 0).toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td colSpan={4} rowSpan={2} className="p-2 border-r border-slate-900 bg-yellow-300 text-slate-950">
                          <span className="font-bold">ADVANCE PAYMENT : </span>
                          <span className="font-mono font-black ml-2">{advAmt.toFixed(2)}</span>
                          <span className="font-semibold ml-2">({advPercent}% advance)</span>
                        </td>
                        <td className="p-1.5 border-r border-slate-900 font-bold">FREIGHT:</td>
                        <td className="p-1.5 text-right">{soMeta.termsFreight || 'Included'}</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-900 font-bold">INSURANCE:</td>
                        <td className="p-1.5 text-right">{soMeta.termsInsurance || 'Included'}</td>
                      </tr>
                      <tr>
                        <td colSpan={4} className="p-1.5 border-r border-slate-900 bg-yellow-300 text-slate-950">
                          <span className="font-bold">PAYMENT TERMS : </span>
                          <span>{so?.paymentTerms || 'As Agreed'}</span>
                        </td>
                        <td colSpan={2} className="p-1.5 bg-yellow-300 text-slate-950 font-bold">
                          <span>ADVANCE RECEIVED(Rs) : </span>
                          <span className="font-mono ml-1">{Number(so?.advanceReceived || 0) > 0 ? Number(so?.advanceReceived).toFixed(2) : ''}</span>
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={6} className="p-2 bg-yellow-300 text-slate-950">
                          <span className="font-bold">TOTAL (INR) in words : </span>
                          <span className="font-semibold ml-2">{numberToIndianWords(advAmt)}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="border border-slate-900 divide-y divide-slate-900 text-[11px]">
                  <div className="p-2 font-bold text-slate-950">
                    <span className="underline">NOTE:</span> You can deposit the above amount in our Current Account with ICICI Bank, Vimannagar Branch, Account No. 091505010175 and IFSC Code ICIC0000915. Please email the Bank Advice copy immediately.
                  </div>
                  <div className="p-2 space-y-1.5 text-slate-950">
                    <p><strong className="text-red-700">Note :</strong></p>
                    <p><strong className="text-red-700">Delivery :</strong> {so?.deliveryTerms || ''}</p>
                    <p className="font-bold">Interest will be charged at prevailing rate charges by our bankers if invoice is not paid on the agreed due date.</p>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-900 min-h-[100px]">
                    <div className="p-2.5" />
                    <div className="p-2.5 flex flex-col justify-between text-center">
                      <p className="font-bold text-blue-700">For, Aguatech Engineers Pvt Ltd</p>
                      <p className="font-bold text-slate-950 pt-10">(Authorised Signatory)</p>
                    </div>
                  </div>
                </div>
              </div>
              );
            })()}
            </div>
          </div>
        </div>
      )}

      {/* Official Delivery Challan Printable Preview Modal */}
      {viewChallan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            <div className="flex items-start justify-between border-b pb-4 print:hidden">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">DELIVERY CHALLAN</h1>
                <p className="text-xs text-slate-600">(Issued under Rule 55 of CGST Rules, 2017 for Transportation of Capital Goods)</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShareForChallan(viewChallan)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  title="Share Delivery Challan via WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>WhatsApp</span>
                </button>
                <button onClick={() => setViewChallan(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* WRAPPER FOR ISOLATED PRINTING */}
            <div id="challan-printable-document" className="space-y-6">
              <div className="border-b pb-3 text-center">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">DELIVERY CHALLAN</h1>
                <p className="text-xs text-slate-600">(Issued under Rule 55 of CGST Rules, 2017 for Transportation of Capital Goods)</p>
              </div>
              {/* Consignor and Consignee */}
            <div className="grid grid-cols-2 gap-6 text-xs border-b pb-6">
              <div className="flex items-start gap-3">
                <AeplLogo size="md" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900">CONSIGNOR (DISPATCH FROM):</h3>
                  <p className="text-slate-900 font-bold mt-1">AGUATECH ENGINEERS PVT. LTD.</p>
                  <p className="text-slate-600">M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune – 412207</p>
                  <p><strong>GSTIN:</strong> 27AAWCA1592J1Z2</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border">
                <div className="flex justify-between font-bold">
                  <span>Challan No: {viewChallan.challanNumber}</span>
                  <span>Date: {new Date(viewChallan.challanDate).toLocaleDateString()}</span>
                </div>
                <div className="mt-2 text-slate-700">
                  {((viewChallan as any).salesOrder?.projectNumber || (viewChallan as any).salesOrder?.orderNumber) && (
                    <p>
                      <strong>SO / Project No.:</strong>{' '}
                      {(viewChallan as any).salesOrder?.projectNumber || (viewChallan as any).salesOrder?.orderNumber}
                    </p>
                  )}
                  <p><strong>Transporter:</strong> {viewChallan.transporterName}</p>
                  <p><strong>Vehicle No:</strong> {viewChallan.vehicleNumber}</p>
                  <p><strong>Driver Contact:</strong> {viewChallan.driverPhone}</p>
                  <p><strong>E-Way Bill:</strong> {viewChallan.eWayBillNumber || '281098451290'}</p>
                </div>
              </div>
            </div>

            {/* Machinery Dispatched */}
            <table className="w-full text-left text-xs border">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="p-2.5">Item Description</th>
                  <th className="p-2.5">HSN Code</th>
                  <th className="p-2.5 text-center">Quantity</th>
                  <th className="p-2.5">Condition</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2.5 font-bold">{viewChallan.itemsSummary || 'Electric Stacker 1.5T'}</td>
                  <td className="p-2.5 font-mono">8427</td>
                  <td className="p-2.5 text-center font-bold">1 Unit</td>
                  <td className="p-2.5 text-emerald-600 font-bold">Brand New Factory Manufactured (Passed QC)</td>
                </tr>
              </tbody>
            </table>

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-4 pt-12 text-[11px] text-center border-t text-slate-700">
              <div>
                <div className="h-10 border-b border-dashed w-32 mx-auto" />
                <p className="mt-1 font-bold">Driver / Carrier Signature</p>
              </div>
              <div>
                <div className="h-10 border-b border-dashed w-32 mx-auto" />
                <p className="mt-1 font-bold">Security Gate Pass Out</p>
              </div>
              <div>
                <div className="h-10 border-b border-dashed w-32 mx-auto" />
                <p className="mt-1 font-bold">For AGUATECH ENGINEERS</p>
              </div>
            </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t print:hidden">
              <button
                type="button"
                onClick={() => handleOpenWhatsAppShareForChallan(viewChallan)}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow"
                title="Share Delivery Challan via WhatsApp"
              >
                <WhatsAppIcon className="w-4 h-4 text-white" />
                <span>Share on WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => printIsolatedElement('challan-printable-document', `Delivery_Challan_${viewChallan.challanNumber}`)}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow"
              >
                <Printer className="w-4 h-4" />
                <span>Print Delivery Challan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Stage Approval Action Modal */}
      {approvalActionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                  <span>
                    {approvalActionModal.action === 'SUBMIT' && 'Submit Quotation for Approval'}
                    {approvalActionModal.action === 'APPROVE_MANAGER' && 'Stage 1: Sales Manager Approval'}
                    {approvalActionModal.action === 'APPROVE_MANAGEMENT' && 'Stage 2: Final Management Sign-off'}
                    {approvalActionModal.action === 'REJECT' && 'Return Quotation for Revisions'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Quotation: <span className="font-mono font-bold text-purple-300">{approvalActionModal.quote.quotationNumber}</span> ({approvalActionModal.quote.customerCompany || approvalActionModal.quote.customerName})
                </p>
              </div>
              <button onClick={() => setApprovalActionModal(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-2">
              <p>
                {approvalActionModal.action === 'SUBMIT' && 'This will submit the quotation for Stage 1 Sales Manager review. The quotation will remain locked as a draft proposal until fully approved.'}
                {approvalActionModal.action === 'APPROVE_MANAGER' && 'As Sales Manager, confirm you have vetted the engineering specifications, item rates, and delivery feasibility before passing to Management.'}
                {approvalActionModal.action === 'APPROVE_MANAGEMENT' && 'As Management / MD, grant final commercial authorization. Once approved, the salesperson is authorized to dispatch this proposal to the customer.'}
                {approvalActionModal.action === 'REJECT' && 'Enter your feedback/correction points. The quotation will return to editable Draft state for the salesperson to revise.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {approvalActionModal.action === 'REJECT' ? 'Mandatory Revision Feedback:' : 'Review Notes / Remarks (Optional):'}
              </label>
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder={approvalActionModal.action === 'REJECT' ? 'Specify required modifications...' : 'e.g. Technical specs verified, pricing approved.'}
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setApprovalActionModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteApproval}
                disabled={approvalActionModal.action === 'REJECT' && !approvalNotes.trim()}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow disabled:opacity-50 ${
                  approvalActionModal.action === 'REJECT'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : approvalActionModal.action === 'APPROVE_MANAGEMENT'
                    ? 'bg-purple-600 hover:bg-purple-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {approvalActionModal.action === 'SUBMIT' && 'Submit for Review'}
                {approvalActionModal.action === 'APPROVE_MANAGER' && 'Confirm Stage 1 Approval'}
                {approvalActionModal.action === 'APPROVE_MANAGEMENT' && 'Grant Final Approval'}
                {approvalActionModal.action === 'REJECT' && 'Return to Draft'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void / Delete Sales Order Modal */}
      {deletingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                  <span>Void / Delete Sales Order</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Order: <span className="font-mono font-bold text-blue-300">{deletingOrder.orderNumber}</span>
                </p>
              </div>
              <button onClick={() => setDeletingOrder(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              This will remove the sales order and any linked invoices/challans. The underlying quotation will be safely restored so you can re-test or re-issue cleanly.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Reason for Deletion / Cancellation:</label>
              <select
                value={orderDeleteReason}
                onChange={(e) => setOrderDeleteReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs mb-2"
              >
                <option value="Internal testing / Voided order">Internal testing / Test cleanup</option>
                <option value="Wrongly created by mistake">Wrongly created by mistake</option>
                <option value="Customer cancelled purchase order">Customer cancelled purchase order</option>
                <option value="Commercial terms revised by client">Commercial terms revised by client</option>
                <option value="Other">Other reason</option>
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDeleteOrder}
                disabled={isDeletingOrder}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow disabled:opacity-50 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeletingOrder ? 'Voiding...' : 'Confirm Void / Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch Approved / Revised Proposal to Customer Modal */}
      {dispatchingQuote && (() => {
        const dispatchSpecsMeta = parseQuoteSpecsMeta(dispatchingQuote);
        const latestRev = dispatchSpecsMeta.latestRevision;
        const isRevisedModal = Boolean(
          dispatchSpecsMeta.isRevisedAfterSend ||
          dispatchSpecsMeta.revisionCode ||
          /-R\d+$/i.test(dispatchingQuote.quotationNumber)
        );
        const modalRevCode = dispatchSpecsMeta.revisionCode || (dispatchingQuote.quotationNumber.match(/-(R\d+)$/i)?.[1]?.toUpperCase() || 'R1');

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans my-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                  <Send className={`w-5 h-5 ${isRevisedModal ? 'text-amber-400' : 'text-cyan-400'}`} />
                  <span>{isRevisedModal ? `Dispatch Revised Negotiated Quotation (${modalRevCode})` : 'Dispatch Proposal to Customer'}</span>
                  {isRevisedModal && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      NEGOTIATED REVISION {modalRevCode}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Quotation: <span className="font-mono font-bold text-cyan-300">{dispatchingQuote.quotationNumber}</span> | Client: <span className="text-white font-semibold">{dispatchingQuote.customerCompany || dispatchingQuote.customerName}</span>
                </p>
              </div>
              <button onClick={() => setDispatchingQuote(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Negotiated Revision Diff Banner */}
            {isRevisedModal && latestRev && (
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-amber-300">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Revision Summary: {latestRev.previousQuotationNumber} → {latestRev.newQuotationNumber || dispatchingQuote.quotationNumber}</span>
                  </div>
                  <div className="font-mono text-[11px] text-amber-200">
                    ₹{Number(latestRev.previousGrandTotal || 0).toLocaleString('en-IN')} → <strong className="text-emerald-300">₹{Number(latestRev.newGrandTotal || dispatchingQuote.grandTotal).toLocaleString('en-IN')}</strong>
                  </div>
                </div>
                {latestRev.editReason && (
                  <div className="text-[11px] text-slate-300">
                    <strong className="text-amber-300">Negotiation Note:</strong> {latestRev.editReason}
                  </div>
                )}
                {Array.isArray(latestRev.changes) && latestRev.changes.length > 0 && (
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-300">
                    {latestRev.changes.slice(0, 4).map((ch: string, i: number) => (
                      <li key={i}>{ch}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Choose Format to Dispatch */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                1. Specify Document Format for Customer Dispatch:
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDispatchFormat('STANDARD')}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    dispatchFormat === 'STANDARD'
                      ? 'bg-blue-950/60 border-blue-500 shadow-md ring-1 ring-blue-500'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-blue-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4" />
                      Format 1: Standard Commercial
                    </span>
                    {dispatchFormat === 'STANDARD' && <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded font-mono font-bold">SELECTED</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                    Emerson style: Schedule of equipment, bullet-point technical scope, HSN codes, and commercial terms. Best for standard machinery.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDispatchFormat('TECHNO_COMMERCIAL')}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    dispatchFormat === 'TECHNO_COMMERCIAL'
                      ? 'bg-purple-950/60 border-purple-500 shadow-md ring-1 ring-purple-500'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-purple-300 flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4" />
                      Format 2: Techno-Commercial Offer
                    </span>
                    {dispatchFormat === 'TECHNO_COMMERCIAL' && <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-mono font-bold">SELECTED</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                    Pleiad & NLMK style: Full Sections A–G engineering matrix (Hoisting, Cross Travel, Structure, Electricals). Best for heavy or customized equipment.
                  </p>
                </button>
              </div>
            </div>

            {/* Live Google SMTP vs Safe Testing Switch */}
            {deliverySettings?.isLiveEmailEnabled ? (
              <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>⚡ LIVE GOOGLE SMTP DELIVERY ACTIVE</span>
                  </div>
                  <p className="text-[11px] text-emerald-300/80">
                    Clicking dispatch will send a real, live customer email directly to <strong>{dispatchRecipientEmail || 'customer'}</strong> via Google SMTP.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleLiveEmail(false)}
                  disabled={isTogglingLiveEmail}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[10px] font-bold shrink-0 shadow"
                >
                  {isTogglingLiveEmail ? 'Switching...' : '🛡️ Switch to Safe Mode'}
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-500/60 text-amber-200 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-amber-300">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>🛡️ SAFE TESTING MODE (SIMULATED) ACTIVE</span>
                  </div>
                  <p className="text-[11px] text-amber-300/80">
                    Outbound customer emails are simulated and safely logged in CRM without emailing actual clients (protects mailbox during testing).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleLiveEmail(true)}
                  disabled={isTogglingLiveEmail}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shrink-0 shadow transition-all"
                >
                  {isTogglingLiveEmail ? 'Switching...' : '⚡ Turn ON Live Outbound'}
                </button>
              </div>
            )}

            {/* Recipient Details & Subject */}
            <div className="space-y-3 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
              {/* Sending Mailbox Selector (Option B) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">From (Sending Email Account):</label>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-bold">
                    {dispatchSenderUserId === 'INFO_FALLBACK' ? 'Central Workspace Fallback' : 'Personal Option B Mailbox'}
                  </span>
                </div>
                <select
                  value={dispatchSenderUserId}
                  onChange={(e) => setDispatchSenderUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-200 text-xs font-mono focus:border-cyan-400 focus:outline-none"
                >
                  {connectedSenderUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} &lt;{u.email}&gt; (Direct App Password Connected)
                    </option>
                  ))}
                  <option value="INFO_FALLBACK">
                    Aguatech Engineers &lt;info@aguatech.in&gt; (Central Fallback)
                  </option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Customer will receive this email from{' '}
                  <strong className="text-cyan-300">
                    {connectedSenderUsers.find((u) => u.id === dispatchSenderUserId)?.email || 'info@aguatech.in'}
                  </strong>
                  . `info@aguatech.in` remains in CC for full CRM &amp; management visibility.
                </p>
              </div>

              {/* Target Plant / Works Selector (connects shared emails to specific plant) */}
              {(() => {
                const dispatchCust = resolveCustomerRecord(
                  dispatchingQuote.customerId,
                  dispatchingQuote.customerCompany || dispatchingQuote.customerName,
                  dispatchingQuote.customer
                );
                const { plants, matchedPlant, selectedPlantEmails, otherPlantEmails } = getPlantEmailSuggestions(
                  dispatchCust,
                  dispatchPlantId,
                  dispatchPlantName
                );
                const isNewPlantMode = dispatchPlantId === '__NEW__';
                const qLead = (dispatchingQuote as any).lead;

                return (
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-cyan-500/25 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Connected Customer Plant / Unit (Emails Auto-Saved Per Plant)</span>
                      </label>
                      <span className="text-[10px] text-slate-400">
                        {plants.length > 0 ? `${plants.length} plant(s) registered` : 'First plant will be saved on send'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={isNewPlantMode ? '__NEW__' : (dispatchPlantId || '')}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__NEW__') {
                            setDispatchPlantId('__NEW__');
                            setDispatchPlantName('');
                          } else if (!val) {
                            setDispatchPlantId('');
                            setDispatchPlantName('');
                          } else {
                            const pl = plants.find((p) => p.id === val);
                            setDispatchPlantId(val);
                            setDispatchPlantName(pl?.plantName || '');
                            const pEmails = splitEmailTokens(pl?.plantEmails);
                            if (pEmails.length > 0 && window.confirm(`Load ${pEmails.length} saved email(s) for Plant "${pl?.plantName}" into To field?`)) {
                              setDispatchRecipientEmail(pEmails.join(', '));
                            }
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-cyan-500 focus:outline-none"
                      >
                        <option value="">-- Select Plant / Works (Auto: Primary) --</option>
                        {plants.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.plantName} ({p.city || 'Works'}) — {splitEmailTokens(p.plantEmails).length} email(s)
                          </option>
                        ))}
                        <option value="__NEW__">+ Add New Plant / Unit Name...</option>
                      </select>

                      {(isNewPlantMode || (!dispatchPlantId && plants.length === 0)) && (
                        <input
                          type="text"
                          value={dispatchPlantName}
                          onChange={(e) => setDispatchPlantName(e.target.value)}
                          placeholder="Plant Name (e.g. Chakan Plant, Pimpri Works)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/40 text-xs text-cyan-200 focus:outline-none"
                        />
                      )}
                    </div>

                    {/* Clickable saved email chips for the selected plant */}
                    {(selectedPlantEmails.length > 0 || otherPlantEmails.length > 0 || qLead?.email) && (
                      <div className="space-y-1.5 pt-1">
                        {selectedPlantEmails.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] text-emerald-300 font-semibold">
                              🏭 {matchedPlant?.plantName || dispatchPlantName || 'Selected Plant'} emails:
                            </span>
                            {selectedPlantEmails.map((item) => {
                              const active = splitEmailTokens(dispatchRecipientEmail).some(
                                (e) => e.toLowerCase() === item.email.toLowerCase()
                              );
                              return (
                                <button
                                  key={`sel-${item.email}`}
                                  type="button"
                                  onClick={() => {
                                    const next = active
                                      ? splitEmailTokens(dispatchRecipientEmail)
                                          .filter((e) => e.toLowerCase() !== item.email.toLowerCase())
                                          .join(', ')
                                      : appendEmailToken(dispatchRecipientEmail, item.email);
                                    setDispatchRecipientEmail(next);
                                  }}
                                  className={`text-[10px] px-2 py-0.5 rounded border font-mono transition-colors ${
                                    active
                                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60 font-semibold'
                                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700'
                                  }`}
                                >
                                  {active ? '✓' : '+'} {item.email}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {(otherPlantEmails.length > 0 || (qLead?.email && !splitEmailTokens(dispatchRecipientEmail).some(e => e.toLowerCase() === qLead.email.toLowerCase()))) && (
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] text-slate-400">Other saved contacts:</span>
                            {qLead?.email && (
                              <button
                                type="button"
                                onClick={() => setDispatchRecipientEmail(appendEmailToken(dispatchRecipientEmail, qLead.email.trim()))}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-cyan-300 border border-slate-700 font-mono"
                              >
                                + Lead: {qLead.email.trim()}
                              </button>
                            )}
                            {otherPlantEmails.map((item) => {
                              const active = splitEmailTokens(dispatchRecipientEmail).some(
                                (e) => e.toLowerCase() === item.email.toLowerCase()
                              );
                              return (
                                <button
                                  key={`oth-${item.plantName}-${item.email}`}
                                  type="button"
                                  onClick={() => {
                                    const next = active
                                      ? splitEmailTokens(dispatchRecipientEmail)
                                          .filter((e) => e.toLowerCase() !== item.email.toLowerCase())
                                          .join(', ')
                                      : appendEmailToken(dispatchRecipientEmail, item.email);
                                    setDispatchRecipientEmail(next);
                                  }}
                                  className={`text-[10px] px-1.5 py-0.5 rounded border font-mono transition-colors ${
                                    active
                                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                                      : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  {active ? '✓' : '+'} {item.email} [{item.plantName}]
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">To (Customer Email):</label>
                    <span className="text-[10px] text-slate-400">Multiple emails allowed (, or ;)</span>
                  </div>
                  <input
                    type="text"
                    value={dispatchRecipientEmail}
                    onChange={(e) => setDispatchRecipientEmail(e.target.value)}
                    placeholder="customer@domain.com, purchase@client.com"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500 focus:outline-none"
                  />
                  <p className="text-[10px] text-emerald-300/80 mt-1">
                    Any additional customer emails entered here are automatically saved &amp; linked to the selected Plant above.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">CC Email (Internal / Records):</label>
                    <span className="text-[10px] text-slate-400">Click pills below to add/remove</span>
                  </div>
                  <input
                    type="text"
                    value={dispatchCcEmail}
                    onChange={(e) => setDispatchCcEmail(e.target.value)}
                    placeholder="marketing@aguatech.in, sales@aguatech.in"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500 focus:outline-none"
                  />
                  {/* 1-Click Interactive Team Badges to Toggle in CC */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {(() => {
                      const assignedSales = resolveQuotationSalesEmail(dispatchingQuote);
                      const presets: Array<{ label: string; email: string; isAssigned?: boolean }> = [];

                      if (assignedSales?.email) {
                        presets.push({
                          label: `👤 ${assignedSales.name}`,
                          email: assignedSales.email,
                          isAssigned: true
                        });
                      }

                      presets.push({ label: '🏢 marketing', email: 'marketing@aguatech.in' });
                      presets.push({ label: '💼 accounts', email: 'accounts@aguatech.in' });
                      presets.push({ label: '📬 info', email: 'info@aguatech.in' });

                      // Add other active sales colleagues
                      staffMembers.forEach((sm) => {
                        if (!sm.email) return;
                        const em = sm.email.trim().toLowerCase();
                        if (presets.some(p => p.email.toLowerCase() === em)) return;
                        if (sm.role === 'SALES' || sm.role === 'MANAGER' || sm.role === 'ADMIN' || em.includes('yogiraj') || em.includes('pratiksha') || em.includes('gajanan')) {
                          presets.push({ label: `👤 ${sm.name.split(' ')[0]}`, email: em });
                        }
                      });

                      const toggleCc = (emailToToggle: string) => {
                        const list = dispatchCcEmail.split(/[;,]+/).map(s => s.trim()).filter(Boolean);
                        const idx = list.findIndex(e => e.toLowerCase() === emailToToggle.toLowerCase());
                        if (idx >= 0) {
                          list.splice(idx, 1);
                        } else {
                          list.push(emailToToggle);
                        }
                        setDispatchCcEmail(list.join(', '));
                      };

                      return presets.map((p) => {
                        const isIncluded = dispatchCcEmail.toLowerCase().includes(p.email.toLowerCase());
                        return (
                          <button
                            key={p.email}
                            type="button"
                            onClick={() => toggleCc(p.email)}
                            title={`${isIncluded ? 'Remove from' : 'Add to'} CC: ${p.email}`}
                            className={`text-[10px] px-2 py-0.5 rounded font-mono transition-all flex items-center gap-1 border ${
                              isIncluded
                                ? 'bg-cyan-950 text-cyan-300 border-cyan-500/60 font-semibold shadow-sm shadow-cyan-900/30'
                                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 border-slate-700/80 hover:text-slate-200'
                            }`}
                          >
                            <span>{p.label}</span>
                            <span className={`text-[9px] ${isIncluded ? 'text-cyan-400 font-bold' : 'text-slate-500'}`}>
                              {isIncluded ? '✓' : '+'}
                            </span>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-300">Email Subject:</label>
                  {dispatchThreadInfo.hasExistingThread ? (
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                        dispatchStartNewThread
                          ? 'bg-amber-950/50 text-amber-300 border-amber-600/50'
                          : 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                      }`}>
                        {dispatchStartNewThread
                          ? '🆕 Starting Brand New Email Thread'
                          : `🔗 Chained to Existing Email Thread (${dispatchThreadInfo.referencesCount || 1} msg)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !dispatchStartNewThread;
                          setDispatchStartNewThread(next);
                          if (next && dispatchingQuote) {
                            const isRev = /-R\d+$/i.test(dispatchingQuote.quotationNumber);
                            setDispatchSubject(
                              isRev
                                ? `Revised Quotation ${dispatchingQuote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`
                                : `Quotation ${dispatchingQuote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`
                            );
                          } else if (!next && dispatchThreadInfo.rootSubject) {
                            setDispatchSubject(`Re: ${dispatchThreadInfo.rootSubject}`);
                          }
                        }}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 font-medium transition-colors"
                      >
                        {dispatchStartNewThread ? '🔗 Reconnect to Thread' : 'Start Fresh Thread'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400">
                      📧 First email in cycle — locks thread subject for future R1/R2 revisions
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={dispatchSubject}
                  onChange={(e) => setDispatchSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:border-cyan-500 focus:outline-none"
                />
                {dispatchThreadInfo.hasExistingThread && !dispatchStartNewThread && (
                  <p className="text-[10px] text-emerald-400/90 mt-1">
                    Keeping this subject + reply headers keeps 1st quote, customer replies, and R1/R2 revisions inside one unbroken Gmail conversation.
                  </p>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <span>Cover Note &amp; Proposal Body (Editable — wrapped in Aguatech Executive Email Format):</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {dispatchCoverNote.trim().length} chars
                  </span>
                </div>
                {/* One-click Editable Scenario Presets */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <button
                    type="button"
                    onClick={() => setDispatchCoverNote(buildDispatchCoverPreset(dispatchingQuote, 'POST_PHONE'))}
                    className="px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 text-[10px] font-semibold transition-colors"
                  >
                    🤝 Post-Phone Negotiation
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchCoverNote(buildDispatchCoverPreset(dispatchingQuote, 'SPECIAL_PRICE'))}
                    className="px-2 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/35 text-[10px] font-semibold transition-colors"
                  >
                    💰 Special Negotiated Price
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchCoverNote(buildDispatchCoverPreset(dispatchingQuote, 'SPECS_AMC'))}
                    className="px-2 py-1 rounded-md bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-500/35 text-[10px] font-semibold transition-colors"
                  >
                    🔧 Revised Specs + AMC Included
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchCoverNote(buildDispatchCoverPreset(dispatchingQuote, 'FOLLOWUP'))}
                    className="px-2 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 text-[10px] font-semibold transition-colors"
                  >
                    📩 Polite Follow-Up
                  </button>
                </div>
                <textarea
                  rows={9}
                  value={dispatchCoverNote}
                  onChange={(e) => setDispatchCoverNote(e.target.value)}
                  placeholder="Write or customize your exact message to the customer (e.g., as discussed on phone, negotiated price, AMC terms, delivery commitment)..."
                  className="w-full min-h-[200px] resize-y px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-sans leading-relaxed focus:border-cyan-500 focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Your exact text above will appear at the top of the email, followed automatically by Aguatech&apos;s executive commercial overview card and attached official PDF.
                </p>
              </div>

              {/* Optional Equipment Photos / Drawings / Additional File Attachments */}
              <div
                onDragOver={(e) => { e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleSelectAttachmentFiles(e.dataTransfer.files, dispatchExtraFiles, setDispatchExtraFiles);
                }}
                className="rounded-xl border border-dashed border-slate-700 bg-slate-900/70 p-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-semibold text-slate-200">
                      Attach Equipment Photos / Drawings / Extra Files (Optional)
                    </span>
                  </div>
                  <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/40 text-[11px] font-semibold flex items-center gap-1.5 transition-colors">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Browse Photos / Files</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,.pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx"
                      onChange={(e) => {
                        handleSelectAttachmentFiles(e.target.files, dispatchExtraFiles, setDispatchExtraFiles);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {dispatchExtraFiles.length === 0 ? (
                  <p className="text-[10px] text-slate-400">
                    Drag &amp; drop photos (JPG, PNG, WebP) or GA drawings/PDFs here, or click <strong>Browse Photos / Files</strong>. Up to 10 files (15 MB total). Sent together with the official Quotation PDF.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {dispatchExtraFiles.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs"
                      >
                        {att.previewUrl ? (
                          <img
                            src={att.previewUrl}
                            alt={att.filename}
                            className="w-8 h-8 rounded object-cover border border-slate-600 shrink-0"
                          />
                        ) : (
                          <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                        )}
                        <div className="max-w-[160px]">
                          <div className="truncate text-[11px] font-semibold text-slate-200">{att.filename}</div>
                          <div className="text-[9px] text-slate-400 font-mono">
                            {att.sizeBytes >= 1024 * 1024
                              ? `${(att.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                              : `${Math.max(1, Math.round(att.sizeBytes / 1024))} KB`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDispatchExtraFiles(prev => prev.filter(f => f.id !== att.id))}
                          title="Remove attachment"
                          className="p-0.5 rounded hover:bg-slate-700 text-slate-400 hover:text-rose-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* PDF Attachment Notice */}
            <div className="bg-cyan-950/30 border border-cyan-800/40 rounded-xl p-3 text-[11px] text-cyan-200 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <strong>Official PDF Attachment &amp; Direct Delivery:</strong> An official <strong>PDF Quotation ({dispatchingQuote.quotationNumber})</strong> with full commercial breakdown, technical specifications matrix, and bank RTGS details will be automatically generated and attached to this email dispatched from{' '}
                <span className="font-mono font-semibold text-cyan-300">
                  {connectedSenderUsers.find((u) => u.id === dispatchSenderUserId)?.email || 'info@aguatech.in'}
                </span>.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDispatchingQuote(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <a
                  href={buildApiUrl(`/api/quotations/${dispatchingQuote.id}/pdf?format=${dispatchFormat}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-cyan-400 bg-cyan-950/40 border border-cyan-700/50 hover:bg-cyan-900/50 transition-colors flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Preview PDF</span>
                </a>
              </div>
              <button
                type="button"
                onClick={handleExecuteDispatchQuote}
                disabled={isDispatching}
                className={`px-5 py-2 rounded-xl text-xs font-bold shadow-lg disabled:opacity-50 flex items-center gap-2 ${
                  isRevisedModal
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/30'
                    : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/30'
                }`}
              >
                <Send className="w-4 h-4" />
                <span>{isDispatching ? 'Dispatching...' : isRevisedModal ? `Dispatch Revised ${modalRevCode} (${dispatchFormat === 'STANDARD' ? 'Format 1' : 'Format 2'})` : `Confirm & Dispatch (${dispatchFormat === 'STANDARD' ? 'Format 1' : 'Format 2'})`}</span>
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* STAGE 4: CUSTOMER INBOX REPLIES & SMART EDITABLE NEXT-EMAIL COMPOSER MODAL */}
      {inboxReplyQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-5 text-white font-sans my-4 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                  <Inbox className="w-5 h-5 text-indigo-400" />
                  <span>Customer Inbox Replies &amp; Smart Next-Email Composer</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Quotation: <span className="font-mono font-bold text-cyan-300">{inboxReplyQuote.quotationNumber}</span> | Client: <span className="text-white font-semibold">{inboxReplyQuote.customerCompany || inboxReplyQuote.customerName}</span> ({inboxReplyQuote.customerEmail || 'No email on file'})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenInboxRepliesModal(inboxReplyQuote, true)}
                  disabled={inboxLoading}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${inboxLoading ? 'animate-spin' : ''}`} />
                  <span>{inboxLoading ? 'Scanning info@aguatech.in...' : 'Scan Live Inbox'}</span>
                </button>
                <button onClick={() => setInboxReplyQuote(null)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Live Scan Status Strip */}
            {inboxLiveStatus && (
              <div className={`px-3.5 py-2 rounded-xl text-[11px] flex flex-wrap items-center justify-between gap-2 border ${
                inboxLiveStatus.ok
                  ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                  : 'bg-amber-950/35 border-amber-500/35 text-amber-200'
              }`}>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {inboxLiveStatus.ok
                      ? `Live Gmail IMAP Scan (info@aguatech.in • ${inboxLiveStatus.mailbox || 'INBOX'}): Found ${inboxReplies.length} customer email(s).`
                      : `Live IMAP notice: ${inboxLiveStatus.error || 'Could not reach IMAP — showing CRM timeline replies.'}`}
                  </span>
                </div>
                {inboxSuggestion && (
                  <span className="px-2 py-0.5 rounded bg-indigo-500/25 text-indigo-200 border border-indigo-400/40 font-mono text-[10px] font-bold">
                    Detected Intent: {inboxSuggestion.intent?.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            )}

            {inboxLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                <div className="text-sm font-semibold text-white">Reading Customer Replies from info@aguatech.in Inbox...</div>
                <div className="text-xs text-slate-400">Matching customer email address &amp; quotation reference {inboxReplyQuote.quotationNumber}</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT COLUMN: Customer Received Emails */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Customer Replies ({inboxReplies.length})</span>
                    </h4>
                  </div>

                  {inboxReplies.length === 0 ? (
                    <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 text-center space-y-2">
                      <Inbox className="w-7 h-7 text-slate-600 mx-auto" />
                      <div className="text-xs font-semibold text-slate-300">No Customer Reply Found Yet</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        No incoming email from <span className="font-mono text-slate-300">{inboxReplyQuote.customerEmail || 'customer'}</span> was found yet in <span className="font-mono text-cyan-300">info@aguatech.in</span>. You can still send a polite branded follow-up email using the editable composer on the right!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                      {inboxReplies.map((r: any) => {
                        const isSelected = selectedInboxReply?.id === r.id;
                        return (
                          <div
                            key={r.id}
                            onClick={() => {
                              setSelectedInboxReply(r);
                              if (r.fromEmail) setReplyToEmail(r.fromEmail);
                              if (r.subject) {
                                setReplySubject(r.subject.toLowerCase().startsWith('re:') ? r.subject : `Re: ${r.subject}`);
                              }
                            }}
                            className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1.5 ${
                              isSelected
                                ? 'bg-indigo-950/50 border-indigo-400/70 ring-1 ring-indigo-500/50'
                                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-white truncate">{r.from}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold shrink-0 ${
                                r.source === 'LIVE_IMAP'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}>
                                {r.source === 'LIVE_IMAP' ? 'LIVE INBOX' : 'CRM LOG'}
                              </span>
                            </div>
                            <div className="text-[11px] font-semibold text-indigo-300">{r.subject}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{r.formattedDate}</div>
                            <div className="text-[11px] text-slate-200 bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                              {r.cleanBody}
                            </div>
                            {r.hasAttachments && Array.isArray(r.attachmentNames) && r.attachmentNames.length > 0 && (
                              <div className="text-[10px] text-amber-300 flex items-center gap-1 pt-0.5">
                                <FileText className="w-3 h-3" />
                                <span>Attachments: {r.attachmentNames.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: Smart Editable Next-Email Composer */}
                <div className="lg:col-span-7 space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Suggested Next Email (Fully Editable)</span>
                    </h4>
                    <select
                      value={replySenderUserId}
                      onChange={(e) => setReplySenderUserId(e.target.value)}
                      className="text-[10px] font-mono text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-1 rounded focus:outline-none"
                      title="Select sending Option B personal mailbox"
                    >
                      {connectedSenderUsers.map((u) => (
                        <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                          From: {u.email}
                        </option>
                      ))}
                      <option value="INFO_FALLBACK" className="bg-slate-900 text-white">
                        From: info@aguatech.in
                      </option>
                    </select>
                  </div>

                  {/* Quick Formulation Presets */}
                  {inboxSuggestion?.quickPresets && (
                    <div className="flex flex-wrap gap-1.5">
                      {inboxSuggestion.quickPresets.map((preset: any) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setReplySubject(selectedGmailThread?.replySubject || preset.subject);
                            setReplyBody(preset.body);
                            setReplyIntentLabel(preset.intentLabel);
                            setReplyAttachPdf(Boolean(preset.recommendAttachPdf));
                          }}
                          className="px-2 py-1 rounded-md bg-slate-800 hover:bg-indigo-600/30 text-slate-200 hover:text-white border border-slate-700 hover:border-indigo-400/50 text-[10px] font-semibold transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Gmail Email Cycle / Thread Chain Selector */}
                  {(inboxThreadInfo?.hasExistingThread || inboxGmailThreads.length > 0) && (
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                          <span>🔗</span>
                          <span>
                            {selectedGmailThread
                              ? `Switched & Locked to Gmail Thread (${selectedGmailThread.formattedDate})`
                              : inboxThreadInfo?.hasExistingThread
                                ? 'Chained to Existing Email Cycle'
                                : 'Existing Gmail Thread(s) Discovered'}
                          </span>
                        </span>
                        {selectedGmailThread && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedGmailThread(null);
                              if (inboxThreadInfo?.replySubject) setReplySubject(inboxThreadInfo.replySubject);
                              else if (inboxSuggestion?.suggestedSubject) setReplySubject(inboxSuggestion.suggestedSubject);
                            }}
                            className="text-[9px] text-slate-400 hover:text-white underline"
                          >
                            Reset selection
                          </button>
                        )}
                      </div>

                      {inboxGmailThreads.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {inboxGmailThreads.slice(0, 4).map((t: any) => {
                            const isPicked =
                              selectedGmailThread?.threadKey === t.threadKey ||
                              (!selectedGmailThread &&
                                inboxThreadInfo?.rootSubject &&
                                inboxThreadInfo.rootSubject.toLowerCase() === String(t.rootSubject || '').toLowerCase());
                            return (
                              <button
                                key={t.threadKey}
                                type="button"
                                onClick={() => {
                                  setSelectedGmailThread(t);
                                  setReplySubject(t.replySubject || `Re: ${t.rootSubject}`);
                                }}
                                title={`From: ${t.from}\nTo: ${t.to}\nSubject: ${t.rootSubject}\nMessage-ID: ${t.messageId}`}
                                className={`text-left px-2 py-1 rounded-md border text-[10px] transition-all max-w-full ${
                                  isPicked
                                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200 font-semibold'
                                    : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-indigo-400/60 hover:text-white'
                                }`}
                              >
                                <span className="font-mono text-[9px] text-slate-400 mr-1.5">
                                  {t.formattedDate} · {t.messageCount}msg
                                </span>
                                <span className="truncate inline-block max-w-[260px] align-bottom">
                                  {t.rootSubject}
                                </span>
                                {isPicked && <span className="ml-1 text-emerald-300">✓</span>}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Plant selector & plant-connected email list for Customer Reply */}
                  {(() => {
                    if (!inboxReplyQuote) return null;
                    const replyCust = resolveCustomerRecord(
                      inboxReplyQuote.customerId,
                      inboxReplyQuote.customerCompany || inboxReplyQuote.customerName,
                      inboxReplyQuote.customer
                    );
                    const { plants, matchedPlant, selectedPlantEmails, otherPlantEmails } = getPlantEmailSuggestions(
                      replyCust,
                      replyPlantId,
                      replyPlantName
                    );
                    const isNewReplyPlant = replyPlantId === '__NEW__';
                    const allChips = [
                      ...selectedPlantEmails.map(item => ({ ...item, isPrimaryPlant: true })),
                      ...otherPlantEmails.map(item => ({ ...item, isPrimaryPlant: false }))
                    ];

                    return (
                      <div className="p-2.5 rounded-lg bg-slate-900/90 border border-indigo-500/25 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-indigo-300">
                            🏭 Plant / Unit ({matchedPlant?.plantName || replyPlantName || 'Primary'} — new emails auto-saved to this plant)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={isNewReplyPlant ? '__NEW__' : (replyPlantId || '')}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__NEW__') {
                                  setReplyPlantId('__NEW__');
                                  setReplyPlantName('');
                                } else {
                                  const pl = plants.find((p) => p.id === val);
                                  setReplyPlantId(val);
                                  setReplyPlantName(pl?.plantName || '');
                                }
                              }}
                              className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10px] text-white"
                            >
                              <option value="">-- Select Plant ({plants.length}) --</option>
                              {plants.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.plantName} ({splitEmailTokens(p.plantEmails).length} emails)
                                </option>
                              ))}
                              <option value="__NEW__">+ New Plant Name...</option>
                            </select>
                            {(isNewReplyPlant || (!replyPlantId && plants.length === 0)) && (
                              <input
                                type="text"
                                value={replyPlantName}
                                onChange={(e) => setReplyPlantName(e.target.value)}
                                placeholder="Plant Name..."
                                className="px-2 py-1 rounded bg-slate-950 border border-indigo-400/50 text-[10px] text-indigo-200 w-36"
                              />
                            )}
                          </div>
                        </div>
                        {allChips.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            {allChips.map((item) => {
                              const active = splitEmailTokens(replyToEmail).some(
                                (e) => e.toLowerCase() === item.email.toLowerCase()
                              );
                              return (
                                <button
                                  key={`reply-chip-${item.label}-${item.email}`}
                                  type="button"
                                  onClick={() => {
                                    const next = active
                                      ? splitEmailTokens(replyToEmail)
                                          .filter((e) => e.toLowerCase() !== item.email.toLowerCase())
                                          .join(', ')
                                      : appendEmailToken(replyToEmail, item.email);
                                    setReplyToEmail(next);
                                  }}
                                  className={`text-[9px] px-1.5 py-0.5 rounded font-mono border transition-colors ${
                                    active
                                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60 font-semibold'
                                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700'
                                  }`}
                                >
                                  {active ? '✓' : '+'} {item.email} ({item.label})
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold text-slate-300">To (Customer):</label>
                        <span className="text-[9px] text-slate-400">Multi-email (, or ;)</span>
                      </div>
                      <input
                        type="text"
                        value={replyToEmail}
                        onChange={(e) => setReplyToEmail(e.target.value)}
                        placeholder="client@domain.com, purchase@client.com"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold text-slate-300">CC (Internal / Sales Rep):</label>
                        <span className="text-[9px] text-slate-400">1-click team pills below</span>
                      </div>
                      <input
                        type="text"
                        value={replyCcEmail}
                        onChange={(e) => setReplyCcEmail(e.target.value)}
                        placeholder="marketing@aguatech.in, sales@aguatech.in"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-indigo-500 focus:outline-none"
                      />
                      {/* Interactive pills for reply modal */}
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {(() => {
                          if (!inboxReplyQuote) return null;
                          const assignedSales = resolveQuotationSalesEmail(inboxReplyQuote);
                          const pills: Array<{ label: string; email: string }> = [];
                          if (assignedSales?.email) {
                            pills.push({ label: `👤 ${assignedSales.name}`, email: assignedSales.email });
                          }
                          pills.push({ label: '🏢 marketing', email: 'marketing@aguatech.in' });
                          pills.push({ label: '💼 accounts', email: 'accounts@aguatech.in' });
                          pills.push({ label: '📬 info', email: 'info@aguatech.in' });

                          const toggle = (em: string) => {
                            const list = replyCcEmail.split(/[;,]+/).map(s => s.trim()).filter(Boolean);
                            const idx = list.findIndex(e => e.toLowerCase() === em.toLowerCase());
                            if (idx >= 0) list.splice(idx, 1);
                            else list.push(em);
                            setReplyCcEmail(list.join(', '));
                          };

                          return pills.map(p => {
                            const active = replyCcEmail.toLowerCase().includes(p.email.toLowerCase());
                            return (
                              <button
                                key={p.email}
                                type="button"
                                onClick={() => toggle(p.email)}
                                className={`text-[9px] px-1.5 py-0.5 rounded font-mono border transition-all ${
                                  active
                                    ? 'bg-indigo-950 text-indigo-300 border-indigo-500/60 font-semibold'
                                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                                }`}
                              >
                                {p.label} {active ? '✓' : '+'}
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Subject:</label>
                    <input
                      type="text"
                      value={replySubject}
                      onChange={(e) => setReplySubject(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Editable Email Message (Dispatched in Aguatech Executive Branded HTML Format):
                    </label>
                    <textarea
                      rows={9}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Review or customize your reply to the customer..."
                      className="w-full min-h-[210px] resize-y px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-sans leading-relaxed focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Optional Official Quotation PDF Attachment Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
                    <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replyAttachPdf}
                        onChange={(e) => setReplyAttachPdf(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500"
                      />
                      <span>📎 Attach Latest Official Quotation PDF (<strong className="font-mono text-cyan-300">{inboxReplyQuote.quotationNumber}</strong>)</span>
                    </label>
                    {replyAttachPdf && (
                      <div className="flex items-center gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setReplyPdfFormat('STANDARD')}
                          className={`px-2 py-0.5 rounded font-semibold border ${replyPdfFormat === 'STANDARD' ? 'bg-blue-600 text-white border-blue-400' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                        >
                          Format 1
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyPdfFormat('TECHNO_COMMERCIAL')}
                          className={`px-2 py-0.5 rounded font-semibold border ${replyPdfFormat === 'TECHNO_COMMERCIAL' ? 'bg-purple-600 text-white border-purple-400' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                        >
                          Format 2
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Optional Photos / Extra Files in Reply Composer */}
                  <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/70 p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Attach Photos / Drawings (Optional):</span>
                      </span>
                      <label className="cursor-pointer px-2.5 py-1 rounded-md bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 text-[10px] font-semibold flex items-center gap-1 transition-colors">
                        <Paperclip className="w-3 h-3" />
                        <span>Add Photos / Files</span>
                        <input
                          type="file"
                          multiple
                          accept="image/*,.pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx"
                          onChange={(e) => {
                            handleSelectAttachmentFiles(e.target.files, replyExtraFiles, setReplyExtraFiles);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {replyExtraFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {replyExtraFiles.map((att) => (
                          <div key={att.id} className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[10px]">
                            {att.previewUrl ? (
                              <img src={att.previewUrl} alt={att.filename} className="w-6 h-6 rounded object-cover border border-slate-600" />
                            ) : (
                              <FileText className="w-3.5 h-3.5 text-indigo-400" />
                            )}
                            <span className="max-w-[140px] truncate text-slate-200">{att.filename}</span>
                            <button
                              type="button"
                              onClick={() => setReplyExtraFiles(prev => prev.filter(f => f.id !== att.id))}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setInboxReplyQuote(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={handleSendCustomerReply}
                      disabled={isSendingReply}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 disabled:opacity-50 flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isSendingReply ? 'Sending Reply...' : 'Send Branded Reply via info@aguatech.in'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QUOTATION INSPECTION SLIDE-OVER DRAWER */}
      {inspectingQuote && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-2xl bg-slate-900 border-l border-slate-700 h-full flex flex-col shadow-2xl text-xs text-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-800 bg-slate-950/80 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-black text-purple-400">{inspectingQuote.quotationNumber}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    inspectingQuote.status === 'ACCEPTED'
                      ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                      : inspectingQuote.status === 'SENT'
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                      : inspectingQuote.status === 'APPROVED'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : inspectingQuote.status === 'PENDING_MANAGEMENT'
                      ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                      : inspectingQuote.status === 'PENDING_SALES_MANAGER'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                  }`}>
                    {inspectingQuote.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Issued on: {new Date(inspectingQuote.createdAt).toLocaleDateString()} &bull; Validity: {inspectingQuote.validityDays || 30} Days
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShareForQuotation(inspectingQuote)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition-all"
                  title="Share Quotation via WhatsApp"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenViewQuotation(inspectingQuote)}
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Formal PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectingQuote(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Customer Profile Card */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                  <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-purple-400" />
                    <span>Customer & Contact Information</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const compName = (inspectingQuote.customerCompany || inspectingQuote.customerName || '').trim().toLowerCase();
                      const masterCust = customers.find(c => c.id === inspectingQuote.customerId || c.companyName?.trim().toLowerCase() === compName);
                      if (masterCust) {
                        return (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1" title={`Registered Enterprise Master: ${masterCust.customerCode || 'Active'}`}>
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            <span>{masterCust.customerCode || 'In Master'}</span>
                          </span>
                        );
                      }
                      return (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full flex items-center gap-1" title="Quotation Prospect (Inquiry; auto-promoted to Master on PO confirmation)">
                            <Sparkles className="w-3 h-3 text-amber-400" />
                            <span>Prospect</span>
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await axios.post(`/api/quotations/${inspectingQuote.id}/promote-to-master`);
                                alert(`Customer successfully registered in Master as ${res.data.customerCode || 'Active'}!`);
                                fetchSalesData();
                              } catch (err: any) {
                                alert(`Failed to promote: ${err.message}`);
                              }
                            }}
                            className="text-[10px] font-bold text-purple-300 hover:text-white bg-purple-900/40 hover:bg-purple-800/60 border border-purple-500/30 px-2 py-0.5 rounded-full transition-colors"
                            title="Register permanently in Customer Master before PO issuance"
                          >
                            + Promote to Master
                          </button>
                        </div>
                      );
                    })()}
                    <span className="text-[10px] font-mono text-slate-400">GST: {inspectingQuote.customerGst || 'Unregistered / Exempt'}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Company / Entity:</span>
                    <span className="font-bold text-white text-xs">{inspectingQuote.customerCompany || inspectingQuote.customerName}</span>
                    {inspectingQuote.customerCompany && inspectingQuote.customerName !== inspectingQuote.customerCompany && (
                      <div className="text-slate-400">Attn: {inspectingQuote.customerName}</div>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Contact Phone:</span>
                    <a 
                      href={`tel:${inspectingQuote.customerPhone}`}
                      className="font-mono font-bold text-cyan-400 hover:underline inline-flex items-center gap-1"
                    >
                      <PhoneCall className="w-3 h-3" />
                      <span>{inspectingQuote.customerPhone || 'N/A'}</span>
                    </a>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Delivery Plant Address:</span>
                    <div className="text-slate-300 flex items-start gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{inspectingQuote.customerAddress || 'Pune, Maharashtra'} (State Code: {inspectingQuote.stateCode || '27'})</span>
                    </div>
                  </div>
                  {inspectingQuote.customerEmail && (
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Customer Email:</span>
                      <span className="font-mono text-slate-300">{inspectingQuote.customerEmail}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Scope of Machinery & Line Items */}
              <div className="space-y-3">
                <span className="font-bold text-white text-xs uppercase tracking-wider block">
                  Equipment Scope & Itemized Pricing ({inspectingQuote.items?.length || 1} Item)
                </span>
                <div className="space-y-2">
                  {(inspectingQuote.items || []).map((it, idx) => {
                    const basic = (it.quantity || 1) * (it.unitRate || 0);
                    return (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-bold text-white text-xs">{it.description}</span>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              HSN: {it.hsnCode || '84279000'} &bull; GST: {it.gstPercent || 18}%
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-bold text-emerald-400 text-xs">
                              ₹{basic.toLocaleString('en-IN')}
                            </span>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {it.quantity} Unit &times; ₹{(it.unitRate || 0).toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>

                        {/* Technical Scope Bullet Points if present */}
                        {it.itemSpecsJson && (
                          <div className="p-2 rounded bg-slate-900/60 border border-slate-800 text-[10px] text-slate-300 space-y-1">
                            <span className="font-semibold text-purple-300 block">Engineering Specifications:</span>
                            <div className="whitespace-pre-line leading-relaxed text-slate-400">
                              {(() => {
                                try {
                                  const parsed = JSON.parse(it.itemSpecsJson);
                                  return parsed.technicalScope || it.itemSpecsJson;
                                } catch {
                                  return it.itemSpecsJson;
                                }
                              })()}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Commercials & Tax Summary */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Taxable Value (Basic):</span>
                  <span className="font-mono text-white">₹{inspectingQuote.taxableAmount.toLocaleString('en-IN')}</span>
                </div>
                {inspectingQuote.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-400">
                    <span>Discount Allowed:</span>
                    <span className="font-mono">- ₹{inspectingQuote.discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400">
                  <span>GST Total (CGST+SGST / IGST 18%):</span>
                  <span className="font-mono text-white">₹{(inspectingQuote.cgstAmount + inspectingQuote.sgstAmount + inspectingQuote.igstAmount).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-2 border-t border-slate-800 text-emerald-400">
                  <span>Grand Total (All-Inclusive):</span>
                  <span className="font-mono">₹{inspectingQuote.grandTotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[10px] text-slate-400 italic pt-1">
                  Amount in words: {numberToIndianWords(inspectingQuote.grandTotal)}
                </div>
              </div>

              {/* Commercial Terms & Conditions */}
              {(() => {
                const insSpecs = normalizeFlexibleSpecs(inspectingQuote.specificationsNotes, inspectingQuote.items?.[0]?.description);
                const packingStr = (!insSpecs.generalTerms?.packingTerms || insSpecs.generalTerms?.packingTerms.includes('Nil') || insSpecs.generalTerms?.packingTerms.includes('Included'))
                  ? '3% Extra'
                  : insSpecs.generalTerms.packingTerms;
                return (
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-[11px]">
                    <span className="font-bold text-white text-xs uppercase tracking-wider block pb-1 border-b border-slate-800/80">
                      Contractual Clauses & Delivery Scope
                    </span>
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <div>
                        <span className="text-slate-400 block font-semibold text-[10px] uppercase">Packing & Forwarding:</span>
                        <span className="text-amber-300 font-semibold">{packingStr}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold text-[10px] uppercase">Payment Terms:</span>
                        <span className="text-slate-200">{inspectingQuote.paymentTerms}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold text-[10px] uppercase">Delivery Terms & Schedule:</span>
                        <span className="text-slate-200">{inspectingQuote.deliveryTerms}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold text-[10px] uppercase">Warranty Terms:</span>
                        <span className="text-slate-200">{inspectingQuote.warrantyTerms || '12 Months Factory Warranty'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold text-[10px] uppercase">Freight & Transit Insurance:</span>
                        <span className="text-slate-200">{inspectingQuote.freightTerms || 'Extra at actuals'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold text-[10px] uppercase">Customer Site Scope:</span>
                        <span className="text-slate-200">{inspectingQuote.customerScope || 'Unloading & power point'}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Drawer Action Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleOpenEditQuotation(inspectingQuote)}
                disabled={inspectingQuote.status === 'ACCEPTED'}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors disabled:opacity-40"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Proposal</span>
              </button>

              <div className="flex items-center gap-2">
                {inspectingQuote.status === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={() => {
                      setApprovalActionModal({ quote: inspectingQuote, action: 'SUBMIT' });
                      setInspectingQuote(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Submit for Approval</span>
                  </button>
                )}

                {['APPROVED', 'SENT'].includes(inspectingQuote.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      setConvertingQuote(inspectingQuote);
                      setPoAdvance(Math.round(inspectingQuote.grandTotal * 0.5));
                      setInspectingQuote(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Convert to Sales Order</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShareForQuotation(inspectingQuote)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition-all"
                  title="Share Quotation via WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenViewQuotation(inspectingQuote)}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Formal PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Gmail Verification Scanner Modal */}
      {showGmailVerificationModal && gmailVerificationResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-slate-900 border border-sky-600/50 rounded-2xl shadow-2xl p-6 space-y-5 text-white font-sans">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
                  <Search className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>Live Gmail Delivery Verification</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-900/80 text-sky-300 border border-sky-700">
                      IMAP Live Scan
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Scanned Gmail account: <span className="font-mono text-cyan-300 font-bold">info@aguatech.in</span> | Mailbox: <span className="font-mono text-white">{gmailVerificationResult.mailboxSearched || '[Gmail]/All Mail'}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGmailVerificationModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {gmailVerificationResult.found && gmailVerificationResult.matchedEmail ? (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900 to-sky-950/80 border border-emerald-500/60 rounded-xl p-4 shadow-lg space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-800/60 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-3 w-3 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="font-black text-sm text-emerald-300 uppercase tracking-wide">
                        ✓ Delivery Confirmed in Mailbox
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-sky-200">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      <span>{gmailVerificationResult.matchedEmail.formattedDate}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-950/60 rounded-lg p-2.5 border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Dispatched From (Actual Sender)</span>
                      <span className="font-mono text-emerald-300 font-bold text-sm block mt-0.5">
                        {gmailVerificationResult.matchedEmail.from}
                      </span>
                      <span className="text-[10px] text-sky-300 mt-1 block">
                        {gmailVerificationResult.matchedEmail.channel === 'AGUATECH_CORPORATE_WEBMAIL'
                          ? '🌐 Aguatech Corporate Webmail (@aguatech.in)'
                          : '📧 Google Authenticated SMTP (info@aguatech.in)'}
                      </span>
                    </div>

                    <div className="bg-slate-950/60 rounded-lg p-2.5 border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Delivered Recipient</span>
                      <span className="font-mono text-cyan-300 font-bold text-sm block mt-0.5">
                        {gmailVerificationResult.matchedEmail.to}
                      </span>
                      {gmailVerificationResult.matchedEmail.cc && (
                        <span className="text-[11px] text-slate-300 mt-1 block">
                          <strong className="text-sky-400">CC:</strong> <span className="font-mono text-sky-200">{gmailVerificationResult.matchedEmail.cc}</span>
                        </span>
                      )}
                    </div>

                    <div className="md:col-span-2 bg-slate-950/80 rounded-lg p-2.5 border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Subject Line</span>
                      <span className="text-amber-200 font-mono text-xs font-bold block mt-0.5">
                        "{gmailVerificationResult.matchedEmail.subject}"
                      </span>
                    </div>

                    {gmailVerificationResult.matchedEmail.messageId && (
                      <div className="md:col-span-2">
                        <span className="text-slate-500 block text-[10px]">Google Message-ID:</span>
                        <span className="text-slate-400 font-mono text-[10px] select-all break-all">{gmailVerificationResult.matchedEmail.messageId}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sender Context Clarification */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs space-y-1.5 text-slate-300">
                  <div className="flex items-center gap-1.5 text-sky-400 font-bold">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>How this email was identified in your mailbox</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    This email was sent by <strong className="text-white font-mono">{gmailVerificationResult.matchedEmail.from}</strong> directly to <strong className="text-white font-mono">{gmailVerificationResult.matchedEmail.to}</strong> with <strong className="text-cyan-300 font-mono">info@aguatech.in</strong> on CC. Because aguatechengineers was on CC, Google placed this incoming copy in the <span className="underline font-bold text-white">Inbox</span> and <span className="underline font-bold text-white">All Mail</span> folders (rather than the Sent folder). The CRM successfully verified delivery via live IMAP.
                  </p>
                </div>

                {/* Conversation History */}
                {gmailVerificationResult.allMatches && gmailVerificationResult.allMatches.length > 1 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                      <span>Thread History in Gmail</span>
                      <span className="text-[11px] text-sky-400 font-mono">{gmailVerificationResult.allMatches.length} messages found</span>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1.5 border border-slate-800 rounded-xl p-2 bg-slate-950/60 text-xs">
                      {gmailVerificationResult.allMatches.map((m: any, idx: number) => (
                        <div key={m.uid || idx} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="font-bold text-white text-[12px]">{m.subject}</div>
                            <div className="text-[11px] text-slate-400">
                              <span>From: <strong className="text-slate-300 font-mono">{m.from}</strong></span>
                              <span className="mx-1.5">➔</span>
                              <span>To: <strong className="text-cyan-300 font-mono">{m.to}</strong></span>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">{m.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-amber-950/40 border border-amber-500/50 text-center space-y-3">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                <div>
                  <h4 className="font-bold text-amber-300 text-sm">No Outbound Quotation Email Found Yet in Gmail</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    {gmailVerificationResult.message || 'No matching email to this customer found in [Gmail]/All Mail.'}
                  </p>
                </div>
                <p className="text-[11px] text-slate-400 italic">
                  Tip: If the quotation was just approved, you can click "Dispatch to Customer" to send it via Google SMTP, or dispatch from marketing@aguatech.in.
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              {activeVerifyingQuote && (
                <button
                  type="button"
                  onClick={() => handleVerifyQuotationInGmail(activeVerifyingQuote)}
                  disabled={isVerifyingGmail}
                  className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  {isVerifyingGmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span>Re-scan Mailbox</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGmailVerificationModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs shadow"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit-Logged Record Deletion Modal */}
      {auditModalConfig && (
        <DeleteAuditModal
          isOpen={auditModalConfig.isOpen}
          onClose={() => setAuditModalConfig(null)}
          onConfirm={auditModalConfig.onConfirm}
          itemType={auditModalConfig.itemType}
          itemNumber={auditModalConfig.itemNumber}
          partyName={auditModalConfig.partyName}
          amount={auditModalConfig.amount}
          isTestEntry={auditModalConfig.isTestEntry}
        />
      )}

      {/* WHATSAPP DOCUMENT SHARING MODAL */}
      {whatsAppShareModal && whatsAppShareModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in font-sans">
          <div 
            className="w-full max-w-2xl bg-[#0c1220] border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                  <WhatsAppIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Share {whatsAppShareModal.docTitle} via WhatsApp</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Official corporate communication with equipment scope, pricing &amp; PDF download link
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWhatsAppShareModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Document Summary Pill */}
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Document:</span>
                  <span className="font-mono font-bold text-cyan-400">{whatsAppShareModal.docNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Customer:</span>
                  <span className="font-bold text-slate-200">{whatsAppShareModal.customerName}</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {whatsAppShareModal.docType.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Recipient Phone Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Recipient Mobile / WhatsApp Number:</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    {whatsAppShareModal.recipientPhone ? 'Auto-detected from CRM record' : 'Please specify mobile number'}
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={whatsAppShareModal.recipientPhone}
                    onChange={(e) => setWhatsAppShareModal({ ...whatsAppShareModal, recipientPhone: e.target.value })}
                    placeholder="Enter 10-digit mobile number (e.g. 9820239195)"
                    className="w-full pl-3 pr-24 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                    +91 India
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Recipient phone can be 10 digits or include +91 prefix. The system will sanitize and link to WhatsApp.
                </p>
              </div>

              {/* Editable Message Textarea */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-slate-300 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                    <span>WhatsApp Message Content (Editable):</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopyWhatsAppMessage(whatsAppShareModal.message)}
                    className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    {whatsAppCopied ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-bold">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Text</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={10}
                  value={whatsAppShareModal.message}
                  onChange={(e) => setWhatsAppShareModal({ ...whatsAppShareModal, message: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 font-mono text-xs leading-relaxed focus:outline-none focus:border-emerald-500 transition-colors resize-y"
                />
                <p className="text-[11px] text-slate-400">
                  💡 You can personalize this message or add specific instructions before sending.
                </p>
              </div>

              {/* Direct PDF Link if available */}
              {whatsAppShareModal.pdfUrl && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Download className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span className="text-slate-400 truncate">PDF Link: <span className="font-mono text-slate-300">{whatsAppShareModal.pdfUrl}</span></span>
                  </div>
                  <a
                    href={whatsAppShareModal.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-purple-300 text-[11px] font-bold border border-slate-700 shrink-0 ml-2"
                  >
                    Test Link
                  </a>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/90 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyWhatsAppMessage(whatsAppShareModal.message)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-colors"
              >
                {whatsAppCopied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-400" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setWhatsAppShareModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSendWhatsApp(whatsAppShareModal.recipientPhone, whatsAppShareModal.message)}
                  className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>Send on WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
