import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { buildApiUrl } from '../utils/apiUrl';
import { 
  Users, 
  Search, 
  Filter, 
  PhoneCall, 
  Mail, 
  MessageSquare, 
  MapPin, 
  Building2, 
  CheckCircle2, 
  Clock, 
  X, 
  FileText, 
  Plus, 
  ArrowRight, 
  ShieldAlert, 
  Send,
  ListFilter,
  LayoutGrid,
  List,
  Sparkles,
  ExternalLink,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Zap,
  ShoppingBag,
  BookOpen,
  Copy,
  Check,
  CheckCheck,
  ShieldCheck,
  Eye,
  Download,
  Maximize2,
  Minimize2,
  UserCheck,
  Calendar,
  CalendarClock,
  AlertCircle,
  ArrowRightLeft,
  MessageCircle,
  Bell,
  Trash2,
  AlertTriangle,
  Edit3,
  RefreshCw,
  Layers,
  Settings,
  Lock
} from 'lucide-react';
import { Lead, Product, User } from '../types';
import { useAuth } from '../context/AuthContext';
import { ProductModelSelector } from '../components/ProductModelSelector';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
import { detectPresetForProduct } from '../utils/quotationPresets';

interface LeadsKanbanViewProps {
  onGenerateQuote: (lead: Lead) => void;
}

const STAGES = [
  { id: 'ALL', label: 'All Inquiries', color: 'border-slate-700 text-slate-300 bg-slate-800/60' },
  { id: 'NEW', label: 'New Inquiries', color: 'border-blue-500/40 text-blue-400 bg-blue-500/10' },
  { id: 'EMAIL_SENT', label: 'Email Sent', color: 'border-indigo-500/40 text-indigo-400 bg-indigo-500/10' },
  { id: 'CONTACTED', label: 'Contacted', color: 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10' },
  { id: 'QUALIFIED', label: 'Specs Qualified', color: 'border-purple-500/40 text-purple-400 bg-purple-500/10' },
  { id: 'QUOTATION_DRAFT', label: 'Quote Draft', color: 'border-amber-500/40 text-amber-400 bg-amber-500/10' },
  { id: 'PENDING_MGR_APPROVAL', label: '1st Appr (Mgr)', color: 'border-amber-500/40 text-amber-400 bg-amber-500/10' },
  { id: 'PENDING_MGMT_APPROVAL', label: '2nd Appr (MD)', color: 'border-purple-500/40 text-purple-400 bg-purple-500/10' },
  { id: 'QUOTATION_SENT', label: 'Quote Sent', color: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10' },
  { id: 'NEGOTIATING', label: 'Negotiation', color: 'border-orange-500/40 text-orange-400 bg-orange-500/10' },
  { id: 'WON', label: 'Order Won (PO)', color: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10' },
  { id: 'LOST', label: 'Lost / Closed', color: 'border-slate-700 text-slate-400 bg-slate-800/40' }
];

export const LeadsKanbanView: React.FC<LeadsKanbanViewProps> = ({ onGenerateQuote }) => {
  const { currentUser, users } = useAuth();
  const connectedSenderUsers = useMemo(
    () =>
      (users || []).filter(
        (u) => u.isActive && u.mailboxStatus?.hasGmailAppPassword && u.mailboxStatus?.sendEmailsFromPersonal
      ),
    [users]
  );
  const isAdmin = currentUser?.role === 'ADMIN';
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeStageTab, setActiveStageTab] = useState<string>('ALL');
  const [filterSource, setFilterSource] = useState<string>('ALL');
  const [filterLeadType, setFilterLeadType] = useState<string>('ALL');
  const [filterAssignee, setFilterAssignee] = useState<string>('ALL');
  const [filterFollowup, setFilterFollowup] = useState<string>('ALL');
  const [salesTeam, setSalesTeam] = useState<User[]>([]);
  const [directCount, setDirectCount] = useState<number>(0);
  const [buyLeadCount, setBuyLeadCount] = useState<number>(0);
  const [serverStageCounts, setServerStageCounts] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [kanbanStageLimits, setKanbanStageLimits] = useState<Record<string, number>>({});
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list'); // Default to full-window list view
  const listTableRef = useRef<HTMLDivElement>(null);
  const scrollTable = (direction: 'left' | 'right') => {
    if (listTableRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      listTableRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Dispatch Engine Popover State (Consolidated Header)
  const [isEnginePopoverOpen, setIsEnginePopoverOpen] = useState<boolean>(false);
  const enginePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (enginePopoverRef.current && !enginePopoverRef.current.contains(event.target as Node)) {
        setIsEnginePopoverOpen(false);
      }
    }
    if (isEnginePopoverOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isEnginePopoverOpen]);
  const [noteContent, setNoteContent] = useState<string>('');
  const [customWhatsAppMsg, setCustomWhatsAppMsg] = useState<string>('');
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState<boolean>(false);

  const matchesLeadOwner = useCallback((lead: Lead, uid: string, uname?: string) => {
    if (lead.assignedUserId) return lead.assignedUserId === uid;
    return Boolean(uname && lead.assignedTo === uname);
  }, []);

  // Debounce search query so typing remains instant at 60fps
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to first page when filtering criteria changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeStageTab, filterSource, filterLeadType, filterAssignee, filterFollowup, debouncedSearch]);

  // Reassignment Modal State (Requirement 1)
  const [reassignModalLead, setReassignModalLead] = useState<Lead | null>(null);
  const [targetAssigneeId, setTargetAssigneeId] = useState<string>('');
  const [internalReassignNotes, setInternalReassignNotes] = useState<string>('');
  const [isReassigning, setIsReassigning] = useState<boolean>(false);

  // Follow-Up Modal State (Requirement 2)
  const [followupModalLead, setFollowupModalLead] = useState<Lead | null>(null);
  const [followupMode, setFollowupMode] = useState<'AUTO' | 'MANUAL' | 'NONE'>('MANUAL');
  const [followupDueDays, setFollowupDueDays] = useState<number>(3);
  const [customFollowupDate, setCustomFollowupDate] = useState<string>('');
  const [followupNotes, setFollowupNotes] = useState<string>('');
  const [followupOutcomeType, setFollowupOutcomeType] = useState<string>('CALL_CONNECTED');
  const [followupOutcomeNotes, setFollowupOutcomeNotes] = useState<string>('');
  const [scheduleNextFollowupDays, setScheduleNextFollowupDays] = useState<number | null>(null);
  const [isSavingFollowup, setIsSavingFollowup] = useState<boolean>(false);

  // First Response & Technical Qualification Hub State
  const [firstResponseModalLead, setFirstResponseModalLead] = useState<Lead | null>(null);
  const [firstResponseData, setFirstResponseData] = useState<any>(null);
  const [loadingFirstResponse, setLoadingFirstResponse] = useState<boolean>(false);
  const [firstResponseTab, setFirstResponseTab] = useState<'email' | 'whatsapp' | 'specs' | 'reengage'>('email');
  const [showTemplatesLibrary, setShowTemplatesLibrary] = useState<boolean>(false);
  const [templatesLibrary, setTemplatesLibrary] = useState<any>(null);
  const [autoDispatchSettings, setAutoDispatchSettings] = useState<any>({
    autoDispatchEnabled: true,
    autoDispatchMode: 'AUTO_SEND',
    liveCustomerEmailsEnabled: true,
    stats: {
      sentToday: 0,
      quotaLimit: 350,
      remainingQuota: 350,
      pendingFreshCount: 552,
      pendingBacklogCount: 2408
    }
  });
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState<boolean>(false);
  const [isSendingFirstEmail, setIsSendingFirstEmail] = useState<boolean>(false);
  const [isSendingFirstWhatsApp, setIsSendingFirstWhatsApp] = useState<boolean>(false);
  const [isSendingReengage, setIsSendingReengage] = useState<boolean>(false);
  const [isModalMaximized, setIsModalMaximized] = useState<boolean>(true);

  // Leads Limit / Database Loading Controls
  const [leadsLoadLimit, setLeadsLoadLimit] = useState<number | 'ALL'>(500);
  const [isLoadingLeads, setIsLoadingLeads] = useState<boolean>(false);

  // Delete Quotation Modal state (when deleting from Lead Details)
  const [leadDeletingQuote, setLeadDeletingQuote] = useState<any | null>(null);
  const [leadDeletePreset, setLeadDeletePreset] = useState<string>('CREATED_BY_MISTAKE');
  const [leadDeleteCustomReason, setLeadDeleteCustomReason] = useState<string>('');
  const [isDeletingLeadQuote, setIsDeletingLeadQuote] = useState<boolean>(false);

  // Quick Approval Modal State (1st Approval Mgr / 2nd Approval MD)
  const [quickApprovalLead, setQuickApprovalLead] = useState<{
    lead: Lead;
    quote: any;
    stage: 'MANAGER' | 'MANAGEMENT';
  } | null>(null);
  const [quickApprovalNotes, setQuickApprovalNotes] = useState<string>('');
  const [isExecutingQuickApproval, setIsExecutingQuickApproval] = useState<boolean>(false);

  // Quotation Direct Dispatch Modal State
  const [dispatchingQuotationLead, setDispatchingQuotationLead] = useState<{
    lead: Lead;
    quote: any;
  } | null>(null);
  const [dispatchSenderUserId, setDispatchSenderUserId] = useState<string>('INFO_FALLBACK');
  const [dispatchRecipientEmail, setDispatchRecipientEmail] = useState<string>('');
  const [dispatchPlantId, setDispatchPlantId] = useState<string>('');
  const [dispatchPlantName, setDispatchPlantName] = useState<string>('');
  const [dispatchCcEmail, setDispatchCcEmail] = useState<string>('marketing@aguatech.in');
  const [dispatchFormat, setDispatchFormat] = useState<'STANDARD' | 'TECHNO_COMMERCIAL'>('TECHNO_COMMERCIAL');
  const [dispatchSubject, setDispatchSubject] = useState<string>('');
  const [dispatchCoverNote, setDispatchCoverNote] = useState<string>('');
  const [isDispatchingQuote, setIsDispatchingQuote] = useState<boolean>(false);

  // Edit Lead Information Modal State
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [editLeadForm, setEditLeadForm] = useState<{
    buyerName: string;
    companyName: string;
    email: string;
    phone: string;
    city: string;
    state: string;
    productName: string;
    pipelineStage: string;
    notes: string;
  }>({
    buyerName: '',
    companyName: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    productName: '',
    pipelineStage: 'NEW',
    notes: ''
  });
  const [isSavingEditLead, setIsSavingEditLead] = useState<boolean>(false);
  const [justUpdatedLeadForIntro, setJustUpdatedLeadForIntro] = useState<Lead | null>(null);

  const getLeadEffectiveStage = useCallback((lead: Lead): string => {
    if (lead.autoReplyEmailSent && lead.pipelineStage === 'NEW') {
      return 'EMAIL_SENT';
    }
    if (
      lead.pipelineStage === 'PENDING_MGR_APPROVAL' ||
      lead.pipelineStage === 'PENDING_MGMT_APPROVAL' ||
      lead.pipelineStage === 'QUOTATION_DRAFT' ||
      lead.pipelineStage === 'QUOTATION_APPROVED'
    ) {
      return lead.pipelineStage;
    }
    if (lead.quotations && lead.quotations.length > 0) {
      const latestQuote = lead.quotations[0];
      if (latestQuote.status === 'PENDING_SALES_MANAGER') return 'PENDING_MGR_APPROVAL';
      if (latestQuote.status === 'PENDING_MANAGEMENT') return 'PENDING_MGMT_APPROVAL';
      if (latestQuote.status === 'DRAFT' && (lead.pipelineStage === 'QUOTATION_SENT' || lead.pipelineStage === 'QUALIFIED')) {
        return 'QUOTATION_DRAFT';
      }
      if (latestQuote.status === 'APPROVED' && lead.pipelineStage !== 'QUOTATION_SENT') {
        return 'QUOTATION_APPROVED';
      }
    }
    return lead.pipelineStage || 'NEW';
  }, []);

  const handleConfirmDeleteLeadQuote = async () => {
    if (!leadDeletingQuote) return;
    const presetLabels: Record<string, string> = {
      CREATED_BY_MISTAKE: 'Created by mistake / Wrongly entered',
      INTERNAL_TESTING: 'Internal system testing / Dummy quote',
      CLIENT_REQUIREMENTS_REVISED: 'Customer requirements revised / Superseded by new quote',
      CLIENT_CANCELLED: 'Customer cancelled requirement / Project deferred',
      OTHER: 'Other logical reason'
    };

    const presetText = presetLabels[leadDeletePreset] || leadDeletePreset;
    const finalReason = leadDeleteCustomReason.trim()
      ? `${presetText}: ${leadDeleteCustomReason.trim()}`
      : presetText;

    try {
      setIsDeletingLeadQuote(true);
      await axios.delete(`/api/quotations/${leadDeletingQuote.id}`, {
        data: {
          reason: finalReason,
          deletedByName: currentUser?.name || 'Sales Engineer',
          revertLeadStage: true
        }
      });

      setActionNotice(`✅ Quotation ${leadDeletingQuote.quotationNumber} deleted. Pipeline stage reverted.`);
      setTimeout(() => setActionNotice(null), 5000);
      setLeadDeletingQuote(null);
      setLeadDeleteCustomReason('');
      fetchLeads();
      if (selectedLead) {
        const refreshed = await axios.get(`/api/leads/${selectedLead.id}`);
        if (refreshed.data.lead) setSelectedLead(refreshed.data.lead);
      }
    } catch (err: any) {
      alert(`Error deleting quotation: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDeletingLeadQuote(false);
    }
  };

  // Sales Rep Official Email Mapping
  const SALES_EMAIL_MAP: Record<string, string> = {
    'AVP': 'yburase@aguatech.in',
    'GGL': 'projects@aguatech.in',
    'Yogiraj': 'yburase@aguatech.in',
    'Akshay': 'apatil@aguatech.in',
    'Pratiksha': 'pchafe@aguatech.in',
    'Yogesh Patil': 'ypatil@aguatech.in',
    'Sales Engineering Team': 'info@aguatech.in'
  };

  // Standard Aguatech / Stakon / Dingli Catalog Presets (Canonical Model Codes)
  const STANDARD_PRODUCT_PRESETS = [
    {
      code: 'AEFE 1.5',
      name: 'AEPL Fully Electric Walkie Stacker 1.5 Ton (AEFE 1.5)',
      category: 'Electric Stackers',
      hsnCode: '84271000',
      rate: 265000,
      specs: 'Capacity: 1.5T | Lift: 3.0m–4.5m Duplex Mast | Battery: 24V/210Ah Traction | Curtis AC Controller'
    },
    {
      code: 'AEFE 2.0',
      name: 'AEPL Heavy Duty Electric Stacker 2.0 Ton (AEFE 2.0)',
      category: 'Electric Stackers',
      hsnCode: '84271000',
      rate: 315000,
      specs: 'Capacity: 2.0T | Lift: 3.0m–5.0m | Straddle/Counterbalanced Options | 24V/240Ah Battery'
    },
    {
      code: 'FE-1555T',
      name: 'Stakon Fully Electric Ride-On Stacker 1.5T / 5.5M (FE-1555T)',
      category: 'Electric Stackers',
      hsnCode: '84289090',
      rate: 662500,
      specs: 'Capacity: 1.5T | Lift: 5.5M Triplex Mast | Foldable Ride-On Platform & Safety Arms | AC Drive'
    },
    {
      code: 'ASES 1.5',
      name: 'AEPL Semi-Electric Hydraulic Stacker 1.5 Ton (ASES 1.5)',
      category: 'Semi-Electric Stackers',
      hsnCode: '84279000',
      rate: 148000,
      specs: 'Capacity: 1.5T | Lift: 3.0m–3.5m | 1.6 kW DC Electric Lift + Manual Push/Pull | Built-in Charger'
    },
    {
      code: 'ASES 2.0',
      name: 'AEPL Semi-Electric Hydraulic Stacker 2.0 Ton (ASES 2.0)',
      category: 'Semi-Electric Stackers',
      hsnCode: '84279000',
      rate: 168000,
      specs: 'Capacity: 2.0T | Lift: 1.7m–3.0m Mast | Heavy Duty Hydraulic Ram | Compact'
    },
    {
      code: 'AERS 1.5',
      name: 'AEPL Narrow-Aisle Electric Reach Stacker 1.5T (AERS 1.5)',
      category: 'Reach Trucks',
      hsnCode: '84271000',
      rate: 795000,
      specs: 'Capacity: 1.5T | Lift: 4.5m–5.5m | 550mm Scissor Pantograph Reach | Stand-on Platform'
    },
    {
      code: 'AMS 1.0',
      name: 'AEPL Manual Hydraulic Pallet Stacker 1.0 Ton (AMS 1.0)',
      category: 'Manual Stackers',
      hsnCode: '84279000',
      rate: 44500,
      specs: 'Capacity: 1.0T | Lift: 1.6m | Foot Pedal & Hand Lever Pump | Hard-chromed Piston'
    },
    {
      code: 'AGLSM-10',
      name: 'AEPL Single-Mast Hydraulic Goods Lift 1.0T (AGLSM-10)',
      category: 'Hydraulic Goods Lifts',
      hsnCode: '84281019',
      rate: 325000,
      specs: 'Payload: 1000 kg | Travel: G+1 / 4.5m | Cage Mesh + Door Interlocks + Anti-Drop Arrestor'
    },
    {
      code: 'ASP1000',
      name: 'AEPL Mobile Hydraulic Scissor Lift Table 1000 Kg (ASP1000)',
      category: 'Scissor Lifts',
      hsnCode: '84289090',
      rate: 49500,
      specs: 'Capacity: 1000 kg | Raised Height: 1000 mm | Foot-Operated Pump | Heavy PU Swivel Brake Wheels'
    },
    {
      code: 'S1212AC+',
      name: 'Dingli Electric Self-Propelled Scissor Lift 12M (S1212AC+)',
      category: 'Aerial Work Platforms',
      hsnCode: '84289090',
      rate: 1368000,
      specs: 'Working Height: 12.0m (10.0m Platform) | SWL: 320 kg | AC Sealed Drive | 24V Battery'
    },
    {
      code: 'ASEP 2.0',
      name: 'Stakon / AEPL Electric Pallet Truck 2.0 Ton (ASEP 2.0 / BOPT)',
      category: 'Electric Pallet Trucks',
      hsnCode: '84271000',
      rate: 135000,
      specs: 'Capacity: 2000 kg | AC Brushless Drive + Li-Ion Battery | Dual Butterfly Tiller Controls'
    },
    {
      code: 'AHPT 2.5',
      name: 'AEPL Manual Hydraulic Hand Pallet Truck 2.5 Ton (AHPT 2.5)',
      category: 'Pallet Trucks',
      hsnCode: '84279000',
      rate: 18500,
      specs: 'Capacity: 2500 kg | Fork: 1150x550mm | Leak-proof Cast Iron Pump | Tandem PU Rollers'
    },
    {
      code: 'AFCR-20',
      name: 'AEPL Counterbalanced Hydraulic Floor Crane 2.0T (AFCR-20)',
      category: 'Floor Cranes',
      hsnCode: '84261900',
      rate: 92000,
      specs: 'Capacity: 2000 kg | 4-Stage Extendable Jib Boom | Swivel Alloy Hook | Counterweight Ballast'
    },
    {
      code: 'ADL-10',
      name: 'AEPL Pit-Mounted Hydraulic Dock Leveler 10 Ton (ADL-10)',
      category: 'Dock Levelers',
      hsnCode: '84281019',
      rate: 230000,
      specs: 'Dynamic Capacity: 10T | 400mm Hinged Lip | Velocity Fuse Safety Valve + Toe Guards'
    },
    {
      code: 'CUSTOM_EQUIPMENT',
      name: '⚡ Custom Engineering / Non-Standard Equipment',
      category: 'Custom Engineering',
      hsnCode: '84289090',
      rate: 0,
      specs: 'Engineered as per custom drawing & client site application requirements'
    }
  ];

  // Direct / Reference Lead Creation Modal State
  const [isAddDirectLeadModalOpen, setIsAddDirectLeadModalOpen] = useState<boolean>(false);
  const [autoQuotationNumber, setAutoQuotationNumber] = useState<string>('');
  const [masterProducts, setMasterProducts] = useState<Product[]>([]);
  const [isLoadingDirectModal, setIsLoadingDirectModal] = useState<boolean>(false);
  const [existingCustomersList, setExistingCustomersList] = useState<any[]>([]);
  const [selectedExistingCustomer, setSelectedExistingCustomer] = useState<any | null>(null);
  const [isCustomerSuggestionsOpen, setIsCustomerSuggestionsOpen] = useState<boolean>(false);

  // Salesman Statement Import Modal State
  const [isImportStatementModalOpen, setIsImportStatementModalOpen] = useState<boolean>(false);
  const [statementCsvText, setStatementCsvText] = useState<string>('');
  const [statementSalesPerson, setStatementSalesPerson] = useState<string>('YOGESH PATIL');
  const [isImportingStatement, setIsImportingStatement] = useState<boolean>(false);

  const getInitialFollowupDate = (days: number = 7) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  type DirectLeadProductItem = {
    selectedProductCode: string;
    productName: string;
    quantity: string;
    unitPrice: string;
    customSpecs: string;
    hsnCode: string;
  };

  const createEmptyProductItem = (): DirectLeadProductItem => ({
    selectedProductCode: '',
    productName: '',
    quantity: '1',
    unitPrice: '',
    customSpecs: '',
    hsnCode: '84279000'
  });

  const parseLeadProductItems = useCallback((lead?: Lead | null) => {
    if (!lead?.buyerDetailsJson) return [] as Array<{
      productName: string;
      quantity: number;
      unitPrice: number;
      customSpecs: string;
      hsnCode: string;
    }>;
    try {
      const parsed = JSON.parse(lead.buyerDetailsJson);
      if (Array.isArray(parsed.productItems)) {
        return parsed.productItems
          .filter((it: any) => it && String(it.productName || '').trim().length > 0)
          .map((it: any) => ({
            productName: String(it.productName).trim(),
            quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
            unitPrice: Math.max(0, Number(it.unitPrice) || 0),
            customSpecs: String(it.customSpecs || '').trim(),
            hsnCode: String(it.hsnCode || '').trim() || '84279000'
          }));
      }
    } catch {}
    return [];
  }, []);

  // Format lead date & time with fallback to createdAt when inquiryDate was stored as UTC midnight (05:30 AM bug fix)
  const getLeadDisplayDateTime = useCallback((lead: any) => {
    if (!lead) return { dateStr: '', timeStr: '', displayDate: new Date() };
    const inq = lead.inquiryDate ? new Date(lead.inquiryDate) : null;
    const created = lead.createdAt ? new Date(lead.createdAt) : new Date();

    let displayDate = inq || created;
    if (inq && inq.getUTCHours() === 0 && inq.getUTCMinutes() === 0 && inq.getUTCSeconds() === 0 && lead.createdAt) {
      displayDate = new Date(inq.getFullYear(), inq.getMonth(), inq.getDate(), created.getHours(), created.getMinutes(), created.getSeconds());
    }

    const dateStr = displayDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const timeStr = displayDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return { dateStr, timeStr, displayDate };
  }, []);

  const [directLeadForm, setDirectLeadForm] = useState<any>({
    buyerName: '',
    companyName: '',
    phone: '',
    email: '',
    city: 'Pune',
    state: 'Maharashtra',
    source: 'REFERENCE',
    leadType: 'DIRECT',
    leadPurpose: 'INTRODUCTION', // 'INTRODUCTION' (Company Intro & 2026 Catalogs) or 'QUOTATION' (CPQ RFQ)
    sendIntroImmediately: true,
    referredBy: '',
    selectedProductCode: '',
    productName: '',
    customSpecs: '',
    quantity: '1',
    hasManualTotal: false,
    productItems: [createEmptyProductItem()],
    probableValue: '',
    quotationRef: '',
    quotationDate: new Date().toISOString().split('T')[0],
    inquiryDate: new Date().toISOString().split('T')[0],
    expectedPoValue: '',
    expectedPoDate: '',
    assignedTo: 'YOGESH PATIL',
    senderEmail: 'marketing@aguatech.in',
    pipelineStage: 'CONTACTED',
    notes: '',
    followupType: 'AUTO',
    followupIntervalDays: 7,
    nextFollowupDate: getInitialFollowupDate(7),
    createQuotationNow: false,
    quotationFormat: 'STANDARD'
  });
  const [isSubmittingDirectLead, setIsSubmittingDirectLead] = useState<boolean>(false);
  const [isSendingIntroEmail, setIsSendingIntroEmail] = useState<string | null>(null);

  const handleSendIntroductionEmail = async (lead: Lead) => {
    const recipient = lead.email || lead.maskedEmail;
    if (!recipient) {
      alert('This lead does not have a valid email address.');
      return;
    }
    if (!confirm(`Send Aguatech Company Introduction Letter, 2026 Catalog Brochure, Dingli & Stakon Dealership profiles to ${recipient}?`)) {
      return;
    }
    try {
      setIsSendingIntroEmail(lead.id);
      const res = await axios.post(`/api/leads/${lead.id}/send-introduction-email`);
      alert(`✅ ${res.data.message || 'Introduction email and catalogs dispatched successfully!'}`);
      fetchLeads();
      if (selectedLead && selectedLead.id === lead.id) {
        const refreshed = await axios.get(`/api/leads/${lead.id}`);
        if (refreshed.data.lead) setSelectedLead(refreshed.data.lead);
      }
    } catch (err: any) {
      alert(`❌ Failed to send introduction email: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSendingIntroEmail(null);
    }
  };

  const handleOpenDirectLeadModal = async () => {
    setIsAddDirectLeadModalOpen(true);
    setIsLoadingDirectModal(true);
    try {
      const [numRes, prodRes, custRes] = await Promise.allSettled([
        axios.get('/api/quotations/next-number'),
        axios.get('/api/masters/products'),
        axios.get('/api/masters/customers')
      ]);

      let nextNum = '';
      if (numRes.status === 'fulfilled' && numRes.value?.data?.nextQuotationNumber) {
        nextNum = numRes.value.data.nextQuotationNumber;
        setAutoQuotationNumber(nextNum);
      }
      if (prodRes.status === 'fulfilled' && prodRes.value?.data?.products) {
        setMasterProducts(prodRes.value.data.products);
      }
      if (custRes.status === 'fulfilled' && custRes.value?.data?.customers) {
        setExistingCustomersList(custRes.value.data.customers);
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const nextFollowupStr = getInitialFollowupDate(directLeadForm.followupIntervalDays || 7);

      setDirectLeadForm((prev: any) => {
        const defaultRep = salesTeam.find(u => u.name === prev.assignedTo) || salesTeam[0];
        const effectiveAssignedTo = !isAdmin && currentUser ? currentUser.name : (defaultRep?.name || prev.assignedTo || 'YOGESH PATIL');
        const effectiveUser = salesTeam.find(u => u.name === effectiveAssignedTo) || defaultRep;
        const effectiveSenderEmail = !isAdmin && currentUser
          ? (currentUser.email || prev.senderEmail)
          : (effectiveUser?.email || prev.senderEmail || 'marketing@aguatech.in');
        return {
          ...prev,
          assignedTo: effectiveAssignedTo,
          assignedUserId: effectiveUser?.id || prev.assignedUserId,
          quotationRef: prev.quotationRef || nextNum,
          inquiryDate: prev.inquiryDate || todayStr,
          quotationDate: prev.quotationDate || todayStr,
          nextFollowupDate: prev.nextFollowupDate || nextFollowupStr,
          senderEmail: effectiveSenderEmail
        };
      });
    } catch (err) {
      console.warn('Could not auto-fetch sequence or master products:', err);
    } finally {
      setIsLoadingDirectModal(false);
    }
  };

  const handleSelectExistingCustomer = (cust: any) => {
    setSelectedExistingCustomer(cust);
    setIsCustomerSuggestionsOpen(false);
    setDirectLeadForm((prev: any) => ({
      ...prev,
      companyName: cust.companyName || prev.companyName,
      buyerName: cust.contactPerson || prev.buyerName,
      phone: cust.phone || prev.phone,
      email: cust.email || prev.email,
      city: cust.city || prev.city,
      state: cust.state || prev.state,
      gstin: cust.gstin || prev.gstin,
      billingAddress: cust.billingAddress || prev.billingAddress,
      source: 'EXISTING_CLIENT',
      selectedCustomerId: cust.id,
      selectedCustomerCode: cust.customerCode
    }));
  };

  const handleClearSelectedCustomer = () => {
    setSelectedExistingCustomer(null);
    setIsCustomerSuggestionsOpen(false);
    setDirectLeadForm((prev: any) => ({
      ...prev,
      selectedCustomerId: null,
      selectedCustomerCode: null
    }));
  };

  const recalculateItemsIntoForm = (prev: any, nextItems: DirectLeadProductItem[]) => {
    const items = nextItems.length > 0 ? nextItems : [createEmptyProductItem()];
    const nonEmpty = items.filter((it) => it.productName.trim().length > 0);
    const totalQty = items.reduce((s, it) => s + Math.max(1, Math.round(Number(it.quantity) || 1)), 0);
    const totalValue = Math.round(
      items.reduce(
        (s, it) => s + Math.max(1, Math.round(Number(it.quantity) || 1)) * (Number(String(it.unitPrice || '').replace(/[^0-9.]/g, '')) || 0),
        0
      )
    );
    const summaryName = nonEmpty.length > 1
      ? `${nonEmpty.length} Products: ${nonEmpty.map((it) => `${it.productName.trim()} (${Math.max(1, Math.round(Number(it.quantity) || 1))})`).join(' + ')}`
      : (nonEmpty[0]?.productName.trim() || '');
    const combinedSpecs = nonEmpty
      .map((it) => (it.customSpecs.trim() ? (nonEmpty.length > 1 ? `${it.productName.trim()}: ${it.customSpecs.trim()}` : it.customSpecs.trim()) : ''))
      .filter(Boolean)
      .join(' | ');

    const shouldAutoTotal = !prev.hasManualTotal;
    const autoTotalStr = totalValue > 0 ? String(totalValue) : '';

    return {
      ...prev,
      productItems: items,
      selectedProductCode: items[0]?.selectedProductCode || '',
      productName: summaryName,
      quantity: String(totalQty),
      customSpecs: combinedSpecs,
      probableValue: shouldAutoTotal ? autoTotalStr : prev.probableValue,
      expectedPoValue: shouldAutoTotal ? autoTotalStr : prev.expectedPoValue
    };
  };

  const handleAddProductItem = () => {
    setDirectLeadForm((prev: any) =>
      recalculateItemsIntoForm(prev, [...(prev.productItems || [createEmptyProductItem()]), createEmptyProductItem()])
    );
  };

  const handleRemoveProductItem = (idx: number) => {
    setDirectLeadForm((prev: any) => {
      const current = prev.productItems || [createEmptyProductItem()];
      if (current.length <= 1) return prev;
      const nextItems = current.filter((_: any, i: number) => i !== idx);
      return recalculateItemsIntoForm(prev, nextItems);
    });
  };

  const handleUpdateProductItem = (idx: number, patch: Partial<DirectLeadProductItem>) => {
    setDirectLeadForm((prev: any) => {
      const current = [...(prev.productItems || [createEmptyProductItem()])];
      current[idx] = { ...current[idx], ...patch };
      return recalculateItemsIntoForm(prev, current);
    });
  };

  const handleMasterProductItemSelect = (idx: number, prod: Product) => {
    const detected = detectPresetForProduct(prod.name, prod.itemCode);
    setDirectLeadForm((prev: any) => {
      const current = [...(prev.productItems || [createEmptyProductItem()])];
      const existing = current[idx] || createEmptyProductItem();
      current[idx] = {
        ...existing,
        selectedProductCode: prod.itemCode,
        productName: prod.name,
        unitPrice: prod.basePrice ? String(Math.round(prod.basePrice * 1.18)) : '',
        hsnCode: prod.hsnCode || detected.defaultHsn || '84279000'
      };
      return recalculateItemsIntoForm(prev, current);
    });
  };

  const handleProductItemSelection = (idx: number, code: string) => {
    setDirectLeadForm((prev: any) => {
      const current = [...(prev.productItems || [createEmptyProductItem()])];
      const existing = current[idx] || createEmptyProductItem();

      if (!code) {
        current[idx] = { ...existing, selectedProductCode: '', productName: '', unitPrice: '' };
        return recalculateItemsIntoForm(prev, current);
      }

      if (code === 'CUSTOM_EQUIPMENT') {
        current[idx] = {
          ...existing,
          selectedProductCode: code,
          productName: existing.productName || 'Custom Engineered Material Handling Equipment',
          hsnCode: existing.hsnCode || '84289090'
        };
        return recalculateItemsIntoForm(prev, current);
      }

      const master = masterProducts.find(p => p.itemCode === code || p.id === code);
      if (master) {
        const detected = detectPresetForProduct(master.name, master.itemCode);
        current[idx] = {
          ...existing,
          selectedProductCode: master.itemCode,
          productName: master.name,
          unitPrice: master.basePrice ? String(Math.round(master.basePrice * 1.18)) : '',
          hsnCode: master.hsnCode || detected.defaultHsn || '84279000'
        };
        return recalculateItemsIntoForm(prev, current);
      }

      const preset = STANDARD_PRODUCT_PRESETS.find(p => p.code === code);
      if (preset) {
        const detected = detectPresetForProduct(preset.name, preset.code);
        current[idx] = {
          ...existing,
          selectedProductCode: code,
          productName: preset.name,
          unitPrice: preset.rate ? String(Math.round(preset.rate * 1.18)) : '',
          hsnCode: preset.hsnCode || detected.defaultHsn || '84279000'
        };
        return recalculateItemsIntoForm(prev, current);
      }

      return prev;
    });
  };

  const handleResetAutoTotal = () => {
    setDirectLeadForm((prev: any) => recalculateItemsIntoForm({ ...prev, hasManualTotal: false }, prev.productItems || []));
  };

  const handleAssignedSalesmanChange = (rep: string) => {
    const user = salesTeam.find(u => u.name.trim().toLowerCase() === rep.trim().toLowerCase()) || salesTeam.find(u => u.name === rep);
    setDirectLeadForm((prev: any) => ({
      ...prev,
      assignedTo: rep,
      assignedUserId: user?.id || prev.assignedUserId,
      senderEmail: user?.email || SALES_EMAIL_MAP[rep] || prev.senderEmail
    }));
  };

  const handleFollowupDaysChange = (days: number) => {
    const nextDate = getInitialFollowupDate(days);
    setDirectLeadForm((prev: any) => ({
      ...prev,
      followupIntervalDays: days,
      nextFollowupDate: nextDate
    }));
  };

  const handleCreateDirectLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const isIntro = directLeadForm.leadPurpose === 'INTRODUCTION';

    const rawItems: DirectLeadProductItem[] = Array.isArray(directLeadForm.productItems) && directLeadForm.productItems.length > 0
      ? directLeadForm.productItems
      : [{
          selectedProductCode: directLeadForm.selectedProductCode || '',
          productName: directLeadForm.productName || '',
          quantity: directLeadForm.quantity || '1',
          unitPrice: '',
          customSpecs: directLeadForm.customSpecs || '',
          hsnCode: '84279000'
        }];

    const validItems = rawItems
      .filter((it) => String(it.productName || '').trim().length > 0)
      .map((it) => ({
        selectedProductCode: it.selectedProductCode || '',
        productName: String(it.productName).trim(),
        quantity: Math.max(1, Math.round(Number(String(it.quantity || '1').replace(/[^0-9.]/g, '')) || 1)),
        unitPrice: Math.max(0, Number(String(it.unitPrice || '').replace(/[^0-9.]/g, '')) || 0),
        customSpecs: String(it.customSpecs || '').trim(),
        hsnCode: it.hsnCode || '84279000'
      }));

    if (!directLeadForm.buyerName?.trim()) {
      alert('Contact Person Name is required.');
      return;
    }

    if (!isIntro && validItems.length === 0) {
      alert('Contact Person Name and at least one Product Name are required for Equipment Quotation.');
      return;
    }

    const finalProductItems = isIntro && validItems.length === 0
      ? [{
          selectedProductCode: '',
          productName: 'Company Introduction & General MHE Catalog',
          quantity: 1,
          unitPrice: 0,
          customSpecs: 'Official 2026 Company Introduction Letter & Catalogs (4 files)',
          hsnCode: '84279000'
        }]
      : validItems;

    try {
      setIsSubmittingDirectLead(true);
      const matchedSalesRep = !isAdmin && currentUser
        ? currentUser
        : salesTeam.find(u => u.name.toLowerCase() === String(directLeadForm.assignedTo || '').trim().toLowerCase());

      const res = await axios.post('/api/leads', {
        ...directLeadForm,
        leadPurpose: isIntro ? 'INTRODUCTION' : 'QUOTATION',
        createQuotationNow: isIntro ? false : directLeadForm.createQuotationNow,
        productName: isIntro && validItems.length === 0 ? 'Company Introduction & General MHE Catalog' : directLeadForm.productName,
        productItems: finalProductItems,
        assignedTo: !isAdmin && currentUser ? currentUser.name : directLeadForm.assignedTo,
        assignedUserId: matchedSalesRep?.id || undefined
      });

      const newLead = res.data.lead;
      let extraMsg = '';

      // If intro email dispatch requested
      if (isIntro && directLeadForm.sendIntroImmediately && directLeadForm.email && newLead?.id) {
        try {
          const introRes = await axios.post(`/api/leads/${newLead.id}/send-introduction-email`);
          extraMsg = `\n\n📧 ${introRes.data.message || 'Introduction letter and catalogs dispatched to ' + directLeadForm.email}`;
        } catch (introErr: any) {
          extraMsg = `\n\n⚠️ Lead saved, but intro email could not be sent: ${introErr.response?.data?.error || introErr.message}`;
        }
      } else if (res.data.quotation) {
        const linkedQuoteNum = res.data.quotation?.quotationNumber || directLeadForm.quotationRef;
        extraMsg = `\n\n📄 Linked Formal Quotation ${linkedQuoteNum} (${directLeadForm.quotationFormat}) generated in CPQ Engine with ${validItems.length} product item(s).`;
      }

      alert(`✅ ${isIntro ? 'Company Introduction Lead' : 'Direct / Reference Lead'} registered successfully!${extraMsg}`);
      setIsAddDirectLeadModalOpen(false);

      // Reset form to clean state with fresh quotation number
      const todayStr = new Date().toISOString().split('T')[0];
      setDirectLeadForm({
        buyerName: '',
        companyName: '',
        phone: '',
        email: '',
        city: 'Pune',
        state: 'Maharashtra',
        source: 'REFERENCE',
        leadType: 'DIRECT',
        leadPurpose: 'INTRODUCTION',
        sendIntroImmediately: true,
        referredBy: '',
        selectedProductCode: '',
        productName: '',
        customSpecs: '',
        quantity: '1',
        hasManualTotal: false,
        productItems: [createEmptyProductItem()],
        probableValue: '',
        quotationRef: '',
        quotationDate: todayStr,
        inquiryDate: todayStr,
        expectedPoValue: '',
        expectedPoDate: '',
        assignedTo: !isAdmin && currentUser ? currentUser.name : (salesTeam[0]?.name || 'YOGESH PATIL'),
        senderEmail: !isAdmin && currentUser ? (currentUser.email || 'marketing@aguatech.in') : (salesTeam[0]?.email || 'marketing@aguatech.in'),
        pipelineStage: 'CONTACTED',
        notes: '',
        followupType: 'AUTO',
        followupIntervalDays: 7,
        nextFollowupDate: getInitialFollowupDate(7),
        createQuotationNow: false,
        quotationFormat: 'STANDARD'
      });
      setSelectedExistingCustomer(null);
      setIsCustomerSuggestionsOpen(false);
      fetchLeads();
    } catch (err: any) {
      alert(`Failed to save lead: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSubmittingDirectLead(false);
    }
  };

  const handleImportStatement = async () => {
    if (!statementCsvText.trim()) {
      alert('Please paste the Excel CSV data from the salesman statement.');
      return;
    }
    try {
      setIsImportingStatement(true);
      const res = await axios.post('/api/leads/import-salesman-statement', {
        csvText: statementCsvText,
        defaultSalesPerson: !isAdmin && currentUser ? currentUser.name : statementSalesPerson,
        defaultAssignedUserId: !isAdmin && currentUser ? currentUser.id : undefined
      });
      alert(res.data.message || `Successfully synchronized ${res.data.importedCount} records into pipeline!`);
      setIsImportStatementModalOpen(false);
      setStatementCsvText('');
      fetchLeads();
    } catch (err: any) {
      alert(`Import error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsImportingStatement(false);
    }
  };

  const todayTimestamp = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }, []);

  const getFollowupInfo = useCallback((lead: Lead) => {
    if (lead.followupType === 'AUTO') {
      return {
        label: lead.autoFollowupStopped ? 'Auto Followup Done' : `⚡ Auto #${(lead.autoFollowupCount || 0) + 1}`,
        sub: lead.autoFollowupStopped ? 'Customer Replied' : 'AI Sequence Active',
        color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
      };
    }
    if (!lead.nextFollowupDate) {
      return {
        label: 'No Follow-Up Set',
        sub: 'Click to schedule',
        color: 'bg-slate-800 text-slate-400 border-slate-700'
      };
    }
    const due = new Date(lead.nextFollowupDate);
    const dueDate = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.round((dueDate.getTime() - todayTimestamp) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: `🔴 Overdue (${Math.abs(diffDays)}d)`,
        sub: due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        color: 'bg-rose-500/15 text-rose-400 border-rose-500/40 font-bold'
      };
    }
    if (diffDays === 0) {
      return {
        label: '🟡 Due Today',
        sub: 'Call / Action Due',
        color: 'bg-amber-500/15 text-amber-400 border-amber-500/40 font-bold'
      };
    }
    return {
      label: `🟢 Due in ${diffDays}d`,
      sub: due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    };
  }, [todayTimestamp]);

  // Open lead details drawer with instant UI feedback and async detail population
  const handleOpenLeadDrawer = useCallback(async (lead: Lead) => {
    setSelectedLead(lead);
    try {
      const res = await axios.get(`/api/leads/${lead.id}`);
      if (res.data?.lead) {
        setSelectedLead((prev) => (prev && prev.id === lead.id ? res.data.lead : prev));
      }
    } catch (e) {
      console.warn('Could not fetch full lead details:', e);
    }
  }, []);

  // Show ALL leads to everyone by default so the full sales & billing team sees total company volume;
  // individual sales reps can filter to "My Leads" or select their name in the Sales Engineer filter at any time.
  useEffect(() => {
    setSelectedLead(null);
    setFirstResponseModalLead(null);
    setFilterAssignee('ALL');
    if (currentUser && currentUser.role !== 'ADMIN') {
      setStatementSalesPerson(currentUser.name);
      setDirectLeadForm((prev: any) => ({
        ...prev,
        assignedTo: currentUser.name,
        senderEmail: currentUser.email || prev.senderEmail
      }));
    }
  }, [currentUser?.id, currentUser?.role]);

  // Calculate my assigned leads count
  const myLeadsCount = useMemo(() => {
    if (!currentUser) return 0;
    return leads.filter(l => matchesLeadOwner(l, currentUser.id, currentUser.name)).length;
  }, [leads, currentUser, matchesLeadOwner]);

  // Periodic polling for Auto-Dispatch & Daily Email Quota stats (every 20s)
  useEffect(() => {
    fetchAutoDispatchSettings();
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchAutoDispatchSettings();
      }
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    fetchLeads();
    fetchSalesTeam();
    const interval = setInterval(() => {
      if (!firstResponseModalLead && !reassignModalLead && !followupModalLead && !quickApprovalLead && !selectedLead && !document.hidden) {
        fetchLeads();
        fetchAutoDispatchSettings();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [activeStageTab, filterSource, filterLeadType, debouncedSearch, filterAssignee, filterFollowup, leadsLoadLimit, currentUser?.id, currentUser?.role]);

  const fetchSalesTeam = async () => {
    try {
      const res = await axios.get('/api/users/sales-team');
      if (res.data?.team) {
        setSalesTeam(res.data.team);
        if (res.data.team.length > 0) {
          setStatementSalesPerson((prev) => (prev === 'AVP' || !prev ? res.data.team[0].name : prev));
        }
      }
    } catch (e) {
      console.warn('Could not fetch sales team:', e);
    }
  };

  const fetchAutoDispatchSettings = async () => {
    try {
      const res = await axios.get('/api/leads/config/auto-dispatch');
      if (res.data) {
        setAutoDispatchSettings(res.data);
      }
    } catch (e) {
      console.warn('Could not fetch auto-dispatch settings:', e);
    }
  };

  const handleToggleAutoDispatch = async () => {
    try {
      const newEnabled = !autoDispatchSettings.autoDispatchEnabled;
      const res = await axios.post('/api/leads/config/auto-dispatch', {
        autoDispatchEnabled: newEnabled,
        autoDispatchMode: newEnabled ? 'AUTO_SEND' : 'REVIEW_FIRST'
      });
      setAutoDispatchSettings(res.data);
      setActionNotice(newEnabled ? '⚡ Auto-Dispatch set to LIVE' : '🛡️ Auto-Dispatch PAUSED (Safe Review Mode)');
      setTimeout(() => setActionNotice(null), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  const openFirstResponseModal = async (lead: Lead) => {
    setFirstResponseModalLead(lead);
    setLoadingFirstResponse(true);
    setCopiedWhatsApp(false);
    try {
      const res = await axios.get(`/api/leads/${lead.id}/first-response`);
      const pkg = res.data.firstResponse;
      setFirstResponseData(pkg);
      if (pkg?.isOlderThan3Months || pkg?.isOlderThan2Months) {
        setFirstResponseTab('reengage');
      } else {
        setFirstResponseTab('email');
      }
    } catch (e) {
      console.error('Failed to load first response:', e);
    } finally {
      setLoadingFirstResponse(false);
    }
  };

  const openTemplatesLibrary = async () => {
    setShowTemplatesLibrary(true);
    if (!templatesLibrary) {
      try {
        const res = await axios.get('/api/leads/config/templates');
        setTemplatesLibrary(res.data.profiles);
      } catch (e) {
        console.error('Failed to load templates library:', e);
      }
    }
  };

  const handleSendFirstEmail = async (leadId: string, forceResend: boolean = false) => {
    setIsSendingFirstEmail(true);
    try {
      const res = await axios.post(`/api/leads/${leadId}/send-first-email`, { forceResend });
      setActionNotice(res.data.message || (forceResend ? '✅ Technical Specifications email resent successfully!' : 'Email dispatched successfully!'));
      setTimeout(() => setActionNotice(null), 5000);
      fetchLeads();
      setFirstResponseModalLead(null);
    } catch (e: any) {
      alert('Error: ' + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingFirstEmail(false);
    }
  };

  const handleSendFirstWhatsApp = async (leadId: string) => {
    setIsSendingFirstWhatsApp(true);
    try {
      const res = await axios.post(`/api/leads/${leadId}/send-first-whatsapp`, {});
      setActionNotice(res.data.message || '🛡️ [Safe Testing Mode Active]: Simulated WhatsApp outreach saved to discussion history. No message sent.');
      setTimeout(() => setActionNotice(null), 5000);
      fetchLeads();
      setFirstResponseModalLead(null);
    } catch (e: any) {
      alert('Error: ' + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingFirstWhatsApp(false);
    }
  };

  const handleSendReengageEmail = async (leadId: string) => {
    setIsSendingReengage(true);
    try {
      const res = await axios.post(`/api/leads/${leadId}/send-reengage-email`, {});
      setActionNotice(res.data.message || '🛡️ [Safe Testing Mode Active]: Simulated 2026 Portfolio draft saved to discussion history. No email sent.');
      setTimeout(() => setActionNotice(null), 5000);
      fetchLeads();
      setFirstResponseModalLead(null);
    } catch (e: any) {
      alert('Error: ' + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingReengage(false);
    }
  };

  const handleCopyWhatsApp = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedWhatsApp(true);
    setTimeout(() => setCopiedWhatsApp(false), 2500);
  };

  const getLeadWhatsAppWebUrl = (lead: Lead) => {
    if (!lead.phone) return 'https://web.whatsapp.com';
    const digits = lead.phone.replace(/[^0-9]/g, '');
    const cleanPhone = digits.length === 10 ? '91' + digits : (digits.length === 11 && digits.startsWith('0') ? '91' + digits.slice(1) : digits);
    const buyerName = lead.buyerName || 'Valued Client';
    const company = lead.companyName ? ` (${lead.companyName})` : '';
    const product = lead.productName || 'Material Handling Equipment';
    const parsedItems = parseLeadProductItems(lead);
    const multiProductBlock = parsedItems.length > 1
      ? `\n📦 *Requested Products (${parsedItems.length} Items):*\n${parsedItems.map((it, idx) => `${idx + 1}. *${it.productName}* — Qty: ${it.quantity}${it.customSpecs ? ` _(${it.customSpecs})_` : ''}`).join('\n')}\n`
      : '';

    // Strictly resolve assigned representative's exact credentials
    const repUser = lead.assignedUser || (lead.assignedUserId ? salesTeam.find(u => u.id === lead.assignedUserId) : undefined);
    const repName = repUser?.name || lead.assignedTo || (currentUser && currentUser.role !== 'ADMIN' ? currentUser.name : 'Sales Engineering Team');
    const repPhone = repUser?.whatsappPhone || repUser?.phone || (currentUser && currentUser.role !== 'ADMIN' ? (currentUser.whatsappPhone || currentUser.phone) : '+91-7030914657') || '+91-7030914657';
    const repDesignation = repUser?.designation || (currentUser && currentUser.role !== 'ADMIN' ? currentUser.designation : 'Sales Engineer (Material Handling Equipment)') || 'Sales Engineer (Material Handling Equipment)';
    const repEmail = repUser?.email || (currentUser && currentUser.role !== 'ADMIN' ? currentUser.email : 'marketing@aguatech.in') || 'marketing@aguatech.in';

    const text = 
`*AGUATECH ENGINEERS PVT. LTD.*
_Authorized Dealer: DINGLI (Access Platforms) | Authorized Distributor: STAKON (Stackers & BOPT)_
125% Load Tested | Precision MHE Engineering (Wagholi, Pune)

Dear *${buyerName}*${company},

Greetings from Aguatech Engineers Pvt. Ltd.!
This is *${repName}* (${repDesignation}) following up on your inquiry on *${lead.source || 'TradeIndia'}* for *${product}*.
${multiProductBlock}
In addition to our custom in-house manufacturing, we are Authorized Dealers for *DINGLI* (Brand New 2026 Scissor & Boom Lifts up to 40m) and *STAKON* (Full Electric Walkie & Stand-on Stackers, BOPT).

🌐 *View Product Range & Photos:*
• TradeIndia: https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/
• IndiaMART: https://www.indiamart.com/aguatechengineers/
• Complete 2026 Catalog: https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf
• Corporate Website: https://www.aguatech.in/

📲 *Connect & Follow Us Online:*
• Instagram: https://www.instagram.com/team_aepl/
• LinkedIn: https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/
• Facebook: https://www.facebook.com/aguatechengineers

📋 *To provide you with an exact quotation and drawing, please reply with:*
1️⃣ What is your required payload capacity (e.g. 500 Kg, 1 Ton, 2 Ton)?
2️⃣ What are the required platform dimensions / lift height?
3️⃣ Delivery site location?

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*AGUATECH ENGINEERS PVT. LTD.*
Direct Mobile / WhatsApp: *${repPhone}*
Email: ${repEmail}${repEmail !== 'marketing@aguatech.in' ? ' | marketing@aguatech.in' : ''}
Works: Wagholi, Pune | Website: https://www.aguatech.in/`;

    return `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`;
  };

  const fetchLeads = async () => {
    if (!currentUser) return;
    try {
      setIsLoadingLeads(true);
      const params: any = {};
      if (filterSource !== 'ALL') params.source = filterSource;
      if (filterLeadType !== 'ALL') params.leadType = filterLeadType;
      if (activeStageTab !== 'ALL') params.stage = activeStageTab;
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterAssignee === 'MY_LEADS') {
        params.assignedUserId = currentUser.id;
      } else if (filterAssignee !== 'ALL') {
        params.assignedUserId = filterAssignee;
      }
      if (filterFollowup !== 'ALL') {
        params.followupFilter = filterFollowup;
      }
      params.limit = leadsLoadLimit;

      const res = await axios.get('/api/leads', { params });
      if (res.data.leads) {
        const fetchedLeads: Lead[] = res.data.leads;
        setLeads(fetchedLeads);
        if (res.data.stageCounts) setServerStageCounts(res.data.stageCounts);
        if (res.data.directCount !== undefined) setDirectCount(res.data.directCount);
        if (res.data.buyLeadCount !== undefined) setBuyLeadCount(res.data.buyLeadCount);
        if (selectedLead) {
          const updated = fetchedLeads.find((l: Lead) => l.id === selectedLead.id);
          if (updated) {
            setSelectedLead((prev: Lead | null) =>
              prev && prev.id === updated.id ? { ...prev, ...updated } : prev
            );
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setIsLoadingLeads(false);
    }
  };

  const handleManagerApproveFromCRM = async () => {
    if (!quickApprovalLead) return;
    try {
      setIsExecutingQuickApproval(true);
      await axios.post(`/api/quotations/${quickApprovalLead.quote.id}/approve-manager`, {
        managerName: currentUser?.name || 'Sales Manager',
        notes: quickApprovalNotes || 'Approved commercial and technical scope.'
      });
      alert(`Stage 1 Approval granted! Quotation ${quickApprovalLead.quote.quotationNumber} forwarded to Management for Stage 2 sign-off.`);
      setQuickApprovalLead(null);
      setQuickApprovalNotes('');
      await fetchLeads();
    } catch (err: any) {
      alert(`Approval error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsExecutingQuickApproval(false);
    }
  };

  const handleManagementApproveFromCRM = async () => {
    if (!quickApprovalLead) return;
    try {
      setIsExecutingQuickApproval(true);
      const res = await axios.post(`/api/quotations/${quickApprovalLead.quote.id}/approve-management`, {
        adminName: currentUser?.name || 'Managing Director',
        notes: quickApprovalNotes || 'Final Management sign-off granted.'
      });
      const sync = res.data.productMasterSync;
      let syncMsg = '';
      if (sync && (sync.created?.length > 0 || sync.updated?.length > 0)) {
        const parts = [];
        if (sync.created?.length > 0) parts.push(`Added ${sync.created.length} new product(s) to Master`);
        if (sync.updated?.length > 0) parts.push(`Updated ${sync.updated.length} existing product(s) in Master`);
        syncMsg = `\n\nProduct Master Sync: ${parts.join(', ')}`;
      }
      alert(`Stage 2 Final Sign-Off granted! Quotation ${quickApprovalLead.quote.quotationNumber} is now APPROVED for client dispatch!${syncMsg}`);
      const approvedLead = quickApprovalLead.lead;
      const approvedQuote = quickApprovalLead.quote;
      setQuickApprovalLead(null);
      setQuickApprovalNotes('');
      await fetchLeads();

      if (window.confirm(`Stage 2 Final Sign-Off granted! Quotation ${approvedQuote.quotationNumber} is now APPROVED for client dispatch!\n\nWould you like to open the Email Dispatch window now to send it to ${approvedLead.email || 'the customer'}?`)) {
        handleOpenDispatchQuotationModal(approvedLead, approvedQuote);
      }
    } catch (err: any) {
      alert(`Approval error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsExecutingQuickApproval(false);
    }
  };

  const handleRejectFromCRM = async () => {
    if (!quickApprovalLead) return;
    try {
      setIsExecutingQuickApproval(true);
      await axios.post(`/api/quotations/${quickApprovalLead.quote.id}/reject-approval`, {
        reviewerName: currentUser?.name || 'Reviewer',
        reviewerRole: currentUser?.role || 'MANAGER',
        reason: quickApprovalNotes || 'Revision required before approval.'
      });
      alert(`Quotation ${quickApprovalLead.quote.quotationNumber} returned to Draft state for revisions.`);
      setQuickApprovalLead(null);
      setQuickApprovalNotes('');
      await fetchLeads();
    } catch (err: any) {
      alert(`Rejection error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsExecutingQuickApproval(false);
    }
  };

  const handleSubmitForApprovalFromCRM = async (quoteId: string) => {
    try {
      await axios.post(`/api/quotations/${quoteId}/submit-for-approval`, {
        submittedByName: currentUser?.name || 'Sales Engineer'
      });
      alert('Quotation submitted for Stage 1 (Sales Manager) approval!');
      await fetchLeads();
    } catch (err: any) {
      alert(`Submission error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenDispatchQuotationModal = (lead: Lead, quote: any) => {
    setDispatchingQuotationLead({ lead, quote });
    const targetEmail = quote.customerEmail || lead.email || '';
    setDispatchRecipientEmail(targetEmail);
    setDispatchPlantId(quote.shippingAddressId || '');
    setDispatchPlantName(quote.plantName || '');
    if (existingCustomersList.length === 0) {
      axios.get('/api/masters/customers')
        .then((res) => { if (res.data?.customers) setExistingCustomersList(res.data.customers); })
        .catch(() => {});
    }

    // Auto-resolve assigned sales engineer and retain marketing@aguatech.in
    const matchedUser = lead.assignedUser || salesTeam.find(u => u.id === lead.assignedUserId || u.name.toLowerCase() === (lead.assignedTo || '').toLowerCase());
    const preferredSender =
      (matchedUser?.id && connectedSenderUsers.find((u) => u.id === matchedUser.id)?.id) ||
      (currentUser?.id && connectedSenderUsers.find((u) => u.id === currentUser.id)?.id) ||
      (currentUser?.email?.toLowerCase() === 'admin@aguatech.in'
        ? connectedSenderUsers.find((u) => u.email?.toLowerCase() === 'marketing@aguatech.in')?.id
        : undefined) ||
      'INFO_FALLBACK';
    setDispatchSenderUserId(preferredSender);
    const salesEmail = (matchedUser?.email || SALES_EMAIL_MAP[lead.assignedTo || ''] || '').trim().toLowerCase();

    const ccList = ['marketing@aguatech.in'];
    if (salesEmail && salesEmail.includes('@') && !ccList.includes(salesEmail)) {
      ccList.push(salesEmail);
    }
    setDispatchCcEmail(ccList.join(', '));
    setDispatchFormat(quote.specificationsNotes?.includes('TECHNO_COMMERCIAL') ? 'TECHNO_COMMERCIAL' : 'STANDARD');
    setDispatchSubject(`Quotation ${quote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`);
    setDispatchCoverNote(`Dear Sir / Madam,\n\nWe are pleased to submit our official quotation ${quote.quotationNumber} regarding your machinery requirement for ${lead.productName || 'Material Handling Equipment'}.\n\nPlease review our enclosed proposal and the commercial overview below. The official approved quotation document is attached in PDF for your kind evaluation and purchase order processing.\n\nOur engineering sales team is at your disposal for any technical or commercial clarifications.`);
  };

  const handleExecuteDispatchQuotation = async () => {
    if (!dispatchingQuotationLead) return;
    if (!dispatchRecipientEmail.trim()) {
      alert('Please enter a recipient customer email address.');
      return;
    }
    try {
      setIsDispatchingQuote(true);
      const quote = dispatchingQuotationLead.quote;
      const res = await axios.post(`/api/quotations/${quote.id}/send-to-customer`, {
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
        plantName: dispatchPlantName.trim() || undefined
      }, { timeout: 60000 });

      const savedPlant = res.data?.savedPlantInfo;
      const plantNote = savedPlant?.newlyAddedEmails?.length > 0
        ? `\n\n📌 Auto-saved ${savedPlant.newlyAddedEmails.length} email(s) to Plant "${savedPlant.plantName}" for future selection.`
        : (savedPlant?.plantName ? `\n\n🏭 Connected Plant: ${savedPlant.plantName}` : '');
      alert(`✅ Quotation ${quote.quotationNumber} queued for delivery to ${dispatchRecipientEmail}!\n\nSelected Format: ${dispatchFormat === 'STANDARD' ? 'Format 1 (Standard Commercial Offer)' : 'Format 2 (Techno-Commercial Engineering Offer)'}\n\nGoogle Workspace SMTP Relay is active. The Office Dispatcher is delivering the proposal to the client now!${plantNote}`);
      setDispatchingQuotationLead(null);
      await fetchLeads();
    } catch (err: any) {
      fetchLeads().catch(() => {});
      const msg = err.response?.data?.error || err.message;
      alert(
        msg === 'Network Error'
          ? 'Network connection interrupted while dispatching quotation. Please check if the quotation status already changed to SENT before retrying to avoid duplicate emails.'
          : `Error dispatching quotation: ${msg}`
      );
    } finally {
      setIsDispatchingQuote(false);
    }
  };

  const handleVerifyQuotationInGmailFromCRM = async (quote: any) => {
    try {
      setActionNotice(`Scanning Gmail mailbox for Quotation ${quote.quotationNumber}...`);
      const res = await axios.post(`/api/quotations/${quote.id}/verify-gmail`);
      if (res.data?.success && res.data?.verification?.found) {
        const m = res.data.verification.matchedEmail;
        alert(`✅ Verified in Gmail Mailbox!\n\nQuotation: ${quote.quotationNumber}\nSubject: ${m.subject}\nDate: ${m.formattedDate || m.date}\nRecipient: ${m.to}\nCC: ${m.cc || 'None'}\nGoogle Message-ID: ${m.messageId}\n\nStatus: ${m.summaryNote || 'Confirmed delivered in Google Workspace.'}`);
      } else {
        alert(`Gmail Verification Scan:\n${res.data?.verification?.message || 'Quotation email delivery is queued or being processed by the Office Dispatcher.'}`);
      }
    } catch (err: any) {
      alert(`Gmail verification error: ${err.response?.data?.error || err.message}`);
    }
  };

  // Stage-Based Reassignment RBAC:
  // - System Admin (ADMIN): Can reassign ANY lead to ANY staff member at ANY time/stage.
  // - Non-Admin Staff: Can freely pick or reassign ANY lead ONLY while in NEW or EMAIL_SENT stage.
  //   Once moved to CONTACTED or any later pipeline stage, only System Admin can reassign.
  const canReassignLead = useCallback((lead: Lead): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'ADMIN') return true;
    const effStage = getLeadEffectiveStage(lead);
    return effStage === 'NEW' || effStage === 'EMAIL_SENT';
  }, [currentUser, getLeadEffectiveStage]);

  const openReassignModal = async (lead: Lead) => {
    if (!canReassignLead(lead)) {
      const effStage = getLeadEffectiveStage(lead);
      alert(`Locked: This lead is already in "${effStage}" stage. Once contacted or moved forward in the pipeline, only a System Admin can reassign it.`);
      return;
    }
    setReassignModalLead(lead);
    setInternalReassignNotes('');
    const initialCandidates = isAdmin
      ? salesTeam
      : salesTeam.filter((u: any) => u.id !== lead.assignedUserId);
    const defaultInit = initialCandidates.find((u: any) => u.id === currentUser?.id)
      || initialCandidates.find((u: any) => u.id !== lead.assignedUserId)
      || initialCandidates[0]
      || salesTeam[0];
    setTargetAssigneeId(defaultInit?.id || '');
    try {
      const res = await axios.get('/api/users/sales-team');
      if (res.data?.team && res.data.team.length > 0) {
        setSalesTeam(res.data.team);
        const candidates = isAdmin
          ? res.data.team
          : res.data.team.filter((u: any) => u.id !== lead.assignedUserId);
        const diffUser = candidates.find((u: any) => u.id === currentUser?.id)
          || candidates.find((u: any) => u.id !== lead.assignedUserId)
          || candidates[0]
          || res.data.team[0];
        setTargetAssigneeId(diffUser?.id || '');
      }
    } catch (e) {
      console.warn('Could not refresh sales team on modal open:', e);
    }
  };

  const handleReassignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignModalLead || !targetAssigneeId) return;
    if (!canReassignLead(reassignModalLead)) {
      alert('Locked: Once a lead is Contacted or moved forward in the pipeline, only a System Admin can reassign it.');
      return;
    }
    if (reassignModalLead.assignedUserId && targetAssigneeId === reassignModalLead.assignedUserId) {
      alert('This lead is already assigned to that staff member. Please select a different person.');
      return;
    }
    if (!internalReassignNotes.trim()) {
      alert('Internal discussion note is mandatory for reassignment.');
      return;
    }
    try {
      setIsReassigning(true);
      await axios.post(`/api/leads/${reassignModalLead.id}/reassign`, {
        targetUserId: targetAssigneeId,
        internalNotes: internalReassignNotes.trim(),
        reassignedByUserId: currentUser?.id,
        reassignedByName: currentUser?.name || 'Sales Engineer',
        reassignedByRole: currentUser?.role || 'SALES'
      });
      setActionNotice('✅ Lead successfully reassigned with internal handoff notes.');
      setTimeout(() => setActionNotice(null), 4000);
      setReassignModalLead(null);
      setInternalReassignNotes('');
      fetchLeads();
    } catch (err: any) {
      alert(`Reassignment failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsReassigning(false);
    }
  };

  const openFollowupModal = (lead: Lead) => {
    setFollowupModalLead(lead);
    setFollowupMode((lead.followupType as any) || 'MANUAL');
    setFollowupDueDays(lead.followupDueDays || 3);
    setCustomFollowupDate('');
    setFollowupNotes(lead.followupNotes || '');
    setFollowupOutcomeType('CALL_CONNECTED');
    setFollowupOutcomeNotes('');
    setScheduleNextFollowupDays(null);
  };

  const handleFollowupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followupModalLead) return;
    try {
      setIsSavingFollowup(true);
      await axios.post(`/api/leads/${followupModalLead.id}/followup`, {
        followupType: followupMode,
        dueDays: followupDueDays,
        customDate: customFollowupDate || undefined,
        notes: followupNotes.trim(),
        updatedByName: currentUser?.name || 'Sales Engineer',
        updatedByRole: currentUser?.role || 'SALES'
      });
      setActionNotice(`✅ Follow-up cadence updated (${followupMode}).`);
      setTimeout(() => setActionNotice(null), 4000);
      setFollowupModalLead(null);
      fetchLeads();
    } catch (err: any) {
      alert(`Failed to save follow-up: ${err.message}`);
    } finally {
      setIsSavingFollowup(false);
    }
  };

  const handleCompleteFollowup = async () => {
    if (!followupModalLead) return;
    try {
      setIsSavingFollowup(true);
      await axios.post(`/api/leads/${followupModalLead.id}/followup-complete`, {
        outcomeType: followupOutcomeType,
        notes: followupOutcomeNotes.trim(),
        scheduleNextDays: scheduleNextFollowupDays,
        completedByName: currentUser?.name || 'Sales Engineer'
      });
      setActionNotice('✅ Follow-up outcome logged and cycle updated.');
      setTimeout(() => setActionNotice(null), 4000);
      setFollowupModalLead(null);
      fetchLeads();
    } catch (err: any) {
      alert(`Failed to complete follow-up: ${err.message}`);
    } finally {
      setIsSavingFollowup(false);
    }
  };

  const handleStageChange = async (leadId: string, newStage: string) => {
    try {
      await axios.patch(`/api/leads/${leadId}/stage`, { stage: newStage });
      const typedStage = newStage as Lead['pipelineStage'];
      setSelectedLead((prev) => (prev && prev.id === leadId ? { ...prev, pipelineStage: typedStage } : prev));
      setFirstResponseModalLead((prev) => (prev && prev.id === leadId ? { ...prev, pipelineStage: typedStage } : prev));
      fetchLeads();
    } catch (err) {
      console.error('Failed to change stage:', err);
    }
  };

  const handleAddNote = async () => {
    if (!selectedLead || !noteContent.trim()) return;
    const trimmed = noteContent.trim();
    try {
      const res = await axios.post(`/api/leads/${selectedLead.id}/activities`, {
        type: 'NOTE',
        summary: currentUser ? `Engineering Sales Note — ${currentUser.name}` : 'Engineering Sales Note',
        content: trimmed
      });
      setNoteContent('');
      if (res.data?.activity) {
        setSelectedLead((prev) =>
          prev
            ? {
                ...prev,
                activities: [res.data.activity, ...(prev.activities || [])]
              }
            : prev
        );
      }
      fetchLeads();
    } catch (err) {
      console.error('Failed to add note:', err);
    }
  };

  const handleOpenEditLead = (lead: Lead) => {
    setEditingLead(lead);
    setEditLeadForm({
      buyerName: lead.buyerName || '',
      companyName: lead.companyName || '',
      email: lead.email || '',
      phone: lead.phone || '',
      city: lead.city || '',
      state: lead.state || '',
      productName: lead.productName || '',
      pipelineStage: lead.pipelineStage || 'NEW',
      notes: lead.notes || ''
    });
  };

  const handleSaveEditLead = async () => {
    if (!editingLead) return;
    if (!editLeadForm.buyerName.trim()) {
      alert('Buyer / Contact Person Name is required.');
      return;
    }
    try {
      setIsSavingEditLead(true);
      const res = await axios.patch(`/api/leads/${editingLead.id}`, {
        ...editLeadForm,
        editorName: currentUser?.name || 'Sales Operations'
      });
      if (res.data?.lead) {
        const updated = res.data.lead;
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? { ...l, ...updated } : l)));
        setSelectedLead((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
        setActionNotice(`✅ Contact information for "${updated.buyerName}" updated successfully.`);
        setTimeout(() => setActionNotice(null), 4000);

        // If email was changed, check for immediate intro dispatch prompt
        const oldEmail = (editingLead.email || '').toLowerCase().trim();
        const newEmail = (editLeadForm.email || '').toLowerCase().trim();
        if (newEmail && newEmail !== oldEmail) {
          setJustUpdatedLeadForIntro(updated);
        } else {
          setJustUpdatedLeadForIntro(null);
        }

        setEditingLead(null);
      }
    } catch (err: any) {
      console.error('Failed to update lead:', err);
      alert('Failed to update lead: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsSavingEditLead(false);
    }
  };

  const handleSendCustomWhatsApp = async () => {
    if (!selectedLead || !selectedLead.phone || !customWhatsAppMsg) return;
    setIsSendingWhatsApp(true);
    try {
      await axios.post(`/api/leads/${selectedLead.id}/send-whatsapp`, {
        message: customWhatsAppMsg
      });
      setCustomWhatsAppMsg('');
      fetchLeads();
      alert('WhatsApp message dispatched successfully!');
    } catch (err: any) {
      alert(`WhatsApp error: ${err.message}`);
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  // Filter leads based on source, search query, and active stage tab with memoization
  const filteredLeads = useMemo(() => {
    return leads
      .filter((l) => {
        if (activeStageTab !== 'ALL') {
          const effStage = getLeadEffectiveStage(l);
          if (activeStageTab === 'QUOTATION_SENT') {
            if (effStage !== 'QUOTATION_SENT' && effStage !== 'QUOTATION_APPROVED' && l.pipelineStage !== 'QUOTATION_SENT' && l.pipelineStage !== 'QUOTATION_APPROVED') {
              return false;
            }
          } else if (activeStageTab === 'QUOTATION_DRAFT') {
            if (effStage !== 'QUOTATION_DRAFT' && effStage !== 'QUOTATION_PREPARED' && l.pipelineStage !== 'QUOTATION_DRAFT' && l.pipelineStage !== 'QUOTATION_PREPARED') {
              return false;
            }
          } else if (effStage !== activeStageTab && l.pipelineStage !== activeStageTab) {
            return false;
          }
        }
        if (filterSource !== 'ALL' && l.source !== filterSource) {
          return false;
        }
        if (filterLeadType !== 'ALL' && l.leadType !== filterLeadType) {
          return false;
        }
        if (filterAssignee === 'MY_LEADS' && currentUser) {
          if (!matchesLeadOwner(l, currentUser.id, currentUser.name)) return false;
        } else if (filterAssignee !== 'ALL') {
          const filterUserObj = salesTeam.find(u => u.id === filterAssignee);
          if (!matchesLeadOwner(l, filterAssignee, filterUserObj?.name)) return false;
        }
        if (filterFollowup !== 'ALL') {
          const info = getFollowupInfo(l);
          if (filterFollowup === 'OVERDUE' && !info.label.includes('Overdue')) return false;
          if (filterFollowup === 'DUE_TODAY' && !info.label.includes('Due Today')) return false;
          if (filterFollowup === 'UPCOMING' && !info.label.includes('Due in')) return false;
          if (filterFollowup === 'AUTO' && l.followupType !== 'AUTO') return false;
          if (filterFollowup === 'MANUAL' && l.followupType !== 'MANUAL') return false;
        }
        if (debouncedSearch) {
          const q = debouncedSearch.toLowerCase();
          const matchName = l.buyerName?.toLowerCase().includes(q) || false;
          const matchCompany = l.companyName?.toLowerCase().includes(q) || false;
          const matchProduct = l.productName?.toLowerCase().includes(q) || false;
          const matchPhone = l.phone?.toLowerCase().includes(q) || false;
          return matchName || matchCompany || matchProduct || matchPhone;
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = getLeadDisplayDateTime(a).displayDate.getTime();
        const dateB = getLeadDisplayDateTime(b).displayDate.getTime();
        return dateB - dateA; // Strictly latest/newest inquiry first
      });
  }, [leads, activeStageTab, filterSource, filterLeadType, filterAssignee, filterFollowup, debouncedSearch, currentUser, getFollowupInfo, matchesLeadOwner, salesTeam, getLeadDisplayDateTime, getLeadEffectiveStage]);

  const getLeadModalRep = useCallback((lead: Lead, data?: any) => {
    const pkgRep = data?.assignedRep;
    const teamUser = lead.assignedUser || (lead.assignedUserId ? salesTeam.find(u => u.id === lead.assignedUserId) : undefined);
    const name = pkgRep?.name || teamUser?.name || (lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team' ? lead.assignedTo : undefined) || (currentUser && currentUser.role !== 'ADMIN' ? currentUser.name : 'Yogesh Patil');
    const phone = pkgRep?.phone || teamUser?.whatsappPhone || teamUser?.phone || (currentUser && currentUser.role !== 'ADMIN' ? (currentUser.whatsappPhone || currentUser.phone) : '+91-7030914657') || '+91-7030914657';
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10) || '7030914657';
    const designation = pkgRep?.designation || teamUser?.designation || (currentUser && currentUser.role !== 'ADMIN' ? currentUser.designation : 'Sales Engineer (Material Handling Equipment)') || 'Sales Engineer (Material Handling Equipment)';
    const email = pkgRep?.email || teamUser?.email || (currentUser && currentUser.role !== 'ADMIN' ? currentUser.email : 'marketing@aguatech.in') || 'marketing@aguatech.in';
    return { name, phone, cleanPhone, designation, email };
  }, [currentUser, salesTeam]);

  // Enterprise Pagination Controls
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedLeads = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredLeads.slice(start, start + pageSize);
  }, [filteredLeads, safeCurrentPage, pageSize]);

  // Pre-calculate counts for each stage tab with active filters in a single pass
  const stageCountsMap = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0 };
    leads.forEach((l) => {
      const matchSource = filterSource === 'ALL' || l.source === filterSource;
      const matchType = filterLeadType === 'ALL' || l.leadType === filterLeadType;
      if (matchSource && matchType) {
        counts.ALL = (counts.ALL || 0) + 1;
        const effStage = getLeadEffectiveStage(l);
        counts[effStage] = (counts[effStage] || 0) + 1;
        if (l.pipelineStage && l.pipelineStage !== effStage) {
          counts[l.pipelineStage] = (counts[l.pipelineStage] || 0) + 1;
        }
      }
    });
    return counts;
  }, [leads, filterSource, filterLeadType, getLeadEffectiveStage]);

  const getStageCount = (stageId: string) => {
    if (filterSource !== 'ALL' || filterLeadType !== 'ALL') {
      if (stageId === 'QUOTATION_SENT') {
        return (stageCountsMap.QUOTATION_SENT || 0) + (stageCountsMap.QUOTATION_APPROVED || 0);
      }
      return stageCountsMap[stageId] || 0;
    }
    if (stageId === 'ALL') {
      const serverTotal = Object.values(serverStageCounts).reduce((a, b) => a + b, 0);
      return serverTotal || stageCountsMap.ALL || leads.length;
    }
    if (stageId === 'QUOTATION_SENT') {
      const sent = serverStageCounts.QUOTATION_SENT !== undefined ? serverStageCounts.QUOTATION_SENT : (stageCountsMap.QUOTATION_SENT || 0);
      const approved = serverStageCounts.QUOTATION_APPROVED !== undefined ? serverStageCounts.QUOTATION_APPROVED : (stageCountsMap.QUOTATION_APPROVED || 0);
      return sent + approved;
    }
    if (serverStageCounts[stageId] !== undefined && serverStageCounts[stageId] > 0) {
      return serverStageCounts[stageId];
    }
    return stageCountsMap[stageId] || 0;
  };

  return (
    <div className="p-6 max-w-full mx-auto space-y-5">
      {/* ========================================================================= */}
      {/* STREAMLINED 2-ROW HEADER BAR                                              */}
      {/* ========================================================================= */}
      <div className="space-y-2.5">
        {/* ROW 1: Executive Title, Quick Search, View Mode, Actions & Engine Popover */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Left: Title + Loaded Count + Limit Selector */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>B2B Sales Pipeline</span>
            </h1>

            {/* Total / Loaded Leads Badge */}
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-bold border flex items-center gap-1.5 transition-all ${
                leadsLoadLimit === 'ALL'
                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/40 shadow-sm shadow-purple-500/10'
                  : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
              }`}
              title={
                leadsLoadLimit === 'ALL'
                  ? 'All inquiries from the database are currently loaded.'
                  : `Currently displaying ${leads.length} records. You can choose to load 1,000, 2,500, or All.`
              }
            >
              {isLoadingLeads && <RefreshCw className="w-3 h-3 animate-spin text-cyan-400" />}
              {directCount + buyLeadCount > leads.length && filterAssignee === 'ALL' && leadsLoadLimit !== 'ALL'
                ? `${(directCount + buyLeadCount).toLocaleString('en-IN')} Total (${leads.length} loaded)`
                : `${leads.length.toLocaleString('en-IN')} Total ${leadsLoadLimit === 'ALL' ? '(All Loaded)' : ''}`}
            </span>

            {/* Database Load Limit Segmented Selector */}
            <div className="inline-flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-0.5 text-xs shadow-inner">
              <span className="text-[10px] text-slate-400 font-semibold px-2 uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3 h-3 text-cyan-400" />
                <span>Limit:</span>
              </span>
              {[
                { value: 500, label: '500' },
                { value: 1000, label: '1,000' },
                { value: 2500, label: '2,500' },
                {
                  value: 'ALL',
                  label: `All (${(directCount + buyLeadCount > 0 ? directCount + buyLeadCount : 5761).toLocaleString('en-IN')})`
                }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLeadsLoadLimit(opt.value as any)}
                  disabled={isLoadingLeads}
                  className={`px-2 py-0.5 rounded-lg text-xs font-semibold transition-all ${
                    leadsLoadLimit === opt.value
                      ? 'bg-blue-600 text-white shadow-sm font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                  title={
                    opt.value === 'ALL'
                      ? 'Load full CRM database (all 5,761+ inquiries)'
                      : `Load first ${opt.value} inquiries for faster rendering`
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Search Box, View Switch, Action Buttons & Engine Status Popover */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Prominent Search Box */}
            <div className="relative w-56 sm:w-64 md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search buyer, phone, product..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 shadow-inner"
              />
            </div>

            {/* View Mode Toggle: List vs Kanban */}
            <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-0.5 text-xs">
              <button
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
                  viewMode === 'list' 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Full Window Table View"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">List</span>
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
                  viewMode === 'kanban' 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Pipeline Kanban View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kanban</span>
              </button>
            </div>

            {/* Action: Direct / Reference Lead */}
            <button
              onClick={handleOpenDirectLeadModal}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              title="Add Direct Inquiry, Customer Reference, or Networking Lead"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Lead</span>
            </button>

            {/* Action: Import Salesman Statement */}
            <button
              onClick={() => setIsImportStatementModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              title="Import Salesman Statement from Excel / CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>

            {/* Action: Tech Specs Library */}
            <button
              onClick={openTemplatesLibrary}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-all shadow-sm"
              title="Browse Technical Specifications, Questionnaires & Catalogs for all 7 product categories"
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">Tech Specs</span>
            </button>

            {/* Auto-Dispatch Live Toggle Button */}
            <button
              type="button"
              onClick={handleToggleAutoDispatch}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                autoDispatchSettings.autoDispatchEnabled
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
              }`}
              title="Click to toggle between Live Instant Auto-Sending and Safe Review Mode"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {autoDispatchSettings.autoDispatchEnabled ? 'Auto-Dispatch: LIVE' : 'Auto-Dispatch: PAUSED'}
              </span>
              <span className={`w-2 h-2 rounded-full ${autoDispatchSettings.autoDispatchEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            </button>

            {/* 📊 Informative Daily Quota & Fresh Queue Status Widget (Always Visible + Detailed Popover) */}
            <div className="relative" ref={enginePopoverRef}>
              <button
                type="button"
                onClick={() => {
                  fetchAutoDispatchSettings();
                  setIsEnginePopoverOpen(!isEnginePopoverOpen);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-300 flex items-center gap-2 shadow-sm transition-all text-left"
                title={`Daily Google Safe Quota: ${autoDispatchSettings.stats?.sentToday ?? 0}/${autoDispatchSettings.stats?.quotaLimit ?? 350} sent today (${autoDispatchSettings.stats?.remainingQuota ?? 350} remaining). Queue: ${autoDispatchSettings.stats?.pendingFreshCount ?? 0} fresh (≤3M), ${autoDispatchSettings.stats?.pendingBacklogCount ?? 0} backlog (>3M). Click for detailed controls.`}
              >
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-400 font-medium">Daily Quota:</span>
                <span className="font-mono font-bold text-cyan-300">
                  {autoDispatchSettings.stats?.sentToday ?? 0}/{autoDispatchSettings.stats?.quotaLimit ?? 350}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  ({autoDispatchSettings.stats?.remainingQuota ?? 350} left)
                </span>
                <span className="text-slate-600 hidden md:inline">|</span>
                <span className="text-emerald-400 font-semibold text-[11px] hidden md:inline" title="Fresh Inquiries <= 90 days waiting for 1st Technical Specs">
                  {autoDispatchSettings.stats?.pendingFreshCount ?? 0} Fresh (≤3M)
                </span>
                <span className="text-slate-600 hidden lg:inline">•</span>
                <span className="text-purple-400 font-semibold text-[11px] hidden lg:inline" title="Inquiries > 90 days waiting for 2026 Fresh Introduction">
                  {autoDispatchSettings.stats?.pendingBacklogCount ?? 0} Backlog (&gt;3M)
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isEnginePopoverOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Flyout Popover Menu with Detailed Breakdown & Controls */}
              {isEnginePopoverOpen && (
                <div className="absolute right-0 mt-2 w-84 bg-[#0c1424] border border-slate-700/90 rounded-2xl shadow-2xl p-4 z-50 animate-fade-in text-xs space-y-3.5 backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-cyan-400" />
                      <span className="font-bold text-white text-sm">Dispatch Engine Status</span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${autoDispatchSettings.autoDispatchEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
                      {autoDispatchSettings.autoDispatchEnabled ? 'LIVE' : 'REVIEW MODE'}
                    </span>
                  </div>

                  {/* Daily Quota Counter, Remaining & Reset */}
                  <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Daily Google Quota:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-cyan-300 text-sm">
                          {autoDispatchSettings.stats?.sentToday ?? 0} / {autoDispatchSettings.stats?.quotaLimit ?? 350}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ({autoDispatchSettings.stats?.remainingQuota ?? 350} left)
                        </span>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (window.confirm("Reset today's daily email quota counter back to 0/350?")) {
                              try {
                                const r = await axios.post('/api/leads/config/reset-daily-quota');
                                if (r.data?.stats) {
                                  setAutoDispatchSettings((prev: any) => ({ ...prev, stats: r.data.stats }));
                                }
                                setActionNotice('🔄 Daily email quota counter reset to 0/350.');
                                setTimeout(() => setActionNotice(null), 3000);
                              } catch (err: any) {
                                alert('Could not reset quota: ' + err.message);
                              }
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-cyan-300 rounded hover:bg-slate-800 transition-colors"
                          title="Reset Quota to 0/350"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, (((autoDispatchSettings.stats?.sentToday ?? 0) / (autoDispatchSettings.stats?.quotaLimit ?? 350)) * 100))}%` }}
                      />
                    </div>

                    {/* Queue Status */}
                    <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400">
                      <span className="text-emerald-400 font-semibold">
                        ⚡ {autoDispatchSettings.stats?.pendingFreshCount ?? 0} Fresh (≤3M)
                      </span>
                      <span className="text-purple-400 font-semibold">
                        📁 {autoDispatchSettings.stats?.pendingBacklogCount ?? 0} Backlog (&gt;3M)
                      </span>
                    </div>
                  </div>

                  {/* Day/Night Schedule Mode */}
                  {autoDispatchSettings.stats?.timeInfo?.modeLabel && (
                    <div className="text-[11px] text-cyan-300 bg-cyan-950/40 px-3 py-2 rounded-xl border border-cyan-800/40 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{autoDispatchSettings.stats.timeInfo.modeLabel}</span>
                    </div>
                  )}

                  {/* Live Delivery Status */}
                  <div className="flex items-center justify-between bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-300">Live Customer Delivery:</span>
                    <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${autoDispatchSettings.liveCustomerEmailsEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
                      {autoDispatchSettings.liveCustomerEmailsEnabled ? 'ENABLED (Office Dispatcher Active)' : 'PAUSED'}
                    </span>
                  </div>

                  {/* Mode Toggle Button */}
                  <button
                    type="button"
                    onClick={handleToggleAutoDispatch}
                    className={`w-full py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition-all ${
                      autoDispatchSettings.autoDispatchEnabled
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{autoDispatchSettings.autoDispatchEnabled ? 'Pause Auto-Dispatch (Review Mode)' : 'Activate Live Auto-Dispatch'}</span>
                  </button>

                  {/* Dispatch Next Batch */}
                  {autoDispatchSettings.autoDispatchEnabled && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          setActionNotice('⚡ Pacing next batch of automated emails (quota-safe)...');
                          const res = await axios.post('/api/leads/config/run-followup-scan');
                          if (res.data?.stats) {
                            setAutoDispatchSettings((prev: any) => ({ ...prev, stats: res.data.stats }));
                          }
                          setActionNotice(`Dispatched ${res.data.processedCount || 0} automated emails successfully.`);
                          fetchLeads();
                        } catch (e: any) {
                          setActionNotice(`Batch error: ${e.response?.data?.error || e.message}`);
                        }
                      }}
                      className="w-full py-2 px-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Dispatch Next Batch Now</span>
                    </button>
                  )}

                  {/* Clean Bounces from Inbox Button */}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        setActionNotice('🧹 Sweeping Gmail inbox for delivery bounce notices...');
                        const res = await axios.post('/api/scraper/cleanup-bounces');
                        setActionNotice(res.data?.message || '✅ Cleaned bounce notifications from INBOX to Trash.');
                        fetchLeads();
                      } catch (e: any) {
                        setActionNotice(`Cleanup error: ${e.response?.data?.error || e.message}`);
                      }
                    }}
                    className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-white border border-rose-500/30 font-semibold rounded-xl flex items-center justify-center gap-2 transition-all text-xs"
                    title="Move all Mailer-Daemon bounce notices from INBOX to [Gmail]/Trash"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Clean Bounces from Inbox</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ROW 2: Smart Filter Toolbar (Unified in 1 Horizontal Bar) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl p-2 text-xs shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            {/* Source Dropdown Filter */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs gap-1.5 shadow-sm">
              <Filter className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="text-[11px] text-slate-400 font-semibold">Source:</span>
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="ALL" className="bg-slate-900 text-white">All Sources</option>
                <option value="INDIAMART" className="bg-slate-900 text-white">IndiaMART</option>
                <option value="TRADEINDIA" className="bg-slate-900 text-white">TradeIndia</option>
                <option value="WHATSAPP" className="bg-slate-900 text-white">WhatsApp</option>
                <option value="REFERENCE" className="bg-slate-900 text-white">🤝 Customer Reference</option>
                <option value="DIRECT_NETWORKING" className="bg-slate-900 text-white">📞 Direct Contact</option>
                <option value="EXISTING_CLIENT" className="bg-slate-900 text-white">🔄 Repeat Client</option>
              </select>
            </div>

            {/* Lead Type: Direct vs Buy Leads */}
            <div className="flex bg-slate-900 border border-slate-700/80 rounded-xl p-0.5 text-xs shadow-sm">
              <button
                onClick={() => setFilterLeadType('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-all font-semibold ${
                  filterLeadType === 'ALL'
                    ? 'bg-slate-700 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Types
              </button>
              <button
                onClick={() => setFilterLeadType('DIRECT')}
                className={`px-2.5 py-1 rounded-lg transition-all font-semibold flex items-center gap-1 ${
                  filterLeadType === 'DIRECT'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-emerald-700 hover:bg-emerald-500/10'
                }`}
                title="Direct inquiries where buyer searched Aguatech"
              >
                <Zap className="w-3 h-3" />
                <span>Direct</span>
                <span className={`text-[10px] font-mono px-1.5 rounded-full font-bold ${
                  filterLeadType === 'DIRECT' ? 'bg-white/25 text-white' : 'bg-emerald-500/15 text-emerald-700'
                }`}>{directCount}</span>
              </button>
              <button
                onClick={() => setFilterLeadType('BUY_LEAD')}
                className={`px-2.5 py-1 rounded-lg transition-all font-semibold flex items-center gap-1 ${
                  filterLeadType === 'BUY_LEAD'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-amber-700 hover:bg-amber-500/10'
                }`}
                title="Marketplace Buy Leads"
              >
                <ShoppingBag className="w-3 h-3" />
                <span>Buy Leads</span>
                <span className={`text-[10px] font-mono px-1.5 rounded-full font-bold ${
                  filterLeadType === 'BUY_LEAD' ? 'bg-white/25 text-white' : 'bg-amber-500/15 text-amber-700'
                }`}>{buyLeadCount}</span>
              </button>
            </div>

            {/* Sales Engineer / Assignee (Consolidated) */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs gap-1.5 shadow-sm">
              <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <select
                value={filterAssignee}
                onChange={(e) => setFilterAssignee(e.target.value)}
                aria-label="Filter leads by sales engineer"
                className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="ALL" className="bg-slate-900 text-white">All Staff ({leads.length})</option>
                {currentUser && (
                  <option value="MY_LEADS" className="bg-slate-900 text-cyan-400 font-bold">
                    👤 My Leads ({myLeadsCount})
                  </option>
                )}
                {salesTeam.map((u) => (
                  <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                    {u.name} ({u.assignedLeadsCount || 0} leads)
                  </option>
                ))}
              </select>
            </div>

            {/* Follow-Up Cadence Status Filter */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs gap-1.5 shadow-sm">
              <CalendarClock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <select
                value={filterFollowup}
                onChange={(e) => setFilterFollowup(e.target.value)}
                className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="ALL" className="bg-slate-900 text-white">All Follow-ups</option>
                <option value="OVERDUE" className="bg-slate-900 text-rose-400 font-bold">🔴 Overdue</option>
                <option value="DUE_TODAY" className="bg-slate-900 text-amber-400 font-bold">🟡 Due Today</option>
                <option value="UPCOMING" className="bg-slate-900 text-emerald-400 font-semibold">🟢 Upcoming</option>
                <option value="AUTO" className="bg-slate-900 text-cyan-400">⚡ Auto AI</option>
                <option value="MANUAL" className="bg-slate-900 text-purple-400">📅 Manual</option>
              </select>
            </div>
          </div>

          {/* Right: Quick Pan Table Navigation Buttons */}
          {viewMode === 'list' && (
            <div className="flex items-center gap-1">
              <span className="text-slate-400 text-[11px] font-medium mr-1 hidden md:inline">
                Pan Table:
              </span>
              <button
                type="button"
                onClick={() => scrollTable('left')}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold border border-slate-700 flex items-center transition-all shadow-sm active:scale-95"
                title="Scroll Table Left (View Source & Inquired Specs)"
              >
                <ChevronLeft className="w-3.5 h-3.5 text-cyan-400" />
              </button>
              <button
                type="button"
                onClick={() => scrollTable('right')}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold border border-slate-700 flex items-center transition-all shadow-sm active:scale-95"
                title="Scroll Table Right (View Pipeline Stage & Commercial Actions)"
              >
                <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Action Notice Toast */}
      {actionNotice && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold">{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Stage Header Buttons / Tabs (Placed above in header bar) */}
      <div className="stage-tabs-container flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800/80 scrollbar-none">
        {STAGES.map((s) => {
          const count = getStageCount(s.id);
          const isActive = activeStageTab === s.id;
          const isMgrApproval = s.id === 'PENDING_MGR_APPROVAL';
          const isMgmtApproval = s.id === 'PENDING_MGMT_APPROVAL';
          const hasPendingMgr = isMgrApproval && count > 0;
          const hasPendingMgmt = isMgmtApproval && count > 0;

          return (
            <button
              key={s.id}
              onClick={() => setActiveStageTab(s.id)}
              className={`stage-tab-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-600/25 active-stage-tab'
                  : hasPendingMgr
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/50 shadow-sm animate-pulse'
                  : hasPendingMgmt
                  ? 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border-purple-500/50 shadow-sm animate-pulse'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-700/80'
              }`}
            >
              <span>{s.label}</span>
              <span className={`stage-tab-badge text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                isActive 
                  ? 'bg-white/20 text-white' 
                  : hasPendingMgr
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : hasPendingMgmt
                  ? 'bg-purple-500 text-white font-bold'
                  : count > 0 
                  ? 'bg-blue-500/20 text-blue-400 font-bold' 
                  : 'bg-slate-800 text-slate-400 font-bold'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 1. FULL WINDOW LIST VIEW (DEFAULT FULL-SCREEN TABLE / ROWS) */}
      {/* ========================================================= */}
      {viewMode === 'list' && (
        <div className="bg-[#0c1220] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div 
            ref={listTableRef}
            className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-275px)] min-h-[420px] pb-2 relative"
          >
            <table className="min-w-[1150px] w-full text-left text-xs table-fixed">
              <colgroup>
                <col style={{ width: '125px' }} />
                <col style={{ width: '230px' }} />
                <col style={{ width: '240px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '125px' }} />
                <col style={{ width: '160px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 shadow-md">
                <tr className="bg-slate-900 border-b border-slate-800 text-slate-300 text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-3.5 px-4 bg-slate-900">Source & Date</th>
                  <th className="py-3.5 px-4 bg-slate-900">Equipment Inquired & Details</th>
                  <th className="py-3.5 px-4 bg-slate-900">Buyer, Company & Contact</th>
                  <th className="py-3.5 px-4 bg-slate-900">Assigned Engineer</th>
                  <th className="py-3.5 px-4 bg-slate-900">Follow-Up Cadence</th>
                  <th className="py-3.5 px-4 bg-slate-900">Pipeline Stage</th>
                  <th className="py-3.5 px-4 text-right sticky right-0 bg-slate-900 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">
                    Commercial Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedLeads.map((lead) => {
                  return (
                    <tr 
                      key={lead.id} 
                      className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={() => handleOpenLeadDrawer(lead)}
                    >
                      {/* 1. Source & Received Date Combined */}
                      <td className="py-4 px-4 align-top space-y-1.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wide ${
                            lead.source === 'REFERENCE'
                              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                              : lead.source === 'DIRECT_NETWORKING'
                              ? 'bg-teal-500/10 text-teal-300 border-teal-500/30'
                              : lead.source === 'EXISTING_CLIENT'
                              ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                              : lead.source === 'INDIAMART' 
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' 
                              : lead.source === 'TRADEINDIA'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}>
                            {lead.source === 'REFERENCE' ? '🤝 REFERENCE' : lead.source === 'DIRECT_NETWORKING' ? '📞 DIRECT CONTACT' : lead.source}
                          </span>

                          {lead.leadType === 'BUY_LEAD' ? (
                            <span 
                              className="px-1.5 py-0.5 rounded-md text-[9px] font-bold border bg-amber-500/20 text-amber-300 border-amber-500/40"
                              title="Marketplace Buy Lead (Credit Purchased)"
                            >
                              🛒 BUY LEAD
                            </span>
                          ) : (
                            <span 
                              className="px-1.5 py-0.5 rounded-md text-[9px] font-bold border bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                              title="Direct Inquiry (Buyer selected Aguatech)"
                            >
                              ⚡ DIRECT
                            </span>
                          )}
                        </div>

                        <div className="text-slate-400 text-[11px] font-mono pt-1">
                          <div className="font-semibold text-slate-200">
                            {getLeadDisplayDateTime(lead).dateStr}
                          </div>
                          <div className="text-slate-500 text-[10px]">
                            {getLeadDisplayDateTime(lead).timeStr}
                          </div>
                          {(() => {
                            const inqTime = getLeadDisplayDateTime(lead).displayDate.getTime();
                            const ageDays = Math.max(0, Math.floor((Date.now() - inqTime) / (1000 * 60 * 60 * 24)));
                            return ageDays > 60 ? (
                              <span className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30" title={`Inquiry received ${ageDays} days ago - eligible for 2026 Fresh Introduction`}>
                                2026 Intro ({ageDays}d)
                              </span>
                            ) : (
                              <span className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" title={`Inquiry received ${ageDays} days ago - first response active`}>
                                Recent ({ageDays}d)
                              </span>
                            );
                          })()}
                        </div>
                      </td>

                      {/* 2. Equipment Inquired & Notes */}
                      <td className="py-4 px-4 align-top space-y-1">
                        {(() => {
                          const isIntroLead = lead.productName?.toLowerCase().includes('introduction') || lead.buyerDetailsJson?.includes('"leadPurpose":"INTRODUCTION"');
                          if (isIntroLead) {
                            return (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold inline-flex items-center gap-1">
                                    <BookOpen className="w-3 h-3 text-emerald-400" />
                                    <span>Company Introduction & 2026 Catalogs</span>
                                  </span>
                                </div>
                                <div className="font-bold text-sm text-white group-hover:text-emerald-400 transition-colors">
                                  {lead.productName || 'General Corporate Profile & MHE Catalogs'}
                                </div>
                              </div>
                            );
                          }

                          const parsedItems = parseLeadProductItems(lead);
                          if (parsedItems.length > 1) {
                            return (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold">
                                    {parsedItems.length} Products Inquiry
                                  </span>
                                </div>
                                <ol className="space-y-0.5 text-[11px] text-slate-200 max-w-md list-decimal list-inside">
                                  {parsedItems.slice(0, 5).map((it, idx) => (
                                    <li key={idx} className="truncate">
                                      <span className="font-semibold text-white group-hover:text-blue-400 transition-colors">{it.productName}</span>
                                      <span className="text-slate-400 font-mono"> ×{it.quantity}</span>
                                    </li>
                                  ))}
                                </ol>
                                {parsedItems.length > 5 && (
                                  <div className="text-[10px] text-blue-400 font-semibold">
                                    +{parsedItems.length - 5} more item(s) — click Details
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return (
                            <div className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">
                              {lead.productName}
                            </div>
                          );
                        })()}
                        {lead.notes && (
                          <p className="text-slate-400 text-[11px] line-clamp-1 max-w-md leading-relaxed">
                            {lead.notes
                              .replace(/^\[(?:TradeIndia Portal Sync|IndiaMART API Sync)[^\]]*\]\s*(?:Inquired:\s*|Query ID:\s*[^.]+\.)?\s*/i, '')
                              .replace(/^Dear\s+Mr\.?\s+Vijaykumar\s+Patil,?\s*/i, '')}
                          </p>
                        )}
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono pt-1 flex-wrap">
                          {lead.quantity && <span>Qty: <strong className="text-slate-300">{lead.quantity}</strong></span>}
                          {lead.probableValue && <span>Value: <strong className="text-slate-300">{lead.probableValue}</strong></span>}
                          {(() => {
                            const quote = lead.quotations && lead.quotations.length > 0
                              ? (lead.quotations.find((q: any) => q.status === 'APPROVED') ||
                                 lead.quotations.find((q: any) => q.status === 'SENT') ||
                                 lead.quotations[0])
                              : null;
                            const refNum = quote?.quotationNumber || lead.quotationRef;
                            if (!refNum) return null;

                            const isSent = (quote && quote.status === 'SENT');
                            const isApproved = (quote && quote.status === 'APPROVED') || lead.pipelineStage === 'QUOTATION_APPROVED';
                            const isPendingMgmt = (quote && quote.status === 'PENDING_MGMT_APPROVAL') || lead.pipelineStage === 'PENDING_MGMT_APPROVAL';
                            const isPendingMgr = (quote && quote.status === 'PENDING_SALES_MANAGER') || lead.pipelineStage === 'PENDING_MGR_APPROVAL';

                            if (isSent) {
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/40 shadow-sm" title={`Quotation ${refNum} dispatched via Google Workspace SMTP`}>
                                  <CheckCheck className="w-3 h-3 text-emerald-400" />
                                  <span>Quotation {refNum} SENT via Google SMTP</span>
                                </span>
                              );
                            }

                            if (isApproved) {
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-200 bg-cyan-500/20 px-2 py-0.5 rounded border border-cyan-400/50 shadow-sm animate-pulse" title={`Quotation ${refNum} approved by MD. Ready for customer email dispatch.`}>
                                  <Send className="w-3 h-3 text-cyan-300" />
                                  <span>Quotation {refNum} APPROVED • Ready to Dispatch</span>
                                </span>
                              );
                            }

                            if (isPendingMgmt) {
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded border border-purple-500/40" title="Quotation requires Stage 2 MD sign-off">
                                  <Clock className="w-3 h-3 text-purple-300" />
                                  <span>Quotation {refNum} Pending 2nd Sign-Off (MD)</span>
                                </span>
                              );
                            }

                            if (isPendingMgr) {
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/40" title="Quotation requires Stage 1 Sales Manager review">
                                  <Clock className="w-3 h-3 text-amber-300" />
                                  <span>Quotation {refNum} Pending 1st Appr (Mgr)</span>
                                </span>
                              );
                            }

                            return (
                              <span className="text-[10px] text-purple-300 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/30 font-mono">
                                Quot: {refNum}
                              </span>
                            );
                          })()}
                          {lead.expectedPoValue && (
                            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/30 font-bold">
                              Expected PO: ₹{lead.expectedPoValue.toLocaleString('en-IN')} {lead.expectedPoDate ? `(${lead.expectedPoDate})` : ''}
                            </span>
                          )}
                          {lead.referredBy && (
                            <span className="text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                              Ref: {lead.referredBy}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 3. Buyer, Company & Contact Combined */}
                      <td className="py-4 px-4 align-top space-y-1.5" onClick={(e) => e.stopPropagation()}>
                        <div>
                          <div className="font-semibold text-white text-xs">{lead.buyerName}</div>
                          {lead.companyName && (
                            <div className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-500 shrink-0" />
                              <span className="truncate max-w-[220px]">{lead.companyName}</span>
                            </div>
                          )}
                          <div className="text-slate-500 text-[11px] flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>{lead.city || 'Pune'}, {lead.state || 'MH'}</span>
                          </div>
                        </div>

                        {/* Contact details */}
                        <div className="pt-1.5 border-t border-slate-800/60 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-emerald-400 font-semibold text-xs">
                              {lead.phone || 'No phone'}
                            </span>
                            {lead.phone && (
                              <a
                                href={getLeadWhatsAppWebUrl(lead)}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 border border-emerald-500/35 text-[10px] font-bold inline-flex items-center gap-1 transition-all shadow-sm"
                                title="Open WhatsApp Web with System-Generated Inquiry Reply pre-filled"
                              >
                                <MessageSquare className="w-3 h-3 text-emerald-600" />
                                <span>WhatsApp Web</span>
                              </a>
                            )}
                          </div>

                          {lead.email && (
                            <div className="text-slate-400 text-[11px] font-mono truncate max-w-[220px]">
                              {lead.isMaskedEmail ? 'TradeIndia Relay' : lead.email}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {lead.autoReplyWhatsAppSent && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                <span>WhatsApp Sent &lt;60s</span>
                              </span>
                            )}
                            {(() => {
                              const ageInDays = lead.inquiryDate ? Math.floor((Date.now() - new Date(lead.inquiryDate).getTime()) / (1000 * 60 * 60 * 24)) : 0;
                              const isOver3M = ageInDays > 90;
                              const isRecurringRefresh = (lead.autoFollowupCount || 0) > 1;

                              if (lead.autoReplyEmailStatus === 'BOUNCED') {
                                return (
                                  <span
                                    title="Mail Delivery Subsystem reported delivery problem. Follow up via WhatsApp."
                                    className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 font-bold shadow-sm"
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5 text-rose-400" />
                                    <span>Email Bounced (Use WhatsApp)</span>
                                  </span>
                                );
                              }

                              if (lead.autoReplyEmailStatus === 'INVALID') {
                                return (
                                  <span
                                    title="Pre-Flight validation failed: domain has no active mail servers or invalid email syntax."
                                    className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 font-bold shadow-sm"
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5 text-amber-400" />
                                    <span>Invalid Email (Use WhatsApp)</span>
                                  </span>
                                );
                              }

                              if (lead.autoReplyEmailSent) {
                                return (
                                  <span 
                                    title={lead.autoReplyEmailSentAt ? `Sent at ${new Date(lead.autoReplyEmailSentAt).toLocaleString('en-IN')}` : 'Auto-Email Sent'}
                                    className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 flex items-center gap-1 font-bold shadow-sm"
                                  >
                                    <CheckCircle2 className="w-2.5 h-2.5 text-blue-400" />
                                    <span>
                                      Auto-Email Sent: {isRecurringRefresh ? `Monthly Refresh #${lead.autoFollowupCount}` : isOver3M ? '2026 Fresh Intro (>3M)' : '1st Tech Specs (≤3M)'}
                                    </span>
                                    {lead.autoReplyEmailSentAt && (
                                      <span className="text-[9px] text-blue-400/80 font-mono ml-0.5">
                                        ({new Date(lead.autoReplyEmailSentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })})
                                      </span>
                                    )}
                                  </span>
                                );
                              }

                              const eff = getLeadEffectiveStage(lead);
                              if (eff === 'PENDING_MGR_APPROVAL') {
                                return (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 font-bold shadow-sm animate-pulse">
                                    <Clock className="w-2.5 h-2.5 text-amber-400" />
                                    <span>Pending 1st Approval (Mgr)</span>
                                  </span>
                                );
                              }

                              if (eff === 'PENDING_MGMT_APPROVAL') {
                                return (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1 font-bold shadow-sm animate-pulse">
                                    <CheckCircle2 className="w-2.5 h-2.5 text-purple-400" />
                                    <span>Pending 2nd Approval (MD)</span>
                                  </span>
                                );
                              }

                              if (eff === 'QUOTATION_DRAFT') {
                                return (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1 font-medium">
                                    <FileText className="w-2.5 h-2.5" />
                                    <span>Quote Draft Prepared</span>
                                  </span>
                                );
                              }

                              if (eff === 'QUOTATION_APPROVED') {
                                return (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 font-bold shadow-sm animate-pulse">
                                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                                    <span>MD Approved • Ready to Send</span>
                                  </span>
                                );
                              }

                              if (eff === 'QUOTATION_SENT' || lead.pipelineStage === 'QUOTATION_SENT') {
                                const quote = lead.quotations?.[0];
                                const isActuallySent = quote?.status === 'SENT';
                                const dispatchDate = quote?.updatedAt ? new Date(quote.updatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
                                return (
                                  <span className={`text-[10px] px-2 py-0.5 rounded border flex items-center gap-1 font-bold shadow-sm ${
                                    isActuallySent 
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                                  }`}>
                                    {isActuallySent ? (
                                      <>
                                        <CheckCheck className="w-3 h-3 text-emerald-400" />
                                        <span>Quotation {quote?.quotationNumber || ''} Sent via Google SMTP {dispatchDate ? `(${dispatchDate})` : ''}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3 h-3 text-amber-400" />
                                        <span>Quotation {quote?.quotationNumber || ''} Approved • Ready to Dispatch</span>
                                      </>
                                    )}
                                  </span>
                                );
                              }

                              if (lead.pipelineStage === 'NEW') {
                                const hasRealEmail = Boolean(lead.email && !lead.isMaskedEmail && !lead.email.includes('noreply') && !lead.email.includes('tradeindia'));
                                if (!hasRealEmail) {
                                  return (
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1 font-medium" title="Buyer email not provided in portal buy-lead. Reached via WhatsApp.">
                                      <PhoneCall className="w-2.5 h-2.5 text-amber-400" />
                                      <span>Phone-Only (Awaiting Customer Email)</span>
                                    </span>
                                  );
                                }
                                return (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1 font-medium">
                                    <Clock className="w-2.5 h-2.5" />
                                    <span>Draft Ready: {isOver3M ? '2026 Intro (>3M)' : '1st Tech Specs (≤3M)'}</span>
                                  </span>
                                );
                              }

                              return (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700/60">
                                  Discussion Active
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </td>

                      {/* 5. Assigned Sales Engineer & Reassign (Requirement 1) */}
                      <td className="py-4 px-4 align-top space-y-1.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                            {(lead.assignedUser?.name || lead.assignedTo || 'Unassigned').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="truncate">
                            <div className="font-semibold text-white text-xs truncate max-w-[130px]">
                              {lead.assignedUser?.name || lead.assignedTo || 'Unassigned'}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {lead.assignedUser?.designation || 'Sales Engineer'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 pt-0.5">
                          {canReassignLead(lead) ? (
                            <button
                              onClick={() => openReassignModal(lead)}
                              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                              title={isAdmin ? 'System Admin: Reassign lead to any staff member at any stage' : 'Open Pool (New / Email Sent): Pick for yourself or reassign to any staff member'}
                            >
                              <ArrowRightLeft className="w-2.5 h-2.5 text-blue-400" />
                              <span>Reassign</span>
                            </button>
                          ) : (
                            <span
                              className="px-2 py-0.5 rounded bg-slate-900/70 text-slate-500 border border-slate-800 text-[10px] font-medium flex items-center gap-1 cursor-not-allowed"
                              title="Locked: Once contacted or moved forward in the pipeline, only System Admin can reassign this lead"
                            >
                              <Lock className="w-2.5 h-2.5 text-slate-500" />
                              <span>Admin Only</span>
                            </span>
                          )}
                          {lead.reassignedBy && (
                            <span 
                              className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30"
                              title={`Handoff by ${lead.reassignedBy}: ${lead.reassignedNotes || 'Reassigned'}`}
                            >
                              Handoff
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. Follow-Up Cadence & Action Indicator (Requirement 2) */}
                      <td className="py-4 px-4 align-top space-y-1" onClick={(e) => e.stopPropagation()}>
                        {(() => {
                          const info = getFollowupInfo(lead);
                          return (
                            <div 
                              onClick={() => openFollowupModal(lead)}
                              className={`px-2 py-1.5 rounded-lg border text-left cursor-pointer transition-all hover:brightness-110 shadow-sm ${info.color}`}
                              title="Click to view/update follow-up cadence or log call outcome"
                            >
                              <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                                <span>{info.label}</span>
                                <CalendarClock className="w-3 h-3 shrink-0 opacity-70" />
                              </div>
                              <div className="text-[10px] opacity-80 truncate max-w-[130px]">
                                {info.sub}
                              </div>
                            </div>
                          );
                        })()}
                      </td>

                      {/* 7. Pipeline Stage (Interactive Dropdown) */}
                      <td className="py-4 px-4 align-top" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.autoReplyEmailSent && lead.pipelineStage === 'NEW' ? 'EMAIL_SENT' : lead.pipelineStage}
                          onChange={(e) => handleStageChange(lead.id, e.target.value)}
                          className="pipeline-stage-select bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer w-full"
                        >
                          {STAGES.filter(s => s.id !== 'ALL').map(s => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                      </td>

                      {/* Commercial Actions - Compact Vertical Stack */}
                      <td 
                        className="py-3 px-3 align-middle text-center sticky right-0 bg-[#0c1220] group-hover:bg-[#151f33] z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors" 
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-col gap-1.5 w-full max-w-[150px] mx-auto">
                          {/* Row 1: Primary Actions (Outreach Draft & 1-Click WhatsApp Web) */}
                          <div className="flex items-center gap-1 w-full">
                            <button
                              onClick={() => openFirstResponseModal(lead)}
                              className="flex-1 py-1 px-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 rounded-lg text-[10px] font-semibold transition-all inline-flex items-center justify-center gap-1 shadow-sm"
                              title="Review Company Intro, Catalog link, Equipment Specs & Technical Questionnaire"
                            >
                              <BookOpen className="w-3 h-3 text-indigo-400" />
                              <span>Outreach</span>
                            </button>
                            {lead.phone && (
                              <a
                                href={getLeadWhatsAppWebUrl(lead)}
                                target="_blank"
                                rel="noreferrer"
                                className="py-1 px-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 shadow-sm transition-all"
                                title="Open WhatsApp Web in browser with pre-filled enquiry reply"
                              >
                                <MessageSquare className="w-3 h-3 text-white" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                          </div>
                          
                          {/* Row 2: Secondary Actions (Quote, Approvals, Resend/Intro + Details) */}
                          <div className="flex items-center gap-1 justify-center">
                            {(() => {
                              const eff = getLeadEffectiveStage(lead);
                              const leadQuote = lead.quotations && lead.quotations.length > 0
                                ? (lead.quotations.find((q: any) => q.status === 'APPROVED') ||
                                   lead.quotations.find((q: any) => q.status === 'SENT') ||
                                   lead.quotations[0])
                                : null;

                              if (eff === 'PENDING_MGR_APPROVAL' && leadQuote) {
                                return (
                                  <button
                                    onClick={() => setQuickApprovalLead({ lead, quote: leadQuote, stage: 'MANAGER' })}
                                    className="flex-1 py-1 px-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-md text-[10px] font-bold shadow-sm transition-all inline-flex items-center justify-center gap-1 animate-pulse"
                                    title="Click to review and grant Stage 1 Sales Manager approval"
                                  >
                                    <Clock className="w-3 h-3" />
                                    <span>Approve</span>
                                  </button>
                                );
                              }

                              if (eff === 'PENDING_MGMT_APPROVAL' && leadQuote) {
                                return (
                                  <button
                                    onClick={() => setQuickApprovalLead({ lead, quote: leadQuote, stage: 'MANAGEMENT' })}
                                    className="flex-1 py-1 px-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-[10px] font-bold shadow-sm transition-all inline-flex items-center justify-center gap-1 animate-pulse"
                                    title="Click to grant Stage 2 Management / MD final sign-off"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>MD Sign</span>
                                  </button>
                                );
                              }

                              if (eff === 'QUOTATION_DRAFT' && leadQuote) {
                                return (
                                  <button
                                    onClick={() => handleSubmitForApprovalFromCRM(leadQuote.id)}
                                    className="flex-1 py-1 px-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-[10px] font-bold shadow-sm transition-all inline-flex items-center justify-center gap-1"
                                    title="Submit quotation draft for Stage 1 approval"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Submit</span>
                                  </button>
                                );
                              }

                              if (leadQuote) {
                                const isApproved = leadQuote.status === 'APPROVED' || eff === 'QUOTATION_APPROVED';
                                const isSent = leadQuote.status === 'SENT' || (eff === 'QUOTATION_SENT' && leadQuote.status !== 'APPROVED');

                                if (isApproved) {
                                  return (
                                    <button
                                      onClick={() => handleOpenDispatchQuotationModal(lead, leadQuote)}
                                      className="flex-1 py-1 px-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-md text-[10px] font-bold shadow-md shadow-cyan-600/30 transition-all inline-flex items-center justify-center gap-1 animate-pulse"
                                      title="Quotation is approved! Click to send email directly to customer via Google SMTP"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>Send Quote</span>
                                    </button>
                                  );
                                }

                                if (isSent) {
                                  return (
                                    <div className="flex items-center gap-1 flex-1">
                                      <button
                                        onClick={() => handleOpenDispatchQuotationModal(lead, leadQuote)}
                                        className="flex-1 py-1 px-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 rounded-md text-[10px] font-bold shadow-sm transition-all inline-flex items-center justify-center gap-1"
                                        title="Quotation dispatched! Click to view or resend proposal to customer"
                                      >
                                        <Send className="w-3 h-3 text-cyan-400" />
                                        <span>Resend</span>
                                      </button>
                                      <button
                                        onClick={() => handleVerifyQuotationInGmailFromCRM(leadQuote)}
                                        className="py-1 px-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 rounded-md text-[10px] font-semibold transition-all inline-flex items-center justify-center"
                                        title="Verify quotation delivery directly in Gmail"
                                      >
                                        <CheckCheck className="w-3 h-3 text-sky-400" />
                                      </button>
                                    </div>
                                  );
                                }

                                return (
                                  <button
                                    onClick={() => onGenerateQuote(lead)}
                                    className="flex-1 py-1 px-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-[10px] font-semibold shadow-sm transition-all inline-flex items-center justify-center gap-1"
                                    title="Edit or generate CPQ Quotation"
                                  >
                                    <FileText className="w-3 h-3" />
                                    <span>Quote</span>
                                  </button>
                                );
                              }

                              if (activeStageTab === 'EMAIL_SENT' || lead.pipelineStage === 'EMAIL_SENT' || lead.autoReplyEmailSent) {
                                return (
                                  <button
                                    onClick={() => openFirstResponseModal(lead)}
                                    className="flex-1 py-1 px-1.5 bg-amber-600/25 hover:bg-amber-600/40 text-amber-300 border border-amber-500/40 rounded-md text-[10px] font-semibold shadow-sm transition-all inline-flex items-center justify-center gap-1"
                                    title="Buyer says not received? Click to view/resend technical email or open in Gmail"
                                  >
                                    <Mail className="w-3 h-3 text-amber-400" />
                                    <span>Resend</span>
                                  </button>
                                );
                              }

                              return (
                                <button
                                  onClick={() => handleSendIntroductionEmail(lead)}
                                  disabled={isSendingIntroEmail === lead.id || (!lead.email && !lead.maskedEmail)}
                                  className="flex-1 py-1 px-1.5 bg-teal-500/15 hover:bg-teal-500/25 text-teal-700 border border-teal-500/40 rounded-md text-[10px] font-semibold shadow-sm transition-all inline-flex items-center justify-center gap-1 disabled:opacity-40"
                                  title="Dispatch 2026 Company Introduction Letter & 4 Catalogs (PDF/Brochures)"
                                >
                                  <Mail className="w-3 h-3 text-teal-600" />
                                  <span>{isSendingIntroEmail === lead.id ? 'Sending...' : 'Intro'}</span>
                                </button>
                              );
                            })()}
                            <button
                              onClick={() => handleOpenLeadDrawer(lead)}
                              className="flex-1 py-1 px-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md text-[10px] font-medium border border-slate-700 transition-colors inline-flex items-center justify-center gap-1"
                            >
                              <span>Details</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditLead(lead);
                              }}
                              className="py-1 px-1.5 bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 rounded-md text-[10px] font-semibold border border-blue-500/35 transition-colors inline-flex items-center justify-center gap-1"
                              title="Edit Lead Information"
                            >
                              <Edit3 className="w-3 h-3 text-blue-600" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredLeads.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 text-xs">
                      No inquiries found matching the selected filter. Try selecting "All Inquiries" above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Enterprise Pagination Bar */}
          {filteredLeads.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-3.5 bg-slate-900/95 border-t border-slate-800 text-xs">
              <div className="flex items-center gap-3 text-slate-400 flex-wrap">
                <span>
                  Showing <strong className="text-white">{(safeCurrentPage - 1) * pageSize + 1}</strong> to{' '}
                  <strong className="text-white">{Math.min(safeCurrentPage * pageSize, filteredLeads.length)}</strong> of{' '}
                  <strong className="text-white">{filteredLeads.length}</strong> inquiries
                </span>

                {directCount + buyLeadCount > leads.length && filterAssignee === 'ALL' && leadsLoadLimit !== 'ALL' && (
                  <span className="text-amber-300 text-[11px] bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <span>(Capped at {leads.length} of {(directCount + buyLeadCount).toLocaleString('en-IN')})</span>
                    <button
                      type="button"
                      onClick={() => setLeadsLoadLimit('ALL')}
                      className="text-cyan-400 font-bold hover:underline hover:text-cyan-300 ml-1"
                    >
                      ⚡ Load All
                    </button>
                  </span>
                )}

                <span className="text-slate-600">|</span>
                <div className="flex items-center gap-1.5">
                  <span>Per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value={20}>20</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={200}>200</option>
                  </select>
                </div>
              </div>

              {/* Page Navigation Buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={safeCurrentPage === 1}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 flex items-center transition"
                  title="First Page"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safeCurrentPage === 1}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 flex items-center gap-1 transition"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = safeCurrentPage;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (safeCurrentPage <= 3) {
                      pageNum = i + 1;
                    } else if (safeCurrentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = safeCurrentPage - 2 + i;
                    }
                    const isActive = pageNum === safeCurrentPage;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700/60'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safeCurrentPage === totalPages}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 flex items-center gap-1 transition"
                  title="Next Page"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={safeCurrentPage === totalPages}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 flex items-center transition"
                  title="Last Page"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ALTERNATIVE KANBAN BOARD VIEW (OPTIONAL TOGGLE)        */}
      {/* ========================================================= */}
      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-800">
          {STAGES.filter(s => s.id !== 'ALL').map((stage) => {
            const stageLeads = filteredLeads.filter(l => l.pipelineStage === stage.id);
            const stageLimit = kanbanStageLimits[stage.id] || 15;
            const displayedStageLeads = stageLeads.slice(0, stageLimit);
            return (
              <div key={stage.id} className="w-80 shrink-0 flex flex-col rounded-2xl bg-slate-900/40 border border-slate-800/80 p-3 max-h-[calc(100vh-14rem)]">
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80 px-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${stage.color.split(' ')[1]}`} />
                    <span className="font-bold text-xs text-slate-200">{stage.label}</span>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                    {stageLeads.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                  {displayedStageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => handleOpenLeadDrawer(lead)}
                      className="p-4 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-blue-500/50 transition-all cursor-pointer shadow-md hover:shadow-xl space-y-3 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            lead.source === 'REFERENCE'
                              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                              : lead.source === 'DIRECT_NETWORKING'
                              ? 'bg-teal-500/10 text-teal-300 border-teal-500/30'
                              : lead.source === 'EXISTING_CLIENT'
                              ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                              : lead.source === 'INDIAMART' 
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' 
                              : lead.source === 'TRADEINDIA'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                            {lead.source === 'REFERENCE' ? '🤝 REFERENCE' : lead.source === 'DIRECT_NETWORKING' ? '📞 DIRECT' : lead.source}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                            lead.leadType === 'BUY_LEAD'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          }`}>
                            {lead.leadType === 'BUY_LEAD' ? '🛒 BUY LEAD' : '⚡ DIRECT'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {lead.autoReplyWhatsAppSent && (
                            <span title="WhatsApp Auto-Reply Sent" className="text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </span>
                          )}
                          {lead.autoReplyEmailSent && (
                            <span 
                              title={lead.autoReplyEmailSentAt ? `Auto-Email dispatched on ${new Date(lead.autoReplyEmailSentAt).toLocaleString('en-IN')}` : 'Auto-Email Sent'} 
                              className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1 shadow-sm"
                            >
                              <CheckCircle2 className="w-2.5 h-2.5 text-blue-400" />
                              <span>AUTO-EMAIL SENT</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Auto-Email Age-Differentiated Status Indicator Banner */}
                      {(() => {
                        const ageInDays = lead.inquiryDate ? Math.floor((Date.now() - new Date(lead.inquiryDate).getTime()) / (1000 * 60 * 60 * 24)) : 0;
                        const isOver3M = ageInDays > 90;
                        const isRecurringRefresh = (lead.autoFollowupCount || 0) > 1;

                        if (lead.autoReplyEmailSent) {
                          return (
                            <div className="px-2 py-1 rounded-md bg-blue-950/60 border border-blue-500/40 text-[10px] flex items-center justify-between text-blue-200">
                              <span className="flex items-center gap-1.5 font-bold">
                                <CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" />
                                <span>{isRecurringRefresh ? `Monthly Refresh #${lead.autoFollowupCount} Sent` : isOver3M ? '2026 Fresh Intro Sent (>3M)' : '1st Tech Specs Sent (≤3M)'}</span>
                              </span>
                              {lead.autoReplyEmailSentAt && (
                                <span className="text-[9px] text-blue-300/80 font-mono ml-auto">
                                  {new Date(lead.autoReplyEmailSentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              )}
                            </div>
                          );
                        }

                        if (lead.pipelineStage === 'NEW') {
                          return (
                            <div className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10px] flex items-center justify-between text-amber-300">
                              <span className="flex items-center gap-1 font-medium">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{isOver3M ? '2026 Intro Draft Pending (>3M)' : '1st Tech Specs Draft Pending (≤3M)'}</span>
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div className="px-2 py-0.5 rounded-md bg-slate-800/60 border border-slate-700/40 text-[10px] text-slate-400 flex items-center gap-1">
                            <span>Discussion Active · 1st Email Skipped</span>
                          </div>
                        );
                      })()}

                      <div>
                        {(() => {
                          const parsedItems = parseLeadProductItems(lead);
                          if (parsedItems.length > 1) {
                            return (
                              <div className="space-y-1">
                                <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-bold">
                                  {parsedItems.length} Products Requested
                                </span>
                                <ul className="space-y-0.5 text-[11px] text-slate-200">
                                  {parsedItems.slice(0, 4).map((it, idx) => (
                                    <li key={idx} className="truncate font-semibold text-white group-hover:text-blue-400 transition-colors">
                                      • {it.productName} <span className="text-slate-400 font-mono font-normal">×{it.quantity}</span>
                                    </li>
                                  ))}
                                  {parsedItems.length > 4 && (
                                    <li className="text-[10px] text-blue-400">+{parsedItems.length - 4} more products</li>
                                  )}
                                </ul>
                              </div>
                            );
                          }
                          return (
                            <h4 className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">
                              {lead.productName}
                            </h4>
                          );
                        })()}
                        <p className="text-xs text-slate-400 mt-0.5 font-medium">{lead.buyerName}</p>
                        {lead.companyName && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            <Building2 className="w-3 h-3 text-slate-600 shrink-0" />
                            <span>{lead.companyName}</span>
                          </p>
                        )}
                        {(lead.quotationRef || lead.expectedPoValue) && (
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono mt-1.5">
                            {lead.quotationRef && (
                              <span className="text-purple-300 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/30">
                                {lead.quotationRef}
                              </span>
                            )}
                            {lead.expectedPoValue && (
                              <span className="text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/30 font-bold">
                                Exp PO: ₹{lead.expectedPoValue.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Assigned Engineer & Follow-up Badges */}
                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800/50 text-[10px]">
                        <div className="flex items-center gap-1.5 truncate max-w-[150px]">
                          <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-300 font-bold text-[9px] flex items-center justify-center shrink-0">
                            {(lead.assignedUser?.name || lead.assignedTo || 'U').slice(0, 1).toUpperCase()}
                          </div>
                          <span className="text-slate-300 font-medium truncate">
                            {lead.assignedUser?.name || lead.assignedTo || 'Unassigned'}
                          </span>
                        </div>
                        {(() => {
                          const info = getFollowupInfo(lead);
                          return (
                            <span 
                              onClick={(e) => {
                                e.stopPropagation();
                                openFollowupModal(lead);
                              }}
                              className={`px-1.5 py-0.5 rounded border font-semibold truncate max-w-[120px] hover:brightness-125 ${info.color}`}
                              title={info.sub}
                            >
                              {info.label}
                            </span>
                          );
                        })()}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-800/60 pt-2 font-mono">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span>{lead.city || 'Pune'}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditLead(lead);
                            }}
                            className="ml-1 p-0.5 rounded hover:bg-blue-500/20 text-slate-400 hover:text-blue-300 transition-colors"
                            title="Edit Lead Information"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </span>
                        <div className="text-right">
                          <div className="text-slate-400 font-semibold">{lead.phone || ''}</div>
                          <div className="text-[10px] text-slate-500 flex items-center justify-end gap-1">
                            {(() => {
                              const inqTime = new Date(lead.inquiryDate || lead.createdAt).getTime();
                              const ageDays = Math.max(0, Math.floor((Date.now() - inqTime) / (1000 * 60 * 60 * 24)));
                              return ageDays > 60 ? (
                                <span className="text-[9px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold" title="2026 Fresh Introduction eligible">
                                  2026 ({ageDays}d)
                                </span>
                              ) : null;
                            })()}
                            <span>{new Date(lead.inquiryDate || lead.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {stageLeads.length > stageLimit && (
                    <button
                      onClick={() => setKanbanStageLimits(prev => ({ ...prev, [stage.id]: stageLimit + 15 }))}
                      className="w-full py-2 text-center text-[11px] font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 rounded-xl border border-blue-500/20 transition-colors"
                    >
                      + Show {stageLeads.length - stageLimit} More Inquiries
                    </button>
                  )}

                  {stageLeads.length === 0 && (
                    <div className="h-32 flex items-center justify-center text-xs text-slate-600 border border-dashed border-slate-800/80 rounded-xl">
                      No inquiries in this stage
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Right Slide-over Lead Detail Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-xl bg-[#0c1424] border-l border-slate-800 h-full flex flex-col overflow-hidden shadow-2xl animate-slide-left">
            {/* Pinned Top Header + Quick Log Note Input (no scrolling needed to log notes) */}
            <div className="p-6 pb-4 border-b border-slate-800 space-y-4 shrink-0 bg-[#0c1424]">
              {/* Drawer Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      selectedLead.source === 'INDIAMART' 
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' 
                        : selectedLead.source === 'TRADEINDIA'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}>
                      {selectedLead.source}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      selectedLead.leadType === 'BUY_LEAD'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    }`}>
                      {selectedLead.leadType === 'BUY_LEAD' ? '🛒 Buy Lead (Credit Consumed)' : '⚡ Direct Customer Inquiry'}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      {getLeadDisplayDateTime(selectedLead).dateStr} • {getLeadDisplayDateTime(selectedLead).timeStr}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white leading-snug">{selectedLead.productName}</h3>
                </div>
                <button
                  onClick={() => setSelectedLead(null)}
                  aria-label="Close lead details drawer"
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Note / Call Log Input (Pinned at Top) */}
              <div className="bg-slate-900/90 border border-blue-500/30 rounded-xl p-2.5 flex gap-2">
                <input
                  type="text"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && noteContent.trim()) {
                      e.preventDefault();
                      handleAddNote();
                    }
                  }}
                  placeholder="Log call notes or customer specifications..."
                  className="flex-1 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleAddNote}
                  disabled={!noteContent.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold shrink-0 transition-colors"
                >
                  Log Note
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">

              {/* Action Bar (Quotation CTA) */}
              <div className="flex gap-3">
                <button
                  onClick={() => onGenerateQuote(selectedLead)}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all"
                >
                  <FileText className="w-4 h-4" />
                  <span>Generate Engineering CPQ Quotation</span>
                </button>
              </div>

              {/* Multi-Product Breakdown (when customer inquired for multiple products in one lead) */}
              {(() => {
                const drawerItems = parseLeadProductItems(selectedLead);
                if (drawerItems.length <= 1) return null;
                return (
                  <div className="bg-slate-900/90 border border-indigo-500/30 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-indigo-300 flex items-center gap-1.5">
                        <ShoppingBag className="w-4 h-4 text-indigo-400" />
                        Requested Products Schedule ({drawerItems.length} Items)
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Total Qty: {drawerItems.reduce((s, it) => s + it.quantity, 0)} Units
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {drawerItems.map((it, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">
                              {idx + 1}. {it.productName}
                            </span>
                            <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                              <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/20">
                                Qty: {it.quantity}
                              </span>
                              {it.unitPrice > 0 && (
                                <span className="text-emerald-400 font-bold">
                                  ₹{(it.unitPrice * it.quantity).toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>
                          </div>
                          {it.customSpecs && (
                            <p className="text-[11px] text-amber-300/90">
                              Custom Specs: {it.customSpecs}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Pipeline Stage Controller */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Update Lead Stage:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {STAGES.filter(s => s.id !== 'ALL').map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleStageChange(selectedLead.id, s.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center truncate ${
                        selectedLead.pipelineStage === s.id
                          ? `${s.color} border-current`
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* First Technical Outreach Package Card */}
              <div className="bg-gradient-to-r from-indigo-950/40 to-blue-950/40 border border-indigo-500/30 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-xs text-white">First Technical Outreach Package</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                    🛡️ DRAFT REVIEW
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Tailored Aguatech Company Intro, Catalog link, Equipment Technical Specifications, and 5-6 Engineering Qualification Questions prepared for <strong>{selectedLead.productName}</strong>.
                </p>
                <button
                  onClick={() => openFirstResponseModal(selectedLead)}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow transition-all flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Review First Email & WhatsApp Drafts</span>
                </button>
              </div>

              {/* Official 2026 Company Profile & Catalogs Package Card */}
              <div className="bg-gradient-to-r from-emerald-950/40 to-teal-950/40 border border-emerald-500/40 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold text-xs text-white">Official 2026 Company Profile &amp; Catalogs Package</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                    4 Official Files
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Official introduction email package sent from <code>marketing@aguatech.in</code> with Yogesh Patil&apos;s introduction letter, 2026 MHE Equipment Catalog (AEPL Brochure), Dingli AWP Authorization, and Stakon Electric Stackers &amp; BOPT Range.
                </p>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300 pt-1">
                  <div className="p-1.5 rounded bg-slate-900/80 border border-slate-800 flex items-center gap-1.5 truncate">
                    <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Introduction Letter.pdf</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/80 border border-slate-800 flex items-center gap-1.5 truncate">
                    <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">AEPL BROCHURE.pdf</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/80 border border-slate-800 flex items-center gap-1.5 truncate">
                    <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Dingli Post.png</span>
                  </div>
                  <div className="p-1.5 rounded bg-slate-900/80 border border-slate-800 flex items-center gap-1.5 truncate">
                    <FileText className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span className="truncate">STAKON Full Equipment Catalog.pdf</span>
                  </div>
                </div>
                <button
                  onClick={() => handleSendIntroductionEmail(selectedLead)}
                  disabled={isSendingIntroEmail === selectedLead.id || (!selectedLead.email && !selectedLead.maskedEmail)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  title="Send company introduction email with 4 attached documents"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isSendingIntroEmail === selectedLead.id ? 'Dispatching...' : 'Send Company Introduction & 4 Catalogs'}</span>
                </button>
              </div>

              {/* Prepared Quotations Section */}
              {selectedLead.quotations && selectedLead.quotations.length > 0 && (
                <div className="bg-slate-900/90 border border-purple-500/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-purple-400" />
                      <span className="font-bold text-xs text-white">Prepared Proposals & Quotations</span>
                    </div>
                    <span className="text-[10px] font-mono text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full font-bold">
                      {selectedLead.quotations.length} {selectedLead.quotations.length === 1 ? 'Quote' : 'Quotes'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {selectedLead.quotations.map((q) => (
                      <div key={q.id} className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-purple-400">{q.quotationNumber}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            q.status === 'PENDING_SALES_MANAGER'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : q.status === 'PENDING_MANAGEMENT'
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                              : q.status === 'APPROVED'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : q.status === 'SENT'
                              ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}>
                            {q.status === 'PENDING_SALES_MANAGER' ? '⏳ 1ST APPR (MGR)' : q.status === 'PENDING_MANAGEMENT' ? '👑 2ND APPR (MD)' : q.status === 'APPROVED' ? '✅ APPROVED' : q.status === 'SENT' ? '✉️ SENT' : 'DRAFT'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-300">
                          <span>Grand Total:</span>
                          <span className="font-mono font-bold text-emerald-400">₹{q.grandTotal.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800/80 flex-wrap">
                          {q.status === 'DRAFT' && (
                            <button
                              onClick={() => handleSubmitForApprovalFromCRM(q.id)}
                              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm transition-colors"
                              title="Submit quotation for Stage 1 Sales Manager approval"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Submit 1st Appr</span>
                            </button>
                          )}
                          {q.status === 'PENDING_SALES_MANAGER' && (
                            <button
                              onClick={() => setQuickApprovalLead({ lead: selectedLead, quote: q, stage: 'MANAGER' })}
                              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm transition-colors animate-pulse"
                              title="Review and grant Stage 1 Approval"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>Stage 1: Approve (Mgr)</span>
                            </button>
                          )}
                          {q.status === 'PENDING_MANAGEMENT' && (
                            <button
                              onClick={() => setQuickApprovalLead({ lead: selectedLead, quote: q, stage: 'MANAGEMENT' })}
                              className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm transition-colors animate-pulse"
                              title="Grant Final Management Sign-Off"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Stage 2: Sign-Off (MD)</span>
                            </button>
                          )}
                          <button
                            onClick={() => onGenerateQuote(selectedLead)}
                            className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-[11px] font-semibold flex items-center gap-1 border border-blue-500/30 transition-colors"
                            title="Edit quotation fields, item details, and technical specifications"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                            <span>Edit Quote & Specs</span>
                          </button>
                          <button
                            onClick={() => {
                              setLeadDeletingQuote(q);
                              setLeadDeletePreset('CREATED_BY_MISTAKE');
                              setLeadDeleteCustomReason('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-[11px] font-semibold flex items-center gap-1 border border-rose-500/30 transition-colors"
                            title="Delete quotation with mandatory audit reason"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Assigned Sales Engineer & Internal Handoff (Requirement 1) */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-blue-400" />
                    <span className="font-bold text-xs text-white">Assigned Sales Engineer</span>
                  </div>
                  {canReassignLead(selectedLead) ? (
                    <button
                      onClick={() => openReassignModal(selectedLead)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                      title={isAdmin ? 'System Admin: Reassign lead to any staff member at any stage' : 'Open Pool (New / Email Sent): Pick for yourself or reassign to any staff member'}
                    >
                      <ArrowRightLeft className="w-3 h-3 text-blue-400" />
                      <span>Reassign Lead</span>
                    </button>
                  ) : (
                    <span
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-slate-500 border border-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-not-allowed"
                      title="Locked: Once contacted or moved forward in the pipeline, only System Admin can reassign this lead"
                    >
                      <Lock className="w-3 h-3 text-slate-500" />
                      <span>Admin Only</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/80">
                  <div className="w-9 h-9 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                    {(selectedLead.assignedUser?.name || selectedLead.assignedTo || 'Unassigned').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-white text-xs truncate">
                      {selectedLead.assignedUser?.name || selectedLead.assignedTo || 'Unassigned'}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {selectedLead.assignedUser?.designation || 'Sales Team'} • {selectedLead.assignedUser?.email || ''}
                    </div>
                  </div>
                </div>

                {selectedLead.reassignedBy && (
                  <div className="bg-purple-950/20 border border-purple-500/30 rounded-lg p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-purple-300 flex items-center gap-1">
                        <ArrowRightLeft className="w-3 h-3" />
                        <span>Handoff by {selectedLead.reassignedBy}</span>
                      </span>
                      {selectedLead.assignedAt && (
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(selectedLead.assignedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                        </span>
                      )}
                    </div>
                    {selectedLead.reassignedNotes && (
                      <p className="text-slate-300 text-[11px] leading-relaxed italic bg-black/20 p-2 rounded border border-purple-500/10">
                        "{selectedLead.reassignedNotes}"
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Follow-Up Cadence & Status Box (Requirement 2) */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-amber-400" />
                    <span className="font-bold text-xs text-white">Customer Follow-Up Cadence</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openFollowupModal(selectedLead)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1 transition-all"
                    >
                      <Calendar className="w-3 h-3 text-amber-400" />
                      <span>Cadence & Logs</span>
                    </button>
                  </div>
                </div>

                {(() => {
                  const info = getFollowupInfo(selectedLead);
                  return (
                    <div className={`p-3 rounded-lg border space-y-1.5 ${info.color}`}>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{info.label}</span>
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-black/30">
                          {selectedLead.followupType || 'MANUAL'}
                        </span>
                      </div>
                      <div className="text-[11px] opacity-90 leading-relaxed">
                        {info.sub}
                      </div>
                      {selectedLead.followupNotes && (
                        <div className="text-[11px] opacity-80 pt-1 border-t border-current/20 italic">
                          Goal: {selectedLead.followupNotes}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => openFollowupModal(selectedLead)}
                    className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Log Outcome & Next Action</span>
                  </button>
                </div>
              </div>

              {/* Buyer Metadata */}
              <div className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800/60">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-400" />
                    Buyer & Company Contact
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEditLead(selectedLead)}
                    className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 hover:text-blue-300 border border-blue-500/40 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                    title="Edit Contact Person, Company, Email, Phone, Location"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit Lead Data</span>
                  </button>
                </div>
                {selectedLead.autoReplyEmailStatus === 'BOUNCED' && (
                  <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-300 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold text-rose-200">Email Delivery Bounced (Access Denied / Invalid Mailbox)</div>
                      <div className="text-[10px] text-rose-300/80">Remote mail server rejected this email. Click <strong>Edit Lead Data</strong> above to correct the email spelling (e.g. ritesh vs ritish) — saving will automatically reset the bounce flag so you can re-send!</div>
                    </div>
                  </div>
                )}
                {justUpdatedLeadForIntro && justUpdatedLeadForIntro.id === selectedLead.id && (
                  <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/40 rounded-lg flex items-center justify-between gap-2">
                    <div className="text-xs text-emerald-200">
                      <div className="font-bold">Email updated: {justUpdatedLeadForIntro.email}</div>
                      <div className="text-[10px] text-emerald-300/80">Ready to dispatch 2026 Company Introduction & 4 Catalogs now?</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleSendIntroductionEmail(justUpdatedLeadForIntro);
                        setJustUpdatedLeadForIntro(null);
                      }}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-md shadow-sm transition-all flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send Now</span>
                    </button>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Buyer Name:</span>
                  <span className="font-bold text-white">{selectedLead.buyerName}</span>
                </div>
                {selectedLead.companyName && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Company:</span>
                    <span className="font-semibold text-slate-200">{selectedLead.companyName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Phone:</span>
                  <span className="font-mono text-emerald-400 font-semibold">{selectedLead.phone || 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Email:</span>
                  <span className="font-mono text-blue-400 truncate max-w-[250px]">{selectedLead.email || 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Location:</span>
                  <span className="text-slate-200">{selectedLead.city || 'Pune'}, {selectedLead.state || 'MH'}</span>
                </div>
              </div>

              {/* Custom WhatsApp Follow-up Box */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                  <span>Send Direct WhatsApp Message:</span>
                  {(() => {
                    const drawerRep = getLeadModalRep(selectedLead);
                    return (
                      <span className="text-[11px] text-emerald-400 font-mono">
                        From {drawerRep.name} ({drawerRep.phone})
                      </span>
                    );
                  })()}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customWhatsAppMsg}
                    onChange={(e) => setCustomWhatsAppMsg(e.target.value)}
                    placeholder="Type custom follow-up message..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleSendCustomWhatsApp}
                    disabled={isSendingWhatsApp || !customWhatsAppMsg}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>

              {/* Activity Timeline */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Activity & Communication History:
                </h4>
                <div className="space-y-2.5">
                  {selectedLead.activities?.map((act) => (
                    <div key={act.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-200">{act.summary}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {act.content && <p className="text-slate-400 text-[11px] leading-relaxed">{act.content}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. FIRST RESPONSE & TECHNICAL QUALIFICATION MODAL         */}
      {/* ========================================================= */}
      {firstResponseModalLead && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4">
          <div className={`bg-[#0c1424] border border-slate-700/80 rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-fade-in transition-all duration-200 ${
            isModalMaximized 
              ? 'w-[98vw] h-[96vh] max-w-none max-h-none' 
              : 'w-full max-w-5xl max-h-[92vh]'
          }`}>
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between bg-slate-900/50">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 uppercase">
                    {firstResponseModalLead.source}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    🛡️ DRAFT (REVIEW MODE - NOT AUTO-SENT)
                  </span>
                  {(firstResponseData?.isOlderThan3Months || firstResponseData?.isOlderThan2Months) ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      📅 2026 Fresh Introduction ({firstResponseData.ageInDays}d Old Lead &gt;3M)
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ⚡ Recent Lead Tech Specs Review ({firstResponseData?.ageInDays ?? 0}d &le;3M)
                    </span>
                  )}
                  {firstResponseData?.categoryLabel && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {firstResponseData.categoryLabel}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>First Response Outreach: {firstResponseModalLead.productName}</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Buyer: <strong className="text-slate-200">{firstResponseModalLead.buyerName}</strong>
                  {firstResponseModalLead.companyName && ` • ${firstResponseModalLead.companyName}`}
                  {firstResponseModalLead.phone && ` • ${firstResponseModalLead.phone}`}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setIsModalMaximized(!isModalMaximized)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  title={isModalMaximized ? "Restore Default Size" : "Maximize Full Screen (Management Review View)"}
                >
                  {isModalMaximized ? <Minimize2 className="w-5 h-5 text-blue-400" /> : <Maximize2 className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => setFirstResponseModalLead(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Safety Notice Banner */}
            <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2.5 text-xs text-amber-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Safe Testing Mode Active:</strong> External customer emails and WhatsApp messages are completely paused during this testing phase. Any action will generate authentic simulated entries in the CRM discussion history so you can test functionality safely.
                </span>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b border-slate-800 bg-slate-900/40 px-6 pt-3 gap-2 overflow-x-auto">
              <button
                onClick={() => setFirstResponseTab('email')}
                className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  firstResponseTab === 'email'
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>First Email Preview (HTML)</span>
              </button>
              <button
                onClick={() => setFirstResponseTab('whatsapp')}
                className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  firstResponseTab === 'whatsapp'
                    ? 'border-emerald-500 text-emerald-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Format Preview</span>
              </button>
              <button
                onClick={() => setFirstResponseTab('specs')}
                className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  firstResponseTab === 'specs'
                    ? 'border-purple-500 text-purple-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Equipment Specs & Questionnaire</span>
              </button>
              <button
                onClick={() => setFirstResponseTab('reengage')}
                className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  firstResponseTab === 'reengage'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2026 Fresh Introduction (Cold Leads)</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {loadingFirstResponse ? (
                <div className="h-64 flex items-center justify-center text-slate-400 text-xs gap-2">
                  <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <span>Loading tailored technical outreach package...</span>
                </div>
              ) : (
                <>
                  {/* TAB 1: EMAIL PREVIEW */}
                  {firstResponseTab === 'email' && firstResponseData && (() => {
                    const modalRep = getLeadModalRep(firstResponseModalLead, firstResponseData);
                    const isFirstEmailStopped = Boolean(firstResponseModalLead?.pipelineStage && firstResponseModalLead.pipelineStage !== 'NEW');
                    return (
                    <div className="space-y-4">
                      {isFirstEmailStopped && (
                        <div className="bg-amber-950/50 border border-amber-500/40 rounded-xl p-3.5 text-xs flex items-start gap-2.5 text-amber-200">
                          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-amber-300">
                              First Intro Email Stopped (Stage: {firstResponseModalLead.pipelineStage})
                            </div>
                            <p className="text-[11px] text-amber-200/80 mt-0.5 leading-relaxed">
                              Discussion has already started with this customer, so the automated &amp; introductory First Email will not be sent. Manual custom sending (WhatsApp, custom emails, and quotation dispatch) and auto-reply detection remain active.
                            </p>
                          </div>
                        </div>
                      )}
                      {/* Email Header Info */}
                      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-xs space-y-2.5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pb-2 border-b border-slate-800">
                          <div>
                            <span className="text-slate-400 block text-[11px]">From (Sender):</span>
                            <span className="font-semibold text-white">
                              "{modalRep.name} | Aguatech Engineers" &lt;info@aguatech.in&gt;
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">CC (Assigned Sales Engineer):</span>
                            <span className="font-semibold text-emerald-400">
                              {modalRep.email && modalRep.email !== 'marketing@aguatech.in' && modalRep.email !== 'info@aguatech.in' ? modalRep.email : 'None (Kept in Sent / Outbox only)'}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <span className="text-slate-400">Recipient Email:</span>
                          <span className="font-mono font-semibold text-blue-400">
                            {firstResponseModalLead.email || firstResponseModalLead.maskedEmail || 'No email detected (WhatsApp outreach recommended)'}
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <span className="text-slate-400">Authorized Dealerships:</span>
                          <span className="font-semibold text-amber-300">
                            DINGLI (Access Work Platforms) &bull; STAKON (Electric Stackers & BOPT)
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <span className="text-slate-400">Direct Mobile / WhatsApp:</span>
                          <span className="font-mono font-semibold text-slate-200">
                            {modalRep.phone}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                          <span className="text-slate-400">Subject:</span>
                          <span className="font-semibold text-white max-w-xl truncate">
                            {firstResponseData.emailSubject}
                          </span>
                        </div>
                      </div>

                      {/* Rendered HTML Preview */}
                      <div className="border border-slate-700/60 rounded-xl overflow-hidden bg-slate-950 shadow-inner">
                        <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                          <span>Aguatech Consultative Technical Email</span>
                          <span className="text-emerald-400 font-mono">Focus: Technical Clearance &amp; Range Suitability (No Pricing Upfront)</span>
                        </div>
                        <div 
                          className="p-4 bg-slate-950 overflow-x-auto max-h-[500px]"
                          dangerouslySetInnerHTML={{ __html: firstResponseData.emailHtml }}
                        />
                      </div>
                    </div>
                    );
                  })()}

                  {/* TAB 2: WHATSAPP PREVIEW */}
                  {firstResponseTab === 'whatsapp' && firstResponseData && (() => {
                    const buyerDigits = (firstResponseModalLead.phone || '').replace(/[^0-9]/g, '');
                    const buyerWaPhone = buyerDigits.length === 10 ? `91${buyerDigits}` : (buyerDigits.length === 11 && buyerDigits.startsWith('0') ? `91${buyerDigits.slice(1)}` : buyerDigits);
                    return (
                    <div className="space-y-4">
                      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 text-xs flex items-center justify-between">
                        <div>
                          <span className="text-slate-400">Customer Phone: </span>
                          <span className="font-mono font-semibold text-emerald-400">
                            {firstResponseModalLead.phone || 'No phone number'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyWhatsApp(firstResponseData.whatsAppText)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors"
                          >
                            {copiedWhatsApp ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedWhatsApp ? 'Copied!' : 'Copy WhatsApp Text'}</span>
                          </button>
                          {buyerWaPhone && (
                            <a
                              href={`https://web.whatsapp.com/send?phone=${buyerWaPhone}&text=${encodeURIComponent(firstResponseData.whatsAppText)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-all"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open in WhatsApp Web</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* WhatsApp Chat Preview Bubble */}
                      <div className="bg-[#0b141a] border border-slate-800 rounded-2xl p-6 shadow-inner max-w-2xl mx-auto">
                        <div className="bg-[#1f2c34] text-[#e9edef] rounded-2xl p-5 shadow text-xs whitespace-pre-wrap font-sans leading-relaxed border-l-4 border-emerald-500">
                          {firstResponseData.whatsAppText}
                        </div>
                      </div>
                    </div>
                    );
                  })()}

                  {/* TAB 3: TECHNICAL SPECS & QUESTIONNAIRE BREAKDOWN */}
                  {firstResponseTab === 'specs' && firstResponseData && (
                    <div className="space-y-5">
                      {Array.isArray(firstResponseData.notedSpecs) && firstResponseData.notedSpecs.length > 0 && (
                        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 space-y-1.5">
                          <div className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                            Parameters Noted From Buyer Inquiry
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {firstResponseData.notedSpecs.map((spec: string, idx: number) => (
                              <span key={idx} className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-[11px] font-semibold text-emerald-200">
                                ✓ {spec}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Model suggestions intentionally hidden to avoid sending unverified specifications */}

                      {/* Standard Technical Specifications Table */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                          <span>1. Standard Technical Specifications ({firstResponseData.categoryLabel})</span>
                        </h3>
                        <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
                          <table className="w-full text-xs text-left">
                            <tbody className="divide-y divide-slate-800">
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400 w-1/3">Safe Working Load</td>
                                <td className="py-2.5 px-4 font-bold text-white">{firstResponseData.standardSpecs?.capacityRange}</td>
                              </tr>
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400">Lifting / Travel Range</td>
                                <td className="py-2.5 px-4 text-slate-200">{firstResponseData.standardSpecs?.liftHeightRange}</td>
                              </tr>
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400">Platform Footprint</td>
                                <td className="py-2.5 px-4 text-slate-200">{firstResponseData.standardSpecs?.platformDimensions}</td>
                              </tr>
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400">Power Unit & Motor</td>
                                <td className="py-2.5 px-4 text-slate-200">{firstResponseData.standardSpecs?.powerPack}</td>
                              </tr>
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400">Structural Steel Grade</td>
                                <td className="py-2.5 px-4 text-slate-200">{firstResponseData.standardSpecs?.structureGrade}</td>
                              </tr>
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400">Surface Finish</td>
                                <td className="py-2.5 px-4 text-slate-200">{firstResponseData.standardSpecs?.finish}</td>
                              </tr>
                              <tr className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-4 font-semibold text-slate-400">Safety Features</td>
                                <td className="py-2.5 px-4 text-slate-300">
                                  <ul className="list-disc pl-4 space-y-1">
                                    {firstResponseData.standardSpecs?.safetyFeatures?.map((f: string, i: number) => (
                                      <li key={i}>{f}</li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Technical Questionnaire */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-2">
                          <span>2. Technical Qualification Questionnaire to Buyer</span>
                        </h3>
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 space-y-2.5">
                          <p className="text-xs text-amber-200/90 leading-relaxed">
                            These questions are automatically embedded into the first email and WhatsApp message to collect exact site parameters for quoting:
                          </p>
                          <ol className="list-decimal pl-5 text-xs text-slate-200 space-y-2 font-medium">
                            {firstResponseData.questionnaire?.map((q: string, i: number) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: 2026 FRESH INTRODUCTION / COLD LEADS RE-ENGAGEMENT */}
                  {firstResponseTab === 'reengage' && (() => {
                    const modalRep = getLeadModalRep(firstResponseModalLead, firstResponseData);
                    const repFirstName = modalRep.name.split(' ')[0] || modalRep.name;
                    return (
                    <div className="space-y-4">
                      <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-4 text-xs text-amber-200 space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-amber-300">
                          <Sparkles className="w-4 h-4 text-amber-400" />
                          <span>2026 Material Handling Portfolio & Dealership Introduction</span>
                        </div>
                        <p className="leading-relaxed">
                          Tailored specifically for re-engaging past leads and historical inquiries (aged 30 days to 2 years). This email introduces Aguatech's new <strong>DINGLI</strong> and <strong>STAKON</strong> authorized dealerships, attaches full verified catalogs, and encourages the client to initiate new inquiries for upcoming projects.
                        </p>
                      </div>

                      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pb-2 border-b border-slate-800">
                          <div>
                            <span className="text-slate-400 block text-[11px]">From (Sender):</span>
                            <span className="font-semibold text-white">"{modalRep.name} | Aguatech Engineers" &lt;info@aguatech.in&gt;</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">CC (Assigned Sales Engineer):</span>
                            <span className="font-semibold text-emerald-400">
                              {modalRep.email && modalRep.email !== 'marketing@aguatech.in' && modalRep.email !== 'info@aguatech.in' ? modalRep.email : 'None (Kept in Sent / Outbox only)'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Subject:</span>
                          <span className="font-semibold text-white">Introduction & 2026 Material Handling Portfolio: Aguatech Engineers Pvt. Ltd. (Authorised Dealer: Dingli & Stakon)</span>
                        </div>
                      </div>

                      {/* Fresh Introduction Email Preview Content */}
                      <div className="bg-white text-slate-900 rounded-xl border border-slate-300 p-6 space-y-4 max-h-[500px] overflow-y-auto text-xs shadow-inner">
                        <div className="border-b pb-3">
                          <h4 className="text-base font-bold text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h4>
                          <p className="text-xs text-slate-600 font-medium mt-0.5">
                            Authorized Dealer: <strong>DINGLI</strong> (Access Work Platforms) &bull; Authorized Distributor: <strong>STAKON</strong> (Stackers & BOPT)
                          </p>
                        </div>
                        <p className="text-xs text-slate-800">Dear <strong>{firstResponseModalLead.buyerName || 'Valued Customer'}</strong>,</p>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>, Pune!
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          We are reaching out to introduce our expanded <strong>2026 range of Material Handling Equipment (MHE), Hydraulic Solutions, and Elevated Access Platforms</strong> for your plant, warehouse, and project requirements.
                        </p>
                        <div className="p-3 bg-slate-100 rounded-lg border border-slate-300 space-y-2 text-slate-800">
                          <p className="font-bold text-[11px] uppercase tracking-wider text-slate-900">Our Expanded 2026 Capabilities:</p>
                          <p><strong>1. In-House AEPL Manufacturing:</strong> Hand Pallet Trucks (2.5T–5T, SS-304, Reel Carrier), Hydraulic Scissor Lift Tables (Mobile & Pit-Mounted up to 20T), Goods Lifts (up to 24m), Dock Levellers & Yard Ramps (10T–15T), Drum Lifter-Cum-Tilters, and Shop-Floor Cranes.</p>
                          <p><strong>2. Authorized Dealership for DINGLI (Brand New 2026 Inventory):</strong> Electric Scissor Lifts, Articulated & Telescopic Boom Lifts (8m to 40m working height), and Vertical Mast Lifts.</p>
                          <p><strong>3. Authorized Distribution of STAKON (by JREW Engineering Ltd):</strong> 100% indigenous Full Electric Stackers (Walkie & Stand-on), High-Reach Electric Stackers, and Heavy-Duty Battery-Operated Pallet Trucks (BOPT).</p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-blue-900">
                          <p className="font-bold">How Can We Assist Your Facility This Year?</p>
                          <p className="mt-1">Whether you are planning new warehouse expansion, replacing ageing manual trolleys with powered electric equipment, or upgrading elevated maintenance access — we invite you to share your upcoming requirements or forward this profile to your Procurement, Maintenance, and Projects teams.</p>
                        </div>

                        {/* 2026 Official Verified Online Catalogs & Portals Showcase */}
                        <div className="p-4 bg-slate-50 border border-slate-300 rounded-xl space-y-3">
                          <p className="font-bold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-blue-600" />
                            <span>Verified Company Portals & 2026 Digital Catalogs:</span>
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <a
                              href="https://www.indiamart.com/aguatechengineers/"
                              target="_blank"
                              rel="noreferrer"
                              className="p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg text-blue-900 flex flex-col justify-between transition-colors shadow-sm"
                            >
                              <div>
                                <span className="font-bold text-[11px] text-blue-700 uppercase block">IndiaMART Verified</span>
                                <span className="font-semibold text-xs mt-0.5 block">Official TrustSEAL Catalog</span>
                              </div>
                              <span className="text-[10px] text-blue-600 underline font-medium mt-2">Open Store ↗</span>
                            </a>

                            <a
                              href="https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/"
                              target="_blank"
                              rel="noreferrer"
                              className="p-3 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg text-orange-900 flex flex-col justify-between transition-colors shadow-sm"
                            >
                              <div>
                                <span className="font-bold text-[11px] text-orange-700 uppercase block">TradeIndia Store</span>
                                <span className="font-semibold text-xs mt-0.5 block">Verified Seller Showcase</span>
                              </div>
                              <span className="text-[10px] text-orange-600 underline font-medium mt-2">Open Store ↗</span>
                            </a>

                            <a
                              href="https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf"
                              target="_blank"
                              rel="noreferrer"
                              className="p-3 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg text-sky-900 flex flex-col justify-between transition-colors shadow-sm"
                            >
                              <div>
                                <span className="font-bold text-[11px] text-sky-700 uppercase block">Complete 2026 PDF</span>
                                <span className="font-semibold text-xs mt-0.5 block">Aguatech Master Catalog</span>
                              </div>
                              <span className="text-[10px] text-sky-600 underline font-medium mt-2">Download PDF ↗</span>
                            </a>

                            <a
                              href={`https://wa.me/91${modalRep.cleanPhone}?text=${encodeURIComponent(`Hi ${repFirstName}, please send us your 2026 MHE Catalog`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-emerald-900 flex flex-col justify-between transition-colors shadow-sm"
                            >
                              <div>
                                <span className="font-bold text-[11px] text-emerald-700 uppercase block">WhatsApp Direct</span>
                                <span className="font-semibold text-xs mt-0.5 block">Direct Chat with {repFirstName}</span>
                              </div>
                              <span className="text-[10px] text-emerald-600 underline font-medium mt-2">Chat Now ↗</span>
                            </a>
                          </div>

                          {/* Product-Specific Specification Sheets Breakdown */}
                          <div className="pt-2 border-t border-slate-200">
                            <span className="text-[11px] font-bold text-slate-700 block mb-1.5">
                              Direct Technical Specification Downloads & Portals:
                            </span>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-600">
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>Goods Lifts & Mezzanine Lifts:</strong> <a href="https://aguatech-flowerp.pages.dev/catalogs/aguatech-goods-lifts-specifications.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/electro-hydraulic-goods-lift-c12339448.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/goods-lift.html#2850499974733" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>Hydraulic Scissor Lift Tables:</strong> <a href="https://aguatech-flowerp.pages.dev/catalogs/aguatech-hydraulic-scissor-lifts.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/powered-scissor-lift-table-c12339439.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-scissor-lift.html#2850362981548" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>STAKON Electric Stackers &amp; BOPT:</strong> <a href="https://aguatech-flowerp.pages.dev/catalogs/stakon-full-catalog-2026.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Catalog</a> | <a href="https://www.tradeindia.com/products/walkie-full-electric-stacker-c12339518.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/electric-stacker.html#2851518326873" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>Dock Levellers & Mobile Yard Ramps:</strong> <a href="https://aguatech-flowerp.pages.dev/catalogs/aguatech-dock-levelers.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/hydraulic-dock-leveler-c12339442.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2851351147555" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Unified Executive Signature */}
                        <div className="border-t pt-4 text-xs text-slate-800 space-y-1">
                          <p className="text-slate-600 text-xs mb-1">Thanks & Best Regards,</p>
                          <p className="font-bold text-sm text-slate-900">{modalRep.name} &bull; {modalRep.designation}</p>
                          <p className="font-bold text-xs text-blue-700">AGUATECH ENGINEERS PVT. LTD.</p>
                          <p className="text-xs text-slate-800">
                            Direct Mobile / WhatsApp: <strong>{modalRep.phone}</strong>
                          </p>
                          <p className="text-xs text-slate-800">
                            Email: <a href={`mailto:${modalRep.email}`} className="text-blue-600 underline font-semibold">{modalRep.email}</a>{modalRep.email !== 'marketing@aguatech.in' && (<> | <a href="mailto:marketing@aguatech.in" className="text-blue-600 underline font-semibold">marketing@aguatech.in</a></>)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Website: <a href="https://www.aguatech.in" target="_blank" rel="noreferrer" className="text-blue-600 underline font-semibold">www.aguatech.in</a>
                          </p>
                        </div>
                      </div>
                    </div>
                    );
                  })()}
                </>
              )}
            </div>

            {/* Modal Footer Action Bar */}
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {firstResponseData?.catalogUrl && (
                  <a
                    href={firstResponseData.catalogUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-blue-300 font-semibold px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF Catalog</span>
                  </a>
                )}
                {firstResponseData?.tradeIndiaUrl && (
                  <a
                    href={firstResponseData.tradeIndiaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 hover:text-orange-300 font-semibold px-3 py-1.5 rounded-lg border border-orange-500/30 flex items-center gap-1.5 transition-colors"
                    title={firstResponseData.tradeIndiaTitle || 'View on TradeIndia'}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>TradeIndia Verified Listing ↗</span>
                  </a>
                )}
                {firstResponseData?.indiaMartUrl && (
                  <a
                    href={firstResponseData.indiaMartUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 hover:text-teal-300 font-semibold px-3 py-1.5 rounded-lg border border-teal-500/30 flex items-center gap-1.5 transition-colors"
                    title={firstResponseData.indiaMartTitle || 'View on IndiaMART'}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>IndiaMART Verified Listing ↗</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFirstResponseModalLead(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 transition-colors"
                >
                  Close Preview
                </button>
                {firstResponseModalLead.phone && (
                  <button
                    onClick={() => handleSendFirstWhatsApp(firstResponseModalLead.id)}
                    disabled={isSendingFirstWhatsApp}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                    title="Safe Testing Mode: Generates simulated discussion log without sending message"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{isSendingFirstWhatsApp ? 'Simulating...' : 'Simulate WhatsApp (Safe Mode)'}</span>
                  </button>
                )}
                {(firstResponseModalLead.email || firstResponseModalLead.maskedEmail) && (
                  <>
                    {/* 1-Click Open in Gmail Compose */}
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(firstResponseModalLead.email || '')}&su=${encodeURIComponent(firstResponseData?.emailSubject || ('Re: ' + firstResponseModalLead.productName + ' | Technical Suitability & Specifications'))}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                      title="Open directly in Google Workspace Gmail compose window (Pre-filled for instant send while on call with buyer)"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-red-400" />
                      <span>Open in Gmail</span>
                    </a>

                    {firstResponseModalLead.pipelineStage && firstResponseModalLead.pipelineStage !== 'NEW' ? (
                      <button
                        type="button"
                        onClick={() => handleSendFirstEmail(firstResponseModalLead.id, true)}
                        disabled={isSendingFirstEmail}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                        title="Buyer requested resend during call: Dispatches Technical Specs & Questionnaire again directly to customer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{isSendingFirstEmail ? 'Resending...' : 'Resend Tech Specs Email'}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSendFirstEmail(firstResponseModalLead.id, false)}
                        disabled={isSendingFirstEmail}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                        title="Send Technical Specs & Questionnaire Email"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{isSendingFirstEmail ? 'Sending...' : 'Send Technical Specs Email'}</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleSendReengageEmail(firstResponseModalLead.id)}
                      disabled={isSendingReengage}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                      title="Safe Testing Mode: Generates simulated 2026 portfolio log without emailing customer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isSendingReengage ? 'Simulating...' : 'Simulate Fresh Intro (Safe Mode)'}</span>
                    </button>

                    <button
                      onClick={() => {
                        handleSendIntroductionEmail(firstResponseModalLead);
                        setFirstResponseModalLead(null);
                      }}
                      disabled={isSendingIntroEmail === firstResponseModalLead.id}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                      title="Send Official 2026 Company Introduction Letter & 4 Brochures / Catalogs"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{isSendingIntroEmail === firstResponseModalLead.id ? 'Sending...' : 'Send 2026 Intro & Catalogs'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. TEMPLATES & QUESTIONNAIRES LIBRARY MODAL               */}
      {/* ========================================================= */}
      {showTemplatesLibrary && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl max-h-[92vh] bg-[#0c1424] border border-slate-700/80 rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-fade-in">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between bg-slate-900/60">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    AGUATECH MHE KNOWLEDGE BASE
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {templatesLibrary ? Object.keys(templatesLibrary).length : 9} INDUSTRIAL EQUIPMENT PROFILES (SCRAPED & SYNCHRONIZED)
                  </span>
                </div>
                <h2 className="text-lg font-bold text-white">
                  Dynamic Product Technical Knowledge Base & Questionnaires
                </h2>
                <p className="text-xs text-slate-400">
                  Full product range specifications, TradeIndia & IndiaMART portal links, and engineering questionnaires tailored per product.
                </p>
              </div>

              <button
                onClick={() => setShowTemplatesLibrary(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Grid of Categories */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {templatesLibrary && Object.entries(templatesLibrary).map(([key, item]: [string, any]) => (
                <div key={key} className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold">
                          {key}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {item.keyProductsListed?.length || 0} models cataloged
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white mt-1">{item.categoryLabel}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.tradeIndiaUrl && (
                        <a
                          href={item.tradeIndiaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 font-semibold px-2.5 py-1.5 rounded-lg border border-orange-500/30 flex items-center gap-1 transition-colors"
                          title="View on TradeIndia"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>TradeIndia Listing ↗</span>
                        </a>
                      )}
                      {item.indiamartUrl || item.indiaMartUrl ? (
                        <a
                          href={item.indiamartUrl || item.indiaMartUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 font-semibold px-2.5 py-1.5 rounded-lg border border-teal-500/30 flex items-center gap-1 transition-colors"
                          title="View on IndiaMART"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>IndiaMART Listing ↗</span>
                        </a>
                      ) : null}
                      <a
                        href={item.catalogUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 font-semibold px-2.5 py-1.5 rounded-lg border border-blue-500/30 flex items-center gap-1 transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>Catalog PDF</span>
                      </a>
                    </div>
                  </div>

                  {/* Scraped Models Pills */}
                  {item.keyProductsListed && item.keyProductsListed.length > 0 && (
                    <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
                      <div className="text-[11px] font-bold text-slate-400 mb-1.5">
                        📦 Scraped Portal Models & Highlights:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {item.keyProductsListed.map((prod: any, idx: number) => (
                          <div
                            key={idx}
                            className="bg-slate-900 border border-slate-700/60 rounded-md px-2.5 py-1 text-[11px] text-slate-300 flex items-center gap-1.5"
                          >
                            <span className="font-semibold text-white">{prod.title}</span>
                            <span className="text-slate-500 text-[10px]">({prod.specsHighlight})</span>
                            {prod.tradeIndiaUrl && (
                              <a
                                href={prod.tradeIndiaUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-orange-400 hover:underline text-[10px]"
                                title="TradeIndia URL"
                              >
                                [TI]
                              </a>
                            )}
                            {prod.indiaMartUrl && (
                              <a
                                href={prod.indiaMartUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-teal-400 hover:underline text-[10px]"
                                title="IndiaMART URL"
                              >
                                [IM]
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Specifications */}
                    <div className="space-y-2 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                      <span className="font-bold text-slate-300 block border-b border-slate-800 pb-1.5">
                        ⚙️ Standard Factory Specifications:
                      </span>
                      <div className="space-y-1.5 text-slate-400">
                        <div><strong className="text-slate-200">Capacity:</strong> {item.standardSpecs?.capacityRange}</div>
                        <div><strong className="text-slate-200">Lifting Height:</strong> {item.standardSpecs?.liftHeightRange}</div>
                        <div><strong className="text-slate-200">Footprint:</strong> {item.standardSpecs?.platformDimensions}</div>
                        <div><strong className="text-slate-200">Power Pack:</strong> {item.standardSpecs?.powerPack}</div>
                        <div><strong className="text-slate-200">Steel:</strong> {item.standardSpecs?.structureGrade}</div>
                      </div>
                    </div>

                    {/* Questionnaire */}
                    <div className="space-y-2 bg-amber-500/5 p-3.5 rounded-xl border border-amber-500/20">
                      <span className="font-bold text-amber-300 block border-b border-amber-500/20 pb-1.5">
                        📋 Customer Qualification Questionnaire:
                      </span>
                      <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
                        {item.questionnaire?.map((q: string, i: number) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                All templates follow Aguatech Tier-1 MHE manufacturing standards (Wagholi, Pune).
              </span>
              <button
                onClick={() => setShowTemplatesLibrary(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. REASSIGNMENT MODAL (Requirement 1) */}
      {reassignModalLead && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1424] border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Reassign Lead & Internal Handoff</h3>
                  <p className="text-[11px] text-slate-400">Transfer lead ownership with mandatory discussion notes</p>
                </div>
              </div>
              <button
                onClick={() => setReassignModalLead(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReassignSubmit} className="p-6 space-y-4">
              {/* Lead Summary Info */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
                <div className="font-bold text-white text-sm">{reassignModalLead.productName}</div>
                <div className="text-slate-400">
                  Buyer: <strong className="text-slate-200">{reassignModalLead.buyerName}</strong> {reassignModalLead.companyName ? `(${reassignModalLead.companyName})` : ''}
                </div>
                <div className="text-[11px] text-slate-500">
                  Current Owner: <span className="text-blue-300 font-semibold">{reassignModalLead.assignedUser?.name || reassignModalLead.assignedTo || 'Unassigned'}</span>
                </div>
              </div>

              {/* Target Assignee Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                    <span>Select Target Sales Engineer:</span>
                  </span>
                  <span className="text-[10px] font-medium text-cyan-400">
                    {isAdmin ? 'System Admin: Any Staff (Any Stage)' : 'Open Pool (New / Email Sent): Pick or Assign Anyone'}
                  </span>
                </label>
                <SearchableSelect
                  value={targetAssigneeId}
                  accentColor="blue"
                  placeholder="-- Search & Select Sales Engineer --"
                  searchPlaceholder="Search staff member name, role, email..."
                  options={(isAdmin ? salesTeam : salesTeam.filter((u) => u.id !== reassignModalLead.assignedUserId)).map((u): SearchableOption => ({
                    value: u.id,
                    label: u.id === currentUser?.id ? `${u.name} (Assign to Me)` : u.name,
                    sublabel: [u.designation || 'Sales Engineer', u.email].filter(Boolean).join(' • '),
                    badge: u.role || 'SALES',
                    badgeColor: 'blue',
                    meta: `${u.assignedLeadsCount || 0} active leads`,
                    keywords: [u.name, u.designation, u.role, u.email].filter(Boolean).join(' ')
                  }))}
                  onChange={(val) => setTargetAssigneeId(val)}
                />
              </div>

              {/* Mandatory Internal Discussion Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-purple-400" />
                    <span>Internal Discussion & Handoff Notes:</span>
                  </span>
                  <span className="text-[10px] text-rose-400 font-mono font-bold">*Mandatory</span>
                </label>
                <textarea
                  value={internalReassignNotes}
                  onChange={(e) => setInternalReassignNotes(e.target.value)}
                  placeholder="Summarize the internal discussion, reasons for reassignment, customer requirements, custom quotation requirements, or special instructions for the new sales engineer..."
                  required
                  rows={4}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setReassignModalLead(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReassigning || !internalReassignNotes.trim() || !targetAssigneeId}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-lg shadow-blue-600/30"
                >
                  {isReassigning ? (
                    <span>Reassigning...</span>
                  ) : (
                    <>
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Confirm Reassignment</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. FOLLOW-UP CADENCE & ACTION MODAL (Requirement 2) */}
      {followupModalLead && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1424] border border-slate-700/80 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-fade-in flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Customer Follow-Up Center</h3>
                  <p className="text-[11px] text-slate-400">Configure Auto vs Manual cadence or log follow-up call outcome</p>
                </div>
              </div>
              <button
                onClick={() => setFollowupModalLead(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Lead Card */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-sm">{followupModalLead.productName}</div>
                  <div className="text-slate-400">
                    Buyer: <strong className="text-slate-200">{followupModalLead.buyerName}</strong> • {followupModalLead.phone || followupModalLead.email || ''}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30">
                    {followupModalLead.pipelineStage}
                  </div>
                </div>
              </div>

              {/* Section 1: Follow-Up Cadence Setup */}
              <form onSubmit={handleFollowupSubmit} className="space-y-4 bg-slate-900/40 p-4 rounded-xl border border-slate-800/80">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Follow-Up Cadence Mode:</span>
                  </span>
                  <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => setFollowupMode('AUTO')}
                      className={`px-3 py-1 rounded font-semibold transition-all ${
                        followupMode === 'AUTO'
                          ? 'bg-cyan-600 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ⚡ Auto Followup
                    </button>
                    <button
                      type="button"
                      onClick={() => setFollowupMode('MANUAL')}
                      className={`px-3 py-1 rounded font-semibold transition-all ${
                        followupMode === 'MANUAL'
                          ? 'bg-purple-600 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      📅 Manual Followup
                    </button>
                  </div>
                </div>

                {followupMode === 'AUTO' ? (
                  <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-xl p-3 text-xs space-y-2">
                    <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Autonomous Email Reminder Engine Active</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      System will automatically send polite commercial follow-up emails to <strong>{followupModalLead.email || 'customer email'}</strong> asking for their reply.
                      The cadence pauses immediately once the buyer replies or status advances to Won/Lost.
                    </p>
                    <div className="text-[10px] text-cyan-400 font-mono">
                      Current reminders sent: {followupModalLead.autoFollowupCount || 0}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1.5">
                        System Forces Follow-Up Days After (Requirement 2):
                      </label>
                      <div className="grid grid-cols-5 gap-2">
                        {[1, 2, 3, 5, 7].map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() => {
                              setFollowupDueDays(days);
                              setCustomFollowupDate('');
                            }}
                            className={`py-2 px-1 text-xs font-bold rounded-lg border text-center transition-all ${
                              followupDueDays === days && !customFollowupDate
                                ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            +{days} Day{days > 1 ? 's' : ''}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs text-slate-400">Or Pick Custom Date:</span>
                      <input
                        type="date"
                        value={customFollowupDate}
                        onChange={(e) => setCustomFollowupDate(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1">
                        Follow-Up Objective / Milestone:
                      </label>
                      <input
                        type="text"
                        value={followupNotes}
                        onChange={(e) => setFollowupNotes(e.target.value)}
                        placeholder="e.g., Check drawing clearance, discuss payment terms, revise CPQ quote..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSavingFollowup}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow"
                  >
                    Save Cadence
                  </button>
                </div>
              </form>

              {/* Section 2: Log Follow-Up Call Outcome & Close Cycle */}
              <div className="space-y-3 bg-slate-900/40 p-4 rounded-xl border border-slate-800/80">
                <div className="border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Log Follow-up Outcome & Update Cycle:</span>
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="text-xs text-slate-300">Call / Meeting Outcome:</label>
                  <select
                    value={followupOutcomeType}
                    onChange={(e) => setFollowupOutcomeType(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="CALL_CONNECTED">📞 Call Connected & Detailed Discussion</option>
                    <option value="MEETING_DONE">🤝 Factory Visit / Video Meeting Conducted</option>
                    <option value="WHATSAPP_CHAT">💬 Active WhatsApp Clarifications Exchanged</option>
                    <option value="NOT_REACHABLE">📵 Customer Not Reachable / Switched Off</option>
                    <option value="BUSY_CALLBACK">⏳ Customer Busy - Requested Callback</option>
                    <option value="POSTPONED">⏸️ Customer Postponed Purchase</option>
                  </select>

                  <textarea
                    value={followupOutcomeNotes}
                    onChange={(e) => setFollowupOutcomeNotes(e.target.value)}
                    placeholder="Enter discussion notes, buyer feedback, requested modifications..."
                    rows={2}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />

                  <div className="pt-1">
                    <label className="text-xs text-slate-400 block mb-1">Schedule Next Follow-Up:</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 5, 7].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setScheduleNextFollowupDays(d)}
                          className={`px-2.5 py-1 text-xs rounded-lg border font-semibold ${
                            scheduleNextFollowupDays === d
                              ? 'bg-emerald-600 text-white border-emerald-400'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          +{d}d
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setScheduleNextFollowupDays(null)}
                        className={`px-2.5 py-1 text-xs rounded-lg border font-semibold ${
                          scheduleNextFollowupDays === null
                            ? 'bg-slate-700 text-white border-slate-500'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        None
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={handleCompleteFollowup}
                      disabled={isSavingFollowup}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/30 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Follow-Up Completed</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* DELETE QUOTATION MODAL (LEAD VIEW) */}
      {leadDeletingQuote && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1424] border border-rose-500/40 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-bold text-white">Delete Quotation: {leadDeletingQuote.quotationNumber}</h3>
              </div>
              <button
                onClick={() => setLeadDeletingQuote(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quote details summary */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 text-xs space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Quotation Number:</span>
                <span className="font-mono font-bold text-purple-400">{leadDeletingQuote.quotationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Grand Total:</span>
                <span className="font-mono font-bold text-emerald-400">₹{leadDeletingQuote.grandTotal?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Linked Lead:</span>
                <span className="font-semibold text-slate-200">{selectedLead?.buyerName} ({selectedLead?.productName})</span>
              </div>
            </div>

            {/* Mandatory Reason Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">
                Mandatory Logical Reason for Deletion: <span className="text-rose-400">*</span>
              </label>
              <select
                value={leadDeletePreset}
                onChange={(e) => setLeadDeletePreset(e.target.value)}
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
                value={leadDeleteCustomReason}
                onChange={(e) => setLeadDeleteCustomReason(e.target.value)}
                placeholder="Explain why this quotation is being deleted..."
                rows={3}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Audit Compliance:</strong> Deleting this quotation will log an official deletion entry in this lead's Customer Discussion History with your reason, and revert the pipeline stage back to <strong>Specs Qualified</strong>.
              </span>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setLeadDeletingQuote(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteLeadQuote}
                disabled={isDeletingLeadQuote}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingLeadQuote ? 'Deleting...' : 'Confirm & Delete Quotation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. ADD DIRECT / REFERENCE LEAD MODAL */}
      {isAddDirectLeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-4xl w-full space-y-5 shadow-2xl overflow-y-auto max-h-[92vh] scrollbar-thin">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white">
                      {directLeadForm.leadPurpose === 'INTRODUCTION' ? 'Record Lead & Share 2026 Company Profile' : 'Record Direct / Reference Lead & Quotation'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold">
                      {directLeadForm.leadPurpose === 'INTRODUCTION' ? '2026 Intro Suite' : 'CPQ Interlinked'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {directLeadForm.leadPurpose === 'INTRODUCTION'
                      ? 'Share official company introduction letter, 2026 MHE catalog, Dingli & Stakon dealership profiles'
                      : 'Direct networking, customer recommendation, repeat client order & sequential quotation generation'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddDirectLeadModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDirectLead} className="space-y-4">
              {/* Lead Purpose Switcher */}
              <div className="bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDirectLeadForm((prev: any) => ({
                    ...prev,
                    leadPurpose: 'INTRODUCTION',
                    createQuotationNow: false,
                    pipelineStage: 'CONTACTED'
                  }))}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    directLeadForm.leadPurpose === 'INTRODUCTION'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-900/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-emerald-300" />
                  <span>🏢 Company Intro &amp; 2026 Catalogs</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-normal">No Equipment Required</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDirectLeadForm((prev: any) => ({
                    ...prev,
                    leadPurpose: 'QUOTATION',
                    createQuotationNow: true,
                    pipelineStage: 'CONTACTED'
                  }))}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    directLeadForm.leadPurpose !== 'INTRODUCTION'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <FileText className="w-4 h-4 text-blue-300" />
                  <span>📑 Equipment RFQ / Commercial Quotation</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-normal">CPQ Linked</span>
                </button>
              </div>
              {/* Row 1: Source & Referral */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Lead Source Channel <span className="text-emerald-400">*</span>
                  </label>
                  <select
                    value={directLeadForm.source}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, source: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    <option value="REFERENCE">🤝 Customer Reference / Recommendation</option>
                    <option value="DIRECT_NETWORKING">📞 Direct Regular Contact / Networking</option>
                    <option value="EXISTING_CLIENT">🔄 Existing Client Repeat Order</option>
                    <option value="EXHIBITION">🏛️ Exhibition / Industrial Trade Fair</option>
                    <option value="WEBSITE">🌐 Official Website Direct RFQ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Referred By / Contact Network
                  </label>
                  <input
                    type="text"
                    value={directLeadForm.referredBy}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, referredBy: e.target.value })}
                    placeholder="e.g. Mr. Nalavade (Asian Paints) / Direct Discussion"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Existing Customer Auto-Fill Picker */}
              <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/40 border border-blue-500/30 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-blue-200">
                      Existing Customer Master Directory ({existingCustomersList.length} Accounts)
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-medium hidden sm:inline">
                      Auto-fills Company, Contact, Phone, Email, Location &amp; GST
                    </span>
                  </div>
                  {selectedExistingCustomer && (
                    <button
                      type="button"
                      onClick={handleClearSelectedCustomer}
                      className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 bg-rose-500/10 px-2 py-0.5 rounded-lg border border-rose-500/20 transition-colors"
                      title="Clear selection to type a new customer manually"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear &amp; Enter New Customer</span>
                    </button>
                  )}
                </div>

                <div className="relative">
                  <select
                    value={selectedExistingCustomer?.id || ''}
                    onChange={(e) => {
                      const found = existingCustomersList.find((c) => c.id === e.target.value);
                      if (found) {
                        handleSelectExistingCustomer(found);
                      } else {
                        handleClearSelectedCustomer();
                      }
                    }}
                    className="w-full bg-slate-950 border border-blue-500/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400 font-medium cursor-pointer"
                  >
                    <option value="">
                      {isLoadingDirectModal
                        ? '⏳ Loading Customer Master directory...'
                        : `-- 🔍 Choose an Existing Customer (${existingCustomersList.length} accounts available) --`}
                    </option>
                    {existingCustomersList.map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        {cust.companyName} — {cust.contactPerson || 'Contact'} ({cust.phone || 'No phone'}) • {cust.city || 'Pune'} [{cust.customerCode}]
                      </option>
                    ))}
                  </select>
                </div>

                {selectedExistingCustomer && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs animate-fade-in">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-emerald-200">
                        <strong>{selectedExistingCustomer.companyName}</strong> [{selectedExistingCustomer.customerCode}]
                        {selectedExistingCustomer.contactPerson && ` • Contact: ${selectedExistingCustomer.contactPerson}`}
                        {selectedExistingCustomer.phone && ` (${selectedExistingCustomer.phone})`}
                        {selectedExistingCustomer.city && ` • ${selectedExistingCustomer.city}, ${selectedExistingCustomer.state || ''}`}
                        {selectedExistingCustomer.gstin && ` • GSTIN: ${selectedExistingCustomer.gstin}`}
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase bg-emerald-500/20 px-2 py-0.5 rounded">
                      Linked to Master
                    </span>
                  </div>
                )}
              </div>

              {/* Row 2: Customer & Contact Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Customer / Company Name <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={directLeadForm.companyName}
                    onChange={(e) => {
                      setDirectLeadForm({ ...directLeadForm, companyName: e.target.value });
                      setIsCustomerSuggestionsOpen(true);
                    }}
                    onFocus={() => setIsCustomerSuggestionsOpen(true)}
                    placeholder="e.g. Asian Paints Ltd / Nelson Global"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />

                  {/* Smart inline suggestions popup when typing */}
                  {isCustomerSuggestionsOpen && directLeadForm.companyName?.trim().length >= 2 && !selectedExistingCustomer && (
                    (() => {
                      const q = directLeadForm.companyName.toLowerCase().trim();
                      const matches = existingCustomersList.filter((c) =>
                        c.companyName?.toLowerCase().includes(q) ||
                        c.contactPerson?.toLowerCase().includes(q) ||
                        c.phone?.includes(q) ||
                        c.city?.toLowerCase().includes(q)
                      ).slice(0, 5);

                      if (matches.length === 0) return null;

                      return (
                        <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-slate-900 border border-blue-500/50 rounded-xl shadow-2xl p-1.5 space-y-1">
                          <div className="px-2 py-1 text-[10px] font-bold text-blue-400 flex items-center justify-between border-b border-slate-800">
                            <span>MATCHING CUSTOMER MASTER RECORDS</span>
                            <span className="text-slate-500">Click to auto-fill</span>
                          </div>
                          {matches.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleSelectExistingCustomer(c)}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-600/20 text-slate-200 hover:text-white transition-colors flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-bold text-blue-300">{c.companyName}</div>
                                <div className="text-[11px] text-slate-400">
                                  {c.contactPerson} • {c.phone} • {c.city}
                                </div>
                              </div>
                              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                Auto-Fill ➔
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })()
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Contact Person Name <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={directLeadForm.buyerName}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, buyerName: e.target.value })}
                    placeholder="e.g. Mr. Rajesh Sharma"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Phone / WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={directLeadForm.phone}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, phone: e.target.value })}
                    placeholder="e.g. 9822000000"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>

              {/* Row 3: Email, City, State */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Official Email Address
                  </label>
                  <input
                    type="email"
                    value={directLeadForm.email}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, email: e.target.value })}
                    placeholder="e.g. purchase@company.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Plant Location / City
                  </label>
                  <input
                    type="text"
                    value={directLeadForm.city}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, city: e.target.value })}
                    placeholder="e.g. Pune / Chakan / Sanand"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    value={directLeadForm.state}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, state: e.target.value })}
                    placeholder="e.g. Maharashtra"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Row 4 & 5 or 2026 Company Introduction Suite */}
              {directLeadForm.leadPurpose === 'INTRODUCTION' ? (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-teal-950/40 border border-emerald-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                      <Sparkles className="w-4 h-4" />
                      <span>Official 2026 Aguatech Introduction &amp; Multi-Product Catalog Suite</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      4 Official Documents Included
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Designed for new corporate accounts, reference clients, and procurement introductions without requiring equipment selection or quotes:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-white">Introduction Letter.pdf</div>
                        <div className="text-[10px] text-slate-400">Executive Introduction by Yogesh Patil</div>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-white">AEPL BROCHURE.pdf</div>
                        <div className="text-[10px] text-slate-400">Full 2026 Material Handling Catalog</div>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-white">Dingli Post.png</div>
                        <div className="text-[10px] text-slate-400">Authorized Dealer for Aerial Work Platforms</div>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-purple-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-white">STAKON Full Equipment Catalog.pdf</div>
                        <div className="text-[10px] text-slate-400">Reach, Electric &amp; Walkie Stackers, Counterbalance &amp; Tow Trucks</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Preliminary Equipment Interest / Focus Area (Optional)
                    </label>
                    <input
                      type="text"
                      value={directLeadForm.productName}
                      onChange={(e) => setDirectLeadForm({ ...directLeadForm, productName: e.target.value })}
                      placeholder="e.g. Electric Stackers / Scissor Lifts / Goods Lifts (Optional, default: General MHE Catalog)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {directLeadForm.email ? (
                    <label className="flex items-center gap-2 pt-2 border-t border-emerald-500/20 cursor-pointer text-xs font-semibold text-emerald-300">
                      <input
                        type="checkbox"
                        checked={directLeadForm.sendIntroImmediately ?? true}
                        onChange={(e) => setDirectLeadForm({ ...directLeadForm, sendIntroImmediately: e.target.checked })}
                        className="rounded text-emerald-500 focus:ring-emerald-400"
                      />
                      <span>📧 Dispatch Official Company Profile &amp; 4 Catalogs to {directLeadForm.email} immediately after saving</span>
                    </label>
                  ) : (
                    <p className="text-[11px] text-amber-300/80 pt-1">
                      💡 Tip: Fill in the Official Email above to automatically send the 2026 Introduction Package.
                    </p>
                  )}
                </div>
              ) : (
                /* Row 4: Product Master & Machinery Scope (Supports 1 to Many Products in Same Lead) */
                (() => {
                const formItems: DirectLeadProductItem[] = Array.isArray(directLeadForm.productItems) && directLeadForm.productItems.length > 0
                  ? directLeadForm.productItems
                  : [createEmptyProductItem()];
                const totalUnitsCount = formItems.reduce((s, it) => s + Math.max(1, Math.round(Number(it.quantity) || 1)), 0);
                const itemsPricedSum = Math.round(
                  formItems.reduce(
                    (s, it) => s + Math.max(1, Math.round(Number(it.quantity) || 1)) * (Number(String(it.unitPrice || '').replace(/[^0-9.]/g, '')) || 0),
                    0
                  )
                );

                return (
                  <>
                    <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                          Product & Machinery Selection ({formItems.length} {formItems.length === 1 ? 'Product' : 'Products'})
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/30 text-[10px] font-mono">
                            {formItems.length} {formItems.length === 1 ? 'Item' : 'Items'} • {totalUnitsCount} {totalUnitsCount === 1 ? 'Unit' : 'Units'}
                            {itemsPricedSum > 0 ? ` • Sum ₹${itemsPricedSum.toLocaleString('en-IN')}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={handleAddProductItem}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold inline-flex items-center gap-1 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Product</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {formItems.map((item, idx) => {
                          const itemQty = Math.max(1, Math.round(Number(item.quantity) || 1));
                          const itemRate = Number(String(item.unitPrice || '').replace(/[^0-9.]/g, '')) || 0;
                          const itemLineTotal = Math.round(itemQty * itemRate);
                          return (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-slate-900/75 border border-slate-800/90 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                                    Product #{idx + 1}
                                  </span>
                                  {itemLineTotal > 0 && (
                                    <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                                      Line Total: ₹{itemLineTotal.toLocaleString('en-IN')}
                                    </span>
                                  )}
                                </div>
                                {formItems.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveProductItem(idx)}
                                    className="px-2 py-0.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                                    title={`Remove Product #${idx + 1}`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Remove</span>
                                  </button>
                                )}
                              </div>

                              <div className="mb-2">
                                <label className="block text-[11px] font-semibold text-purple-300 mb-1">
                                  Search Model No. / Equipment from Master Catalog ({masterProducts.length} Models)
                                </label>
                                <ProductModelSelector
                                  products={masterProducts}
                                  modelCode={item.selectedProductCode}
                                  onSelectProduct={(prod) => handleMasterProductItemSelect(idx, prod)}
                                  placeholder="Type model code (e.g. ASP1000, ASEP 2.0, AHPT 2.5, ASES 1.5, S1212AC+)..."
                                />
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                                <div className="md:col-span-6">
                                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                                    Or Quick Pick Standard Preset
                                  </label>
                                  <SearchableSelect
                                    value={item.selectedProductCode}
                                    allowClear
                                    accentColor="blue"
                                    placeholder="-- Search Aguatech Catalog / Product Master --"
                                    searchPlaceholder="Search model code, equipment name, Dingli, Stakon..."
                                    options={[
                                      ...STANDARD_PRODUCT_PRESETS.map((p): SearchableOption => ({
                                        value: p.code,
                                        code: p.code !== 'CUSTOM_EQUIPMENT' ? p.code : undefined,
                                        label: p.name,
                                        badge: 'PRESET',
                                        badgeColor: 'cyan',
                                        meta: p.rate ? `₹${p.rate.toLocaleString('en-IN')}` : undefined,
                                        keywords: [p.code, p.name].filter(Boolean).join(' ')
                                      })),
                                      ...masterProducts.map((p): SearchableOption => ({
                                        value: p.itemCode || p.id,
                                        code: p.itemCode || undefined,
                                        label: p.name,
                                        sublabel: [p.category, p.hsnCode ? `HSN ${p.hsnCode}` : ''].filter(Boolean).join(' • '),
                                        badge: 'MASTER',
                                        badgeColor: 'blue',
                                        meta: p.basePrice ? `₹${p.basePrice.toLocaleString('en-IN')}` : undefined,
                                        keywords: [p.itemCode, p.name, p.category, p.hsnCode].filter(Boolean).join(' ')
                                      }))
                                    ]}
                                    onChange={(val) => handleProductItemSelection(idx, val)}
                                  />
                                </div>

                                <div className="md:col-span-2">
                                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                                    Quantity <span className="text-emerald-400">*</span>
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(e) => handleUpdateProductItem(idx, { quantity: e.target.value })}
                                    placeholder="1"
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                                  />
                                </div>

                                <div className="md:col-span-4">
                                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                                    Est. Unit Rate (₹ incl. GST)
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={item.unitPrice}
                                    onChange={(e) => handleUpdateProductItem(idx, { unitPrice: e.target.value })}
                                    placeholder="Auto from catalog or enter ₹"
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-emerald-300 focus:outline-none focus:border-emerald-500 font-mono"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                                  Product & Machinery Scope (Equipment Name & Rating) <span className="text-emerald-400">*</span>
                                </label>
                                <input
                                  type="text"
                                  required={idx === 0}
                                  value={item.productName}
                                  onChange={(e) => handleUpdateProductItem(idx, { productName: e.target.value })}
                                  placeholder="e.g. Full Electric Stacker 2.0T / 6.0Mtr / Hand Pallet Truck 2.5T"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                                />
                              </div>

                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                                    Custom Modifications & Engineering Deviations (Optional)
                                  </label>
                                  <span className="text-[10px] text-slate-400">
                                    Merged directly into CPQ line item #{idx + 1}
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  value={item.customSpecs}
                                  onChange={(e) => handleUpdateProductItem(idx, { customSpecs: e.target.value })}
                                  placeholder="e.g. Extended fork length 1400mm, AC motor, 6.5m duplex mast, PU wheels"
                                  className="w-full bg-slate-900 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-amber-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleAddProductItem}
                        className="w-full py-2.5 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+ Add Another Product (Add 2nd, 3rd, 4th, 5th+ Equipment to This Same Lead)</span>
                      </button>
                    </div>

                    {/* Row 5: Quotation Sequential Number & Dual Dates */}
                    <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          Quotation Reference & Commercial Terms
                        </span>
                        <div className="flex items-center gap-2">
                          {autoQuotationNumber && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono">
                              Auto-Seq: {autoQuotationNumber}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Quotation Ref No.
                          </label>
                          <input
                            type="text"
                            value={directLeadForm.quotationRef}
                            onChange={(e) => setDirectLeadForm({ ...directLeadForm, quotationRef: e.target.value })}
                            placeholder="e.g. AEPL/26/CE-0371"
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-emerald-400 font-bold focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Quotation Date (Backdate)
                          </label>
                          <input
                            type="date"
                            value={directLeadForm.quotationDate}
                            onChange={(e) => setDirectLeadForm({ ...directLeadForm, quotationDate: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Lead Inquiry Date
                          </label>
                          <input
                            type="date"
                            value={directLeadForm.inquiryDate}
                            onChange={(e) => setDirectLeadForm({ ...directLeadForm, inquiryDate: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <label className="block text-[11px] font-semibold text-slate-300">
                              Quoted / Probable Value (₹)
                            </label>
                            {directLeadForm.hasManualTotal && itemsPricedSum > 0 && (
                              <button
                                type="button"
                                onClick={handleResetAutoTotal}
                                className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold"
                                title="Reset to sum of all product rows"
                              >
                                Auto-Sum
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={directLeadForm.probableValue}
                            onChange={(e) => setDirectLeadForm({ ...directLeadForm, probableValue: e.target.value, hasManualTotal: true })}
                            placeholder={itemsPricedSum > 0 ? String(itemsPricedSum) : 'e.g. 782100'}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Expected PO Value (₹)
                          </label>
                          <input
                            type="number"
                            value={directLeadForm.expectedPoValue}
                            onChange={(e) => setDirectLeadForm({ ...directLeadForm, expectedPoValue: e.target.value })}
                            placeholder="e.g. 782100"
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-emerald-400 font-bold focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            PO Expected By / Timeline
                          </label>
                          <input
                            type="text"
                            value={directLeadForm.expectedPoDate}
                            onChange={(e) => setDirectLeadForm({ ...directLeadForm, expectedPoDate: e.target.value })}
                            placeholder="e.g. December 1st week / Nov end"
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                );
              })())}

              {/* Row 6: Sales Engineer Assignment & Designated Official Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Assign Sales Engineer <span className="text-emerald-400">*</span>
                  </label>
                  {!isAdmin && currentUser ? (
                    <select
                      value={currentUser.name}
                      disabled
                      className="w-full bg-slate-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-emerald-300 font-semibold cursor-not-allowed"
                    >
                      <option value={currentUser.name}>
                        {currentUser.name} ({currentUser.designation || currentUser.role})
                      </option>
                    </select>
                  ) : (
                    <select
                      value={directLeadForm.assignedTo}
                      onChange={(e) => handleAssignedSalesmanChange(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                    >
                      {salesTeam && salesTeam.length > 0 ? (
                        salesTeam.map((u) => (
                          <option key={u.id} value={u.name}>
                            {u.name} ({u.designation || u.role})
                          </option>
                        ))
                      ) : (
                        <option value="YOGESH PATIL">Yogesh Patil (Manager Sales & AfterSales)</option>
                      )}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Designated Sales Rep Official Email</span>
                    <span className="text-[10px] text-cyan-400 font-normal">Quotation Dispatch Address</span>
                  </label>
                  <input
                    type="email"
                    value={directLeadForm.senderEmail}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, senderEmail: e.target.value })}
                    placeholder="e.g. yburase@aguatech.in"
                    className="w-full bg-slate-950 border border-cyan-500/40 rounded-xl px-3 py-2 text-xs text-cyan-300 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
              </div>

              {/* Row 7: Follow-up Mechanism (Auto vs. Manual) */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-purple-400" />
                    Follow-Up Cadence & Action Mechanism
                  </span>
                  <span className="text-[11px] text-purple-300">
                    Next Due: {directLeadForm.nextFollowupDate || 'Pending'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Follow-up Mechanism
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDirectLeadForm({ ...directLeadForm, followupType: 'AUTO' })}
                        className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          directLeadForm.followupType === 'AUTO'
                            ? 'bg-purple-600/20 text-purple-300 border-purple-500'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        🤖 Auto Cadence
                      </button>
                      <button
                        type="button"
                        onClick={() => setDirectLeadForm({ ...directLeadForm, followupType: 'MANUAL' })}
                        className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          directLeadForm.followupType === 'MANUAL'
                            ? 'bg-blue-600/20 text-blue-300 border-blue-500'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        👤 Manual Track
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Cadence Interval
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {[3, 7, 14, 30].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => handleFollowupDaysChange(days)}
                          className={`py-1.5 rounded-xl text-xs font-semibold border text-center transition-all ${
                            directLeadForm.followupIntervalDays === days
                              ? 'bg-purple-600 text-white border-purple-500'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {days}d
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Next Follow-up Due Date
                    </label>
                    <input
                      type="date"
                      value={directLeadForm.nextFollowupDate}
                      onChange={(e) => setDirectLeadForm({ ...directLeadForm, nextFollowupDate: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Row 8: CPQ Immediate Quotation Generation Toggle & Format */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-purple-950/40 border border-blue-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={directLeadForm.createQuotationNow}
                      onChange={(e) => setDirectLeadForm({ ...directLeadForm, createQuotationNow: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-slate-900 border-slate-700"
                    />
                    <span className="text-xs font-bold text-white">
                      Create & Link Formal Quotation in CPQ Engine Immediately
                    </span>
                  </label>
                  <span className="text-[10px] text-blue-300 font-mono">
                    Print PDF & Email Ready
                  </span>
                </div>

                {directLeadForm.createQuotationNow && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Quotation Format Type
                      </label>
                      <select
                        value={directLeadForm.quotationFormat}
                        onChange={(e) => setDirectLeadForm({ ...directLeadForm, quotationFormat: e.target.value })}
                        className="w-full bg-slate-900 border border-blue-500/40 rounded-xl px-3 py-2 text-xs text-blue-200 font-semibold focus:outline-none focus:border-blue-400"
                      >
                        <option value="STANDARD">Format 1 — Commercial Offer (Standard Commercial Proposal)</option>
                        <option value="TECHNICAL">Format 2 — Multi-Parameter Specification Matrix (Engineered MHE)</option>
                        <option value="SCISSOR_LIFT">Format 3 — Aerial & Scissor Lift Platform Standard</option>
                        <option value="TURNKEY">Format 4 — Turnkey MHE & Goods Lift Specification</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        CPQ Synchronization Target
                      </label>
                      <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                        <span>Visible in "Sales Orders & Invoicing" & Reports Hub</span>
                        <span className="text-emerald-400 font-semibold font-mono">Auto-Linked</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Row 9: Stage & Discussion Notes */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Current Pipeline Stage
                  </label>
                  <select
                    value={directLeadForm.pipelineStage}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, pipelineStage: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    <option value="CONTACTED">Under Discussion / Contacted</option>
                    <option value="QUALIFIED">Specs Qualified & Budget Frozen</option>
                    <option value="QUOTATION_SENT">Formal Quotation Submitted</option>
                    <option value="NEGOTIATING">Final Price Submitted / PO Expected</option>
                    <option value="WON">Order Converted (PO Received)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Technical Discussion & Commercial Remarks
                  </label>
                  <input
                    type="text"
                    value={directLeadForm.notes}
                    onChange={(e) => setDirectLeadForm({ ...directLeadForm, notes: e.target.value })}
                    placeholder="e.g. Price discussed with VP Purchase. Battery specs confirmed."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddDirectLeadModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDirectLead}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isSubmittingDirectLead ? 'Recording...' : 'Register Direct Lead & Quotation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. IMPORT SALESMAN STATEMENT (EXCEL / CSV) MODAL */}
      {isImportStatementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-2xl w-full space-y-5 shadow-2xl overflow-y-auto max-h-[90vh] scrollbar-thin">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Import Salesman Pipeline Statement</h3>
                  <p className="text-xs text-slate-400">Paste CSV or Excel exported pipeline data with quotation numbers and PO forecasts</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsImportStatementModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Supported Aguatech Excel Statement Columns:</span>
                </p>
                <p className="text-slate-300 font-mono text-[11px]">
                  Sr. No., Sales Person, Customer Name, Location, State, Quot. No., Quot. Date, Product, Qty., Rate, Value, Expected PO, Contact Person, Contact No, Mail ID, Current Status, PO Expected by, Remarks
                </p>
                <p className="text-slate-400 text-[10px]">
                  💡 Continuation rows with empty customer names automatically inherit the parent quote's client and salesman.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Default Sales Person (for rows with empty Rep code)
                </label>
                {!isAdmin && currentUser ? (
                  <select
                    value={currentUser.name}
                    disabled
                    className="w-full bg-slate-950 border border-purple-500/40 rounded-xl px-3 py-2 text-xs text-purple-300 font-semibold cursor-not-allowed"
                  >
                    <option value={currentUser.name}>
                      {currentUser.name} ({currentUser.designation || currentUser.role})
                    </option>
                  </select>
                ) : (
                  <select
                    value={statementSalesPerson}
                    onChange={(e) => setStatementSalesPerson(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 font-semibold"
                  >
                    {salesTeam && salesTeam.length > 0 ? (
                      salesTeam.map((u) => (
                        <option key={u.id} value={u.name}>
                          {u.name} ({u.designation || u.role})
                        </option>
                      ))
                    ) : (
                      <option value="YOGESH PATIL">Yogesh Patil (Manager Sales & AfterSales)</option>
                    )}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Paste Excel CSV Content
                </label>
                <textarea
                  rows={8}
                  value={statementCsvText}
                  onChange={(e) => setStatementCsvText(e.target.value)}
                  placeholder="Paste your CSV or copy from Excel (e.g. Current_Key_Enquiry_-_N.xlsx) here..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-purple-500 scrollbar-thin"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsImportStatementModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleImportStatement}
                  disabled={isImportingStatement || !statementCsvText.trim()}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isImportingStatement ? 'Synchronizing...' : 'Import & Synchronize Statement'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* 9. QUICK QUOTATION APPROVAL MODAL (1st Appr Mgr / 2nd Appr MD) */}
      {quickApprovalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-[#0b1329] border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                {quickApprovalLead.stage === 'MANAGER' ? (
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {quickApprovalLead.stage === 'MANAGER' ? 'Stage 1 Approval — Sales Manager Review' : 'Stage 2 Final Sign-Off — Managing Director'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Quotation {quickApprovalLead.quote.quotationNumber} • Rs. {quickApprovalLead.quote.grandTotal.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setQuickApprovalLead(null);
                  setQuickApprovalNotes('');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400 font-medium">Customer:</span>
                <span className="font-bold text-white text-right">{quickApprovalLead.lead.buyerName} {quickApprovalLead.lead.companyName ? `(${quickApprovalLead.lead.companyName})` : ''}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400 font-medium">Inquired Product:</span>
                <span className="text-blue-300 font-semibold text-right">{quickApprovalLead.lead.productName}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400 font-medium">Assigned Engineer:</span>
                <span className="text-slate-200 text-right">{quickApprovalLead.lead.assignedUser?.name || quickApprovalLead.lead.assignedTo || 'Sales Team'}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300 border-t border-slate-800/80 pt-2">
                <span className="text-slate-400 font-medium">Commercial Total:</span>
                <span className="font-bold font-mono text-emerald-400 text-base">₹{quickApprovalLead.quote.grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Reviewer / Sign-off Authority
              </label>
              <input
                type="text"
                value={currentUser?.name || (quickApprovalLead.stage === 'MANAGER' ? 'Sales Manager' : 'Managing Director')}
                disabled
                className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 font-medium cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Approval Notes / Reviewer Remarks
              </label>
              <textarea
                rows={3}
                value={quickApprovalNotes}
                onChange={(e) => setQuickApprovalNotes(e.target.value)}
                placeholder={quickApprovalLead.stage === 'MANAGER' ? 'Approved commercial pricing and technical specifications scope.' : 'Final Management sign-off granted. Authorized for client dispatch.'}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={quickApprovalLead.stage === 'MANAGER' ? handleManagerApproveFromCRM : handleManagementApproveFromCRM}
                disabled={isExecutingQuickApproval}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-lg transition-all flex items-center justify-center gap-1.5 ${
                  quickApprovalLead.stage === 'MANAGER'
                    ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/30'
                    : 'bg-purple-600 hover:bg-purple-500 shadow-purple-600/30'
                } disabled:opacity-50`}
              >
                {isExecutingQuickApproval ? (
                  <span>Processing...</span>
                ) : quickApprovalLead.stage === 'MANAGER' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Grant 1st Approval & Forward to MD</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Grant MD Sign-Off & Sync Master</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRejectFromCRM}
                disabled={isExecutingQuickApproval}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 transition-all disabled:opacity-50"
                title="Return quotation to Draft state for adjustments"
              >
                <span>Return for Revision</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 10. DISPATCH QUOTATION MODAL */}
      {dispatchingQuotationLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-[#0b1329] border border-cyan-500/40 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/20">
                  <Send className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-2">
                    <span>Dispatch Quotation to Customer</span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      Google Workspace SMTP
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Official dispatch from <span className="text-cyan-300 font-semibold font-mono">info@aguatech.in</span> via Office Dispatcher Relay
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDispatchingQuotationLead(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Proposal Commercial Summary */}
            <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/90 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">Quotation Reference</span>
                <span className="font-bold text-white font-mono text-sm">
                  {dispatchingQuotationLead.quote.quotationNumber}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Commercial Value</span>
                <span className="font-bold text-emerald-400 font-mono text-sm">
                  ₹{Number(dispatchingQuotationLead.quote.grandTotal || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Client / Company</span>
                <span className="font-semibold text-slate-200">
                  {dispatchingQuotationLead.lead.buyerName} {dispatchingQuotationLead.lead.companyName ? `(${dispatchingQuotationLead.lead.companyName})` : ''}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Equipment / Product</span>
                <span className="font-semibold text-blue-300 truncate block">
                  {dispatchingQuotationLead.lead.productName || 'Industrial MHE'}
                </span>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    From (Sending Email Account)
                  </label>
                  <span className="text-[10px] text-emerald-300 font-semibold">
                    {dispatchSenderUserId === 'INFO_FALLBACK' ? 'Central Fallback' : 'Option B Connected'}
                  </span>
                </div>
                <select
                  value={dispatchSenderUserId}
                  onChange={(e) => setDispatchSenderUserId(e.target.value)}
                  className="w-full bg-slate-950 border border-cyan-500/40 rounded-xl px-3 py-2 text-xs text-cyan-200 font-mono focus:outline-none focus:border-cyan-400"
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
              </div>
              {(() => {
                if (!dispatchingQuotationLead) return null;
                const { lead, quote } = dispatchingQuotationLead;
                const compLower = (quote.customerCompany || lead.companyName || lead.buyerName || '').trim().toLowerCase();
                const custRec = existingCustomersList.find(
                  (c: any) => (quote.customerId && c.id === quote.customerId) || (compLower && (c.companyName || '').trim().toLowerCase() === compLower)
                );
                const plants: any[] = custRec?.shippingAddresses || [];
                const activePlant =
                  (dispatchPlantId && dispatchPlantId !== '__NEW__' ? plants.find((p: any) => p.id === dispatchPlantId) : undefined) ||
                  (dispatchPlantName ? plants.find((p: any) => (p.plantName || '').trim().toLowerCase() === dispatchPlantName.trim().toLowerCase()) : undefined);
                const parseEmails = (raw?: string) =>
                  String(raw || '').split(/[;,]+/).map(s => s.trim()).filter(s => s.length > 3 && s.includes('@'));
                const plantChips = activePlant ? parseEmails(activePlant.plantEmails).map(em => ({ em, label: activePlant.plantName })) : [];
                const otherChips = plants
                  .filter((p: any) => !activePlant || p.id !== activePlant.id)
                  .flatMap((p: any) => parseEmails(p.plantEmails).map(em => ({ em, label: p.plantName })));
                const allChips = [...plantChips, ...otherChips];
                const isNew = dispatchPlantId === '__NEW__';

                return (
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-cyan-500/25 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-cyan-300">
                        🏭 Connected Customer Plant / Unit (Emails Auto-Saved Per Plant)
                      </span>
                      <span className="text-[10px] text-slate-400">{plants.length} plant(s) registered</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={isNew ? '__NEW__' : (dispatchPlantId || '')}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__NEW__') {
                            setDispatchPlantId('__NEW__');
                            setDispatchPlantName('');
                          } else {
                            const pl = plants.find((p: any) => p.id === val);
                            setDispatchPlantId(val);
                            setDispatchPlantName(pl?.plantName || '');
                            const pEmails = parseEmails(pl?.plantEmails);
                            if (pEmails.length > 0 && window.confirm(`Load ${pEmails.length} saved email(s) for Plant "${pl?.plantName}"?`)) {
                              setDispatchRecipientEmail(pEmails.join(', '));
                            }
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="">-- Select Plant / Works (Auto: Primary) --</option>
                        {plants.map((p: any) => (
                          <option key={p.id} value={p.id}>
                            {p.plantName} ({p.city || 'Works'}) — {parseEmails(p.plantEmails).length} email(s)
                          </option>
                        ))}
                        <option value="__NEW__">+ Add New Plant / Unit Name...</option>
                      </select>
                      {(isNew || (!dispatchPlantId && plants.length === 0)) && (
                        <input
                          type="text"
                          value={dispatchPlantName}
                          onChange={(e) => setDispatchPlantName(e.target.value)}
                          placeholder="Plant Name (e.g. Chakan Plant)"
                          className="w-full bg-slate-900 border border-cyan-500/40 rounded-lg px-2.5 py-1.5 text-xs text-cyan-200"
                        />
                      )}
                    </div>
                    {allChips.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] text-slate-400">Saved plant emails:</span>
                        {allChips.map(({ em, label }) => {
                          const currentTokens = parseEmails(dispatchRecipientEmail);
                          const active = currentTokens.some(t => t.toLowerCase() === em.toLowerCase());
                          return (
                            <button
                              key={`${label}-${em}`}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? currentTokens.filter(t => t.toLowerCase() !== em.toLowerCase()).join(', ')
                                  : (currentTokens.length > 0 ? `${currentTokens.join(', ')}, ${em}` : em);
                                setDispatchRecipientEmail(next);
                              }}
                              className={`text-[10px] px-1.5 py-0.5 rounded border font-mono ${
                                active
                                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60'
                                  : 'bg-slate-800 text-cyan-300 border-slate-700 hover:bg-slate-700'
                              }`}
                            >
                              {active ? '✓' : '+'} {em} [{label}]
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      Customer Recipient Email <span className="text-rose-400">*</span>
                    </label>
                    <span className="text-[10px] text-slate-400">Multi allowed (, or ;)</span>
                  </div>
                  <input
                    type="text"
                    value={dispatchRecipientEmail}
                    onChange={(e) => setDispatchRecipientEmail(e.target.value)}
                    placeholder="e.g. client@company.com, purchase@client.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                    required
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      CC / Internal Monitoring
                    </label>
                    <span className="text-[10px] text-slate-400">Click pills below to add/remove</span>
                  </div>
                  <input
                    type="text"
                    value={dispatchCcEmail}
                    onChange={(e) => setDispatchCcEmail(e.target.value)}
                    placeholder="marketing@aguatech.in, sales@aguatech.in"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  {/* Quick-toggle pills */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {(() => {
                      if (!dispatchingQuotationLead) return null;
                      const lead = dispatchingQuotationLead.lead;
                      const matchedUser = lead.assignedUser || salesTeam.find(u => u.id === lead.assignedUserId || u.name.toLowerCase() === (lead.assignedTo || '').toLowerCase());
                      const salesEmail = (matchedUser?.email || SALES_EMAIL_MAP[lead.assignedTo || ''] || '').trim().toLowerCase();
                      const repName = matchedUser?.name || lead.assignedTo || 'Sales Engineer';

                      const pills: Array<{ label: string; email: string }> = [];
                      if (salesEmail && salesEmail.includes('@')) {
                        pills.push({ label: `👤 ${repName.split(' ')[0]}`, email: salesEmail });
                      }
                      pills.push({ label: '🏢 marketing', email: 'marketing@aguatech.in' });
                      pills.push({ label: '💼 accounts', email: 'accounts@aguatech.in' });
                      pills.push({ label: '📬 info', email: 'info@aguatech.in' });

                      const toggleCc = (targetEm: string) => {
                        const list = dispatchCcEmail.split(/[;,]+/).map(s => s.trim()).filter(Boolean);
                        const idx = list.findIndex(e => e.toLowerCase() === targetEm.toLowerCase());
                        if (idx >= 0) list.splice(idx, 1);
                        else list.push(targetEm);
                        setDispatchCcEmail(list.join(', '));
                      };

                      return pills.map(p => {
                        const isInc = dispatchCcEmail.toLowerCase().includes(p.email.toLowerCase());
                        return (
                          <button
                            key={p.email}
                            type="button"
                            onClick={() => toggleCc(p.email)}
                            className={`text-[10px] px-2 py-0.5 rounded font-mono transition-all border ${
                              isInc
                                ? 'bg-cyan-950 text-cyan-300 border-cyan-500/60 font-semibold'
                                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                            }`}
                          >
                            {p.label} {isInc ? '✓' : '+'}
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Quotation Proposal Format
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDispatchFormat('TECHNO_COMMERCIAL')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      dispatchFormat === 'TECHNO_COMMERCIAL'
                        ? 'bg-cyan-500/15 border-cyan-500/80 text-cyan-200 shadow-md shadow-cyan-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                      Format 2: Techno-Commercial
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Full technical specs matrix, scope & commercial terms
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchFormat('STANDARD')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      dispatchFormat === 'STANDARD'
                        ? 'bg-cyan-500/15 border-cyan-500/80 text-cyan-200 shadow-md shadow-cyan-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      Format 1: Standard Commercial
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Compact pricing proposal with standard terms
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Email Subject
                </label>
                <input
                  type="text"
                  value={dispatchSubject}
                  onChange={(e) => setDispatchSubject(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Official Email Cover Letter
                </label>
                <textarea
                  rows={4}
                  value={dispatchCoverNote}
                  onChange={(e) => setDispatchCoverNote(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans leading-relaxed"
                />
              </div>
            </div>

            {/* Delivery Guarantee Notice */}
            <div className="bg-cyan-950/30 border border-cyan-800/40 rounded-xl p-3 text-[11px] text-cyan-200 flex items-start gap-2.5">
              <CheckCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <strong>Official PDF Attachment &amp; Direct Delivery:</strong> An official <strong>PDF Quotation</strong> with full commercial breakdown, technical specifications matrix, and bank RTGS details will be automatically generated and attached to this email dispatched from{' '}
                <span className="font-mono font-semibold text-cyan-300">
                  {connectedSenderUsers.find((u) => u.id === dispatchSenderUserId)?.email || 'info@aguatech.in'}
                </span>.
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between gap-2.5 pt-2 border-t border-slate-800">
              <a
                href={buildApiUrl(`/api/quotations/${dispatchingQuotationLead.quote.id}/pdf?format=${dispatchFormat}`)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-cyan-400 bg-cyan-950/40 border border-cyan-700/50 hover:bg-cyan-900/50 transition-colors flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Preview PDF Document</span>
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDispatchingQuotationLead(null)}
                  disabled={isDispatchingQuote}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteDispatchQuotation}
                  disabled={isDispatchingQuote || !dispatchRecipientEmail.trim()}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/30 flex items-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isDispatchingQuote ? 'Dispatching via Google SMTP...' : 'Send Quotation to Customer'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 11. EDIT LEAD CONTACT & DETAILS MODAL */}
      {editingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-[#0b1329] border border-slate-700/80 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <span>Edit Lead & Contact Information</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {editingLead.source || 'DIRECT'}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Update customer contact details, email address, phone, and requirements
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="space-y-4 overflow-y-auto pr-1 flex-1 text-xs">
              {/* Bounced Notice if applicable */}
              {editingLead.autoReplyEmailStatus === 'BOUNCED' && (
                <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-xl text-rose-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-rose-300">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    <span>Current Email Delivery is Marked BOUNCED</span>
                  </div>
                  <p className="text-[11px] text-rose-300/80">
                    The remote mail server rejected the previous email address ({editingLead.email}). When you correct the email spelling below and save, the CRM will automatically clear the bounce error and re-arm the system to send emails!
                  </p>
                </div>
              )}

              {/* Row 1: Contact Person & Company Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <span>Buyer / Contact Person *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editLeadForm.buyerName}
                    onChange={(e) => setEditLeadForm(prev => ({ ...prev, buyerName: e.target.value }))}
                    placeholder="e.g. Ritesh Singh"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <span>Company / Organization Name</span>
                  </label>
                  <input
                    type="text"
                    value={editLeadForm.companyName}
                    onChange={(e) => setEditLeadForm(prev => ({ ...prev, companyName: e.target.value }))}
                    placeholder="e.g. Kairish Shared Services LLP"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Row 2: Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-blue-400" />
                    <span>Official Email Address</span>
                  </label>
                  <input
                    type="email"
                    value={editLeadForm.email}
                    onChange={(e) => setEditLeadForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. ritesh.singh@kairishss.com"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Phone / WhatsApp Number</span>
                  </label>
                  <input
                    type="text"
                    value={editLeadForm.phone}
                    onChange={(e) => setEditLeadForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="e.g. +91 9173145737"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Row 3: City & State */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>City</span>
                  </label>
                  <input
                    type="text"
                    value={editLeadForm.city}
                    onChange={(e) => setEditLeadForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="e.g. Mumbai, Pune, Solapur"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">
                    State
                  </label>
                  <input
                    type="text"
                    value={editLeadForm.state}
                    onChange={(e) => setEditLeadForm(prev => ({ ...prev, state: e.target.value }))}
                    placeholder="e.g. Maharashtra, Gujarat, Delhi"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Row 4: Equipment / Requirement Title */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />
                  <span>Equipment / Inquired Machine *</span>
                </label>
                <input
                  type="text"
                  required
                  value={editLeadForm.productName}
                  onChange={(e) => setEditLeadForm(prev => ({ ...prev, productName: e.target.value }))}
                  placeholder="e.g. Rough Terrain Pallet Truck / Hydraulic Goods Lift"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Row 5: Pipeline Stage */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <span>Pipeline Stage</span>
                </label>
                <select
                  value={editLeadForm.pipelineStage}
                  onChange={(e) => setEditLeadForm(prev => ({ ...prev, pipelineStage: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="NEW">New Inquiries</option>
                  <option value="EMAIL_SENT">Email Sent</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="QUALIFIED">Specs Qualified</option>
                  <option value="QUOTATION_DRAFT">Quote Draft</option>
                  <option value="PENDING_MGR_APPROVAL">1st Appr (Mgr)</option>
                  <option value="PENDING_MGMT_APPROVAL">2nd Appr (MD)</option>
                  <option value="QUOTATION_SENT">Quote Sent</option>
                  <option value="NEGOTIATION">Negotiation</option>
                  <option value="WON">Order Won (PO)</option>
                  <option value="LOST">Lost / Closed</option>
                </select>
              </div>

              {/* Row 6: Custom Notes & Specs */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Custom Engineering Notes / Client Specs</span>
                </label>
                <textarea
                  rows={3}
                  value={editLeadForm.notes}
                  onChange={(e) => setEditLeadForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Enter custom payload, platform size, travel height, special accessories..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between border-t border-slate-800 pt-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                disabled={isSavingEditLead}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditLead}
                disabled={isSavingEditLead || !editLeadForm.buyerName.trim()}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingEditLead ? 'Saving Changes...' : 'Save Lead Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
