import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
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
  Zap,
  ShoppingBag,
  BookOpen,
  Copy,
  Check,
  ShieldCheck,
  Eye,
  Download,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Lead } from '../types';

interface LeadsKanbanViewProps {
  onGenerateQuote: (lead: Lead) => void;
}

const STAGES = [
  { id: 'ALL', label: 'All Inquiries', color: 'border-slate-700 text-slate-300 bg-slate-800/60' },
  { id: 'NEW', label: 'New Inquiries', color: 'border-blue-500/40 text-blue-400 bg-blue-500/10' },
  { id: 'CONTACTED', label: 'Contacted', color: 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10' },
  { id: 'QUALIFIED', label: 'Specs Qualified', color: 'border-purple-500/40 text-purple-400 bg-purple-500/10' },
  { id: 'QUOTATION_SENT', label: 'Quotation Sent', color: 'border-amber-500/40 text-amber-400 bg-amber-500/10' },
  { id: 'NEGOTIATING', label: 'Negotiation', color: 'border-orange-500/40 text-orange-400 bg-orange-500/10' },
  { id: 'WON', label: 'Order Won (PO)', color: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10' },
  { id: 'LOST', label: 'Lost / Closed', color: 'border-slate-700 text-slate-400 bg-slate-800/40' }
];

export const LeadsKanbanView: React.FC<LeadsKanbanViewProps> = ({ onGenerateQuote }) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeStageTab, setActiveStageTab] = useState<string>('ALL');
  const [filterSource, setFilterSource] = useState<string>('ALL');
  const [filterLeadType, setFilterLeadType] = useState<string>('ALL');
  const [directCount, setDirectCount] = useState<number>(0);
  const [buyLeadCount, setBuyLeadCount] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list'); // Default to full-window list view
  const [noteContent, setNoteContent] = useState<string>('');
  const [customWhatsAppMsg, setCustomWhatsAppMsg] = useState<string>('');
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState<boolean>(false);

  // First Response & Technical Qualification Hub State
  const [firstResponseModalLead, setFirstResponseModalLead] = useState<Lead | null>(null);
  const [firstResponseData, setFirstResponseData] = useState<any>(null);
  const [loadingFirstResponse, setLoadingFirstResponse] = useState<boolean>(false);
  const [firstResponseTab, setFirstResponseTab] = useState<'email' | 'whatsapp' | 'specs' | 'reengage'>('email');
  const [showTemplatesLibrary, setShowTemplatesLibrary] = useState<boolean>(false);
  const [templatesLibrary, setTemplatesLibrary] = useState<any>(null);
  const [autoDispatchSettings, setAutoDispatchSettings] = useState<any>({ autoDispatchEnabled: false, autoDispatchMode: 'REVIEW_FIRST' });
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState<boolean>(false);
  const [isSendingFirstEmail, setIsSendingFirstEmail] = useState<boolean>(false);
  const [isSendingFirstWhatsApp, setIsSendingFirstWhatsApp] = useState<boolean>(false);
  const [isSendingReengage, setIsSendingReengage] = useState<boolean>(false);
  const [isModalMaximized, setIsModalMaximized] = useState<boolean>(true);

  useEffect(() => {
    fetchLeads();
    fetchAutoDispatchSettings();
    const interval = setInterval(() => {
      if (!firstResponseModalLead) {
        fetchLeads();
      }
    }, 20000);
    return () => clearInterval(interval);
  }, [filterSource, filterLeadType, searchQuery, firstResponseModalLead]);

  const fetchAutoDispatchSettings = async () => {
    try {
      const res = await axios.get('/api/leads/config/auto-dispatch');
      setAutoDispatchSettings(res.data);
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
      setFirstResponseData(res.data.firstResponse);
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

  const handleSendFirstEmail = async (leadId: string) => {
    setIsSendingFirstEmail(true);
    try {
      await axios.post(`/api/leads/${leadId}/send-first-email`, {});
      setActionNotice('✅ First technical inquiry email dispatched to customer!');
      setTimeout(() => setActionNotice(null), 4000);
      fetchLeads();
      setFirstResponseModalLead(null);
    } catch (e: any) {
      alert('Error sending email: ' + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingFirstEmail(false);
    }
  };

  const handleSendFirstWhatsApp = async (leadId: string) => {
    setIsSendingFirstWhatsApp(true);
    try {
      await axios.post(`/api/leads/${leadId}/send-first-whatsapp`, {});
      setActionNotice('✅ First WhatsApp introduction & questionnaire dispatched!');
      setTimeout(() => setActionNotice(null), 4000);
      fetchLeads();
      setFirstResponseModalLead(null);
    } catch (e: any) {
      alert('Error sending WhatsApp: ' + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingFirstWhatsApp(false);
    }
  };

  const handleSendReengageEmail = async (leadId: string) => {
    setIsSendingReengage(true);
    try {
      await axios.post(`/api/leads/${leadId}/send-reengage-email`, {});
      setActionNotice('✅ 2026 Fresh Introduction Portfolio email dispatched to customer!');
      setTimeout(() => setActionNotice(null), 4000);
      fetchLeads();
      setFirstResponseModalLead(null);
    } catch (e: any) {
      alert('Error sending re-engagement email: ' + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingReengage(false);
    }
  };

  const handleCopyWhatsApp = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedWhatsApp(true);
    setTimeout(() => setCopiedWhatsApp(false), 2500);
  };

  const fetchLeads = async () => {
    try {
      const params: any = {};
      if (filterSource !== 'ALL') params.source = filterSource;
      if (filterLeadType !== 'ALL') params.leadType = filterLeadType;
      if (searchQuery) params.search = searchQuery;

      const res = await axios.get('/api/leads', { params });
      if (res.data.leads) {
        setLeads(res.data.leads);
        if (res.data.directCount !== undefined) setDirectCount(res.data.directCount);
        if (res.data.buyLeadCount !== undefined) setBuyLeadCount(res.data.buyLeadCount);
        if (selectedLead) {
          const updated = res.data.leads.find((l: Lead) => l.id === selectedLead.id);
          if (updated) setSelectedLead(updated);
        }
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    }
  };

  const handleStageChange = async (leadId: string, newStage: string) => {
    try {
      await axios.patch(`/api/leads/${leadId}/stage`, { stage: newStage });
      fetchLeads();
    } catch (err) {
      console.error('Failed to change stage:', err);
    }
  };

  const handleAddNote = async () => {
    if (!selectedLead || !noteContent) return;
    try {
      await axios.post(`/api/leads/${selectedLead.id}/activities`, {
        type: 'NOTE',
        summary: 'Engineering Sales Note',
        content: noteContent
      });
      setNoteContent('');
      fetchLeads();
    } catch (err) {
      console.error('Failed to add note:', err);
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
        if (activeStageTab !== 'ALL' && l.pipelineStage !== activeStageTab) {
          return false;
        }
        if (filterSource !== 'ALL' && l.source !== filterSource) {
          return false;
        }
        if (filterLeadType !== 'ALL' && l.leadType !== filterLeadType) {
          return false;
        }
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchName = l.buyerName?.toLowerCase().includes(q) || false;
          const matchCompany = l.companyName?.toLowerCase().includes(q) || false;
          const matchProduct = l.productName?.toLowerCase().includes(q) || false;
          const matchPhone = l.phone?.toLowerCase().includes(q) || false;
          return matchName || matchCompany || matchProduct || matchPhone;
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(a.inquiryDate || a.createdAt).getTime();
        const dateB = new Date(b.inquiryDate || b.createdAt).getTime();
        return dateB - dateA; // Strictly latest/newest inquiry first
      });
  }, [leads, activeStageTab, filterSource, filterLeadType, searchQuery]);

  // Pre-calculate counts for each stage tab with active filters in a single pass
  const stageCountsMap = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0 };
    leads.forEach((l) => {
      const matchSource = filterSource === 'ALL' || l.source === filterSource;
      const matchType = filterLeadType === 'ALL' || l.leadType === filterLeadType;
      if (matchSource && matchType) {
        counts.ALL = (counts.ALL || 0) + 1;
        counts[l.pipelineStage] = (counts[l.pipelineStage] || 0) + 1;
      }
    });
    return counts;
  }, [leads, filterSource, filterLeadType]);

  const getStageCount = (stageId: string) => {
    return stageCountsMap[stageId] || 0;
  };

  return (
    <div className="p-6 max-w-full mx-auto space-y-5">
      {/* Top Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <span>B2B Industrial Inquiries & Sales Pipeline</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 font-mono font-bold">
              {leads.length} Total Enquiries
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Full window view of all IndiaMART, TradeIndia, and WhatsApp machinery inquiries with instant commercial actions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Marketplace Filter */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            {['ALL', 'INDIAMART', 'TRADEINDIA', 'WHATSAPP'].map((src) => (
              <button
                key={src}
                onClick={() => setFilterSource(src)}
                className={`px-3 py-1.5 rounded-lg transition-all font-semibold ${
                  filterSource === src
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {src}
              </button>
            ))}
          </div>

          {/* Inquiry Channel Filter: Direct Inquiries vs Buy Leads */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs gap-1">
            <button
              onClick={() => setFilterLeadType('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-all font-semibold ${
                filterLeadType === 'ALL'
                  ? 'bg-slate-700 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setFilterLeadType('DIRECT')}
              className={`px-3 py-1.5 rounded-lg transition-all font-semibold flex items-center gap-1.5 ${
                filterLeadType === 'DIRECT'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-emerald-400/80 hover:text-emerald-300'
              }`}
              title="Customer searched and contacted Aguatech directly"
            >
              <Zap className="w-3 h-3 text-emerald-300" />
              <span>Direct Inquiries</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-black/30 font-bold">{directCount}</span>
            </button>
            <button
              onClick={() => setFilterLeadType('BUY_LEAD')}
              className={`px-3 py-1.5 rounded-lg transition-all font-semibold flex items-center gap-1.5 ${
                filterLeadType === 'BUY_LEAD'
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-amber-400/80 hover:text-amber-300'
              }`}
              title="Marketplace lead credits consumed"
            >
              <ShoppingBag className="w-3 h-3 text-amber-300" />
              <span>Buy Leads</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-black/30 font-bold">{buyLeadCount}</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buyer, phone, product..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* View Mode Toggle: List View (Full Window) vs Kanban */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'list' 
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Full List View</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'kanban' 
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
          </div>

          {/* Safe Review Mode & Auto-Dispatch Toggle */}
          <button
            onClick={handleToggleAutoDispatch}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
              autoDispatchSettings.autoDispatchEnabled
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/20'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/40 hover:bg-amber-500/20'
            }`}
            title="Toggle between Safe Review-First mode and live instant auto-sending"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {autoDispatchSettings.autoDispatchEnabled ? 'Auto-Dispatch: LIVE' : 'Auto-Dispatch: PAUSED (Review Mode)'}
            </span>
            <span className={`w-2 h-2 rounded-full ${autoDispatchSettings.autoDispatchEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          </button>

          {/* Technical Specs & Questionnaires Library Button */}
          <button
            onClick={openTemplatesLibrary}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-all shadow-sm"
            title="Inspect full technical specifications and qualification questionnaires for all 7 equipment categories"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-400" />
            <span>Tech Specs & Questionnaires</span>
          </button>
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
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800/80 scrollbar-thin scrollbar-thumb-slate-800">
        {STAGES.map((s) => {
          const count = getStageCount(s.id);
          const isActive = activeStageTab === s.id;
          return (
            <button
              key={s.id}
              onClick={() => setActiveStageTab(s.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 border ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-600/20'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-800'
              }`}
            >
              <span>{s.label}</span>
              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                isActive 
                  ? 'bg-white/20 text-white' 
                  : count > 0 
                  ? 'bg-blue-500/20 text-blue-400' 
                  : 'bg-slate-800 text-slate-500'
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-3.5 px-4 w-28">Source</th>
                  <th className="py-3.5 px-4 min-w-[260px]">Equipment Inquired & Details</th>
                  <th className="py-3.5 px-4 min-w-[200px]">Buyer / Company</th>
                  <th className="py-3.5 px-4 min-w-[180px]">Contact & Speed-to-Lead</th>
                  <th className="py-3.5 px-4 w-44">Pipeline Stage</th>
                  <th className="py-3.5 px-4 w-32">Received Date</th>
                  <th className="py-3.5 px-4 text-right min-w-[200px]">Commercial Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredLeads.map((lead) => {
                  return (
                    <tr 
                      key={lead.id} 
                      className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedLead(lead)}
                    >
                      {/* 1. Source & Channel Badge */}
                      <td className="py-4 px-4 align-top space-y-1.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border block text-center uppercase tracking-wide ${
                          lead.source === 'INDIAMART' 
                            ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' 
                            : lead.source === 'TRADEINDIA'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        }`}>
                          {lead.source}
                        </span>

                        {lead.leadType === 'BUY_LEAD' ? (
                          <span 
                            className="px-1.5 py-0.5 rounded-md text-[9px] font-bold border block text-center bg-amber-500/20 text-amber-300 border-amber-500/40"
                            title="Marketplace Buy Lead (Credit Purchased)"
                          >
                            🛒 BUY LEAD
                          </span>
                        ) : (
                          <span 
                            className="px-1.5 py-0.5 rounded-md text-[9px] font-bold border block text-center bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                            title="Direct Inquiry (Buyer selected and sent inquiry directly to Aguatech)"
                          >
                            ⚡ DIRECT
                          </span>
                        )}
                      </td>

                      {/* 2. Equipment Inquired & Notes */}
                      <td className="py-4 px-4 align-top space-y-1">
                        <div className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">
                          {lead.productName}
                        </div>
                        {lead.notes && (
                          <p className="text-slate-400 text-[11px] line-clamp-2 max-w-md leading-relaxed">
                            {lead.notes}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono pt-0.5">
                          {lead.quantity && <span>Qty: <strong className="text-slate-300">{lead.quantity}</strong></span>}
                          {lead.probableValue && <span>Value: <strong className="text-slate-300">{lead.probableValue}</strong></span>}
                        </div>
                      </td>

                      {/* 3. Buyer & Company */}
                      <td className="py-4 px-4 align-top space-y-1">
                        <div className="font-semibold text-white text-xs">{lead.buyerName}</div>
                        {lead.companyName && (
                          <div className="text-slate-400 text-[11px] flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate max-w-[180px]">{lead.companyName}</span>
                          </div>
                        )}
                        <div className="text-slate-500 text-[11px] flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span>{lead.city || 'Pune'}, {lead.state || 'MH'}</span>
                        </div>
                      </td>

                      {/* 4. Contact & Speed-to-Lead Status */}
                      <td className="py-4 px-4 align-top space-y-1.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-emerald-400 font-semibold text-xs">
                            {lead.phone || 'No phone'}
                          </span>
                          {lead.phone && (
                            <a
                              href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-colors"
                              title="Open in WhatsApp Web"
                            >
                              <MessageSquare className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {lead.email && (
                          <div className="text-slate-400 text-[11px] font-mono truncate max-w-[180px]">
                            {lead.isMaskedEmail ? 'TradeIndia Relay' : lead.email}
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-0.5">
                          {lead.autoReplyWhatsAppSent && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>WhatsApp Sent &lt;60s</span>
                            </span>
                          )}
                          {lead.autoReplyEmailSent && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              <span>Email</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 5. Pipeline Stage (Interactive Dropdown) */}
                      <td className="py-4 px-4 align-top" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.pipelineStage}
                          onChange={(e) => handleStageChange(lead.id, e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer w-full"
                        >
                          {STAGES.filter(s => s.id !== 'ALL').map(s => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                      </td>

                      {/* 6. Date */}
                      <td className="py-4 px-4 align-top text-slate-400 text-[11px] font-mono whitespace-nowrap">
                        <div className="font-semibold text-slate-200">
                          {new Date(lead.inquiryDate || lead.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                        <div className="text-slate-500 text-[10px]">
                          {new Date(lead.inquiryDate || lead.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* 7. Action Buttons */}
                      <td className="py-4 px-4 align-top text-right space-x-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => openFirstResponseModal(lead)}
                          className="px-2.5 py-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm"
                          title="Review Company Intro, Catalog link, Equipment Specs & Technical Questionnaire"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                          <span>First Outreach Draft</span>
                        </button>
                        <button
                          onClick={() => onGenerateQuote(lead)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow shadow-blue-600/30 transition-all inline-flex items-center gap-1.5"
                          title="Generate CPQ Quotation"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Quote</span>
                        </button>
                        <button
                          onClick={() => setSelectedLead(lead)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition-colors inline-flex items-center gap-1"
                        >
                          <span>Details</span>
                        </button>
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
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ALTERNATIVE KANBAN BOARD VIEW (OPTIONAL TOGGLE)        */}
      {/* ========================================================= */}
      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-800">
          {STAGES.filter(s => s.id !== 'ALL').map((stage) => {
            const stageLeads = filteredLeads.filter(l => l.pipelineStage === stage.id);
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
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className="p-4 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-blue-500/50 transition-all cursor-pointer shadow-md hover:shadow-xl space-y-3 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            lead.source === 'INDIAMART' 
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' 
                              : lead.source === 'TRADEINDIA'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                            {lead.source}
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
                            <span title="Email Auto-Reply Sent" className="text-blue-400">
                              <Mail className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">
                          {lead.productName}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5 font-medium">{lead.buyerName}</p>
                        {lead.companyName && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            <Building2 className="w-3 h-3 text-slate-600 shrink-0" />
                            <span>{lead.companyName}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-800/60 pt-2 font-mono">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span>{lead.city || 'Pune'}</span>
                        </span>
                        <div className="text-right">
                          <div className="text-slate-400 font-semibold">{lead.phone || ''}</div>
                          <div className="text-[10px] text-slate-500">
                            {new Date(lead.inquiryDate || lead.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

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
          <div className="w-full max-w-xl bg-[#0c1424] border-l border-slate-800 h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl space-y-6 animate-slide-left">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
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
                      {new Date(selectedLead.inquiryDate || selectedLead.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white leading-snug">{selectedLead.productName}</h3>
                </div>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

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

              {/* Buyer Metadata */}
              <div className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-xs">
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
                  <span className="text-[11px] text-emerald-400 font-mono">From Aguatech Official</span>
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

            {/* Note / Call Log Input */}
            <div className="pt-4 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Log call notes or customer specifications..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleAddNote}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shrink-0"
              >
                Log Note
              </button>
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
                  <strong>Safe Review Mode Active:</strong> This tailored first response has been generated with company profile, technical specifications, catalog link, and engineering questionnaire. It is kept in review mode so you can verify the format before dispatch.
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
                  {firstResponseTab === 'email' && firstResponseData && (
                    <div className="space-y-4">
                      {/* Email Header Info */}
                      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-xs space-y-2.5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pb-2 border-b border-slate-800">
                          <div>
                            <span className="text-slate-400 block text-[11px]">From (Sender):</span>
                            <span className="font-semibold text-white">
                              "Yogesh Patil | Aguatech Engineers" &lt;aguatechengineers@gmail.com&gt;
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">CC (Monitoring):</span>
                            <span className="font-semibold text-emerald-400">
                              marketing@aguatech.in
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
                          <span className="text-slate-400">Direct Sales Helpline:</span>
                          <span className="font-mono font-semibold text-slate-200">
                            +91-7030914657 / +91-7030914656 / +91-8956482548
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
                          <span>Aguatech Branded Introductory Email</span>
                          <span className="text-emerald-400 font-mono">Includes Catalog Link & Questionnaire</span>
                        </div>
                        <div 
                          className="p-4 bg-slate-950 overflow-x-auto max-h-[500px]"
                          dangerouslySetInnerHTML={{ __html: firstResponseData.emailHtml }}
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 2: WHATSAPP PREVIEW */}
                  {firstResponseTab === 'whatsapp' && firstResponseData && (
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
                          {firstResponseModalLead.phone && (
                            <a
                              href={`https://wa.me/${firstResponseModalLead.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(firstResponseData.whatsAppText)}`}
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
                  )}

                  {/* TAB 3: TECHNICAL SPECS & QUESTIONNAIRE BREAKDOWN */}
                  {firstResponseTab === 'specs' && firstResponseData && (
                    <div className="space-y-5">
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
                  {firstResponseTab === 'reengage' && (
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
                            <span className="font-semibold text-white">"Yogesh Patil | Aguatech Engineers" &lt;aguatechengineers@gmail.com&gt;</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">CC (Monitoring):</span>
                            <span className="font-semibold text-emerald-400">marketing@aguatech.in</span>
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
                              href="https://aguatech.in/catalogue.pdf"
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
                              href="https://wa.me/917030914657?text=Hi%20Yogesh,%20please%20send%20us%20your%202026%20MHE%20Catalog"
                              target="_blank"
                              rel="noreferrer"
                              className="p-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-emerald-900 flex flex-col justify-between transition-colors shadow-sm"
                            >
                              <div>
                                <span className="font-bold text-[11px] text-emerald-700 uppercase block">WhatsApp Helpline</span>
                                <span className="font-semibold text-xs mt-0.5 block">Direct Chat with Yogesh</span>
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
                                <strong>Goods Lifts & Mezzanine Lifts:</strong> <a href="https://aguatech.in/catalogs/aguatech-goods-lifts-specifications.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/electro-hydraulic-goods-lift-c12339448.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/goods-lift.html#2850499974733" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>Hydraulic Scissor Lift Tables:</strong> <a href="https://aguatech.in/catalogs/aguatech-hydraulic-scissor-lifts.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/powered-scissor-lift-table-c12339439.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-scissor-lift.html#2850362981548" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>STAKON Electric Stackers & BOPT:</strong> <a href="https://aguatech.in/catalogs/aguatech-hydraulic-electric-stackers.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/walkie-full-electric-stacker-c12339518.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/electric-stacker.html#2851518326873" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                              <div className="p-2 bg-white rounded border border-slate-200">
                                <strong>Dock Levellers & Mobile Yard Ramps:</strong> <a href="https://aguatech.in/catalogs/aguatech-dock-levelers.pdf" target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF Specs</a> | <a href="https://www.tradeindia.com/products/hydraulic-dock-leveler-c12339442.html" target="_blank" rel="noreferrer" className="text-orange-600 underline">TradeIndia</a> | <a href="https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2851351147555" target="_blank" rel="noreferrer" className="text-blue-700 underline">IndiaMART</a>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Unified Executive Signature */}
                        <div className="border-t pt-4 text-xs text-slate-800 space-y-1">
                          <p className="text-slate-600 text-xs mb-1">Thanks & Best Regards,</p>
                          <p className="font-bold text-sm text-slate-900">Yogesh Patil &bull; Marketing & Sales Department</p>
                          <p className="font-bold text-xs text-blue-700">AGUATECH ENGINEERS PVT. LTD.</p>
                          <p className="text-xs text-slate-800">
                            Direct Helpline: <strong>+91-7030914657 / +91-7030914656 / +91-8956482548</strong>
                          </p>
                          <p className="text-xs text-slate-800">
                            Email: <a href="mailto:marketing@aguatech.in" className="text-blue-600 underline font-semibold">marketing@aguatech.in</a> | <a href="mailto:aguatechengineers@gmail.com" className="text-blue-600 underline font-semibold">aguatechengineers@gmail.com</a>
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
                  )}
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
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{isSendingFirstWhatsApp ? 'Sending...' : 'Send WhatsApp Now'}</span>
                  </button>
                )}
                {(firstResponseModalLead.email || firstResponseModalLead.maskedEmail) && (
                  <>
                    <button
                      onClick={() => handleSendFirstEmail(firstResponseModalLead.id)}
                      disabled={isSendingFirstEmail}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{isSendingFirstEmail ? 'Sending...' : 'Send Email Now'}</span>
                    </button>

                    <button
                      onClick={() => handleSendReengageEmail(firstResponseModalLead.id)}
                      disabled={isSendingReengage}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-all disabled:opacity-50"
                      title="Send 2026 Fresh Introduction Portfolio with Dingli & Stakon range"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isSendingReengage ? 'Sending...' : 'Send Fresh Intro'}</span>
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
    </div>
  );
};
