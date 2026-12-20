import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Boxes,
  Check,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Filter,
  Mail,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  X
} from 'lucide-react';
import { printIsolatedElement } from '../utils/printUtils';
import { downloadBackendFile } from '../utils/apiUrl';

type DingliCategory = 'ACTIVE' | 'HOLD' | 'CLOSED' | 'ORDER';

interface DingliLineItem {
  id?: string;
  product: string;
  modelNumber: string;
  platformHeight: string;
  qty: number;
  value: number;
  specifications?: string;
}

interface DingliQuotation {
  id: string;
  srNo: number;
  salesPerson: string;
  quotNo: string;
  quotDate: string;
  customerName: string;
  contactPerson: string;
  contactNo: string;
  mailId: string;
  place: string;
  product: string;
  modelNumber: string;
  platformHeight: string;
  qty: number;
  value: number;
  expectedPoValue: number;
  poExpectedBy: string;
  status: string;
  statusCategory: DingliCategory;
  remarks: string;
  source: string;
  isPriorityFollowup?: boolean;
  pdfAttachmentName?: string;
  specifications?: string;
  costBreakdown?: string;
  leadId?: string;
  lastFollowupAt?: string;
  followupCount?: number;
  lastFollowupTemplate?: string;
  followupLogs?: Array<{
    id: string;
    sentAt: string;
    to: string;
    templateType: string;
    subject: string;
  }>;
  lineItems: DingliLineItem[];
}

interface DingliExpandedRow {
  quoteIndex: number;
  srLabel: string;
  isContinuation: boolean;
  itemIdx: number;
  itemCount: number;
  product: string;
  modelNumber: string;
  platformHeight: string;
  qty: number;
  value: number;
  specifications?: string;
  record: DingliQuotation;
}

function formatToday(): string {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;
}

function computeDefaultExpectedPoDate(quotDateInput?: string, offsetDays = 18): string {
  const parsed = quotDateInput ? new Date(quotDateInput) : new Date();
  const base = isNaN(parsed.getTime()) ? new Date() : parsed;
  base.setDate(base.getDate() + offsetDays);
  return `${String(base.getDate()).padStart(2, '0')}-${String(base.getMonth() + 1).padStart(2, '0')}-${base.getFullYear()}`;
}

function expandDingliQuotes(records: DingliQuotation[]): DingliExpandedRow[] {
  const rows: DingliExpandedRow[] = [];
  records.forEach((rec, qIdx) => {
    const items = Array.isArray(rec.lineItems) && rec.lineItems.length > 0
      ? rec.lineItems
      : [{ product: rec.product, modelNumber: rec.modelNumber, platformHeight: rec.platformHeight, qty: rec.qty || 1, value: rec.value || 0 }];
    items.forEach((it, iIdx) => {
      rows.push({
        quoteIndex: qIdx,
        srLabel: items.length > 1 ? `${qIdx + 1}.${iIdx + 1}` : String(qIdx + 1),
        isContinuation: iIdx > 0,
        itemIdx: iIdx,
        itemCount: items.length,
        product: it.product || rec.product || '—',
        modelNumber: it.modelNumber || rec.modelNumber || '—',
        platformHeight: it.platformHeight || rec.platformHeight || '—',
        qty: Number(it.qty) || 1,
        value: Number(it.value ?? rec.value) || 0,
        specifications: it.specifications || (iIdx === 0 ? rec.specifications : undefined),
        record: rec
      });
    });
  });
  return rows;
}

export const DingliPipelineView: React.FC<{ salesTeam?: any[] }> = ({ salesTeam = [] }) => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [activeSubTab, setActiveSubTab] = useState<DingliCategory>('ACTIVE');
  const [search, setSearch] = useState('');
  const [selectedSalesRep, setSelectedSalesRep] = useState('ALL');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);

  // Mailbox setup modal
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [mailboxEmail, setMailboxEmail] = useState('aguatechengg@gmail.com');
  const [appPassword, setAppPassword] = useState('');
  const [sinceDate, setSinceDate] = useState('2026-10-08');
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Edit opportunity modal
  const [editTarget, setEditTarget] = useState<DingliQuotation | null>(null);
  const [editForm, setEditForm] = useState({
    salesPerson: 'Unassigned',
    status: 'Under Discussion',
    statusCategory: 'ACTIVE' as DingliCategory,
    value: 0,
    expectedPoValue: 0,
    poExpectedBy: '',
    remarks: '',
    contactPerson: '',
    contactNo: '',
    mailId: '',
    place: '',
    product: '',
    modelNumber: '',
    platformHeight: '',
    qty: 1,
    specifications: ''
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Add manual proposal modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    salesPerson: 'Unassigned',
    quotNo: '',
    quotDate: new Date().toISOString().slice(0, 10),
    customerName: '',
    contactPerson: '',
    contactNo: '',
    mailId: '',
    place: 'Pune',
    product: 'Scissor Lift',
    modelNumber: '',
    platformHeight: '',
    value: 0,
    poExpectedBy: computeDefaultExpectedPoDate(),
    status: 'Under Discussion',
    remarks: ''
  });
  const [isSavingAdd, setIsSavingAdd] = useState(false);

  // Individual Dingli customer follow-up modal (always sent via marketing@aguatech.in)
  const [followupTarget, setFollowupTarget] = useState<DingliQuotation | null>(null);
  const [followupToEmail, setFollowupToEmail] = useState('');
  const [followupCcEmail, setFollowupCcEmail] = useState('marketing@aguatech.in');
  const [followupTemplate, setFollowupTemplate] = useState<'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT'>('STATUS_CHECK');
  const [followupCustomSubject, setFollowupCustomSubject] = useState('');
  const [followupCustomNote, setFollowupCustomNote] = useState('');
  const [followupPreview, setFollowupPreview] = useState<{
    subject: string;
    html: string;
    hasThreadLink?: boolean;
    loopCcList?: string[];
    recommendedTo?: string;
    recommendedCc?: string;
  } | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isSendingFollowup, setIsSendingFollowup] = useState(false);

  // Marketing Follow-Up Studio modal (batch & auto-scheduler via marketing@aguatech.in)
  const [isFollowupStudioOpen, setIsFollowupStudioOpen] = useState(false);
  const [studioConfig, setStudioConfig] = useState({
    enabled: false,
    intervalDays: 14,
    dailyCap: 25,
    senderEmail: 'marketing@aguatech.in',
    ccAddress: '',
    includeOriginalLoop: true,
    defaultTemplate: 'STATUS_CHECK' as 'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT',
    lastAutoRunAt: ''
  });
  const [studioStats, setStudioStats] = useState({
    activeTotal: 0,
    withValidEmailCount: 0,
    eligibleDueCount: 0,
    followedUpCount: 0
  });
  const [studioEligibleSample, setStudioEligibleSample] = useState<any[]>([]);
  const [isLoadingStudio, setIsLoadingStudio] = useState(false);
  const [isSavingStudio, setIsSavingStudio] = useState(false);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [batchTemplate, setBatchTemplate] = useState<'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT'>('STATUS_CHECK');
  const [batchMaxCount, setBatchMaxCount] = useState(10);

  const loadFollowupPreview = async (
    item: DingliQuotation,
    templateType: 'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT',
    customSubject: string,
    customNote: string,
    applyRecommendedLoop = false
  ) => {
    try {
      setIsLoadingPreview(true);
      const res = await axios.post('/api/dingli/followup/preview', {
        id: item.id,
        quotNo: item.quotNo,
        templateType,
        customSubject: customSubject.trim() || undefined,
        customNote: customNote.trim() || undefined
      });
      if (res.data?.success) {
        setFollowupPreview({
          subject: res.data.subject,
          html: res.data.html,
          hasThreadLink: Boolean(res.data.hasThreadLink),
          loopCcList: Array.isArray(res.data.loopCcList) ? res.data.loopCcList : [],
          recommendedTo: res.data.recommendedTo,
          recommendedCc: res.data.recommendedCc
        });
        if (applyRecommendedLoop) {
          if (res.data.recommendedTo) setFollowupToEmail(res.data.recommendedTo);
          if (res.data.recommendedCc !== undefined) setFollowupCcEmail(res.data.recommendedCc);
        }
      }
    } catch (err: any) {
      showNotice(`⚠️ Preview failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleOpenFollowupModal = async (item: DingliQuotation) => {
    setFollowupTarget(item);
    setFollowupToEmail((item.mailId || '').trim());
    setFollowupCcEmail(studioConfig.ccAddress || '');
    setFollowupTemplate('STATUS_CHECK');
    setFollowupCustomSubject('');
    setFollowupCustomNote('');
    setFollowupPreview(null);
    await loadFollowupPreview(item, 'STATUS_CHECK', '', '', true);
  };

  const handleSendSingleFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followupTarget) return;
    if (!followupToEmail.trim() || !followupToEmail.includes('@')) {
      alert('Please enter a valid customer email address.');
      return;
    }
    try {
      setIsSendingFollowup(true);
      const res = await axios.post('/api/dingli/followup/send-one', {
        id: followupTarget.id,
        quotNo: followupTarget.quotNo,
        toEmail: followupToEmail.trim(),
        ccEmail: followupCcEmail.trim(),
        templateType: followupTemplate,
        customSubject: followupCustomSubject.trim() || undefined,
        customNote: followupCustomNote.trim() || undefined
      });
      if (res.data?.success) {
        showNotice(`✉️ ${res.data.message || `Follow-up queued to ${followupToEmail.trim()} via marketing@aguatech.in`}`);
        setFollowupTarget(null);
        await fetchPipeline();
      }
    } catch (err: any) {
      alert(`Follow-up send failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSendingFollowup(false);
    }
  };

  const fetchFollowupStudio = async () => {
    try {
      setIsLoadingStudio(true);
      const res = await axios.get('/api/dingli/followup/config');
      if (res.data?.success) {
        setStudioConfig(res.data.config);
        setBatchTemplate(res.data.config?.defaultTemplate || 'STATUS_CHECK');
        setStudioStats(res.data.stats || { activeTotal: 0, withValidEmailCount: 0, eligibleDueCount: 0, followedUpCount: 0 });
        setStudioEligibleSample(Array.isArray(res.data.eligibleSample) ? res.data.eligibleSample : []);
      }
    } catch (err: any) {
      showNotice(`⚠️ Failed to load Follow-Up Studio: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsLoadingStudio(false);
    }
  };

  const handleOpenFollowupStudio = async () => {
    setIsFollowupStudioOpen(true);
    await fetchFollowupStudio();
  };

  const handleSaveStudioConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingStudio(true);
      const res = await axios.put('/api/dingli/followup/config', {
        enabled: studioConfig.enabled,
        intervalDays: Number(studioConfig.intervalDays) || 14,
        dailyCap: Number(studioConfig.dailyCap) || 25,
        ccAddress: studioConfig.ccAddress,
        includeOriginalLoop: studioConfig.includeOriginalLoop !== false,
        defaultTemplate: studioConfig.defaultTemplate
      });
      if (res.data?.success) {
        setStudioConfig(res.data.config);
        showNotice('✓ Dingli Marketing Follow-Up policy saved.');
        await fetchFollowupStudio();
      }
    } catch (err: any) {
      alert(`Failed to save policy: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingStudio(false);
    }
  };

  const handleRunFollowupBatch = async () => {
    const countToSend = Math.min(Number(batchMaxCount) || 10, studioStats.eligibleDueCount || Number(batchMaxCount) || 10);
    if (!window.confirm(`Send up to ${countToSend} polite Dingli follow-up emails directly via marketing@aguatech.in?`)) {
      return;
    }
    try {
      setIsRunningBatch(true);
      const res = await axios.post('/api/dingli/followup/run-batch', {
        maxCount: Number(batchMaxCount) || 10,
        templateType: batchTemplate
      });
      if (res.data?.success) {
        showNotice(`✉️ ${res.data.message}`);
        await Promise.all([fetchFollowupStudio(), fetchPipeline()]);
      }
    } catch (err: any) {
      alert(`Batch follow-up failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsRunningBatch(false);
    }
  };

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(prev => (prev === msg ? null : prev)), 7000);
  };

  const fetchPipeline = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/dingli/pipeline');
      if (res.data?.success) {
        setData(res.data);
        if (res.data.mailbox?.email) setMailboxEmail(res.data.mailbox.email);
        if (res.data.mailbox?.sinceDate) setSinceDate(res.data.mailbox.sinceDate);
      }
    } catch (err: any) {
      showNotice(`⚠️ Could not load Dingli pipeline: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPipeline();
  }, []);

  const repOptions = useMemo(() => {
    const set = new Set<string>(['Unassigned', 'Akshay Pashan', 'Vilas Bhujbal', 'Gajanan Lad']);
    for (const u of salesTeam || []) {
      if (u?.name) set.add(String(u.name).trim());
    }
    set.add('YOGESH PATIL');
    set.add('PRATIKSHA CHAFE');
    set.add('YOGIRAJ BURASE');
    for (const q of data?.quotations || []) {
      if (q?.salesPerson) set.add(String(q.salesPerson).trim());
    }
    return Array.from(set);
  }, [salesTeam, data]);

  const countsByTab = useMemo(() => {
    const list: DingliQuotation[] = data?.quotations || [];
    return {
      ACTIVE: list.filter(q => q.statusCategory === 'ACTIVE').length,
      HOLD: list.filter(q => q.statusCategory === 'HOLD').length,
      CLOSED: list.filter(q => q.statusCategory === 'CLOSED').length,
      ORDER: list.filter(q => q.statusCategory === 'ORDER').length,
      unassignedActive: list.filter(q => q.statusCategory === 'ACTIVE' && (!q.salesPerson || q.salesPerson.toLowerCase() === 'unassigned')).length
    };
  }, [data]);

  const filteredQuotes = useMemo(() => {
    const list: DingliQuotation[] = data?.quotations || [];
    return list.filter(q => {
      if (q.statusCategory !== activeSubTab) return false;
      if (onlyUnassigned && (q.salesPerson || '').trim().toLowerCase() !== 'unassigned') return false;
      if (selectedSalesRep !== 'ALL' && !(q.salesPerson || '').toLowerCase().includes(selectedSalesRep.toLowerCase())) {
        return false;
      }
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        const hay = [
          q.customerName,
          q.quotNo,
          q.product,
          q.modelNumber,
          q.contactPerson,
          q.contactNo,
          q.mailId,
          q.place,
          q.remarks,
          q.specifications,
          ...(q.lineItems || []).map(it => `${it.product} ${it.modelNumber} ${it.platformHeight} ${it.specifications || ''}`)
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [data, activeSubTab, onlyUnassigned, selectedSalesRep, search]);

  const expandedRows = useMemo(() => expandDingliQuotes(filteredQuotes), [filteredQuotes]);

  const filteredTotals = useMemo(() => {
    return expandedRows.reduce(
      (acc, r) => ({
        modelsCount: acc.modelsCount + 1,
        value: acc.value + (Number(r.value) || 0)
      }),
      { modelsCount: 0, value: 0 }
    );
  }, [expandedRows]);

  const handleQuickUpdate = async (item: DingliQuotation, patch: Partial<DingliQuotation>, successMsg: string) => {
    try {
      const res = await axios.put('/api/dingli/opportunity', { id: item.id, quotNo: item.quotNo, ...patch });
      if (res.data?.success) {
        showNotice(successMsg);
        await fetchPipeline();
      }
    } catch (err: any) {
      alert(`Update failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSaveMailboxConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingConfig(true);
      const res = await axios.post('/api/dingli/mailbox/config', {
        email: mailboxEmail.trim(),
        appPassword: appPassword.trim(),
        sinceDate: sinceDate.trim(),
        enabled: true
      });
      if (res.data?.success) {
        setIsConfigOpen(false);
        setAppPassword('');
        const syncMsg = res.data.syncResult
          ? ` Fetched ${res.data.syncResult.newQuotesAdded} new quote(s) since ${res.data.syncResult.sinceDate}.`
          : '';
        showNotice(`✓ ${mailboxEmail} verified & connected via IMAP.${syncMsg}`);
        await fetchPipeline();
      }
    } catch (err: any) {
      alert(`Connection failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleSyncNow = async (forceRescan = false) => {
    if (!data?.mailbox?.hasAppPassword) {
      setIsConfigOpen(true);
      return;
    }
    try {
      setIsSyncing(true);
      const res = await axios.post('/api/dingli/mailbox/sync', { sinceDate, forceRescan });
      if (res.data?.success) {
        setData(res.data);
        const sr = res.data.syncResult;
        showNotice(
          `✓ Synced ${mailboxEmail}: scanned ${sr.scannedCount} thread(s), added ${sr.newQuotesAdded} new quote(s), enriched ${sr.updatedExisting || 0} quote PDF spec(s), logged ${sr.repliesLogged} replies.`
        );
      }
    } catch (err: any) {
      alert(`Sync error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenEdit = (q: DingliQuotation) => {
    setEditTarget(q);
    setEditForm({
      salesPerson: q.salesPerson || 'Unassigned',
      status: q.status || 'Under Discussion',
      statusCategory: q.statusCategory || 'ACTIVE',
      value: Number(q.value) || 0,
      expectedPoValue: Number(q.expectedPoValue ?? q.value) || 0,
      poExpectedBy: q.poExpectedBy || computeDefaultExpectedPoDate(q.quotDate),
      remarks: q.remarks || '',
      contactPerson: q.contactPerson || '',
      contactNo: q.contactNo || '',
      mailId: q.mailId || '',
      place: q.place || '',
      product: q.product || '',
      modelNumber: q.modelNumber || '',
      platformHeight: q.platformHeight || '',
      qty: Number(q.qty) || 1,
      specifications: q.specifications || ''
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      setIsSavingEdit(true);
      const res = await axios.put('/api/dingli/opportunity', {
        id: editTarget.id,
        quotNo: editTarget.quotNo,
        ...editForm
      });
      if (res.data?.success) {
        setEditTarget(null);
        showNotice(`✓ Saved updates for Dingli quote ${editTarget.quotNo}.`);
        await fetchPipeline();
      }
    } catch (err: any) {
      alert(`Save failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.customerName.trim()) {
      alert('Customer Name is required.');
      return;
    }
    try {
      setIsSavingAdd(true);
      const res = await axios.post('/api/dingli/opportunity', {
        ...addForm,
        statusCategory: activeSubTab
      });
      if (res.data?.success) {
        setIsAddOpen(false);
        showNotice(`✓ Added Dingli quote ${res.data.opportunity.quotNo}.`);
        await fetchPipeline();
      }
    } catch (err: any) {
      alert(`Add failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingAdd(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setIsDownloadingPdf(true);
      const params = new URLSearchParams({
        category: activeSubTab,
        salesRep: selectedSalesRep,
        search: search.trim(),
        onlyUnassigned: String(onlyUnassigned)
      });
      const repSlug = (onlyUnassigned ? 'Unassigned' : selectedSalesRep === 'ALL' ? 'All_Reps' : selectedSalesRep.replace(/[^a-zA-Z0-9]+/g, '_')).replace(/^_+|_+$/g, '');
      await downloadBackendFile(`/api/dingli/pdf?${params.toString()}`, `Aguatech_Dingli_${activeSubTab}_${repSlug}_${formatToday()}.pdf`);
    } catch (err: any) {
      alert(`PDF generation failed: ${err.message}`);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Sr. No.', 'Sales Person', 'Quotation Ref', 'Date', 'Customer', 'Place', 'Contact Person', 'Contact No', 'Email', 'Product', 'Model Number', 'Height', 'UPR Offered (Rs)', 'Expected PO By', 'Category', 'Status', 'Remarks'];
    const rows = expandedRows.map(row => {
      const r = row.record;
      return [
        `"${row.srLabel}"`,
        `"${r.salesPerson || 'Unassigned'}"`,
        `"${r.quotNo}"`,
        `"${r.quotDate}"`,
        `"${(r.customerName || '').replace(/"/g, '""')}"`,
        `"${r.place || ''}"`,
        `"${row.isContinuation ? '' : (r.contactPerson || '')}"`,
        `"${row.isContinuation ? '' : (r.contactNo || '')}"`,
        `"${row.isContinuation ? '' : (r.mailId || '')}"`,
        `"${row.product}"`,
        `"${row.modelNumber}"`,
        `"${row.platformHeight}"`,
        row.value,
        `"${row.isContinuation ? '' : (r.poExpectedBy || '')}"`,
        `"${r.statusCategory}"`,
        `"${row.isContinuation ? `Model ${row.itemIdx + 1} of ${row.itemCount}` : (r.status || '')}"`,
        `"${row.isContinuation ? '' : (r.remarks || '').replace(/"/g, '""')}"`
      ];
    });
    const totalRow = ['', `"TOTAL (${filteredQuotes.length} Quotations)"`, '', '', '', '', '', '', '', '', '', '', filteredTotals.value, '', '', '', ''];
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(',')), totalRow.join(',')].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `Aguatech_Dingli_${activeSubTab}_${formatToday()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const mailbox = data?.mailbox;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2 shadow">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* aguatechengg@gmail.com Dingli Mailbox Sync Banner */}
      <div className="glass-panel rounded-2xl p-4 border border-orange-500/30 bg-gradient-to-r from-orange-950/30 via-slate-900/70 to-slate-900/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 text-[11px] font-bold uppercase tracking-wider">
              Dingli Authorized Dealer Flow
            </span>
            {mailbox?.hasAppPassword && mailbox?.enabled ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Connected: {mailbox.email}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-bold">
                Mailbox Not Connected Yet ({mailbox?.email || 'aguatechengg@gmail.com'})
              </span>
            )}
            <span className="text-[11px] text-slate-400 font-mono">
              Sheet Cutoff: {data?.cutoffDate || '2026-10-08'} • New Fetches Stay Unassigned
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Reads <span className="font-mono text-orange-300">@dinglisaarc.com</span> partner quotes & customer replies from{' '}
            <span className="font-mono text-white">{mailbox?.email || 'aguatechengg@gmail.com'}</span> since{' '}
            <span className="font-mono text-cyan-300">{mailbox?.sinceDate || '2026-10-08'}</span>. New quotations remain{' '}
            <span className="font-bold text-amber-300">Unassigned</span> until you inspect & assign manually.
          </p>
          {mailbox?.lastSyncAt && (
            <div className="text-[11px] text-slate-400 font-mono">
              Last Sync: {new Date(mailbox.lastSyncAt).toLocaleString('en-IN')} • Quotes Fetched: {mailbox.syncedQuotesCount || 0}
              {mailbox.lastError && <span className="text-rose-400 ml-2">Error: {mailbox.lastError}</span>}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsConfigOpen(true)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5 text-orange-400" />
            <span>{mailbox?.hasAppPassword ? 'Update App Password' : 'Connect aguatechengg@gmail.com'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSyncNow(false)}
            disabled={isSyncing}
            className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Fetching Emails & PDFs...' : `Fetch Since ${mailbox?.sinceDate || '2026-10-08'}`}</span>
          </button>
          {mailbox?.hasAppPassword && (
            <button
              type="button"
              onClick={() => handleSyncNow(true)}
              disabled={isSyncing}
              title="Re-download and re-extract equipment models, specs, and pricing from attached Dingli quote PDFs"
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-cyan-300 border border-cyan-500/30 text-xs font-bold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Re-scan PDFs</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenFollowupStudio}
            title="Send polite Dingli project status, technical & commercial support follow-ups from marketing@aguatech.in"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-950/40"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Follow-Up Studio (marketing@)</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveSubTab('ACTIVE');
            setOnlyUnassigned(prev => !prev);
          }}
          className={`text-left glass-panel rounded-2xl p-4 border transition-all ${
            onlyUnassigned
              ? 'border-amber-400 bg-amber-950/40 ring-2 ring-amber-400/30'
              : 'border-amber-500/30 bg-amber-950/15 hover:border-amber-400/60'
          }`}
        >
          <span className="text-[11px] text-amber-300 uppercase tracking-wider font-bold">Unassigned New Quotes</span>
          <div className="text-2xl font-black text-amber-400 mt-1">{countsByTab.unassignedActive}</div>
          <div className="text-[11px] text-amber-200/80 mt-0.5">
            {onlyUnassigned ? '✓ Showing Unassigned Only' : 'Click to filter pending review'}
          </div>
        </button>

        <div className="glass-panel rounded-2xl p-4 border border-emerald-500/30 bg-emerald-950/20">
          <span className="text-[11px] text-emerald-300 uppercase tracking-wider font-bold">Dingli Active Pipeline</span>
          <div className="text-xl font-black text-emerald-400 mt-1">
            ₹{Math.round(data?.summary?.activeValue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-300/80 font-mono mt-0.5">{countsByTab.ACTIVE} Active Quotations</div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-amber-500/20 bg-slate-900/60">
          <span className="text-[11px] text-amber-300 uppercase tracking-wider font-bold">Dingli Hold</span>
          <div className="text-xl font-black text-amber-300 mt-1">
            ₹{Math.round(data?.summary?.holdValue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">{countsByTab.HOLD} On Hold</div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-rose-500/20 bg-slate-900/60">
          <span className="text-[11px] text-rose-300 uppercase tracking-wider font-bold">Closed / Competitor Lost</span>
          <div className="text-xl font-black text-rose-300 mt-1">
            ₹{Math.round(data?.summary?.closedValue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">{countsByTab.CLOSED} Closed / Lost</div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-blue-500/30 bg-blue-950/20">
          <span className="text-[11px] text-blue-300 uppercase tracking-wider font-bold">Orders Received</span>
          <div className="text-xl font-black text-blue-400 mt-1">
            ₹{Math.round(data?.summary?.ordersValue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-blue-300 font-mono mt-0.5">{countsByTab.ORDER} Confirmed Orders</div>
        </div>
      </div>

      {/* Controls & Sub-tabs */}
      <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs gap-1 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setActiveSubTab('ACTIVE')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeSubTab === 'ACTIVE' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Active Expected POs ({countsByTab.ACTIVE})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyUnassigned(false);
                setActiveSubTab('HOLD');
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeSubTab === 'HOLD' ? 'bg-amber-600 text-white shadow' : 'text-amber-300/80 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Hold Quotations ({countsByTab.HOLD})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyUnassigned(false);
                setActiveSubTab('CLOSED');
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeSubTab === 'CLOSED' ? 'bg-rose-700 text-white shadow' : 'text-rose-300/80 hover:text-white'
              }`}
            >
              <X className="w-3.5 h-3.5" />
              <span>Closed / Lost ({countsByTab.CLOSED})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyUnassigned(false);
                setActiveSubTab('ORDER');
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeSubTab === 'ORDER' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Boxes className="w-3.5 h-3.5" />
              <span>Orders Received ({countsByTab.ORDER})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Dingli Quote</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isDownloadingPdf ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => printIsolatedElement('dingli-clean-print-sheet', `Aguatech_Dingli_${activeSubTab}_${formatToday()}`, { landscape: true })}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Review</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row items-center gap-3 pt-2 border-t border-slate-800/80">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search customer, model (S1412AC+, BA16NE), quote ref, place, remarks..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400">Sales Rep:</span>
            <select
              value={selectedSalesRep}
              onChange={e => setSelectedSalesRep(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-orange-500"
            >
              <option value="ALL">All Sales Engineers</option>
              {repOptions.map(rep => (
                <option key={rep} value={rep}>{rep}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setOnlyUnassigned(prev => !prev)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              onlyUnassigned
                ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-amber-500/40'
            }`}
          >
            Unassigned Only ({countsByTab.unassignedActive})
          </button>

          {(search || selectedSalesRep !== 'ALL' || onlyUnassigned) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedSalesRep('ALL');
                setOnlyUnassigned(false);
              }}
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Dingli Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
        <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-400" />
              <span>Dingli AWP Dealership — {activeSubTab} Pipeline</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Historical sheet loaded through 08-10-2026 • Newly fetched quotations from aguatechengg@gmail.com start Unassigned for manual review
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-300 border border-orange-500/20 text-xs font-mono font-bold">
            {filteredQuotes.length} Quotations ({expandedRows.length} Models) • ₹{Math.round(filteredTotals.value).toLocaleString('en-IN')}
          </span>
        </div>

        <div className="overflow-x-auto max-h-[62vh] overflow-y-auto relative scrollbar-thin">
          <table className="w-full text-left text-xs min-w-[2050px] border-collapse table-fixed">
            <colgroup>
              <col style={{ width: '48px' }} />
              <col style={{ width: '130px' }} />
              <col style={{ width: '120px' }} />
              <col style={{ width: '215px' }} />
              <col style={{ width: '150px' }} />
              <col style={{ width: '165px' }} />
              <col style={{ width: '72px' }} />
              <col style={{ width: '112px' }} />
              <col style={{ width: '140px' }} />
              <col style={{ width: '95px' }} />
              <col style={{ width: '280px' }} />
              <col style={{ width: '260px' }} />
            </colgroup>
            <thead className="sticky top-0 z-10 bg-slate-950/95 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-2 text-center">#</th>
                <th className="py-3 px-2 text-center">Sales Person</th>
                <th className="py-3 px-2">Quotation Ref</th>
                <th className="py-3 px-3">Customer & Place</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3">Product & Model</th>
                <th className="py-3 px-2 text-center">Height</th>
                <th className="py-3 px-2 text-right">UPR Offered</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-2">Exp. By</th>
                <th className="py-3 px-3">Remarks</th>
                <th className="py-3 px-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading && !data ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">Loading Dingli pipeline...</td>
                </tr>
              ) : expandedRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">No Dingli quotations match active filters.</td>
                </tr>
              ) : (
                expandedRows.map(row => {
                  const q = row.record;
                  const isUnassigned = !q.salesPerson || q.salesPerson.toLowerCase() === 'unassigned';
                  return (
                    <tr
                      key={`${q.id}-${row.itemIdx}`}
                      onClick={() => handleOpenEdit(q)}
                      className={`cursor-pointer transition-colors ${
                        row.isContinuation ? 'bg-slate-900/35 hover:bg-orange-950/15' : 'hover:bg-orange-950/20'
                      }`}
                    >
                      <td className="py-3 px-2 text-center text-slate-500 font-mono text-[11px]">{row.srLabel}</td>
                      <td className="py-3 px-1.5 text-center" onClick={e => e.stopPropagation()}>
                        {row.isContinuation ? (
                          <span className="text-slate-600 font-mono">"</span>
                        ) : (
                          <select
                            value={q.salesPerson || 'Unassigned'}
                            onChange={e =>
                              handleQuickUpdate(q, { salesPerson: e.target.value }, `✓ Assigned "${q.quotNo}" to ${e.target.value}.`)
                            }
                            className={`w-full px-1.5 py-1 rounded font-mono font-bold text-[10px] border cursor-pointer focus:outline-none ${
                              isUnassigned
                                ? 'bg-amber-500/20 text-amber-300 border-amber-400'
                                : 'bg-slate-800 text-orange-300 border-slate-700 hover:border-orange-500/50'
                            }`}
                          >
                            {!repOptions.includes(q.salesPerson) && q.salesPerson && (
                              <option value={q.salesPerson}>{q.salesPerson}</option>
                            )}
                            {repOptions.map(rep => (
                              <option key={rep} value={rep}>{rep}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-2 font-mono text-[11px]">
                        <div className="text-cyan-300 font-bold truncate" title={q.quotNo}>{q.quotNo}</div>
                        {!row.isContinuation && (
                          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <span>{q.quotDate}</span>
                            {q.source === 'GMAIL_DINGLI_FETCH' && (
                              <span className="px-1 rounded bg-orange-500/20 text-orange-300 text-[9px]">Gmail</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {row.isContinuation ? (
                          <span className="text-[11px] text-slate-500 italic">↳ Same: {q.customerName}</span>
                        ) : (
                          <>
                            <div className="font-bold text-white truncate" title={q.customerName}>{q.customerName}</div>
                            <div className="text-[10px] text-slate-400 truncate">{q.place}</div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px] truncate">
                        {row.isContinuation ? (
                          <span className="text-slate-600">—</span>
                        ) : (
                          <>
                            <div className="font-semibold text-slate-200 truncate">{q.contactPerson || '—'}</div>
                            <div className="text-slate-400 font-mono text-[10px] truncate">{q.contactNo || q.mailId || '—'}</div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-slate-200 font-medium text-xs">{row.product}</div>
                        <div className="text-[10px] font-mono text-orange-300 flex items-center gap-1.5">
                          <span>{row.modelNumber}</span>
                          {row.qty > 1 && (
                            <span className="px-1 py-0 rounded bg-slate-800 text-cyan-300 text-[9px]">Qty: {row.qty}</span>
                          )}
                        </div>
                        {row.specifications && (
                          <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2" title={row.specifications}>
                            {row.specifications}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-center font-mono text-slate-300 text-[11px]">{row.platformHeight}</td>
                      <td className="py-3 px-2 text-right font-mono font-bold text-emerald-400 text-[11px] whitespace-nowrap">
                        <div>₹{Math.round(row.value).toLocaleString('en-IN')}</div>
                        {!row.isContinuation && q.costBreakdown && (
                          <div className="text-[9px] font-normal text-slate-400 truncate max-w-[115px] ml-auto" title={q.costBreakdown}>
                            {q.costBreakdown}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {row.isContinuation ? (
                          <span className="text-[10px] text-slate-500 italic">Model {row.itemIdx + 1} of {row.itemCount}</span>
                        ) : (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-block max-w-[125px] truncate ${
                            q.statusCategory === 'HOLD'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : q.statusCategory === 'CLOSED'
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                : q.statusCategory === 'ORDER'
                                  ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                          }`}>
                            {q.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-amber-300 font-mono text-[11px]">
                        {row.isContinuation ? '—' : (q.poExpectedBy || '—')}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-[11px] whitespace-normal break-words leading-snug">
                        {row.isContinuation ? '—' : (q.remarks || '—')}
                      </td>
                      <td className="py-3 px-2 text-center whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        {row.isContinuation ? (
                          <span className="text-slate-600">—</span>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenFollowupModal(q)}
                              title={
                                q.followupCount
                                  ? `Sent ${q.followupCount} follow-up(s) via marketing@aguatech.in (last: ${q.lastFollowupAt?.slice(0, 10) || ''})`
                                  : 'Send polite follow-up email via marketing@aguatech.in'
                              }
                              className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1"
                            >
                              <Mail className="w-3 h-3" />
                              <span>Follow-Up{q.followupCount ? ` (${q.followupCount})` : ''}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(q)}
                              className="px-2 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white text-[10px] font-bold border border-purple-500/30 flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            {q.statusCategory !== 'ACTIVE' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickUpdate(q, { statusCategory: 'ACTIVE', status: 'Under Discussion' }, `▶ Moved "${q.quotNo}" to Active Expected POs.`)
                                }
                                className="px-2 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white text-[10px] font-bold border border-cyan-500/30 flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Active</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickUpdate(q, { statusCategory: 'HOLD', status: 'Enquiry Hold' }, `⏸ Moved "${q.quotNo}" to Hold.`)
                                  }
                                  className="px-2 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white text-[10px] font-bold border border-amber-500/30"
                                >
                                  Hold
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickUpdate(q, { statusCategory: 'CLOSED', status: 'Closed - Order Lost' }, `✖ Marked "${q.quotNo}" as Closed / Lost.`)
                                  }
                                  className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white text-[10px] font-bold border border-rose-500/30"
                                >
                                  Lost
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickUpdate(q, { statusCategory: 'ORDER', status: 'Order Received' }, `✓ Marked "${q.quotNo}" as Order Received!`)
                                  }
                                  className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>PO</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {expandedRows.length > 0 && (
              <tfoot className="sticky bottom-0 z-10 bg-slate-950 border-t-2 border-slate-700 font-bold text-xs">
                <tr>
                  <td className="py-3 px-3 text-center text-slate-400" colSpan={2}>TOTAL</td>
                  <td className="py-3 px-3 text-white" colSpan={5}>
                    {filteredQuotes.length} Quotations ({expandedRows.length} Models)
                    {onlyUnassigned ? ' • Unassigned Only' : selectedSalesRep !== 'ALL' ? ` • Rep: ${selectedSalesRep}` : ' • All Sales Engineers'}
                  </td>
                  <td className="py-3 px-2 text-right font-mono text-emerald-400 whitespace-nowrap">
                    ₹{Math.round(filteredTotals.value).toLocaleString('en-IN')}
                  </td>
                  <td colSpan={4} className="py-3 px-3 text-slate-400 text-[11px] font-normal">
                    Click Download PDF or Print Review for formatted Dingli AWP Report
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Off-screen Print Sheet (A4 Landscape) */}
      <div id="dingli-clean-print-sheet" className="hidden print:block bg-white text-slate-900 p-4 font-sans">
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-3">
          <div className="flex items-center gap-3">
            <img src="/aepl-logo.png" alt="Aguatech Engineers Pvt. Ltd." className="h-11 w-auto object-contain" />
            <div>
              <h1 className="text-lg font-black text-slate-900 uppercase">AGUATECH ENGINEERS PVT. LTD.</h1>
              <p className="text-[10px] text-slate-600">Authorized Dealer: DINGLI AWP | Gat No. 2/2109, Wagholi, Pune - 412207</p>
            </div>
          </div>
          <div className="text-right text-[11px]">
            <div className="font-bold">UPDATED DATE: {formatToday()}</div>
            <div>Sales Person: <strong>{onlyUnassigned ? 'Unassigned' : selectedSalesRep === 'ALL' ? 'All Sales Engineers' : selectedSalesRep}</strong></div>
          </div>
        </div>

        <div className={`px-3 py-2 mb-3 text-center font-black text-xs uppercase text-white rounded ${
          activeSubTab === 'HOLD' ? 'bg-amber-800' : activeSubTab === 'CLOSED' ? 'bg-rose-900' : activeSubTab === 'ORDER' ? 'bg-blue-900' : 'bg-slate-900'
        }`}>
          DINGLI AWP {activeSubTab} QUOTATIONS / EXPECTED PO (UPDATED DATE - {formatToday()})
        </div>

        <table className="w-full border-collapse text-[9.5px] border border-slate-400 table-fixed">
          <colgroup>
            <col style={{ width: '3%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '5%' }} />
            <col style={{ width: '8.5%' }} />
            <col style={{ width: '11.5%' }} />
            <col style={{ width: '24%' }} />
          </colgroup>
          <thead>
            <tr className="bg-slate-200 text-slate-900">
              <th className="border border-slate-400 py-1.5 px-1 text-center">#</th>
              <th className="border border-slate-400 py-1.5 px-1 text-left">Sales Rep</th>
              <th className="border border-slate-400 py-1.5 px-1 text-left">Quot. Ref / Date</th>
              <th className="border border-slate-400 py-1.5 px-1.5 text-left">Customer, Place & Contact</th>
              <th className="border border-slate-400 py-1.5 px-1.5 text-left">Product & Model</th>
              <th className="border border-slate-400 py-1.5 px-1 text-center">Height</th>
              <th className="border border-slate-400 py-1.5 px-1 text-right">UPR Offered (₹)</th>
              <th className="border border-slate-400 py-1.5 px-1.5 text-left">Status / Exp. By</th>
              <th className="border border-slate-400 py-1.5 px-1.5 text-left">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {expandedRows.map(row => {
              const q = row.record;
              return (
                <tr key={`print-dl-${q.id}-${row.itemIdx}`} className={row.quoteIndex % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="border border-slate-300 py-1 px-1 text-center font-mono">{row.srLabel}</td>
                  <td className="border border-slate-300 py-1 px-1 font-semibold">{row.isContinuation ? '"' : q.salesPerson}</td>
                  <td className="border border-slate-300 py-1 px-1 font-mono text-[8.5px]">
                    <div className="font-bold">{q.quotNo}</div>
                    {!row.isContinuation && <div className="text-slate-600">{q.quotDate}</div>}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 leading-tight">
                    {row.isContinuation ? (
                      <span className="text-[8.5px] text-slate-500 italic">↳ Same: {q.customerName}</span>
                    ) : (
                      <>
                        <div className="font-bold">{q.customerName}</div>
                        {q.place && <div className="text-[8.5px] text-slate-600">{q.place}</div>}
                        {(q.contactPerson || q.contactNo) && (
                          <div className="text-[8.5px] text-slate-700">{[q.contactPerson, q.contactNo].filter(Boolean).join(' | ')}</div>
                        )}
                      </>
                    )}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 leading-tight">
                    <div>{row.product}</div>
                    <div className="font-mono text-[8.5px] text-slate-700">
                      {row.modelNumber}{row.qty > 1 ? ` (Qty: ${row.qty})` : ''}
                    </div>
                    {row.specifications && <div className="text-[8px] text-slate-600">{row.specifications}</div>}
                  </td>
                  <td className="border border-slate-300 py-1 px-1 text-center">{row.platformHeight}</td>
                  <td className="border border-slate-300 py-1 px-1 text-right font-mono font-bold text-emerald-800 whitespace-nowrap">
                    ₹{Math.round(row.value).toLocaleString('en-IN')}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 leading-tight">
                    {row.isContinuation ? `Model ${row.itemIdx + 1}/${row.itemCount}` : (
                      <>
                        <div className="font-semibold">{q.status}</div>
                        <div className="text-[8.5px] text-slate-600">Exp: {q.poExpectedBy || '—'}</div>
                      </>
                    )}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 leading-tight">{row.isContinuation ? '—' : (q.remarks || '—')}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-200 font-black text-[11px]">
              <td colSpan={6} className="border border-slate-500 py-2 px-2 text-right uppercase">
                Total Cost ({filteredQuotes.length} Quotations / {expandedRows.length} Models):
              </td>
              <td className="border border-slate-500 py-2 px-1.5 text-right font-mono text-emerald-900">
                ₹{Math.round(filteredTotals.value).toLocaleString('en-IN')}
              </td>
              <td colSpan={2} className="border border-slate-500 py-2 px-2 text-[9px]">Updated: {formatToday()}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Modal 1: Configure aguatechengg@gmail.com App Password */}
      {isConfigOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form onSubmit={handleSaveMailboxConfig} className="w-full max-w-md bg-slate-900 border border-orange-500/40 rounded-2xl p-6 space-y-4 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Mail className="w-4 h-4 text-orange-400" />
                <span>Connect Dingli Gmail Account (IMAP Read-Only)</span>
              </div>
              <button type="button" onClick={() => setIsConfigOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Gmail Address</label>
                <input
                  type="email"
                  required
                  value={mailboxEmail}
                  onChange={e => setMailboxEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">16-Digit Google App Password (from myaccount.google.com/apppasswords)</label>
                <input
                  type="password"
                  placeholder={mailbox?.hasAppPassword ? 'Leave blank to keep existing saved password' : 'xxxx xxxx xxxx xxxx'}
                  value={appPassword}
                  onChange={e => setAppPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Fetch Dingli Emails After Sheet Date</label>
                <input
                  type="date"
                  value={sinceDate}
                  onChange={e => setSinceDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Uploaded sheet ends on 2026-10-08. Remaining quotes from that date onwards will be imported as <strong>Unassigned</strong>.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setIsConfigOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={isSavingConfig} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold">
                {isSavingConfig ? 'Verifying & Syncing...' : 'Verify & Fetch Quotes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Edit Dingli Opportunity & Manual Assignment */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <form onSubmit={handleSaveEdit} className="w-full max-w-lg bg-slate-900 border border-orange-500/40 rounded-2xl p-6 space-y-4 text-white shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="font-mono text-cyan-300 font-bold">{editTarget.quotNo}</div>
                <h4 className="font-bold text-base text-white">{editTarget.customerName}</h4>
              </div>
              <button type="button" onClick={() => setEditTarget(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Assign Sales Person</label>
                <select
                  value={editForm.salesPerson}
                  onChange={e => setEditForm({ ...editForm, salesPerson: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold"
                >
                  {repOptions.map(rep => <option key={rep} value={rep}>{rep}</option>)}
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Pipeline Bucket</label>
                <select
                  value={editForm.statusCategory}
                  onChange={e => setEditForm({ ...editForm, statusCategory: e.target.value as DingliCategory })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="ACTIVE">Active Expected PO</option>
                  <option value="HOLD">Hold Quotation</option>
                  <option value="CLOSED">Closed / Order Lost</option>
                  <option value="ORDER">Order Received</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Status Note</label>
                <input
                  type="text"
                  value={editForm.status}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Expected PO Date</label>
                <input
                  type="text"
                  value={editForm.poExpectedBy}
                  onChange={e => setEditForm({ ...editForm, poExpectedBy: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Offered Value (₹)</label>
                <input
                  type="number"
                  value={editForm.value}
                  onChange={e => setEditForm({ ...editForm, value: Number(e.target.value), expectedPoValue: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Place</label>
                <input
                  type="text"
                  value={editForm.place}
                  onChange={e => setEditForm({ ...editForm, place: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Contact Person</label>
                <input
                  type="text"
                  value={editForm.contactPerson}
                  onChange={e => setEditForm({ ...editForm, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={editForm.contactNo}
                  onChange={e => setEditForm({ ...editForm, contactNo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Product Category</label>
                <input
                  type="text"
                  value={editForm.product}
                  onChange={e => setEditForm({ ...editForm, product: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Model Number</label>
                <input
                  type="text"
                  value={editForm.modelNumber}
                  onChange={e => setEditForm({ ...editForm, modelNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-orange-300 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Platform / Working Height</label>
                <input
                  type="text"
                  value={editForm.platformHeight}
                  onChange={e => setEditForm({ ...editForm, platformHeight: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={editForm.qty}
                  onChange={e => setEditForm({ ...editForm, qty: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono"
                />
              </div>
            </div>

            {(editTarget.pdfAttachmentName || editTarget.costBreakdown) && (
              <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] space-y-1">
                {editTarget.pdfAttachmentName && (
                  <div className="text-slate-400">
                    Attachment: <span className="font-mono text-cyan-300">{editTarget.pdfAttachmentName}</span>
                  </div>
                )}
                {editTarget.costBreakdown && (
                  <div className="text-emerald-300 font-mono">{editTarget.costBreakdown}</div>
                )}
              </div>
            )}

            <div>
              <label className="text-slate-400 block mb-1">Technical Specifications</label>
              <textarea
                rows={2}
                value={editForm.specifications}
                onChange={e => setEditForm({ ...editForm, specifications: e.target.value })}
                placeholder="e.g. Working Ht: 14m | Platform Ht: 12m | Capacity: 320 Kg | Electric"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-[11px]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Customer Email</label>
              <input
                type="email"
                value={editForm.mailId}
                onChange={e => setEditForm({ ...editForm, mailId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Remarks</label>
              <textarea
                rows={2}
                value={editForm.remarks}
                onChange={e => setEditForm({ ...editForm, remarks: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={isSavingEdit} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold">
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Add Manual Dingli Quote */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <form onSubmit={handleCreateManual} className="w-full max-w-lg bg-slate-900 border border-orange-500/40 rounded-2xl p-6 space-y-4 text-white shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="font-bold text-base text-white">Add Dingli AWP Quotation</h4>
              <button type="button" onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Customer Name *</label>
                <input required type="text" value={addForm.customerName} onChange={e => setAddForm({ ...addForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Dingli Quote Ref</label>
                <input type="text" placeholder="e.g. QT/01153/26-27" value={addForm.quotNo} onChange={e => setAddForm({ ...addForm, quotNo: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Product</label>
                <input type="text" value={addForm.product} onChange={e => setAddForm({ ...addForm, product: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Model Number</label>
                <input type="text" placeholder="e.g. S1412AC+" value={addForm.modelNumber} onChange={e => setAddForm({ ...addForm, modelNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Platform Height</label>
                <input type="text" placeholder="e.g. 14 Mtr" value={addForm.platformHeight} onChange={e => setAddForm({ ...addForm, platformHeight: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">UPR Offered (₹)</label>
                <input type="number" value={addForm.value} onChange={e => setAddForm({ ...addForm, value: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-emerald-400" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Sales Person</label>
                <select value={addForm.salesPerson} onChange={e => setAddForm({ ...addForm, salesPerson: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
                  {repOptions.map(rep => <option key={rep} value={rep}>{rep}</option>)}
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Expected PO Date</label>
                <input type="text" value={addForm.poExpectedBy} onChange={e => setAddForm({ ...addForm, poExpectedBy: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-amber-300" />
              </div>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Remarks</label>
              <textarea rows={2} value={addForm.remarks} onChange={e => setAddForm({ ...addForm, remarks: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setIsAddOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold">Cancel</button>
              <button type="submit" disabled={isSavingAdd} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold">
                {isSavingAdd ? 'Saving...' : 'Save Quote'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Individual Dingli Customer Follow-Up Modal (Always Sent via marketing@aguatech.in) */}
      {followupTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSendSingleFollowup}
            className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                    Sender: marketing@aguatech.in
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-mono">
                    {followupTarget.quotNo}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1.5 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  <span>Follow-Up Customer — {followupTarget.customerName}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {followupTarget.product} {followupTarget.modelNumber ? `(${followupTarget.modelNumber})` : ''} · ₹{Math.round(followupTarget.value || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFollowupTarget(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Template Selector */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Follow-Up Purpose</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-1.5">
                {[
                  {
                    id: 'STATUS_CHECK' as const,
                    title: 'Project Status & Timeline',
                    desc: 'Polite check on active timeline, approvals & PO schedule'
                  },
                  {
                    id: 'TECH_SUPPORT' as const,
                    title: 'Technical & Site Support',
                    desc: 'Offer application engineering review, specs & demo support'
                  },
                  {
                    id: 'ADDITIONAL_SUPPORT' as const,
                    title: 'Additional Support / Commercial',
                    desc: 'Offer revised quote, alternate height/capacity or GST options'
                  }
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setFollowupTemplate(t.id);
                      loadFollowupPreview(followupTarget, t.id, followupCustomSubject, followupCustomNote);
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      followupTemplate === t.id
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{t.title}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Recipient & Custom Note */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Customer Email *</label>
                <input
                  type="email"
                  required
                  value={followupToEmail}
                  onChange={e => setFollowupToEmail(e.target.value)}
                  placeholder="buyer@company.com"
                  className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    CC Loop Addresses (Dingli OEM + Aguatech + Buyer CC)
                  </label>
                  {followupPreview?.hasThreadLink && (
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[9px] font-bold">
                      Same Email Chain Linked
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={followupCcEmail}
                  onChange={e => setFollowupCcEmail(e.target.value)}
                  placeholder="sales@dinglisaarc.com, west@dinglisaarc.com, ..."
                  className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
                />
                {followupCcEmail.trim() && (
                  <p className="text-[10px] text-emerald-300/90 mt-1">
                    {followupCcEmail.split(/[;,]+/).filter(s => s.trim()).length} loop recipient(s) preserved from quotation thread
                  </p>
                )}
              </div>
              <div className="md:col-span-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Custom Subject Override (Optional — leave blank for auto subject)
                </label>
                <input
                  type="text"
                  value={followupCustomSubject}
                  onChange={e => setFollowupCustomSubject(e.target.value)}
                  placeholder={followupPreview?.subject || 'Auto-generated subject'}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Additional Personal Note for Customer (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => loadFollowupPreview(followupTarget, followupTemplate, followupCustomSubject, followupCustomNote)}
                    disabled={isLoadingPreview}
                    className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300"
                  >
                    {isLoadingPreview ? 'Refreshing Preview...' : '↻ Refresh Live Preview'}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={followupCustomNote}
                  onChange={e => setFollowupCustomNote(e.target.value)}
                  placeholder="e.g. As discussed, we can also arrange an application engineer visit at your Pune plant next week."
                  className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {/* Live Email Preview */}
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
              <div className="px-3 py-2 bg-slate-800/70 flex items-center justify-between text-xs">
                <span className="text-slate-300 font-semibold truncate">
                  Subject: {followupPreview?.subject || 'Loading preview...'}
                </span>
                <span className="text-[10px] text-emerald-300 font-mono shrink-0 ml-2">
                  From: marketing@aguatech.in
                </span>
              </div>
              {followupPreview?.html ? (
                <iframe
                  title="Dingli Follow-Up Email Preview"
                  srcDoc={followupPreview.html}
                  className="w-full h-80 bg-white border-0"
                />
              ) : (
                <div className="h-40 flex items-center justify-center text-xs text-slate-400">
                  {isLoadingPreview ? 'Generating preview...' : 'Click Refresh Live Preview to inspect email content.'}
                </div>
              )}
            </div>

            {/* Previous Follow-up History */}
            {Array.isArray(followupTarget.followupLogs) && followupTarget.followupLogs.length > 0 && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Recent Marketing Follow-Ups Sent ({followupTarget.followupLogs.length})
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {followupTarget.followupLogs.slice(-5).reverse().map(log => (
                    <div key={log.id} className="text-[11px] text-slate-300 flex items-center justify-between gap-2">
                      <span className="truncate">
                        <span className="text-emerald-400 font-mono">{log.templateType}</span> → {(log as any).toEmail || log.to}
                      </span>
                      <span className="text-slate-500 font-mono shrink-0">{String(log.sentAt).slice(0, 16).replace('T', ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setFollowupTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSendingFollowup}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isSendingFollowup ? 'Queueing...' : 'Send Follow-Up via marketing@aguatech.in'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dingli Marketing Follow-Up Studio Modal (Policy & Batch Runner) */}
      {isFollowupStudioOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                  Dedicated Outbound Mailbox: marketing@aguatech.in
                </span>
                <h3 className="text-lg font-bold text-white mt-1.5 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-emerald-400" />
                  <span>Dingli Marketing Follow-Up Studio</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Send polite project status, technical support &amp; commercial support follow-ups strictly to ACTIVE Dingli quotes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFollowupStudioOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Active Quotes</div>
                <div className="text-xl font-black text-white mt-0.5">{studioStats.activeTotal}</div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Valid Buyer Email</div>
                <div className="text-xl font-black text-cyan-400 mt-0.5">{studioStats.withValidEmailCount}</div>
              </div>
              <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3">
                <div className="text-[10px] uppercase text-emerald-300 font-bold">Due Now (Eligible)</div>
                <div className="text-xl font-black text-emerald-400 mt-0.5">{studioStats.eligibleDueCount}</div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Already Followed Up</div>
                <div className="text-xl font-black text-amber-400 mt-0.5">{studioStats.followedUpCount}</div>
              </div>
            </div>

            {/* Policy Configuration Form */}
            <form onSubmit={handleSaveStudioConfig} className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Follow-Up Policy &amp; Auto-Schedule</span>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={studioConfig.includeOriginalLoop !== false}
                      onChange={e => setStudioConfig(prev => ({ ...prev, includeOriginalLoop: e.target.checked }))}
                      className="w-4 h-4 accent-cyan-500"
                    />
                    <span className="text-xs font-bold text-cyan-300">
                      Keep Original Dingli &amp; Buyer CC Loop
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(studioConfig.enabled)}
                      onChange={e => setStudioConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                      className="w-4 h-4 accent-emerald-500"
                    />
                    <span className={`text-xs font-bold ${studioConfig.enabled ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {studioConfig.enabled ? 'Auto-Schedule ON' : 'Auto-Schedule OFF (Manual Only)'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Follow-Up Gap (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={studioConfig.intervalDays}
                    onChange={e => setStudioConfig(prev => ({ ...prev, intervalDays: Number(e.target.value) || 7 }))}
                    className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Daily Batch Cap</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={studioConfig.dailyCap}
                    onChange={e => setStudioConfig(prev => ({ ...prev, dailyCap: Number(e.target.value) || 25 }))}
                    className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Default CC</label>
                  <input
                    type="text"
                    value={studioConfig.ccAddress}
                    onChange={e => setStudioConfig(prev => ({ ...prev, ccAddress: e.target.value }))}
                    className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Default Template</label>
                  <select
                    value={studioConfig.defaultTemplate}
                    onChange={e =>
                      setStudioConfig(prev => ({
                        ...prev,
                        defaultTemplate: e.target.value as 'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT'
                      }))
                    }
                    className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="STATUS_CHECK">Project Status Check</option>
                    <option value="TECH_SUPPORT">Technical &amp; Site Support</option>
                    <option value="ADDITIONAL_SUPPORT">Additional Support / Revised</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500">
                  {studioConfig.lastAutoRunAt
                    ? `Last Auto Run: ${String(studioConfig.lastAutoRunAt).slice(0, 19).replace('T', ' ')}`
                    : 'No automatic run recorded yet.'}
                </span>
                <button
                  type="submit"
                  disabled={isSavingStudio}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold"
                >
                  {isSavingStudio ? 'Saving...' : 'Save Policy Settings'}
                </button>
              </div>
            </form>

            {/* Manual Batch Dispatch Box */}
            <div className="bg-slate-950/70 border border-emerald-500/20 rounded-xl p-4 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider">
                Manual Batch Follow-Up Dispatch (via marketing@aguatech.in)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Batch Template</label>
                  <select
                    value={batchTemplate}
                    onChange={e => setBatchTemplate(e.target.value as 'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT')}
                    className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
                  >
                    <option value="STATUS_CHECK">Project Status &amp; Timeline</option>
                    <option value="TECH_SUPPORT">Technical &amp; Site Support</option>
                    <option value="ADDITIONAL_SUPPORT">Additional Commercial / Ops Support</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Max Customers This Run</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={batchMaxCount}
                    onChange={e => setBatchMaxCount(Number(e.target.value) || 10)}
                    className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={isRunningBatch || studioStats.eligibleDueCount === 0}
                  onClick={handleRunFollowupBatch}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isRunningBatch ? 'Queueing Batch...' : `Send Batch (${Math.min(batchMaxCount, studioStats.eligibleDueCount)})`}</span>
                </button>
              </div>

              {/* Eligible Sample Preview Table */}
              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1.5">
                  Next Due Customers ({isLoadingStudio ? 'loading...' : `${studioEligibleSample.length} previewed of ${studioStats.eligibleDueCount} due`})
                </div>
                <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="px-2.5 py-1.5">Quote Ref</th>
                        <th className="px-2.5 py-1.5">Customer</th>
                        <th className="px-2.5 py-1.5">Email</th>
                        <th className="px-2.5 py-1.5">Model / Product</th>
                        <th className="px-2.5 py-1.5 text-right">Follow-Ups</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 text-slate-300">
                      {studioEligibleSample.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-3 py-4 text-center text-slate-500">
                            No ACTIVE Dingli quotes are currently due for follow-up. You can still send 1-on-1 follow-ups from any table row.
                          </td>
                        </tr>
                      ) : (
                        studioEligibleSample.map((row: any) => (
                          <tr key={row.id || row.quotNo} className="hover:bg-slate-900/60">
                            <td className="px-2.5 py-1.5 font-mono text-amber-300">{row.quotNo}</td>
                            <td className="px-2.5 py-1.5 font-medium text-white truncate max-w-[160px]">{row.customerName}</td>
                            <td className="px-2.5 py-1.5 font-mono text-cyan-300 truncate max-w-[160px]">{row.mailId}</td>
                            <td className="px-2.5 py-1.5 truncate max-w-[140px]">{row.modelNumber || row.product}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono">{row.followupCount || 0}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsFollowupStudioOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Close Studio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

