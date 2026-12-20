import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { AeplLogo } from '../components/AeplLogo';
import { DeleteAuditModal } from '../components/DeleteAuditModal';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  CheckCircle2,
  MessageSquare,
  Plus,
  Wrench,
  AlertCircle,
  FileCheck,
  Send,
  X,
  CreditCard,
  FileText,
  Printer,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Building,
  Calendar,
  Check,
  DollarSign,
  Layers,
  Sparkles,
  Trash2,
  Edit3,
  PhoneCall,
  Mail,
  MapPin,
  UserCheck,
  Factory,
  Share2,
  Search,
  Filter,
  User,
  ExternalLink,
  Package,
  Box,
  ClipboardList,
  CheckSquare,
  Tag,
  Star
} from 'lucide-react';
import { WarrantyRecord, AmcContract, ServiceTicket, CustomerMaster, EmployeeMaster, SparePartMaster, Quotation, QuotationItem, ServiceReport, Product } from '../types';
import { printIsolatedElement } from '../utils/printUtils';
import { ServiceReportModal } from '../components/ServiceReportModal';

export const WarrantyAmcView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'warranty' | 'amc' | 'tickets' | 'service_reports' | 'service_quotes' | 'payments'>('amc');
  const [serviceSearchTerm, setServiceSearchTerm] = useState<string>('');

  const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
  const [amcs, setAmcs] = useState<AmcContract[]>([]);
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [serviceReports, setServiceReports] = useState<ServiceReport[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);

  // System Generated Service Reports Hub State
  const [serviceReportTypeFilter, setServiceReportTypeFilter] = useState<'ALL' | 'SERVICE_REPORT' | 'INSTALLATION_COMMISSIONING'>('ALL');
  const [activeServiceReportModal, setActiveServiceReportModal] = useState<boolean>(false);
  const [serviceReportModalMode, setServiceReportModalMode] = useState<'edit' | 'print'>('print');
  const [selectedReportForModal, setSelectedReportForModal] = useState<Partial<ServiceReport>>({});
  const [deletingServiceReport, setDeletingServiceReport] = useState<ServiceReport | null>(null);
  const [deletingReportReason, setDeletingReportReason] = useState<string>('');
  const [isDeletingServiceReport, setIsDeletingServiceReport] = useState<boolean>(false);

  // Chargeable Service Repair Quotations State
  const [showServiceQuoteModal, setShowServiceQuoteModal] = useState<boolean>(false);
  const [viewingServiceQuote, setViewingServiceQuote] = useState<Quotation | null>(null);
  const [savingServiceQuote, setSavingServiceQuote] = useState<boolean>(false);
  const [linkedTicketForQuote, setLinkedTicketForQuote] = useState<ServiceTicket | null>(null);
  const [serviceQuoteFilter, setServiceQuoteFilter] = useState<'ALL' | 'DRAFT' | 'SENT' | 'ACCEPTED' | 'INVOICED' | 'PAID_CLOSED' | 'REJECTED'>('ALL');

  // Deletion with Mandatory Audit Reasons
  const [deletingTicket, setDeletingTicket] = useState<ServiceTicket | null>(null);
  const [deletingQuote, setDeletingQuote] = useState<Quotation | null>(null);

  // Universal Edit & Delete States with Audit Trail Logging
  const [deletingInvoice, setDeletingInvoice] = useState<any | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<any | null>(null);
  const [editInvoiceForm, setEditInvoiceForm] = useState({
    grandTotal: 0,
    paymentStatus: 'UNPAID',
    transporterName: '',
    vehicleNumber: '',
    eWayBillNumber: '',
    notes: '',
    editReason: ''
  });

  const [deletingAmc, setDeletingAmc] = useState<AmcContract | null>(null);
  const [editingAmc, setEditingAmc] = useState<AmcContract | null>(null);
  const [editAmcForm, setEditAmcForm] = useState({
    contractValue: 0,
    startDate: '',
    endDate: '',
    contractType: 'COMPREHENSIVE',
    preventiveVisitsCount: 4,
    renewalStatus: 'ACTIVE',
    termsAndConditions: '',
    editReason: ''
  });

  const [deletingWarranty, setDeletingWarranty] = useState<WarrantyRecord | null>(null);
  const [editingWarranty, setEditingWarranty] = useState<WarrantyRecord | null>(null);
  const [editWarrantyForm, setEditWarrantyForm] = useState({
    customerName: '',
    customerCompany: '',
    customerPhone: '',
    customerEmail: '',
    startDate: '',
    endDate: '',
    status: 'ACTIVE',
    terms: '',
    editReason: ''
  });

  const [editingServiceQuote, setEditingServiceQuote] = useState<Quotation | null>(null);

  // Closed-Loop Quotation Order-to-Cash Workflow Modals
  const [poModalQuote, setPoModalQuote] = useState<Quotation | null>(null);
  const [poFormData, setPoFormData] = useState({
    customerPoNumber: '',
    customerPoDate: new Date().toISOString().split('T')[0],
    advanceReceived: 0,
    notes: ''
  });

  const [invoiceModalQuote, setInvoiceModalQuote] = useState<Quotation | null>(null);
  const [invoiceFormData, setInvoiceFormData] = useState({
    transporterName: 'Field Service Engineer Van / Hand Delivery',
    vehicleNumber: 'MH-12-SRV-01',
    notes: ''
  });

  const [paymentModalQuote, setPaymentModalQuote] = useState<Quotation | null>(null);
  const [paymentFormData, setPaymentFormData] = useState({
    amount: 0,
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMode: 'NEFT_RTGS',
    utrNumber: '',
    notes: ''
  });

  const [isSubmittingWorkflow, setIsSubmittingWorkflow] = useState<boolean>(false);

  // Service Quotation Form State
  const [serviceQuoteForm, setServiceQuoteForm] = useState({
    quotationNumber: '',
    customerName: '',
    customerCompany: '',
    customerPhone: '',
    customerEmail: '',
    customerAddress: '',
    customerGst: '',
    stateCode: 'MH',
    equipmentName: 'Electric Walkie Stacker 1.5T',
    makeBrand: 'Aguatech Engineers',
    customMakeBrand: '',
    modelNo: 'AEFE 1.5',
    serialNo: '',
    siteLocation: '',
    problemDescription: '',
    chargeableReason: 'Customer-Side Damaged / Collision / Operator Negligence (Outside AMC/Warranty Scope)',
    scopeOfWork: '1. On-site technical inspection & dismantle\n2. Replacement of damaged spare parts\n3. Hydraulic system flushing & pressure calibration\n4. Load trial and safety clearance test',
    technicianName: '',
    engineerPhone: '',
    discountAmount: 0,
    paymentTerms: '100% on completion of repair work & testing',
    deliveryTerms: 'Immediate from stock / 2-3 working days',
    validityDays: 15,
    warrantyTerms: '90 Days warranty on newly replaced spare components against manufacturing defects',
    customerScope: 'Safe machine access, 3-Phase 415V / Single-Phase 230V power supply, test load for trials'
  });

  interface ServiceQuoteItemRow {
    id: string;
    itemType: 'SPARE' | 'LABOR';
    sparePartId?: string;
    partCode: string;
    description: string;
    hsnCode: string;
    quantity: number;
    unitRate: number;
    gstPercent: number;
  }

  const [serviceQuoteItems, setServiceQuoteItems] = useState<ServiceQuoteItemRow[]>([
    {
      id: 'row-1',
      itemType: 'LABOR',
      partCode: 'SRV-VISIT',
      description: 'Field Service Engineer Breakdown Visit, Fault Diagnosis & Inspection Charges',
      hsnCode: '9987',
      quantity: 1,
      unitRate: 2500,
      gstPercent: 18.0
    }
  ]);
  const [quickSpareSelectId, setQuickSpareSelectId] = useState<string>('');

  // Payment Recovery State
  const [receivables, setReceivables] = useState<any[]>([]);
  const [receivablesSummary, setReceivablesSummary] = useState<any>({
    totalInvoices: 0,
    totalReceivable: 0,
    overdueTotal: 0,
    currentBucket: 0,
    bucket_1_15: 0,
    bucket_16_30: 0,
    bucket_31_60: 0,
    bucket_60_plus: 0
  });
  const [selectedPaymentReminder, setSelectedPaymentReminder] = useState<any | null>(null);
  const [reminderStage, setReminderStage] = useState<number>(1);
  const [reminderNotes, setReminderNotes] = useState<string>('');
  const [sendingReminder, setSendingReminder] = useState<boolean>(false);
  const [reminderSuccess, setReminderSuccess] = useState<string | null>(null);

  // Polite Reminder Interactive Draft State
  const [reminderChannel, setReminderChannel] = useState<'EMAIL' | 'WHATSAPP'>('EMAIL');
  const [recipientEmailInput, setRecipientEmailInput] = useState<string>('');
  const [recipientPhoneInput, setRecipientPhoneInput] = useState<string>('');
  const [ccEmailInput, setCcEmailInput] = useState<string>('marketing@aguatech.in');
  const [draftSubject, setDraftSubject] = useState<string>('');
  const [draftBody, setDraftBody] = useState<string>('');
  const [isEditingDraft, setIsEditingDraft] = useState<boolean>(false);

  const [sendingAmcId, setSendingAmcId] = useState<string | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState<boolean>(false);

  // Master Data
  const [customers, setCustomers] = useState<CustomerMaster[]>([]);
  const [employees, setEmployees] = useState<EmployeeMaster[]>([]);
  const [spares, setSpares] = useState<SparePartMaster[]>([]);

  // Ticket Status Filter
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'ALL' | 'OPEN' | 'ASSIGNED' | 'SPARES_ISSUED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'>('ALL');

  // Service Head Ticket Allocation & Management Modal State
  const [managingTicket, setManagingTicket] = useState<ServiceTicket | null>(null);
  const [ticketManageForm, setTicketManageForm] = useState({
    status: 'ASSIGNED',
    callType: 'WARRANTY_BREAKDOWN',
    technicianName: '',
    engineerPhone: '',
    scheduledVisitDate: '',
    serviceHeadNotes: '',
    rootCause: '',
    workDoneSummary: '',
    resolutionNotes: ''
  });
  const [savingTicket, setSavingTicket] = useState(false);

  // Central Store Spares Issuance State
  const [newSparesToIssue, setNewSparesToIssue] = useState<Array<{
    sparePartId?: string;
    partCode?: string;
    name: string;
    quantity: number;
    unitCost: number;
    isFreeUnderCoverage: boolean;
    shelfLocation?: string;
  }>>([]);
  const [selectedSparePartId, setSelectedSparePartId] = useState<string>('');
  const [spareQuantity, setSpareQuantity] = useState<number>(1);
  const [spareIsFree, setSpareIsFree] = useState<boolean>(true);
  const [issuingStoreSpares, setIssuingStoreSpares] = useState<boolean>(false);

  // Printable Material Store Issue Slip (MIN) Modal State
  const [selectedStoreSlipTicket, setSelectedStoreSlipTicket] = useState<ServiceTicket | null>(null);

  // New Ticket Form State
  const [ticketFormData, setTicketFormData] = useState({
    selectedCustomerId: '',
    customerName: '',
    customerCompany: '',
    contactPerson: '',
    customerPhone: '',
    customerEmail: '',
    siteAddress: '',
    equipmentModel: '',
    machineSerialNo: '',
    callType: 'WARRANTY_BREAKDOWN',
    contractId: '',
    warrantyId: '',
    severity: 'CRITICAL',
    issueDescription: '',
    raisedByName: 'Sales / Service Desk',
    technicianName: '',
    engineerPhone: '',
    scheduledVisitDate: '',
    serviceHeadNotes: ''
  });

  // Printable AMC Agreement Modal State & Dispatch
  const [selectedPrintAmc, setSelectedPrintAmc] = useState<AmcContract | null>(null);
  const [dispatchingAmc, setDispatchingAmc] = useState(false);

  // Enhanced AMC Contract Modal State
  const [isAmcModalOpen, setIsAmcModalOpen] = useState<boolean>(false);
  const [amcFormData, setAmcFormData] = useState({
    selectedCustomerId: '',
    customerName: '',
    customerCompany: '',
    customerPhone: '',
    customerEmail: '',
    contractType: 'COMPREHENSIVE',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
    contractValue: 45000,
    billingTerms: 'Quarterly in Advance (25% every 3 months)',
    preventiveVisitsCount: 4,
    breakdownVisitsIncluded: 'Unlimited Priority Breakdown Calls',
    responseTimeSla: 'Within 4 Hours (Pune Industrial Area)',
    equipmentFleet: [
      { model: '1.5T Full Electric Stacker (AG-STK-1530)', serialNumber: 'AG-STK-2025-0019', location: 'Warehouse Bay 3', specs: '1500 Kg @ 3000mm Lift', condition: 'Good' },
      { model: '2.0T Hydraulic Scissor Lift (AG-SLT-2000)', serialNumber: 'AG-SLT-2024-0044', location: 'Assembly Line 1', specs: '2000 Kg @ 6000mm Lift', condition: 'Operational' }
    ],
    includedSpares: 'Piston rod wiper seals, O-rings, return-line hydraulic oil filters, grease lubrication, pendant push-button switches, contactor kits',
    excludedSpares: 'Traction batteries, battery chargers, physical vehicular crash damage, structure deformation due to overload',
    visitSchedule: [
      { quarter: 'Q1 (Month 3)', plannedDate: '2026-06-15', engineer: 'Ramesh Patil', status: 'SCHEDULED' },
      { quarter: 'Q2 (Month 6)', plannedDate: '2026-09-15', engineer: 'Sandeep Shinde', status: 'SCHEDULED' },
      { quarter: 'Q3 (Month 9)', plannedDate: '2026-12-15', engineer: 'Ramesh Patil', status: 'SCHEDULED' },
      { quarter: 'Q4 (Month 12)', plannedDate: '2027-03-15', engineer: 'Field Service Lead', status: 'SCHEDULED' }
    ]
  });

  // Warranty Certificate Modal State
  const [selectedCertificateWarranty, setSelectedCertificateWarranty] = useState<WarrantyRecord | null>(null);

  useEffect(() => {
    fetchData();
    fetchReceivables();
  }, []);

  const fetchData = async () => {
    try {
      const [wRes, aRes, tRes, cRes, eRes, sRes, qRes, rRes, pRes] = await Promise.all([
        axios.get('/api/warranty/warranties'),
        axios.get('/api/warranty/amcs'),
        axios.get('/api/warranty/tickets'),
        axios.get('/api/masters/customers'),
        axios.get('/api/masters/employees'),
        axios.get('/api/masters/spares'),
        axios.get('/api/quotations'),
        axios.get('/api/warranty/service-reports'),
        axios.get('/api/masters/products').catch(() => ({ data: { products: [] } }))
      ]);

      if (wRes.data.warranties) setWarranties(wRes.data.warranties);
      if (aRes.data.amcs) setAmcs(aRes.data.amcs);
      if (tRes.data.tickets) setTickets(tRes.data.tickets);
      if (cRes.data.customers) setCustomers(cRes.data.customers);
      if (eRes.data.employees) setEmployees(eRes.data.employees);
      if (sRes.data.spares) setSpares(sRes.data.spares);
      if (qRes.data.quotations) setQuotations(qRes.data.quotations);
      if (rRes.data.reports) setServiceReports(rRes.data.reports);
      if (pRes?.data?.products) setCatalogProducts(pRes.data.products);
    } catch (err) {
      console.error('Failed to fetch warranty/AMC data:', err);
    }
  };

  // Searchable dropdown options across all Warranty, AMC, Ticket & Service Estimate forms
  const customerSearchOptions = useMemo<SearchableOption[]>(() => {
    return customers.map((c) => ({
      value: c.id,
      label: c.companyName,
      sublabel: [c.contactPerson, c.phone, c.shippingAddress || c.billingAddress].filter(Boolean).join(' • '),
      badge: c.gstin ? `GST: ${c.gstin}` : undefined,
      badgeColor: 'blue',
      meta: c.phone || undefined,
      keywords: [c.companyName, c.contactPerson, c.phone, c.email, c.gstin, c.billingAddress, c.shippingAddress].filter(Boolean).join(' ')
    }));
  }, [customers]);

  const spareSearchOptions = useMemo<SearchableOption[]>(() => {
    return spares.map((sp) => ({
      value: sp.id,
      code: sp.partCode,
      label: sp.name,
      sublabel: [sp.compatibleMachines, sp.hsnCode ? `HSN ${sp.hsnCode}` : '', sp.shelfLocation ? `Shelf: ${sp.shelfLocation}` : ''].filter(Boolean).join(' • '),
      badge: `Stock: ${sp.stockQuantity}`,
      badgeColor: (sp.stockQuantity || 0) > 2 ? 'emerald' : (sp.stockQuantity || 0) > 0 ? 'amber' : 'rose',
      meta: `₹${(sp.sellingPrice || sp.unitCost || 0).toLocaleString('en-IN')}`,
      keywords: [sp.partCode, sp.name, sp.compatibleMachines, sp.hsnCode, sp.shelfLocation].filter(Boolean).join(' ')
    }));
  }, [spares]);

  const employeeSearchOptions = useMemo<SearchableOption[]>(() => {
    return employees.map((emp) => ({
      value: emp.id,
      label: emp.name,
      sublabel: [emp.designation, emp.department, emp.phone].filter(Boolean).join(' • '),
      badge: emp.department || 'FIELD',
      badgeColor: 'cyan',
      meta: emp.phone || undefined,
      keywords: [emp.name, emp.designation, emp.department, emp.phone, emp.email].filter(Boolean).join(' ')
    }));
  }, [employees]);

  const amcSearchOptions = useMemo<SearchableOption[]>(() => {
    return amcs.map((a) => ({
      value: a.id,
      code: a.contractNumber,
      label: a.customerCompany || a.customerName,
      sublabel: [a.contractType, a.customerPhone, a.endDate ? `Valid till ${new Date(a.endDate).toLocaleDateString('en-IN')}` : ''].filter(Boolean).join(' • '),
      badge: a.renewalStatus || 'ACTIVE',
      badgeColor: a.renewalStatus === 'ACTIVE' ? 'emerald' : 'amber',
      meta: `₹${(a.contractValue || 0).toLocaleString('en-IN')}`,
      keywords: [a.contractNumber, a.customerCompany, a.customerName, a.customerPhone, a.contractType].filter(Boolean).join(' ')
    }));
  }, [amcs]);

  const oemBrandOptions = useMemo<SearchableOption[]>(() => [
    { value: 'Aguatech Engineers', label: 'Aguatech Engineers (Our Supply)', badge: 'OEM', badgeColor: 'cyan', keywords: 'aepl aguatech in-house wagholi' },
    { value: 'Godrej', label: 'Godrej & Boyce', badge: 'OEM', badgeColor: 'blue', keywords: 'godrej forklift stacker mhe' },
    { value: 'Voltas', label: 'Voltas Material Handling', badge: 'OEM', badgeColor: 'blue', keywords: 'voltas forklift mhe' },
    { value: 'Toyota', label: 'Toyota Material Handling', badge: 'GLOBAL', badgeColor: 'purple', keywords: 'toyota bt forklift reach truck' },
    { value: 'Maini', label: 'Maini Materials Movement', badge: 'OEM', badgeColor: 'blue', keywords: 'maini stacker bopt tow truck' },
    { value: 'Linde', label: 'Linde Material Handling', badge: 'GLOBAL', badgeColor: 'purple', keywords: 'linde kion forklift reach truck' },
    { value: 'Crown', label: 'Crown Equipment', badge: 'GLOBAL', badgeColor: 'purple', keywords: 'crown reach truck stacker' },
    { value: 'Jungheinrich', label: 'Jungheinrich', badge: 'GLOBAL', badgeColor: 'purple', keywords: 'jungheinrich stacker pallet truck' },
    { value: 'Dingli', label: 'DINGLI Aerial Work Platforms', badge: 'DEALER', badgeColor: 'amber', keywords: 'dingli scissor boom awp lift' },
    { value: 'Stakon', label: 'STAKON (JREW Engineering)', badge: 'DEALER', badgeColor: 'amber', keywords: 'stakon electric stacker bopt' },
    { value: 'Heli', label: 'HELI Forklifts & MHE', badge: 'GLOBAL', badgeColor: 'slate', keywords: 'heli forklift pallet' },
    { value: 'Hangcha', label: 'Hangcha Group (HC)', badge: 'GLOBAL', badgeColor: 'slate', keywords: 'hangcha hc forklift' },
    { value: 'Noblelift', label: 'Noblelift Intelligent Equipment', badge: 'GLOBAL', badgeColor: 'slate', keywords: 'noblelift pallet stacker' },
    { value: 'Komatsu', label: 'Komatsu Forklift', badge: 'GLOBAL', badgeColor: 'slate', keywords: 'komatsu forklift' },
    { value: 'Yale', label: 'Yale / Hyster MHE', badge: 'GLOBAL', badgeColor: 'slate', keywords: 'yale hyster forklift' },
    { value: 'OTHER', label: 'Other Global / Custom OEM Brand...', badge: 'CUSTOM', badgeColor: 'amber', keywords: 'other custom import brand' }
  ], []);

  const equipmentSearchOptions = useMemo<SearchableOption[]>(() => {
    const opts: SearchableOption[] = [];
    // 1. Registered Warranty Machine Serials
    warranties.forEach((w) => {
      const serial = w.machineSerial?.serialNumber || '';
      const prodName = w.machineSerial?.product?.name || 'AEPL Machine';
      const code = w.machineSerial?.product?.itemCode || '';
      opts.push({
        value: `WARRANTY::${w.id}`,
        code: serial || code || 'SERIAL',
        label: prodName,
        sublabel: `Client: ${w.customerCompany || w.customerName}${w.certificateNumber ? ` • Cert: ${w.certificateNumber}` : ''}`,
        badge: 'REGISTERED SERIAL',
        badgeColor: 'emerald',
        meta: w.status || 'ACTIVE',
        keywords: [serial, code, prodName, w.customerCompany, w.customerName, w.certificateNumber, 'aguatech'].filter(Boolean).join(' ')
      });
    });
    // 2. Aguatech Product Master Catalog (208+ models)
    catalogProducts.filter((p) => p.isActive !== false).forEach((p) => {
      opts.push({
        value: `PRODUCT::${p.id}`,
        code: p.itemCode,
        label: p.name,
        sublabel: [p.category, p.hsnCode ? `HSN ${p.hsnCode}` : ''].filter(Boolean).join(' • '),
        badge: 'CATALOG MODEL',
        badgeColor: 'cyan',
        meta: p.basePrice ? `₹${p.basePrice.toLocaleString('en-IN')}` : undefined,
        keywords: [p.itemCode, p.name, p.category, p.description, p.hsnCode, 'aguatech'].filter(Boolean).join(' ')
      });
    });
    return opts;
  }, [warranties, catalogProducts]);

  // Service Report Handlers
  const handleOpenNewServiceReport = (type: 'SERVICE_REPORT' | 'INSTALLATION_COMMISSIONING' = 'SERVICE_REPORT') => {
    setSelectedReportForModal({
      reportType: type,
      reportDate: new Date().toISOString().slice(0, 10),
      reportTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      make: 'Aguatech',
      quantity: '1 No.',
      customerRating: 'EXCELLENT',
      warrantyStatus: 'WARRANTY',
      status: 'COMPLETED'
    });
    setServiceReportModalMode('edit');
    setActiveServiceReportModal(true);
  };

  const handleOpenServiceReportForTicket = async (ticket: ServiceTicket) => {
    try {
      const res = await axios.post('/api/warranty/service-reports/prefill', { ticketId: ticket.id });
      if (res.data.success && res.data.prefill) {
        setSelectedReportForModal(res.data.prefill);
      } else {
        setSelectedReportForModal({
          ticketId: ticket.id,
          customerName: ticket.customerName,
          customerCompany: ticket.customerCompany || ticket.customerName,
          customerLocation: ticket.siteAddress || '',
          contactPerson: ticket.contactPerson || '',
          contactPhone: ticket.customerPhone,
          productDescription: ticket.equipmentModel || '',
          productSerialNo: ticket.machineSerialNo || '',
          natureOfComplaint: ticket.issueDescription,
          rootCause: ticket.rootCause || '',
          actionTaken: ticket.workDoneSummary || '',
          customerRemarks: ticket.resolutionNotes || '',
          serviceEngineerName: ticket.technicianName || 'Ganesh Shinde',
          warrantyStatus: ticket.callType === 'WARRANTY_BREAKDOWN' ? 'WARRANTY' : (ticket.callType?.startsWith('AMC') ? 'AMC' : 'NON_WARRANTY'),
          reportType: ticket.callType === 'INSTALLATION_COMMISSIONING' ? 'INSTALLATION_COMMISSIONING' : 'SERVICE_REPORT'
        });
      }
      setServiceReportModalMode('edit');
      setActiveServiceReportModal(true);
    } catch (e) {
      setSelectedReportForModal({
        ticketId: ticket.id,
        customerName: ticket.customerName,
        customerCompany: ticket.customerCompany || ticket.customerName,
        customerLocation: ticket.siteAddress || '',
        contactPerson: ticket.contactPerson || '',
        contactPhone: ticket.customerPhone,
        productDescription: ticket.equipmentModel || '',
        productSerialNo: ticket.machineSerialNo || '',
        natureOfComplaint: ticket.issueDescription
      });
      setServiceReportModalMode('edit');
      setActiveServiceReportModal(true);
    }
  };

  const handleOpenServiceReportForWarranty = async (w: WarrantyRecord) => {
    try {
      const res = await axios.post('/api/warranty/service-reports/prefill', { warrantyId: w.id });
      if (res.data.success && res.data.prefill) {
        setSelectedReportForModal(res.data.prefill);
      } else {
        setSelectedReportForModal({
          warrantyId: w.id,
          customerName: w.customerName,
          customerCompany: w.customerCompany || w.customerName,
          poReference: w.salesOrderNumber || w.certificateNumber || '',
          productDescription: w.machineSerial?.product?.name || 'Material Handling Equipment',
          productSerialNo: w.machineSerial?.serialNumber || '',
          warrantyStatus: 'WARRANTY'
        });
      }
      setServiceReportModalMode('edit');
      setActiveServiceReportModal(true);
    } catch (e) {
      setSelectedReportForModal({
        warrantyId: w.id,
        customerName: w.customerName,
        customerCompany: w.customerCompany || w.customerName,
        poReference: w.salesOrderNumber || '',
        warrantyStatus: 'WARRANTY'
      });
      setServiceReportModalMode('edit');
      setActiveServiceReportModal(true);
    }
  };

  const handleOpenServiceReportForAmc = async (amc: AmcContract) => {
    try {
      const res = await axios.post('/api/warranty/service-reports/prefill', { contractId: amc.id });
      if (res.data.success && res.data.prefill) {
        setSelectedReportForModal(res.data.prefill);
      } else {
        setSelectedReportForModal({
          contractId: amc.id,
          customerName: amc.customerName,
          customerCompany: amc.customerCompany || amc.customerName,
          poReference: amc.contractNumber,
          contactPhone: amc.customerPhone || '',
          warrantyStatus: 'AMC',
          natureOfComplaint: 'Scheduled Periodic Maintenance (PM) Visit'
        });
      }
      setServiceReportModalMode('edit');
      setActiveServiceReportModal(true);
    } catch (e) {
      setSelectedReportForModal({
        contractId: amc.id,
        customerName: amc.customerName,
        customerCompany: amc.customerCompany || amc.customerName,
        poReference: amc.contractNumber,
        warrantyStatus: 'AMC'
      });
      setServiceReportModalMode('edit');
      setActiveServiceReportModal(true);
    }
  };

  const handleViewServiceReport = (report: ServiceReport, mode: 'edit' | 'print' = 'print') => {
    setSelectedReportForModal(report);
    setServiceReportModalMode(mode);
    setActiveServiceReportModal(true);
  };

  const handleServiceReportSaved = (savedReport: ServiceReport) => {
    setServiceReports((prev) => {
      const idx = prev.findIndex(r => r.id === savedReport.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = savedReport;
        return updated;
      }
      return [savedReport, ...prev];
    });
    fetchData();
  };

  const handleConfirmDeleteServiceReport = async () => {
    if (!deletingServiceReport) return;
    try {
      setIsDeletingServiceReport(true);
      await axios.delete(`/api/warranty/service-reports/${deletingServiceReport.id}`, {
        data: {
          reason: deletingReportReason || 'Development testing cleanup',
          deletedByName: 'Service Engineer'
        }
      });
      setServiceReports(prev => prev.filter(r => r.id !== deletingServiceReport.id));
      setDeletingServiceReport(null);
      setDeletingReportReason('');
    } catch (err: any) {
      alert(`Failed to delete service report: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDeletingServiceReport(false);
    }
  };

  // Service Quotation Open Helpers
  const handleOpenServiceQuoteModalForTicket = async (ticket: ServiceTicket) => {
    setLinkedTicketForQuote(ticket);
    setEditingServiceQuote(null);
    try {
      const nextRes = await axios.get('/api/quotations/next-number');
      const nextNum = nextRes.data.nextSrvNumber || `AEPL/26/SRV-0001`;

      const matchedCust = customers.find(c =>
        (ticket.customerName && c.companyName.toLowerCase().includes(ticket.customerName.toLowerCase())) ||
        (ticket.customerCompany && c.companyName.toLowerCase().includes(ticket.customerCompany.toLowerCase()))
      );

      setServiceQuoteForm({
        quotationNumber: nextNum,
        customerName: ticket.customerName || ticket.customerCompany || '',
        customerCompany: ticket.customerCompany || ticket.customerName || '',
        customerPhone: ticket.customerPhone || '',
        customerEmail: ticket.customerEmail || '',
        customerAddress: ticket.siteAddress || '',
        customerGst: matchedCust?.gstin || '',
        stateCode: 'MH',
        equipmentName: ticket.equipmentModel || 'Material Handling Equipment',
        makeBrand: 'Aguatech Engineers',
        customMakeBrand: '',
        modelNo: ticket.equipmentModel || '',
        serialNo: ticket.machineSerialNo || ticket.machineSerial?.serialNumber || '',
        siteLocation: ticket.siteAddress || '',
        problemDescription: ticket.issueDescription || '',
        chargeableReason: ticket.callType === 'WARRANTY_BREAKDOWN' || ticket.callType === 'AMC_BREAKDOWN'
          ? 'Customer-Side Damaged / Collision / Operator Negligence (Outside AMC/Warranty Scope)'
          : 'Out-of-Warranty Chargeable Breakdown Repair',
        scopeOfWork: '1. On-site technical inspection & dismantle\n2. Replacement of damaged spare parts\n3. Hydraulic system flushing & pressure calibration\n4. Load trial and safety clearance test',
        technicianName: ticket.technicianName || '',
        engineerPhone: ticket.engineerPhone || '',
        discountAmount: 0,
        paymentTerms: '100% on completion of repair work & testing',
        deliveryTerms: 'Immediate from stock / 2-3 working days',
        validityDays: 15,
        warrantyTerms: '90 Days warranty on newly replaced spare components against manufacturing defects',
        customerScope: 'Safe machine access, 3-Phase 415V / Single-Phase 230V power supply, test load for trials'
      });

      let initialItems: ServiceQuoteItemRow[] = [
        {
          id: `row-${Date.now()}-1`,
          itemType: 'LABOR',
          partCode: 'SRV-VISIT',
          description: 'Field Service Engineer Breakdown Visit, Fault Diagnosis & Inspection Charges',
          hsnCode: '9987',
          quantity: 1,
          unitRate: 2500,
          gstPercent: 18.0
        }
      ];

      // If ticket already had spares issued, pull them into the quotation draft
      if (ticket.sparesIssuedJson) {
        try {
          const parsedSpares = JSON.parse(ticket.sparesIssuedJson);
          if (Array.isArray(parsedSpares) && parsedSpares.length > 0) {
            parsedSpares.forEach((sp, idx) => {
              initialItems.push({
                id: `row-${Date.now()}-${idx + 2}`,
                itemType: 'SPARE',
                sparePartId: sp.sparePartId,
                partCode: sp.partCode || 'SPR-CUSTOM',
                description: sp.name,
                hsnCode: '8431',
                quantity: sp.quantity || 1,
                unitRate: sp.unitCost || 0,
                gstPercent: 18.0
              });
            });
          }
        } catch (e) { }
      }

      setServiceQuoteItems(initialItems);
      setShowServiceQuoteModal(true);
    } catch (err: any) {
      alert(`Could not initialize service quotation: ${err.message}`);
    }
  };

  const handleOpenNewServiceQuoteModal = async () => {
    setLinkedTicketForQuote(null);
    setEditingServiceQuote(null);
    try {
      const nextRes = await axios.get('/api/quotations/next-number');
      const nextNum = nextRes.data.nextSrvNumber || `AEPL/26/SRV-0001`;

      setServiceQuoteForm({
        quotationNumber: nextNum,
        customerName: '',
        customerCompany: '',
        customerPhone: '',
        customerEmail: '',
        customerAddress: '',
        customerGst: '',
        stateCode: 'MH',
        equipmentName: 'Electric Walkie Stacker 1.5T',
        makeBrand: 'Aguatech Engineers',
        customMakeBrand: '',
        modelNo: '',
        serialNo: '',
        siteLocation: '',
        problemDescription: '',
        chargeableReason: 'Out-of-Warranty Chargeable Breakdown Repair',
        scopeOfWork: '1. On-site technical inspection & dismantle\n2. Replacement of damaged spare parts\n3. Hydraulic system flushing & pressure calibration\n4. Load trial and safety clearance test',
        technicianName: '',
        engineerPhone: '',
        discountAmount: 0,
        paymentTerms: '100% on completion of repair work & testing',
        deliveryTerms: 'Immediate from stock / 2-3 working days',
        validityDays: 15,
        warrantyTerms: '90 Days warranty on newly replaced spare components against manufacturing defects',
        customerScope: 'Safe machine access, 3-Phase 415V / Single-Phase 230V power supply, test load for trials'
      });

      setServiceQuoteItems([
        {
          id: `row-${Date.now()}-1`,
          itemType: 'LABOR',
          partCode: 'SRV-VISIT',
          description: 'Field Service Engineer Breakdown Visit, Fault Diagnosis & Inspection Charges',
          hsnCode: '9987',
          quantity: 1,
          unitRate: 2500,
          gstPercent: 18.0
        }
      ]);
      setShowServiceQuoteModal(true);
    } catch (err: any) {
      alert(`Could not initialize service quotation: ${err.message}`);
    }
  };

  const handleAddQuickSpareToQuote = (spareId: string) => {
    if (!spareId) return;
    const sp = spares.find(s => s.id === spareId);
    if (!sp) return;

    setServiceQuoteItems(prev => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        itemType: 'SPARE',
        sparePartId: sp.id,
        partCode: sp.partCode,
        description: sp.name,
        hsnCode: sp.hsnCode || '8431',
        quantity: 1,
        unitRate: sp.sellingPrice || sp.unitCost || 0,
        gstPercent: 18.0
      }
    ]);
    setQuickSpareSelectId('');
  };

  const handleAddStandardLaborRow = (label: string, defaultRate: number) => {
    setServiceQuoteItems(prev => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        itemType: 'LABOR',
        partCode: 'SRV-LABOR',
        description: label,
        hsnCode: '9987',
        quantity: 1,
        unitRate: defaultRate,
        gstPercent: 18.0
      }
    ]);
  };

  const handleRemoveQuoteItemRow = (id: string) => {
    setServiceQuoteItems(prev => prev.filter(it => it.id !== id));
  };

  const handleUpdateQuoteItemRow = (id: string, updates: Partial<ServiceQuoteItemRow>) => {
    setServiceQuoteItems(prev => prev.map(it => it.id === id ? { ...it, ...updates } : it));
  };

  const handleSaveServiceQuote = async () => {
    if (!serviceQuoteForm.customerName.trim() && !serviceQuoteForm.customerCompany.trim()) {
      alert('Please enter Customer / Company Name');
      return;
    }
    if (serviceQuoteItems.length === 0) {
      alert('Please add at least one spare part or labor service charge line item.');
      return;
    }

    setSavingServiceQuote(true);
    try {
      const finalMake = serviceQuoteForm.makeBrand === 'OTHER'
        ? (serviceQuoteForm.customMakeBrand || 'Global OEM')
        : serviceQuoteForm.makeBrand;

      const specsJson = JSON.stringify({
        quotationType: 'SERVICE_REPAIR',
        ticketId: linkedTicketForQuote?.id || null,
        ticketNumber: linkedTicketForQuote?.ticketNumber || null,
        equipmentDetails: {
          equipmentName: serviceQuoteForm.equipmentName,
          makeBrand: finalMake,
          modelNo: serviceQuoteForm.modelNo,
          serialNo: serviceQuoteForm.serialNo,
          siteLocation: serviceQuoteForm.siteLocation
        },
        problemDescription: serviceQuoteForm.problemDescription,
        chargeableReason: serviceQuoteForm.chargeableReason,
        scopeOfWork: serviceQuoteForm.scopeOfWork,
        technicianName: serviceQuoteForm.technicianName,
        engineerPhone: serviceQuoteForm.engineerPhone
      });

      const payload = {
        quotationNumber: serviceQuoteForm.quotationNumber,
        customerName: serviceQuoteForm.customerName || serviceQuoteForm.customerCompany,
        customerCompany: serviceQuoteForm.customerCompany || serviceQuoteForm.customerName,
        customerEmail: serviceQuoteForm.customerEmail || undefined,
        customerPhone: serviceQuoteForm.customerPhone || undefined,
        customerAddress: serviceQuoteForm.customerAddress || undefined,
        customerGst: serviceQuoteForm.customerGst || undefined,
        stateCode: serviceQuoteForm.stateCode || 'MH',
        discountAmount: Number(serviceQuoteForm.discountAmount) || 0,
        paymentTerms: serviceQuoteForm.paymentTerms,
        deliveryTerms: serviceQuoteForm.deliveryTerms,
        validityDays: Number(serviceQuoteForm.validityDays) || 15,
        warrantyTerms: serviceQuoteForm.warrantyTerms,
        freightTerms: 'Included in service visit / charged at actuals for outstation travel',
        customerScope: serviceQuoteForm.customerScope,
        inspectionTerms: 'Testing and load trial at customer site upon completion of repair work',
        specificationsNotes: specsJson,
        items: serviceQuoteItems.map((item) => ({
          description: item.description,
          hsnCode: item.hsnCode || '8431',
          quantity: Number(item.quantity) || 1,
          unitRate: Number(item.unitRate) || 0,
          gstPercent: Number(item.gstPercent) || 18.0,
          itemSpecsJson: JSON.stringify({
            itemType: item.itemType,
            partCode: item.partCode,
            sparePartId: item.sparePartId
          })
        }))
      };

      let createdQuote;
      if (editingServiceQuote) {
        const res = await axios.put(`/api/quotations/${editingServiceQuote.id}`, {
          ...payload,
          editReason: 'Updated service quotation details from Service Hub'
        });
        createdQuote = res.data.quotation;
        alert(`Service Repair Quotation ${createdQuote.quotationNumber} updated successfully!`);
      } else {
        const res = await axios.post('/api/quotations', payload);
        createdQuote = res.data.quotation;

        // If linked to a ticket, update ticket with quotation reference & billable amount
        if (linkedTicketForQuote) {
          try {
            await axios.patch(`/api/warranty/tickets/${linkedTicketForQuote.id}`, {
              billableToCustomer: createdQuote.grandTotal,
              serviceHeadNotes: `${linkedTicketForQuote.serviceHeadNotes ? linkedTicketForQuote.serviceHeadNotes + ' | ' : ''}Quotation Created: ${createdQuote.quotationNumber} (₹${createdQuote.grandTotal.toLocaleString('en-IN')})`
            });
          } catch (e) { }
        }

        alert(`Service Repair Quotation ${createdQuote.quotationNumber} generated successfully!`);
      }
      setShowServiceQuoteModal(false);
      setEditingServiceQuote(null);
      await fetchData();
      setViewingServiceQuote(createdQuote);
    } catch (err: any) {
      alert(`Error saving service quotation: ${err.response?.data?.error || err.message}`);
    } finally {
      setSavingServiceQuote(false);
    }
  };

  const handleShareServiceQuoteWhatsApp = (quote: Quotation) => {
    let specs: any = {};
    try {
      if (quote.specificationsNotes) specs = JSON.parse(quote.specificationsNotes);
    } catch (e) { }

    const eq = specs.equipmentDetails || {};
    const msg = `*SERVICE & REPAIR ESTIMATE / QUOTATION*\n*Aguatech Engineers Pvt. Ltd.*\n\n` +
      `*Quote Ref:* ${quote.quotationNumber}\n` +
      `*Customer:* ${quote.customerCompany || quote.customerName}\n` +
      `*Equipment:* ${eq.equipmentName || 'MHE Machinery'} (${eq.makeBrand || 'Aguatech'} | Model: ${eq.modelNo || 'N/A'} | S/N: ${eq.serialNo || 'N/A'})\n` +
      `*Defect Reported:* ${specs.problemDescription || 'Breakdown repair'}\n` +
      `*Service Nature:* ${specs.chargeableReason || 'Chargeable Service'}\n` +
      `--------------------------------\n` +
      `*Estimated Amount:* ₹${quote.grandTotal.toLocaleString('en-IN')} (Inclusive of GST)\n` +
      `*Payment Terms:* ${quote.paymentTerms || '100% on completion'}\n` +
      `*Warranty on Spares:* ${quote.warrantyTerms || '90 Days'}\n` +
      `--------------------------------\n` +
      `Kindly confirm approval so our service engineer can initiate repair work.\n` +
      `*Aguatech Engineers Pvt. Ltd.* | Wagholi, Pune\nPhone: +91-7030914656 / +91-7030914657\nEmail: service@aguatech.in`;

    const phone = quote.customerPhone ? quote.customerPhone.replace(/\D/g, '') : '';
    const url = phone ? `https://wa.me/91${phone.slice(-10)}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleSendServiceQuoteEmail = async (quote: Quotation) => {
    if (!quote.customerEmail) {
      const email = prompt('Enter customer recipient email for quotation delivery:', 'maintenance@customer.com');
      if (!email) return;
      quote.customerEmail = email;
    }

    if (!confirm(`Dispatch Service Repair Quotation ${quote.quotationNumber} to ${quote.customerEmail}?`)) return;

    try {
      const res = await axios.post(`/api/quotations/${quote.id}/send-to-customer`, {
        mode: 'EMAIL',
        format: 'STANDARD',
        customEmail: quote.customerEmail,
        coverNote: `Dear Sir / Madam,\n\nPlease find enclosed our formal Service & Repair Quotation ${quote.quotationNumber} for equipment repairs at your facility.\n\nTotal: ₹${quote.grandTotal.toLocaleString('en-IN')} (Incl. GST)\nPayment Terms: ${quote.paymentTerms}\n\nPlease review and confirm your approval.\n\nWarm regards,\nService Department\nAguatech Engineers Pvt. Ltd.`
      });
      alert(`Quotation ${quote.quotationNumber} dispatched successfully via Email to ${res.data.recipientEmail}!`);
      fetchData();
    } catch (err: any) {
      alert(`Error sending quotation: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleToggleServiceQuoteTestFlag = async (quote: Quotation, currentlyTest: boolean) => {
    try {
      const res = await axios.patch(`/api/quotations/${quote.id}/test-flag`, {
        isTestEntry: !currentlyTest
      });
      if (res.data?.success) {
        await fetchData();
      }
    } catch (err: any) {
      alert(`Failed to update Test Entry flag: ${err.response?.data?.error || err.message}`);
    }
  };

  // Deletion Handlers with Audit Trail
  const handleDeleteTicket = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingTicket) return;
    try {
      await axios.delete(`/api/warranty/tickets/${deletingTicket.id}`, {
        data: {
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Service Head',
          deletedByRole: 'SERVICE'
        }
      });
      alert(`Service Ticket ${deletingTicket.ticketNumber} deleted successfully. Logged in audit trail.`);
      setDeletingTicket(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to delete service ticket: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteQuote = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingQuote) return;
    try {
      await axios.delete(`/api/quotations/${deletingQuote.id}`, {
        data: {
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Service Head',
          deletedByRole: 'SERVICE'
        }
      });
      alert(`Service Quotation ${deletingQuote.quotationNumber} deleted successfully. Logged in audit trail.`);
      setDeletingQuote(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to delete quotation: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenEditServiceQuote = (q: Quotation) => {
    setEditingServiceQuote(q);
    let specs: any = {};
    try {
      if (q.specificationsNotes) specs = JSON.parse(q.specificationsNotes);
    } catch (e) { }
    const eq = specs.equipmentDetails || {};
    setServiceQuoteForm({
      quotationNumber: q.quotationNumber,
      customerName: q.customerName || '',
      customerCompany: q.customerCompany || '',
      customerEmail: q.customerEmail || '',
      customerPhone: q.customerPhone || '',
      customerAddress: q.customerAddress || '',
      customerGst: q.customerGst || '',
      stateCode: q.stateCode || 'MH',
      equipmentName: eq.equipmentName || '',
      makeBrand: ['AGUATECH', 'GODREJ', 'VOLTAS', 'TOYOTA', 'KOMATSU', 'JUNGHEINRICH', 'BT', 'CROWN', 'HYSTER', 'LINDE', 'OTHER'].includes(eq.makeBrand) ? eq.makeBrand : 'OTHER',
      customMakeBrand: eq.makeBrand || '',
      modelNo: eq.modelNo || '',
      serialNo: eq.serialNo || '',
      siteLocation: eq.siteLocation || '',
      problemDescription: specs.problemDescription || '',
      chargeableReason: specs.chargeableReason || 'Customer-Side Damaged / Collision / Operator Error',
      scopeOfWork: specs.scopeOfWork || '',
      technicianName: specs.technicianName || 'Service Engineer',
      engineerPhone: specs.engineerPhone || '+91-7030914656',
      discountAmount: q.discountAmount || 0,
      paymentTerms: q.paymentTerms || '100% against proforma / on completion of repair',
      deliveryTerms: q.deliveryTerms || 'Immediate / 2-3 working days from spare parts dispatch',
      validityDays: q.validityDays || 15,
      warrantyTerms: q.warrantyTerms || '90 days replacement warranty on new spares replaced; 30 days service warranty',
      customerScope: q.customerScope || 'Unobstructed equipment access, test weights / load pallets for trials, 3-phase power supply if required'
    });
    if (q.items && q.items.length > 0) {
      setServiceQuoteItems(q.items.map((it: any, idx: number) => ({
        id: `item-${it.id || idx}`,
        itemType: it.partCode?.includes('LABOR') ? 'LABOR' : 'SPARE',
        partCode: it.partCode || (it.description?.toLowerCase().includes('labor') ? 'SRV-LABOR' : 'SRV-SPARE'),
        description: it.description,
        hsnCode: it.hsnCode || '8431',
        quantity: it.quantity,
        unitRate: it.unitRate,
        gstPercent: it.gstPercent || 18.0
      })));
    }
    setShowServiceQuoteModal(true);
  };

  const handleDeleteInvoice = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingInvoice) return;
    try {
      await axios.delete(`/api/orders/invoices/${deletingInvoice.id}`, {
        data: {
          reason: auditData.reasonText || auditData.reasonCategory,
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Finance / Accounts Head',
          deletedByRole: 'FINANCE'
        }
      });
      alert(`Tax Invoice ${deletingInvoice.invoiceNumber} deleted and audit logged.`);
      setDeletingInvoice(null);
      await fetchReceivables();
    } catch (err: any) {
      alert(`Failed to delete invoice: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenEditInvoice = (inv: any) => {
    setEditingInvoice(inv);
    setEditInvoiceForm({
      grandTotal: inv.totalAmount || 0,
      paymentStatus: inv.paymentStatus || 'UNPAID',
      transporterName: inv.transporterName || '',
      vehicleNumber: inv.vehicleNumber || '',
      eWayBillNumber: inv.eWayBillNumber || '',
      notes: inv.notes || '',
      editReason: ''
    });
  };

  const handleSaveEditInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInvoice) return;
    if (!editInvoiceForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this tax invoice (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/orders/invoices/${editingInvoice.id}`, editInvoiceForm);
      alert(`Tax Invoice ${editingInvoice.invoiceNumber} updated successfully.`);
      setEditingInvoice(null);
      await fetchReceivables();
    } catch (err: any) {
      alert(`Failed to update invoice: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteAmc = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingAmc) return;
    try {
      await axios.delete(`/api/warranty/amcs/${deletingAmc.id}`, {
        data: {
          reason: auditData.reasonText || auditData.reasonCategory,
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Service Head',
          deletedByRole: 'SERVICE'
        }
      });
      alert(`AMC Contract ${deletingAmc.contractNumber} deleted and audit logged.`);
      setDeletingAmc(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to delete AMC contract: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenEditAmc = (amc: AmcContract) => {
    setEditingAmc(amc);
    setEditAmcForm({
      contractValue: amc.contractValue || 0,
      startDate: amc.startDate ? new Date(amc.startDate).toISOString().split('T')[0] : '',
      endDate: amc.endDate ? new Date(amc.endDate).toISOString().split('T')[0] : '',
      contractType: amc.contractType || 'COMPREHENSIVE',
      preventiveVisitsCount: amc.preventiveVisitsCount || 4,
      renewalStatus: amc.renewalStatus || 'ACTIVE',
      termsAndConditions: (amc as any).termsAndConditions || amc.billingTerms || '',
      editReason: ''
    });
  };

  const handleSaveEditAmc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAmc) return;
    if (!editAmcForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this AMC contract (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/warranty/amcs/${editingAmc.id}`, editAmcForm);
      alert(`AMC Contract ${editingAmc.contractNumber} updated successfully.`);
      setEditingAmc(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to update AMC: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteWarranty = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingWarranty) return;
    try {
      await axios.delete(`/api/warranty/warranties/${deletingWarranty.id}`, {
        data: {
          reason: auditData.reasonText || auditData.reasonCategory,
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Service / Quality Head',
          deletedByRole: 'SERVICE'
        }
      });
      alert(`Warranty Certificate for ${deletingWarranty.customerName} deleted and audit logged.`);
      setDeletingWarranty(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to delete warranty: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenEditWarranty = (w: WarrantyRecord) => {
    setEditingWarranty(w);
    setEditWarrantyForm({
      customerName: w.customerName || '',
      customerCompany: w.customerCompany || '',
      customerPhone: w.customerPhone || '',
      customerEmail: w.customerEmail || '',
      startDate: w.startDate ? new Date(w.startDate).toISOString().split('T')[0] : '',
      endDate: w.endDate ? new Date(w.endDate).toISOString().split('T')[0] : '',
      status: w.status || 'ACTIVE',
      terms: w.terms || '',
      editReason: ''
    });
  };

  const handleSaveEditWarranty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWarranty) return;
    if (!editWarrantyForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this Warranty (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/warranty/warranties/${editingWarranty.id}`, editWarrantyForm);
      alert(`Warranty for ${editingWarranty.customerName} updated successfully.`);
      setEditingWarranty(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to update warranty: ${err.response?.data?.error || err.message}`);
    }
  };

  // Order-to-Cash Workflow Handlers
  const handleConfirmCustomerPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poModalQuote) return;
    if (!poFormData.customerPoNumber.trim()) {
      alert('Please enter a valid Customer PO Number.');
      return;
    }
    try {
      setIsSubmittingWorkflow(true);
      await axios.post(`/api/quotations/${poModalQuote.id}/convert-to-order`, {
        customerPoNumber: poFormData.customerPoNumber.trim(),
        customerPoDate: poFormData.customerPoDate,
        advanceReceived: Number(poFormData.advanceReceived) || 0,
        specialInstructions: poFormData.notes
      });
      alert(`Customer PO ${poFormData.customerPoNumber} confirmed! Quotation marked PO RECEIVED and linked Service Ticket updated to In Progress.`);
      setPoModalQuote(null);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to confirm Customer PO: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSubmittingWorkflow(false);
    }
  };

  const handleIssueServiceInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceModalQuote) return;
    try {
      setIsSubmittingWorkflow(true);
      const res = await axios.post(`/api/quotations/${invoiceModalQuote.id}/generate-service-invoice`, invoiceFormData);
      alert(res.data.message || 'Tax Invoice generated successfully! Tracked in Payment Recovery Hub.');
      setInvoiceModalQuote(null);
      await fetchData();
      await fetchReceivables();
    } catch (err: any) {
      alert(`Failed to issue invoice: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSubmittingWorkflow(false);
    }
  };

  const handleRecordServicePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalQuote) return;
    if (!paymentFormData.amount || Number(paymentFormData.amount) <= 0) {
      alert('Please enter a valid payment amount.');
      return;
    }
    try {
      setIsSubmittingWorkflow(true);
      const res = await axios.post(`/api/quotations/${paymentModalQuote.id}/record-payment`, paymentFormData);
      alert(res.data.message || 'Payment successfully recorded! Lifecycle closed.');
      setPaymentModalQuote(null);
      await fetchData();
      await fetchReceivables();
    } catch (err: any) {
      alert(`Failed to record payment: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSubmittingWorkflow(false);
    }
  };

  const fetchReceivables = async () => {
    try {
      const res = await axios.get('/api/warranty/payment-recovery/receivables');
      if (res.data.items) setReceivables(res.data.items);
      if (res.data.summary) setReceivablesSummary(res.data.summary);
    } catch (err) {
      console.error('Failed to fetch receivables:', err);
    }
  };

  const handleSelectCustomerForAmc = (customerId: string) => {
    const cust = customers.find(c => c.id === customerId);
    if (!cust) return;
    setAmcFormData(prev => ({
      ...prev,
      selectedCustomerId: cust.id,
      customerCompany: cust.companyName,
      customerName: cust.companyName,
      customerPhone: cust.phone || '',
      customerEmail: cust.email || ''
    }));
  };

  const handleAmcStartDateChange = (startStr: string) => {
    try {
      const d = new Date(startStr);
      d.setFullYear(d.getFullYear() + 1);
      const endStr = d.toISOString().split('T')[0];
      setAmcFormData(prev => ({
        ...prev,
        startDate: startStr,
        endDate: endStr
      }));
    } catch {
      setAmcFormData(prev => ({ ...prev, startDate: startStr }));
    }
  };

  const handleAddFleetRow = () => {
    setAmcFormData(prev => ({
      ...prev,
      equipmentFleet: [
        ...prev.equipmentFleet,
        { model: '', serialNumber: '', location: '', specs: '', condition: 'Operational' }
      ]
    }));
  };

  const handleRemoveFleetRow = (index: number) => {
    setAmcFormData(prev => ({
      ...prev,
      equipmentFleet: prev.equipmentFleet.filter((_, i) => i !== index)
    }));
  };

  const handleFleetRowChange = (index: number, field: string, value: string) => {
    setAmcFormData(prev => {
      const updated = [...prev.equipmentFleet];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, equipmentFleet: updated };
    });
  };

  const handleApplyFleetPreset = (presetType: string) => {
    let preset = { model: '', serialNumber: '', location: 'Main Plant Bay', specs: '', condition: 'Operational' };
    const yr = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    if (presetType === 'stacker') {
      preset = { model: '1.5T Full Electric Stacker (AG-STK-1530)', serialNumber: `AG-STK-${yr}-${rand}`, location: 'Warehouse Bay 1', specs: '1500 Kg @ 3.0m Lift', condition: 'Operational' };
    } else if (presetType === 'goodslift') {
      preset = { model: 'Hydraulic Goods Lift (AG-GL-2000)', serialNumber: `AG-GL-${yr}-${rand}`, location: 'Plant G+2 Floors', specs: '2000 Kg / 7m Travel', condition: 'Operational' };
    } else if (presetType === 'scissor') {
      preset = { model: 'Hydraulic Scissor Lift Table (AG-SLT-2000)', serialNumber: `AG-SLT-${yr}-${rand}`, location: 'Assembly Line 2', specs: '2000 Kg / 1200mm Stroke', condition: 'Operational' };
    } else if (presetType === 'crane') {
      preset = { model: 'Pillar Mounted Jib Crane (AG-JC-2T)', serialNumber: `AG-JC-${yr}-${rand}`, location: 'Heavy Machining Bay', specs: '2.0 Ton / 5m Arm Radius', condition: 'Operational' };
    } else if (presetType === 'tilter') {
      preset = { model: 'Hydraulic Drum Tilter & Stacker (AG-DT-350)', serialNumber: `AG-DT-${yr}-${rand}`, location: 'Chemical Loading Area', specs: '350 Kg / 210L Drum Rotator', condition: 'Operational' };
    }
    setAmcFormData(prev => ({
      ...prev,
      equipmentFleet: [...prev.equipmentFleet, preset]
    }));
  };

  const handleDispatchAmcContract = async (amc: AmcContract) => {
    try {
      setDispatchingAmc(true);
      const res = await axios.post(`/api/warranty/amcs/${amc.id}/dispatch`, {
        recipientEmail: amc.customerEmail,
        recipientPhone: amc.customerPhone
      });
      alert(res.data.message || 'AMC Agreement successfully dispatched to customer via Email & WhatsApp!');
    } catch (err: any) {
      alert(`Error dispatching AMC Agreement: ${err.response?.data?.error || err.message}`);
    } finally {
      setDispatchingAmc(false);
    }
  };

  const handleSendAmcRenewalAlert = async (amc: AmcContract) => {
    setSendingAmcId(amc.id);
    try {
      const res = await axios.post(`/api/warranty/amcs/${amc.id}/send-renewal-alert`);
      alert(`Automated WhatsApp AMC Renewal Notice successfully dispatched to ${amc.customerName} (${amc.customerPhone})!`);
      fetchData();
    } catch (err: any) {
      alert(`Error sending renewal notice: ${err.message}`);
    } finally {
      setSendingAmcId(null);
    }
  };

  const handleSelectCustomerForTicket = (customerId: string) => {
    const cust = customers.find(c => c.id === customerId);
    if (!cust) return;
    const siteAddr = cust.shippingAddresses?.[0]?.address
      ? `${cust.shippingAddresses[0].plantName ? cust.shippingAddresses[0].plantName + ': ' : ''}${cust.shippingAddresses[0].address}, ${cust.shippingAddresses[0].city || ''}`
      : cust.billingAddress || `${cust.city || ''}, ${cust.state || ''}`;

    setTicketFormData(prev => ({
      ...prev,
      selectedCustomerId: cust.id,
      customerName: cust.companyName,
      customerCompany: cust.companyName,
      contactPerson: cust.contactPerson || '',
      customerPhone: cust.phone || '',
      customerEmail: cust.email || '',
      siteAddress: siteAddr
    }));
  };

  const handleCreateTicket = async () => {
    if (!ticketFormData.customerName.trim() || !ticketFormData.issueDescription.trim()) {
      alert('Please select/enter customer name and issue description');
      return;
    }

    try {
      await axios.post('/api/warranty/tickets', ticketFormData);
      alert('Field Service / Breakdown Ticket registered successfully! Service Team Head can now allocate engineers and schedule visits.');
      setIsTicketModalOpen(false);
      setTicketFormData({
        selectedCustomerId: '',
        customerName: '',
        customerCompany: '',
        contactPerson: '',
        customerPhone: '',
        customerEmail: '',
        siteAddress: '',
        equipmentModel: '',
        machineSerialNo: '',
        callType: 'WARRANTY_BREAKDOWN',
        contractId: '',
        warrantyId: '',
        severity: 'CRITICAL',
        issueDescription: '',
        raisedByName: 'Sales / Service Desk',
        technicianName: '',
        engineerPhone: '',
        scheduledVisitDate: '',
        serviceHeadNotes: ''
      });
      fetchData();
    } catch (err: any) {
      alert(`Error creating ticket: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenManageTicket = (ticket: ServiceTicket) => {
    setManagingTicket(ticket);
    setTicketManageForm({
      status: ticket.status || 'ASSIGNED',
      callType: ticket.callType || 'WARRANTY_BREAKDOWN',
      technicianName: ticket.technicianName || '',
      engineerPhone: ticket.engineerPhone || '',
      scheduledVisitDate: ticket.scheduledVisitDate ? new Date(ticket.scheduledVisitDate).toISOString().slice(0, 16) : '',
      serviceHeadNotes: ticket.serviceHeadNotes || '',
      rootCause: ticket.rootCause || '',
      workDoneSummary: ticket.workDoneSummary || '',
      resolutionNotes: ticket.resolutionNotes || ''
    });
    setNewSparesToIssue([]);
    setSelectedSparePartId('');
    setSpareQuantity(1);
    setSpareIsFree(ticket.callType === 'WARRANTY_BREAKDOWN' || ticket.callType === 'AMC_BREAKDOWN' || ticket.callType === 'AMC_PREVENTIVE');
  };

  const handleAddSpareRowToRequisition = () => {
    if (!selectedSparePartId) return;
    const sp = spares.find(s => s.id === selectedSparePartId);
    if (!sp) return;
    setNewSparesToIssue(prev => [
      ...prev,
      {
        sparePartId: sp.id,
        partCode: sp.partCode,
        name: sp.name,
        quantity: spareQuantity,
        unitCost: sp.unitCost || sp.sellingPrice || 0,
        isFreeUnderCoverage: spareIsFree,
        shelfLocation: sp.shelfLocation || 'Central Store Rack B-04'
      }
    ]);
    setSelectedSparePartId('');
    setSpareQuantity(1);
  };

  const handleRemoveSpareRowFromRequisition = (idx: number) => {
    setNewSparesToIssue(prev => prev.filter((_, i) => i !== idx));
  };

  const handleExecuteStoreSparesIssue = async () => {
    if (!managingTicket || newSparesToIssue.length === 0) {
      alert('Please select at least one spare part item to issue from central store stock.');
      return;
    }
    try {
      setIssuingStoreSpares(true);
      const res = await axios.post(`/api/warranty/tickets/${managingTicket.id}/issue-spares`, {
        spares: newSparesToIssue,
        issuedByName: 'Central Store In-Charge (Aguatech Wagholi Plant)',
        storeNotes: `Issued for ${managingTicket.callType || 'Service Call'} ticket ${managingTicket.ticketNumber}`
      });
      alert(res.data.message || `Material Issue Note ${res.data.storeSlipNumber} generated successfully!`);
      setManagingTicket(res.data.ticket);
      setNewSparesToIssue([]);
      fetchData();
    } catch (err: any) {
      alert(`Error issuing spares: ${err.response?.data?.error || err.message}`);
    } finally {
      setIssuingStoreSpares(false);
    }
  };

  const handleSelectEmployeeForTicket = (empName: string) => {
    const emp = employees.find(e => e.name === empName);
    setTicketManageForm(prev => ({
      ...prev,
      technicianName: empName,
      engineerPhone: emp?.phone || prev.engineerPhone
    }));
  };

  const handleSaveTicketManagement = async () => {
    if (!managingTicket) return;
    try {
      setSavingTicket(true);
      await axios.patch(`/api/warranty/tickets/${managingTicket.id}`, ticketManageForm);
      alert(`Service Ticket ${managingTicket.ticketNumber} updated successfully! Scheduled visit synced with Team Outlook Calendar.`);
      setManagingTicket(null);
      fetchData();
    } catch (err: any) {
      alert(`Error updating ticket: ${err.response?.data?.error || err.message}`);
    } finally {
      setSavingTicket(false);
    }
  };

  const handleCreateAmcContract = async () => {
    if (!amcFormData.customerName.trim() || !amcFormData.contractValue) {
      alert('Please enter customer name and contract value.');
      return;
    }

    try {
      await axios.post('/api/warranty/amcs', amcFormData);
      alert('Enterprise Multi-Equipment AMC Contract registered successfully!');
      setIsAmcModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(`Error creating AMC Contract: ${err.response?.data?.error || err.message}`);
    }
  };

  // Helper to generate authentic corporate email draft per stage
  const getStageEmailTemplate = (stage: number, reminder: any, customNote?: string) => {
    if (!reminder) return { subject: '', body: '', previewSummary: '' };

    const customer = reminder.customerCompany || reminder.customerName || 'Valued Customer';
    const invNo = reminder.invoiceNumber;
    const balance = reminder.balanceAmount;
    const poRef = reminder.customerPoNumber || 'N/A';
    const formattedBalance = `₹${Number(balance || 0).toLocaleString('en-IN')}`;

    let subject = '';
    let body = '';
    let previewSummary = '';

    if (stage === 1) {
      subject = `Courtesy Intimation: Aguatech Engineers Invoice ${invNo} falling due soon`;
      previewSummary = `Gentle courtesy intimation that invoice ${invNo} for ${formattedBalance} is falling due soon. AEPL bank coordinates attached for easy clearance.`;
      body = `Dear ${customer},

Greetings from Aguatech Engineers Pvt. Ltd.!

We hope your recently ordered machinery (PO Ref: ${poRef}) is meeting your operational expectations.

This is a gentle courtesy intimation that Tax Invoice ${invNo} for ${formattedBalance} is falling due for payment clearance as per agreed commercial terms.

${customNote ? `[Operations / Accounts Note]: ${customNote}\n\n` : ''}To assist your finance department with timely processing, please find our official bank remittance coordinates below:

--------------------------------------------------
AEPL Official Bank Remittance Coordinates (NEFT / RTGS):
• Account Name: AGUATECH ENGINEERS PVT. LTD.
• Bank Name: HDFC Bank Ltd.
• Account Number: 50200064892145
• IFSC Code: HDFC0001812
• Branch: Wagholi Branch, Pune – 412207
--------------------------------------------------

Kindly share the UTR transaction confirmation once transferred so our finance desk can reconcile your account and issue the formal payment receipt.

Thank you for your valued partnership.

Warm regards,
Accounts & Commercial Recovery Desk
Aguatech Engineers Pvt. Ltd., Wagholi, Pune
Phone: +91-7030914656 / +91-7030914657
Email: marketing@aguatech.in`;
    } else if (stage === 2) {
      subject = `Follow-up: Payment Status for Invoice ${invNo} - Aguatech Engineers`;
      previewSummary = `Inquiry regarding status of invoice ${invNo} (${formattedBalance}). Kindly confirm if any supporting documentation is required to release payment.`;
      body = `Dear ${customer},

We are following up regarding Invoice ${invNo} for ${formattedBalance} which was due for payment clearance against PO Ref: ${poRef}.

We understand corporate accounts schedules vary. Could you kindly let us know if this invoice has been approved for the next payment batch, or if any supporting paperwork (e.g., signed Delivery Challan / PDI certificate / vendor bank verification) is required from our end?

${customNote ? `[Operations / Accounts Note]: ${customNote}\n\n` : ''}Bank Remittance Coordinates:
• Account Name: AGUATECH ENGINEERS PVT. LTD.
• Bank Name: HDFC Bank Ltd. | A/C: 50200064892145 | IFSC: HDFC0001812
• Branch: Wagholi Branch, Pune – 412207

Please update us with the tentative payment release date at your earliest convenience.

With best regards,
Commercial Recovery Desk
Aguatech Engineers Pvt. Ltd., Wagholi, Pune
Phone: +91-7030914656 / +91-7030914657
Email: marketing@aguatech.in`;
    } else if (stage === 3) {
      subject = `Accounts Reconciliation: Outstanding Invoice ${invNo} - Aguatech Engineers Pvt. Ltd.`;
      previewSummary = `Accounts reconciliation request for overdue invoice ${invNo} (${formattedBalance}). Please advise the tentative payment release date.`;
      body = `Dear Accounts & Finance Team (${customer}),

We are writing to reconcile our accounts regarding Invoice ${invNo} dated ${new Date(reminder.invoiceDate || Date.now()).toLocaleDateString('en-IN')} for ${formattedBalance}, which is currently overdue in our ledgers against PO ${poRef}.

As a specialized capital machinery manufacturer, predictable cash cycles ensure smooth spare parts supply and timely scheduling of field service visits.

${customNote ? `[Operations / Accounts Note]: ${customNote}\n\n` : ''}We request your review of this pending balance. Kindly advise the tentative payment release date or forward the UTR transaction reference if payment has already been scheduled.

Official Remittance Coordinates:
• Account Name: AGUATECH ENGINEERS PVT. LTD.
• Bank Name: HDFC Bank Ltd. | A/C: 50200064892145 | IFSC: HDFC0001812
• Branch: Wagholi Branch, Pune – 412207

Looking forward to your prompt response.

Warm regards,
Finance & Accounts Department
Aguatech Engineers Pvt. Ltd., Pune
Phone: +91-7030914656 / +91-7030914657
Email: marketing@aguatech.in`;
    } else {
      subject = `IMPORTANT: Overdue Balance Clearance for ${customer} (Invoice Ref: ${invNo})`;
      previewSummary = `Executive escalation: Invoice ${invNo} (${formattedBalance}) remains pending > 30 days. Clearance requested to prevent PM visit or warranty dispatch holds.`;
      body = `Dear Management / Accounts In-Charge,

Despite previous reminders, Invoice ${invNo} amounting to ${formattedBalance} remains pending and overdue in our accounts for over 30 days against PO Ref: ${poRef}.

In accordance with our commercial policy, long-pending overdue balances may impact the dispatch of upcoming routine Preventive Maintenance (PM) service visits or ongoing warranty clearances.

${customNote ? `[Management Escalation Note]: ${customNote}\n\n` : ''}We value our relationship and request you release the outstanding payment via RTGS/NEFT this week and forward the UTR transaction reference.

Official Remittance Coordinates:
• Account Name: AGUATECH ENGINEERS PVT. LTD.
• Bank Name: HDFC Bank Ltd. | Wagholi Branch, Pune
• Account Number: 50200064892145 | IFSC: HDFC0001812

Please reply with the UTR transaction receipt once transferred so our finance desk can formally issue your payment receipt.

Yours sincerely,
Executive Finance Desk
Aguatech Engineers Pvt. Ltd., Wagholi Works, Pune
Phone: +91-7030914656 / +91-7030914657
Email: marketing@aguatech.in`;
    }

    return { subject, body, previewSummary };
  };

  const getStageWhatsAppTemplate = (stage: number, reminder: any, customNote?: string) => {
    if (!reminder) return '';
    const customer = reminder.customerCompany || reminder.customerName || 'Valued Customer';
    const invNo = reminder.invoiceNumber;
    const formattedBalance = `₹${Number(reminder.balanceAmount || 0).toLocaleString('en-IN')}`;

    if (stage === 1) {
      return `*Courtesy Intimation - Aguatech Engineers*\n\nDear ${customer},\nThis is a gentle reminder that Tax Invoice *${invNo}* for *${formattedBalance}* is falling due soon.\n\n*Bank Coordinates for RTGS/NEFT:*\n• HDFC Bank Ltd. | Wagholi, Pune\n• A/C: 50200064892145 | IFSC: HDFC0001812\n\n${customNote ? `Note: ${customNote}\n\n` : ''}Kindly reply with the UTR number once processed. Thank you!`;
    } else if (stage === 2) {
      return `*Payment Follow-up - Aguatech Engineers*\n\nDear ${customer},\nFollowing up on Invoice *${invNo}* for *${formattedBalance}* which was due for payment.\n\nKindly confirm if this is approved in the next payment run or if any DC / PDI documents are needed from our side.\n\n*Bank:* HDFC Bank | A/C: 50200064892145 | IFSC: HDFC0001812\n\nThank you!`;
    } else if (stage === 3) {
      return `*Accounts Reconciliation - Aguatech Engineers*\n\nDear Accounts Team (${customer}),\nInvoice *${invNo}* for *${formattedBalance}* is overdue in our ledgers. Kindly advise the tentative payment release date so we can update our books.\n\n*Bank Remittance:*\nHDFC Bank | A/C: 50200064892145 | IFSC: HDFC0001812\n\nThank you!`;
    } else {
      return `*URGENT: Executive Notice - Aguatech Engineers*\n\nDear Management (${customer}),\nInvoice *${invNo}* for *${formattedBalance}* is pending overdue for >30 days. To avoid holds on scheduled PM service visits or warranty clearances, kindly release via RTGS/NEFT this week.\n\n*Bank:* HDFC Bank | A/C: 50200064892145 | IFSC: HDFC0001812\n\nPlease share UTR once initiated.`;
    }
  };

  const handleOpenPaymentReminder = (r: any) => {
    const defaultStage = r.overdueDays > 30 ? 4 : r.overdueDays > 15 ? 3 : r.overdueDays > 0 ? 2 : 1;
    setSelectedPaymentReminder(r);
    setReminderStage(defaultStage);
    setRecipientEmailInput(r.customerEmail || 'accounts@tatamotors.com');
    setRecipientPhoneInput(r.customerPhone || '');
    setCcEmailInput('marketing@aguatech.in');
    setReminderNotes('');
    setIsEditingDraft(false);
    setReminderChannel('EMAIL');

    const template = getStageEmailTemplate(defaultStage, r, '');
    setDraftSubject(template.subject);
    setDraftBody(template.body);
  };

  const handleSelectStage = (newStage: number) => {
    setReminderStage(newStage);
    if (selectedPaymentReminder) {
      const template = getStageEmailTemplate(newStage, selectedPaymentReminder, reminderNotes);
      setDraftSubject(template.subject);
      setDraftBody(template.body);
      setIsEditingDraft(false);
    }
  };

  const handleNotesChange = (notes: string) => {
    setReminderNotes(notes);
    if (!isEditingDraft && selectedPaymentReminder) {
      const template = getStageEmailTemplate(reminderStage, selectedPaymentReminder, notes);
      setDraftSubject(template.subject);
      setDraftBody(template.body);
    }
  };

  const handleSendPaymentReminder = async () => {
    if (!selectedPaymentReminder) return;
    try {
      setSendingReminder(true);
      const res = await axios.post('/api/warranty/payment-recovery/send-reminder', {
        invoiceId: selectedPaymentReminder.id,
        recipientEmail: recipientEmailInput || selectedPaymentReminder.customerEmail,
        recipientPhone: recipientPhoneInput || selectedPaymentReminder.customerPhone,
        stage: reminderStage,
        customNotes: reminderNotes,
        customSubject: draftSubject,
        customBody: draftBody,
        ccEmail: ccEmailInput
      });

      setReminderSuccess(`Reminder dispatched: ${res.data.message}`);
      setTimeout(() => {
        setReminderSuccess(null);
        setSelectedPaymentReminder(null);
      }, 3500);
      fetchReceivables();
    } catch (err: any) {
      alert(`Error dispatching reminder: ${err.response?.data?.error || err.message}`);
    } finally {
      setSendingReminder(false);
    }
  };

  // Filtered lists for live search across service & warranty tabs
  const filteredAmcs = amcs.filter((amc: any) => {
    if (!serviceSearchTerm.trim()) return true;
    const term = serviceSearchTerm.toLowerCase();
    return (
      amc.contractNumber?.toLowerCase().includes(term) ||
      amc.customerName?.toLowerCase().includes(term) ||
      amc.customerCompany?.toLowerCase().includes(term) ||
      amc.customerPhone?.toLowerCase().includes(term) ||
      amc.contractType?.toLowerCase().includes(term) ||
      amc.renewalStatus?.toLowerCase().includes(term) ||
      amc.machineSerial?.product?.name?.toLowerCase().includes(term) ||
      amc.machineSerial?.serialNumber?.toLowerCase().includes(term)
    );
  });

  const filteredWarranties = warranties.filter((w) => {
    if (!serviceSearchTerm.trim()) return true;
    const term = serviceSearchTerm.toLowerCase();
    return (
      w.machineSerial?.serialNumber?.toLowerCase().includes(term) ||
      w.customerName?.toLowerCase().includes(term) ||
      w.customerPhone?.toLowerCase().includes(term) ||
      w.machineSerial?.product?.name?.toLowerCase().includes(term)
    );
  });

  const filteredTickets = tickets.filter((t) => {
    const matchesStatus = ticketStatusFilter === 'ALL' || t.status === ticketStatusFilter;
    if (!matchesStatus) return false;
    if (!serviceSearchTerm.trim()) return true;
    const term = serviceSearchTerm.toLowerCase();
    return (
      t.ticketNumber?.toLowerCase().includes(term) ||
      t.customerName?.toLowerCase().includes(term) ||
      t.customerCompany?.toLowerCase().includes(term) ||
      t.customerPhone?.toLowerCase().includes(term) ||
      t.siteAddress?.toLowerCase().includes(term) ||
      t.equipmentModel?.toLowerCase().includes(term) ||
      t.machineSerialNo?.toLowerCase().includes(term) ||
      t.issueDescription?.toLowerCase().includes(term) ||
      t.technicianName?.toLowerCase().includes(term) ||
      t.callType?.toLowerCase().includes(term) ||
      t.status?.toLowerCase().includes(term)
    );
  });

  const serviceQuotations = quotations.filter((q) => {
    if (q.quotationNumber && q.quotationNumber.includes('SRV')) return true;
    if (q.specificationsNotes) {
      try {
        const parsed = JSON.parse(q.specificationsNotes);
        if (parsed.quotationType === 'SERVICE_REPAIR') return true;
      } catch (e) { }
    }
    return false;
  });

  const filteredServiceQuotations = serviceQuotations.filter((q) => {
    const matchesStatus = serviceQuoteFilter === 'ALL' || q.status === serviceQuoteFilter;
    if (!matchesStatus) return false;
    if (!serviceSearchTerm.trim()) return true;
    const term = serviceSearchTerm.toLowerCase();
    let specsStr = '';
    try {
      if (q.specificationsNotes) {
        const parsed = JSON.parse(q.specificationsNotes);
        specsStr = `${parsed.problemDescription || ''} ${parsed.chargeableReason || ''} ${parsed.equipmentDetails?.equipmentName || ''} ${parsed.equipmentDetails?.makeBrand || ''} ${parsed.equipmentDetails?.serialNo || ''}`;
      }
    } catch (e) { }
    return (
      q.quotationNumber?.toLowerCase().includes(term) ||
      q.customerName?.toLowerCase().includes(term) ||
      q.customerCompany?.toLowerCase().includes(term) ||
      q.customerPhone?.toLowerCase().includes(term) ||
      specsStr.toLowerCase().includes(term)
    );
  });

  const filteredReceivables = receivables.filter((r) => {
    if (!serviceSearchTerm.trim()) return true;
    const term = serviceSearchTerm.toLowerCase();
    return (
      r.invoiceNumber?.toLowerCase().includes(term) ||
      r.customerCompany?.toLowerCase().includes(term) ||
      r.customerName?.toLowerCase().includes(term) ||
      r.customerPhone?.toLowerCase().includes(term) ||
      r.customerPoNumber?.toLowerCase().includes(term) ||
      r.assignedSalesRep?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Post-Sales, Warranty & AMC Service Hub</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              Enterprise Lifecycle & Recovery
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Multi-equipment warranties, comprehensive enterprise AMC fleet contracts, field ticketing & automated polite payment recovery.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs gap-1">
          <button
            onClick={() => setActiveTab('amc')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'amc' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>AMC Contracts ({amcs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('warranty')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'warranty' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Active Warranties ({warranties.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'tickets' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Service Desk ({tickets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('service_reports')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'service_reports' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Service Reports ({serviceReports.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('service_quotes')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'service_quotes' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Repair Quotations ({serviceQuotations.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'payments' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payment Recovery ({receivables.length})</span>
          </button>
        </div>
      </div>

      {/* 1. AMC Management Tab */}
      {activeTab === 'amc' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Smart AMC Retention Engine: </strong>
                Contracts expiring within 30 days trigger automated WhatsApp & Email renewal quotations directly to client maintenance leads.
              </span>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search contract, client, serial..."
                  value={serviceSearchTerm}
                  onChange={(e) => setServiceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                />
                {serviceSearchTerm && (
                  <button onClick={() => setServiceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {serviceSearchTerm ? `${filteredAmcs.length} of ${amcs.length}` : `${amcs.length} AMC`}
              </span>
              <button
                onClick={() => setIsAmcModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-600/30 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ New Multi-Equipment AMC</span>
              </button>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-270px)] min-h-[350px] border border-slate-800 rounded-2xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1570px] table-fixed">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '170px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '310px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Contract No.</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Contract Type</th>
                  <th className="py-3 px-4">Fleet Covered</th>
                  <th className="py-3 px-4 text-right">Contract Value</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">PM & Breakdown Scope</th>
                  <th className="py-3 px-4 text-center">Renewal Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredAmcs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No AMC contracts found matching "{serviceSearchTerm}".
                      <button onClick={() => setServiceSearchTerm('')} className="ml-2 text-amber-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredAmcs.map((amc: any) => {
                    let fleetCount = 1;
                    try {
                      if (amc.equipmentFleetJson) {
                        const fleet = JSON.parse(amc.equipmentFleetJson);
                        if (Array.isArray(fleet)) fleetCount = fleet.length;
                      }
                    } catch (e) { }

                    return (
                      <tr key={amc.id} className="hover:bg-slate-850/60 group">
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                          {amc.contractNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white whitespace-nowrap">{amc.customerCompany || amc.customerName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{amc.customerPhone}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-300 border border-slate-700 whitespace-nowrap">
                            {amc.contractType || 'COMPREHENSIVE'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200">
                            {fleetCount > 1 ? `${fleetCount} Equipment Fleet` : (amc.machineSerial?.product?.name || '1 Equipment')}
                          </div>
                          <div className="font-mono text-[10px] text-emerald-400 truncate max-w-[180px]">
                            {amc.machineSerial?.serialNumber || 'Multi-Asset Covered'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-white whitespace-nowrap">
                          ₹{amc.contractValue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {new Date(amc.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                          <div>{amc.visitsDoneCount} / {amc.preventiveVisitsCount} PM Visits</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[150px]">{amc.breakdownVisitsIncluded || 'Priority Breakdown'}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap ${amc.renewalStatus === 'EXPIRING_SOON'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            }`}>
                            {amc.renewalStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedPrintAmc(amc)}
                              title="View & Print Official AMC Contract"
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-slate-700"
                            >
                              <Printer className="w-3.5 h-3.5 text-blue-400" />
                              <span>Print Contract</span>
                            </button>
                            <button
                              onClick={() => handleOpenServiceReportForAmc(amc)}
                              title="Generate Scheduled PM Service Report for this AMC"
                              className="px-2 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-cyan-500/30"
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              <span>PM Report</span>
                            </button>
                            <button
                              onClick={() => handleDispatchAmcContract(amc)}
                              disabled={dispatchingAmc}
                              title="Dispatch AMC Agreement via Email & WhatsApp"
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-emerald-500/30"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Send Agreement</span>
                            </button>
                            <button
                              onClick={() => handleSendAmcRenewalAlert(amc)}
                              disabled={sendingAmcId === amc.id}
                              title="Send Automated WhatsApp Renewal Notice"
                              className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow-md shadow-amber-600/20"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>{sendingAmcId === amc.id ? 'Sending...' : 'Renewal'}</span>
                            </button>
                            <button
                              onClick={() => handleOpenEditAmc(amc)}
                              title="Edit AMC Contract Details"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingAmc(amc)}
                              title="Delete / Void AMC Contract (with audit log)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Warranties Tab */}
      {activeTab === 'warranty' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Factory Warranty Assurance: </strong>
                All dispatched equipment includes 12 months comprehensive warranty against manufacturing defects. Real-time countdown tracks warranty validity.
              </span>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search serial, client, model..."
                  value={serviceSearchTerm}
                  onChange={(e) => setServiceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                {serviceSearchTerm && (
                  <button onClick={() => setServiceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {serviceSearchTerm ? `${filteredWarranties.length} of ${warranties.length}` : `${warranties.length} Warranties`}
              </span>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-x-auto border border-slate-800">
            <table className="w-full text-left text-xs min-w-[1250px] table-fixed">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '240px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Serial Number</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Equipment Model</th>
                  <th className="py-3 px-4">Dispatch & Start</th>
                  <th className="py-3 px-4">Warranty End</th>
                  <th className="py-3 px-4">Timeline Countdown</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredWarranties.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No warranty records found matching "{serviceSearchTerm}".
                      <button onClick={() => setServiceSearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredWarranties.map((w) => {
                    const daysLeft = Math.ceil((new Date(w.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    const isExpiring = daysLeft > 0 && daysLeft <= 60;
                    const isExpired = daysLeft <= 0;

                    return (
                      <tr key={w.id} className="hover:bg-slate-850/40">
                        <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                          <div>{w.machineSerial?.serialNumber || 'AG-MACH-SERIAL'}</div>
                          {w.salesOrderNumber && (
                            <div className="text-[10px] text-cyan-300 font-normal mt-0.5">SO / Project: {w.salesOrderNumber}</div>
                          )}
                          {w.certificateNumber && (
                            <div className="text-[10px] text-slate-400 font-normal">{w.certificateNumber}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white">{w.customerName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{w.customerPhone}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-200">{w.machineSerial?.product?.name || 'MHE Equipment'}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          {new Date(w.startDate).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-emerald-400 font-semibold">
                          {new Date(w.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${isExpired
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              : isExpiring
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            }`}>
                            {isExpired ? 'EXPIRED' : isExpiring ? `EXPIRING (${daysLeft}d left)` : `ACTIVE (${daysLeft}d left)`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                            <button
                              onClick={() => setSelectedCertificateWarranty(w)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 shadow-md"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Certificate</span>
                            </button>
                            <button
                              onClick={() => handleOpenServiceReportForWarranty(w)}
                              title="Generate I&C / Field Service Report for this Machinery"
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-cyan-500/30"
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              <span>Service Report</span>
                            </button>
                            <button
                              onClick={() => handleOpenEditWarranty(w)}
                              title="Edit Warranty details"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingWarranty(w)}
                              title="Delete / Void Warranty (with audit log)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Service Tickets Tab */}
      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <span>Active Field Service & Breakdown Tickets</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                  {tickets.length} Registered
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Track full lifecycle: Call origin (Warranty vs AMC vs Paid), central store spare parts issuance, engineer site allocation, and calendar synchronization.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Filter pills */}
              <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px] flex-wrap gap-0.5">
                {(['ALL', 'OPEN', 'ASSIGNED', 'SPARES_ISSUED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((st) => {
                  const count = st === 'ALL' ? tickets.length : tickets.filter(t => t.status === st).length;
                  return (
                    <button
                      key={st}
                      onClick={() => setTicketStatusFilter(st)}
                      className={`px-2 py-1 rounded-md font-semibold transition-all flex items-center gap-1 ${ticketStatusFilter === st
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      <span>{st.replace(/_/g, ' ')}</span>
                      <span className="text-[10px] opacity-75 font-mono">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <div className="relative w-48 sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search tickets, client, engineer..."
                  value={serviceSearchTerm}
                  onChange={(e) => setServiceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {serviceSearchTerm && (
                  <button onClick={() => setServiceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                onClick={handleOpenNewServiceQuoteModal}
                className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-purple-600/20 shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>+ New Repair Quotation</span>
              </button>

              <button
                onClick={() => setIsTicketModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Raise Service Ticket</span>
              </button>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-270px)] min-h-[350px] border border-slate-800 rounded-2xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1850px] table-fixed">
              <colgroup>
                <col style={{ width: '140px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '100px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '370px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Ticket Ref & Origin</th>
                  <th className="py-3 px-4">Customer & Site Address</th>
                  <th className="py-3 px-4">Contact Person & Phone</th>
                  <th className="py-3 px-4">Equipment & Serial No.</th>
                  <th className="py-3 px-4">Reported Issue</th>
                  <th className="py-3 px-4 text-center">Severity</th>
                  <th className="py-3 px-4">Assigned Engineer & Visit</th>
                  <th className="py-3 px-4">Central Spares Issued</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      No service tickets found matching "{serviceSearchTerm}".
                      <button onClick={() => setServiceSearchTerm('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((t) => {
                    const cType = t.callType || 'WARRANTY_BREAKDOWN';
                    let sparesList: any[] = [];
                    try {
                      if (t.sparesIssuedJson) sparesList = JSON.parse(t.sparesIssuedJson);
                    } catch (e) { }

                    return (
                      <tr key={t.id} className="hover:bg-slate-850/60 group">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-blue-400">{t.ticketNumber}</div>
                          <div className="mt-1">
                            {cType === 'WARRANTY_BREAKDOWN' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                WARNTY CALL
                              </span>
                            )}
                            {cType === 'AMC_BREAKDOWN' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                AMC BREAKDOWN
                              </span>
                            )}
                            {cType === 'AMC_PREVENTIVE' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                AMC PM VISIT
                              </span>
                            )}
                            {cType === 'PAID_BREAKDOWN' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                PAID VISIT
                              </span>
                            )}
                            {cType === 'INSTALLATION_COMMISSIONING' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                ERECTION / COMM
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white whitespace-nowrap">{t.customerCompany || t.customerName}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 max-w-[200px] truncate" title={t.siteAddress || 'Works Pune'}>
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{t.siteAddress || 'Factory Site'}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200">{t.contactPerson || 'Site In-charge'}</div>
                          {t.customerPhone ? (
                            <a
                              href={`tel:${t.customerPhone}`}
                              className="text-[11px] text-blue-400 hover:underline font-mono flex items-center gap-1"
                            >
                              <PhoneCall className="w-3 h-3 text-emerald-400" />
                              <span>{t.customerPhone}</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200 truncate max-w-[170px]">
                            {t.equipmentModel || t.machineSerial?.product?.name || 'MHE Machinery'}
                          </div>
                          <div className="font-mono text-[10px] text-emerald-400">
                            {t.machineSerialNo || t.machineSerial?.serialNumber || 'S/N: Not Specified'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 max-w-[190px]">
                          <p className="line-clamp-2 text-xs" title={t.issueDescription}>{t.issueDescription}</p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${t.severity === 'CRITICAL'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse'
                              : t.severity === 'HIGH'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                            }`}>
                            {t.severity}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200 flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-blue-400" />
                            <span>{t.technicianName || <span className="text-amber-400 text-[11px] italic">Unassigned</span>}</span>
                          </div>
                          {t.scheduledVisitDate ? (
                            <div className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(t.scheduledVisitDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] text-slate-500">Visit: Not Scheduled</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {t.storeSlipNumber ? (
                            <div>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1 w-fit font-bold">
                                <Package className="w-3 h-3 text-purple-400" />
                                <span>{t.storeSlipNumber}</span>
                              </span>
                              <div className="text-[10px] text-slate-400 mt-1">
                                {sparesList.length} item(s) issued
                                {t.billableToCustomer ? <span className="text-amber-400 font-bold ml-1">· ₹{t.billableToCustomer}</span> : <span className="text-emerald-400 font-semibold ml-1">· Free Coverage</span>}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-500 italic">No store issue yet</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${t.status === 'RESOLVED' || t.status === 'CLOSED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : t.status === 'IN_PROGRESS'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : t.status === 'SPARES_ISSUED'
                                  ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                                  : t.status === 'ASSIGNED'
                                    ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}>
                            {t.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap min-w-[370px]">
                          <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                            {t.storeSlipNumber && (
                              <button
                                onClick={() => setSelectedStoreSlipTicket(t)}
                                title="Print Material Store Issue Slip (MIN)"
                                className="px-2 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-purple-500/30 shrink-0"
                              >
                                <Package className="w-3 h-3" />
                                <span>Store Slip</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenServiceReportForTicket(t)}
                              title="Generate Official Service / I&C Report for this Ticket"
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-cyan-500/30 shrink-0"
                            >
                              <ClipboardList className="w-3 h-3" />
                              <span>Service Report</span>
                            </button>
                            <button
                              onClick={() => handleOpenServiceQuoteModalForTicket(t)}
                              title="Generate Chargeable Service / Repair Quotation"
                              className="px-2.5 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-purple-500/30 shrink-0"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Service Quote</span>
                            </button>
                            <button
                              onClick={() => handleOpenManageTicket(t)}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] flex items-center gap-1.5 shadow-md shadow-blue-600/20 shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Assign / Manage</span>
                            </button>
                            <button
                              onClick={() => setDeletingTicket(t)}
                              title="Delete / Void Service Ticket (with audit trail)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 shrink-0 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Chargeable Service Repair Quotations Tab */}
      {activeTab === 'service_quotes' && (
        <div className="space-y-4">
          {/* Header & KPI Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-purple-400 font-semibold flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>Total Repair Estimates</span>
              </div>
              <div className="text-2xl font-black text-white mt-1">
                {serviceQuotations.length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Chargeable Site Repairs & Spares</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Total Quoted Value</span>
              </div>
              <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">
                ₹{serviceQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Incl. 18% GST (Spares + Labor)</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-blue-400 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>PO Received</span>
              </div>
              <div className="text-2xl font-black text-white mt-1">
                {serviceQuotations.filter(q => q.status === 'ACCEPTED' || q.status === 'INVOICED' || q.status === 'PAID_CLOSED').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Authorized Orders</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" />
                <span>Closed & Paid</span>
              </div>
              <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">
                {serviceQuotations.filter(q => q.status === 'PAID_CLOSED').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Order-to-Cash Complete</div>
            </div>
          </div>

          {/* Action & Filter Toolbar */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'DRAFT', 'SENT', 'ACCEPTED', 'INVOICED', 'PAID_CLOSED', 'REJECTED'] as const).map((st) => {
                const count = st === 'ALL' ? serviceQuotations.length : serviceQuotations.filter(q => q.status === st).length;
                let label = st.replace(/_/g, ' ');
                if (st === 'ACCEPTED') label = 'PO Recvd';
                if (st === 'PAID_CLOSED') label = 'Paid & Closed';
                return (
                  <button
                    key={st}
                    onClick={() => setServiceQuoteFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${serviceQuoteFilter === st
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                      }`}
                  >
                    <span>{label}</span>
                    <span className="text-[10px] opacity-75 font-mono">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search quote ref, client, model..."
                  value={serviceSearchTerm}
                  onChange={(e) => setServiceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
                {serviceSearchTerm && (
                  <button onClick={() => setServiceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                onClick={handleOpenNewServiceQuoteModal}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-purple-600/30 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ New Repair Quotation</span>
              </button>
            </div>
          </div>

          {/* Quotations Table */}
          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)] min-h-[350px] border border-slate-800 rounded-2xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1840px] table-fixed">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '210px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '240px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '460px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Quote Ref & Date</th>
                  <th className="py-3 px-4">Customer & Site Address</th>
                  <th className="py-3 px-4">Equipment Details</th>
                  <th className="py-3 px-4">Problem / Chargeable Reason</th>
                  <th className="py-3 px-4 text-center">Spares / Items</th>
                  <th className="py-3 px-4 text-right">Grand Total (₹)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredServiceQuotations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="w-8 h-8 text-slate-600" />
                        <span className="text-slate-400 font-semibold">No service repair quotations found.</span>
                        <p className="text-[11px] text-slate-500 max-w-md text-center">
                          Generate formal estimates for chargeable on-site repairs, out-of-warranty machines, third-party global equipment, or customer-damaged components.
                        </p>
                        <button
                          onClick={handleOpenNewServiceQuoteModal}
                          className="mt-2 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Create First Repair Quotation</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredServiceQuotations.map((q) => {
                    let specs: any = {};
                    try {
                      if (q.specificationsNotes) specs = JSON.parse(q.specificationsNotes);
                    } catch (e) { }
                    const eq = specs.equipmentDetails || {};
                    const isTestQuote = specs.isTestEntry === true || specs.isTest === true || (
                      specs.isTestEntry !== false && (
                        String(q.quotationNumber || '').includes('SRV-0001') ||
                        String(q.quotationNumber || '').includes('SRV-0002') ||
                        /TEST[\s_-]*ENTRY|\[TEST\]/i.test(q.specificationsNotes || '') ||
                        /\b(test|dummy|demo|sample)\b/i.test(q.customerCompany || q.customerName || '')
                      )
                    );

                    return (
                      <tr key={q.id} className={`${isTestQuote ? 'bg-amber-950/15 border-l-2 border-l-amber-400 hover:bg-amber-950/25' : 'hover:bg-slate-850/60'} group`}>
                        <td className="py-3.5 px-4 font-mono">
                          <div className="font-bold text-purple-400">{q.quotationNumber}</div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(q.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </div>
                          {isTestQuote && (
                            <span className="inline-block mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 whitespace-nowrap">
                              🧪 Test Entry
                            </span>
                          )}
                          {specs.ticketNumber && (
                            <div className="text-[9px] text-blue-400 flex items-center gap-1 mt-0.5">
                              <Wrench className="w-2.5 h-2.5" />
                              <span>Ticket: {specs.ticketNumber}</span>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white whitespace-nowrap truncate max-w-[200px]" title={q.customerCompany || q.customerName}>
                            {q.customerCompany || q.customerName}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 truncate max-w-[200px]" title={q.customerAddress || 'Factory Site'}>
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{q.customerAddress || 'Plant Works'}</span>
                          </div>
                          {q.customerPhone && (
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {q.customerPhone}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200 truncate max-w-[200px]" title={eq.equipmentName || 'MHE Equipment'}>
                            {eq.equipmentName || 'MHE Equipment'}
                          </div>
                          <div className="text-[11px] text-cyan-300 flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold">{eq.makeBrand || 'Aguatech'}</span>
                            {eq.modelNo && <span className="text-slate-400">· {eq.modelNo}</span>}
                          </div>
                          {eq.serialNo && (
                            <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                              S/N: {eq.serialNo}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-xs text-slate-300 line-clamp-2" title={specs.problemDescription || 'Breakdown repair'}>
                            {specs.problemDescription || 'Breakdown repair & spare parts replacement'}
                          </div>
                          <div className="text-[10px] text-amber-400 font-medium mt-1 truncate" title={specs.chargeableReason || 'Chargeable Service'}>
                            {specs.chargeableReason || 'Out-of-Warranty / Customer Damaged'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                            {q.items?.length || 0} line(s)
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono">
                          <div className="font-black text-emerald-400 text-sm">
                            ₹{q.grandTotal?.toLocaleString('en-IN') || '0'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            (Base: ₹{q.taxableAmount?.toLocaleString('en-IN') || '0'})
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${q.status === 'PAID_CLOSED'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : q.status === 'INVOICED'
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                : q.status === 'ACCEPTED'
                                  ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                  : q.status === 'SENT'
                                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                                    : q.status === 'REJECTED'
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            }`}>
                            {q.status === 'PAID_CLOSED' && '✓ CLOSED (PAID)'}
                            {q.status === 'INVOICED' && '🧾 INVOICED'}
                            {q.status === 'ACCEPTED' && '📋 PO RECEIVED'}
                            {q.status === 'SENT' && 'SENT TO CLIENT'}
                            {q.status === 'DRAFT' && 'DRAFT ESTIMATE'}
                            {q.status === 'REJECTED' && 'REJECTED'}
                            {!['PAID_CLOSED', 'INVOICED', 'ACCEPTED', 'SENT', 'DRAFT', 'REJECTED'].includes(q.status) && q.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap min-w-[420px]">
                          <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                            {/* Workflow Stage Buttons */}
                            {(q.status === 'DRAFT' || q.status === 'SENT') && (
                              <button
                                onClick={() => {
                                  setPoModalQuote(q);
                                  setPoFormData({
                                    customerPoNumber: '',
                                    customerPoDate: new Date().toISOString().split('T')[0],
                                    advanceReceived: Math.round((q.grandTotal || 0) * 0.5),
                                    notes: ''
                                  });
                                }}
                                title="Mark Customer Purchase Order Received"
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 hover:text-white font-bold text-[11px] flex items-center gap-1 border border-amber-500/40 shrink-0 transition"
                              >
                                <CheckSquare className="w-3 h-3" />
                                <span>Mark PO Recvd</span>
                              </button>
                            )}

                            {q.status === 'ACCEPTED' && (
                              <button
                                onClick={() => {
                                  setInvoiceModalQuote(q);
                                  setInvoiceFormData({
                                    transporterName: 'Field Service Engineer Van / Hand Delivery',
                                    vehicleNumber: 'MH-12-SRV-01',
                                    notes: `Service & repair completion invoice for Quote ${q.quotationNumber}`
                                  });
                                }}
                                title="Issue GST Tax Invoice upon repair completion"
                                className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 hover:text-white font-bold text-[11px] flex items-center gap-1 border border-cyan-500/40 shrink-0 transition"
                              >
                                <FileCheck className="w-3 h-3" />
                                <span>Issue GST Invoice</span>
                              </button>
                            )}

                            {q.status === 'INVOICED' && (
                              <button
                                onClick={() => {
                                  setPaymentModalQuote(q);
                                  setPaymentFormData({
                                    amount: q.grandTotal || 0,
                                    paymentDate: new Date().toISOString().split('T')[0],
                                    paymentMode: 'NEFT_RTGS',
                                    utrNumber: '',
                                    notes: `Full payment for service repair ${q.quotationNumber}`
                                  });
                                }}
                                title="Record Payment Received from Customer"
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 hover:text-white font-bold text-[11px] flex items-center gap-1 border border-emerald-500/40 shrink-0 transition"
                              >
                                <CreditCard className="w-3 h-3" />
                                <span>Record Payment</span>
                              </button>
                            )}

                            {q.status === 'PAID_CLOSED' && (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-[10px] border border-emerald-500/30 flex items-center gap-1 shrink-0">
                                <Check className="w-3 h-3" />
                                <span>Settled</span>
                              </span>
                            )}

                            {/* Share & Print */}
                            <button
                              onClick={() => handleShareServiceQuoteWhatsApp(q)}
                              title="Share Quote on WhatsApp"
                              className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 hover:text-white border border-emerald-500/30 shrink-0 transition"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleSendServiceQuoteEmail(q)}
                              title="Email Quotation PDF"
                              className="p-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 hover:text-white border border-blue-500/30 shrink-0 transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setViewingServiceQuote(q)}
                              title="View & Print Official Quotation"
                              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-md shadow-purple-600/20 shrink-0"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>View / Print</span>
                            </button>

                            <button
                              onClick={() => handleOpenEditServiceQuote(q)}
                              title="Edit Service Quotation & Scope"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 shrink-0 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleToggleServiceQuoteTestFlag(q, isTestQuote)}
                              title={isTestQuote ? 'Unmark Test Entry flag' : 'Mark & highlight as Test Entry (excluded from Key Quotations)'}
                              className={`px-2 py-1 rounded-lg font-bold text-[10px] border shrink-0 transition ${
                                isTestQuote
                                  ? 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border-amber-500/40'
                                  : 'bg-slate-800 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 border-slate-700'
                              }`}
                            >
                              {isTestQuote ? '🧪 Test' : 'Mark Test'}
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => setDeletingQuote(q)}
                              title="Delete / Void Quotation (with audit log)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 shrink-0 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Payment Recovery Hub Tab */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* Receivables Summary Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-slate-400 font-semibold">Total Outstanding</div>
              <div className="text-xl font-bold text-white mt-1">
                ₹{receivablesSummary.totalReceivable?.toLocaleString('en-IN') || '0'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{receivablesSummary.totalInvoices || 0} Total Invoices</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-amber-400 font-semibold">Overdue (1 - 30 Days)</div>
              <div className="text-xl font-bold text-amber-400 mt-1">
                ₹{((receivablesSummary.bucket_1_15 || 0) + (receivablesSummary.bucket_16_30 || 0)).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Stage 1 & 2 Polite Reminders</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-rose-400 font-semibold">Critical Overdue (&gt; 30 Days)</div>
              <div className="text-xl font-bold text-rose-400 mt-1">
                ₹{((receivablesSummary.bucket_31_60 || 0) + (receivablesSummary.bucket_60_plus || 0)).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-rose-400/80 mt-1">Stage 3 & 4 Escalation Notices</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-emerald-400 font-semibold">Current (Not Overdue)</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">
                ₹{receivablesSummary.currentBucket?.toLocaleString('en-IN') || '0'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Within Credit Days</div>
            </div>
          </div>

          {/* Outstanding Invoices Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-400" />
                  <span>Outstanding Invoices & Aging Receivables</span>
                </h3>
                <p className="text-xs text-slate-400">Aging buckets with 1-click polite corporate payment intimations via Email & WhatsApp</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search invoice, client, rep..."
                    value={serviceSearchTerm}
                    onChange={(e) => setServiceSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  {serviceSearchTerm && (
                    <button onClick={() => setServiceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                  {serviceSearchTerm ? `${filteredReceivables.length} of ${receivables.length}` : `${receivables.length} Invoices`}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1360px] table-fixed">
                <colgroup>
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '220px' }} />
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '280px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Invoice No.</th>
                    <th className="py-3 px-4">Client Company</th>
                    <th className="py-3 px-4">Customer PO Ref</th>
                    <th className="py-3 px-4">Assigned Sales / Rep</th>
                    <th className="py-3 px-4">Total Amount</th>
                    <th className="py-3 px-4">Balance Outstanding</th>
                    <th className="py-3 px-4">Aging / Overdue</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredReceivables.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No outstanding invoices found matching "{serviceSearchTerm}".
                        <button onClick={() => setServiceSearchTerm('')} className="ml-2 text-indigo-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredReceivables.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-850/40">
                        <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">{r.invoiceNumber}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white">{r.customerCompany || r.customerName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{r.customerPhone}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300">{r.customerPoNumber}</td>
                        <td className="py-3.5 px-4 text-slate-300">{r.assignedSalesRep}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-400">₹{r.totalAmount.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                          ₹{r.balanceAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${r.overdueDays > 30
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              : r.overdueDays > 0
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            }`}>
                            {r.overdueDays > 0 ? `${r.overdueDays} Days Overdue` : 'Current (On Time)'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                            <button
                              onClick={() => handleOpenPaymentReminder(r)}
                              title="Send Polite Payment Intimation via Email & WhatsApp"
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1 shadow-md shadow-indigo-600/30 shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Reminder</span>
                            </button>
                            <button
                              onClick={() => handleOpenEditInvoice(r)}
                              title="Edit Tax Invoice Details"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 shrink-0 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingInvoice(r)}
                              title="Delete / Void Tax Invoice (with audit trail)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 shrink-0 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. System Generated Service Reports Hub (AEPL/SV & AEPL/I&C) */}
      {activeTab === 'service_reports' && (
        <div className="space-y-4">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-cyan-400 font-semibold flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Total Service Reports</span>
              </div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {serviceReports.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Field Service & Commissioning Sign-offs
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-blue-400 font-semibold flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                <span>Field Service & Breakdown (AEPL/SV)</span>
              </div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {serviceReports.filter(r => r.reportType === 'SERVICE_REPORT').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Breakdown & Preventive Maintenance
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Erection & Commissioning (AEPL/I&C)</span>
              </div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {serviceReports.filter(r => r.reportType === 'INSTALLATION_COMMISSIONING').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Site Handover & Trial Clearance
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5" />
                <span>Customer Satisfaction</span>
              </div>
              <div className="text-2xl font-bold font-mono text-amber-400 mt-1 flex items-center gap-1">
                <span>100%</span>
                <span className="text-xs text-slate-400 font-normal">Rating Excellent</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Customer Sign-offs Recorded
              </div>
            </div>
          </div>

          {/* Action Toolbar & Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <span>System Generated Field Service & Commissioning Reports</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
                  {serviceReports.length} Registered
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Official corporate reports with live editable customer side comments, action taken, rating stars, spares table and letterhead printout.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Filter pills */}
              <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px] flex-wrap gap-0.5">
                {[
                  { id: 'ALL', label: 'All Reports' },
                  { id: 'SERVICE_REPORT', label: '🔧 Field Service (AEPL/SV)' },
                  { id: 'INSTALLATION_COMMISSIONING', label: '🏗️ I&C (AEPL/I&C)' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setServiceReportTypeFilter(f.id as any)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${serviceReportTypeFilter === f.id
                        ? 'bg-cyan-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative w-48 sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search report, client, serial..."
                  value={serviceSearchTerm}
                  onChange={(e) => setServiceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {serviceSearchTerm && (
                  <button onClick={() => setServiceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                onClick={() => handleOpenNewServiceReport('SERVICE_REPORT')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ New Service Report (AEPL/SV)</span>
              </button>

              <button
                onClick={() => handleOpenNewServiceReport('INSTALLATION_COMMISSIONING')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ New I&C Report (AEPL/I&C)</span>
              </button>
            </div>
          </div>

          {/* Reports Table */}
          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-270px)] min-h-[350px] border border-slate-800 rounded-2xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1850px] table-fixed">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '230px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '240px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '340px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Report Ref & Type</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Customer & Location</th>
                  <th className="py-3 px-4">Equipment & Serial No.</th>
                  <th className="py-3 px-4">Complaint / Call Reason</th>
                  <th className="py-3 px-4">Action Taken / Work Done</th>
                  <th className="py-3 px-4">Customer Rating & Feedback</th>
                  <th className="py-3 px-4">Engineer / Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(() => {
                  const filtered = serviceReports.filter((r) => {
                    if (serviceReportTypeFilter !== 'ALL' && r.reportType !== serviceReportTypeFilter) return false;
                    if (serviceSearchTerm) {
                      const q = serviceSearchTerm.toLowerCase();
                      const matchNumber = (r.reportNumber || '').toLowerCase().includes(q);
                      const matchCust = (r.customerCompany || r.customerName || '').toLowerCase().includes(q);
                      const matchProduct = (r.productDescription || '').toLowerCase().includes(q);
                      const matchSerial = (r.productSerialNo || '').toLowerCase().includes(q);
                      const matchPo = (r.poReference || '').toLowerCase().includes(q);
                      if (!matchNumber && !matchCust && !matchProduct && !matchSerial && !matchPo) return false;
                    }
                    return true;
                  });

                  if (filtered.length === 0) {
                    return (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500">
                          No service reports found matching current filters.
                        </td>
                      </tr>
                    );
                  }

                  return filtered.map((r) => {
                    const isIC = r.reportType === 'INSTALLATION_COMMISSIONING';
                    const dateStr = typeof r.reportDate === 'string' && r.reportDate.includes('T') ? r.reportDate.slice(0, 10) : r.reportDate;

                    return (
                      <tr key={r.id} className="hover:bg-slate-850/60 group">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-cyan-400 text-sm">{r.reportNumber}</div>
                          <div className="mt-1">
                            {isIC ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                🏗️ I&C REPORT
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                🔧 FIELD SERVICE
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-slate-200 font-semibold">{dateStr}</div>
                          {r.reportTime && <div className="text-[11px] text-slate-400 font-mono">{r.reportTime}</div>}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white whitespace-nowrap">{r.customerCompany || r.customerName}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 max-w-[210px] truncate" title={r.customerLocation || ''}>
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{r.customerLocation || 'Plant Site'}</span>
                          </div>
                          {r.contactPhone && (
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                              <PhoneCall className="w-2.5 h-2.5 text-emerald-400" />
                              <span>{r.contactPhone}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200 truncate max-w-[190px]" title={r.productDescription}>
                            {r.productDescription}
                          </div>
                          <div className="font-mono text-[11px] text-emerald-400 font-bold">
                            {r.productSerialNo ? `S/N: ${r.productSerialNo}` : 'S/N: Not Specified'}
                          </div>
                          {r.poReference && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              PO: {r.poReference}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 max-w-[210px]">
                          <div className="font-medium text-white truncate" title={r.natureOfComplaint || ''}>
                            {r.natureOfComplaint || 'Regular Service'}
                          </div>
                          {r.rootCause && (
                            <p className="line-clamp-2 text-[11px] text-amber-300/80 mt-0.5" title={r.rootCause}>
                              Cause: {r.rootCause}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-200 max-w-[230px]">
                          <p className="line-clamp-2 text-xs" title={r.actionTaken || ''}>
                            {r.actionTaken || 'Commissioning and trial completed.'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-block ${r.customerRating === 'EXCELLENT'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : r.customerRating === 'V_GOOD' || r.customerRating === 'GOOD'
                                ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}>
                            ⭐ {r.customerRating || 'EXCELLENT'}
                          </span>
                          {r.customerRemarks && (
                            <p className="line-clamp-1 text-[11px] text-slate-400 italic mt-1" title={r.customerRemarks}>
                              "{r.customerRemarks}"
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-200 flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-cyan-400" />
                            <span>{r.serviceEngineerName || 'Ganesh Shinde'}</span>
                          </div>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono mt-1 inline-block">
                            {r.status || 'COMPLETED'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap min-w-[340px]">
                          <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                            <button
                              onClick={() => handleViewServiceReport(r, 'print')}
                              title="Print Official Corporate A4 Service Report Sheet"
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-cyan-500/30 shrink-0"
                            >
                              <Printer className="w-3 h-3" />
                              <span>View / Print</span>
                            </button>

                            <button
                              onClick={() => handleViewServiceReport(r, 'edit')}
                              title="Edit Customer Comments, Action Done, Root Cause & Spares"
                              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow-md shadow-blue-600/20 shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit Data</span>
                            </button>

                            {r.contactPhone && (
                              <button
                                onClick={() => {
                                  const cleanPhone = (r.contactPhone || '').replace(/[^0-9]/g, '');
                                  const text = `*AGUATECH ENGINEERS PVT LTD - SERVICE REPORT*
Report No.: *${r.reportNumber}*
Customer: *${r.customerCompany || r.customerName}*
Equipment: *${r.productDescription}* (Sr No: *${r.productSerialNo || 'N/A'}*)
Service Engineer: *${r.serviceEngineerName}*

*Action Taken:*
${r.actionTaken || 'Service completed.'}

*Feedback Rating:* ${r.customerRating || 'EXCELLENT'}
Customer Comments: ${r.customerRemarks || 'Satisfactory'}`;
                                  const url = `https://web.whatsapp.com/send?phone=${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}&text=${encodeURIComponent(text)}`;
                                  window.open(url, '_blank');
                                }}
                                title="Share Service Report confirmation via WhatsApp"
                                className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 shrink-0 transition"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              onClick={() => setDeletingServiceReport(r)}
                              title="Delete / Void Service Report (with audit trail)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 shrink-0 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Polite Payment Reminder & Full Draft Email Dispatcher */}
      {selectedPaymentReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-4xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[94vh] overflow-y-auto animate-fade-in font-sans">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">Automated Polite Payment Follow-up & Live Draft Review</h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-mono">
                  Stage {reminderStage} of 4
                </span>
              </div>
              <button
                onClick={() => setSelectedPaymentReminder(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {reminderSuccess && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{reminderSuccess}</span>
              </div>
            )}

            {/* Invoice Info Header */}
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-slate-400 block text-[11px]">Customer / Plant:</span>
                <strong className="text-white truncate block">{selectedPaymentReminder.customerCompany}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Invoice Number:</span>
                <strong className="text-indigo-400 font-mono">{selectedPaymentReminder.invoiceNumber}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Customer PO Ref:</span>
                <span className="text-slate-300 font-mono">{selectedPaymentReminder.customerPoNumber || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Balance Payable:</span>
                <strong className="text-amber-400 font-mono text-sm">₹{selectedPaymentReminder.balanceAmount.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* Select Reminder Stage (4 Formats) */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="text-slate-300 font-semibold block">Select Polite Reminder Cadence & Tone (Click to preview format):</label>
                <span className="text-[11px] text-slate-400">All 4 formats ready with bank coordinates</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {[
                  { stage: 1, title: 'Stage 1: Pre-Due Courtesy', desc: 'Courteous advisory 3 days before payment due', badge: 'Friendly' },
                  { stage: 2, title: 'Stage 2: Due Date Follow-up', desc: 'Helpful inquiry regarding paperwork or payment run', badge: 'Supportive' },
                  { stage: 3, title: 'Stage 3: Reconciliation', desc: 'Formal accounts inquiry for 15+ days overdue', badge: 'Formal' },
                  { stage: 4, title: 'Stage 4: Executive Escalation', desc: 'Firm notice to avoid PM visit / service holds', badge: 'Escalation' }
                ].map((s) => (
                  <button
                    key={s.stage}
                    type="button"
                    onClick={() => handleSelectStage(s.stage)}
                    className={`p-3 rounded-xl border text-left transition-all ${reminderStage === s.stage
                        ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-lg shadow-indigo-600/20 ring-1 ring-indigo-400'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white">{s.title}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${s.stage === 4 ? 'bg-rose-500/20 text-rose-300' : (s.stage === 3 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300')
                        }`}>
                        {s.badge}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Live Draft Viewer & Editor Controls */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 text-xs">
              {/* Channel Tabs & Edit Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs gap-1">
                  <button
                    type="button"
                    onClick={() => setReminderChannel('EMAIL')}
                    className={`px-3 py-1 rounded-md font-semibold transition-all flex items-center gap-1.5 ${reminderChannel === 'EMAIL' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Official Corporate Email Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReminderChannel('WHATSAPP')}
                    className={`px-3 py-1 rounded-md font-semibold transition-all flex items-center gap-1.5 ${reminderChannel === 'WHATSAPP' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp Chat Draft</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {!isEditingDraft ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingDraft(true)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold flex items-center gap-1 border border-slate-700 transition-colors"
                      title="Edit the draft text directly before sending"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Customize / Edit Draft</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const template = getStageEmailTemplate(reminderStage, selectedPaymentReminder, reminderNotes);
                        setDraftSubject(template.subject);
                        setDraftBody(template.body);
                        setIsEditingDraft(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1 border border-slate-700 transition-colors"
                      title="Reset text to default standard template for this stage"
                    >
                      <span>↺ Reset to Stage Template</span>
                    </button>
                  )}
                </div>
              </div>

              {/* EMAIL CHANNEL VIEW */}
              {reminderChannel === 'EMAIL' && (
                <div className="space-y-3">
                  {/* Recipient & Subject Header Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-mono text-[11px] w-12">To:</span>
                      <input
                        type="email"
                        value={recipientEmailInput}
                        onChange={(e) => setRecipientEmailInput(e.target.value)}
                        placeholder="client.accounts@company.com"
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-mono text-[11px] w-12">CC:</span>
                      <input
                        type="text"
                        value={ccEmailInput}
                        onChange={(e) => setCcEmailInput(e.target.value)}
                        placeholder="marketing@aguatech.in"
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-300 text-xs font-mono focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2 flex items-center gap-2 pt-1 border-t border-slate-800/80">
                      <span className="text-slate-400 font-mono text-[11px] w-12">Subject:</span>
                      <input
                        type="text"
                        value={draftSubject}
                        onChange={(e) => setDraftSubject(e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-indigo-300 font-semibold text-xs focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Body Preview vs Editor */}
                  {!isEditingDraft ? (
                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 font-sans text-xs text-slate-200 space-y-3 max-h-[36vh] overflow-y-auto scrollbar-thin">
                      {/* Letterhead Header */}
                      <div className="border-b-2 border-indigo-500 pb-2 flex items-baseline justify-between">
                        <div>
                          <div className="font-black text-sm text-white tracking-wide">AGUATECH ENGINEERS PVT. LTD.</div>
                          <div className="text-[10px] text-slate-400">Industrial Material Handling & Hydraulic Systems • Works: Wagholi, Pune – 412207</div>
                        </div>
                        <span className="text-[10px] font-mono text-indigo-400">OFFICIAL CORRESPONDENCE</span>
                      </div>

                      {/* Full Body Text Display */}
                      <div className="whitespace-pre-line leading-relaxed text-[11px] text-slate-200">
                        {draftBody}
                      </div>

                      {/* Bank Details Callout */}
                      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300">
                        <div className="font-bold text-indigo-300 mb-1">AEPL Official Bank Remittance Coordinates:</div>
                        <div className="grid grid-cols-2 gap-1 text-[10px]">
                          <div>• Account: <strong>AGUATECH ENGINEERS PVT. LTD.</strong></div>
                          <div>• Bank: <strong>HDFC Bank Ltd.</strong></div>
                          <div>• A/C No: <strong className="text-emerald-400">50200064892145</strong></div>
                          <div>• IFSC: <strong className="text-emerald-400">HDFC0001812</strong></div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Edit Full Email Text Below:</span>
                        <span className="text-amber-400 font-mono">Custom Edit Active</span>
                      </div>
                      <textarea
                        rows={11}
                        value={draftBody}
                        onChange={(e) => setDraftBody(e.target.value)}
                        className="w-full bg-slate-900 border border-indigo-500/50 rounded-xl p-3 text-xs text-slate-100 font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* WHATSAPP CHANNEL VIEW */}
              {reminderChannel === 'WHATSAPP' && (
                <div className="space-y-3">
                  <div className="p-4 bg-[#0b141a] rounded-xl border border-emerald-900/40 text-xs space-y-3 max-h-[36vh] overflow-y-auto">
                    <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
                      <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp Message Preview (Stage {reminderStage})</span>
                      </span>
                      <span className="text-[10px] font-mono">Recipient: {recipientPhoneInput || selectedPaymentReminder.customerPhone}</span>
                    </div>

                    {/* Chat Bubble */}
                    <div className="max-w-md bg-[#005c4b] text-white p-3 rounded-2xl rounded-tl-none shadow text-[11px] whitespace-pre-line leading-relaxed">
                      {getStageWhatsAppTemplate(reminderStage, selectedPaymentReminder, reminderNotes)}
                    </div>

                    {/* Quick WhatsApp Web Launcher */}
                    <div className="pt-2 flex items-center justify-end">
                      <a
                        href={`https://wa.me/${(recipientPhoneInput || selectedPaymentReminder.customerPhone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(getStageWhatsAppTemplate(reminderStage, selectedPaymentReminder, reminderNotes))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow flex items-center gap-1.5 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Open & Send via WhatsApp Web</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Optional Personalized Note */}
            <div>
              <label className="text-slate-400 text-xs font-semibold block mb-1">
                Optional Personalized Note (Dynamically added into draft):
              </label>
              <input
                type="text"
                value={reminderNotes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="e.g. As discussed with Mr. Sharma over phone yesterday..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-[11px] text-slate-400">
                Email will be sent to <strong>{recipientEmailInput || selectedPaymentReminder.customerEmail || 'Customer'}</strong> with CC to <strong>{ccEmailInput}</strong>
              </span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedPaymentReminder(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendPaymentReminder}
                  disabled={sendingReminder}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2 transition-all shadow-indigo-600/30"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingReminder ? 'Dispatching...' : 'Dispatch Polite Reminder'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: New Enterprise Multi-Equipment AMC Contract */}
      {isAmcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-4xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">New Enterprise Multi-Equipment AMC Agreement</h3>
              </div>
              <button onClick={() => setIsAmcModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Customer Master Auto-Fill Selection */}
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Select Customer from Customer Master (Auto-Fills Details):</label>
                  <SearchableSelect
                    options={customerSearchOptions}
                    value={amcFormData.selectedCustomerId}
                    allowClear
                    accentColor="amber"
                    placeholder="-- Search & Choose Existing Master Client --"
                    searchPlaceholder="Search company, phone, GSTIN, city..."
                    onChange={(val) => handleSelectCustomerForAmc(val)}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Customer / Company Name *</label>
                  <input
                    type="text"
                    value={amcFormData.customerName}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerName: e.target.value, customerCompany: e.target.value })}
                    placeholder="e.g. Tata AutoComp Systems Ltd"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Contact Phone * (WhatsApp Enabled)</label>
                  <input
                    type="text"
                    value={amcFormData.customerPhone}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerPhone: e.target.value })}
                    placeholder="+91-9822301760"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Customer Email (For Formal Agreement)</label>
                  <input
                    type="email"
                    value={amcFormData.customerEmail}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerEmail: e.target.value })}
                    placeholder="maintenance@company.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              {/* Commercials, Contract Types & Timeline Dates */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Contract Type</label>
                  <select
                    value={amcFormData.contractType}
                    onChange={(e) => setAmcFormData({ ...amcFormData, contractType: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  >
                    <option value="COMPREHENSIVE">Comprehensive (CAMC)</option>
                    <option value="NON_COMPREHENSIVE">Non-Comprehensive (Labor Only)</option>
                    <option value="SAFETY_AUDIT">Mandatory Safety & Proof Audit</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">AMC Start Date *</label>
                  <input
                    type="date"
                    value={amcFormData.startDate}
                    onChange={(e) => handleAmcStartDateChange(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">AMC Expiry Date (1 Year) *</label>
                  <input
                    type="date"
                    value={amcFormData.endDate}
                    onChange={(e) => setAmcFormData({ ...amcFormData, endDate: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono text-amber-400 font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Total Contract Value (₹) *</label>
                  <input
                    type="number"
                    value={amcFormData.contractValue}
                    onChange={(e) => setAmcFormData({ ...amcFormData, contractValue: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono font-bold"
                  />
                </div>
              </div>

              {/* SLA & Service Scope */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Preventive Visits (Per Year)</label>
                  <input
                    type="number"
                    value={amcFormData.preventiveVisitsCount}
                    onChange={(e) => setAmcFormData({ ...amcFormData, preventiveVisitsCount: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Breakdown Visits Included</label>
                  <input
                    type="text"
                    value={amcFormData.breakdownVisitsIncluded}
                    onChange={(e) => setAmcFormData({ ...amcFormData, breakdownVisitsIncluded: e.target.value })}
                    placeholder="e.g. Unlimited Priority Breakdown Calls"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Response Time SLA</label>
                  <input
                    type="text"
                    value={amcFormData.responseTimeSla}
                    onChange={(e) => setAmcFormData({ ...amcFormData, responseTimeSla: e.target.value })}
                    placeholder="e.g. Within 4 Hours"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Billing & Commercial Payment Terms</label>
                <input
                  type="text"
                  value={amcFormData.billingTerms}
                  onChange={(e) => setAmcFormData({ ...amcFormData, billingTerms: e.target.value })}
                  placeholder="e.g. Quarterly in Advance (25% every 3 months against Tax Invoice)"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              {/* Multi-Equipment Fleet List - FULLY EDITABLE ROWS */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-white">Covered Equipment Fleet ({amcFormData.equipmentFleet.length} Machines):</span>
                    <p className="text-[10px] text-slate-400">Directly enter exact customer machinery, serial number, plant location, capacity, and current operational status.</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleAddFleetRow}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] flex items-center gap-1 shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Row</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('stacker')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Stacker
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('goodslift')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Goods Lift
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('scissor')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Scissor Lift
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('crane')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Jib Crane
                    </button>
                  </div>
                </div>

                {/* Fleet Header */}
                <div className="grid grid-cols-12 gap-2 text-[10px] uppercase font-bold text-slate-400 px-2">
                  <div className="col-span-3">Equipment / Model</div>
                  <div className="col-span-2">Serial Number</div>
                  <div className="col-span-2">Plant Bay / Location</div>
                  <div className="col-span-2">Capacity / Specs</div>
                  <div className="col-span-2">Condition</div>
                  <div className="col-span-1 text-right">Action</div>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {amcFormData.equipmentFleet.map((eq, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 bg-slate-950 p-2 rounded-lg text-xs items-center border border-slate-800/80">
                      <div className="col-span-3">
                        <input
                          type="text"
                          placeholder="e.g. 1.5T Electric Stacker"
                          value={eq.model}
                          onChange={(e) => handleFleetRowChange(idx, 'model', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white text-[11px] focus:border-blue-500"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Serial Number"
                          value={eq.serialNumber}
                          onChange={(e) => handleFleetRowChange(idx, 'serialNumber', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-emerald-400 font-mono text-[11px] focus:border-emerald-500"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Location / Bay"
                          value={eq.location}
                          onChange={(e) => handleFleetRowChange(idx, 'location', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-300 text-[11px]"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Specs (e.g. 2T / 6m)"
                          value={eq.specs || ''}
                          onChange={(e) => handleFleetRowChange(idx, 'specs', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-400 text-[11px]"
                        />
                      </div>
                      <div className="col-span-2">
                        <select
                          value={eq.condition}
                          onChange={(e) => handleFleetRowChange(idx, 'condition', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-cyan-300 text-[11px]"
                        >
                          <option value="Operational">Operational</option>
                          <option value="Good">Good</option>
                          <option value="Needs Servicing">Needs Servicing</option>
                          <option value="Critical">Critical</option>
                        </select>
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveFleetRow(idx)}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                          title="Remove Equipment Row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Spares Inclusions / Exclusions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Included Spares (Diversification)</label>
                  <textarea
                    rows={2}
                    value={amcFormData.includedSpares}
                    onChange={(e) => setAmcFormData({ ...amcFormData, includedSpares: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Excluded Spares & Abuse</label>
                  <textarea
                    rows={2}
                    value={amcFormData.excludedSpares}
                    onChange={(e) => setAmcFormData({ ...amcFormData, excludedSpares: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-[11px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsAmcModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateAmcContract}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Register AMC Agreement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Printable Warranty Certificate */}
      {selectedCertificateWarranty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto animate-fade-in print-document-sheet">
            {/* Certificate Document for Isolated Printing */}
            <div id="warranty-cert-printable-document" className="space-y-6">
              {/* Certificate Header */}
              <div className="border-b-2 border-blue-900 pb-4 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="lg" />
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-blue-950 uppercase">
                      Aguatech Engineers Pvt. Ltd.
                    </h1>
                    <p className="text-xs text-slate-600">Register Office & Works: Wagholi, Pune – 412207, Maharashtra, India</p>
                    <p className="text-[10px] text-slate-500 font-mono">GSTIN: 27AAWCA1592J1Z2 | CIN: U29100PN2021PTC206352</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-blue-900 uppercase">Official Factory Certificate</div>
                  <div className="text-sm font-bold font-mono text-emerald-700">
                    {selectedCertificateWarranty.certificateNumber || 'AEPL/WC/2026-27/001'}
                  </div>
                </div>
              </div>

              <div className="text-center py-2">
                <h2 className="text-lg font-black tracking-widest text-slate-800 uppercase border-y border-slate-200 py-1">
                  Certificate of Manufacturer Warranty
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-500">Issued To Client:</span>
                  <div className="font-bold text-sm text-slate-900">{selectedCertificateWarranty.customerName}</div>
                  <div className="text-slate-600 font-mono">{selectedCertificateWarranty.customerPhone}</div>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500">Equipment Details:</span>
                  <div className="font-bold text-sm text-blue-900">
                    {selectedCertificateWarranty.machineSerial?.product?.name || 'Material Handling Equipment'}
                  </div>
                  <div className="font-mono font-bold text-emerald-700">
                    Machine S/N: {selectedCertificateWarranty.machineSerial?.serialNumber || 'AG-STK-2026-0038'}
                  </div>
                  {selectedCertificateWarranty.salesOrderNumber && (
                    <div className="text-[11px] font-mono text-slate-700">
                      SO / Project No.: <strong>{selectedCertificateWarranty.salesOrderNumber}</strong>
                    </div>
                  )}
                  {(selectedCertificateWarranty.invoiceNumber || selectedCertificateWarranty.challanNumber) && (
                    <div className="text-[10px] font-mono text-slate-500">
                      {[
                        selectedCertificateWarranty.invoiceNumber ? `Inv: ${selectedCertificateWarranty.invoiceNumber}` : '',
                        selectedCertificateWarranty.challanNumber ? `DC: ${selectedCertificateWarranty.challanNumber}` : ''
                      ].filter(Boolean).join(' | ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-2 text-xs text-center">
                <div>
                  <span className="text-slate-500 text-[10px] block">Warranty Commencement</span>
                  <strong className="text-slate-800 font-mono">
                    {new Date(selectedCertificateWarranty.startDate).toLocaleDateString()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">Standard Duration</span>
                  <strong className="text-blue-900 font-mono">12 Calendar Months</strong>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">Expiration Date</span>
                  <strong className="text-emerald-700 font-mono">
                    {new Date(selectedCertificateWarranty.endDate).toLocaleDateString()}
                  </strong>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 space-y-2 leading-relaxed border-t border-slate-200 pt-4">
                <div className="font-bold text-slate-800">Standard Scope & Warranty Terms:</div>
                <p>1. This certificate guarantees the covered equipment against manufacturing defects in structural fabrication weldments, hydraulic cylinders, power pack valves, and contactor logic under standard rated capacity.</p>
                <p>2. Pre-Dispatch Proof Load Inspection (PDI) at 125% safe working capacity verified at Aguatech Wagholi plant prior to clearance.</p>
                <p>3. Exclusions: Collision damage, incorrect hydraulic oil grades, operator physical abuse, or running electric motors without neutral/earth connection.</p>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-200 text-xs">
                <div>
                  <div className="w-16 h-16 border-2 border-emerald-600 rounded-lg flex items-center justify-center font-mono text-[9px] text-emerald-700 font-bold text-center leading-tight">
                    AEPL<br />SEAL<br />VERIFIED
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-slate-400 font-mono">For Aguatech Engineers Pvt. Ltd.</div>
                  <div className="font-bold text-slate-800 pt-4">Authorized Quality Signatory</div>
                  <div className="text-[10px] text-slate-500">Works: Wagholi, Pune – 412207</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedCertificateWarranty(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => printIsolatedElement('warranty-cert-printable-document', `Warranty_Certificate_${selectedCertificateWarranty.certificateNumber || 'AEPL'}`)}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Raise Breakdown Service Ticket */}
      {isTicketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Raise Breakdown / Field Service Ticket</h3>
              </div>
              <button onClick={() => setIsTicketModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Call Origin / Classification */}
              <div className="p-3 bg-blue-950/30 border border-blue-500/30 rounded-xl space-y-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-blue-300 font-bold block mb-1">Service Call Category / Origin *</label>
                    <select
                      value={ticketFormData.callType}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, callType: e.target.value })}
                      className="w-full bg-slate-900 border border-blue-500/40 rounded-lg p-2.5 text-white font-bold focus:outline-none focus:border-blue-400"
                    >
                      <option value="WARRANTY_BREAKDOWN">Under Product Warranty Period (Free Visit & Spares)</option>
                      <option value="AMC_BREAKDOWN">Under AMC Contract (Priority Breakdown Call)</option>
                      <option value="AMC_PREVENTIVE">Under AMC Contract (Scheduled Preventive PM Visit)</option>
                      <option value="PAID_BREAKDOWN">Out-of-Warranty Paid Breakdown Visit (Chargeable)</option>
                      <option value="INSTALLATION_COMMISSIONING">New Machinery Erection & Commissioning</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Link Active Warranty / AMC Contract:</label>
                    <SearchableSelect
                      value={ticketFormData.contractId ? `AMC:${ticketFormData.contractId}` : (ticketFormData.warrantyId ? `WAR:${ticketFormData.warrantyId}` : '')}
                      allowClear
                      clearLabel="No contract linked (Standard Call)"
                      accentColor="emerald"
                      placeholder="-- Search AMC Contract or Warranty Serial --"
                      searchPlaceholder="Search contract no., serial no., customer name..."
                      options={[
                        ...amcs.map((a): SearchableOption => ({
                          value: `AMC:${a.id}`,
                          code: a.contractNumber,
                          label: a.customerCompany || a.customerName,
                          sublabel: `AMC • ${a.contractType || 'COMPREHENSIVE'}${a.customerPhone ? ` • ${a.customerPhone}` : ''}`,
                          badge: 'AMC',
                          badgeColor: 'amber',
                          keywords: [a.contractNumber, a.customerName, a.customerCompany, a.customerPhone].filter(Boolean).join(' ')
                        })),
                        ...warranties.map((w): SearchableOption => ({
                          value: `WAR:${w.id}`,
                          code: w.machineSerial?.serialNumber || w.certificateNumber || 'WC',
                          label: w.customerCompany || w.customerName,
                          sublabel: `Warranty • ${w.machineSerial?.product?.name || 'Machine'}`,
                          badge: 'WARRANTY',
                          badgeColor: 'emerald',
                          keywords: [w.certificateNumber, w.machineSerial?.serialNumber, w.customerName, w.customerCompany, w.machineSerial?.product?.name].filter(Boolean).join(' ')
                        }))
                      ]}
                      onChange={(val) => {
                        if (val.startsWith('AMC:')) {
                          const cid = val.replace('AMC:', '');
                          const linkedAmc = amcs.find(a => a.id === cid);
                          setTicketFormData(prev => ({
                            ...prev,
                            contractId: cid,
                            warrantyId: '',
                            customerName: linkedAmc?.customerName || prev.customerName,
                            customerCompany: linkedAmc?.customerCompany || prev.customerCompany,
                            customerPhone: linkedAmc?.customerPhone || prev.customerPhone,
                            equipmentModel: linkedAmc?.machineSerial?.product?.name || prev.equipmentModel
                          }));
                        } else if (val.startsWith('WAR:')) {
                          const wid = val.replace('WAR:', '');
                          const linkedWar = warranties.find(w => w.id === wid);
                          setTicketFormData(prev => ({
                            ...prev,
                            warrantyId: wid,
                            contractId: '',
                            customerName: linkedWar?.customerName || prev.customerName,
                            customerCompany: linkedWar?.customerCompany || prev.customerCompany,
                            customerPhone: linkedWar?.customerPhone || prev.customerPhone,
                            equipmentModel: linkedWar?.machineSerial?.product?.name || prev.equipmentModel,
                            machineSerialNo: linkedWar?.machineSerial?.serialNumber || prev.machineSerialNo
                          }));
                        } else {
                          setTicketFormData(prev => ({ ...prev, contractId: '', warrantyId: '' }));
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Customer Selection from Master */}
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 space-y-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Select Customer from Customer Master (Auto-Fills Plant & Site Details):</label>
                  <SearchableSelect
                    options={customerSearchOptions}
                    value={ticketFormData.selectedCustomerId}
                    allowClear
                    accentColor="blue"
                    placeholder="-- Search & Choose Existing Master Customer --"
                    searchPlaceholder="Search company, phone, GSTIN, city..."
                    onChange={(val) => handleSelectCustomerForTicket(val)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Customer / Company Name *</label>
                    <input
                      type="text"
                      value={ticketFormData.customerName}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, customerName: e.target.value, customerCompany: e.target.value })}
                      placeholder="e.g. Kalyani Technoforge Ltd"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Customer Email</label>
                    <input
                      type="email"
                      value={ticketFormData.customerEmail}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, customerEmail: e.target.value })}
                      placeholder="site@customer.com"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">On-Site Contact Person *</label>
                    <input
                      type="text"
                      value={ticketFormData.contactPerson}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, contactPerson: e.target.value })}
                      placeholder="e.g. Mr. Anil Patil (Plant Head)"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Phone (For Field Engineer to Call) *</label>
                    <input
                      type="text"
                      value={ticketFormData.customerPhone}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, customerPhone: e.target.value })}
                      placeholder="+91-98XXXXXXXX"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Site / Factory Plant Address (For Field Dispatch) *</label>
                  <input
                    type="text"
                    value={ticketFormData.siteAddress}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, siteAddress: e.target.value })}
                    placeholder="e.g. Gate No. 4, Chakan MIDC Phase 2, Pune"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              {/* Equipment & Machine Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Equipment Model / Name</label>
                  <input
                    type="text"
                    value={ticketFormData.equipmentModel}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, equipmentModel: e.target.value })}
                    placeholder="e.g. Hydraulic Goods Lift 2000 Kg"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Machine Serial Number</label>
                  <input
                    type="text"
                    value={ticketFormData.machineSerialNo}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, machineSerialNo: e.target.value })}
                    placeholder="e.g. AG-GL-2026-0012"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono text-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Severity Level</label>
                  <select
                    value={ticketFormData.severity}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, severity: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-semibold"
                  >
                    <option value="CRITICAL">Critical (Machine Breakdown / Plant Stoppage)</option>
                    <option value="HIGH">High (Hydraulic Leakage / Electrical Contactor Trip)</option>
                    <option value="MEDIUM">Medium (Scheduled PM Visit / Roller Alignment)</option>
                    <option value="LOW">Low (Cosmetic / Operator Clarification)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Ticket Raised By</label>
                  <input
                    type="text"
                    value={ticketFormData.raisedByName}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, raisedByName: e.target.value })}
                    placeholder="e.g. Yogiraj Burase (Sales) / Service Helpline"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Problem / Symptom Reported by Client *</label>
                <textarea
                  rows={3}
                  value={ticketFormData.issueDescription}
                  onChange={(e) => setTicketFormData({ ...ticketFormData, issueDescription: e.target.value })}
                  placeholder="Describe failure symptom, error code, cylinder creep, hydraulic pressure loss, or spare parts needed..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsTicketModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateTicket}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Service Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Official Printable AMC Agreement Document */}
      {selectedPrintAmc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto animate-fade-in print-document-sheet">
            {/* AMC Document for Isolated Printing */}
            <div id="amc-contract-printable-document" className="space-y-6">
              {/* Header Letterhead */}
              <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="lg" />
                  <div>
                    <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                      Aguatech Engineers Pvt. Ltd.
                    </h1>
                    <p className="text-xs text-slate-600">Material Handling Equipment & Hydraulic Automation Systems</p>
                    <p className="text-xs text-slate-500">Works & Regd. Office: Wagholi, Pune – 412207, Maharashtra, India</p>
                    <p className="text-[10px] text-slate-400 font-mono">CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2 | Web: www.aguatech.in</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-amber-700 uppercase">Annual Maintenance Contract</div>
                  <div className="text-sm font-bold font-mono text-slate-900">
                    {selectedPrintAmc.contractNumber}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Date: {new Date(selectedPrintAmc.createdAt || Date.now()).toLocaleDateString('en-GB')}
                  </div>
                </div>
              </div>

              <div className="text-center py-1">
                <h2 className="text-base font-black tracking-wider text-slate-800 uppercase border-y border-slate-200 py-1.5">
                  Annual Maintenance Contract (AMC) Agreement
                </h2>
              </div>

              {/* Customer & Agreement Meta */}
              <div className="grid grid-cols-2 gap-4 text-xs p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Contract Executed With:</div>
                  <div className="font-bold text-sm text-slate-900">{selectedPrintAmc.customerCompany || selectedPrintAmc.customerName}</div>
                  <div className="text-slate-600">Contact: {selectedPrintAmc.customerPhone}</div>
                  <div className="text-slate-600">{selectedPrintAmc.customerEmail || 'maintenance@client.com'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Commercial Terms & Period:</div>
                  <div className="font-semibold text-slate-800">
                    Validity: <span className="font-mono text-emerald-700">{new Date(selectedPrintAmc.startDate).toLocaleDateString()}</span> to <span className="font-mono text-emerald-700">{new Date(selectedPrintAmc.endDate).toLocaleDateString()}</span> (1 Year)
                  </div>
                  <div className="font-bold text-amber-800">Contract Value: ₹{selectedPrintAmc.contractValue.toLocaleString('en-IN')} + GST</div>
                  <div className="text-slate-600 text-[11px]">Billing: {selectedPrintAmc.billingTerms || 'Quarterly in Advance'}</div>
                  <div className="text-[11px] font-semibold text-slate-700">Contract Type: {selectedPrintAmc.contractType || 'Comprehensive'}</div>
                </div>
              </div>

              {/* Fleet Schedule */}
              <div className="space-y-1.5">
                <div className="font-bold text-xs text-slate-800 uppercase tracking-wide">
                  Schedule of Covered Equipment Fleet:
                </div>
                <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold border-b border-slate-300">
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Equipment Model & Description</th>
                      <th className="p-2 border-r border-slate-300">Machine Serial No.</th>
                      <th className="p-2 border-r border-slate-300">Plant Bay / Location</th>
                      <th className="p-2 border-r border-slate-300">Capacity / Specs</th>
                      <th className="p-2">Condition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(() => {
                      let fleet: any[] = [];
                      try {
                        if (selectedPrintAmc.equipmentFleetJson) {
                          fleet = JSON.parse(selectedPrintAmc.equipmentFleetJson);
                        }
                      } catch (e) { }

                      if (fleet.length === 0) {
                        return (
                          <tr>
                            <td className="p-2 border-r border-slate-300">1</td>
                            <td className="p-2 font-semibold border-r border-slate-300">{selectedPrintAmc.machineSerial?.product?.name || 'Material Handling Equipment'}</td>
                            <td className="p-2 font-mono text-blue-700 border-r border-slate-300">{selectedPrintAmc.machineSerial?.serialNumber || 'Fleet Asset'}</td>
                            <td className="p-2 border-r border-slate-300">Customer Works</td>
                            <td className="p-2 border-r border-slate-300">Standard</td>
                            <td className="p-2 text-emerald-700 font-semibold">Operational</td>
                          </tr>
                        );
                      }

                      return fleet.map((eq: any, idx: number) => (
                        <tr key={idx}>
                          <td className="p-2 border-r border-slate-300 font-mono">{idx + 1}</td>
                          <td className="p-2 font-semibold border-r border-slate-300">{eq.model || 'Machinery'}</td>
                          <td className="p-2 font-mono text-blue-700 border-r border-slate-300">{eq.serialNumber || '—'}</td>
                          <td className="p-2 border-r border-slate-300">{eq.location || 'Site Bay'}</td>
                          <td className="p-2 border-r border-slate-300">{eq.specs || 'Standard'}</td>
                          <td className="p-2 text-emerald-700 font-semibold">{eq.condition || 'Operational'}</td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Scope of Services */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-slate-800">Contract Scope & SLA Commitments:</div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Preventive Maintenance:</span>
                    <strong className="text-slate-800">{selectedPrintAmc.preventiveVisitsCount || 4} Scheduled Visits / Year</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Breakdown Service:</span>
                    <strong className="text-blue-800">{selectedPrintAmc.breakdownVisitsIncluded || 'Priority Breakdown Calls Included'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Response Time SLA:</span>
                    <strong className="text-emerald-800">{selectedPrintAmc.responseTimeSla || 'Within 4 Hours (Pune MIDC)'}</strong>
                  </div>
                </div>
              </div>

              {/* Spares Diversification */}
              <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-600">
                <div className="p-2.5 bg-emerald-50/50 border border-emerald-200 rounded-lg">
                  <strong className="text-emerald-900 block mb-1">Included Spares & Consumables:</strong>
                  <p>Piston rod wiper seals, O-rings, return-line hydraulic oil filters, grease lubrication, pendant push-button switches, contactor kits.</p>
                </div>
                <div className="p-2.5 bg-rose-50/50 border border-rose-200 rounded-lg">
                  <strong className="text-rose-900 block mb-1">Excluded Items & Abuse:</strong>
                  <p>Traction batteries, battery chargers, collision/structural damage caused by vehicular accident or structural overloading.</p>
                </div>
              </div>

              {/* Signature Block */}
              <div className="flex items-center justify-between pt-6 border-t border-slate-300 text-xs">
                <div className="space-y-1">
                  <div className="text-slate-500">For {selectedPrintAmc.customerCompany || selectedPrintAmc.customerName}:</div>
                  <div className="font-bold text-slate-800 pt-8">Authorized Client Signatory</div>
                  <div className="text-[10px] text-slate-400">Designation & Plant Seal</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 border-2 border-amber-600 rounded-lg flex items-center justify-center font-mono text-[9px] text-amber-700 font-bold text-center leading-tight mx-auto">
                    AEPL<br />AMC<br />AUTHENTIC
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-slate-500">For Aguatech Engineers Pvt. Ltd.:</div>
                  <div className="font-bold text-slate-800 pt-8">Authorized Service Head</div>
                  <div className="text-[10px] text-slate-400">Works: Wagholi, Pune – 412207</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedPrintAmc(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDispatchAmcContract(selectedPrintAmc)}
                disabled={dispatchingAmc}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{dispatchingAmc ? 'Dispatching...' : 'Dispatch via Email & WhatsApp'}</span>
              </button>
              <button
                type="button"
                onClick={() => printIsolatedElement('amc-contract-printable-document', `AMC_Contract_${selectedPrintAmc.contractNumber || 'AEPL'}`)}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Agreement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Service Team Head Ticket Review & Engineer Allocation Modal */}
      {managingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-4xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Service Head Ticket Allocation, Spares & Work Order</h3>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Ticket Ref: <strong className="text-blue-400">{managingTicket.ticketNumber}</strong> | Severity: <span className="text-rose-400 font-bold">{managingTicket.severity}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setManagingTicket(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {/* Ticket Summary Box */}
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs space-y-2">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div>
                  <span className="text-slate-400 block">Customer:</span>
                  <strong className="text-white">{managingTicket.customerCompany || managingTicket.customerName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Equipment:</span>
                  <strong className="text-blue-400">{managingTicket.equipmentModel || 'MHE Equipment'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Call Origin:</span>
                  <span className="font-bold text-amber-300">{(managingTicket.callType || 'WARRANTY_BREAKDOWN').replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Site Contact:</span>
                  <span className="text-slate-200">{managingTicket.contactPerson || 'Site In-charge'} ({managingTicket.customerPhone})</span>
                </div>
              </div>
              <div>
                <span className="text-slate-400">Site Delivery Address:</span> <span className="text-slate-300">{managingTicket.siteAddress || 'Pune Works'}</span>
              </div>
              <div className="pt-1 border-t border-slate-800/80">
                <span className="text-slate-400">Client Reported Problem:</span>
                <p className="text-slate-200 bg-slate-950 p-2 rounded-lg mt-1 border border-slate-800">{managingTicket.issueDescription}</p>
              </div>
            </div>

            {/* Service Head Allocation Controls */}
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Call Category / Origin:</label>
                  <select
                    value={ticketManageForm.callType}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, callType: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-semibold"
                  >
                    <option value="WARRANTY_BREAKDOWN">Under Warranty (FOC)</option>
                    <option value="AMC_BREAKDOWN">Under AMC (Breakdown Call)</option>
                    <option value="AMC_PREVENTIVE">Under AMC (Scheduled PM)</option>
                    <option value="PAID_BREAKDOWN">Paid / Chargeable Call</option>
                    <option value="INSTALLATION_COMMISSIONING">Erection & Commissioning</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Assign Field Service Engineer (From Employee Master):</label>
                  <SearchableSelect
                    options={employees.map((emp) => ({
                      value: emp.name,
                      label: emp.name,
                      sublabel: [emp.designation, emp.department].filter(Boolean).join(' • '),
                      badge: emp.department || 'FIELD',
                      badgeColor: 'cyan',
                      meta: emp.phone || undefined,
                      keywords: [emp.name, emp.designation, emp.department, emp.phone].filter(Boolean).join(' ')
                    }))}
                    value={ticketManageForm.technicianName}
                    allowClear
                    accentColor="blue"
                    placeholder="-- Search & Select Field Engineer --"
                    searchPlaceholder="Search engineer name, department, phone..."
                    onChange={(val) => handleSelectEmployeeForTicket(val)}
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Field Engineer Phone</label>
                  <input
                    type="text"
                    value={ticketManageForm.engineerPhone}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, engineerPhone: e.target.value })}
                    placeholder="+91-98XXXXXXXX"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Scheduled Visit Date & Time (Calendar Sync):</label>
                  <input
                    type="datetime-local"
                    value={ticketManageForm.scheduledVisitDate}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, scheduledVisitDate: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-emerald-400 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Ticket Progress Status:</label>
                  <select
                    value={ticketManageForm.status}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, status: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-bold"
                  >
                    <option value="OPEN">OPEN (Awaiting Review)</option>
                    <option value="ASSIGNED">ASSIGNED (Engineer Allocated)</option>
                    <option value="SPARES_ISSUED">SPARES_ISSUED (Central Store Requisition Done)</option>
                    <option value="IN_PROGRESS">IN_PROGRESS (Engineer on Site)</option>
                    <option value="RESOLVED">RESOLVED (Service Completed)</option>
                    <option value="CLOSED">CLOSED (Sign-off Done)</option>
                  </select>
                </div>
              </div>

              {/* CENTRAL STORE SPARE PARTS REQUISITION & CONSUMPTION HUB */}
              <div className="p-3 bg-slate-900/90 rounded-xl border border-purple-500/30 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-purple-400" />
                    <span className="font-bold text-white text-xs">Central Store Spare Parts Issuance & Stock Consumption:</span>
                  </div>
                  {managingTicket.storeSlipNumber && (
                    <button
                      type="button"
                      onClick={() => setSelectedStoreSlipTicket(managingTicket)}
                      className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] flex items-center gap-1 shadow"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Print Store Issue Slip ({managingTicket.storeSlipNumber})</span>
                    </button>
                  )}
                </div>

                {/* Previously Issued Spares List */}
                {(() => {
                  let existing: any[] = [];
                  try {
                    if (managingTicket.sparesIssuedJson) existing = JSON.parse(managingTicket.sparesIssuedJson);
                  } catch (e) { }

                  if (existing.length > 0) {
                    return (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-300">Spares Already Issued from Store:</div>
                        <div className="grid grid-cols-12 gap-2 text-[10px] uppercase font-bold text-slate-400 px-2">
                          <div className="col-span-2">Part Code</div>
                          <div className="col-span-4">Item Name</div>
                          <div className="col-span-2">Qty Issued</div>
                          <div className="col-span-2">Store Rack</div>
                          <div className="col-span-2">Coverage / Billing</div>
                        </div>
                        {existing.map((item: any, idx: number) => (
                          <div key={idx} className="grid grid-cols-12 gap-2 bg-slate-950 p-2 rounded text-[11px] items-center border border-slate-800">
                            <div className="col-span-2 font-mono text-purple-400">{item.partCode}</div>
                            <div className="col-span-4 text-slate-200 font-semibold">{item.name}</div>
                            <div className="col-span-2 font-mono text-white">{item.quantity} Nos</div>
                            <div className="col-span-2 text-slate-400">{item.shelfLocation || 'Rack B-04'}</div>
                            <div className="col-span-2">
                              {item.isFreeUnderCoverage ? (
                                <span className="text-emerald-400 font-semibold">Free Coverage (₹0)</span>
                              ) : (
                                <span className="text-amber-400 font-bold">₹{item.totalCost || item.billableAmount} Billable</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return (
                    <div className="text-[11px] text-slate-500 italic">No spare parts issued yet from central store for this ticket.</div>
                  );
                })()}

                {/* Add New Spares to Issue */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-300">Issue Additional Spares from Central Store Stock:</div>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                    <div className="md:col-span-5">
                      <label className="text-[10px] text-slate-400 block mb-1">Select Spare from Central Store Master:</label>
                      <SearchableSelect
                        options={spareSearchOptions}
                        value={selectedSparePartId}
                        allowClear
                        size="sm"
                        accentColor="purple"
                        placeholder="-- Search & Choose Spare Part --"
                        searchPlaceholder="Search part code, name, HSN, shelf..."
                        onChange={(val) => setSelectedSparePartId(val)}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-[10px] text-slate-400 block mb-1">Quantity:</label>
                      <input
                        type="number"
                        min="1"
                        value={spareQuantity}
                        onChange={(e) => setSpareQuantity(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white font-mono text-xs"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="text-[10px] text-slate-400 block mb-1">Coverage Allocation:</label>
                      <select
                        value={spareIsFree ? 'FREE' : 'BILLABLE'}
                        onChange={(e) => setSpareIsFree(e.target.value === 'FREE')}
                        className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs font-semibold text-cyan-300"
                      >
                        <option value="FREE">Free (Under Warranty / CAMC)</option>
                        <option value="BILLABLE">Chargeable to Customer</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <button
                        type="button"
                        onClick={handleAddSpareRowToRequisition}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded border border-slate-700 flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Row</span>
                      </button>
                    </div>
                  </div>

                  {/* Pending Issue Requisition Queue */}
                  {newSparesToIssue.length > 0 && (
                    <div className="mt-2 space-y-1.5 bg-slate-950/80 p-2.5 rounded-lg border border-purple-500/20">
                      <div className="text-[11px] font-bold text-purple-300">Pending Store Requisition ({newSparesToIssue.length} items to deduct):</div>
                      {newSparesToIssue.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-800">
                          <div>
                            <span className="font-mono text-purple-400 font-bold">{item.partCode}</span> · <span className="text-white">{item.name}</span>{' '}
                            <span className="text-slate-400 font-mono">({item.quantity} Nos @ ₹{item.unitCost})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={item.isFreeUnderCoverage ? 'text-emerald-400 text-[10px]' : 'text-amber-400 text-[10px]'}>
                              {item.isFreeUnderCoverage ? 'FOC' : 'Chargeable'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSpareRowFromRequisition(idx)}
                              className="text-slate-500 hover:text-rose-400"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleExecuteStoreSparesIssue}
                          disabled={issuingStoreSpares}
                          className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg shadow-md flex items-center gap-1.5"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>{issuingStoreSpares ? 'Deducting Stock...' : 'Confirm Store Stock Issue & Generate Slip'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Service Head Work Order Instructions / Site Notes:</label>
                <input
                  type="text"
                  value={ticketManageForm.serviceHeadNotes}
                  onChange={(e) => setTicketManageForm({ ...ticketManageForm, serviceHeadNotes: e.target.value })}
                  placeholder="e.g. Carry 20L Tellus 68 hydraulic oil, seal kit AG-SK-44, and safety harness for overhead platform."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              {/* Resolution Section (When Resolving or Closing) */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Resolution & Site Clearance Report:</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 text-[11px] block mb-1">Root Cause Identified</label>
                    <input
                      type="text"
                      value={ticketManageForm.rootCause}
                      onChange={(e) => setTicketManageForm({ ...ticketManageForm, rootCause: e.target.value })}
                      placeholder="e.g. Blown solenoid coil due to voltage spike"
                      className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 text-[11px] block mb-1">Work Done & Spares Replaced</label>
                    <input
                      type="text"
                      value={ticketManageForm.workDoneSummary}
                      onChange={(e) => setTicketManageForm({ ...ticketManageForm, workDoneSummary: e.target.value })}
                      placeholder="e.g. Replaced 24V DC coil, topped up hydraulic fluid, tested load"
                      className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-[11px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 text-[11px] block mb-1">Customer Sign-off / Resolution Notes</label>
                  <input
                    type="text"
                    value={ticketManageForm.resolutionNotes}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, resolutionNotes: e.target.value })}
                    placeholder="e.g. Signed service slip #482 received from plant manager Mr. Anil Patil."
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-[11px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const t = managingTicket;
                    setManagingTicket(null);
                    handleOpenServiceReportForTicket(t);
                  }}
                  className="px-3.5 py-2 bg-cyan-600/30 hover:bg-cyan-600 text-cyan-200 hover:text-white border border-cyan-500/40 text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Generate Service Report</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const t = managingTicket;
                    setManagingTicket(null);
                    handleOpenServiceQuoteModalForTicket(t);
                  }}
                  className="px-3.5 py-2 bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/40 text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Generate Service Quotation</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setManagingTicket(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTicketManagement}
                  disabled={savingTicket}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{savingTicket ? 'Saving...' : 'Save & Sync to Team Calendar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: Printable Material Store Issue Slip (MIN) Document */}
      {selectedStoreSlipTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto animate-fade-in print:p-0">
            {/* Printable Document Sheet Container */}
            <div id="service-store-slip-printable-document" className="space-y-6">
              {/* Store Slip Letterhead */}
              <div className="border-b-2 border-purple-800 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <h1 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                      Aguatech Engineers Pvt. Ltd.
                    </h1>
                    <p className="text-xs text-slate-600">Central Store Department | Works: Wagholi, Pune – 412207</p>
                    <p className="text-[10px] text-slate-400 font-mono">CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-purple-700 uppercase">Material Issue Note (MIN)</div>
                  <div className="text-sm font-bold font-mono text-slate-900">
                    {selectedStoreSlipTicket.storeSlipNumber || 'MIN-2026-0001'}
                  </div>
                  <div className="text-[10px] text-slate-500">Date: {new Date().toLocaleDateString()}</div>
                </div>
              </div>

              <div className="text-center py-1">
                <h2 className="text-sm font-black tracking-widest text-slate-800 uppercase border-y border-slate-200 py-1">
                  Store Requisition & Spare Parts Issue Slip
                </h2>
              </div>

              {/* Linked Ticket Meta */}
              <div className="grid grid-cols-2 gap-3 text-xs p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <div><span className="text-slate-500">Linked Service Ticket:</span> <strong className="font-mono text-blue-700">{selectedStoreSlipTicket.ticketNumber}</strong></div>
                  <div><span className="text-slate-500">Client / Company:</span> <strong>{selectedStoreSlipTicket.customerCompany || selectedStoreSlipTicket.customerName}</strong></div>
                  <div><span className="text-slate-500">Equipment:</span> <span className="text-slate-800">{selectedStoreSlipTicket.equipmentModel || 'Machinery'}</span></div>
                </div>
                <div>
                  <div><span className="text-slate-500">Service Call Category:</span> <strong className="text-purple-800">{(selectedStoreSlipTicket.callType || 'WARRANTY_BREAKDOWN').replace(/_/g, ' ')}</strong></div>
                  <div><span className="text-slate-500">Assigned Field Engineer:</span> <strong>{selectedStoreSlipTicket.technicianName || 'Field Technician'}</strong></div>
                  <div><span className="text-slate-500">Site Location:</span> <span>{selectedStoreSlipTicket.siteAddress || 'Works Pune'}</span></div>
                </div>
              </div>

              {/* Spares Issued Table */}
              <div className="space-y-1">
                <div className="font-bold text-xs text-slate-800 uppercase tracking-wide">
                  Items Issued from Central Store Inventory:
                </div>
                <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold border-b border-slate-300">
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Part Code</th>
                      <th className="p-2 border-r border-slate-300">Description / Spare Name</th>
                      <th className="p-2 border-r border-slate-300">Rack / Bin</th>
                      <th className="p-2 border-r border-slate-300">Qty</th>
                      <th className="p-2">Coverage Classification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(() => {
                      let items: any[] = [];
                      try {
                        if (selectedStoreSlipTicket.sparesIssuedJson) items = JSON.parse(selectedStoreSlipTicket.sparesIssuedJson);
                      } catch (e) { }

                      if (items.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="p-3 text-center text-slate-500">No items recorded in this issue slip.</td>
                          </tr>
                        );
                      }

                      return items.map((sp: any, i: number) => (
                        <tr key={i}>
                          <td className="p-2 border-r border-slate-300 font-mono">{i + 1}</td>
                          <td className="p-2 font-mono font-bold text-purple-800 border-r border-slate-300">{sp.partCode}</td>
                          <td className="p-2 font-semibold border-r border-slate-300">{sp.name}</td>
                          <td className="p-2 text-slate-600 border-r border-slate-300">{sp.shelfLocation || 'Rack B-04'}</td>
                          <td className="p-2 font-mono font-bold border-r border-slate-300">{sp.quantity} Nos</td>
                          <td className="p-2">
                            {sp.isFreeUnderCoverage ? (
                              <span className="text-emerald-700 font-semibold">Free Under Warranty / AMC</span>
                            ) : (
                              <span className="text-amber-800 font-bold">Billable: ₹{sp.totalCost || sp.billableAmount}</span>
                            )}
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Store Note & Signatures */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-300 text-xs">
                <div className="space-y-1">
                  <div className="text-slate-500">Storekeeper Handover:</div>
                  <div className="font-bold text-slate-800 pt-8">Wagholi Central Store</div>
                  <div className="text-[10px] text-slate-400">Stock Deducted in FlowERP</div>
                </div>
                <div className="text-center">
                  <div className="w-14 h-14 border-2 border-purple-700 rounded-lg flex items-center justify-center font-mono text-[8px] text-purple-800 font-bold text-center leading-tight mx-auto">
                    STORE<br />ISSUED<br />AEPL
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-slate-500">Received By (Field Engineer):</div>
                  <div className="font-bold text-slate-800 pt-8">{selectedStoreSlipTicket.technicianName || 'Service Technician'}</div>
                  <div className="text-[10px] text-slate-400">Signature & Material Acknowledgment</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedStoreSlipTicket(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => printIsolatedElement('service-store-slip-printable-document', `Service_Store_Slip_${selectedStoreSlipTicket.storeSlipNumber || 'MIN'}`)}
                className="px-5 py-2 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Material Issue Slip</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 8: Service & Breakdown Repair Quotation Creator */}
      {showServiceQuoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-4xl bg-slate-900 border border-purple-500/40 rounded-2xl shadow-2xl p-6 space-y-5 max-h-[94vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30">
                    <FileText className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-white">Generate Service & Breakdown Repair Quotation</h3>
                    <p className="text-xs text-slate-400">
                      Chargeable on-site repairs, out-of-warranty machines, customer damage & third-party global equipment
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowServiceQuoteModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Ref Number & Origin */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-purple-950/20 border border-purple-800/30 rounded-xl">
                <div>
                  <label className="text-purple-300 font-bold block mb-1">Quotation Number (Auto-Generated):</label>
                  <input
                    type="text"
                    value={serviceQuoteForm.quotationNumber}
                    onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, quotationNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-purple-500/50 rounded-lg p-2 font-mono font-bold text-purple-300 text-sm"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">State / GST Jurisdiction:</label>
                  <select
                    value={serviceQuoteForm.stateCode}
                    onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, stateCode: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                  >
                    <option value="MH">Maharashtra (CGST 9% + SGST 9%)</option>
                    <option value="OUT_OF_STATE">Out of Maharashtra (IGST 18%)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Linked Service Ticket:</label>
                  <div className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 font-mono flex items-center justify-between">
                    <span>{linkedTicketForQuote ? linkedTicketForQuote.ticketNumber : 'Standalone / Walk-in Call'}</span>
                    {linkedTicketForQuote && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 font-sans">
                        Linked
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Customer & Site Details */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                <div className="font-bold text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/60 pb-2">
                  <span className="flex items-center gap-1.5 text-blue-400">
                    <Building className="w-3.5 h-3.5" />
                    <span>Customer & Work Site Information</span>
                  </span>
                  {customers.length > 0 && (
                    <SearchableSelect
                      options={customerSearchOptions}
                      actionMode
                      size="sm"
                      accentColor="blue"
                      className="w-full sm:w-80"
                      placeholder="Search & Quick Pick Master Customer..."
                      searchPlaceholder="Search company, phone, GSTIN, city..."
                      onChange={(custId) => {
                        const cust = customers.find(c => c.id === custId);
                        if (cust) {
                          setServiceQuoteForm(prev => ({
                            ...prev,
                            customerName: cust.companyName,
                            customerCompany: cust.companyName,
                            customerPhone: cust.phone || '',
                            customerEmail: cust.email || '',
                            customerAddress: cust.shippingAddress || cust.billingAddress || '',
                            customerGst: cust.gstin || ''
                          }));
                        }
                      }}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Customer / Company Name *</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.customerCompany}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, customerCompany: e.target.value, customerName: e.target.value })}
                      placeholder="e.g. Tata Motors Ltd., Endurance Tech"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Phone</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.customerPhone}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, customerPhone: e.target.value })}
                      placeholder="+91-9876543210"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={serviceQuoteForm.customerEmail}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, customerEmail: e.target.value })}
                      placeholder="maintenance@company.com"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 block mb-1">Site / Factory Plant Address</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.customerAddress}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, customerAddress: e.target.value })}
                      placeholder="e.g. Plot B-22, Chakan Industrial Area Phase II, Pune – 410501"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Customer GSTIN</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.customerGst}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, customerGst: e.target.value })}
                      placeholder="27AABCA1234F1Z5"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Equipment Details (Aguatech or Any Global / Third-Party Brand) */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                <div className="font-bold text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/60 pb-2">
                  <span className="flex items-center gap-1.5 text-cyan-400">
                    <Factory className="w-3.5 h-3.5" />
                    <span>Equipment Identification (Aguatech or Any Global OEM Brand)</span>
                  </span>
                  {equipmentSearchOptions.length > 0 && (
                    <SearchableSelect
                      options={equipmentSearchOptions}
                      actionMode
                      size="sm"
                      accentColor="cyan"
                      className="w-full sm:w-96"
                      placeholder="Search Equipment Model, Serial No. or Catalog..."
                      searchPlaceholder="Type model code (ASPS500, ADL-10), serial no., or machine name..."
                      onChange={(val) => {
                        if (val.startsWith('WARRANTY::')) {
                          const wId = val.replace('WARRANTY::', '');
                          const w = warranties.find((x) => x.id === wId);
                          if (w) {
                            setServiceQuoteForm((prev) => ({
                              ...prev,
                              equipmentName: w.machineSerial?.product?.name || prev.equipmentName,
                              modelNo: w.machineSerial?.product?.itemCode || prev.modelNo,
                              serialNo: w.machineSerial?.serialNumber || prev.serialNo,
                              makeBrand: 'Aguatech Engineers'
                            }));
                          }
                        } else if (val.startsWith('PRODUCT::')) {
                          const pId = val.replace('PRODUCT::', '');
                          const prod = catalogProducts.find((p) => p.id === pId);
                          if (prod) {
                            setServiceQuoteForm((prev) => ({
                              ...prev,
                              equipmentName: prod.name,
                              modelNo: prod.itemCode,
                              makeBrand: prod.name.toLowerCase().includes('dingli')
                                ? 'Dingli'
                                : prod.name.toLowerCase().includes('stakon')
                                ? 'Stakon'
                                : 'Aguatech Engineers'
                            }));
                          }
                        }
                      }}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Equipment Name / Type *</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.equipmentName}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, equipmentName: e.target.value })}
                      placeholder="e.g. Electric Walkie Stacker 1.5T, Reach Truck, Scissor Lift"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Make / Manufacturer Brand *</label>
                    <SearchableSelect
                      options={oemBrandOptions}
                      value={serviceQuoteForm.makeBrand}
                      accentColor="cyan"
                      placeholder="Search OEM Brand..."
                      searchPlaceholder="Search Aguatech, Godrej, Toyota, Dingli, Stakon, Linde..."
                      onChange={(val) => setServiceQuoteForm({ ...serviceQuoteForm, makeBrand: val })}
                    />
                  </div>
                  {serviceQuoteForm.makeBrand === 'OTHER' && (
                    <div>
                      <label className="text-amber-400 block mb-1">Specify Other Global OEM Brand:</label>
                      <input
                        type="text"
                        value={serviceQuoteForm.customMakeBrand}
                        onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, customMakeBrand: e.target.value })}
                        placeholder="e.g. Heli, Hangcha, Noblelift, Komatsu"
                        className="w-full bg-slate-900 border border-amber-500/50 rounded-lg p-2 text-white"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-slate-400 block mb-1">Model Number / Code</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.modelNo}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, modelNo: e.target.value })}
                      placeholder="e.g. AEFE-15, GX-15, CDD-15"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Machine Serial No. / Asset Tag</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.serialNo}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, serialNo: e.target.value })}
                      placeholder="e.g. AG-2023-481 or MHE-8921"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-emerald-400 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Plant Location / Shop Floor Section</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.siteLocation}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, siteLocation: e.target.value })}
                      placeholder="e.g. Raw Material Store - Bay 3"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Breakdown Defect & Reason for Chargeable Service */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                <div className="font-bold text-white flex items-center justify-between border-b border-slate-800/60 pb-1.5">
                  <span className="flex items-center gap-1.5 text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Breakdown Diagnosis & Chargeable Justification</span>
                  </span>
                  <span className="text-[10px] text-amber-300 font-mono">Formal Estimate Justification</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 block mb-1 font-semibold">
                      Reason for Chargeable Service (Why this is quoted to customer) *
                    </label>
                    <select
                      value={serviceQuoteForm.chargeableReason}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, chargeableReason: e.target.value })}
                      className="w-full bg-slate-900 border border-amber-500/40 rounded-lg p-2 text-amber-300 font-semibold"
                    >
                      <option value="Customer-Side Damaged / Collision / Operator Negligence (Outside AMC/Warranty Scope)">
                        Customer-Side Damaged / Collision / Operator Negligence (Outside AMC/Warranty Scope)
                      </option>
                      <option value="Out-of-Warranty Chargeable Breakdown Repair">
                        Out-of-Warranty Chargeable Breakdown Repair
                      </option>
                      <option value="Electrical Surge / Water Ingress / Environmental Contamination Damage">
                        Electrical Surge / Water Ingress / Environmental Contamination Damage
                      </option>
                      <option value="Routine Wear & Tear Parts Replacement (Consumables Overhaul)">
                        Routine Wear & Tear Parts Replacement (Consumables Overhaul)
                      </option>
                      <option value="Third-Party Global OEM Machinery Service & Overhaul">
                        Third-Party Global OEM Machinery Service & Overhaul
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Reported Breakdown Defect / Problem Description *</label>
                    <textarea
                      rows={3}
                      value={serviceQuoteForm.problemDescription}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, problemDescription: e.target.value })}
                      placeholder="e.g. Operator collided with warehouse rack beam; mast bent 15 degrees, drive wheel worn out, hydraulic cylinder leaking oil."
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Proposed Scope of Engineering Repair Work</label>
                    <textarea
                      rows={3}
                      value={serviceQuoteForm.scopeOfWork}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, scopeOfWork: e.target.value })}
                      placeholder="e.g. 1. Dismantle mast assembly&#10;2. Replace hydraulic cylinder seal kit&#10;3. Replace PU drive wheel&#10;4. Full load testing"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-[11px]"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Attending Service Technician</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.technicianName}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, technicianName: e.target.value })}
                      placeholder="e.g. Ganesh Shinde (Senior Service Engineer)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Technician Phone</label>
                    <input
                      type="text"
                      value={serviceQuoteForm.engineerPhone}
                      onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, engineerPhone: e.target.value })}
                      placeholder="+91-9876543210"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Billable Spares & Labor Items */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-purple-500/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-purple-400" />
                    <span className="font-bold text-white">Billable Spares (From Stock) & Service Labor Charges</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Searchable Quick Pick Spare from Central Stock */}
                    {spares.length > 0 && (
                      <SearchableSelect
                        options={spareSearchOptions}
                        actionMode
                        size="sm"
                        accentColor="purple"
                        className="w-full sm:w-80"
                        placeholder="+ Search & Add Spare from Central Stock..."
                        searchPlaceholder="Search part code, spare name, HSN, shelf..."
                        onChange={(spareId) => {
                          if (spareId) handleAddQuickSpareToQuote(spareId);
                        }}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => handleAddStandardLaborRow('Field Service Breakdown Visit, Fault Diagnosis & Inspection Charges', 2500)}
                      className="px-2.5 py-1 rounded bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 text-[10px] font-bold"
                    >
                      + Visit Charge (₹2,500)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddStandardLaborRow('On-site Mechanical Overhaul, Welding & Component Fitting Labor', 3500)}
                      className="px-2.5 py-1 rounded bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 text-[10px] font-bold"
                    >
                      + Overhaul Labor (₹3,500)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setServiceQuoteItems(prev => [
                          ...prev,
                          {
                            id: `row-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                            itemType: 'SPARE',
                            partCode: 'SPR-CUSTOM',
                            description: 'Custom Replacement Part',
                            hsnCode: '8431',
                            quantity: 1,
                            unitRate: 1500,
                            gstPercent: 18.0
                          }
                        ]);
                      }}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold"
                    >
                      + Custom Item
                    </button>
                  </div>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="p-2 w-20">Type</th>
                        <th className="p-2 w-28">Part Code</th>
                        <th className="p-2">Item Description & Specification</th>
                        <th className="p-2 w-20">HSN</th>
                        <th className="p-2 w-16 text-center">Qty</th>
                        <th className="p-2 w-24 text-right">Unit Rate (₹)</th>
                        <th className="p-2 w-16 text-center">GST %</th>
                        <th className="p-2 w-28 text-right">Total (₹)</th>
                        <th className="p-2 w-10 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono">
                      {serviceQuoteItems.map((item, idx) => {
                        const lineTaxable = (Number(item.quantity) || 1) * (Number(item.unitRate) || 0);
                        const lineGst = lineTaxable * ((Number(item.gstPercent) || 18) / 100);
                        const lineTotal = lineTaxable + lineGst;

                        return (
                          <tr key={item.id} className="hover:bg-slate-900/40">
                            <td className="p-2">
                              <select
                                value={item.itemType}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, {
                                  itemType: e.target.value as any,
                                  hsnCode: e.target.value === 'LABOR' ? '9987' : '8431'
                                })}
                                className="bg-slate-950 border border-slate-700 rounded text-[10px] p-1 text-slate-300 w-full"
                              >
                                <option value="SPARE">SPARE</option>
                                <option value="LABOR">LABOR</option>
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.partCode}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, { partCode: e.target.value })}
                                className="bg-slate-950 border border-slate-700 rounded text-[11px] p-1 text-purple-300 w-full"
                              />
                            </td>
                            <td className="p-2 font-sans">
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, { description: e.target.value })}
                                className="bg-slate-950 border border-slate-700 rounded text-[11px] p-1 text-white w-full"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.hsnCode}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, { hsnCode: e.target.value })}
                                className="bg-slate-950 border border-slate-700 rounded text-[10px] p-1 text-slate-400 w-full text-center"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, { quantity: Number(e.target.value) || 1 })}
                                className="bg-slate-950 border border-slate-700 rounded text-[11px] p-1 text-white w-full text-center"
                              />
                            </td>
                            <td className="p-2 text-right">
                              <input
                                type="number"
                                value={item.unitRate}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, { unitRate: Number(e.target.value) || 0 })}
                                className="bg-slate-950 border border-slate-700 rounded text-[11px] p-1 text-emerald-400 w-full text-right"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <input
                                type="number"
                                value={item.gstPercent}
                                onChange={(e) => handleUpdateQuoteItemRow(item.id, { gstPercent: Number(e.target.value) || 0 })}
                                className="bg-slate-950 border border-slate-700 rounded text-[10px] p-1 text-slate-400 w-full text-center"
                              />
                            </td>
                            <td className="p-2 text-right text-emerald-400 font-bold">
                              ₹{Math.round(lineTotal).toLocaleString('en-IN')}
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveQuoteItemRow(item.id)}
                                className="text-slate-500 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Calculation Summary Block */}
                {(() => {
                  const subTotal = serviceQuoteItems.reduce((acc, it) => acc + ((Number(it.quantity) || 1) * (Number(it.unitRate) || 0)), 0);
                  const discount = Number(serviceQuoteForm.discountAmount) || 0;
                  const taxable = Math.max(0, subTotal - discount);
                  const isIntraState = serviceQuoteForm.stateCode === 'MH';
                  const cgst = isIntraState ? taxable * 0.09 : 0;
                  const sgst = isIntraState ? taxable * 0.09 : 0;
                  const igst = !isIntraState ? taxable * 0.18 : 0;
                  const grandTotal = Math.round(taxable + cgst + sgst + igst);

                  return (
                    <div className="flex flex-col sm:flex-row items-end justify-between gap-4 p-3 bg-slate-900 rounded-xl border border-slate-800">
                      <div className="flex items-center gap-2">
                        <label className="text-slate-400">Apply Commercial Discount (₹):</label>
                        <input
                          type="number"
                          value={serviceQuoteForm.discountAmount}
                          onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, discountAmount: Number(e.target.value) || 0 })}
                          className="w-28 bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-mono text-xs"
                        />
                      </div>

                      <div className="space-y-1 text-right text-xs font-mono">
                        <div><span className="text-slate-400">Subtotal (Basic Spares + Labor):</span> <strong className="text-white">₹{subTotal.toLocaleString('en-IN')}</strong></div>
                        {discount > 0 && <div><span className="text-amber-400">Discount:</span> <strong className="text-amber-400">-₹{discount.toLocaleString('en-IN')}</strong></div>}
                        <div><span className="text-slate-400">Taxable Value:</span> <strong className="text-white">₹{taxable.toLocaleString('en-IN')}</strong></div>
                        {isIntraState ? (
                          <>
                            <div><span className="text-slate-400">CGST (9%):</span> <strong className="text-slate-300">₹{Math.round(cgst).toLocaleString('en-IN')}</strong></div>
                            <div><span className="text-slate-400">SGST (9%):</span> <strong className="text-slate-300">₹{Math.round(sgst).toLocaleString('en-IN')}</strong></div>
                          </>
                        ) : (
                          <div><span className="text-slate-400">IGST (18%):</span> <strong className="text-slate-300">₹{Math.round(igst).toLocaleString('en-IN')}</strong></div>
                        )}
                        <div className="text-base pt-1 border-t border-slate-700">
                          <span className="text-white font-bold font-sans">Grand Total:</span> <strong className="text-emerald-400 text-lg font-black">₹{grandTotal.toLocaleString('en-IN')}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Commercial Terms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <div>
                  <label className="text-slate-400 block mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={serviceQuoteForm.paymentTerms}
                    onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, paymentTerms: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Completion / Delivery Time</label>
                  <input
                    type="text"
                    value={serviceQuoteForm.deliveryTerms}
                    onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, deliveryTerms: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Warranty on Newly Replaced Spares</label>
                  <input
                    type="text"
                    value={serviceQuoteForm.warrantyTerms}
                    onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, warrantyTerms: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Validity (Days)</label>
                  <input
                    type="number"
                    value={serviceQuoteForm.validityDays}
                    onChange={(e) => setServiceQuoteForm({ ...serviceQuoteForm, validityDays: Number(e.target.value) || 15 })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowServiceQuoteModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveServiceQuote}
                disabled={savingServiceQuote}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{savingServiceQuote ? 'Saving Quotation...' : 'Save & Generate Official Quotation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 9: Official Printable Service Repair Quotation Document Sheet */}
      {viewingServiceQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 max-h-[95vh] overflow-y-auto print:p-0 print:max-h-none print:shadow-none">
            {/* Top Toolbar (Hidden on Print) */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded bg-purple-100 text-purple-800 font-mono font-bold text-xs border border-purple-200">
                  {viewingServiceQuote.quotationNumber}
                </span>
                <span className="text-xs text-slate-600 font-semibold truncate max-w-[250px]">
                  {viewingServiceQuote.customerCompany || viewingServiceQuote.customerName}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShareServiceQuoteWhatsApp(viewingServiceQuote)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSendServiceQuoteEmail(viewingServiceQuote)}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Quote</span>
                </button>

                <button
                  type="button"
                  onClick={() => printIsolatedElement('service-repair-quote-printable-document', `Service_Quotation_${viewingServiceQuote.quotationNumber}`)}
                  className="px-4 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewingServiceQuote(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* PRINTABLE DOCUMENT SHEET */}
            {(() => {
              let specs: any = {};
              try {
                if (viewingServiceQuote.specificationsNotes) specs = JSON.parse(viewingServiceQuote.specificationsNotes);
              } catch (e) { }
              const eq = specs.equipmentDetails || {};

              return (
                <div id="service-repair-quote-printable-document" className="space-y-6 text-slate-900 bg-white">
                  {/* Official Header */}
                  <div className="border-b-2 border-slate-900 pb-3 flex items-center justify-between">
                    <div className="flex items-center gap-3.5">
                      <AeplLogo size="lg" />
                      <div>
                        <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase leading-none">
                          AGUATECH ENGINEERS PVT. LTD.
                        </h1>
                        <p className="text-xs text-slate-700 font-semibold mt-1">
                          Central Service & Field Engineering Division
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Registered Office & Works: Gat No. 123, Nagar Road, Wagholi, Pune – 412207, Maharashtra
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">
                          CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2 | PAN: AAWCA1592J
                        </p>
                      </div>
                    </div>

                    <div className="text-right text-[10px] text-slate-600 space-y-0.5">
                      <div className="font-bold text-slate-800">Support Desk:</div>
                      <div>+91-7030914656 / 57</div>
                      <div className="font-mono text-blue-700">service@aguatech.in</div>
                      <div>www.aguatech.in</div>
                    </div>
                  </div>

                  {/* Title Banner */}
                  <div className="bg-slate-900 text-white p-2 rounded text-center">
                    <h2 className="text-xs uppercase font-extrabold tracking-wider">
                      ESTIMATE & QUOTATION FOR CHARGEABLE FIELD SERVICE / BREAKDOWN REPAIRS
                    </h2>
                  </div>

                  {/* Customer & Quote Meta Grid */}
                  <div className="grid grid-cols-2 gap-4 text-xs border border-slate-300 rounded-lg p-3 bg-slate-50/60">
                    <div className="space-y-1">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Customer & Site Address:</div>
                      <div className="font-black text-slate-900 text-sm">{viewingServiceQuote.customerCompany || viewingServiceQuote.customerName}</div>
                      <div className="text-slate-700">{viewingServiceQuote.customerAddress || 'Factory Works'}</div>
                      {viewingServiceQuote.customerPhone && <div><span className="text-slate-500">Phone:</span> <span className="font-mono">{viewingServiceQuote.customerPhone}</span></div>}
                      {viewingServiceQuote.customerEmail && <div><span className="text-slate-500">Email:</span> {viewingServiceQuote.customerEmail}</div>}
                      <div><span className="text-slate-500">Customer GSTIN:</span> <span className="font-mono font-bold">{viewingServiceQuote.customerGst || 'Not Provided / Unregistered'}</span></div>
                    </div>

                    <div className="space-y-1 text-right border-l border-slate-200 pl-4 font-mono">
                      <div><span className="text-slate-500 font-sans">Quotation Ref:</span> <strong className="text-purple-800 text-sm">{viewingServiceQuote.quotationNumber}</strong></div>
                      <div><span className="text-slate-500 font-sans">Date:</span> <strong>{new Date(viewingServiceQuote.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></div>
                      <div><span className="text-slate-500 font-sans">Validity:</span> <strong>{viewingServiceQuote.validityDays || 15} Days</strong></div>
                      {specs.ticketNumber && (
                        <div><span className="text-slate-500 font-sans">Linked Service Ticket:</span> <strong className="text-blue-700">{specs.ticketNumber}</strong></div>
                      )}
                      {specs.technicianName && (
                        <div><span className="text-slate-500 font-sans">Service Engineer:</span> <strong className="font-sans">{specs.technicianName} {specs.engineerPhone ? `(${specs.engineerPhone})` : ''}</strong></div>
                      )}
                    </div>
                  </div>

                  {/* Equipment Identification Block */}
                  <div className="border border-slate-300 rounded-lg overflow-hidden text-xs">
                    <div className="bg-slate-100 px-3 py-1.5 font-bold uppercase text-[10px] tracking-wider text-slate-700 border-b border-slate-300">
                      Equipment Under Service & Repair
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-white">
                      <div>
                        <div className="text-[10px] text-slate-500">Equipment Type:</div>
                        <div className="font-bold text-slate-900">{eq.equipmentName || 'MHE Equipment'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Make / OEM Brand:</div>
                        <div className="font-bold text-slate-900">{eq.makeBrand || 'Aguatech Engineers'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Model Number:</div>
                        <div className="font-mono text-slate-900">{eq.modelNo || 'Standard Model'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Machine Serial No.:</div>
                        <div className="font-mono font-bold text-emerald-800">{eq.serialNo || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Problem Statement & Repair Scope */}
                  <div className="border border-slate-300 rounded-lg overflow-hidden text-xs">
                    <div className="bg-slate-100 px-3 py-1.5 font-bold uppercase text-[10px] tracking-wider text-slate-700 border-b border-slate-300">
                      Problem Statement & Engineering Scope of Work
                    </div>
                    <div className="p-3 space-y-2 bg-white">
                      <div>
                        <span className="font-bold text-slate-800">Defect Reported / Observed: </span>
                        <span className="text-slate-700">{specs.problemDescription || 'Breakdown repair & spare parts replacement'}</span>
                      </div>
                      <div>
                        <span className="font-bold text-amber-800">Chargeability Justification: </span>
                        <span className="text-slate-700">{specs.chargeableReason || 'Out-of-Warranty / Customer Damaged'}</span>
                      </div>
                      {specs.scopeOfWork && (
                        <div className="pt-1 border-t border-slate-100">
                          <span className="font-bold text-slate-800 block mb-0.5">Scope of Work:</span>
                          <p className="text-slate-700 whitespace-pre-line text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
                            {specs.scopeOfWork}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Items Table */}
                  <div className="border border-slate-300 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-bold border-b border-slate-300">
                        <tr>
                          <th className="p-2 w-10 text-center">Sr.</th>
                          <th className="p-2">Description of Spares & Field Services</th>
                          <th className="p-2 w-20 text-center">HSN/SAC</th>
                          <th className="p-2 w-14 text-center">Qty</th>
                          <th className="p-2 w-24 text-right">Unit Rate (₹)</th>
                          <th className="p-2 w-24 text-right">Taxable (₹)</th>
                          <th className="p-2 w-16 text-center">GST %</th>
                          <th className="p-2 w-28 text-right">Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-800 font-mono text-[11px]">
                        {viewingServiceQuote.items && viewingServiceQuote.items.length > 0 ? (
                          viewingServiceQuote.items.map((item, idx) => {
                            const taxable = Number(item.taxableRate) || (Number(item.quantity) * Number(item.unitRate));
                            return (
                              <tr key={item.id || idx}>
                                <td className="p-2 text-center text-slate-500 font-sans">{idx + 1}</td>
                                <td className="p-2 font-sans font-medium text-slate-900">{item.description}</td>
                                <td className="p-2 text-center text-slate-600">{item.hsnCode || '8431'}</td>
                                <td className="p-2 text-center">{item.quantity}</td>
                                <td className="p-2 text-right">₹{item.unitRate?.toLocaleString('en-IN')}</td>
                                <td className="p-2 text-right">₹{taxable?.toLocaleString('en-IN')}</td>
                                <td className="p-2 text-center">{item.gstPercent || 18}%</td>
                                <td className="p-2 text-right font-bold text-slate-950">₹{item.totalAmount?.toLocaleString('en-IN')}</td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={8} className="p-4 text-center text-slate-400 italic">No line items in quotation</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Financial Total Block */}
                  <div className="flex justify-end text-xs font-mono">
                    <div className="w-72 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-600 font-sans">Subtotal (Basic):</span>
                        <strong>₹{viewingServiceQuote.subTotal?.toLocaleString('en-IN')}</strong>
                      </div>
                      {viewingServiceQuote.discountAmount > 0 && (
                        <div className="flex justify-between text-amber-700">
                          <span className="font-sans">Discount:</span>
                          <strong>-₹{viewingServiceQuote.discountAmount?.toLocaleString('en-IN')}</strong>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-slate-200 pt-1">
                        <span className="text-slate-600 font-sans">Taxable Value:</span>
                        <strong>₹{viewingServiceQuote.taxableAmount?.toLocaleString('en-IN')}</strong>
                      </div>
                      {viewingServiceQuote.stateCode === 'MH' ? (
                        <>
                          <div className="flex justify-between text-slate-700">
                            <span className="font-sans">CGST (9%):</span>
                            <span>₹{Math.round(viewingServiceQuote.cgstAmount || 0).toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between text-slate-700">
                            <span className="font-sans">SGST (9%):</span>
                            <span>₹{Math.round(viewingServiceQuote.sgstAmount || 0).toLocaleString('en-IN')}</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between text-slate-700">
                          <span className="font-sans">IGST (18%):</span>
                          <span>₹{Math.round(viewingServiceQuote.igstAmount || 0).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-bold border-t-2 border-slate-900 pt-1 text-slate-950">
                        <span className="font-sans">Grand Total:</span>
                        <strong className="text-base font-black text-purple-900">₹{viewingServiceQuote.grandTotal?.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Commercial Terms & Bank Info */}
                  <div className="grid grid-cols-2 gap-4 text-[11px] border border-slate-300 rounded-lg p-3 bg-slate-50/50">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-800 uppercase text-[10px]">Commercial Terms & Conditions:</div>
                      <div>1. <strong>Payment Terms:</strong> {viewingServiceQuote.paymentTerms || '100% on completion of repair work & testing'}</div>
                      <div>2. <strong>Delivery / Work Execution:</strong> {viewingServiceQuote.deliveryTerms || 'Immediate from stock / 2-3 working days'}</div>
                      <div>3. <strong>Warranty on Spares:</strong> {viewingServiceQuote.warrantyTerms || '90 Days manufacturing warranty on new parts'}</div>
                      <div>4. <strong>Customer Scope:</strong> {viewingServiceQuote.customerScope || 'Safe machine access, 3-Phase power point, test load'}</div>
                      <div>5. <strong>Validity:</strong> {viewingServiceQuote.validityDays || 15} Days from quotation date</div>
                    </div>

                    <div className="space-y-1 border-l border-slate-200 pl-4">
                      <div className="font-bold text-slate-800 uppercase text-[10px]">Bank Details for RTGS / NEFT:</div>
                      <div><strong>Beneficiary:</strong> AGUATECH ENGINEERS PVT. LTD.</div>
                      <div><strong>Bank:</strong> HDFC Bank</div>
                      <div><strong>Account No.:</strong> 50200064892145 (Current)</div>
                      <div><strong>IFSC Code:</strong> HDFC0001812</div>
                      <div><strong>Branch:</strong> Nagar Road, Pune</div>
                    </div>
                  </div>

                  {/* Signature Blocks */}
                  <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                    <div className="border border-slate-300 rounded-lg p-3 text-center space-y-8">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Customer Work Order Authorization & Acceptance:</div>
                      <div className="text-[10px] text-slate-400 pt-6">Signature & Official Seal with Date</div>
                    </div>

                    <div className="border border-slate-300 rounded-lg p-3 text-center space-y-8">
                      <div className="text-[10px] uppercase font-bold text-slate-500">For AGUATECH ENGINEERS PVT. LTD.</div>
                      <div className="text-[10px] text-slate-400 pt-6">Authorized Service Signatory</div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL: Service Ticket Delete Audit */}
      <DeleteAuditModal
        isOpen={!!deletingTicket}
        onClose={() => setDeletingTicket(null)}
        onConfirm={handleDeleteTicket}
        itemType="Service Ticket"
        itemNumber={deletingTicket?.ticketNumber || ''}
        partyName={deletingTicket?.customerName || deletingTicket?.customerCompany || ''}
        amount={deletingTicket?.billableToCustomer || 0}
        isTestEntry={true}
      />

      {/* MODAL: Service Quotation Delete Audit */}
      <DeleteAuditModal
        isOpen={!!deletingQuote}
        onClose={() => setDeletingQuote(null)}
        onConfirm={handleDeleteQuote}
        itemType="Service Repair Quotation"
        itemNumber={deletingQuote?.quotationNumber || ''}
        partyName={deletingQuote?.customerCompany || deletingQuote?.customerName || ''}
        amount={deletingQuote?.grandTotal || 0}
        isTestEntry={true}
      />

      {/* MODAL: Tax Invoice Delete Audit */}
      <DeleteAuditModal
        isOpen={!!deletingInvoice}
        onClose={() => setDeletingInvoice(null)}
        onConfirm={handleDeleteInvoice}
        itemType="Tax Invoice"
        itemNumber={deletingInvoice?.invoiceNumber || ''}
        partyName={deletingInvoice?.customerCompany || deletingInvoice?.customerName || ''}
        amount={deletingInvoice?.totalAmount || 0}
        isTestEntry={true}
      />

      {/* MODAL: AMC Contract Delete Audit */}
      <DeleteAuditModal
        isOpen={!!deletingAmc}
        onClose={() => setDeletingAmc(null)}
        onConfirm={handleDeleteAmc}
        itemType="AMC Contract"
        itemNumber={deletingAmc?.contractNumber || ''}
        partyName={deletingAmc?.customerCompany || deletingAmc?.customerName || ''}
        amount={deletingAmc?.contractValue || 0}
        isTestEntry={true}
      />

      {/* MODAL: Warranty Delete Audit */}
      <DeleteAuditModal
        isOpen={!!deletingWarranty}
        onClose={() => setDeletingWarranty(null)}
        onConfirm={handleDeleteWarranty}
        itemType="Warranty Certificate"
        itemNumber={deletingWarranty?.machineSerial?.serialNumber || deletingWarranty?.id || ''}
        partyName={deletingWarranty?.customerName || deletingWarranty?.customerCompany || ''}
        amount={0}
        isTestEntry={true}
      />

      {/* MODAL 10: Register Customer PO Received */}
      {poModalQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Record Customer Purchase Order (PO)</h3>
              </div>
              <button
                type="button"
                onClick={() => setPoModalQuote(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Quote Reference:</span>
                <span className="font-mono font-bold text-purple-400">{poModalQuote.quotationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Customer:</span>
                <span className="font-semibold text-white">{poModalQuote.customerCompany || poModalQuote.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Quoted Total:</span>
                <span className="font-mono font-bold text-emerald-400">₹{poModalQuote.grandTotal?.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmCustomerPo} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Customer PO / Work Order Number <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PO/2026/0912 or Email WO Reference"
                  value={poFormData.customerPoNumber}
                  onChange={(e) => setPoFormData({ ...poFormData, customerPoNumber: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">PO Release Date</label>
                  <input
                    type="date"
                    value={poFormData.customerPoDate}
                    onChange={(e) => setPoFormData({ ...poFormData, customerPoDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Advance Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={poFormData.advanceReceived}
                    onChange={(e) => setPoFormData({ ...poFormData, advanceReceived: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Special Execution Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Customer work permit requirements, shutdown timing, gate pass notes..."
                  value={poFormData.notes}
                  onChange={(e) => setPoFormData({ ...poFormData, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setPoModalQuote(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWorkflow}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold rounded-lg shadow-lg flex items-center gap-1.5"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{isSubmittingWorkflow ? 'Registering PO...' : 'Confirm PO & Authorize Work'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 11: Issue GST Tax Invoice upon Repair Completion */}
      {invoiceModalQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Issue Official GST Tax Invoice</h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceModalQuote(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Quote Reference:</span>
                <span className="font-mono font-bold text-purple-400">{invoiceModalQuote.quotationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Client / Plant:</span>
                <span className="font-semibold text-white">{invoiceModalQuote.customerCompany || invoiceModalQuote.customerName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[10px]">Taxable Amount:</span>
                  <span className="font-mono text-slate-200">₹{invoiceModalQuote.taxableAmount?.toLocaleString('en-IN')}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[10px]">GST Total (18%):</span>
                  <span className="font-mono text-slate-200">₹{((invoiceModalQuote.cgstAmount || 0) + (invoiceModalQuote.sgstAmount || 0) + (invoiceModalQuote.igstAmount || 0))?.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-800">
                <span className="font-bold text-white">Grand Total Payable:</span>
                <span className="font-mono font-black text-cyan-400 text-sm">₹{invoiceModalQuote.grandTotal?.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={handleIssueServiceInvoice} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Field Engineer / Dispatch By</label>
                  <input
                    type="text"
                    value={invoiceFormData.transporterName}
                    onChange={(e) => setInvoiceFormData({ ...invoiceFormData, transporterName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Service Vehicle / Tag No.</label>
                  <input
                    type="text"
                    value={invoiceFormData.vehicleNumber}
                    onChange={(e) => setInvoiceFormData({ ...invoiceFormData, vehicleNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Invoice Notes / Work Done Completion Remarks</label>
                <textarea
                  rows={2}
                  placeholder="On-site breakdown repair and spare parts replacement completed and load tested."
                  value={invoiceFormData.notes}
                  onChange={(e) => setInvoiceFormData({ ...invoiceFormData, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px] flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Issuing this invoice will automatically loop it into the <strong>Payment Recovery Hub</strong> for outstanding collection tracking.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setInvoiceModalQuote(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWorkflow}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold rounded-lg shadow-lg flex items-center gap-1.5"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>{isSubmittingWorkflow ? 'Generating Invoice...' : 'Generate Official GST Invoice'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 12: Record Customer Payment Received */}
      {paymentModalQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Record Service Payment Received</h3>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalQuote(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Quote Reference:</span>
                <span className="font-mono font-bold text-purple-400">{paymentModalQuote.quotationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Customer:</span>
                <span className="font-semibold text-white">{paymentModalQuote.customerCompany || paymentModalQuote.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Invoice Grand Total:</span>
                <span className="font-mono font-black text-emerald-400 text-sm">₹{paymentModalQuote.grandTotal?.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={handleRecordServicePayment} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Amount Received (₹) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={paymentFormData.amount}
                    onChange={(e) => setPaymentFormData({ ...paymentFormData, amount: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payment Date</label>
                  <input
                    type="date"
                    value={paymentFormData.paymentDate}
                    onChange={(e) => setPaymentFormData({ ...paymentFormData, paymentDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payment Mode</label>
                  <select
                    value={paymentFormData.paymentMode}
                    onChange={(e) => setPaymentFormData({ ...paymentFormData, paymentMode: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="NEFT_RTGS">Bank NEFT / RTGS Transfer</option>
                    <option value="IMPS">Instant IMPS</option>
                    <option value="UPI">Corporate UPI QR</option>
                    <option value="CHEQUE">Bank Cheque</option>
                    <option value="CASH">Cash Voucher</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">UTR / Cheque / Bank Ref No.</label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC98471203"
                    value={paymentFormData.utrNumber}
                    onChange={(e) => setPaymentFormData({ ...paymentFormData, utrNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Settlement / Voucher Notes</label>
                <textarea
                  rows={2}
                  placeholder="Payment received against final repair completion sign-off."
                  value={paymentFormData.notes}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Recording payment marks the Invoice and Quotation as <strong>PAID & CLOSED</strong>, creates an Accounting Ledger entry, and closes the linked ticket.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setPaymentModalQuote(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWorkflow}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-lg shadow-lg flex items-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{isSubmittingWorkflow ? 'Recording...' : 'Confirm Payment & Close Service Call'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Tax Invoice */}
      {editingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Edit Tax Invoice {editingInvoice.invoiceNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingInvoice(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditInvoice} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Invoice Total Amount (₹)</label>
                  <input
                    type="number"
                    value={editInvoiceForm.grandTotal}
                    onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, grandTotal: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payment Status</label>
                  <select
                    value={editInvoiceForm.paymentStatus}
                    onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, paymentStatus: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="UNPAID">UNPAID (Pending Full Amount)</option>
                    <option value="PARTIAL">PARTIAL (Advance Received)</option>
                    <option value="PAID">PAID (Settled in Full)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Transporter / Delivery Mode</label>
                  <input
                    type="text"
                    value={editInvoiceForm.transporterName}
                    onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, transporterName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Vehicle / Reg. Number</label>
                  <input
                    type="text"
                    value={editInvoiceForm.vehicleNumber}
                    onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, vehicleNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Invoice Notes / Logistics Details</label>
                <textarea
                  rows={2}
                  value={editInvoiceForm.notes}
                  onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <label className="block text-amber-300 font-bold mb-1">
                  Reason for Modification (Mandatory Audit Trail) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Corrected vehicle number / updated invoice total"
                  value={editInvoiceForm.editReason}
                  onChange={(e) => setEditInvoiceForm({ ...editInvoiceForm, editReason: e.target.value })}
                  className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingInvoice(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save Invoice Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit AMC Contract */}
      {editingAmc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Edit AMC Contract {editingAmc.contractNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingAmc(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditAmc} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Contract Value (₹)</label>
                  <input
                    type="number"
                    value={editAmcForm.contractValue}
                    onChange={(e) => setEditAmcForm({ ...editAmcForm, contractValue: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Contract Type</label>
                  <select
                    value={editAmcForm.contractType}
                    onChange={(e) => setEditAmcForm({ ...editAmcForm, contractType: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="COMPREHENSIVE">COMPREHENSIVE (Spares + Labor)</option>
                    <option value="NON_COMPREHENSIVE">NON-COMPREHENSIVE (Labor Only)</option>
                    <option value="LABOUR_ONLY">LABOUR ONLY</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editAmcForm.startDate}
                    onChange={(e) => setEditAmcForm({ ...editAmcForm, startDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">End / Expiry Date</label>
                  <input
                    type="date"
                    value={editAmcForm.endDate}
                    onChange={(e) => setEditAmcForm({ ...editAmcForm, endDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Annual PM Visits Included</label>
                  <input
                    type="number"
                    value={editAmcForm.preventiveVisitsCount}
                    onChange={(e) => setEditAmcForm({ ...editAmcForm, preventiveVisitsCount: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Renewal Status</label>
                  <select
                    value={editAmcForm.renewalStatus}
                    onChange={(e) => setEditAmcForm({ ...editAmcForm, renewalStatus: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="EXPIRING_SOON">EXPIRING SOON</option>
                    <option value="RENEWED">RENEWED</option>
                    <option value="EXPIRED">EXPIRED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Terms & Conditions</label>
                <textarea
                  rows={2}
                  value={editAmcForm.termsAndConditions}
                  onChange={(e) => setEditAmcForm({ ...editAmcForm, termsAndConditions: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <label className="block text-amber-300 font-bold mb-1">
                  Reason for Modification (Mandatory Audit Trail) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Contract period extension / PM visit adjustment"
                  value={editAmcForm.editReason}
                  onChange={(e) => setEditAmcForm({ ...editAmcForm, editReason: e.target.value })}
                  className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingAmc(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save AMC Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Warranty Record */}
      {editingWarranty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Edit Warranty Certificate</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingWarranty(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditWarranty} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Customer / Company</label>
                  <input
                    type="text"
                    value={editWarrantyForm.customerName}
                    onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, customerName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Customer Phone</label>
                  <input
                    type="text"
                    value={editWarrantyForm.customerPhone}
                    onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, customerPhone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Warranty Start Date</label>
                  <input
                    type="date"
                    value={editWarrantyForm.startDate}
                    onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, startDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Warranty End Date</label>
                  <input
                    type="date"
                    value={editWarrantyForm.endDate}
                    onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, endDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Warranty Status</label>
                <select
                  value={editWarrantyForm.status}
                  onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="EXPIRING_SOON">EXPIRING SOON</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="VOID">VOID / CANCELLED</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Warranty Terms</label>
                <textarea
                  rows={2}
                  value={editWarrantyForm.terms}
                  onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, terms: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <label className="block text-amber-300 font-bold mb-1">
                  Reason for Modification (Mandatory Audit Trail) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Extended warranty period by 30 days due to delayed site erection"
                  value={editWarrantyForm.editReason}
                  onChange={(e) => setEditWarrantyForm({ ...editWarrantyForm, editReason: e.target.value })}
                  className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingWarranty(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save Warranty Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 13: System Generated Service Report (Interactive Data Entry & Official Printout) */}
      <ServiceReportModal
        isOpen={activeServiceReportModal}
        onClose={() => setActiveServiceReportModal(false)}
        reportData={selectedReportForModal}
        initialMode={serviceReportModalMode}
        onSaved={handleServiceReportSaved}
        sparesList={spares}
        employeesList={employees}
      />

      {/* Delete Service Report Audit Modal */}
      {deletingServiceReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md bg-[#0c1322] border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-4 text-white animate-fade-in font-sans">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Service Report</h3>
                <div className="text-xs text-rose-400/90 font-mono">
                  Ref: {deletingServiceReport.reportNumber}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Are you sure you want to delete service report <strong className="text-white">{deletingServiceReport.reportNumber}</strong> for client <strong className="text-white">{deletingServiceReport.customerCompany || deletingServiceReport.customerName}</strong>?
            </p>

            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
              <label className="block text-amber-300 font-bold text-xs">
                Reason for Deletion (Mandatory Audit Trail) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Test entry created during development, need to delete"
                value={deletingReportReason}
                onChange={(e) => setDeletingReportReason(e.target.value)}
                className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => { setDeletingServiceReport(null); setDeletingReportReason(''); }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteServiceReport}
                disabled={isDeletingServiceReport || !deletingReportReason.trim()}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs shadow-lg disabled:opacity-50"
              >
                {isDeletingServiceReport ? 'Deleting...' : 'Confirm Delete & Void'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
