import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  BarChart3,
  TrendingUp,
  CreditCard,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  PhoneCall,
  Download,
  Printer,
  PieChart,
  DollarSign,
  MapPin,
  Layers,
  Globe,
  Boxes,
  FileSpreadsheet,
  Upload,
  Search,
  Filter,
  X,
  Briefcase,
  RefreshCw,
  Eye,
  Plus,
  RotateCcw,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Edit3,
  Check,
  FileText,
  Mail,
  ChevronRight,
  Trash2,
  Link2,
  Truck
} from 'lucide-react';
import {
  INITIAL_KEYLINE_QUOTATIONS,
  INITIAL_CUSTOMER_ORDERS
} from '../data/fallbackKeylineData';
import { printIsolatedElement } from '../utils/printUtils';
import { downloadBackendFile } from '../utils/apiUrl';
import { DingliPipelineView } from '../components/DingliPipelineView';

const isClosedLostStatus = (status?: string | null): boolean =>
  /\b(closed|lost|cancelled|dropped)\b/i.test(String(status || '').trim());

const isHoldStatus = (status?: string | null): boolean => {
  const s = String(status || '').trim();
  return !isClosedLostStatus(s) && /\b(on[\s-]*hold|hold|deferred?)\b/i.test(s);
};

const formatTodayDdMmYyyy = (): string => {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const computeDefaultExpectedPoDate = (quotDateInput?: string | Date | null, offsetDays = 18): string => {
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
};

interface ExpandedKeylineRow {
  quoteIndex: number;
  srLabel: string;
  isContinuation: boolean;
  itemIdx: number;
  itemCount: number;
  product: string;
  qty: number;
  unitPrice: number;
  value: number;
  expectedPoValue: number;
  quote: any;
}

const expandQuotesToItemRows = (quotes: any[]): ExpandedKeylineRow[] => {
  const rows: ExpandedKeylineRow[] = [];
  quotes.forEach((q, qIdx) => {
    const lineItems = Array.isArray(q.lineItems) ? q.lineItems : [];
    if (lineItems.length <= 1) {
      const single = lineItems[0];
      const qtyNum = Number(single?.qty ?? q.qty) || 1;
      const valNum = Number(q.value) || 0;
      const unitNum = Number(single?.unitRate ?? q.rate) || (qtyNum > 0 ? Math.round(valNum / qtyNum) : valNum);
      rows.push({
        quoteIndex: qIdx,
        srLabel: String(qIdx + 1),
        isContinuation: false,
        itemIdx: 0,
        itemCount: 1,
        product: single?.description || q.product || '—',
        qty: qtyNum,
        unitPrice: unitNum,
        value: valNum,
        expectedPoValue: Number(q.expectedPoValue ?? q.value) || 0,
        quote: q
      });
      return;
    }

    const rawValSum = lineItems.reduce((s: number, it: any) => s + (Number(it.value) || 0), 0);
    const targetVal = Number(q.value) || rawValSum;
    const targetExp = Number(q.expectedPoValue ?? q.value) || 0;
    const useExactValues = Math.abs(targetVal - rawValSum) < 1;

    let allocatedVal = 0;
    let allocatedExp = 0;

    lineItems.forEach((it: any, iIdx: number) => {
      const isLast = iIdx === lineItems.length - 1;
      const rawItemVal = Number(it.value) || 0;
      const itemVal = useExactValues
        ? rawItemVal
        : isLast
          ? Math.max(0, Math.round(targetVal - allocatedVal))
          : Math.round(rawValSum > 0 ? targetVal * (rawItemVal / rawValSum) : targetVal / lineItems.length);
      allocatedVal += itemVal;

      const itemExp = Math.abs(targetExp - targetVal) < 1
        ? itemVal
        : isLast
          ? Math.max(0, Math.round(targetExp - allocatedExp))
          : Math.round(rawValSum > 0 ? targetExp * (rawItemVal / rawValSum) : targetExp / lineItems.length);
      allocatedExp += itemExp;

      const itemQty = Number(it.qty) || 1;
      const itemUnitPrice = Number(it.unitRate) || (itemQty > 0 ? Math.round(itemVal / itemQty) : itemVal);

      rows.push({
        quoteIndex: qIdx,
        srLabel: `${qIdx + 1}.${iIdx + 1}`,
        isContinuation: iIdx > 0,
        itemIdx: iIdx,
        itemCount: lineItems.length,
        product: it.description || q.product || '—',
        qty: itemQty,
        unitPrice: itemUnitPrice,
        value: itemVal,
        expectedPoValue: itemExp,
        quote: q
      });
    });
  });
  return rows;
};

type ReportTab = 'keyline' | 'dingli' | 'sales' | 'demand' | 'debtors' | 'amc' | 'production';

export const ReportsHubView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>('keyline');

  const [salesFunnel, setSalesFunnel] = useState<any>(null);
  const [demandData, setDemandData] = useState<any>(null);
  const [receivables, setReceivables] = useState<any>(null);
  const [amcForecast, setAmcForecast] = useState<any>(null);
  const [keylineData, setKeylineData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Keyline Report State
  const [keylineSubTab, setKeylineSubTab] = useState<'QUOTES' | 'HOLD' | 'CLOSED' | 'ORDERS'>('QUOTES');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [keylineSearch, setKeylineSearch] = useState<string>('');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedSourceFilter, setSelectedSourceFilter] = useState<'ALL' | 'LIVE_CPQ' | 'UDYOG_ERP'>('ALL');
  const [salesTeam, setSalesTeam] = useState<any[]>([]);
  const [availableQuotations, setAvailableQuotations] = useState<any[]>([]);
  const [selectedExistingQuoteId, setSelectedExistingQuoteId] = useState<string>('');

  // Inspection Drawer & Detail Modals
  const [selectedKeylineItem, setSelectedKeylineItem] = useState<any | null>(null);
  const [selectedOrderItem, setSelectedOrderItem] = useState<any | null>(null);
  const [isEditingInDrawer, setIsEditingInDrawer] = useState<boolean>(false);
  const [isSavingDrawer, setIsSavingDrawer] = useState<boolean>(false);
  const [editDrawerForm, setEditDrawerForm] = useState<{
    statusCurrent: string;
    poExpectedBy: string;
    remarks: string;
    expectedPoValue: number;
    value: number;
    salesPerson: string;
  }>({ statusCurrent: '', poExpectedBy: '', remarks: '', expectedPoValue: 0, value: 0, salesPerson: '' });
  const [isPoReceivedPanelOpen, setIsPoReceivedPanelOpen] = useState<boolean>(false);
  const [poReceivedForm, setPoReceivedForm] = useState({
    moveToOrders: true,
    poRef: '',
    poDate: new Date().toISOString().slice(0, 10),
    projectNo: '',
    salesPerson: 'YOGESH PATIL',
    deliveryDate: 'As Per Schedule',
    mfg: 'A',
    orderStatus: 'Under MFG',
    remarks: ''
  });

  // Customer Order Status Editing & Material Dispatched Closing State
  const [ordersViewMode, setOrdersViewMode] = useState<'ACTIVE' | 'DISPATCHED'>('ACTIVE');
  const [isEditingOrderInDrawer, setIsEditingOrderInDrawer] = useState<boolean>(false);
  const [isSavingOrder, setIsSavingOrder] = useState<boolean>(false);
  const [editOrderForm, setEditOrderForm] = useState({
    customer: '',
    poRef: '',
    poDate: '',
    projectNo: '',
    salesPerson: 'YOGESH PATIL',
    poAmount: 0,
    unitPrice: 0,
    qty: 1,
    dispatchedQty: 0,
    equipment: '',
    deliveryDate: '',
    dispatchedAt: '',
    mfg: 'A',
    status: 'Under MFG',
    remarks: '',
    taxInvoiceNumber: '',
    taxInvoiceDate: '',
    challanNumber: '',
    transporterName: '',
    transporterId: '',
    vehicleNumber: '',
    lrNumber: '',
    eWayBillNumber: '',
    eWayBillDate: '',
    customerGst: '',
    billingAddress: '',
    shippingAddress: '',
    paymentStatus: 'PARTIAL',
    paymentTerms: '50% Advance with PO, Balance prior to Dispatch',
    advanceReceived: 0,
    balanceAmount: 0,
    pfCharges: 0,
    discountAmount: 0,
    irnNumber: '',
    ackNumber: '',
    ackDate: '',
    otherReferences: ''
  });
  const [isDispatchPanelOpen, setIsDispatchPanelOpen] = useState<boolean>(false);
  const [dispatchOrderForm, setDispatchOrderForm] = useState({
    dispatchMode: 'FULL' as 'FULL' | 'PARTIAL',
    dispatchQty: 1,
    invoiceOrDcRef: '',
    dispatchDate: new Date().toISOString().slice(0, 10),
    dispatchRemarks: '',
    createTaxInvoice: true,
    taxInvoiceNumber: '',
    taxInvoiceDate: new Date().toISOString().slice(0, 10),
    challanNumber: '',
    transporterName: '',
    transporterId: '',
    vehicleNumber: '',
    lrNumber: '',
    eWayBillNumber: '',
    eWayBillDate: new Date().toISOString().slice(0, 10),
    customerGst: '',
    billingAddress: '',
    shippingAddress: '',
    paymentStatus: 'PARTIAL',
    paymentTerms: '50% Advance with PO, Balance prior to Dispatch',
    advanceReceived: 0,
    balanceAmount: 0,
    pfCharges: 0,
    discountAmount: 0,
    irnNumber: '',
    ackNumber: '',
    ackDate: '',
    otherReferences: ''
  });

  // Add Customer Order Modal State
  const [isAddOrderModalOpen, setIsAddOrderModalOpen] = useState<boolean>(false);
  const [newOrderForm, setNewOrderForm] = useState({
    customer: '',
    poRef: '',
    poDate: new Date().toISOString().slice(0, 10),
    projectNo: '',
    salesPerson: 'YOGESH PATIL',
    poAmount: 0,
    unitPrice: 0,
    qty: 1,
    equipment: '',
    deliveryDate: 'As Per Schedule',
    mfg: 'A',
    status: 'Under MFG',
    remarks: ''
  });

  // Debtors Aging Payment Update Modal State
  const [paymentModalOrder, setPaymentModalOrder] = useState<any | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    paymentMode: 'PARTIAL' as 'PARTIAL' | 'FULL_PAID' | 'ADJUST_ADVANCE',
    amountReceived: 0,
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentRef: '',
    paymentNotes: ''
  });
  const [isSavingPayment, setIsSavingPayment] = useState<boolean>(false);

  // Live confirmation banner on screen when pipeline/order updates happen
  const [keylineNotice, setKeylineNotice] = useState<string | null>(null);

  // Add Opportunity Modal
  const [isAddOppModalOpen, setIsAddOppModalOpen] = useState<boolean>(false);
  const [isSavingOpportunity, setIsSavingOpportunity] = useState<boolean>(false);
  const [newOppForm, setNewOppForm] = useState({
    salesPerson: 'YOGESH PATIL',
    customerName: '',
    location: 'Pune',
    state: 'Maharashtra',
    product: '',
    qty: 1,
    rate: 0,
    value: 0,
    expectedPoValue: 0,
    contactPerson: '',
    contactNo: '',
    mailId: '',
    statusCurrent: 'Under Discussion',
    poExpectedBy: computeDefaultExpectedPoDate(),
    remarks: '',
    quotationNumber: ''
  });

  // CSV Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [importCsvText, setImportCsvText] = useState<string>('');
  const [importType, setImportType] = useState<'QUOTATIONS' | 'ORDERS'>('QUOTATIONS');
  const [isImporting, setIsImporting] = useState<boolean>(false);

  // Drill-Down Interactive Intelligence Modal State
  const [drilldownModal, setDrilldownModal] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
    type: string;
    value: string;
  } | null>(null);

  const [drilldownData, setDrilldownData] = useState<{
    totalCount: number;
    displayedCount: number;
    stageCounts: Record<string, number>;
    sourceCounts: Record<string, number>;
    stateCounts: Record<string, number>;
    records: any[];
  } | null>(null);

  const [isDrilldownLoading, setIsDrilldownLoading] = useState<boolean>(false);
  const [drilldownSearch, setDrilldownSearch] = useState<string>('');
  const [drilldownStage, setDrilldownStage] = useState<string>('ALL');
  const [drilldownSource, setDrilldownSource] = useState<string>('ALL');

  // Interactive Tab-Level Filters for Debtors & AMC
  const [selectedDebtorsBucket, setSelectedDebtorsBucket] = useState<'ALL' | '0_30' | '31_60' | '61_90' | 'over90'>('ALL');
  const [selectedAmcFilter, setSelectedAmcFilter] = useState<'ALL' | '30' | '60' | '90'>('ALL');

  const openDrilldown = (type: string, value: string, title: string, subtitle?: string) => {
    setDrilldownModal({
      isOpen: true,
      title,
      subtitle: subtitle || 'Detailed inquiry records and client profile analysis',
      type,
      value
    });
    setDrilldownSearch('');
    setDrilldownStage('ALL');
    setDrilldownSource('ALL');
    fetchDrilldownData(type, value, '', 'ALL', 'ALL');
  };

  const fetchDrilldownData = async (type: string, value: string, search: string, stage: string, source: string) => {
    try {
      setIsDrilldownLoading(true);
      const params = new URLSearchParams({
        type,
        value,
        search,
        stage,
        source,
        limit: '250'
      });
      const res = await axios.get(`/api/reports/drilldown?${params.toString()}`);
      setDrilldownData(res.data);
    } catch (e) {
      console.error('Failed to load drilldown data:', e);
    } finally {
      setIsDrilldownLoading(false);
    }
  };

  const handleDrilldownSearch = (q: string) => {
    setDrilldownSearch(q);
    if (drilldownModal) {
      fetchDrilldownData(drilldownModal.type, drilldownModal.value, q, drilldownStage, drilldownSource);
    }
  };

  const handleDrilldownStage = (stg: string) => {
    setDrilldownStage(stg);
    if (drilldownModal) {
      fetchDrilldownData(drilldownModal.type, drilldownModal.value, drilldownSearch, stg, drilldownSource);
    }
  };

  const handleDrilldownSource = (src: string) => {
    setDrilldownSource(src);
    if (drilldownModal) {
      fetchDrilldownData(drilldownModal.type, drilldownModal.value, drilldownSearch, drilldownStage, src);
    }
  };

  const exportDrilldownCsv = () => {
    if (!drilldownData || !drilldownData.records?.length) return;
    const headers = ['Inquiry Date', 'Buyer Name', 'Company Name', 'Phone', 'Email', 'Product Inquired', 'City', 'State', 'Source', 'Stage', 'Assigned Sales Rep'];
    const rows = drilldownData.records.map((r) => [
      r.inquiryDate ? new Date(r.inquiryDate).toLocaleDateString('en-IN') : new Date(r.createdAt).toLocaleDateString('en-IN'),
      `"${(r.buyerName || '').replace(/"/g, '""')}"`,
      `"${(r.companyName || '').replace(/"/g, '""')}"`,
      `"${(r.phone || '').replace(/"/g, '""')}"`,
      `"${(r.email || '').replace(/"/g, '""')}"`,
      `"${(r.productName || '').replace(/"/g, '""')}"`,
      `"${(r.city || '').replace(/"/g, '""')}"`,
      `"${(r.state || '').replace(/"/g, '""')}"`,
      r.source || 'DIRECT',
      r.pipelineStage || 'NEW',
      `"${(r.assignedUser?.name || r.assignedTo || 'Unassigned').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const fileName = `Aguatech_Intelligence_${(drilldownModal?.title || 'Report').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.csv`;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Dynamically computed metrics based on selectedSalesRep filter (separating Active Early Expected vs Hold vs Closed/Lost)
  const repFilteredSummary = useMemo(() => {
    const quotes = keylineData?.quotations || [];
    const orders = keylineData?.orders || [];

    const repQuotes = selectedSalesRep === 'ALL'
      ? quotes
      : quotes.filter((q: any) => q.salesPerson?.toLowerCase().includes(selectedSalesRep.toLowerCase()));

    const activeRepQuotes = repQuotes.filter((q: any) => !isHoldStatus(q.statusCurrent) && !isClosedLostStatus(q.statusCurrent));
    const holdRepQuotes = repQuotes.filter((q: any) => isHoldStatus(q.statusCurrent));
    const closedRepQuotes = repQuotes.filter((q: any) => isClosedLostStatus(q.statusCurrent));

    const filteredOrders = selectedSalesRep === 'ALL'
      ? orders
      : orders.filter((o: any) =>
          o.salesPerson?.toLowerCase().includes(selectedSalesRep.toLowerCase()) ||
          o.remarks?.toLowerCase().includes(selectedSalesRep.toLowerCase())
        );

    const totalPipeline = activeRepQuotes.reduce((sum: number, q: any) => sum + (Number(q.value) || 0), 0);
    const expectedPos = activeRepQuotes.reduce((sum: number, q: any) => sum + (Number(q.expectedPoValue ?? q.value) || 0), 0);
    const holdPipeline = holdRepQuotes.reduce((sum: number, q: any) => sum + (Number(q.value) || 0), 0);
    const holdExpectedPos = holdRepQuotes.reduce((sum: number, q: any) => sum + (Number(q.expectedPoValue ?? q.value) || 0), 0);
    const closedPipeline = closedRepQuotes.reduce((sum: number, q: any) => sum + (Number(q.value) || 0), 0);
    const totalOrders = filteredOrders.reduce((sum: number, o: any) => sum + (Number(o.poAmount) || 0), 0);

    return {
      pipelineValue: keylineData ? totalPipeline : (selectedSalesRep === 'ALL' ? 69337000 : 0),
      expectedPoValue: keylineData ? expectedPos : (selectedSalesRep === 'ALL' ? 15464000 : 0),
      holdPipelineValue: holdPipeline,
      holdExpectedPoValue: holdExpectedPos,
      closedCount: closedRepQuotes.length,
      closedPipelineValue: closedPipeline,
      totalOrdersValue: keylineData ? totalOrders : (selectedSalesRep === 'ALL' ? 7527009 : 0),
      quotesCount: activeRepQuotes.length,
      holdCount: holdRepQuotes.length,
      ordersCount: filteredOrders.length
    };
  }, [keylineData, selectedSalesRep]);

  const activeQuotesCountAll = useMemo(() => {
    const list = keylineData ? (keylineData.quotations || []) : INITIAL_KEYLINE_QUOTATIONS;
    return list.filter((q: any) => !isHoldStatus(q.statusCurrent) && !isClosedLostStatus(q.statusCurrent)).length;
  }, [keylineData]);

  const holdQuotesCountAll = useMemo(() => {
    const list = keylineData ? (keylineData.quotations || []) : INITIAL_KEYLINE_QUOTATIONS;
    return list.filter((q: any) => isHoldStatus(q.statusCurrent)).length;
  }, [keylineData]);

  const closedQuotesCountAll = useMemo(() => {
    const list = keylineData ? (keylineData.quotations || []) : INITIAL_KEYLINE_QUOTATIONS;
    return list.filter((q: any) => isClosedLostStatus(q.statusCurrent)).length;
  }, [keylineData]);

  const filteredKeylineQuotes = useMemo(() => {
    const quotationsToRender = keylineData ? (keylineData.quotations || []) : INITIAL_KEYLINE_QUOTATIONS;
    return quotationsToRender.filter((q: any) => {
      const isClosed = isClosedLostStatus(q.statusCurrent);
      const isHold = isHoldStatus(q.statusCurrent);
      if (keylineSubTab === 'CLOSED' && !isClosed) return false;
      if (keylineSubTab === 'HOLD' && !isHold) return false;
      if (keylineSubTab === 'QUOTES' && (isHold || isClosed)) return false;
      const matchesSearch = !keylineSearch ||
        q.customerName?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
        q.product?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
        q.quotNo?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
        q.quotDate?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
        q.contactPerson?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
        q.location?.toLowerCase().includes(keylineSearch.toLowerCase());
      const matchesRep = selectedSalesRep === 'ALL' || q.salesPerson?.toLowerCase().includes(selectedSalesRep.toLowerCase());
      const matchesStatus = selectedStatusFilter === 'ALL' || q.statusCurrent?.toLowerCase().includes(selectedStatusFilter.toLowerCase());
      const matchesSource = selectedSourceFilter === 'ALL' ||
        (selectedSourceFilter === 'LIVE_CPQ' ? q.source === 'LIVE_CPQ' : q.source !== 'LIVE_CPQ');
      return matchesSearch && matchesRep && matchesStatus && matchesSource;
    });
  }, [keylineData, keylineSubTab, keylineSearch, selectedSalesRep, selectedStatusFilter, selectedSourceFilter]);

  const expandedKeylineRows = useMemo(() => {
    return expandQuotesToItemRows(filteredKeylineQuotes);
  }, [filteredKeylineQuotes]);

  const filteredKeylineTotals = useMemo(() => {
    return expandedKeylineRows.reduce(
      (acc: { qty: number; value: number; expectedPoValue: number }, row: ExpandedKeylineRow) => ({
        qty: acc.qty + (Number(row.qty) || 0),
        value: acc.value + (Number(row.value) || 0),
        expectedPoValue: acc.expectedPoValue + (Number(row.expectedPoValue) || 0)
      }),
      { qty: 0, value: 0, expectedPoValue: 0 }
    );
  }, [expandedKeylineRows]);

  const filteredKeylineOrders = useMemo(() => {
    const ordersToRender = ordersViewMode === 'ACTIVE'
      ? (keylineData ? (keylineData.orders || []) : INITIAL_CUSTOMER_ORDERS)
      : (keylineData?.dispatchedOrders || []);
    return ordersToRender.filter((o: any) => {
      const matchesRep = selectedSalesRep === 'ALL' ||
        o.salesPerson?.toLowerCase().includes(selectedSalesRep.toLowerCase()) ||
        o.remarks?.toLowerCase().includes(selectedSalesRep.toLowerCase());
      if (!matchesRep) return false;
      if (!keylineSearch) return true;
      const s = keylineSearch.toLowerCase();
      return (
        o.customer?.toLowerCase().includes(s) ||
        o.equipment?.toLowerCase().includes(s) ||
        o.poRef?.toLowerCase().includes(s) ||
        o.poDate?.toLowerCase().includes(s) ||
        o.projectNo?.toLowerCase().includes(s) ||
        o.salesPerson?.toLowerCase().includes(s) ||
        o.status?.toLowerCase().includes(s)
      );
    });
  }, [keylineData, ordersViewMode, keylineSearch, selectedSalesRep]);

  const filteredOrderTotals = useMemo(() => {
    return filteredKeylineOrders.reduce(
      (acc: { qty: number; poAmount: number }, o: any) => ({
        qty: acc.qty + (Number(o.qty) || 0),
        poAmount: acc.poAmount + (Number(o.poAmount) || 0)
      }),
      { qty: 0, poAmount: 0 }
    );
  }, [filteredKeylineOrders]);

  const filteredDebtorsList = useMemo(() => {
    if (!receivables?.debtorsList) return [];
    if (selectedDebtorsBucket === 'ALL') return receivables.debtorsList;
    return receivables.debtorsList.filter((d: any) => {
      if (selectedDebtorsBucket === '0_30') return d.daysOld <= 30;
      if (selectedDebtorsBucket === '31_60') return d.daysOld > 30 && d.daysOld <= 60;
      if (selectedDebtorsBucket === '61_90') return d.daysOld > 60 && d.daysOld <= 90;
      if (selectedDebtorsBucket === 'over90') return d.daysOld > 90;
      return true;
    });
  }, [receivables, selectedDebtorsBucket]);

  const filteredRenewalList = useMemo(() => {
    if (!amcForecast?.renewalList) return [];
    if (selectedAmcFilter === 'ALL') return amcForecast.renewalList;
    const now = Date.now();
    const thresholdDays = Number(selectedAmcFilter);
    const thresholdTime = now + thresholdDays * 86400000;
    return amcForecast.renewalList.filter((r: any) => {
      return new Date(r.expiryDate).getTime() <= thresholdTime;
    });
  }, [amcForecast, selectedAmcFilter]);

  useEffect(() => {
    // Load Keyline first & standalone so heavy secondary analytics never stall or fail Key Quotations / Customer Orders
    fetchKeylineInitial();
    axios.get('/api/users/sales-team').then(res => {
      if (res.data?.team) setSalesTeam(res.data.team);
    }).catch(() => { });
  }, []);

  useEffect(() => {
    if (activeTab === 'sales' && !salesFunnel) {
      axios.get('/api/reports/sales-funnel').then(r => setSalesFunnel(r.data)).catch(() => { });
    } else if (activeTab === 'demand' && !demandData) {
      axios.get('/api/reports/demand-analytics').then(r => setDemandData(r.data)).catch(() => { });
    } else if (activeTab === 'debtors' && !receivables) {
      axios.get('/api/reports/receivables').then(r => setReceivables(r.data)).catch(() => { });
    } else if ((activeTab === 'amc' || activeTab === 'production') && !amcForecast) {
      axios.get('/api/reports/amc-forecast').then(r => setAmcForecast(r.data)).catch(() => { });
    }
  }, [activeTab]);

  const fetchKeylineInitial = async () => {
    try {
      setIsLoading(true);
      const klRes = await axios.get('/api/reports/keyline');
      if (klRes.data?.success && Array.isArray(klRes.data?.quotations)) {
        setKeylineData(klRes.data);
      } else if (!keylineData) {
        triggerKeylineNotice('⚠️ Live cloud pipeline returned empty payload — showing cached baseline. Click Refresh to retry.');
      }
    } catch (err) {
      console.error('Failed to fetch keyline data:', err);
      triggerKeylineNotice('⚠️ Connection interrupted while loading live Key Quotations. Click the Refresh button to sync live proposals.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const fetchAvailableQuotations = async () => {
    try {
      const res = await axios.get('/api/quotations');
      if (res.data?.quotations) {
        const clean = res.data.quotations.filter((q: any) => {
          const cName = (q.customerCompany || q.customerName || '').toLowerCase();
          const qNum = (q.quotationNumber || '').toLowerCase();
          return !cName.includes('test') && !cName.includes('dummy') && !qNum.includes('test');
        });
        setAvailableQuotations(clean);
      }
    } catch (e) {
      console.error('Failed to load live quotations', e);
    }
  };

  const fetchReportData = async () => {
    try {
      setIsLoading(true);
      const [sfRes, demandRes, recRes, amcRes, klRes] = await Promise.allSettled([
        axios.get('/api/reports/sales-funnel'),
        axios.get('/api/reports/demand-analytics'),
        axios.get('/api/reports/receivables'),
        axios.get('/api/reports/amc-forecast'),
        axios.get('/api/reports/keyline')
      ]);

      if (sfRes.status === 'fulfilled' && sfRes.value.data) setSalesFunnel(sfRes.value.data);
      if (demandRes.status === 'fulfilled' && demandRes.value.data) setDemandData(demandRes.value.data);
      if (recRes.status === 'fulfilled' && recRes.value.data) setReceivables(recRes.value.data);
      if (amcRes.status === 'fulfilled' && amcRes.value.data) setAmcForecast(amcRes.value.data);

      if (klRes.status === 'fulfilled' && klRes.value.data?.success && Array.isArray(klRes.value.data?.quotations)) {
        setKeylineData(klRes.value.data);
      } else if (!keylineData) {
        // Fallback to pre-bundled authentic Aguatech dataset if offline or loading error
        setKeylineData({
          summary: {
            totalQuotationsValue: 70150500,
            expectedPoValue: 70150500,
            totalOrdersValue: 12734618,
            quotationsCount: INITIAL_KEYLINE_QUOTATIONS.length,
            ordersCount: INITIAL_CUSTOMER_ORDERS.length,
            asOnDate: '06-11-2026',
            liveDbQuotationsCount: 40,
            liveDbOrdersCount: 14
          },
          quotations: INITIAL_KEYLINE_QUOTATIONS.map(q => ({ ...q, source: 'UDYOG_ERP' })),
          orders: INITIAL_CUSTOMER_ORDERS.map(o => ({ ...o, source: 'UDYOG_ERP' }))
        });
      }
    } catch (err) {
      console.error('Failed to fetch report data:', err);
      if (!keylineData) {
        setKeylineData({
          summary: {
            totalQuotationsValue: 70150500,
            expectedPoValue: 70150500,
            totalOrdersValue: 12734618,
            quotationsCount: INITIAL_KEYLINE_QUOTATIONS.length,
            ordersCount: INITIAL_CUSTOMER_ORDERS.length,
            asOnDate: '06-11-2026'
          },
          quotations: INITIAL_KEYLINE_QUOTATIONS,
          orders: INITIAL_CUSTOMER_ORDERS
        });
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (activeTab === 'keyline') {
        await fetchKeylineOnly();
      } else {
        await fetchReportData();
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  // Lightweight keyline-only refresh after row updates so we never trigger heavy full-DB analytics queries on every save
  const fetchKeylineOnly = async () => {
    try {
      const klRes = await axios.get('/api/reports/keyline');
      if (klRes.data?.success && Array.isArray(klRes.data?.quotations)) {
        setKeylineData(klRes.data);
      }
    } catch (err) {
      console.error('Lightweight keyline refresh notice:', err);
    }
  };

  const getUniqueOrderKey = (o: any): string =>
    String(o?.dbId || o?.projectNo || `${o?.poRef || ''}::${o?.customer || ''}`).trim().toUpperCase();

  // Shared assignable Sales Rep options across inline Column 2 dropdown, Edit modal, and filters
  const repOptionsList = useMemo(() => {
    const names = new Set<string>();
    if (salesTeam && salesTeam.length > 0) {
      for (const u of salesTeam) {
        if (u?.name) names.add(String(u.name).trim());
      }
    } else {
      names.add('YOGESH PATIL');
      names.add('PRATIKSHA CHAFE');
      names.add('YOGIRAJ BURASE');
    }
    names.add('YOGESH PATIL');
    names.add('AVP');
    names.add('GGL');
    names.add('Sales Team');
    return Array.from(names);
  }, [salesTeam]);

  const handleQuickReassignOrderRep = async (order: any, nextRep: string) => {
    if (!order || !nextRep || String(order.salesPerson || '').trim() === nextRep.trim()) return;
    try {
      const originalUniqueKey = getUniqueOrderKey(order);
      const res = await axios.put('/api/reports/keyline/order', {
        originalKey: originalUniqueKey,
        dbId: order.dbId,
        poRef: order.poRef,
        customer: order.customer,
        projectNo: order.projectNo,
        isDispatchedRecord: ordersViewMode === 'DISPATCHED',
        salesPerson: nextRep
      });
      if (res.data?.success) {
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          orders: (prev.orders || []).map((o: any) =>
            getUniqueOrderKey(o) === originalUniqueKey ? { ...o, salesPerson: nextRep } : o
          ),
          dispatchedOrders: (prev.dispatchedOrders || []).map((o: any) =>
            getUniqueOrderKey(o) === originalUniqueKey ? { ...o, salesPerson: nextRep } : o
          )
        }) : prev);
        triggerKeylineNotice(`✓ Reassigned Order "${order.poRef}" (${order.customer}) to ${nextRep}.`);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Order rep assignment failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenDebtorPaymentModal = (debtorRow: any) => {
    setPaymentModalOrder(debtorRow);
    setPaymentForm({
      paymentMode: 'PARTIAL',
      amountReceived: Math.max(0, Number(debtorRow.balanceAmount) || 0),
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentRef: '',
      paymentNotes: ''
    });
  };

  const handleSaveDebtorPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalOrder?.id) {
      alert('Sales Order ID is missing for this balance record.');
      return;
    }
    try {
      setIsSavingPayment(true);
      const res = await axios.put(`/api/reports/receivables/${paymentModalOrder.id}/payment`, paymentForm);
      if (res.data?.success) {
        triggerKeylineNotice(`✓ ${res.data.message}`);
        setPaymentModalOrder(null);
        const recRes = await axios.get('/api/reports/receivables');
        if (recRes.data) setReceivables(recRes.data);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Failed to update payment status: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleQuickReassignRep = async (item: any, nextRep: string) => {
    if (!item || !nextRep || String(item.salesPerson || '').trim() === nextRep.trim()) return;
    try {
      const res = await axios.put('/api/reports/keyline/opportunity', {
        quotNo: item.quotNo,
        salesPerson: nextRep
      });
      if (res.data?.success) {
        const targetNo = String(item.quotNo).trim().toUpperCase();
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          quotations: (prev.quotations || []).map((q: any) =>
            String(q.quotNo).trim().toUpperCase() === targetNo
              ? { ...q, salesPerson: nextRep }
              : q
          )
        }) : prev);
        triggerKeylineNotice(`✓ Reassigned "${item.quotNo}" (${item.customerName}) to ${nextRep}.`);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Reassignment failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleQuickSetPipelineStatus = async (item: any, nextStatus: string, noticeMsg: string) => {
    if (!item?.quotNo) return;
    try {
      const res = await axios.put('/api/reports/keyline/opportunity', {
        quotNo: item.quotNo,
        statusCurrent: nextStatus
      });
      if (res.data?.success) {
        const targetNo = String(item.quotNo).trim().toUpperCase();
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          quotations: (prev.quotations || []).map((q: any) =>
            String(q.quotNo).trim().toUpperCase() === targetNo
              ? { ...q, statusPrev: q.statusCurrent, statusCurrent: nextStatus }
              : q
          )
        }) : prev);
        triggerKeylineNotice(noticeMsg);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Status update failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleQuickToggleHold = (item: any, toHold: boolean) => {
    const nextStatus = toHold ? 'On Hold' : 'Under Discussion';
    const msg = toHold
      ? `⏸ Moved "${item.quotNo}" (${item.customerName}) to Hold Quotations.`
      : `▶ Restored "${item.quotNo}" (${item.customerName}) back to Active Key Quotations.`;
    return handleQuickSetPipelineStatus(item, nextStatus, msg);
  };

  const handleDownloadKeylinePdf = async () => {
    try {
      setIsDownloadingPdf(true);
      const params = new URLSearchParams({
        tab: keylineSubTab,
        salesRep: selectedSalesRep,
        status: selectedStatusFilter,
        source: selectedSourceFilter,
        search: keylineSearch.trim(),
        ordersViewMode
      });
      const repSlug = (selectedSalesRep === 'ALL' ? 'All_Reps' : selectedSalesRep.replace(/[^a-zA-Z0-9]+/g, '_')).replace(/^_+|_+$/g, '');
      const todayStr = formatTodayDdMmYyyy();
      const prefix = keylineSubTab === 'HOLD'
        ? 'Aguatech_Hold_Quotations'
        : keylineSubTab === 'CLOSED'
          ? 'Aguatech_Closed_Lost_Quotations'
          : keylineSubTab === 'ORDERS'
            ? 'Aguatech_Customer_Orders'
            : 'Aguatech_Key_Quotations_Expected_PO';
      await downloadBackendFile(`/api/reports/keyline/pdf?${params.toString()}`, `${prefix}_${repSlug}_${todayStr}.pdf`);
    } catch (err: any) {
      alert(`PDF generation failed: ${err.message}`);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const triggerKeylineNotice = (msg: string) => {
    setKeylineNotice(msg);
    setTimeout(() => {
      setKeylineNotice(prev => (prev === msg ? null : prev));
    }, 6000);
  };

  const handleOpenKeylineDetail = (item: any, options?: { startEdit?: boolean; startPoReceived?: boolean }) => {
    setSelectedKeylineItem(item);
    setEditDrawerForm({
      statusCurrent: item.statusCurrent || 'Under Discussion',
      poExpectedBy: item.poExpectedBy || computeDefaultExpectedPoDate(item.quotDate),
      remarks: item.remarks || '',
      expectedPoValue: Number(item.expectedPoValue) || Number(item.value) || 0,
      value: Number(item.value) || 0,
      salesPerson: item.salesPerson || 'YOGESH PATIL'
    });
    setPoReceivedForm({
      moveToOrders: true,
      poRef: `PO-${item.quotNo}`,
      poDate: new Date().toISOString().slice(0, 10),
      projectNo: '',
      salesPerson: item.salesPerson || 'YOGESH PATIL',
      deliveryDate: 'As Per Schedule',
      mfg: 'A',
      orderStatus: 'Under MFG',
      remarks: `PO received against Quote ${item.quotNo}`
    });
    setIsEditingInDrawer(Boolean(options?.startEdit));
    setIsPoReceivedPanelOpen(Boolean(options?.startPoReceived));
  };

  const handleSaveDrawerUpdate = async () => {
    if (!selectedKeylineItem) return;
    try {
      setIsSavingDrawer(true);
      const res = await axios.put('/api/reports/keyline/opportunity', {
        quotNo: selectedKeylineItem.quotNo,
        ...editDrawerForm
      });
      if (res.data?.success) {
        const updatedOpp = { ...selectedKeylineItem, ...editDrawerForm };
        setSelectedKeylineItem(updatedOpp);
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          quotations: (prev.quotations || []).map((q: any) =>
            String(q.quotNo).trim().toUpperCase() === String(selectedKeylineItem.quotNo).trim().toUpperCase()
              ? { ...q, ...editDrawerForm }
              : q
          )
        }) : prev);
        setIsEditingInDrawer(false);
        triggerKeylineNotice(`✓ Updated "${selectedKeylineItem.quotNo}" (${selectedKeylineItem.customerName}) on screen & saved permanently.`);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Update failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingDrawer(false);
    }
  };

  const handleConfirmPoReceived = async () => {
    if (!selectedKeylineItem) return;
    try {
      setIsSavingDrawer(true);
      const qtyVal = Math.max(1, Number(selectedKeylineItem.qty) || 1);
      const totalAmt = Number(selectedKeylineItem.expectedPoValue || selectedKeylineItem.value) || 0;
      const computedUnitPrice = Number(selectedKeylineItem.rate) || (qtyVal > 0 ? Math.round(totalAmt / qtyVal) : totalAmt);
      const res = await axios.post('/api/reports/keyline/opportunity/po-received', {
        quotNo: selectedKeylineItem.quotNo,
        moveToOrders: poReceivedForm.moveToOrders,
        poRef: poReceivedForm.poRef.trim() || `PO-${selectedKeylineItem.quotNo}`,
        poDate: poReceivedForm.poDate || undefined,
        projectNo: poReceivedForm.projectNo.trim() || undefined,
        salesPerson: poReceivedForm.salesPerson || selectedKeylineItem.salesPerson || 'YOGESH PATIL',
        poAmount: totalAmt,
        unitPrice: computedUnitPrice,
        qty: qtyVal,
        equipment: selectedKeylineItem.product,
        deliveryDate: poReceivedForm.deliveryDate,
        mfg: poReceivedForm.mfg,
        orderStatus: poReceivedForm.orderStatus,
        remarks: poReceivedForm.remarks
      });
      if (res.data?.success) {
        const targetNo = String(selectedKeylineItem.quotNo).trim().toUpperCase();
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          quotations: (prev.quotations || []).filter((q: any) => String(q.quotNo).trim().toUpperCase() !== targetNo),
          orders: res.data.createdOrder ? [res.data.createdOrder, ...(prev.orders || [])] : (prev.orders || [])
        }) : prev);
        setSelectedKeylineItem(null);
        setIsPoReceivedPanelOpen(false);
        triggerKeylineNotice(`✓ ${res.data.message}`);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`PO Received action failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingDrawer(false);
    }
  };

  const handleDeleteKeylineItem = async () => {
    if (!selectedKeylineItem) return;
    if (!window.confirm(`Are you sure you want to remove quotation "${selectedKeylineItem.quotNo}" (${selectedKeylineItem.customerName}) from the Key Quotations list?`)) return;
    try {
      setIsSavingDrawer(true);
      const res = await axios.delete('/api/reports/keyline/opportunity', {
        data: { quotNo: selectedKeylineItem.quotNo }
      });
      if (res.data?.success) {
        const targetNo = String(selectedKeylineItem.quotNo).trim().toUpperCase();
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          quotations: (prev.quotations || []).filter((q: any) => String(q.quotNo).trim().toUpperCase() !== targetNo)
        }) : prev);
        triggerKeylineNotice(`✓ Quotation "${selectedKeylineItem.quotNo}" removed from Key List.`);
        setSelectedKeylineItem(null);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Failed to remove: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingDrawer(false);
    }
  };

  const handleOpenOrderDetail = (order: any, options?: { startEdit?: boolean; startDispatch?: boolean }) => {
    setSelectedOrderItem(order);
    const totalQty = Math.max(1, Number(order.qty) || 1);
    const prevDispatched = Math.max(0, Number(order.dispatchedQty) || 0);
    const remQty = Math.max(1, totalQty - prevDispatched);
    const totalAmt = Number(order.poAmount) || 0;
    const derivedUnitPrice = Number(order.unitPrice) || (totalQty > 0 ? Math.round(totalAmt / totalQty) : totalAmt);
    const grossEst = Math.round(totalAmt * 1.18 * 100) / 100;
    const advVal = Number(order.advanceReceived || 0);
    const balVal = order.balanceAmount !== undefined ? Number(order.balanceAmount) : Math.max(0, grossEst - advVal);
    const sharedErpDefaults = {
      taxInvoiceNumber: order.taxInvoiceNumber || '',
      taxInvoiceDate: order.taxInvoiceDate || new Date().toISOString().slice(0, 10),
      challanNumber: order.challanNumber || '',
      transporterName: order.transporterName || '',
      transporterId: order.transporterId || '',
      vehicleNumber: order.vehicleNumber || '',
      lrNumber: order.lrNumber || '',
      eWayBillNumber: order.eWayBillNumber || '',
      eWayBillDate: order.eWayBillDate || new Date().toISOString().slice(0, 10),
      customerGst: order.customerGst || '',
      billingAddress: order.billingAddress || '',
      shippingAddress: order.shippingAddress || order.billingAddress || '',
      paymentStatus: order.paymentStatus || (balVal <= 0 && grossEst > 0 ? 'PAID' : (advVal > 0 ? 'PARTIAL' : 'UNPAID')),
      paymentTerms: order.paymentTerms || '50% Advance with PO, Balance prior to Dispatch',
      advanceReceived: advVal,
      balanceAmount: balVal,
      pfCharges: Number(order.pfCharges || 0),
      discountAmount: Number(order.discountAmount || 0),
      irnNumber: order.irnNumber || '',
      ackNumber: order.ackNumber || '',
      ackDate: order.ackDate || '',
      otherReferences: order.otherReferences || ''
    };
    setEditOrderForm({
      customer: order.customer || '',
      poRef: order.poRef || '',
      poDate: order.poDate || '',
      projectNo: order.projectNo || '',
      salesPerson: order.salesPerson || 'YOGESH PATIL',
      poAmount: totalAmt,
      unitPrice: derivedUnitPrice,
      qty: totalQty,
      dispatchedQty: prevDispatched,
      equipment: order.equipment || '',
      deliveryDate: order.deliveryDate || 'As Per Schedule',
      dispatchedAt: order.dispatchedAt || '',
      mfg: order.mfg || 'A',
      status: order.status || (ordersViewMode === 'DISPATCHED' ? 'Material Dispatched' : 'Under MFG'),
      remarks: order.dispatchNotes || order.remarks || '',
      ...sharedErpDefaults
    });
    setDispatchOrderForm({
      dispatchMode: order.status === 'Partly Dispatched' || totalQty > 1 ? 'PARTIAL' : 'FULL',
      dispatchQty: Math.min(remQty, 1),
      invoiceOrDcRef: order.taxInvoiceNumber || '',
      dispatchDate: new Date().toISOString().slice(0, 10),
      dispatchRemarks: order.remarks ? `Dispatched: ${order.remarks}` : 'Material dispatched cleanly',
      createTaxInvoice: true,
      ...sharedErpDefaults
    });
    setIsEditingOrderInDrawer(Boolean(options?.startEdit));
    setIsDispatchPanelOpen(Boolean(options?.startDispatch));
  };

  const handleSaveOrderUpdate = async () => {
    if (!selectedOrderItem) return;
    try {
      setIsSavingOrder(true);
      const originalUniqueKey = getUniqueOrderKey(selectedOrderItem);
      const isEditingDispatched = ordersViewMode === 'DISPATCHED' || Boolean(selectedOrderItem?.dispatchedAt);
      const res = await axios.put('/api/reports/keyline/order', {
        originalKey: originalUniqueKey,
        dbId: selectedOrderItem.dbId,
        isDispatchedRecord: isEditingDispatched,
        ...editOrderForm
      });
      if (res.data?.success) {
        if (res.data.closed) {
          setKeylineData((prev: any) => prev ? ({
            ...prev,
            orders: (prev.orders || []).filter((o: any) => getUniqueOrderKey(o) !== originalUniqueKey),
            dispatchedOrders: res.data.closedOrder ? [res.data.closedOrder, ...(prev.dispatchedOrders || [])] : (prev.dispatchedOrders || [])
          }) : prev);
          setSelectedOrderItem(null);
          triggerKeylineNotice(`🚚 ${res.data.message}`);
        } else if (res.data.movedToActive && res.data.order) {
          setKeylineData((prev: any) => prev ? ({
            ...prev,
            dispatchedOrders: (prev.dispatchedOrders || []).filter((o: any) => getUniqueOrderKey(o) !== originalUniqueKey),
            orders: [res.data.order, ...(prev.orders || [])]
          }) : prev);
          setSelectedOrderItem(null);
          setIsEditingOrderInDrawer(false);
          triggerKeylineNotice(`✓ ${res.data.message}`);
        } else {
          const updatedOrd = res.data.order || { ...selectedOrderItem, ...editOrderForm };
          setSelectedOrderItem(updatedOrd);
          setKeylineData((prev: any) => prev ? ({
            ...prev,
            orders: isEditingDispatched
              ? (prev.orders || [])
              : (prev.orders || []).map((o: any) => getUniqueOrderKey(o) === originalUniqueKey ? updatedOrd : o),
            dispatchedOrders: isEditingDispatched
              ? (prev.dispatchedOrders || []).map((o: any) => getUniqueOrderKey(o) === originalUniqueKey ? updatedOrd : o)
              : (prev.dispatchedOrders || [])
          }) : prev);
          setIsEditingOrderInDrawer(false);
          triggerKeylineNotice(`✓ Order "${editOrderForm.poRef}" (${editOrderForm.customer}) updated across MIS & Sales Orders.`);
        }
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Failed to update order: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleConfirmOrderDispatched = async () => {
    if (!selectedOrderItem) return;
    try {
      setIsSavingOrder(true);
      const originalUniqueKey = getUniqueOrderKey(selectedOrderItem);
      const isPartial = dispatchOrderForm.dispatchMode === 'PARTIAL';
      const res = await axios.post('/api/reports/keyline/order/dispatch', {
        orderKey: originalUniqueKey,
        poRef: selectedOrderItem.poRef,
        projectNo: selectedOrderItem.projectNo,
        dbId: selectedOrderItem.dbId,
        customer: selectedOrderItem.customer,
        markDispatched: true,
        dispatchMode: dispatchOrderForm.dispatchMode,
        dispatchQty: isPartial ? Number(dispatchOrderForm.dispatchQty) || 1 : undefined,
        invoiceOrDcRef: dispatchOrderForm.taxInvoiceNumber || dispatchOrderForm.invoiceOrDcRef,
        dispatchDate: dispatchOrderForm.dispatchDate,
        dispatchRemarks: dispatchOrderForm.dispatchRemarks,
        createTaxInvoice: dispatchOrderForm.createTaxInvoice || Boolean(dispatchOrderForm.taxInvoiceNumber?.trim()),
        taxInvoiceNumber: dispatchOrderForm.taxInvoiceNumber,
        taxInvoiceDate: dispatchOrderForm.taxInvoiceDate,
        challanNumber: dispatchOrderForm.challanNumber,
        transporterName: dispatchOrderForm.transporterName,
        transporterId: dispatchOrderForm.transporterId,
        vehicleNumber: dispatchOrderForm.vehicleNumber,
        lrNumber: dispatchOrderForm.lrNumber,
        eWayBillNumber: dispatchOrderForm.eWayBillNumber,
        eWayBillDate: dispatchOrderForm.eWayBillDate,
        customerGst: dispatchOrderForm.customerGst,
        billingAddress: dispatchOrderForm.billingAddress,
        shippingAddress: dispatchOrderForm.shippingAddress,
        paymentStatus: dispatchOrderForm.paymentStatus,
        paymentTerms: dispatchOrderForm.paymentTerms,
        advanceReceived: dispatchOrderForm.advanceReceived,
        balanceAmount: dispatchOrderForm.balanceAmount,
        pfCharges: dispatchOrderForm.pfCharges,
        discountAmount: dispatchOrderForm.discountAmount,
        irnNumber: dispatchOrderForm.irnNumber,
        ackNumber: dispatchOrderForm.ackNumber,
        ackDate: dispatchOrderForm.ackDate,
        otherReferences: dispatchOrderForm.otherReferences,
        orderSnapshot: selectedOrderItem
      });
      if (res.data?.success) {
        if (res.data.partial && res.data.order) {
          const updatedOrd = res.data.order;
          setSelectedOrderItem(updatedOrd);
          setKeylineData((prev: any) => prev ? ({
            ...prev,
            orders: (prev.orders || []).map((o: any) =>
              getUniqueOrderKey(o) === originalUniqueKey ? updatedOrd : o
            )
          }) : prev);
          triggerKeylineNotice(`📦 ${res.data.message}`);
          setIsDispatchPanelOpen(false);
        } else {
          setKeylineData((prev: any) => prev ? ({
            ...prev,
            orders: (prev.orders || []).filter((o: any) => getUniqueOrderKey(o) !== originalUniqueKey),
            dispatchedOrders: res.data.closedOrder ? [res.data.closedOrder, ...(prev.dispatchedOrders || [])] : (prev.dispatchedOrders || [])
          }) : prev);
          triggerKeylineNotice(`🚚 ${res.data.message || `Material Dispatched: Order "${selectedOrderItem.poRef}" closed.`}`);
          setSelectedOrderItem(null);
          setIsDispatchPanelOpen(false);
        }
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Failed to update dispatch: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleReopenDispatchedOrder = async (order: any) => {
    try {
      const res = await axios.post('/api/reports/keyline/order/reopen', {
        poRef: order.poRef,
        projectNo: order.projectNo,
        dbId: order.dbId,
        customer: order.customer
      });
      if (res.data?.success) {
        triggerKeylineNotice(`✓ Order "${order.poRef}" (${order.customer}) restored to Active In-Progress Orders.`);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Reopen failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderForm.customer.trim() || !newOrderForm.poRef.trim() || !newOrderForm.equipment.trim()) {
      alert('Please enter Customer Name, P.O. Ref, and Equipment Description.');
      return;
    }
    try {
      setIsSavingOrder(true);
      const res = await axios.post('/api/reports/keyline/order', newOrderForm);
      if (res.data?.success) {
        setKeylineData((prev: any) => prev ? ({
          ...prev,
          orders: [res.data.order, ...(prev.orders || [])]
        }) : prev);
        setIsAddOrderModalOpen(false);
        setNewOrderForm({
          customer: '',
          poRef: '',
          poDate: new Date().toISOString().slice(0, 10),
          projectNo: '',
          salesPerson: 'YOGESH PATIL',
          poAmount: 0,
          unitPrice: 0,
          qty: 1,
          equipment: '',
          deliveryDate: 'As Per Schedule',
          mfg: 'A',
          status: 'Under MFG',
          remarks: ''
        });
        triggerKeylineNotice(`✓ Order "${res.data.order.poRef}" added to Customer Order Status.`);
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Failed to add order: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleSelectExistingQuotation = (quotId: string) => {
    setSelectedExistingQuoteId(quotId);
    if (!quotId) return;
    const found = availableQuotations.find(q => q.id === quotId);
    if (!found) return;

    const rawItems = Array.isArray(found.items) ? found.items : [];
    const machineItems = rawItems.filter(
      (it: any) => !/\b(installation|commissioning|erection|service\s*charge|amc|annual\s*maintenance|freight|transport(?:ation)?|packing|forwarding|unloading|civil\s*work|testing\s*charge|calibration)\b/i.test(String(it?.description || ''))
    );
    const effectiveItems = machineItems.length > 0 ? machineItems : rawItems;
    const firstItem = effectiveItems[0];
    const totalQty = effectiveItems.reduce((s: number, it: any) => s + (it.quantity || 1), 0) || 1;
    const prodName = firstItem?.description?.split('(')[0]?.trim() || 'Industrial Equipment';
    const totalVal = Math.round(found.subTotal || found.grandTotal || 0);
    const salesRep = found.lead?.assignedUser?.name || 'YOGESH PATIL';
    const location = found.customerAddress?.split(',')[0]?.trim() || found.customer?.city || 'Pune';
    const state = found.stateCode === 'KA' ? 'Karnataka' : (found.stateCode === 'GJ' ? 'Gujarat' : 'Maharashtra');

    setNewOppForm({
      salesPerson: salesRep,
      customerName: found.customerCompany || found.customerName || '',
      location,
      state,
      product: prodName,
      qty: totalQty,
      rate: Math.round(totalVal / totalQty),
      value: totalVal,
      expectedPoValue: totalVal,
      contactPerson: found.customerName || '',
      contactNo: found.customerPhone || '',
      mailId: found.customerEmail || '',
      statusCurrent: found.status === 'APPROVED' ? 'Final Price Submitted' : 'Under Discussion',
      poExpectedBy: computeDefaultExpectedPoDate(found.createdAt),
      remarks: `Live CPQ Quote ${found.quotationNumber} (Total ₹${found.grandTotal?.toLocaleString('en-IN')})`,
      quotationNumber: found.quotationNumber
    });
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOppForm.customerName || !newOppForm.product) {
      alert('Please enter Customer Name and Product.');
      return;
    }
    try {
      setIsSavingOpportunity(true);
      const res = await axios.post('/api/reports/keyline/opportunity', newOppForm);
      if (res.data?.success) {
        setIsAddOppModalOpen(false);
        setSelectedExistingQuoteId('');
        setNewOppForm({
          salesPerson: 'YOGESH PATIL',
          customerName: '',
          location: 'Pune',
          state: 'Maharashtra',
          product: '',
          qty: 1,
          rate: 0,
          value: 0,
          expectedPoValue: 0,
          contactPerson: '',
          contactNo: '',
          mailId: '',
          statusCurrent: 'Under Discussion',
          poExpectedBy: computeDefaultExpectedPoDate(),
          remarks: '',
          quotationNumber: ''
        });
        await fetchKeylineOnly();
      }
    } catch (err: any) {
      alert(`Save failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingOpportunity(false);
    }
  };

  const handleResetBaseline = async () => {
    if (!window.confirm('Reset the Keyline pipeline to the authentic Udyog ERP baseline of 40 Keyline proposals and 15 customer orders?')) {
      return;
    }
    try {
      await axios.post('/api/reports/keyline/reset-baseline');
      await fetchKeylineOnly();
      alert('Keyline Pipeline successfully restored to official Udyog baseline.');
      setIsImportModalOpen(false);
    } catch (err: any) {
      alert(`Reset failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleExportKeylineCsv = () => {
    if (!keylineData) return;
    const todayStr = formatTodayDdMmYyyy();
    const repSlug = (selectedSalesRep === 'ALL' ? 'All_Reps' : selectedSalesRep.replace(/[^a-zA-Z0-9]+/g, '_')).replace(/^_+|_+$/g, '');
    if (keylineSubTab === 'QUOTES' || keylineSubTab === 'HOLD' || keylineSubTab === 'CLOSED') {
      const headers = ['Sr. No.', 'Sales Person', 'Customer Name', 'Location', 'State', 'Quot. No.', 'Quot. Date', 'Product / Item', 'Qty.', 'Rate (Rs)', 'Value (Rs)', 'Expected PO / Value (Rs.)', 'Contact Person', 'Contact No', 'Mail ID', 'Current Status', 'PO Expected by', 'Remarks'];
      const rows = expandedKeylineRows.map((row: ExpandedKeylineRow) => {
        const q = row.quote;
        const unitRate = row.qty > 0 ? Math.round(row.value / row.qty) : row.value;
        return [
          `"${row.srLabel}"`,
          `"${q.salesPerson || ''}"`,
          `"${q.customerName || ''}"`,
          `"${q.location || ''}"`,
          `"${q.state || ''}"`,
          `"${q.quotNo || ''}"`,
          `"${q.quotDate || ''}"`,
          `"${(row.product || '').replace(/"/g, '""')}"`,
          row.qty,
          unitRate,
          row.value,
          row.expectedPoValue,
          `"${q.contactPerson || ''}"`,
          `"${q.contactNo || ''}"`,
          `"${q.mailId || ''}"`,
          `"${row.isContinuation ? `Item ${row.itemIdx + 1} of ${row.itemCount}` : (q.statusCurrent || '')}"`,
          `"${q.poExpectedBy || ''}"`,
          `"${row.isContinuation ? '' : (q.remarks || '').replace(/"/g, '""')}"`
        ];
      });
      const totalRow = [
        '',
        `"TOTAL (${filteredKeylineQuotes.length} Quotations)"`,
        `"Sales Rep: ${selectedSalesRep === 'ALL' ? 'All Sales Engineers' : selectedSalesRep}"`,
        '', '', '', '', '',
        filteredKeylineTotals.qty,
        '',
        filteredKeylineTotals.value,
        filteredKeylineTotals.expectedPoValue,
        '', '', '', '', '', ''
      ];
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r: any) => r.join(',')), totalRow.join(',')].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      const filePrefix = keylineSubTab === 'HOLD'
        ? 'Aguatech_Hold_Quotations'
        : keylineSubTab === 'CLOSED'
          ? 'Aguatech_Closed_Lost_Quotations'
          : 'Aguatech_Key_Quotations';
      link.setAttribute('download', `${filePrefix}_${repSlug}_${todayStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = ['Sr. No.', 'Sales Rep', 'Customer', 'P.O. Ref.', 'P.O. Date', 'Project Number', 'Unit Price (Rs)', 'PO Amt (Rs)', 'Qty', 'Equipment', 'Delivery Promise', 'MFG', 'Status', 'Remarks'];
      const rows = filteredKeylineOrders.map((o: any, idx: number) => {
        const qtyVal = Math.max(1, Number(o.qty) || 1);
        const unitVal = Number(o.unitPrice) || Math.round((Number(o.poAmount) || 0) / qtyVal);
        return [
          idx + 1,
          `"${o.salesPerson || 'Sales Team'}"`,
          `"${o.customer || ''}"`,
          `"${o.poRef || ''}"`,
          `"${o.poDate || ''}"`,
          `"${o.projectNo || ''}"`,
          unitVal,
          o.poAmount,
          o.qty,
          `"${o.equipment || ''}"`,
          `"${o.deliveryDate || ''}"`,
          `"${o.mfg || ''}"`,
          `"${o.status || ''}"`,
          `"${(o.remarks || '').replace(/"/g, '""')}"`
        ];
      });
      const totalRow = ['', '', `"TOTAL (${filteredKeylineOrders.length} Orders)"`, '', '', '', '', filteredOrderTotals.poAmount, filteredOrderTotals.qty, '', '', '', '', ''];
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r: any) => r.join(',')), totalRow.join(',')].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Aguatech_Customer_Order_Status_${todayStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleExecuteImportCsv = async () => {
    if (!importCsvText.trim()) {
      alert('Please paste CSV text or select a valid file.');
      return;
    }
    try {
      setIsImporting(true);
      const res = await axios.post('/api/reports/keyline/import-csv', {
        csvText: importCsvText,
        type: importType
      });
      alert(`Successfully imported ${res.data.importedCount} records into ${res.data.type}!`);
      setIsImportModalOpen(false);
      setImportCsvText('');
      fetchReportData();
    } catch (err: any) {
      alert(`Import error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-[1750px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Executive MIS & Financial Analytics Hub</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              Live Business Intelligence
            </span>
          </h2>
          <p className="text-xs text-slate-400">Multi-department reporting: Marketplace Funnels, Debtors Aging, AMC Renewals, and Production Throughput</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs gap-1">
          <button
            onClick={() => setActiveTab('keyline')}
            className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${activeTab === 'keyline' ? 'bg-purple-600 text-white shadow ring-2 ring-purple-400/40' : 'text-slate-400 hover:text-white'
              }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-purple-300" />
            <span>⚡ Keyline Orders & Friday Mgmt Review</span>
          </button>

          <button
            onClick={() => setActiveTab('dingli')}
            className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${activeTab === 'dingli' ? 'bg-orange-600 text-white shadow ring-2 ring-orange-400/40' : 'text-orange-300/90 hover:text-white'
              }`}
          >
            <Boxes className="w-3.5 h-3.5 text-orange-300" />
            <span>🏗️ Dingli AWP Pipeline (Expected POs)</span>
          </button>

          <button
            onClick={() => setActiveTab('demand')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'demand' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Product & Area Demand Intelligence</span>
          </button>

          <button
            onClick={() => setActiveTab('sales')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'sales' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Sales & Leads Funnel</span>
          </button>

          <button
            onClick={() => setActiveTab('debtors')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'debtors' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Debtors Aging (AR)</span>
          </button>

          <button
            onClick={() => setActiveTab('amc')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${activeTab === 'amc' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>AMC Cash Flow Forecast</span>
          </button>
        </div>
      </div>

      {/* 0. KEYLINE CUSTOMERS & FRIDAY MANAGEMENT REVIEW REPORT */}
      {activeTab === 'keyline' && (
        <div className="space-y-6">
          {keylineNotice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2 shadow-lg">
              <span>{keylineNotice}</span>
              <button
                type="button"
                onClick={() => setKeylineNotice(null)}
                className="text-emerald-300 hover:text-white p-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {/* Executive Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-5 border border-purple-500/30 bg-purple-950/20 space-y-1">
              <span className="text-xs text-purple-300 uppercase tracking-wider font-semibold">
                {selectedSalesRep === 'ALL' ? 'Total Keyline Pipeline Value' : `${selectedSalesRep} Pipeline Value`}
              </span>
              <div className="text-2xl font-black text-white">
                ₹{repFilteredSummary.pipelineValue.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-purple-400 font-mono flex items-center justify-between">
                <span>{repFilteredSummary.quotesCount} Active Proposals {selectedSalesRep !== 'ALL' ? `(${selectedSalesRep})` : ''}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-200">
                  {selectedSalesRep === 'ALL' ? `${keylineData?.summary?.liveDbQuotationsCount || 40} Live CPQ` : selectedSalesRep}
                </span>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-emerald-500/30 bg-emerald-950/20 space-y-1">
              <span className="text-xs text-emerald-300 uppercase tracking-wider font-semibold">
                {selectedSalesRep === 'ALL' ? 'Expected POs (Early Active)' : `${selectedSalesRep} Expected POs`}
              </span>
              <div className="text-2xl font-black text-emerald-400">
                ₹{repFilteredSummary.expectedPoValue.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-emerald-500 font-mono flex flex-wrap items-center justify-between gap-1.5">
                <span>Immediate PO Expected in 1-3 Weeks</span>
                <div className="flex items-center gap-1 flex-wrap">
                  {repFilteredSummary.holdCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setKeylineSubTab('HOLD')}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 transition-colors"
                      title="View deferred / on-hold quotations separately"
                    >
                      +{repFilteredSummary.holdCount} On Hold (₹{repFilteredSummary.holdExpectedPoValue.toLocaleString('en-IN')})
                    </button>
                  )}
                  {repFilteredSummary.closedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setKeylineSubTab('CLOSED')}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 transition-colors"
                      title="View lost / closed quotations archive"
                    >
                      +{repFilteredSummary.closedCount} Closed/Lost
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-blue-500/30 bg-blue-950/20 space-y-1">
              <span className="text-xs text-blue-300 uppercase tracking-wider font-semibold">
                {selectedSalesRep === 'ALL' ? 'Confirmed Active Orders' : `${selectedSalesRep} Active Orders`}
              </span>
              <div className="text-2xl font-black text-blue-400">
                ₹{repFilteredSummary.totalOrdersValue.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-blue-400 font-mono">
                {repFilteredSummary.ordersCount} Orders {selectedSalesRep !== 'ALL' ? `(${selectedSalesRep})` : ''}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-slate-700 bg-slate-900/60 space-y-1 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Review Cadence & Sync</span>
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="p-1 rounded-lg hover:bg-slate-800 text-cyan-400 transition-colors"
                  title="Refresh live data from CRM and ERP"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="text-sm font-bold text-white flex items-center gap-1.5 pt-1">
                <Calendar className="w-4 h-4 text-cyan-400" />
                <span>Cadence: Every Friday</span>
              </div>
              <div className="text-[11px] text-emerald-400 font-mono flex items-center gap-1 mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
                <span>Live Interconnection Active</span>
              </div>
            </div>
          </div>

          {/* Controls & Sub-tab Navigation */}
          <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              {/* Sub-view Switcher */}
              <div className="flex flex-wrap bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs gap-1 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => setKeylineSubTab('QUOTES')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${keylineSubTab === 'QUOTES' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Key Quotations & Expected POs ({activeQuotesCountAll})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKeylineSubTab('HOLD')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${keylineSubTab === 'HOLD' ? 'bg-amber-600 text-white shadow' : 'text-amber-300/80 hover:text-white'
                    }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Hold Quotations ({holdQuotesCountAll})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKeylineSubTab('CLOSED')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${keylineSubTab === 'CLOSED' ? 'bg-rose-700 text-white shadow' : 'text-rose-300/80 hover:text-white'
                    }`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Closed / Lost ({closedQuotesCountAll})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKeylineSubTab('ORDERS')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${keylineSubTab === 'ORDERS' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Customer Order Status ({keylineData ? (keylineData.orders?.length ?? 0) : INITIAL_CUSTOMER_ORDERS.length})</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
                {keylineSubTab !== 'ORDERS' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (availableQuotations.length === 0) fetchAvailableQuotations();
                      setNewOppForm(prev => ({
                        ...prev,
                        statusCurrent: keylineSubTab === 'HOLD'
                          ? 'On Hold'
                          : keylineSubTab === 'CLOSED'
                            ? 'Closed - Order Lost'
                            : 'Under Discussion'
                      }));
                      setIsAddOppModalOpen(true);
                    }}
                    className={`px-3 py-1.5 rounded-xl ${keylineSubTab === 'HOLD'
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : keylineSubTab === 'CLOSED'
                        ? 'bg-rose-700 hover:bg-rose-600'
                        : 'bg-purple-600 hover:bg-purple-500'
                      } text-white font-semibold text-xs flex items-center gap-1.5 shadow`}
                    title="Add a new engineering proposal or discussion prospect"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Proposal</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAddOrderModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                    title="Add a new confirmed Customer Order to track production & dispatch"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Order</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setImportType(keylineSubTab === 'ORDERS' ? 'ORDERS' : 'QUOTATIONS');
                    setIsImportModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 shadow"
                  title="Import or update Excel CSV data directly"
                >
                  <Upload className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Import Excel / CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportKeylineCsv}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                  title="Export filtered sheet with totals to Excel CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadKeylinePdf}
                  disabled={isDownloadingPdf}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                  title="Download formatted A4 Landscape PDF for active tab & selected Sales Rep with Total Cost"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    printIsolatedElement(
                      'keyline-clean-print-sheet',
                      `Aguatech_${keylineSubTab}_${selectedSalesRep === 'ALL' ? 'All_Reps' : selectedSalesRep}_${formatTodayDdMmYyyy()}`,
                      { landscape: true }
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 shadow border border-slate-700"
                  title="Print cleanly formatted A4 Landscape review sheet with Company Heading, Date, Salesperson & Total Cost"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Review</span>
                </button>
              </div>
            </div>

            {/* Filters & Search */}
            <div className="flex flex-col md:flex-row items-center gap-3 pt-2 border-t border-slate-800/80">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keylineSearch}
                  onChange={(e) => setKeylineSearch(e.target.value)}
                  placeholder="Search buyer company, product, quotation number, contact, city..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {(keylineSubTab === 'QUOTES' || keylineSubTab === 'HOLD' || keylineSubTab === 'CLOSED') && (
                <>
                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Filter className="w-3.5 h-3.5" />
                      <span>Sales Rep:</span>
                    </span>
                    <select
                      value={selectedSalesRep}
                      onChange={(e) => setSelectedSalesRep(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="ALL">All Sales Engineers</option>
                      <option value="Sales Team">Sales Team (Unassigned)</option>
                      {salesTeam && salesTeam.length > 0 ? (
                        salesTeam.map(u => (
                          <option key={u.id} value={u.name.trim()}>{u.name.trim()} ({u.designation || u.role})</option>
                        ))
                      ) : (
                        <>
                          <option value="YOGESH PATIL">Yogesh Patil (Manager Sales & AfterSales)</option>
                          <option value="PRATIKSHA CHAFE">Pratiksha Chafe (Sales Engineer)</option>
                          <option value="YOGIRAJ BURASE">Yogiraj Burase (Senior Sales Engineer)</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <span className="text-xs text-slate-400">Status:</span>
                    <select
                      value={selectedStatusFilter}
                      onChange={(e) => setSelectedStatusFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="ALL">All Pipeline Statuses</option>
                      {keylineSubTab === 'HOLD' ? (
                        <>
                          <option value="On Hold">On Hold</option>
                          <option value="Deferred">Hold - Project Deferred</option>
                        </>
                      ) : keylineSubTab === 'CLOSED' ? (
                        <>
                          <option value="Closed - Order Lost">Closed - Order Lost</option>
                          <option value="Closed by Customer">Closed by Customer</option>
                        </>
                      ) : (
                        <>
                          <option value="Under Discussion">Under Discussion</option>
                          <option value="Final Price Submitted">Final Price Submitted</option>
                          <option value="Under Process">Under Process</option>
                          <option value="Site under process">Site Under Process</option>
                          <option value="Waiting">Waiting for Client Reply</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <span className="text-xs text-slate-400">Source:</span>
                    <select
                      value={selectedSourceFilter}
                      onChange={(e) => setSelectedSourceFilter(e.target.value as any)}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="ALL">All Sources (Merged)</option>
                      <option value="LIVE_CPQ">⚡ Live FlowERP CPQ Quotes</option>
                      <option value="UDYOG_ERP">📋 Udyog Baseline Sheet</option>
                    </select>
                  </div>

                  {(keylineSearch || selectedSalesRep !== 'ALL' || selectedStatusFilter !== 'ALL' || selectedSourceFilter !== 'ALL') && (
                    <button
                      onClick={() => {
                        setKeylineSearch('');
                        setSelectedSalesRep('ALL');
                        setSelectedStatusFilter('ALL');
                        setSelectedSourceFilter('ALL');
                      }}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
                      title="Clear active filters"
                    >
                      Reset
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* 1. KEY QUOTATIONS, HOLD QUOTATIONS & CLOSED / LOST TABLE */}
          {(keylineSubTab === 'QUOTES' || keylineSubTab === 'HOLD' || keylineSubTab === 'CLOSED') && (
            <div id="keyline-table-printable-document" className={`glass-panel rounded-2xl border overflow-hidden shadow-2xl ${keylineSubTab === 'HOLD'
              ? 'border-amber-500/30'
              : keylineSubTab === 'CLOSED'
                ? 'border-rose-500/30'
                : 'border-slate-800'
              }`}>
              <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    {keylineSubTab === 'HOLD' ? (
                      <>
                        <Clock className="w-4 h-4 text-amber-400" />
                        <span>Hold / Deferred Quotations (Excluded from Early Expected PO Total)</span>
                      </>
                    ) : keylineSubTab === 'CLOSED' ? (
                      <>
                        <X className="w-4 h-4 text-rose-400" />
                        <span>Closed / Order Lost Quotations Archive (Excluded from Early Expected PO Total)</span>
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                        <span>Key Quotations & Expected POs (Current Early Expected Pipeline)</span>
                      </>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {keylineSubTab === 'HOLD'
                      ? 'Proposals currently on hold or deferred • Restore back to Active or Export/Print separately'
                      : keylineSubTab === 'CLOSED'
                        ? 'Orders lost or closed by customer • Reopen anytime to move back to Active Pipeline'
                        : 'Regular Friday Progress Tracking & Expected PO Timeline • Click any row to inspect, Hold, or mark Lost/Closed'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedSalesRep !== 'ALL' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 text-xs font-semibold">
                      Rep: {selectedSalesRep}
                    </span>
                  )}
                  <span className={`px-2.5 py-0.5 rounded-full border text-xs font-mono font-bold ${keylineSubTab === 'HOLD'
                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    : keylineSubTab === 'CLOSED'
                      ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                      : 'bg-purple-500/10 text-purple-300 border-purple-500/20'
                    }`}>
                    {filteredKeylineQuotes.length} Opportunities • Value ₹{filteredKeylineTotals.value.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Table with fixed max height and sticky headers so scrollbars are always on screen */}
              <div className="overflow-x-auto max-h-[62vh] overflow-y-auto relative scrollbar-thin">
                <table className="w-full text-left text-xs min-w-[2221px] border-collapse table-fixed">
                  <colgroup>
                    <col style={{ width: '48px' }} />
                    <col style={{ width: '105px' }} />
                    <col style={{ width: '205px' }} />
                    <col style={{ width: '80px' }} />
                    <col style={{ width: '105px' }} />
                    <col style={{ width: '128px' }} />
                    <col style={{ width: '270px' }} />
                    <col style={{ width: '48px' }} />
                    <col style={{ width: '105px' }} />
                    <col style={{ width: '98px' }} />
                    <col style={{ width: '105px' }} />
                    <col style={{ width: '145px' }} />
                    <col style={{ width: '130px' }} />
                    <col style={{ width: '105px' }} />
                    <col style={{ width: '280px' }} />
                    <col style={{ width: '260px' }} />
                  </colgroup>
                  <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-md shadow-sm text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-3 text-center">#</th>
                      <th className="py-3 px-3 text-center">Rep</th>
                      <th className="py-3 px-3">Customer Name</th>
                      <th className="py-3 px-2 text-center">Origin</th>
                      <th className="py-3 px-3">Location</th>
                      <th className="py-3 px-3 font-mono">Quot. No. &amp; Date</th>
                      <th className="py-3 px-3">Product & Scope</th>
                      <th className="py-3 px-2 text-center">Qty</th>
                      <th className="py-3 px-3 text-right">Unit Price (₹)</th>
                      <th className="py-3 px-3 text-right">Value (₹)</th>
                      <th className="py-3 px-3 text-right text-emerald-400 font-bold">Expected PO (₹)</th>
                      <th className="py-3 px-3">Contact</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Expected By</th>
                      <th className="py-3 px-3">Remarks</th>
                      <th className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {(() => {
                      if (filteredKeylineQuotes.length === 0) {
                        return (
                          <tr>
                            <td colSpan={16} className="py-12 text-center text-slate-400">
                              <FileSpreadsheet className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                              <div className="font-semibold text-white">
                                {keylineSubTab === 'HOLD'
                                  ? 'No quotations currently on Hold'
                                  : 'No engineering opportunities match active filters'}
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                {keylineSubTab === 'HOLD'
                                  ? 'Use the Hold button or Edit Status modal on any proposal to move it here.'
                                  : 'Try resetting the sales rep or status filter, or search query.'}
                              </p>
                              {(keylineSearch || selectedSalesRep !== 'ALL' || selectedStatusFilter !== 'ALL' || selectedSourceFilter !== 'ALL') && (
                                <button
                                  onClick={() => {
                                    setKeylineSearch('');
                                    setSelectedSalesRep('ALL');
                                    setSelectedStatusFilter('ALL');
                                    setSelectedSourceFilter('ALL');
                                  }}
                                  className="mt-3 px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold"
                                >
                                  Reset Filters
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      }

                      return expandedKeylineRows.map((row: ExpandedKeylineRow) => {
                        const q = row.quote;
                        return (
                          <tr
                            key={`${q.quotNo || row.quoteIndex}-${row.itemIdx}`}
                            onClick={() => handleOpenKeylineDetail(q)}
                            className={`cursor-pointer transition-colors group ${row.isContinuation
                              ? 'bg-slate-900/35 hover:bg-purple-950/20 text-slate-300'
                              : 'hover:bg-purple-950/20'
                              }`}
                            title="Click row to inspect full technical & commercial details"
                          >
                            <td className="py-3 px-2 text-center text-slate-500 font-mono text-[11px]">{row.srLabel}</td>
                            <td className="py-3 px-1.5 text-center" onClick={(e) => e.stopPropagation()}>
                              {row.isContinuation ? (
                                <span className="text-slate-600 font-mono text-[11px]"></span>
                              ) : (
                                <select
                                  value={String(q.salesPerson || 'Sales Team').trim()}
                                  onChange={(e) => handleQuickReassignRep(q, e.target.value)}
                                  title="Click to quickly reassign Sales Rep directly"
                                  className={`w-full px-1 py-1 rounded font-mono font-bold text-[10px] border cursor-pointer focus:outline-none focus:border-purple-400 transition-colors ${String(q.salesPerson || '').trim().toLowerCase() === 'sales team'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                    : 'bg-slate-800 text-purple-300 border-slate-700 hover:border-purple-500/50'
                                    }`}
                                >
                                  {!repOptionsList.some(r => r.toLowerCase() === String(q.salesPerson || '').trim().toLowerCase()) && q.salesPerson && (
                                    <option value={String(q.salesPerson).trim()}>{String(q.salesPerson).trim()}</option>
                                  )}
                                  {repOptionsList.map(repName => (
                                    <option key={repName} value={repName}>{repName}</option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="py-3 px-3 truncate" title={q.customerName}>
                              {row.isContinuation ? null : (
                                <span className="font-bold text-white">{q.customerName}</span>
                              )}
                            </td>
                            <td className="py-3 px-2 text-center whitespace-nowrap">
                              {row.isContinuation ? null : q.source === 'LIVE_CPQ' ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold">
                                  Live CPQ
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[9px] font-bold">
                                  Udyog ERP
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-400 truncate" title={q.location}>
                              {row.isContinuation ? '' : q.location}
                            </td>
                            <td className="py-3 px-2 font-mono whitespace-nowrap text-[11px]">
                              {row.isContinuation ? null : (
                                <>
                                  <div className="text-cyan-300 font-semibold">{q.quotNo}</div>
                                  {q.quotDate && (
                                    <div className="text-[10px] text-slate-400 mt-0.5">Dt: {q.quotDate}</div>
                                  )}
                                </>
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-200 font-medium">
                              {row.product}
                            </td>
                            <td className="py-3 px-2 text-center text-slate-300 font-mono">
                              {row.qty}
                            </td>
                            <td className="py-3 px-2 text-right font-mono text-cyan-300 whitespace-nowrap text-[11px]">
                              ₹{Number(row.unitPrice).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-2 text-right font-mono text-slate-300 whitespace-nowrap text-[11px]">
                              ₹{Number(row.value).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-2 text-right font-mono font-bold text-emerald-400 whitespace-nowrap text-[11px]">
                              ₹{Number(row.expectedPoValue).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3 text-[11px] truncate">
                              {row.isContinuation ? (
                                <span className="text-slate-600">—</span>
                              ) : (
                                <>
                                  <div className="font-semibold text-slate-200 truncate">{q.contactPerson}</div>
                                  <div className="text-slate-400 font-mono text-[10px]">{q.contactNo}</div>
                                </>
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              {row.isContinuation ? (
                                <span className="text-[10px] text-slate-500 italic">Item {row.itemIdx + 1} of {row.itemCount}</span>
                              ) : (
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-block max-w-[125px] truncate ${isClosedLostStatus(q.statusCurrent)
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                  : isHoldStatus(q.statusCurrent)
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : q.statusCurrent === 'Final Price Submitted'
                                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                      : q.statusCurrent === 'Under Discussion'
                                        ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20'
                                        : q.statusCurrent?.includes('Process')
                                          ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                                          : 'bg-slate-800 text-slate-300 border-slate-700'
                                  }`}>
                                  {q.statusCurrent}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-amber-300 font-semibold whitespace-nowrap text-[11px]">
                              {row.isContinuation ? '—' : (q.poExpectedBy || '—')}
                            </td>
                            <td className="py-3 px-3 text-slate-300 text-[11px] whitespace-normal break-words leading-snug" title={q.remarks}>
                              {row.isContinuation ? '—' : (q.remarks || '—')}
                            </td>
                            <td className="py-3 px-2 text-center whitespace-nowrap">
                              {row.isContinuation ? (
                                <span className="text-[10px] text-slate-600">—</span>
                              ) : (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenKeylineDetail(q, { startEdit: true });
                                    }}
                                    className="px-2 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-purple-500/30"
                                    title="Update status, PO date, expected value or remarks"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Update</span>
                                  </button>
                                  {keylineSubTab === 'CLOSED' ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleQuickSetPipelineStatus(
                                          q,
                                          'Under Discussion',
                                          `▶ Reopened "${q.quotNo}" (${q.customerName}) back to Active Key Quotations.`
                                        );
                                      }}
                                      className="px-2 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-cyan-500/30"
                                      title="Reopen quotation back to Active Key Quotations"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>Reopen</span>
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleQuickToggleHold(q, keylineSubTab !== 'HOLD');
                                        }}
                                        className={`px-2 py-1 rounded-lg transition-all flex items-center gap-1 font-bold text-[10px] border ${keylineSubTab === 'HOLD'
                                          ? 'bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white border-cyan-500/30'
                                          : 'bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white border-amber-500/30'
                                          }`}
                                        title={keylineSubTab === 'HOLD' ? 'Restore back to Active Key Quotations' : 'Move quotation to Hold Quotations tab'}
                                      >
                                        {keylineSubTab === 'HOLD' ? <RotateCcw className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                        <span>{keylineSubTab === 'HOLD' ? 'Resume' : 'Hold'}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleQuickSetPipelineStatus(
                                            q,
                                            'Closed - Order Lost',
                                            `✖ Marked "${q.quotNo}" (${q.customerName}) as Closed - Order Lost.`
                                          );
                                        }}
                                        className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-rose-500/30"
                                        title="Mark quotation as Lost / Closed by Customer and shift to Closed / Lost tab"
                                      >
                                        <X className="w-3 h-3" />
                                        <span>Lost</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenKeylineDetail(q, { startPoReceived: true });
                                        }}
                                        className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-emerald-500/30"
                                        title="Mark PO Received — Remove from Key List & optionally move to Customer Orders"
                                      >
                                        <Check className="w-3 h-3" />
                                        <span>PO Recd</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                  {filteredKeylineQuotes.length > 0 && (
                    <tfoot className="sticky bottom-0 z-10 bg-slate-950 border-t-2 border-slate-700 font-bold text-xs">
                      <tr>
                        <td className="py-3 px-3 text-center text-slate-400" colSpan={2}>TOTAL</td>
                        <td className="py-3 px-3 text-white" colSpan={5}>
                          {filteredKeylineQuotes.length}{' '}
                          {keylineSubTab === 'HOLD'
                            ? 'Hold Quotations'
                            : keylineSubTab === 'CLOSED'
                              ? 'Closed / Lost Quotations'
                              : 'Active Early Expected Quotations'}
                          {selectedSalesRep !== 'ALL' ? ` • Sales Rep: ${selectedSalesRep}` : ' • All Sales Engineers'}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-white">{filteredKeylineTotals.qty}</td>
                        <td className="py-3 px-2 text-right font-mono text-slate-500">—</td>
                        <td className="py-3 px-3 text-right font-mono text-slate-200 whitespace-nowrap">
                          ₹{filteredKeylineTotals.value.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-400 whitespace-nowrap">
                          ₹{filteredKeylineTotals.expectedPoValue.toLocaleString('en-IN')}
                        </td>
                        <td colSpan={5} className="py-3 px-3 text-slate-400 text-[11px] font-normal">
                          Click Download PDF or Print Review for formatted A4 report with Total Cost
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* 2. CUSTOMER ORDER STATUS TABLE */}
          {keylineSubTab === 'ORDERS' && (
            <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
              <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-blue-400" />
                    <span>
                      {ordersViewMode === 'ACTIVE'
                        ? 'Customer Order Status (Live & In-Progress Orders)'
                        : 'Dispatched & Closed Orders Archive'}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {ordersViewMode === 'ACTIVE'
                      ? 'Weekly Manufacturing & Delivery Progress Tracking • Click Update to edit or Dispatched ✓ to close out completed orders'
                      : 'History of orders closed after material dispatch • Reopen anytime if needed'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setOrdersViewMode('ACTIVE')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${ordersViewMode === 'ACTIVE'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      In-Progress ({keylineData ? (keylineData.orders?.length ?? 0) : INITIAL_CUSTOMER_ORDERS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrdersViewMode('DISPATCHED')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${ordersViewMode === 'DISPATCHED'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      Dispatched / Closed ({keylineData?.dispatchedOrders?.length ?? 0})
                    </button>
                  </div>
                </div>
              </div>

              {/* Table with fixed max height and sticky headers */}
              <div className="overflow-x-auto max-h-[62vh] overflow-y-auto relative scrollbar-thin">
                <table className="w-full text-left text-xs min-w-[1930px] border-collapse table-fixed">
                  <colgroup>
                    <col style={{ width: '45px' }} />
                    <col style={{ width: '115px' }} />
                    <col style={{ width: '215px' }} />
                    <col style={{ width: '85px' }} />
                    <col style={{ width: '145px' }} />
                    <col style={{ width: '130px' }} />
                    <col style={{ width: '110px' }} />
                    <col style={{ width: '125px' }} />
                    <col style={{ width: '55px' }} />
                    <col style={{ width: '250px' }} />
                    <col style={{ width: '120px' }} />
                    <col style={{ width: '60px' }} />
                    <col style={{ width: '130px' }} />
                    <col style={{ width: '170px' }} />
                    <col style={{ width: '175px' }} />
                  </colgroup>
                  <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-md shadow-sm text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-3 text-center">#</th>
                      <th className="py-3 px-3 text-center">Sales Rep</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-2 text-center">Origin</th>
                      <th className="py-3 px-3 font-mono">P.O. Ref &amp; Date</th>
                      <th className="py-3 px-3 font-mono">Project No.</th>
                      <th className="py-3 px-3 text-right text-cyan-300 font-bold">Unit Price (₹)</th>
                      <th className="py-3 px-3 text-right text-emerald-400 font-bold">PO Amt (₹)</th>
                      <th className="py-3 px-2 text-center">Qty</th>
                      <th className="py-3 px-3">Equipment Description</th>
                      <th className="py-3 px-3">{ordersViewMode === 'ACTIVE' ? 'Delivery Promised' : 'Dispatched On'}</th>
                      <th className="py-3 px-2 text-center">MFG</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Remarks</th>
                      <th className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {(() => {
                      const filtered = filteredKeylineOrders;

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={15} className="py-12 text-center text-slate-400">
                              <Boxes className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                              <div className="font-semibold text-white">
                                {ordersViewMode === 'ACTIVE'
                                  ? 'No active customer orders match active search / sales rep filter'
                                  : 'No dispatched / closed orders archived yet'}
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map((o: any, idx: number) => {
                        const qtyNum = Math.max(1, Number(o.qty) || 1);
                        const unitPriceVal = Number(o.unitPrice) || (qtyNum > 0 ? Math.round((Number(o.poAmount) || 0) / qtyNum) : 0);
                        return (
                          <tr
                            key={`${getUniqueOrderKey(o)}-${idx}`}
                            onClick={() => handleOpenOrderDetail(o)}
                            className="hover:bg-blue-950/20 cursor-pointer transition-colors group"
                            title={ordersViewMode === 'ACTIVE' ? 'Click row to inspect, update, or mark material dispatched' : 'Click row to view or correct dispatched order & ERP invoice details'}
                          >
                            <td className="py-3 px-3 text-center text-slate-500 font-mono w-10">{o.srNo || idx + 1}</td>
                            <td className="py-3 px-1.5 text-center" onClick={(e) => e.stopPropagation()}>
                              <select
                                value={String(o.salesPerson || 'Sales Team').trim()}
                                onChange={(e) => handleQuickReassignOrderRep(o, e.target.value)}
                                title="Assign or reassign Sales Rep for this order"
                                className={`w-full px-1 py-1 rounded font-mono font-bold text-[10px] border cursor-pointer focus:outline-none focus:border-blue-400 transition-colors ${
                                  !o.salesPerson || String(o.salesPerson).trim().toLowerCase() === 'sales team'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                    : 'bg-slate-800 text-blue-300 border-slate-700 hover:border-blue-500/50'
                                }`}
                              >
                                {!repOptionsList.some(r => r.toLowerCase() === String(o.salesPerson || '').trim().toLowerCase()) && o.salesPerson && (
                                  <option value={String(o.salesPerson).trim()}>{String(o.salesPerson).trim()}</option>
                                )}
                                {repOptionsList.map(repName => (
                                  <option key={repName} value={repName}>{repName}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-3 font-bold text-white w-[200px] truncate" title={o.customer}>
                              {o.customer}
                            </td>
                            <td className="py-3 px-2 text-center whitespace-nowrap w-20">
                              {o.source === 'LIVE_CPQ' ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold">
                                  Live CPQ
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[9px] font-bold">
                                  Udyog ERP
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono whitespace-nowrap">
                              <div className="text-cyan-300 font-semibold truncate">{o.poRef}</div>
                              {o.poDate && (
                                <div className="text-[10px] text-slate-400 mt-0.5">Dt: {o.poDate}</div>
                              )}
                              {o.taxInvoiceNumber && (
                                <div className="text-[10px] text-amber-300 font-bold mt-0.5">Inv: {o.taxInvoiceNumber}</div>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-purple-300 whitespace-nowrap text-[11px] w-32">
                              {o.projectNo || '—'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-cyan-300 whitespace-nowrap">
                              ₹{unitPriceVal.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 whitespace-nowrap w-28">
                              ₹{Number(o.poAmount).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-2 text-center text-slate-300 font-mono w-12">
                              {Number(o.dispatchedQty) > 0 ? (
                                <div title={`Dispatched ${o.dispatchedQty} of ${o.qty} units`}>
                                  <span className="text-cyan-300 font-bold">{o.dispatchedQty}</span>/{o.qty}
                                </div>
                              ) : (
                                o.qty
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-200 font-medium min-w-[220px]">
                              {o.equipment}
                            </td>
                            <td className="py-3 px-3 text-slate-300 font-mono whitespace-nowrap text-[11px] w-28">
                              {ordersViewMode === 'ACTIVE' ? (o.deliveryDate || '—') : (o.dispatchedAt || o.deliveryDate || 'Dispatched')}
                            </td>
                            <td className="py-3 px-2 text-center w-16">
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                                {o.mfg || 'A'}
                              </span>
                            </td>
                            <td className="py-3 px-3 w-32 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-block max-w-[125px] truncate ${o.status === 'Ready' || o.status === 'Material Dispatched'
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                : o.status === 'Partly Dispatched'
                                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                                  : o.status === 'Under MFG'
                                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                    : o.status === 'Completed'
                                      ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                                      : 'bg-slate-800 text-slate-300 border-slate-700'
                                }`}>
                                {o.status}{Number(o.dispatchedQty) > 0 && o.status === 'Partly Dispatched' ? ` (${o.dispatchedQty}/${o.qty})` : ''}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-400 text-[11px] w-40 truncate" title={o.dispatchNotes || o.remarks}>
                              {o.dispatchNotes || o.remarks || '—'}
                            </td>
                            <td className="py-3 px-2 text-center whitespace-nowrap w-44">
                              {ordersViewMode === 'ACTIVE' ? (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenOrderDetail(o, { startEdit: true });
                                    }}
                                    className="px-2 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-blue-500/30"
                                    title="Update order progress, delivery date, PO ref or status"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Update</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenOrderDetail(o, { startDispatch: true });
                                    }}
                                    className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-emerald-500/30"
                                    title="Material Dispatched — Close & remove from Order In Progress list"
                                  >
                                    <Truck className="w-3 h-3" />
                                    <span>Dispatched</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenOrderDetail(o, { startEdit: true });
                                    }}
                                    className="px-2 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-blue-500/30"
                                    title="Edit / Correct Old ERP invoice no., PO amount, unit price, customer or dispatch notes"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleReopenDispatchedOrder(o);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-amber-600 text-slate-300 hover:text-white transition-all flex items-center gap-1 font-bold text-[10px] border border-slate-700"
                                    title="Restore order back to Active In-Progress list"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Reopen</span>
                                  </button>
                                </div>
                              )}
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

          {/* OFF-SCREEN FORMATTED A4 LANDSCAPE PRINT SHEET (For Print Review button) */}
          <div id="keyline-clean-print-sheet" className="hidden print:block bg-white text-slate-900 p-4 font-sans">
            {/* Official Company Letterhead & Report Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-3">
              <div className="flex items-center gap-3">
                <img src="/aepl-logo.png" alt="Aguatech Engineers Pvt. Ltd." className="h-11 w-auto object-contain" />
                <div>
                  <h1 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                    AGUATECH ENGINEERS PVT. LTD.
                  </h1>
                  <p className="text-[10px] text-slate-600">
                    Gat No. 2/2109, Wagholi, Pune - 412207, Maharashtra | Material Handling Equipment & Industrial Automation
                  </p>
                </div>
              </div>
              <div className="text-right text-[11px]">
                <div className="font-bold text-slate-900">UPDATED DATE: {formatTodayDdMmYyyy()}</div>
                <div className="text-slate-600">
                  Sales Person: <span className="font-bold text-slate-900">{selectedSalesRep === 'ALL' ? 'All Sales Engineers' : selectedSalesRep}</span>
                </div>
              </div>
            </div>

            {/* Prominent Sub-Heading Banner */}
            <div className={`px-3 py-2 mb-3 text-center font-black text-xs uppercase tracking-wider text-white rounded ${keylineSubTab === 'HOLD'
              ? 'bg-amber-800'
              : keylineSubTab === 'CLOSED'
                ? 'bg-rose-900'
                : keylineSubTab === 'ORDERS'
                  ? 'bg-blue-900'
                  : 'bg-slate-900'
              }`}>
              {keylineSubTab === 'HOLD'
                ? `HOLD / DEFERRED QUOTATIONS (UPDATED DATE - ${formatTodayDdMmYyyy()})`
                : keylineSubTab === 'CLOSED'
                  ? `CLOSED / LOST QUOTATIONS (UPDATED DATE - ${formatTodayDdMmYyyy()})`
                  : keylineSubTab === 'ORDERS'
                    ? `CUSTOMER ORDER STATUS REPORT (UPDATED DATE - ${formatTodayDdMmYyyy()})`
                    : `KEY QUOTATION / EXPECTED PO (UPDATED DATE - ${formatTodayDdMmYyyy()})`}
            </div>

            {/* Active Filter Metadata Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] bg-slate-100 border border-slate-300 px-3 py-1.5 mb-3 rounded">
              <div>
                <span className="font-bold">Sales Person:</span> {selectedSalesRep === 'ALL' ? 'All Sales Engineers' : selectedSalesRep}
                <span className="mx-2">|</span>
                <span className="font-bold">Pipeline:</span>{' '}
                {keylineSubTab === 'HOLD'
                  ? 'Hold / Deferred Quotations (Separate from Early Expected POs)'
                  : keylineSubTab === 'CLOSED'
                    ? 'Closed / Order Lost Archive (Separate from Early Expected POs)'
                    : keylineSubTab === 'ORDERS'
                      ? (ordersViewMode === 'ACTIVE' ? 'Confirmed Active Orders' : 'Dispatched & Closed Orders')
                      : 'Current Early Expected PO Quotations'}
                {selectedStatusFilter !== 'ALL' && keylineSubTab !== 'ORDERS' && (
                  <>
                    <span className="mx-2">|</span>
                    <span className="font-bold">Status Filter:</span> {selectedStatusFilter}
                  </>
                )}
              </div>
              <div className="font-bold">
                Total Entries: {keylineSubTab === 'ORDERS' ? filteredKeylineOrders.length : filteredKeylineQuotes.length}
              </div>
            </div>

            {/* Formatted Print Table */}
            {keylineSubTab === 'ORDERS' ? (
              <table className="w-full border-collapse text-[10px] border border-slate-400">
                <thead>
                  <tr className="bg-slate-200 text-slate-900">
                    <th className="border border-slate-400 py-1.5 px-1.5 text-center">#</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Rep</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Customer</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">P.O. Ref &amp; Date</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Project No.</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Equipment</th>
                    <th className="border border-slate-400 py-1.5 px-1.5 text-center">Qty</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-right">Unit Price (₹)</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-right">PO Value (₹)</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Delivery / Status</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredKeylineOrders.map((o: any, idx: number) => {
                    const qtyNum = Math.max(1, Number(o.qty) || 1);
                    const unitPriceVal = Number(o.unitPrice) || (qtyNum > 0 ? Math.round((Number(o.poAmount) || 0) / qtyNum) : 0);
                    return (
                    <tr key={`print-ord-${getUniqueOrderKey(o)}-${idx}`} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="border border-slate-300 py-1.5 px-1.5 text-center">{idx + 1}</td>
                      <td className="border border-slate-300 py-1.5 px-2 font-semibold">{o.salesPerson || 'Sales Team'}</td>
                      <td className="border border-slate-300 py-1.5 px-2 font-semibold">{o.customer}</td>
                      <td className="border border-slate-300 py-1.5 px-2 font-mono">{o.poRef}{o.poDate ? ` (${o.poDate})` : ''}</td>
                      <td className="border border-slate-300 py-1.5 px-2 font-mono">{o.projectNo || '—'}</td>
                      <td className="border border-slate-300 py-1.5 px-2">{o.equipment}</td>
                      <td className="border border-slate-300 py-1.5 px-1.5 text-center">{o.qty}</td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono">
                        ₹{unitPriceVal.toLocaleString('en-IN')}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono font-bold">
                        ₹{Number(o.poAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2">{o.status} ({o.deliveryDate || '—'})</td>
                      <td className="border border-slate-300 py-1.5 px-2">{o.remarks || '—'}</td>
                    </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-200 font-black text-[11px]">
                    <td colSpan={6} className="border border-slate-500 py-2 px-2 text-right uppercase">
                      Total Orders ({filteredKeylineOrders.length}) Cost:
                    </td>
                    <td className="border border-slate-500 py-2 px-1.5 text-center font-mono">{filteredOrderTotals.qty}</td>
                    <td className="border border-slate-500 py-2 px-2 text-right font-mono">—</td>
                    <td className="border border-slate-500 py-2 px-2 text-right font-mono text-blue-900">
                      ₹{filteredOrderTotals.poAmount.toLocaleString('en-IN')}
                    </td>
                    <td colSpan={2} className="border border-slate-500 py-2 px-2"></td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <table className="w-full border-collapse text-[9.5px] border border-slate-400 table-fixed">
                <colgroup>
                  <col style={{ width: '3%' }} />
                  <col style={{ width: '6%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '8%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '3%' }} />
                  <col style={{ width: '7%' }} />
                  <col style={{ width: '7%' }} />
                  <col style={{ width: '7%' }} />
                  <col style={{ width: '9%' }} />
                  <col style={{ width: '18%' }} />
                </colgroup>
                <thead>
                  <tr className="bg-slate-200 text-slate-900">
                    <th className="border border-slate-400 py-1.5 px-1 text-center">#</th>
                    <th className="border border-slate-400 py-1.5 px-1 text-left">Sales Rep</th>
                    <th className="border border-slate-400 py-1.5 px-1.5 text-left">Customer & Location</th>
                    <th className="border border-slate-400 py-1.5 px-1 text-left">Quot. No. &amp; Date</th>
                    <th className="border border-slate-400 py-1.5 px-1.5 text-left">Product & Scope</th>
                    <th className="border border-slate-400 py-1.5 px-1 text-center">Qty</th>
                    <th className="border border-slate-400 py-1.5 px-1 text-right">Unit Price</th>
                    <th className="border border-slate-400 py-1.5 px-1 text-right">Quot. Value</th>
                    <th className="border border-slate-400 py-1.5 px-1 text-right">Expected PO</th>
                    <th className="border border-slate-400 py-1.5 px-1.5 text-left">Status / Exp. By</th>
                    <th className="border border-slate-400 py-1.5 px-1.5 text-left">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {expandedKeylineRows.map((row: ExpandedKeylineRow) => {
                    const q = row.quote;
                    return (
                      <tr
                        key={`print-q-${q.quotNo || row.quoteIndex}-${row.itemIdx}`}
                        className={row.isContinuation ? 'bg-slate-50/70' : row.quoteIndex % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                      >
                        <td className="border border-slate-300 py-1 px-1 text-center font-mono">{row.srLabel}</td>
                        <td className="border border-slate-300 py-1 px-1 font-semibold leading-tight break-words">
                          {row.isContinuation ? '' : (q.salesPerson || 'Sales Team')}
                        </td>
                        <td className="border border-slate-300 py-1 px-1.5 leading-tight break-words">
                          {row.isContinuation ? null : (
                            <>
                              <div className="font-bold">{q.customerName}</div>
                              {q.location && <div className="text-[8.5px] text-slate-600">{q.location}{q.state ? `, ${q.state}` : ''}</div>}
                              {(q.contactPerson || q.contactNo) && (
                                <div className="text-[8.5px] text-slate-700 font-medium mt-0.5">
                                  {[q.contactPerson, q.contactNo].filter(Boolean).join(' | ')}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="border border-slate-300 py-1 px-1 font-mono text-[8.5px] break-all leading-tight">
                          {row.isContinuation ? null : (
                            <>
                              <div className="font-semibold">{q.quotNo}</div>
                              {q.quotDate && (
                                <div className="text-[7.5px] text-slate-600 mt-0.5">Dt: {q.quotDate}</div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="border border-slate-300 py-1 px-1.5 leading-tight break-words">{row.product}</td>
                        <td className="border border-slate-300 py-1 px-1 text-center font-mono">{row.qty}</td>
                        <td className="border border-slate-300 py-1 px-1 text-right font-mono text-[8.5px] whitespace-nowrap">
                          ₹{Number(row.unitPrice || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="border border-slate-300 py-1 px-1 text-right font-mono text-[8.5px] whitespace-nowrap">
                          ₹{Number(row.value || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="border border-slate-300 py-1 px-1 text-right font-mono text-[8.5px] font-bold text-emerald-800 whitespace-nowrap">
                          ₹{Number(row.expectedPoValue || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="border border-slate-300 py-1 px-1.5 leading-tight break-words">
                          {row.isContinuation ? (
                            <span className="text-[8.5px] text-slate-500 italic">Item {row.itemIdx + 1} of {row.itemCount}</span>
                          ) : (
                            <>
                              <div className="font-semibold">{q.statusCurrent}</div>
                              <div className="text-[8.5px] text-slate-600">By: {q.poExpectedBy || '—'}</div>
                            </>
                          )}
                        </td>
                        <td className="border border-slate-300 py-1 px-1.5 leading-tight break-words">
                          {row.isContinuation ? '—' : (q.remarks || '—')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-200 font-black text-[11px]">
                    <td colSpan={5} className="border border-slate-500 py-2 px-2 text-right uppercase">
                      Total Cost ({filteredKeylineQuotes.length} {keylineSubTab === 'HOLD' ? 'Hold Quotations' : keylineSubTab === 'CLOSED' ? 'Closed / Lost Quotations' : 'Early Expected Quotations'} — {selectedSalesRep === 'ALL' ? 'All Sales Engineers' : selectedSalesRep}):
                    </td>
                    <td className="border border-slate-500 py-2 px-1.5 text-center font-mono">{filteredKeylineTotals.qty}</td>
                    <td className="border border-slate-500 py-2 px-1 text-right font-mono">—</td>
                    <td className="border border-slate-500 py-2 px-2 text-right font-mono">
                      ₹{filteredKeylineTotals.value.toLocaleString('en-IN')}
                    </td>
                    <td className="border border-slate-500 py-2 px-2 text-right font-mono text-emerald-900">
                      ₹{filteredKeylineTotals.expectedPoValue.toLocaleString('en-IN')}
                    </td>
                    <td colSpan={2} className="border border-slate-500 py-2 px-2 text-[9px] font-semibold">
                      Updated: {formatTodayDdMmYyyy()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}

            {/* Total Cost Executive Summary Footer Box */}
            {keylineSubTab !== 'ORDERS' && (
              <div className="mt-3 p-3 border-2 border-slate-700 bg-slate-50 rounded flex items-center justify-between text-xs">
                <div>
                  <div className="font-black text-slate-900 uppercase">
                    COST SUMMARY — {selectedSalesRep === 'ALL' ? 'ALL SALES ENGINEERS' : selectedSalesRep.toUpperCase()}
                  </div>
                  <div className="text-[11px] text-slate-700 mt-0.5">
                    Total Quotations: <span className="font-bold">{filteredKeylineQuotes.length}</span> &nbsp;|&nbsp;
                    Total Equipment Qty: <span className="font-bold">{filteredKeylineTotals.qty} Units</span> &nbsp;|&nbsp;
                    Total Quoted Value: <span className="font-bold">₹{filteredKeylineTotals.value.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase text-slate-600">
                    {keylineSubTab === 'HOLD'
                      ? 'Total Hold Expected Cost'
                      : keylineSubTab === 'CLOSED'
                        ? 'Total Closed / Lost Value'
                        : 'Total Early Expected PO Cost'}
                  </div>
                  <div className={`text-lg font-black font-mono ${keylineSubTab === 'HOLD' ? 'text-amber-800' : keylineSubTab === 'CLOSED' ? 'text-rose-800' : 'text-emerald-800'}`}>
                    ₹{filteredKeylineTotals.expectedPoValue.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Upload className="w-5 h-5 text-cyan-400" />
                  <span>Import Excel CSV Data</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Update your Friday Management Keyline Pipeline or Customer Order Status from Excel
                </p>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Select Import Category:</label>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <button
                  type="button"
                  onClick={() => setImportType('QUOTATIONS')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${importType === 'QUOTATIONS'
                    ? 'bg-purple-950/60 border-purple-500 text-purple-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Key Quotations & Expected POs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImportType('ORDERS')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${importType === 'ORDERS'
                    ? 'bg-blue-950/60 border-blue-500 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                >
                  <Boxes className="w-4 h-4" />
                  <span>Customer Order Status</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Paste CSV Content from Excel:</label>
              <textarea
                rows={8}
                value={importCsvText}
                onChange={(e) => setImportCsvText(e.target.value)}
                placeholder="Paste CSV lines copied directly from your Excel sheet..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-[11px] focus:outline-none focus:border-cyan-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Tip: In Excel, select your sheet rows $\to$ Copy $\to$ Paste directly here.
              </p>
            </div>

            <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleResetBaseline}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
                title="Restore default 40 quotations and 15 orders from Udyog ERP baseline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Authentic Udyog Baseline</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteImportCsv}
                  disabled={isImporting}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isImporting ? 'Importing...' : 'Confirm & Sync Data'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL A: KEYLINE PROPOSAL & TECHNICAL SCOPE DEEP-DIVE INSPECTION DRAWER */}
      {selectedKeylineItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-purple-500/30 rounded-2xl shadow-2xl p-6 space-y-6 text-white font-sans max-h-[92vh] overflow-y-auto">
            {/* Printable Document Container */}
            <div id="keyline-spec-printable-document" className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono text-xs font-bold">
                      {selectedKeylineItem.quotNo}
                    </span>
                    {selectedKeylineItem.source === 'LIVE_CPQ' ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                        Live CPQ Quotation
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold">
                        Udyog ERP Proposal
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold">
                      Rep: {selectedKeylineItem.salesPerson}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white mt-1.5 flex items-center gap-2">
                    <span>{selectedKeylineItem.customerName}</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedKeylineItem.location}, {selectedKeylineItem.state} • Quotation Date: {selectedKeylineItem.quotDate || '—'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedKeylineItem(null)}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white print:hidden"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 4 Bento Deep-Dive Information Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Card 1: Customer & Site Contact Details */}
                <div className="glass-panel rounded-xl p-4 border border-slate-800 bg-slate-950/60 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-purple-400" />
                      <span>Customer & Site Details</span>
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">SITE INFO</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Company Name:</span>
                      <span className="font-semibold text-white">{selectedKeylineItem.customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Plant / Location:</span>
                      <span className="font-semibold text-slate-200">{selectedKeylineItem.location}, {selectedKeylineItem.state}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Contact Person:</span>
                      <span className="font-semibold text-cyan-300">{selectedKeylineItem.contactPerson || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Contact Number:</span>
                      <span className="font-mono text-emerald-400">{selectedKeylineItem.contactNo || '—'}</span>
                    </div>
                    {selectedKeylineItem.mailId && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Email Address:</span>
                        <span className="font-mono text-slate-300 truncate max-w-[180px]">{selectedKeylineItem.mailId}</span>
                      </div>
                    )}
                  </div>

                  {/* 1-Click Communications */}
                  {selectedKeylineItem.contactNo && (
                    <div className="pt-2 flex items-center gap-2 border-t border-slate-800">
                      <a
                        href={`tel:${selectedKeylineItem.contactNo}`}
                        className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Call Client</span>
                      </a>
                      <a
                        href={`https://wa.me/${selectedKeylineItem.contactNo.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors border border-emerald-500/30"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Card 2: Machinery & Technical Scope */}
                <div className="glass-panel rounded-xl p-4 border border-slate-800 bg-slate-950/60 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Boxes className="w-4 h-4 text-cyan-400" />
                      <span>Machinery & Technical Scope</span>
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">SPECIFICATION</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Equipment Description:</span>
                      <span className="font-bold text-white text-sm block mt-0.5">{selectedKeylineItem.product}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-400">Total Quantity:</span>
                      <span className="font-mono font-bold text-white">{selectedKeylineItem.qty} Unit(s)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Unit Quoted Rate:</span>
                      <span className="font-mono text-slate-200">₹{Number(selectedKeylineItem.rate || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-800/80 pt-1.5">
                      <span className="text-slate-300 font-semibold">Total Proposal Value:</span>
                      <span className="font-mono font-black text-white text-sm">
                        ₹{Number(selectedKeylineItem.value || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card 3: Commercial & Expected PO Timeline */}
                <div className="glass-panel rounded-xl p-4 border border-emerald-500/20 bg-emerald-950/10 space-y-3">
                  <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4 text-emerald-400" />
                      <span>Commercial & Expected PO</span>
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono font-bold">PIPELINE FORECAST</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-baseline">
                      <span className="text-slate-400">Expected PO Value:</span>
                      <span className="font-mono font-black text-emerald-400 text-base">
                        ₹{Number(selectedKeylineItem.expectedPoValue || selectedKeylineItem.value).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">PO Expected Timeline:</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-bold font-mono text-[11px]">
                        {selectedKeylineItem.poExpectedBy || 'Immediate (1-3 Wks)'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                      Standard Commercial Terms: 50% Advance with Purchase Order, 50% Prior to Dispatch Against PDI Inspection.
                    </div>
                  </div>
                </div>

                {/* Card 4: Friday Review Status & Management Notes */}
                <div className="glass-panel rounded-xl p-4 border border-purple-500/20 bg-purple-950/10 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                    <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-purple-400" />
                      <span>Friday Review Discussion</span>
                    </span>
                    {!isEditingInDrawer ? (
                      <button
                        onClick={() => setIsEditingInDrawer(true)}
                        className="px-2 py-0.5 rounded bg-purple-600/30 hover:bg-purple-600 text-purple-200 text-[10px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Status</span>
                      </button>
                    ) : (
                      <span className="text-[10px] text-amber-300 font-bold">EDITING</span>
                    )}
                  </div>

                  {!isEditingInDrawer ? (
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Current Pipeline Status:</span>
                        <span className="font-bold text-cyan-300">{selectedKeylineItem.statusCurrent}</span>
                      </div>
                      {selectedKeylineItem.statusPrev && (
                        <div className="flex justify-between">
                          <span className="text-slate-400">Previous Review Status:</span>
                          <span className="text-slate-400 italic">{selectedKeylineItem.statusPrev}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-slate-400 block text-[11px]">Management & Site Remarks:</span>
                        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-200 text-xs mt-1">
                          {selectedKeylineItem.remarks || 'No critical roadblocks reported. Followup scheduled for this Friday.'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      <div>
                        <label className="text-slate-400 block text-[11px] mb-1">Assigned Sales Engineer:</label>
                        <select
                          value={editDrawerForm.salesPerson}
                          onChange={(e) => setEditDrawerForm({ ...editDrawerForm, salesPerson: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                        >
                          {!repOptionsList.some(r => r.toLowerCase() === String(editDrawerForm.salesPerson || '').trim().toLowerCase()) && editDrawerForm.salesPerson && (
                            <option value={editDrawerForm.salesPerson}>{editDrawerForm.salesPerson}</option>
                          )}
                          {repOptionsList.map(repName => (
                            <option key={repName} value={repName}>{repName}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-slate-400 block text-[11px] mb-1">Update Pipeline Status:</label>
                        <select
                          value={editDrawerForm.statusCurrent}
                          onChange={(e) => setEditDrawerForm({ ...editDrawerForm, statusCurrent: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                        >
                          <option value="Under Discussion">Under Discussion</option>
                          <option value="Final Price Submitted">Final Price Submitted</option>
                          <option value="Under Process">Under Process</option>
                          <option value="Site under process">Site under process</option>
                          <option value="Waiting for his customer reply">Waiting for client reply</option>
                          <option value="Req. Camera Provision">Req. Camera Provision</option>
                          <option value="Final Specs Under Review">Final Specs Under Review</option>
                          <option value="Order Confirmed">Order Confirmed</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Hold - Project Deferred">Hold - Project Deferred</option>
                          <option value="Closed - Order Lost">Closed - Order Lost</option>
                          <option value="Closed by Customer">Closed by Customer</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-slate-400 block text-[11px] mb-1">Expected PO Date:</label>
                        <input
                          type="text"
                          value={editDrawerForm.poExpectedBy}
                          onChange={(e) => setEditDrawerForm({ ...editDrawerForm, poExpectedBy: e.target.value })}
                          placeholder={`e.g. ${computeDefaultExpectedPoDate()}, 2nd Week Next Month`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-slate-400 block text-[11px] mb-1">Quoted Value (₹):</label>
                          <input
                            type="number"
                            value={editDrawerForm.value}
                            onChange={(e) => setEditDrawerForm({ ...editDrawerForm, value: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block text-[11px] mb-1">Expected PO Value (₹):</label>
                          <input
                            type="number"
                            value={editDrawerForm.expectedPoValue}
                            onChange={(e) => setEditDrawerForm({ ...editDrawerForm, expectedPoValue: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-emerald-400 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-slate-400 block text-[11px] mb-1">Progress Remarks:</label>
                        <textarea
                          rows={2}
                          value={editDrawerForm.remarks}
                          onChange={(e) => setEditDrawerForm({ ...editDrawerForm, remarks: e.target.value })}
                          placeholder="Management notes from Friday meeting..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsEditingInDrawer(false)}
                          className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isSavingDrawer}
                          onClick={handleSaveDrawerUpdate}
                          className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow flex items-center gap-1 disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSavingDrawer ? 'Saving...' : 'Save Status'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Inline PO Received Confirmation Panel */}
            {isPoReceivedPanelOpen && (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-3 print:hidden">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Mark Purchase Order (PO) Received — Remove from Key Quotations List</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPoReceivedPanelOpen(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={poReceivedForm.moveToOrders}
                    onChange={(e) => setPoReceivedForm({ ...poReceivedForm, moveToOrders: e.target.checked })}
                    className="rounded border-slate-600 bg-slate-900 text-emerald-500"
                  />
                  <span>Automatically add this PO to <strong>Customer Order Status (In-Progress Orders)</strong></span>
                </label>

                {poReceivedForm.moveToOrders && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">P.O. Reference No.</label>
                      <input
                        type="text"
                        value={poReceivedForm.poRef}
                        onChange={(e) => setPoReceivedForm({ ...poReceivedForm, poRef: e.target.value })}
                        placeholder="e.g. PO/26-27/0501"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-cyan-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">P.O. Date</label>
                      <input
                        type="date"
                        value={poReceivedForm.poDate}
                        onChange={(e) => setPoReceivedForm({ ...poReceivedForm, poDate: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Sales Rep</label>
                      <select
                        value={poReceivedForm.salesPerson}
                        onChange={(e) => setPoReceivedForm({ ...poReceivedForm, salesPerson: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-blue-300 font-semibold"
                      >
                        {!repOptionsList.some(r => r.toLowerCase() === String(poReceivedForm.salesPerson || '').trim().toLowerCase()) && poReceivedForm.salesPerson && (
                          <option value={poReceivedForm.salesPerson}>{poReceivedForm.salesPerson}</option>
                        )}
                        {repOptionsList.map(repName => (
                          <option key={repName} value={repName}>{repName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Delivery Promised</label>
                      <input
                        type="text"
                        value={poReceivedForm.deliveryDate}
                        onChange={(e) => setPoReceivedForm({ ...poReceivedForm, deliveryDate: e.target.value })}
                        placeholder="e.g. 2026-12-30"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Initial Order Status</label>
                      <select
                        value={poReceivedForm.orderStatus}
                        onChange={(e) => setPoReceivedForm({ ...poReceivedForm, orderStatus: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      >
                        <option value="Under MFG">Under MFG</option>
                        <option value="Under Process">Under Process</option>
                        <option value="Ready">Ready</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPoReceivedPanelOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingDrawer}
                    onClick={handleConfirmPoReceived}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSavingDrawer ? 'Processing...' : 'Confirm PO Received & Remove from Key List'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4 print:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSavingDrawer}
                  onClick={handleDeleteKeylineItem}
                  className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Remove this quotation permanently from the Key Quotations list"
                >
                  <Trash2 className="w-4 h-4 text-rose-400" />
                  <span>Remove from Key List</span>
                </button>
                {!isPoReceivedPanelOpen && (
                  <button
                    type="button"
                    onClick={() => setIsPoReceivedPanelOpen(true)}
                    className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    title="Already received PO? Remove from Key List & add to Customer Orders"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>PO Received ✓</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('keyline-spec-printable-document', `Keyline_Spec_${selectedKeylineItem.quotNo}`)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Spec Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedKeylineItem(null)}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow"
                >
                  Close Inspection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL B: ACTIVE CUSTOMER ORDER & SHOP FLOOR UPDATE / DISPATCH DRAWER */}
      {selectedOrderItem && (() => {
        const renderErpInvoiceFields = (
          formState: any,
          updateForm: (patch: Record<string, any>) => void,
          basicOrderAmt: number,
          isDispatchForm: boolean
        ) => {
          const estGross = Math.round(((basicOrderAmt + (Number(formState.pfCharges) || 0) - (Number(formState.discountAmount) || 0)) * 1.18) * 100) / 100;
          return (
            <div className="p-3 rounded-xl bg-slate-900/90 border border-amber-500/30 space-y-2.5 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-amber-300">
                  🧾 ERP Tax Invoice, Transportation &amp; Payment Ledger (Syncs to Sales Operations)
                </span>
                {isDispatchForm && (
                  <label className="flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.createTaxInvoice)}
                      onChange={(e) => updateForm({ createTaxInvoice: e.target.checked })}
                      className="rounded border-slate-600"
                    />
                    <span>Generate / Link GST Tax Invoice in Sales Operations</span>
                  </label>
                )}
              </div>

              {/* Row A: Tax Invoice No, Date, Challan No */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] text-amber-200 font-semibold mb-1">ERP Tax Invoice No.</label>
                  <input
                    type="text"
                    value={formState.taxInvoiceNumber}
                    onChange={(e) => updateForm({ taxInvoiceNumber: e.target.value })}
                    placeholder="e.g. TI-2627-000104"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Tax Invoice Date</label>
                  <input
                    type="date"
                    value={formState.taxInvoiceDate}
                    onChange={(e) => updateForm({ taxInvoiceDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Delivery Challan No.</label>
                  <input
                    type="text"
                    value={formState.challanNumber}
                    onChange={(e) => updateForm({ challanNumber: e.target.value })}
                    placeholder="e.g. DC/26-27/005"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              {/* Row B: Payment Status, Paid, Balance Due, Payment Terms */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Payment Status</label>
                  <select
                    value={formState.paymentStatus}
                    onChange={(e) => {
                      const st = e.target.value;
                      updateForm({
                        paymentStatus: st,
                        advanceReceived: st === 'PAID' ? estGross : (st === 'UNPAID' ? 0 : formState.advanceReceived),
                        balanceAmount: st === 'PAID' ? 0 : (st === 'UNPAID' ? estGross : Math.max(0, estGross - (Number(formState.advanceReceived) || 0)))
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
                  >
                    <option value="PARTIAL">PARTIAL</option>
                    <option value="PAID">PAID</option>
                    <option value="UNPAID">UNPAID</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-emerald-300 mb-1">Payment Paid (₹)</label>
                  <input
                    type="number"
                    value={formState.advanceReceived}
                    onChange={(e) => {
                      const paid = Math.max(0, Number(e.target.value) || 0);
                      const bal = Math.max(0, Math.round((estGross - paid) * 100) / 100);
                      updateForm({
                        advanceReceived: paid,
                        balanceAmount: bal,
                        paymentStatus: bal <= 0 ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'UNPAID')
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-emerald-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-amber-300 mb-1">Balance Due (₹)</label>
                  <input
                    type="number"
                    value={formState.balanceAmount}
                    onChange={(e) => updateForm({ balanceAmount: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={formState.paymentTerms}
                    onChange={(e) => updateForm({ paymentTerms: e.target.value })}
                    placeholder="50% Adv, 50% PDI"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              {/* Row C: Transport, Transporter ID, Vehicle, LR */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Transporter Name</label>
                  <input
                    type="text"
                    value={formState.transporterName}
                    onChange={(e) => updateForm({ transporterName: e.target.value })}
                    placeholder="VRL / SafeXpress"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Transporter ID / GSTIN</label>
                  <input
                    type="text"
                    value={formState.transporterId}
                    onChange={(e) => updateForm({ transporterId: e.target.value.toUpperCase() })}
                    placeholder="27AABCO1196R1ZT"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Vehicle Number</label>
                  <input
                    type="text"
                    value={formState.vehicleNumber}
                    onChange={(e) => updateForm({ vehicleNumber: e.target.value.toUpperCase() })}
                    placeholder="MH-12-RN-5842"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">LR / Consignment No.</label>
                  <input
                    type="text"
                    value={formState.lrNumber}
                    onChange={(e) => updateForm({ lrNumber: e.target.value })}
                    placeholder="LR-98124"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              {/* Row D: E-Way Bill, E-Way Date, Customer GSTIN, Other Ref */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">E-Way Bill No.</label>
                  <input
                    type="text"
                    value={formState.eWayBillNumber}
                    onChange={(e) => updateForm({ eWayBillNumber: e.target.value })}
                    placeholder="281098451290"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">E-Way Bill Date</label>
                  <input
                    type="date"
                    value={formState.eWayBillDate}
                    onChange={(e) => updateForm({ eWayBillDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Customer GSTIN</label>
                  <input
                    type="text"
                    value={formState.customerGst}
                    onChange={(e) => updateForm({ customerGst: e.target.value.toUpperCase() })}
                    placeholder="27AAGCN8366F1Z4"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">P &amp; F / Discount (₹)</label>
                  <div className="grid grid-cols-2 gap-1">
                    <input
                      type="number"
                      value={formState.pfCharges}
                      onChange={(e) => updateForm({ pfCharges: Math.max(0, Number(e.target.value) || 0) })}
                      title="Packing & Forwarding Charges"
                      placeholder="P&F"
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                    <input
                      type="number"
                      value={formState.discountAmount}
                      onChange={(e) => updateForm({ discountAmount: Math.max(0, Number(e.target.value) || 0) })}
                      title="Total Discount"
                      placeholder="Disc"
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Row E: Billing & Shipping Address + Optional IRN / Ack */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Billing Address (Bill To)</label>
                  <input
                    type="text"
                    value={formState.billingAddress}
                    onChange={(e) => updateForm({ billingAddress: e.target.value })}
                    placeholder="Customer Head Office / Billing Address"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] text-slate-400">Shipping Address (Ship To)</label>
                    <button
                      type="button"
                      onClick={() => updateForm({ shippingAddress: formState.billingAddress })}
                      className="text-[9.5px] text-cyan-400 hover:underline"
                    >
                      Copy Bill To
                    </button>
                  </div>
                  <input
                    type="text"
                    value={formState.shippingAddress}
                    onChange={(e) => updateForm({ shippingAddress: e.target.value })}
                    placeholder="Plant / Delivery Site Address"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">IRN Number (Optional)</label>
                  <input
                    type="text"
                    value={formState.irnNumber}
                    onChange={(e) => updateForm({ irnNumber: e.target.value })}
                    placeholder="GST E-Invoice IRN"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Ack No. / Other Ref</label>
                  <input
                    type="text"
                    value={formState.ackNumber}
                    onChange={(e) => updateForm({ ackNumber: e.target.value })}
                    placeholder="Ack No."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Other References (S/N etc.)</label>
                  <input
                    type="text"
                    value={formState.otherReferences}
                    onChange={(e) => updateForm({ otherReferences: e.target.value })}
                    placeholder="e.g. Gate Pass / Machine S/N"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
            </div>
          );
        };
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-blue-500/30 rounded-2xl shadow-2xl p-6 space-y-5 text-white font-sans max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono text-xs font-bold">
                    {selectedOrderItem.poRef}{selectedOrderItem.poDate ? ` · Dt: ${selectedOrderItem.poDate}` : ''}
                  </span>
                  {selectedOrderItem.salesPerson && (
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-mono text-xs font-semibold">
                      Rep: {selectedOrderItem.salesPerson}
                    </span>
                  )}
                  {selectedOrderItem.projectNo && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono text-xs">
                      Project #{selectedOrderItem.projectNo}
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${selectedOrderItem.status === 'Ready'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                    : selectedOrderItem.status === 'Under MFG'
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      : 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                    }`}>
                    {selectedOrderItem.status}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mt-1.5">{selectedOrderItem.customer}</h3>
                <p className="text-xs text-slate-400">
                  Manufacturing Source: {selectedOrderItem.mfg === 'A' ? 'Aguatech Wagholi Plant (In-House Production)' : (selectedOrderItem.mfg === 'Dingli' ? 'Dingli OEM Platform' : 'Partner Fabrication Unit')}
                </p>
              </div>
              <button onClick={() => setSelectedOrderItem(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isEditingOrderInDrawer ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <span className="text-[10px] text-slate-500 font-mono uppercase">Machinery & Output</span>
                    <div className="text-sm font-bold text-white">{selectedOrderItem.equipment}</div>
                    <div className="text-xs text-slate-400 font-mono">
                      Quantity: {selectedOrderItem.qty} Units
                      {Number(selectedOrderItem.dispatchedQty) > 0 && (
                        <span className="ml-2 text-cyan-300 font-semibold">
                          (Dispatched: {selectedOrderItem.dispatchedQty} • Balance: {Math.max(0, Number(selectedOrderItem.qty) - Number(selectedOrderItem.dispatchedQty))})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <span className="text-[10px] text-slate-500 font-mono uppercase">PO Financials</span>
                    <div className="text-base font-black text-emerald-400 font-mono">
                      ₹{Number(selectedOrderItem.poAmount).toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-cyan-300 font-mono">
                      Unit Price: ₹{(Number(selectedOrderItem.unitPrice) || Math.round((Number(selectedOrderItem.poAmount) || 0) / Math.max(1, Number(selectedOrderItem.qty) || 1))).toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-slate-400">Committed Delivery: {selectedOrderItem.deliveryDate || 'As Per Schedule'}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                  <span className="text-xs font-semibold text-slate-400">Shop Floor Progress & Remarks:</span>
                  <p className="text-xs text-slate-200">
                    {selectedOrderItem.remarks || 'Production progressing in Wagholi shop floor inline with committed delivery schedule.'}
                  </p>
                </div>

                {Array.isArray(selectedOrderItem.partialDispatches) && selectedOrderItem.partialDispatches.length > 0 && (
                  <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-2">
                    <span className="text-xs font-bold text-cyan-300">Partly Dispatched History ({selectedOrderItem.partialDispatches.length} lot{selectedOrderItem.partialDispatches.length > 1 ? 's' : ''}):</span>
                    <div className="space-y-1.5 text-[11px]">
                      {selectedOrderItem.partialDispatches.map((lot: any, i: number) => (
                        <div key={i} className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 px-3 py-1.5 rounded-lg border border-slate-800">
                          <span className="font-mono text-cyan-300 font-semibold">{lot.date} · {lot.qty} Unit(s)</span>
                          {lot.ref && <span className="font-mono text-slate-300">Ref: {lot.ref}</span>}
                          {lot.remarks && <span className="text-slate-400 truncate max-w-[260px]">{lot.remarks}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950/90 border border-blue-500/30 space-y-3 text-xs">
                <div className="text-xs font-bold text-blue-300 flex items-center justify-between">
                  <span>Update Order Progress & Schedule</span>
                  <button
                    type="button"
                    onClick={() => setIsEditingOrderInDrawer(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Customer Name</label>
                    <input
                      type="text"
                      value={editOrderForm.customer}
                      onChange={(e) => setEditOrderForm({ ...editOrderForm, customer: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Order Status</label>
                    <select
                      value={editOrderForm.status}
                      onChange={(e) => setEditOrderForm({ ...editOrderForm, status: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold"
                    >
                      <option value="Under MFG">Under MFG</option>
                      <option value="Under Process">Under Process</option>
                      <option value="Under PDI">Under PDI</option>
                      <option value="Ready">Ready</option>
                      <option value="Partly Dispatched">Partly Dispatched</option>
                      <option value="Hold / Client Site Pending">Hold / Client Site Pending</option>
                      <option value="Material Dispatched">Material Dispatched (Close Order)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">P.O. Ref No.</label>
                    <input
                      type="text"
                      value={editOrderForm.poRef}
                      onChange={(e) => setEditOrderForm({ ...editOrderForm, poRef: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">P.O. Date</label>
                    <input
                      type="date"
                      value={editOrderForm.poDate}
                      onChange={(e) => setEditOrderForm({ ...editOrderForm, poDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Project No.</label>
                    <input
                      type="text"
                      value={editOrderForm.projectNo}
                      onChange={(e) => setEditOrderForm({ ...editOrderForm, projectNo: e.target.value })}
                      placeholder="e.g. AEPL/26-27/0095"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-purple-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Sales Rep</label>
                    <select
                      value={editOrderForm.salesPerson}
                      onChange={(e) => setEditOrderForm({ ...editOrderForm, salesPerson: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-blue-300 font-semibold"
                    >
                      {!repOptionsList.some(r => r.toLowerCase() === String(editOrderForm.salesPerson || '').trim().toLowerCase()) && editOrderForm.salesPerson && (
                        <option value={editOrderForm.salesPerson}>{editOrderForm.salesPerson}</option>
                      )}
                      {repOptionsList.map(repName => (
                        <option key={repName} value={repName}>{repName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Delivery Promised</label>
                      <input
                        type="text"
                        value={editOrderForm.deliveryDate}
                        onChange={(e) => setEditOrderForm({ ...editOrderForm, deliveryDate: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>
                    {(ordersViewMode === 'DISPATCHED' || Boolean(selectedOrderItem?.dispatchedAt)) && (
                      <div>
                        <label className="block text-[11px] text-emerald-300 mb-1">Dispatched On</label>
                        <input
                          type="date"
                          value={editOrderForm.dispatchedAt}
                          onChange={(e) => setEditOrderForm({ ...editOrderForm, dispatchedAt: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-300 font-mono"
                        />
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">MFG</label>
                      <select
                        value={editOrderForm.mfg}
                        onChange={(e) => setEditOrderForm({ ...editOrderForm, mfg: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                      >
                        <option value="A">A</option>
                        <option value="F">F</option>
                        <option value="Dingli">Dingli</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={editOrderForm.qty}
                        onChange={(e) => {
                          const q = Math.max(1, Number(e.target.value) || 1);
                          setEditOrderForm({
                            ...editOrderForm,
                            qty: q,
                            poAmount: editOrderForm.unitPrice > 0 ? Math.round(editOrderForm.unitPrice * q) : editOrderForm.poAmount
                          });
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Unit (₹)</label>
                      <input
                        type="number"
                        value={editOrderForm.unitPrice}
                        onChange={(e) => {
                          const u = Number(e.target.value) || 0;
                          setEditOrderForm({
                            ...editOrderForm,
                            unitPrice: u,
                            poAmount: Math.round(u * Math.max(1, editOrderForm.qty))
                          });
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">PO Amt (₹)</label>
                      <input
                        type="number"
                        value={editOrderForm.poAmount}
                        onChange={(e) => setEditOrderForm({ ...editOrderForm, poAmount: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-400 font-mono"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Equipment Description</label>
                  <input
                    type="text"
                    value={editOrderForm.equipment}
                    onChange={(e) => setEditOrderForm({ ...editOrderForm, equipment: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Shop Floor Progress Remarks</label>
                  <textarea
                    rows={2}
                    value={editOrderForm.remarks}
                    onChange={(e) => setEditOrderForm({ ...editOrderForm, remarks: e.target.value })}
                    placeholder="Fabrication, PDI, readiness, or dispatch notes..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                {renderErpInvoiceFields(
                  editOrderForm,
                  (patch) => setEditOrderForm((prev) => ({ ...prev, ...patch })),
                  Number(editOrderForm.poAmount) || 0,
                  false
                )}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditingOrderInDrawer(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingOrder}
                    onClick={handleSaveOrderUpdate}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5 shadow disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSavingOrder ? 'Saving...' : 'Save Order Changes'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Inline Material Dispatched (Full or Partly Dispatched) Panel */}
            {isDispatchPanelOpen && (() => {
              const totalOrdQty = Math.max(1, Number(selectedOrderItem.qty) || 1);
              const prevDisp = Math.max(0, Number(selectedOrderItem.dispatchedQty) || 0);
              const balanceBeforeLot = Math.max(0, totalOrdQty - prevDisp);
              const isPartialMode = dispatchOrderForm.dispatchMode === 'PARTIAL';
              const projectedRemaining = isPartialMode
                ? Math.max(0, balanceBeforeLot - (Number(dispatchOrderForm.dispatchQty) || 0))
                : 0;
              return (
              <div className={`p-4 rounded-xl border space-y-3 text-xs ${
                isPartialMode ? 'bg-cyan-950/25 border-cyan-500/40' : 'bg-emerald-950/30 border-emerald-500/40'
              }`}>
                <div className="flex items-center justify-between">
                  <div className={`font-bold flex items-center gap-1.5 ${isPartialMode ? 'text-cyan-300' : 'text-emerald-300'}`}>
                    <Truck className="w-4 h-4" />
                    <span>{isPartialMode ? 'Partly Order Dispatch — Keep Pending Quantity Active' : 'Full Material Dispatched — Close Order from Active List'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDispatchPanelOpen(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Mode Switcher: Partly Dispatched vs Full Close */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDispatchOrderForm({ ...dispatchOrderForm, dispatchMode: 'PARTIAL' })}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs transition ${
                      isPartialMode
                        ? 'bg-cyan-600 text-white border-cyan-400 shadow'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-cyan-500/50'
                    }`}
                  >
                    📦 Partly Dispatched (Partial Lot)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchOrderForm({ ...dispatchOrderForm, dispatchMode: 'FULL' })}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs transition ${
                      !isPartialMode
                        ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-emerald-500/50'
                    }`}
                  >
                    🚚 Full Dispatched &amp; Close Order
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {isPartialMode && (
                    <div>
                      <label className="block text-[10px] text-cyan-300 font-semibold mb-1">
                        Qty Dispatched Now (Pending: {balanceBeforeLot})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, balanceBeforeLot)}
                        value={dispatchOrderForm.dispatchQty}
                        onChange={(e) => setDispatchOrderForm({ ...dispatchOrderForm, dispatchQty: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/40 text-white font-mono font-bold"
                      />
                      <div className="text-[10px] text-slate-400 mt-1">
                        Balance after lot: <span className="text-amber-300 font-bold">{projectedRemaining}</span> / {totalOrdQty} units
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Dispatch Date</label>
                    <input
                      type="date"
                      value={dispatchOrderForm.dispatchDate}
                      onChange={(e) => setDispatchOrderForm({ ...dispatchOrderForm, dispatchDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div className={isPartialMode ? '' : 'sm:col-span-2'}>
                    <label className="block text-[10px] text-slate-400 mb-1">Dispatch Remarks</label>
                    <input
                      type="text"
                      value={dispatchOrderForm.dispatchRemarks}
                      onChange={(e) => setDispatchOrderForm({ ...dispatchOrderForm, dispatchRemarks: e.target.value })}
                      placeholder="e.g. Lot 1 dispatched cleanly, PDI OK"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>
                {renderErpInvoiceFields(
                  dispatchOrderForm,
                  (patch) => setDispatchOrderForm((prev) => ({ ...prev, ...patch })),
                  Number(selectedOrderItem.poAmount) || 0,
                  true
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDispatchPanelOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingOrder}
                    onClick={handleConfirmOrderDispatched}
                    className={`px-4 py-1.5 rounded-lg text-white font-bold flex items-center gap-1.5 shadow disabled:opacity-50 ${
                      isPartialMode ? 'bg-cyan-600 hover:bg-cyan-500' : 'bg-emerald-600 hover:bg-emerald-500'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>
                      {isSavingOrder
                        ? 'Saving...'
                        : isPartialMode
                          ? (projectedRemaining <= 0 ? 'Dispatch Final Lot & Close Order' : `Record Partly Dispatched (${dispatchOrderForm.dispatchQty} Units)`)
                          : 'Confirm Dispatched & Close Order'}
                    </span>
                  </button>
                </div>
              </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2">
                {!isEditingOrderInDrawer && (
                  <button
                    type="button"
                    onClick={() => setIsEditingOrderInDrawer(true)}
                    className="px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{ordersViewMode === 'DISPATCHED' || selectedOrderItem?.dispatchedAt ? 'Edit / Correct Order' : 'Update Order'}</span>
                  </button>
                )}
                {!isDispatchPanelOpen && ordersViewMode !== 'DISPATCHED' && !selectedOrderItem?.dispatchedAt && (
                  <button
                    type="button"
                    onClick={() => setIsDispatchPanelOpen(true)}
                    className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Dispatched / Partly Dispatched</span>
                  </button>
                )}
                {(ordersViewMode === 'DISPATCHED' || Boolean(selectedOrderItem?.dispatchedAt)) && (
                  <button
                    type="button"
                    onClick={() => {
                      const item = selectedOrderItem;
                      setSelectedOrderItem(null);
                      handleReopenDispatchedOrder(item);
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reopen to Active</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderItem(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* MODAL C: ADD NEW PROPOSAL / OPPORTUNITY MODAL (FRIDAY MANAGEMENT MEETING) */}
      {isAddOppModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-slate-900 border border-purple-500/30 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-purple-400" />
                  <span>Add New Opportunity to Friday Review</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Record an active proposal, offline inquiry, or verbal prospect for weekly review
                </p>
              </div>
              <button onClick={() => setIsAddOppModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOpportunity} className="space-y-3.5 text-xs">
              {/* Quick Select from Live FlowERP Quotations */}
              <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-purple-400" />
                    <span>⚡ Quick Select Live FlowERP Quotation:</span>
                  </label>
                  {selectedExistingQuoteId && (
                    <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Linked: {newOppForm.quotationNumber}
                    </span>
                  )}
                </div>
                <select
                  value={selectedExistingQuoteId}
                  onChange={(e) => handleSelectExistingQuotation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-purple-500/40 text-white text-xs focus:outline-none focus:border-purple-400"
                >
                  <option value="">-- Choose Live FlowERP Quotation to Auto-Fill Everything --</option>
                  {availableQuotations.map(q => (
                    <option key={q.id} value={q.id}>
                      {q.quotationNumber} • {q.customerCompany || q.customerName} (₹{Math.round(q.subTotal || q.grandTotal).toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400">
                  Selecting a live CPQ quotation automatically pulls Customer, Model, Technical Scope, and Rate. You only need to verify Expected PO Date and Value!
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Customer / Company *</label>
                  <input
                    type="text"
                    required
                    value={newOppForm.customerName}
                    onChange={(e) => setNewOppForm({ ...newOppForm, customerName: e.target.value })}
                    placeholder="e.g. Asian Paints, Tata Motors"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Sales Engineer Rep</label>
                  <select
                    value={newOppForm.salesPerson}
                    onChange={(e) => setNewOppForm({ ...newOppForm, salesPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  >
                    {salesTeam && salesTeam.length > 0 ? (
                      salesTeam.map(u => (
                        <option key={u.id} value={u.name.trim()}>{u.name.trim()} ({u.designation || u.role})</option>
                      ))
                    ) : (
                      <>
                        <option value="YOGESH PATIL">Yogesh Patil (Manager Sales & AfterSales)</option>
                        <option value="PRATIKSHA CHAFE">Pratiksha Chafe (Sales Engineer)</option>
                        <option value="YOGIRAJ BURASE">Yogiraj Burase (Senior Sales Engineer)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Location / City</label>
                  <input
                    type="text"
                    value={newOppForm.location}
                    onChange={(e) => setNewOppForm({ ...newOppForm, location: e.target.value })}
                    placeholder="e.g. Pune, Chakan, Dahej"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">State</label>
                  <input
                    type="text"
                    value={newOppForm.state}
                    onChange={(e) => setNewOppForm({ ...newOppForm, state: e.target.value })}
                    placeholder="e.g. Maharashtra, Karnataka"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="text-slate-300 font-semibold block mb-1">Equipment / Product *</label>
                  <input
                    type="text"
                    required
                    value={newOppForm.product}
                    onChange={(e) => setNewOppForm({ ...newOppForm, product: e.target.value })}
                    placeholder="e.g. Goods Lift 2000kg, Electric Stacker"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={newOppForm.qty}
                    onChange={(e) => {
                      const qty = Number(e.target.value) || 1;
                      const val = qty * (newOppForm.rate || 0);
                      setNewOppForm({ ...newOppForm, qty, value: val, expectedPoValue: val });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Total Quoted Value (₹)</label>
                  <input
                    type="number"
                    value={newOppForm.value}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setNewOppForm({ ...newOppForm, value: val, expectedPoValue: val });
                    }}
                    placeholder="Total proposal value"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Expected PO (₹)</label>
                  <input
                    type="number"
                    value={newOppForm.expectedPoValue}
                    onChange={(e) => setNewOppForm({ ...newOppForm, expectedPoValue: Number(e.target.value) || 0 })}
                    placeholder="Anticipated PO amount"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Contact Person & Phone</label>
                  <input
                    type="text"
                    value={newOppForm.contactPerson}
                    onChange={(e) => setNewOppForm({ ...newOppForm, contactPerson: e.target.value })}
                    placeholder="Contact person name"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white mb-2"
                  />
                  <input
                    type="text"
                    value={newOppForm.contactNo}
                    onChange={(e) => setNewOppForm({ ...newOppForm, contactNo: e.target.value })}
                    placeholder="Phone number"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Status & Timeline</label>
                  <select
                    value={newOppForm.statusCurrent}
                    onChange={(e) => setNewOppForm({ ...newOppForm, statusCurrent: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white mb-2"
                  >
                    <option value="Under Discussion">Under Discussion</option>
                    <option value="Final Price Submitted">Final Price Submitted</option>
                    <option value="Under Process">Under Process</option>
                    <option value="Site under process">Site under process</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Hold - Project Deferred">Hold - Project Deferred</option>
                    <option value="Closed - Order Lost">Closed - Order Lost</option>
                    <option value="Closed by Customer">Closed by Customer</option>
                  </select>
                  <input
                    type="text"
                    value={newOppForm.poExpectedBy}
                    onChange={(e) => setNewOppForm({ ...newOppForm, poExpectedBy: e.target.value })}
                    placeholder={`Expected by (e.g. ${computeDefaultExpectedPoDate()})`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Remarks & Notes</label>
                <textarea
                  rows={2}
                  value={newOppForm.remarks}
                  onChange={(e) => setNewOppForm({ ...newOppForm, remarks: e.target.value })}
                  placeholder="Review discussion remarks, client feedback, site status..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOppModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingOpportunity}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingOpportunity ? 'Adding...' : 'Add to Friday Pipeline'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL D: ADD NEW CUSTOMER ORDER MODAL */}
      {isAddOrderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-slate-900 border border-blue-500/30 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Boxes className="w-5 h-5 text-blue-400" />
                  <span>Add Confirmed Customer Order (In-Progress List)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Track a new Purchase Order / LOI in Weekly Manufacturing & Delivery Review
                </p>
              </div>
              <button onClick={() => setIsAddOrderModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={newOrderForm.customer}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, customer: e.target.value })}
                    placeholder="e.g. Yanvior, Haldiram, Kalyani"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">P.O. Ref *</label>
                  <input
                    type="text"
                    required
                    value={newOrderForm.poRef}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, poRef: e.target.value })}
                    placeholder="e.g. PO/26-27/0510 or LOI"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">P.O. Date</label>
                  <input
                    type="date"
                    value={newOrderForm.poDate}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, poDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Sales Rep</label>
                  <select
                    value={newOrderForm.salesPerson}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, salesPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-blue-300 font-semibold"
                  >
                    {!repOptionsList.some(r => r.toLowerCase() === String(newOrderForm.salesPerson || '').trim().toLowerCase()) && newOrderForm.salesPerson && (
                      <option value={newOrderForm.salesPerson}>{newOrderForm.salesPerson}</option>
                    )}
                    {repOptionsList.map(repName => (
                      <option key={repName} value={repName}>{repName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Project No.</label>
                  <input
                    type="text"
                    value={newOrderForm.projectNo}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, projectNo: e.target.value })}
                    placeholder="e.g. AEPL/26-27/0135"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-purple-300 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={newOrderForm.qty}
                    onChange={(e) => {
                      const q = Math.max(1, Number(e.target.value) || 1);
                      setNewOrderForm({
                        ...newOrderForm,
                        qty: q,
                        poAmount: newOrderForm.unitPrice > 0 ? Math.round(newOrderForm.unitPrice * q) : newOrderForm.poAmount
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Unit Price (₹)</label>
                  <input
                    type="number"
                    value={newOrderForm.unitPrice}
                    onChange={(e) => {
                      const u = Number(e.target.value) || 0;
                      setNewOrderForm({
                        ...newOrderForm,
                        unitPrice: u,
                        poAmount: Math.round(u * Math.max(1, newOrderForm.qty))
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">PO Amount (₹)</label>
                  <input
                    type="number"
                    value={newOrderForm.poAmount}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, poAmount: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Equipment Description *</label>
                <input
                  type="text"
                  required
                  value={newOrderForm.equipment}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, equipment: e.target.value })}
                  placeholder="e.g. Electric Stacker 1.5 Ton, Goods Lift"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Delivery Promised</label>
                  <input
                    type="text"
                    value={newOrderForm.deliveryDate}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, deliveryDate: e.target.value })}
                    placeholder="e.g. 2026-12-28"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">MFG Unit</label>
                  <select
                    value={newOrderForm.mfg}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, mfg: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  >
                    <option value="A">A (Aguatech)</option>
                    <option value="F">F (Fabrication)</option>
                    <option value="Dingli">Dingli</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Status</label>
                  <select
                    value={newOrderForm.status}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="Under MFG">Under MFG</option>
                    <option value="Under Process">Under Process</option>
                    <option value="Under PDI">Under PDI</option>
                    <option value="Ready">Ready</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Shop Floor Remarks</label>
                <textarea
                  rows={2}
                  value={newOrderForm.remarks}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, remarks: e.target.value })}
                  placeholder="Material, fabrication, or customer site readiness notes..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOrderModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingOrder}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingOrder ? 'Adding...' : 'Add Customer Order'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. SALES & LEAD FUNNEL REPORT */}
      {activeTab === 'sales' && salesFunnel && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => openDrilldown('all_leads', '', 'Total Inquiries Captured', 'Complete historical marketplace inquiry pool')}
              className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1 cursor-pointer hover:border-blue-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-blue-500/10"
              title="Click to view all captured leads and inquiry records"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold group-hover:text-blue-300 transition-colors">Total Inquiries Captured</span>
                <ExternalLink className="w-3 h-3 text-blue-400 opacity-60 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-2xl font-black text-white group-hover:text-blue-300 transition-colors">{salesFunnel.totalLeads}</div>
              <div className="text-xs text-blue-400 font-mono">
                {salesFunnel.indiamartCount} IndiaMART • {salesFunnel.tradeindiaCount} TradeIndia
              </div>
            </div>

            <div
              onClick={() => setActiveTab('keyline')}
              className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1 cursor-pointer hover:border-purple-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-purple-500/10"
              title="Click to inspect all active proposals in Keyline & Management Review"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold group-hover:text-purple-300 transition-colors">Proposals Generated</span>
                <ExternalLink className="w-3 h-3 text-purple-400 opacity-60 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-2xl font-black text-purple-400 group-hover:text-purple-300 transition-colors">{salesFunnel.totalQuotes} Quotes</div>
              <div className="text-xs text-slate-400 font-mono">
                Total Value: ₹{(salesFunnel.totalQuotesValue / 100000).toFixed(2)} Lakhs
              </div>
            </div>

            <div
              onClick={() => setActiveTab('keyline')}
              className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1 cursor-pointer hover:border-emerald-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-emerald-500/10"
              title="Click to view accepted quotations and conversion pipeline"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold group-hover:text-emerald-300 transition-colors">Quotation Win Rate</span>
                <ExternalLink className="w-3 h-3 text-emerald-400 opacity-60 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-2xl font-black text-emerald-400 group-hover:text-emerald-300 transition-colors">{salesFunnel.winRate}%</div>
              <div className="text-xs text-emerald-500 font-mono">
                {salesFunnel.acceptedQuotesCount} Accepted Orders
              </div>
            </div>

            <div
              onClick={() => { setActiveTab('keyline'); setKeylineSubTab('ORDERS'); }}
              className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1 cursor-pointer hover:border-cyan-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-cyan-500/10"
              title="Click to view active confirmed customer orders"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold group-hover:text-cyan-300 transition-colors">Confirmed Sales Orders</span>
                <ExternalLink className="w-3 h-3 text-cyan-400 opacity-60 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-2xl font-black text-cyan-400 group-hover:text-cyan-300 transition-colors">₹{(salesFunnel.confirmedOrdersValue / 100000).toFixed(2)} L</div>
              <div className="text-xs text-slate-400 font-mono">
                {salesFunnel.confirmedOrdersCount} Active Machine Orders
              </div>
            </div>
          </div>

          {/* Visual Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
              <h3 className="font-bold text-base text-white">Lead Generation Channel Performance</h3>
              <div className="space-y-3 text-xs">
                <div
                  onClick={() => openDrilldown('source', 'INDIAMART', 'IndiaMART BuyLeads Intelligence', `${salesFunnel.indiamartCount} verified marketplace inquiries`)}
                  className="p-2.5 rounded-xl hover:bg-slate-900/80 cursor-pointer border border-transparent hover:border-blue-500/30 transition-all group"
                  title="Click to view and inspect all IndiaMART inquiries"
                >
                  <div className="flex justify-between mb-1 font-semibold text-slate-300">
                    <span className="group-hover:text-blue-300 flex items-center gap-1.5 transition-colors">
                      <span>IndiaMART BuyLeads</span>
                      <ExternalLink className="w-3 h-3 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                    <span className="font-mono text-blue-400">{salesFunnel.indiamartCount} Leads</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full group-hover:brightness-125 transition-all" style={{ width: '60%' }} />
                  </div>
                </div>

                <div
                  onClick={() => openDrilldown('source', 'TRADEINDIA', 'TradeIndia Verified Inquiries', `${salesFunnel.tradeindiaCount} verified trade inquiries`)}
                  className="p-2.5 rounded-xl hover:bg-slate-900/80 cursor-pointer border border-transparent hover:border-amber-500/30 transition-all group"
                  title="Click to view and inspect all TradeIndia inquiries"
                >
                  <div className="flex justify-between mb-1 font-semibold text-slate-300">
                    <span className="group-hover:text-amber-300 flex items-center gap-1.5 transition-colors">
                      <span>TradeIndia Verified Inquiries</span>
                      <ExternalLink className="w-3 h-3 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                    <span className="font-mono text-amber-400">{salesFunnel.tradeindiaCount} Leads</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full group-hover:brightness-125 transition-all" style={{ width: '30%' }} />
                  </div>
                </div>

                <div
                  onClick={() => openDrilldown('source', 'DIRECT', 'Direct Website & WhatsApp Leads', `${salesFunnel.directCount} direct high-intent inquiries`)}
                  className="p-2.5 rounded-xl hover:bg-slate-900/80 cursor-pointer border border-transparent hover:border-emerald-500/30 transition-all group"
                  title="Click to view and inspect direct inbound inquiries"
                >
                  <div className="flex justify-between mb-1 font-semibold text-slate-300">
                    <span className="group-hover:text-emerald-300 flex items-center gap-1.5 transition-colors">
                      <span>Direct Website & WhatsApp</span>
                      <ExternalLink className="w-3 h-3 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                    <span className="font-mono text-emerald-400">{salesFunnel.directCount} Leads</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full group-hover:brightness-125 transition-all" style={{ width: '10%' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
              <h3 className="font-bold text-base text-white">Sales Conversion Velocity</h3>
              <div className="space-y-3 text-xs text-slate-300">
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between">
                  <span>Speed-to-Lead Response:</span>
                  <span className="font-bold text-emerald-400">&lt; 45 Seconds</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between">
                  <span>Average Time from Quote to Confirmed PO:</span>
                  <span className="font-bold text-cyan-400">4.2 Days</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between">
                  <span>Average Machine Order Ticket Size:</span>
                  <span className="font-bold text-purple-400">₹3,18,600 (Incl. GST)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 0. PRODUCT & REGIONAL DEMAND INTELLIGENCE (1-YEAR / HISTORICAL PORTFOLIO) */}
      {/* DINGLI AWP DEALERSHIP EXPECTED PO PIPELINE */}
      {activeTab === 'dingli' && (
        <DingliPipelineView salesTeam={salesTeam} />
      )}

      {activeTab === 'demand' && demandData && (
        <div className="space-y-6 animate-fade-in">
          {/* Top KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => openDrilldown('all_leads', '', 'All Inquiries Analysis', 'All 5,722 marketplace leads & direct inquiries')}
              className="glass-panel rounded-2xl p-5 border border-cyan-500/20 bg-slate-900/60 space-y-1 cursor-pointer hover:border-cyan-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-cyan-500/20"
              title="Click to view and analyze all historical inquiry records"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-cyan-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Boxes className="w-3.5 h-3.5" /> Total Inquiries Analyzed
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 opacity-80 group-hover:opacity-100 flex items-center gap-1 font-mono">
                  <span>Drill Down</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="text-2xl font-black text-white group-hover:text-cyan-300 transition-colors">{demandData.totalLeads} Records</div>
              <div className="text-xs text-slate-400 font-mono">
                Historical Marketplace Leads · Click to inspect
              </div>
            </div>

            <div
              onClick={() => {
                const topCat = Object.entries(demandData.categoryCounts || {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'Scissor Lifts & Work Platforms';
                openDrilldown('category', topCat, `Category Intelligence: ${topCat}`, 'Highest inbound customer inquiry demand');
              }}
              className="glass-panel rounded-2xl p-5 border border-blue-500/20 bg-slate-900/60 space-y-1 cursor-pointer hover:border-blue-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-blue-500/20"
              title="Click to view and analyze all leads for top machinery segment"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-blue-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> Top Machinery Segment
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/30 opacity-80 group-hover:opacity-100 flex items-center gap-1 font-mono">
                  <span>Drill Down</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="text-2xl font-black text-blue-400 group-hover:text-blue-300 transition-colors">
                {Object.entries(demandData.categoryCounts || {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'Scissor Lifts'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Highest Inbound Buying Intent · Click to inspect
              </div>
            </div>

            <div
              onClick={() => {
                const topSt = demandData.topStates?.[0]?.state || 'Maharashtra';
                openDrilldown('state', topSt, `State Inquiries: ${topSt}`, `${demandData.topStates?.[0]?.percentage || 0}% of total inquiries`);
              }}
              className="glass-panel rounded-2xl p-5 border border-emerald-500/20 bg-slate-900/60 space-y-1 cursor-pointer hover:border-emerald-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-emerald-500/20"
              title="Click to view inquiries from primary industrial state"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Primary Industrial State
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 opacity-80 group-hover:opacity-100 flex items-center gap-1 font-mono">
                  <span>Drill Down</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="text-2xl font-black text-emerald-400 group-hover:text-emerald-300 transition-colors">
                {demandData.topStates?.[0]?.state || 'Maharashtra'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                {demandData.topStates?.[0]?.percentage || 0}% of Total Inquiries · Click to inspect
              </div>
            </div>

            <div
              onClick={() => openDrilldown('requirement', 'Business Use', 'Buyer Portfolio Intent: Direct End-User', 'Business & Industrial Procurement inquiries')}
              className="glass-panel rounded-2xl p-5 border border-purple-500/20 bg-slate-900/60 space-y-1 cursor-pointer hover:border-purple-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-purple-500/20"
              title="Click to view inquiries by business requirement intent"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-purple-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Buyer Portfolio Intent
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 opacity-80 group-hover:opacity-100 flex items-center gap-1 font-mono">
                  <span>Drill Down</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="text-2xl font-black text-purple-400 group-hover:text-purple-300 transition-colors">
                {demandData.requirementTypeCounts?.['Business Use'] ? 'Direct End-User' : 'Commercial'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Business & Industrial Procurement · Click to inspect
              </div>
            </div>
          </div>

          {/* Machinery Category Distribution Cards */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  Machinery Category Demand Distribution
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Breakdown of customer requirements across Aguatech product lines · Click any card for detailed inquiry records
                </p>
              </div>
              <span className="text-xs font-mono text-cyan-400 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20">
                {demandData.totalLeads} Total Inquiries
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              {Object.entries(demandData.categoryCounts || {}).map(([category, count]: any) => {
                const pct = demandData.totalLeads > 0 ? Math.round((count / demandData.totalLeads) * 100) : 0;
                return (
                  <div
                    key={category}
                    onClick={() => openDrilldown('category', category, `Category Intelligence: ${category}`, `${count} Inquiries (${pct}% of demand)`)}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 cursor-pointer hover:border-cyan-400 hover:bg-slate-900/90 hover:scale-[1.02] transition-all group shadow-sm hover:shadow-cyan-500/20"
                    title={`Click to analyze all ${count} inquiries for ${category}`}
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-300 group-hover:text-white transition-colors flex items-center gap-1.5">
                        <span>{category}</span>
                        <ExternalLink className="w-3 h-3 text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                      <span className="font-mono text-cyan-400 font-bold">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all group-hover:brightness-125"
                        style={{ width: `${Math.max(pct, 5)}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 group-hover:text-cyan-400/80 font-mono text-right transition-colors">
                      Click for detail analysis →
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Two-Column Deep Intelligence: Top Products vs Regional Clustering */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Top Inquired Machinery Ranking */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-400" />
                  Top Inquired Equipment Ranking
                </h3>
                <span className="text-[11px] text-slate-400">Ranked by Lead Volume · Click line to view</span>
              </div>

              <div className="space-y-3">
                {demandData.topProducts?.map((p: any, idx: number) => (
                  <div
                    key={idx}
                    onClick={() => openDrilldown('product', p.name, `Equipment Inquiries: ${p.name}`, `${p.count} Inquiries (${p.percentage}%)`)}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-3 text-xs cursor-pointer hover:border-blue-400 hover:bg-slate-900/90 hover:scale-[1.01] transition-all group shadow-sm"
                    title={`Click to analyze ${p.count} inquiries for ${p.name}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-slate-800 group-hover:bg-blue-600 text-slate-400 group-hover:text-white font-bold text-[10px] flex items-center justify-center shrink-0 transition-colors">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-white group-hover:text-blue-300 truncate transition-colors">{p.name}</span>
                      <ExternalLink className="w-3 h-3 text-blue-400 opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" />
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono">
                      <span className="text-cyan-300 font-bold">{p.count} Inquiries</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:bg-blue-500/20 transition-colors">
                        {p.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Area-Wise & Cluster Demand */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-5">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  Area-Wise & Geographic Demand Clustering
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  State and industrial hub breakdown to target regional sales and distribution · Click any state or city
                </p>
              </div>

              {/* State Bars */}
              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Top Demand States</span>
                {demandData.topStates?.map((s: any, idx: number) => (
                  <div
                    key={idx}
                    onClick={() => openDrilldown('state', s.state, `State Market Demand: ${s.state}`, `${s.count} Leads (${s.percentage}%)`)}
                    className="space-y-1 text-xs cursor-pointer p-2 rounded-lg hover:bg-slate-900/80 border border-transparent hover:border-emerald-500/30 transition-all group"
                    title={`Click to analyze all ${s.count} inquiries in ${s.state}`}
                  >
                    <div className="flex justify-between text-slate-300">
                      <span className="font-medium group-hover:text-emerald-300 flex items-center gap-1.5 transition-colors">
                        <span>{s.state}</span>
                        <ExternalLink className="w-2.5 h-2.5 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                      <span className="font-mono text-emerald-400 font-bold">{s.count} Leads ({s.percentage}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full group-hover:brightness-125 transition-all"
                        style={{ width: `${Math.max(s.percentage, 4)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* City Clusters Chips */}
              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Key Inquiring Cities / Industrial Zones</span>
                <div className="flex flex-wrap gap-2">
                  {demandData.topCities?.map((c: any, idx: number) => (
                    <span
                      key={idx}
                      onClick={() => openDrilldown('city', c.city, `City Market Inquiries: ${c.city}`, `${c.count} local industrial leads`)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer hover:border-emerald-400 hover:text-white hover:bg-slate-850 hover:scale-105 transition-all shadow-sm group"
                      title={`Click to view all ${c.count} inquiries from ${c.city}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 group-hover:animate-ping" />
                      <strong>{c.city}</strong>
                      <span className="text-slate-500 group-hover:text-emerald-300 text-[10px] font-mono">({c.count})</span>
                      <ExternalLink className="w-2.5 h-2.5 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ACCOUNTS RECEIVABLE / DEBTORS AGING */}
      {activeTab === 'debtors' && receivables && (
        <div className="space-y-6">
          {/* Aging Buckets Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div
              onClick={() => setSelectedDebtorsBucket(selectedDebtorsBucket === '0_30' ? 'ALL' : '0_30')}
              className={`p-4 rounded-2xl bg-emerald-500/10 border cursor-pointer hover:scale-[1.02] transition-all space-y-1 ${selectedDebtorsBucket === '0_30' ? 'border-emerald-400 ring-2 ring-emerald-400 bg-emerald-950/40 shadow-lg shadow-emerald-500/20' : 'border-emerald-500/20 hover:border-emerald-400/60'
                }`}
              title="Click to filter table by 0 - 30 days"
            >
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold uppercase">0 - 30 Days (Current)</span>
                {selectedDebtorsBucket === '0_30' && <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500 text-black font-bold">Active</span>}
              </div>
              <div className="text-xl font-black text-emerald-400">₹{receivables.bucket0_30.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-emerald-500">Normal credit cycle · Click to filter</span>
            </div>

            <div
              onClick={() => setSelectedDebtorsBucket(selectedDebtorsBucket === '31_60' ? 'ALL' : '31_60')}
              className={`p-4 rounded-2xl bg-amber-500/10 border cursor-pointer hover:scale-[1.02] transition-all space-y-1 ${selectedDebtorsBucket === '31_60' ? 'border-amber-400 ring-2 ring-amber-400 bg-amber-950/40 shadow-lg shadow-amber-500/20' : 'border-amber-500/20 hover:border-amber-400/60'
                }`}
              title="Click to filter table by 31 - 60 days"
            >
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold uppercase">31 - 60 Days (Follow-up)</span>
                {selectedDebtorsBucket === '31_60' && <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500 text-black font-bold">Active</span>}
              </div>
              <div className="text-xl font-black text-amber-400">₹{receivables.bucket31_60.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-amber-500">Due for payment reminder · Click to filter</span>
            </div>

            <div
              onClick={() => setSelectedDebtorsBucket(selectedDebtorsBucket === '61_90' ? 'ALL' : '61_90')}
              className={`p-4 rounded-2xl bg-orange-500/10 border cursor-pointer hover:scale-[1.02] transition-all space-y-1 ${selectedDebtorsBucket === '61_90' ? 'border-orange-400 ring-2 ring-orange-400 bg-orange-950/40 shadow-lg shadow-orange-500/20' : 'border-orange-500/20 hover:border-orange-400/60'
                }`}
              title="Click to filter table by 61 - 90 days"
            >
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold uppercase">61 - 90 Days (Overdue)</span>
                {selectedDebtorsBucket === '61_90' && <span className="text-[10px] px-1.5 py-0.2 rounded bg-orange-500 text-black font-bold">Active</span>}
              </div>
              <div className="text-xl font-black text-orange-400">₹{receivables.bucket61_90.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-orange-500">Formal demand letter · Click to filter</span>
            </div>

            <div
              onClick={() => setSelectedDebtorsBucket(selectedDebtorsBucket === 'over90' ? 'ALL' : 'over90')}
              className={`p-4 rounded-2xl bg-rose-500/10 border cursor-pointer hover:scale-[1.02] transition-all space-y-1 ${selectedDebtorsBucket === 'over90' ? 'border-rose-400 ring-2 ring-rose-400 bg-rose-950/40 shadow-lg shadow-rose-500/20' : 'border-rose-500/20 hover:border-rose-400/60'
                }`}
              title="Click to filter table by > 90 days"
            >
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold uppercase">&gt; 90 Days (Critical)</span>
                {selectedDebtorsBucket === 'over90' && <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500 text-black font-bold">Active</span>}
              </div>
              <div className="text-xl font-black text-rose-400">₹{receivables.bucketOver90.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-rose-500">Hold dispatch / Service stop · Click to filter</span>
            </div>
          </div>

          {/* Debtors List Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Outstanding Client Balances Register</h3>
                <p className="text-xs text-slate-400">
                  Total Outstanding: ₹{receivables.totalOutstanding.toLocaleString('en-IN')}
                  {selectedDebtorsBucket !== 'ALL' && (
                    <span className="ml-2 text-amber-400 font-semibold">
                      (Filtered: {selectedDebtorsBucket.replace('_', ' - ')} Days · {filteredDebtorsList.length} Invoices)
                    </span>
                  )}
                </p>
              </div>
              {selectedDebtorsBucket !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedDebtorsBucket('ALL')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
                >
                  Show All Buckets
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1290px] w-full table-fixed text-left text-xs">
                <colgroup>
                  <col style={{ width: '155px' }} />
                  <col style={{ width: '220px' }} />
                  <col style={{ width: '125px' }} />
                  <col style={{ width: '125px' }} />
                  <col style={{ width: '135px' }} />
                  <col style={{ width: '105px' }} />
                  <col style={{ width: '125px' }} />
                  <col style={{ width: '300px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">SO Number</th>
                    <th className="py-3 px-4">Client Company</th>
                    <th className="py-3 px-4">Order Value</th>
                    <th className="py-3 px-4">Advance Paid</th>
                    <th className="py-3 px-4">Balance Outstanding</th>
                    <th className="py-3 px-4">Days Pending</th>
                    <th className="py-3 px-4 text-center">Payment Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredDebtorsList?.map((d: any, idx: number) => {
                    const pStatus = d.paymentStatus || (Number(d.advanceReceived) > 0 ? 'PARTIAL' : 'UNPAID');
                    return (
                    <tr key={d.id || idx} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-400">
                        <div>{d.orderNumber}</div>
                        {d.customerPoNumber && (
                          <div className="text-[10px] text-slate-500 font-normal mt-0.5 truncate">PO: {d.customerPoNumber}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white truncate">{d.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{d.phone}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">₹{d.totalAmount.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400">₹{d.advanceReceived.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">₹{d.balanceAmount.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{d.daysOld} Days</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          pStatus === 'PAID'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : pStatus === 'PARTIAL'
                              ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}>
                          {pStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDebtorPaymentModal(d)}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] inline-flex items-center gap-1"
                            title="Record advance, partial receipt, or mark full payment received"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Update Payment</span>
                          </button>
                          <a
                            href={`https://wa.me/${d.phone?.replace(/\D/g, '')}?text=${encodeURIComponent(
                              `Dear ${d.customerName}, payment reminder regarding balance Rs. ${d.balanceAmount.toLocaleString('en-IN')} for order ${d.orderNumber} with Aguatech Engineers.`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] inline-flex items-center gap-1.5"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* DEBTORS PAYMENT STATUS UPDATE MODAL */}
          {paymentModalOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
              <div className="w-full max-w-lg bg-slate-900 border border-blue-500/40 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans">
                <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Update Payment Status — {paymentModalOrder.orderNumber}</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {paymentModalOrder.customerName} • Order Value: ₹{Number(paymentModalOrder.totalAmount || 0).toLocaleString('en-IN')} • Current Balance: ₹{Number(paymentModalOrder.balanceAmount || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaymentModalOrder(null)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveDebtorPayment} className="space-y-3 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentForm({ ...paymentForm, paymentMode: 'PARTIAL' })}
                      className={`py-2 px-2.5 rounded-lg border font-bold transition ${
                        paymentForm.paymentMode === 'PARTIAL'
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      Part Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentForm({ ...paymentForm, paymentMode: 'FULL_PAID', amountReceived: Number(paymentModalOrder.balanceAmount) || 0 })}
                      className={`py-2 px-2.5 rounded-lg border font-bold transition ${
                        paymentForm.paymentMode === 'FULL_PAID'
                          ? 'bg-emerald-600 text-white border-emerald-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      Mark Full Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentForm({ ...paymentForm, paymentMode: 'ADJUST_ADVANCE', amountReceived: Number(paymentModalOrder.advanceReceived) || 0 })}
                      className={`py-2 px-2.5 rounded-lg border font-bold transition ${
                        paymentForm.paymentMode === 'ADJUST_ADVANCE'
                          ? 'bg-blue-600 text-white border-blue-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      Set Total Paid
                    </button>
                  </div>

                  {paymentForm.paymentMode !== 'FULL_PAID' && (
                    <div>
                      <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                        {paymentForm.paymentMode === 'PARTIAL' ? 'New Payment Received Now (₹)' : 'Total Paid Till Date (₹)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={paymentForm.amountReceived}
                        onChange={(e) => setPaymentForm({ ...paymentForm, amountReceived: Number(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono font-bold"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-300 font-semibold mb-1">Payment Date</label>
                      <input
                        type="date"
                        value={paymentForm.paymentDate}
                        onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-300 font-semibold mb-1">UTR / Cheque / Receipt Ref</label>
                      <input
                        type="text"
                        value={paymentForm.paymentRef}
                        onChange={(e) => setPaymentForm({ ...paymentForm, paymentRef: e.target.value })}
                        placeholder="e.g. NEFT-884210"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-cyan-300 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-300 font-semibold mb-1">Payment Remarks</label>
                    <input
                      type="text"
                      value={paymentForm.paymentNotes}
                      onChange={(e) => setPaymentForm({ ...paymentForm, paymentNotes: e.target.value })}
                      placeholder="e.g. Balance settled before dispatch / 2nd tranche received"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPaymentModalOrder(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingPayment}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow disabled:opacity-50"
                    >
                      {isSavingPayment ? 'Saving...' : 'Save Payment Status'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. AMC & WARRANTY CASHFLOW FORECAST */}
      {activeTab === 'amc' && amcForecast && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div
              onClick={() => setSelectedAmcFilter(selectedAmcFilter === '30' ? 'ALL' : '30')}
              className={`p-4 rounded-2xl bg-amber-500/10 border cursor-pointer hover:scale-[1.02] transition-all space-y-1 ${selectedAmcFilter === '30' ? 'border-amber-400 ring-2 ring-amber-400 bg-amber-950/40 shadow-lg shadow-amber-500/20' : 'border-amber-500/20 hover:border-amber-400/60'
                }`}
              title="Click to filter table by AMCs due in 30 days"
            >
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold uppercase">AMCs Due in 30 Days</span>
                {selectedAmcFilter === '30' && <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500 text-black font-bold">Active</span>}
              </div>
              <div className="text-2xl font-black text-amber-400">{amcForecast.amcsDueIn30Days} Contract(s)</div>
              <span className="text-[10px] text-amber-500">Auto WhatsApp renewal triggered · Click to filter</span>
            </div>

            <div
              onClick={() => setSelectedAmcFilter(selectedAmcFilter === '90' ? 'ALL' : '90')}
              className={`p-4 rounded-2xl bg-blue-500/10 border cursor-pointer hover:scale-[1.02] transition-all space-y-1 ${selectedAmcFilter === '90' ? 'border-blue-400 ring-2 ring-blue-400 bg-blue-950/40 shadow-lg shadow-blue-500/20' : 'border-blue-500/20 hover:border-blue-400/60'
                }`}
              title="Click to filter table by AMCs due in 90 days"
            >
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-semibold uppercase">AMCs Due in 90 Days</span>
                {selectedAmcFilter === '90' && <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500 text-white font-bold">Active</span>}
              </div>
              <div className="text-2xl font-black text-blue-400">{amcForecast.amcsDueIn90Days} Contract(s)</div>
              <span className="text-[10px] text-blue-500">Early renewal pipeline · Click to filter</span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">Projected 90-Day AMC Cash Flow</span>
              <div className="text-2xl font-black text-emerald-400">₹{amcForecast.projectedCashflow90Days.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-emerald-500">Recurring maintenance revenue</span>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Upcoming AMC Contract Expiries & Renewals</h3>
                <p className="text-xs text-slate-400">
                  {selectedAmcFilter !== 'ALL' ? `Filtered: Due in next ${selectedAmcFilter} days (${filteredRenewalList.length} contracts)` : `All ${amcForecast.renewalList?.length || 0} contracts in renewal pipeline`}
                </p>
              </div>
              {selectedAmcFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedAmcFilter('ALL')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
                >
                  Show All Contracts
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1020px] w-full table-fixed text-left text-xs">
                <colgroup>
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '240px' }} />
                  <col style={{ width: '240px' }} />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '120px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Contract No.</th>
                    <th className="py-3 px-4">Client Company</th>
                    <th className="py-3 px-4">Equipment Model & S/N</th>
                    <th className="py-3 px-4">Contract Value</th>
                    <th className="py-3 px-4">Expiry Date</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredRenewalList?.map((r: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{r.contractNumber}</td>
                      <td className="py-3.5 px-4 font-bold text-white">{r.customerName}</td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {r.equipment} ({r.serialNumber})
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        ₹{r.contractValue.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {new Date(r.expiryDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. EXECUTIVE DRILLDOWN INTELLIGENCE MODAL */}
      {drilldownModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 md:p-6 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl text-white font-sans overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase font-mono">
                    Deep Intelligence Drill-Down
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {drilldownData?.totalCount ?? 0} Inquiries Found
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-400" />
                  <span>{drilldownModal.title}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {drilldownModal.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportDrilldownCsv}
                  disabled={!drilldownData?.records?.length}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
                  title="Export this filtered segment to Excel / CSV"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrilldownModal(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick KPI Intelligence Strip */}
            {drilldownData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-950/40 border-b border-slate-800/80 text-xs">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-slate-400 font-medium block">Total Leads</span>
                  <span className="text-lg font-black text-white font-mono">{drilldownData.totalCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-slate-400 font-medium block">Fresh & New Stage</span>
                  <span className="text-lg font-black text-emerald-400 font-mono">{drilldownData.stageCounts?.NEW || 0}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-slate-400 font-medium block">In Active Discussion</span>
                  <span className="text-lg font-black text-blue-400 font-mono">
                    {(drilldownData.stageCounts?.CONTACTED || 0) +
                      (drilldownData.stageCounts?.QUALIFIED || 0) +
                      (drilldownData.stageCounts?.QUOTATION_DRAFT || 0) +
                      (drilldownData.stageCounts?.PENDING_MGR_APPROVAL || 0) +
                      (drilldownData.stageCounts?.PENDING_MGMT_APPROVAL || 0) +
                      (drilldownData.stageCounts?.QUOTATION_APPROVED || 0) +
                      (drilldownData.stageCounts?.QUOTATION_SENT || 0)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-slate-400 font-medium block">Top Source Channel</span>
                  <span className="text-lg font-black text-purple-400 font-mono">
                    {Object.entries(drilldownData.sourceCounts || {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'INDIAMART'}
                  </span>
                </div>
              </div>
            )}

            {/* Interactive Filters Bar */}
            <div className="p-4 bg-slate-900 border-b border-slate-800 flex flex-col md:flex-row gap-3 items-center justify-between">
              {/* Search input */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drilldownSearch}
                  onChange={(e) => handleDrilldownSearch(e.target.value)}
                  placeholder="Search buyer, company, phone, city..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Stage Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs w-full md:w-auto">
                <span className="text-slate-500 font-medium mr-1 text-[11px]">Stage:</span>
                {['ALL', 'NEW', 'EMAIL_SENT', 'CONTACTED', 'QUALIFIED', 'WON', 'LOST'].map((stg) => (
                  <button
                    key={stg}
                    type="button"
                    onClick={() => handleDrilldownStage(stg)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${drilldownStage === stg
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                  >
                    {stg}
                  </button>
                ))}
              </div>

              {/* Source Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs w-full md:w-auto">
                <span className="text-slate-500 font-medium mr-1 text-[11px]">Source:</span>
                {['ALL', 'INDIAMART', 'TRADEINDIA', 'DIRECT'].map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => handleDrilldownSource(src)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${drilldownSource === src
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                  >
                    {src}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body: Records Table */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {isDrilldownLoading ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs gap-3">
                  <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  <span>Loading deep inquiry intelligence records...</span>
                </div>
              ) : !drilldownData?.records?.length ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                  <AlertTriangle className="w-8 h-8 text-amber-400/60" />
                  <span className="font-semibold text-slate-300">No matching inquiries found</span>
                  <span className="text-slate-500 text-[11px]">Try adjusting your search query or stage filter.</span>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-950/80">
                        <th className="py-2.5 px-3">Date / Lead</th>
                        <th className="py-2.5 px-3">Buyer & Company</th>
                        <th className="py-2.5 px-3">Contact Details</th>
                        <th className="py-2.5 px-3">Product Inquired</th>
                        <th className="py-2.5 px-3">Location</th>
                        <th className="py-2.5 px-3">Stage & Source</th>
                        <th className="py-2.5 px-3">Assigned Sales</th>
                        <th className="py-2.5 px-3 text-right">Quick Connect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-sans">
                      {drilldownData.records.map((r: any) => {
                        const leadAgeDays = r.inquiryDate ? Math.floor((Date.now() - new Date(r.inquiryDate).getTime()) / (1000 * 60 * 60 * 24)) : 0;
                        const cleanPhone = (r.phone || '').replace(/[^0-9]/g, '').slice(-10);
                        return (
                          <tr key={r.id} className="hover:bg-slate-850/60 transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-mono text-slate-300 text-[11px]">
                                {r.inquiryDate ? new Date(r.inquiryDate).toLocaleDateString('en-IN') : new Date(r.createdAt).toLocaleDateString('en-IN')}
                              </div>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {leadAgeDays === 0 ? 'Today' : `${leadAgeDays}d ago`}
                              </span>
                            </td>

                            <td className="py-3 px-3">
                              <div className="font-bold text-white text-xs">{r.buyerName || 'Valued Customer'}</div>
                              {r.companyName && (
                                <div className="text-[11px] text-slate-400 truncate max-w-[180px]">{r.companyName}</div>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              {r.phone && (
                                <div className="font-mono text-cyan-300 text-[11px] font-semibold flex items-center gap-1">
                                  <span>{r.phone}</span>
                                </div>
                              )}
                              {r.email && !r.isMaskedEmail && (
                                <div className="text-[10px] text-slate-400 font-mono truncate max-w-[160px]" title={r.email}>
                                  {r.email}
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-200 text-xs max-w-[220px] line-clamp-1" title={r.productName}>
                                {r.productName}
                              </div>
                              {r.quantity && (
                                <span className="text-[10px] text-slate-400 font-mono">Qty: {r.quantity}</span>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              <div className="text-slate-300 font-medium text-[11px]">{r.city || '—'}</div>
                              <div className="text-[10px] text-slate-500">{r.state || 'Unassigned'}</div>
                            </td>

                            <td className="py-3 px-3">
                              <div className="flex flex-col gap-1 items-start">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${r.pipelineStage === 'WON' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                                  r.pipelineStage === 'LOST' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' :
                                    r.pipelineStage === 'QUOTATION_SENT' ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' :
                                      r.pipelineStage === 'CONTACTED' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                                        'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                  }`}>
                                  {r.pipelineStage}
                                </span>
                                <span className="text-[9px] font-mono text-slate-400 uppercase">
                                  {r.source}
                                </span>
                              </div>
                            </td>

                            <td className="py-3 px-3">
                              <div className="text-xs text-slate-300 font-medium flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                                <span>{r.assignedUser?.name || r.assignedTo || 'Sales Team'}</span>
                              </div>
                            </td>

                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {cleanPhone && (
                                  <a
                                    href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Hello ${r.buyerName || ''}, thank you for contacting Aguatech Engineers regarding ${r.productName || 'Material Handling Equipment'}.`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 transition-all"
                                    title="Open 1-Click WhatsApp Chat"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                {r.email && !r.isMaskedEmail && (
                                  <a
                                    href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: Inquiry for ${r.productName || 'Equipment'} — Aguatech Engineers`)}`}
                                    className="p-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/30 transition-all"
                                    title="Send Direct Email"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                {cleanPhone && (
                                  <a
                                    href={`tel:+91${cleanPhone}`}
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all"
                                    title="Call Customer"
                                  >
                                    <PhoneCall className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div>
                Showing <strong className="text-white">{drilldownData?.displayedCount ?? 0}</strong> of <strong className="text-white">{drilldownData?.totalCount ?? 0}</strong> matching customer inquiries
              </div>
              <button
                type="button"
                onClick={() => setDrilldownModal(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
              >
                Close Analysis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
