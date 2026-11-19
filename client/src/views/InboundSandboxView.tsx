import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Zap,
  Send,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  Mail,
  PhoneCall,
  MapPin,
  Building2,
  ArrowRight,
  Sparkles,
  RefreshCw,
  Eye,
  FileCode,
  ShieldAlert,
  Globe,
  Download,
  UploadCloud,
  Calendar,
  SlidersHorizontal,
  Key,
  Inbox,
  Database,
  Lock,
  Server,
  Check,
  HelpCircle,
  Radio,
  Clock,
  ShieldCheck,
  Search,
  X
} from 'lucide-react';
import { Lead } from '../types';

interface InboundSandboxViewProps {
  onLeadCreated: () => void;
  onNavigateToLeads: () => void;
}

export const InboundSandboxView: React.FC<InboundSandboxViewProps> = ({ onLeadCreated, onNavigateToLeads }) => {
  const [samples, setSamples] = useState<any>({});
  const [selectedSampleKey, setSelectedSampleKey] = useState<string>('indiamart_stacker');
  const [inboundSearchTerm, setInboundSearchTerm] = useState<string>('');

  const [subject, setSubject] = useState<string>('');
  const [fromHeader, setFromHeader] = useState<string>('');
  const [body, setBody] = useState<string>('');

  const [parsedResult, setParsedResult] = useState<any>(null);
  const [firstResponseResult, setFirstResponseResult] = useState<any>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isIngesting, setIsIngesting] = useState<boolean>(false);
  const [ingestionSuccess, setIngestionSuccess] = useState<any>(null);

  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [activePreviewTab, setActivePreviewTab] = useState<'whatsapp' | 'email'>('whatsapp');
  const [imapStatus, setImapStatus] = useState<any>(null);
  const [isPollingLive, setIsPollingLive] = useState<boolean>(false);

  // Mailbox Credentials & Historical Scraper State
  const [showMailboxModal, setShowMailboxModal] = useState<boolean>(false);
  const [showWebhookInfo, setShowWebhookInfo] = useState<boolean>(false);
  const [mailUser, setMailUser] = useState<string>('info@aguatech.in');
  const [mailPass, setMailPass] = useState<string>('');
  const [mailHost, setMailHost] = useState<string>('imap.gmail.com');
  const [mailPort, setMailPort] = useState<number>(993);
  const [mailProvider, setMailProvider] = useState<'gmail' | 'cpanel' | 'custom'>('gmail');
  const [isSavingMailbox, setIsSavingMailbox] = useState<boolean>(false);
  const [isScanningMailbox, setIsScanningMailbox] = useState<boolean>(false);
  const [mailboxScanDays, setMailboxScanDays] = useState<number>(30);
  const [mailboxScanResult, setMailboxScanResult] = useState<any>(null);

  // IndiaMART Live Portal Sync State
  const [imConfig, setImConfig] = useState<any>(null);
  const [imRange, setImRange] = useState<'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'all_backdated'>('last_30_days');
  const [imCustomFrom, setImCustomFrom] = useState<string>('2026-01-01');
  const [imCustomTo, setImCustomTo] = useState<string>(new Date().toISOString().split('T')[0]);
  const [imUseCustomDates, setImUseCustomDates] = useState<boolean>(false);
  const [imSyncing, setImSyncing] = useState<boolean>(false);
  const [imSyncResult, setImSyncResult] = useState<any>(null);
  const [showImConfigModal, setShowImConfigModal] = useState<boolean>(false);
  const [editImMobile, setEditImMobile] = useState<string>('7030914657');
  const [editImKey, setEditImKey] = useState<string>('');
  const [editImAutoOutreach, setEditImAutoOutreach] = useState<boolean>(true);

  // TradeIndia Live & Backdated Portal Sync State
  const [tiConfig, setTiConfig] = useState<any>(null);
  const [tiRange, setTiRange] = useState<'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'all_backdated'>('last_30_days');
  const [tiCustomFrom, setTiCustomFrom] = useState<string>('2026-01-01');
  const [tiCustomTo, setTiCustomTo] = useState<string>(new Date().toISOString().split('T')[0]);
  const [tiUseCustomDates, setTiUseCustomDates] = useState<boolean>(false);
  const [tiSyncing, setTiSyncing] = useState<boolean>(false);
  const [tiSyncResult, setTiSyncResult] = useState<any>(null);
  const [showTiConfigModal, setShowTiConfigModal] = useState<boolean>(false);
  const [showCsvModal, setShowCsvModal] = useState<boolean>(false);
  const [csvText, setCsvText] = useState<string>('');
  const [csvImporting, setCsvImporting] = useState<boolean>(false);
  const [csvResult, setCsvResult] = useState<any>(null);

  const [editUserId, setEditUserId] = useState<string>('17217043');
  const [editProfileId, setEditProfileId] = useState<string>('37972693');
  const [editApiKey, setEditApiKey] = useState<string>('bf5f5808cd3f1d297e12999bdc0e05c7');
  const [editAutoOutreach, setEditAutoOutreach] = useState<boolean>(true);

  // Load sample templates, IMAP status, IndiaMART & TradeIndia configs
  useEffect(() => {
    fetchSamples();
    fetchRecentLeads();
    fetchImapStatus();
    fetchTiConfig();
    fetchImConfig();
    const interval = setInterval(fetchImapStatus, 20000);
    const leadsInterval = setInterval(fetchRecentLeads, 12000);
    return () => {
      clearInterval(interval);
      clearInterval(leadsInterval);
    };
  }, []);

  const fetchImConfig = async () => {
    try {
      const res = await axios.get('/api/indiamart/config');
      if (res.data.config) {
        setImConfig(res.data.config);
        setEditImMobile(res.data.config.glusrMobile);
        setEditImAutoOutreach(res.data.config.autoOutreach);
      }
    } catch (err) {
      console.error('Failed to fetch IndiaMART config:', err);
    }
  };

  const handleSaveImConfig = async () => {
    try {
      await axios.post('/api/indiamart/config', {
        glusrMobile: editImMobile,
        ...(editImKey && { glusrMobileKey: editImKey }),
        autoOutreach: editImAutoOutreach
      });
      setShowImConfigModal(false);
      fetchImConfig();
      alert('IndiaMART API settings updated successfully!');
    } catch (err: any) {
      alert(`Failed to save IndiaMART config: ${err.message}`);
    }
  };

  const handleIndiaMartSync = async () => {
    try {
      setImSyncing(true);
      setImSyncResult(null);
      const payload: any = {
        rangePreset: imRange,
        triggerAutoReply: imConfig?.autoOutreach ?? true
      };
      if (imUseCustomDates) {
        payload.startTime = imCustomFrom;
        payload.endTime = imCustomTo;
      }
      const res = await axios.post('/api/indiamart/sync', payload);
      setImSyncResult(res.data);
      fetchRecentLeads();
      onLeadCreated();
    } catch (err: any) {
      alert(`IndiaMART sync error: ${err.message}`);
    } finally {
      setImSyncing(false);
    }
  };

  const handleSaveMailboxConfig = async () => {
    if (!mailUser.trim()) {
      alert('Email address is required');
      return;
    }
    try {
      setIsSavingMailbox(true);
      const res = await axios.post('/api/scraper/email-config', {
        user: mailUser,
        pass: mailPass,
        host: mailHost,
        port: mailPort
      });

      if (res.data.success) {
        alert(res.data.message || 'Mailbox connected successfully!');
        setShowMailboxModal(false);
      } else {
        alert(`Connection test notice: ${res.data.message}`);
      }
      fetchImapStatus();
    } catch (err: any) {
      alert(`Failed to save email settings: ${err.message}`);
    } finally {
      setIsSavingMailbox(false);
    }
  };

  const handleScanMailbox = async (days = mailboxScanDays) => {
    try {
      setIsScanningMailbox(true);
      setMailboxScanResult(null);
      const searchAll = days >= 1000;
      const res = await axios.post('/api/scraper/scan-mailbox', { days, searchAll }, { timeout: 900000 });
      const result = res.data?.result;
      setMailboxScanResult(result);

      fetchRecentLeads();
      fetchImapStatus();
      onLeadCreated();
    } catch (err: any) {
      setMailboxScanResult({
        status: 'ERROR',
        message: err.response?.data?.error || err.message || 'Mailbox scan failed'
      });
    } finally {
      setIsScanningMailbox(false);
    }
  };

  const fetchTiConfig = async () => {
    try {
      const res = await axios.get('/api/tradeindia/config');
      if (res.data.config) {
        setTiConfig(res.data.config);
        setEditUserId(res.data.config.userId);
        setEditProfileId(res.data.config.profileId);
        setEditAutoOutreach(res.data.config.autoOutreach);
      }
    } catch (err) {
      console.error('Failed to fetch TradeIndia config:', err);
    }
  };

  const handleSaveTiConfig = async () => {
    try {
      await axios.post('/api/tradeindia/config', {
        userId: editUserId,
        profileId: editProfileId,
        ...(editApiKey && { apiKey: editApiKey }),
        autoOutreach: editAutoOutreach
      });
      setShowTiConfigModal(false);
      fetchTiConfig();
      alert('TradeIndia API settings updated successfully!');
    } catch (err: any) {
      alert(`Failed to save config: ${err.message}`);
    }
  };

  const handleTradeIndiaSync = async () => {
    try {
      setTiSyncing(true);
      setTiSyncResult(null);
      const payload: any = {
        rangePreset: tiRange,
        triggerAutoReply: tiConfig?.autoOutreach ?? true
      };
      if (tiUseCustomDates) {
        payload.fromDate = tiCustomFrom;
        payload.toDate = tiCustomTo;
      }
      const res = await axios.post('/api/tradeindia/sync', payload);
      setTiSyncResult(res.data);
      fetchRecentLeads();
      onLeadCreated();
    } catch (err: any) {
      alert(`TradeIndia sync error: ${err.message}`);
    } finally {
      setTiSyncing(false);
    }
  };

  const handleImportCsv = async () => {
    if (!csvText.trim()) return;
    try {
      setCsvImporting(true);
      setCsvResult(null);
      const res = await axios.post('/api/tradeindia/import-csv', {
        csvContent: csvText,
        triggerAutoReply: true
      });
      setCsvResult(res.data);
      fetchRecentLeads();
      onLeadCreated();
    } catch (err: any) {
      alert(`CSV import error: ${err.message}`);
    } finally {
      setCsvImporting(false);
    }
  };

  const fetchImapStatus = async () => {
    try {
      const res = await axios.get('/api/scraper/imap-status');
      if (res.data.status) {
        setImapStatus(res.data.status);
        if (res.data.status.user) setMailUser(res.data.status.user);
        if (res.data.status.host) setMailHost(res.data.status.host);
      }
    } catch (err) {
      console.error('Failed to fetch IMAP status:', err);
    }
  };

  const handleTriggerLivePoll = async () => {
    setIsPollingLive(true);
    try {
      const res = await axios.post('/api/scraper/trigger-poll');
      alert(res.data.result?.message || 'Mailbox checked!');
      fetchImapStatus();
      fetchRecentLeads();
      onLeadCreated();
    } catch (err: any) {
      alert(`Poll error: ${err.message}`);
    } finally {
      setIsPollingLive(false);
    }
  };

  const fetchSamples = async () => {
    try {
      const res = await axios.get('/api/scraper/samples');
      if (res.data.samples) {
        setSamples(res.data.samples);
        loadSample('indiamart_stacker', res.data.samples);
      }
    } catch (err) {
      console.error('Failed to fetch samples:', err);
    }
  };

  const fetchRecentLeads = async () => {
    try {
      const res = await axios.get('/api/leads', { params: { limit: 5 } });
      if (res.data.leads) {
        setRecentLeads(res.data.leads);
      }
    } catch (err) {
      console.error('Failed to fetch recent leads:', err);
    }
  };

  const loadSample = (key: string, sampleMap = samples) => {
    setSelectedSampleKey(key);
    const sample = sampleMap[key];
    if (sample) {
      setSubject(sample.subject);
      setFromHeader(sample.from || '');
      setBody(sample.body);
      handleLiveParse(sample.subject, sample.body, sample.from);
    }
  };

  const handleLiveParse = async (subj = subject, b = body, from = fromHeader) => {
    if (!b) return;
    setIsParsing(true);
    setIngestionSuccess(null);
    try {
      const res = await axios.post('/api/scraper/test-parse', {
        subject: subj,
        body: b,
        from
      });
      setParsedResult(res.data.parsed);
      setFirstResponseResult(res.data.firstResponse);
    } catch (err) {
      console.error('Parse test failed:', err);
    } finally {
      setIsParsing(false);
    }
  };

  const handleExecuteIngest = async () => {
    if (!body) return;
    setIsIngesting(true);
    setIngestionSuccess(null);
    try {
      const res = await axios.post('/api/scraper/ingest-raw', {
        subject,
        body,
        from: fromHeader
      });

      setIngestionSuccess(res.data.result);
      fetchRecentLeads();
      onLeadCreated();
    } catch (err: any) {
      alert(`Ingestion error: ${err.message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Top Banner / Live Ingestion Hub */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/20 to-slate-900/60 border border-blue-500/30 p-6 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 text-xs font-bold border border-orange-500/30 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 fill-current" />
                Live BuyLeads Extraction & Speed-to-Lead Hub
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                Multi-Channel Real-Time
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              IndiaMART, TradeIndia & Aguatech Mailbox Ingestion Engine
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Connect Aguatech's notification email (<code className="text-emerald-300">info@aguatech.in</code> with CC to <code className="text-blue-300">marketing@aguatech.in</code>) and live marketplace portals to instantly capture all material handling buy leads. Scrapes buyer details, resolves masked email relays (<code className="text-blue-300">znimail.com</code> vs <code className="text-amber-300">noreply@tradeindia</code>), and immediately executes WhatsApp + email outreach.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              onClick={handleExecuteIngest}
              disabled={isIngesting || !body}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-blue-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isIngesting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Executing Pipeline...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Ingest & Trigger Auto-Reply Now</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* HUB CARD 1: Aguatech Gmail Scraper (info@aguatech.in) */}
        <div className="mt-6 p-5 rounded-xl bg-slate-900/95 border border-cyan-500/30 shadow-xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl border ${imapStatus?.hasPassword
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                }`}>
                <Inbox className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm">Free Autonomous Gmail Scraper ({imapStatus?.user || 'info@aguatech.in'})</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${!imapStatus?.hasPassword
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : imapStatus?.status === 'ERROR'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}>
                    {!imapStatus?.hasPassword
                      ? 'ACTION: ENTER APP PASSWORD'
                      : imapStatus?.status === 'ERROR'
                        ? `RETRYING (${imapStatus.pollingIntervalSeconds || 30}s)`
                        : `ACTIVE (CONTINUOUS ${imapStatus?.pollingIntervalSeconds || 30}s UID WATCH)`}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    100% Free (No API Cost)
                  </span>
                  {imapStatus?.lastSuccessfulPollAt && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                      Last Sync: {new Date(imapStatus.lastSuccessfulPollAt).toLocaleTimeString('en-IN')} • Live Leads: {imapStatus.emailsProcessedCount || 0} • Replies: {imapStatus.repliesProcessedCount || 0}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Directly monitors <strong className="text-white">{imapStatus?.user || 'info@aguatech.in'}</strong> via incremental IMAP UID checkpoints. Captures live IndiaMART, TradeIndia, direct inquiries, and customer email replies automatically every {imapStatus?.pollingIntervalSeconds || 30} seconds.
                </p>
                {imapStatus?.lastError && (
                  <p className="text-[11px] text-rose-400 mt-1">
                    Last IMAP notice: {imapStatus.lastError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowWebhookInfo(!showWebhookInfo)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-purple-400" />
                <span>Zapier / Webhook URL</span>
              </button>

              <button
                onClick={() => setShowMailboxModal(true)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Configure Gmail App Password</span>
              </button>

              <button
                onClick={handleTriggerLivePoll}
                disabled={isPollingLive}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isPollingLive ? 'animate-spin' : ''}`} />
                <span>{isPollingLive ? 'Checking...' : 'Poll Inbox'}</span>
              </button>
            </div>
          </div>

          {/* Zapier / Webhook Dropdown Guide */}
          {showWebhookInfo && (
            <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 text-xs text-purple-200 space-y-2 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-purple-400" />
                  Instant Zapier / Make.com Webhook Endpoint:
                </span>
                <span className="text-[10px] bg-purple-500/20 px-2 py-0.5 rounded text-purple-300 font-mono">
                  POST JSON or Form-Data
                </span>
              </div>
              <div className="p-2 bg-slate-950/90 rounded-lg border border-purple-500/20 font-mono text-[11px] text-cyan-300 select-all">
                {window.location.origin}/api/scraper/webhook
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                If you prefer using Zapier or Make.com: Create a 2-step Zap: <strong>Trigger: New Email in Gmail</strong> (search query: <code className="text-purple-300">from:indiamart OR from:tradeindia</code>) → <strong>Action: Webhooks by Zapier (POST)</strong> to the URL above with email <code className="text-purple-300">subject</code> and <code className="text-purple-300">body_plain</code>. Our engine automatically parses buyer details and fires WhatsApp outreach!
              </p>
            </div>
          )}

          {/* Historical Mailbox Scraper Controls */}
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="text-[11px] text-cyan-300/90 bg-cyan-950/40 border border-cyan-800/40 rounded-xl p-3 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="text-white">2-Year Ingestion & Age-Differentiated Strategy:</strong> Ingests all past IndiaMART, TradeIndia, and direct inquiries from <code className="text-cyan-200">info@aguatech.in</code>. Inquiries older than 3 months (&gt; 90 days) automatically receive the <strong>2026 Fresh Introduction</strong> draft with all catalogs attached; inquiries under 3 months (&le; 90 days) receive <strong>First Technical Specs & Questionnaire</strong> drafts (clarifying technical requirement and range suitability first, without premature pricing). Inquiries are distributed equally across active sales engineers via Round-Robin. <em>Safe Testing Mode: All drafts are generated in review mode. No real emails or WhatsApp messages are sent without explicit approval.</em>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                  Historical Inbox Scan:
                </span>
                {[
                  { days: 7, label: 'Past 7 Days' },
                  { days: 30, label: 'Past 30 Days' },
                  { days: 90, label: 'Past 90 Days' },
                  { days: 180, label: 'Past 6 Months' },
                  { days: 365, label: 'Past 1 Year' },
                  { days: 730, label: 'Past 2 Years' },
                  { days: 1500, label: '⚡ All Mailbox History (All 7,000+ Emails)' }
                ].map((p) => (
                  <button
                    key={p.days}
                    onClick={() => setMailboxScanDays(p.days)}
                    className={`px-2.5 py-1.5 rounded-lg font-medium transition-all ${mailboxScanDays === p.days
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold shadow-sm'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-700'
                      }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => handleScanMailbox(mailboxScanDays)}
                disabled={isScanningMailbox}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-cyan-600/25 flex items-center justify-center gap-2 shrink-0 transition-all"
              >
                <RefreshCw className={`w-4 h-4 ${isScanningMailbox ? 'animate-spin' : ''}`} />
                <span>
                  {isScanningMailbox
                    ? `Scanning info@aguatech.in (${mailboxScanDays >= 1000 ? 'All 7,000+ Emails' : `${mailboxScanDays} Days`})...`
                    : mailboxScanDays >= 1000
                      ? `Scan & Ingest All 7,000+ Emails from info@aguatech.in`
                      : `Scan & Ingest All Converted Leads (Past ${mailboxScanDays} Days)`}
                </span>
              </button>
            </div>
          </div>

          {/* Mailbox Scan Feedback Banner */}
          {mailboxScanResult && (
            <div className={`p-3.5 rounded-xl text-xs space-y-2 animate-fade-in border ${mailboxScanResult.status === 'BUSY'
                ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                : mailboxScanResult.status === 'ERROR'
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                  : 'bg-cyan-950/40 border-cyan-500/30 text-cyan-300'
              }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  {mailboxScanResult.status === 'BUSY' ? (
                    <Clock className="w-4 h-4 text-amber-400" />
                  ) : mailboxScanResult.status === 'ERROR' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  )}
                  <span>{mailboxScanResult.message || 'Mailbox Scan Finished!'}</span>
                </div>
                {mailboxScanResult.status !== 'ERROR' && mailboxScanResult.status !== 'BUSY' && (
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-white">Processed: {mailboxScanResult.fetchedCount || 0}</span>
                    <span className="text-cyan-400 font-bold">New Ingested: {mailboxScanResult.leadsIngested?.length || 0}</span>
                  </div>
                )}
              </div>

              {mailboxScanResult.leadsIngested && mailboxScanResult.leadsIngested.length > 0 && (
                <div className="pt-2 border-t border-cyan-500/20 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  {mailboxScanResult.leadsIngested.slice(0, 4).map((l: any) => (
                    <div key={l.id} className="p-2 bg-slate-950/80 rounded-lg border border-cyan-500/20 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-white">{l.buyerName} ({l.companyName || 'Private'})</div>
                        <div className="text-slate-400">{l.productName} • {l.city}</div>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                        {l.phone}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* HUB CARD 2: IndiaMART Live Direct Portal & BuyLeads Hub */}
        <div className="mt-4 p-5 rounded-xl bg-gradient-to-r from-blue-950/30 via-slate-900 to-slate-900 border border-blue-500/30 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">IndiaMART Live Portal API Connector</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                    PORTAL REST API READY
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Fetch live, recent, and historical backdated BuyLeads directly from IndiaMART seller portal.
                  Registered Mobile: <strong className="text-slate-300">{imConfig?.glusrMobile || '7030914657'}</strong> | CRM Key: <strong className="text-slate-300">{imConfig?.glusrMobileKeyMasked || 'CONFIGURED'}</strong>
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowImConfigModal(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Key className="w-3.5 h-3.5" />
              <span>IndiaMART API Settings</span>
            </button>
          </div>

          {/* IndiaMART Sync Controls & Presets */}
          <div className="pt-3 border-t border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                Date Range:
              </span>
              {[
                { id: 'today', label: 'Today' },
                { id: 'last_7_days', label: 'Last 7 Days' },
                { id: 'last_30_days', label: 'Last 30 Days' },
                { id: 'last_90_days', label: 'Last 90 Days' },
                { id: 'all_backdated', label: 'All Backdated (1 Year)' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setImRange(p.id as any);
                    setImUseCustomDates(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition-all ${!imUseCustomDates && imRange === p.id
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40 font-bold'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-700'
                    }`}
                >
                  {p.label}
                </button>
              ))}

              <button
                onClick={() => setImUseCustomDates(!imUseCustomDates)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${imUseCustomDates
                    ? 'bg-blue-600/20 text-blue-300 border-blue-500'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
              >
                Custom Dates
              </button>

              {imUseCustomDates && (
                <div className="flex items-center gap-2 ml-2">
                  <input
                    type="date"
                    value={imCustomFrom}
                    onChange={(e) => setImCustomFrom(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs"
                  />
                  <span className="text-slate-500">to</span>
                  <input
                    type="date"
                    value={imCustomTo}
                    onChange={(e) => setImCustomTo(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs"
                  />
                </div>
              )}
            </div>

            <button
              onClick={handleIndiaMartSync}
              disabled={imSyncing}
              className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 shrink-0 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${imSyncing ? 'animate-spin' : ''}`} />
              <span>{imSyncing ? 'Fetching from IndiaMART...' : 'Fetch Live & Backdated IndiaMART BuyLeads'}</span>
            </button>
          </div>

          {/* IndiaMART Sync Result Feedback Banner */}
          {imSyncResult && (
            <div className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-300 space-y-2 animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  <span>IndiaMART Sync Complete! Ingested from {imSyncResult.startTime} to {imSyncResult.endTime}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-white">Fetched: {imSyncResult.totalFetched}</span>
                  <span className="text-emerald-400 font-bold">New Ingested: {imSyncResult.newImported}</span>
                  <span className="text-slate-400">Duplicates Skipped: {imSyncResult.duplicatesSkipped}</span>
                </div>
              </div>

              {imSyncResult.importedLeads && imSyncResult.importedLeads.length > 0 && (
                <div className="pt-2 border-t border-blue-500/20 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  {imSyncResult.importedLeads.slice(0, 4).map((l: any) => (
                    <div key={l.id} className="p-2 bg-slate-950/60 rounded-lg border border-blue-500/20 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-white">{l.buyerName} ({l.companyName})</div>
                        <div className="text-slate-400">{l.productName} • {l.city}</div>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">
                        {l.phone}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* HUB CARD 3: TradeIndia Live Portal Sync & Backdated BuyLeads Hub */}
        <div className="mt-4 p-5 rounded-xl bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 border border-amber-500/30 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">TradeIndia Live Portal Connector & Backdated Leads</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                    SELLER API CONNECTED
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Fetch live, recent, and historical backdated inquiries directly from your TradeIndia seller account.
                  Account User ID: <strong className="text-slate-300">{tiConfig?.userId || '17217043'}</strong> | Profile ID: <strong className="text-slate-300">{tiConfig?.profileId || '37972693'}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCsvModal(true)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5 text-amber-400" />
                <span>Bulk CSV Import</span>
              </button>
              <button
                onClick={() => setShowTiConfigModal(true)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Key className="w-3.5 h-3.5 text-cyan-400" />
                <span>API Settings</span>
              </button>
            </div>
          </div>

          {/* Sync Controls & Presets */}
          <div className="pt-3 border-t border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                Date Range:
              </span>
              {[
                { id: 'today', label: 'Today' },
                { id: 'last_7_days', label: 'Last 7 Days' },
                { id: 'last_30_days', label: 'Last 30 Days' },
                { id: 'last_90_days', label: 'Last 90 Days' },
                { id: 'all_backdated', label: 'All Backdated (1 Year)' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setTiRange(p.id as any);
                    setTiUseCustomDates(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition-all ${!tiUseCustomDates && tiRange === p.id
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-700'
                    }`}
                >
                  {p.label}
                </button>
              ))}

              <button
                onClick={() => setTiUseCustomDates(!tiUseCustomDates)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${tiUseCustomDates
                    ? 'bg-blue-600/20 text-blue-300 border-blue-500'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
              >
                Custom Dates
              </button>

              {tiUseCustomDates && (
                <div className="flex items-center gap-2 ml-2">
                  <input
                    type="date"
                    value={tiCustomFrom}
                    onChange={(e) => setTiCustomFrom(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs"
                  />
                  <span className="text-slate-500">to</span>
                  <input
                    type="date"
                    value={tiCustomTo}
                    onChange={(e) => setTiCustomTo(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs"
                  />
                </div>
              )}
            </div>

            <button
              onClick={handleTradeIndiaSync}
              disabled={tiSyncing}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-amber-600/25 flex items-center justify-center gap-2 shrink-0 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${tiSyncing ? 'animate-spin' : ''}`} />
              <span>{tiSyncing ? 'Fetching from TradeIndia...' : 'Fetch Live & Backdated TradeIndia BuyLeads'}</span>
            </button>
          </div>

          {/* Sync Result Feedback Banner */}
          {tiSyncResult && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 space-y-2 animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>TradeIndia Sync Complete! Ingested from {tiSyncResult.fromDate} to {tiSyncResult.toDate}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-white">Fetched: {tiSyncResult.totalFetched}</span>
                  <span className="text-emerald-400 font-bold">New Ingested: {tiSyncResult.newImported}</span>
                  <span className="text-slate-400">Duplicates Skipped: {tiSyncResult.duplicatesSkipped}</span>
                </div>
              </div>

              {tiSyncResult.apiStatusMessage && (
                <div className="p-2 bg-amber-950/40 border border-amber-500/20 rounded-lg text-[11px] text-amber-300">
                  {tiSyncResult.apiStatusMessage}
                </div>
              )}

              {tiSyncResult.importedLeads && tiSyncResult.importedLeads.length > 0 && (
                <div className="pt-2 border-t border-emerald-500/20 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  {tiSyncResult.importedLeads.slice(0, 4).map((l: any) => (
                    <div key={l.id} className="p-2 bg-slate-950/60 rounded-lg border border-emerald-500/20 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-white">{l.buyerName} ({l.companyName})</div>
                        <div className="text-slate-400">{l.productName} • {l.city}</div>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                        {l.phone}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 1-Click Real World Scenario Selector */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Load Real Inquiry Scenarios (From Your Email Inboxes):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => loadSample('indiamart_stacker')}
              className={`p-3 rounded-xl text-left border transition-all text-xs ${selectedSampleKey === 'indiamart_stacker'
                  ? 'bg-blue-600/20 border-blue-500 text-white shadow-lg shadow-blue-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
            >
              <div className="font-bold flex items-center justify-between text-blue-400">
                <span>IndiaMART Lead</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20">Real Email</span>
              </div>
              <div className="font-medium text-slate-200 mt-1 truncate">Electric Stacker 1.5T</div>
              <div className="text-[11px] text-slate-500 truncate">Priyamvada Puranik (Bengaluru)</div>
            </button>

            <button
              onClick={() => loadSample('indiamart_manual_stacker')}
              className={`p-3 rounded-xl text-left border transition-all text-xs ${selectedSampleKey === 'indiamart_manual_stacker'
                  ? 'bg-blue-600/20 border-blue-500 text-white shadow-lg shadow-blue-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
            >
              <div className="font-bold flex items-center justify-between text-cyan-400">
                <span>IndiaMART Lead</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20">GST + Specs</span>
              </div>
              <div className="font-medium text-slate-200 mt-1 truncate">Manual Stacker 1 Ton</div>
              <div className="text-[11px] text-slate-500 truncate">Praneeja Engg. (Pune)</div>
            </button>

            <button
              onClick={() => loadSample('tradeindia_car_wash')}
              className={`p-3 rounded-xl text-left border transition-all text-xs ${selectedSampleKey === 'tradeindia_car_wash'
                  ? 'bg-amber-600/20 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
            >
              <div className="font-bold flex items-center justify-between text-amber-400">
                <span>TradeIndia Inquiry</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20">Masked Mail</span>
              </div>
              <div className="font-medium text-slate-200 mt-1 truncate">Car Washing Lift 4T</div>
              <div className="text-[11px] text-slate-500 truncate">Kumarsubodh82011 (Patna)</div>
            </button>

            <button
              onClick={() => loadSample('tradeindia_scissor_lift')}
              className={`p-3 rounded-xl text-left border transition-all text-xs ${selectedSampleKey === 'tradeindia_scissor_lift'
                  ? 'bg-amber-600/20 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
            >
              <div className="font-bold flex items-center justify-between text-amber-400">
                <span>TradeIndia Inquiry</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20">WhatsApp Only</span>
              </div>
              <div className="font-medium text-slate-200 mt-1 truncate">Scissor Lift On Hire</div>
              <div className="text-[11px] text-slate-500 truncate">New Buyer (Pune, MH)</div>
            </button>
          </div>
        </div>
      </div>

      {/* Ingestion Success Alert */}
      {ingestionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-sm text-white">Lead Successfully Ingested into Aguatech CRM!</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Lead ID: <span className="font-mono text-emerald-300">{ingestionSuccess.leadId}</span> |
                WhatsApp: <span className="font-bold text-emerald-400">{ingestionSuccess.whatsAppResult?.status || 'DISPATCHED'}</span> |
                Email: <span className="font-bold text-blue-400">{ingestionSuccess.emailResult?.status || 'SENT'}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onNavigateToLeads}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0"
          >
            <span>View in CRM Kanban</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Two-Column Studio: Left = Raw Email Ingestion / Right = Parsed Intelligence & Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Raw Email Payload */}
        <div className="lg:col-span-6 space-y-4">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-sm text-white">Raw Lead Email Ingestion</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Gmail Webhook / IMAP Stream</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Email Subject Line:</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    handleLiveParse(e.target.value, body, fromHeader);
                  }}
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Buyer Details for Material Handling Electric Stacker"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">From / Sender Header:</label>
                <input
                  type="text"
                  value={fromHeader}
                  onChange={(e) => {
                    setFromHeader(e.target.value);
                    handleLiveParse(subject, body, e.target.value);
                  }}
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  placeholder="e.g. IndiaMART <buyleads@indiamart.com>"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-400">Raw Email Message Body:</label>
                  <button
                    onClick={() => handleLiveParse()}
                    className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium"
                  >
                    <RefreshCw className={`w-3 h-3 ${isParsing ? 'animate-spin' : ''}`} />
                    <span>Re-parse Regex</span>
                  </button>
                </div>
                <textarea
                  rows={14}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    handleLiveParse(subject, e.target.value, fromHeader);
                  }}
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-blue-500 leading-relaxed"
                  placeholder="Paste raw incoming email body from Gmail here..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Smart Parsed Lead Card & Auto-Reply Dispatcher */}
        <div className="lg:col-span-6 space-y-6">
          {parsedResult ? (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              {/* Parsed Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${parsedResult.source === 'INDIAMART'
                        ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      }`}>
                      {parsedResult.source} LEAD
                    </span>
                    <span className="text-xs text-slate-400">Auto-Extracted Fields</span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1.5">{parsedResult.productName}</h3>
                  <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>Qty: <strong className="text-slate-200">{parsedResult.quantity || '1 Unit'}</strong></span>
                    {parsedResult.probableValue && (
                      <>
                        <span>•</span>
                        <span>Budget: <strong className="text-emerald-400">{parsedResult.probableValue}</strong></span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-500 font-mono">Routing Channel</div>
                  <div className="text-xs font-bold text-emerald-400 mt-0.5">
                    {parsedResult.isMaskedEmail ? 'WhatsApp Priority' : 'Email + WhatsApp'}
                  </div>
                </div>
              </div>

              {/* Masked Email Notice Warning if TradeIndia */}
              {parsedResult.isMaskedEmail && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-300">
                    <strong className="font-semibold">TradeIndia Masked Email Detected: </strong>
                    TradeIndia sets <code className="bg-amber-950/60 px-1 py-0.5 rounded text-amber-200 font-mono">noreply@noreply.tradeindia.com</code>.
                    Standard Gmail auto-replies fail here. <strong>Our engine automatically detects this and shifts 100% outreach priority to WhatsApp at {parsedResult.phone}!</strong>
                  </div>
                </div>
              )}

              {/* Buyer Contact Details Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-500 block text-[11px]">Buyer / Company:</span>
                  <div className="font-bold text-white mt-0.5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">{parsedResult.buyerName}</span>
                  </div>
                  {parsedResult.companyName && (
                    <div className="text-slate-400 text-[11px] truncate mt-0.5">{parsedResult.companyName}</div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-500 block text-[11px]">Phone / WhatsApp:</span>
                  <div className="font-bold text-emerald-400 mt-0.5 flex items-center gap-1.5 font-mono">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{parsedResult.phone || 'Not provided'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-500 block text-[11px]">Direct Buyer Email:</span>
                  <div className={`font-bold mt-0.5 flex items-center gap-1.5 truncate font-mono ${parsedResult.email ? 'text-blue-400' : 'text-slate-500'
                    }`}>
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{parsedResult.email || (parsedResult.isMaskedEmail ? '[Masked by Portal]' : 'None')}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-500 block text-[11px]">Location / Destination:</span>
                  <div className="font-bold text-white mt-0.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>{parsedResult.city || 'Pune'}, {parsedResult.state || 'MH'}</span>
                  </div>
                </div>
              </div>

              {/* Technical Specs Breakdown */}
              {Object.keys(parsedResult.rawDetails).length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Extracted Equipment Specifications:
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(parsedResult.rawDetails).map(([k, v]) => (
                      <div key={k} className="p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 flex justify-between">
                        <span className="text-slate-400">{k}:</span>
                        <span className="font-medium text-slate-200">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Auto-Outreach Preview Tabs */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Instant Outbound Preview:
                  </span>
                  <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                    <button
                      onClick={() => setActivePreviewTab('whatsapp')}
                      className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 font-medium ${activePreviewTab === 'whatsapp' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>WhatsApp Message</span>
                    </button>
                    <button
                      onClick={() => setActivePreviewTab('email')}
                      className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 font-medium ${activePreviewTab === 'email' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      <Mail className="w-3 h-3" />
                      <span>Branded Email</span>
                    </button>
                  </div>
                </div>

                {activePreviewTab === 'whatsapp' ? (
                  <div className="p-4 rounded-xl bg-[#0b141a] border border-emerald-900/30 text-xs text-slate-200 font-sans space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-emerald-950/60 pb-2 text-[11px] text-emerald-400 font-mono">
                      <span>Dispatch Target: {parsedResult.phone || '+91-XXXXXXXXXX'}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 font-bold">
                        Sub-60s Delivery • Rep: {firstResponseResult?.assignedRep?.name || 'Assigned Sales Rep'}
                      </span>
                    </div>
                    <div className="bg-[#1f2c34] text-[#e9edef] rounded-xl p-4 shadow whitespace-pre-wrap font-sans leading-relaxed border-l-4 border-emerald-500 text-xs">
                      {firstResponseResult?.whatsAppText || (
                        `*AGUATECH ENGINEERS PVT. LTD.*
_Authorized Dealer: DINGLI (Access Platforms) | Authorized Distributor: STAKON (Stackers & BOPT)_
ISO 9001:2015 Certified | 125% Load Tested (Wagholi, Pune)

Dear *${parsedResult.buyerName || 'Valued Client'}*${parsedResult.companyName ? ` (${parsedResult.companyName})` : ''},

Greetings from Aguatech Engineers Pvt. Ltd.!
This is *${firstResponseResult?.assignedRep?.name || 'Assigned Sales Engineer'}* following up on your inquiry on *${parsedResult.source || 'IndiaMART'}* for *${parsedResult.productName}*.

In addition to our custom in-house MHE manufacturing, we are the Authorized Dealer for *DINGLI* (Brand New 2026 Scissor & Boom Lifts up to 40m) and *STAKON* (Full Electric Walkie & Stand-on Stackers, BOPT).

🌐 *View Product Range & Photos:*
• TradeIndia: https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/
• IndiaMART: https://www.indiamart.com/aguatechengineers/
• PDF Catalog: https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf

📋 *To provide you with an exact Proforma Quotation & CAD Drawing, please reply with:*
1️⃣ Target load carrying / lifting capacity (e.g. 500 Kg, 1 Ton, 2 Ton)
2️⃣ Platform or fork dimensions required (Width x Length)
3️⃣ Maximum lifting / travel height required and site PIN Code

📞 *Direct Mobile / WhatsApp:* ${firstResponseResult?.assignedRep?.phone || '+91-7030914657'}
✉️ *Email:* ${firstResponseResult?.assignedRep?.email || 'marketing@aguatech.in'}
🌐 *Website:* https://www.aguatech.in`
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-950 border border-blue-900/30 text-xs text-slate-300 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-2.5 text-[11px] gap-2 font-mono">
                      <div className="text-blue-400">
                        <span>
                          From: <strong>"{firstResponseResult?.assignedRep?.name || 'Assigned Sales Rep'} | Aguatech Engineers" &lt;info@aguatech.in&gt;</strong>
                        </span>
                        <span className="text-slate-400 ml-2 font-semibold text-emerald-400">
                          (CC: marketing@aguatech.in{firstResponseResult?.assignedRep?.email && firstResponseResult.assignedRep.email !== 'marketing@aguatech.in' ? `, ${firstResponseResult.assignedRep.email}` : ''}, info@aguatech.in)
                        </span>
                      </div>
                      <div className="text-slate-300">
                        <span>To: <strong className="text-white">{parsedResult.email || (parsedResult.isMaskedEmail ? '[Masked by Portal Relay]' : 'Pending Direct Email')}</strong></span>
                      </div>
                    </div>
                    <div className="font-semibold text-white text-xs bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400 font-mono text-[11px]">Subject: </span>
                      {firstResponseResult?.emailSubject || `Re: Technical Requirement & Range Suitability for ${parsedResult.productName} — Aguatech Engineers (Pune)`}
                    </div>
                    {firstResponseResult?.emailHtml ? (
                      <div
                        className="rounded-xl overflow-x-auto max-h-[500px] border border-slate-800 bg-slate-950 p-2 shadow-inner"
                        dangerouslySetInnerHTML={{ __html: firstResponseResult.emailHtml }}
                      />
                    ) : (
                      <div className="p-5 rounded-xl bg-white text-slate-900 space-y-4 border border-slate-300">
                        <div className="border-b pb-3">
                          <h4 className="text-base font-bold text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h4>
                          <p className="text-xs text-slate-600 font-medium mt-0.5">
                            Authorized Dealer: <strong>DINGLI</strong> (Access Work Platforms) &bull; Authorized Distributor: <strong>STAKON</strong> (Stackers & BOPT)
                          </p>
                          <div className="mt-2 text-[10px] text-blue-700 font-semibold">
                            ISO 9001:2015 Certified &bull; 125% Proof Load Tested &bull; Wagholi Works, Pune
                          </div>
                        </div>
                        <p className="text-xs text-slate-800">Dear <strong>{parsedResult.buyerName || 'Valued Customer'}</strong>,</p>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>! This is <strong>{firstResponseResult?.assignedRep?.name || 'Assigned Sales Engineer'}</strong> following up on your inquiry for <strong>"{parsedResult.productName}"</strong>. In addition to our custom in-house MHE manufacturing, we are the Authorized Dealer for <strong>DINGLI</strong> and Authorized Distributor for <strong>STAKON</strong>.
                        </p>
                        <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900">
                          <strong>Technical Questionnaire:</strong> Please confirm payload capacity, platform footprint, and lift height for formal proforma quotation.
                        </div>
                        <div className="border-t pt-3 text-xs text-slate-700 space-y-1">
                          <p className="text-slate-600 text-xs mb-1">Thanks & Best Regards,</p>
                          <p className="font-bold text-sm text-slate-900">{firstResponseResult?.assignedRep?.name || 'Assigned Sales Engineer'} &bull; {firstResponseResult?.assignedRep?.designation || 'Sales Engineer'}</p>
                          <p className="font-bold text-xs text-blue-700">AGUATECH ENGINEERS PVT. LTD.</p>
                          <p className="text-xs text-slate-800">
                            Direct Mobile / WhatsApp: <strong>{firstResponseResult?.assignedRep?.phone || '+91-7030914657'}</strong>
                          </p>
                          <p className="text-xs text-slate-800">
                            Email: <a href={`mailto:${firstResponseResult?.assignedRep?.email || 'marketing@aguatech.in'}`} className="text-blue-600 underline font-semibold">{firstResponseResult?.assignedRep?.email || 'marketing@aguatech.in'}</a>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Website: <a href="https://www.aguatech.in" target="_blank" rel="noreferrer" className="text-blue-600 underline font-semibold">www.aguatech.in</a>
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-12 text-center text-slate-500 space-y-3">
              <Sparkles className="w-8 h-8 mx-auto text-slate-600 animate-pulse" />
              <p className="text-sm font-medium">Select a sample template or paste an email to inspect live regex parsing.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Ingested Leads Table */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-white">Live Ingested Leads Stream</h3>
            <p className="text-xs text-slate-400">Real-time leads captured from Gmail & Marketplace API</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search buyer, company, phone..."
                value={inboundSearchTerm}
                onChange={(e) => setInboundSearchTerm(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
              {inboundSearchTerm && (
                <button onClick={() => setInboundSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <button
              onClick={onNavigateToLeads}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 shrink-0"
            >
              <span>Open CRM Pipeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1160px] table-fixed">
            <colgroup>
              <col style={{ width: '120px' }} />
              <col style={{ width: '220px' }} />
              <col style={{ width: '240px' }} />
              <col style={{ width: '180px' }} />
              <col style={{ width: '140px' }} />
              <col style={{ width: '140px' }} />
              <col style={{ width: '120px' }} />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Buyer / Company</th>
                <th className="py-3 px-4">Equipment Inquired</th>
                <th className="py-3 px-4">Contact Details</th>
                <th className="py-3 px-4">WhatsApp Status</th>
                <th className="py-3 px-4">Email Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recentLeads
                .filter((lead) => {
                  if (!inboundSearchTerm.trim()) return true;
                  const term = inboundSearchTerm.toLowerCase();
                  return (
                    lead.buyerName?.toLowerCase().includes(term) ||
                    lead.companyName?.toLowerCase().includes(term) ||
                    lead.productName?.toLowerCase().includes(term) ||
                    lead.phone?.toLowerCase().includes(term) ||
                    lead.email?.toLowerCase().includes(term) ||
                    lead.city?.toLowerCase().includes(term) ||
                    lead.source?.toLowerCase().includes(term)
                  );
                })
                .map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${lead.source === 'INDIAMART'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                        {lead.source}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{lead.buyerName}</div>
                      {lead.companyName && <div className="text-[11px] text-slate-400">{lead.companyName}</div>}
                      <div className="text-[10px] text-slate-500">{lead.city || 'Pune'}, {lead.state || 'MH'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200">{lead.productName}</div>
                      <div className="text-[11px] text-slate-400">{lead.quantity || '1 Unit'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div className="text-emerald-400 font-semibold">{lead.phone || 'No phone'}</div>
                      <div className="text-slate-400 truncate max-w-[150px]">{lead.email || (lead.isMaskedEmail ? '[Masked]' : 'No email')}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 w-max">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{lead.autoReplyWhatsAppStatus || 'SENT'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {lead.autoReplyEmailStatus === 'SKIPPED_MASKED' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Masked (Bypassed)
                        </span>
                      ) : lead.autoReplyEmailStatus === 'BOUNCED' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1 w-max" title="Mail Delivery Subsystem reported delivery problem">
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span>Bounced</span>
                        </span>
                      ) : lead.autoReplyEmailStatus === 'INVALID' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1 w-max" title="Pre-Flight check failed (no MX records or invalid address)">
                          <AlertTriangle className="w-3 h-3 text-amber-400" />
                          <span>Invalid Email</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1 w-max">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{lead.autoReplyEmailStatus || 'SENT'}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={onNavigateToLeads}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium"
                      >
                        Open Lead
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TradeIndia API Settings Modal */}
      {showTiConfigModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Key className="w-5 h-5 text-amber-400" />
                TradeIndia Seller API Settings
              </div>
              <button onClick={() => setShowTiConfigModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Enter your TradeIndia Seller portal credentials to enable live BuyLead and backdated inquiry fetching directly into FlowERP.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">User ID</label>
                <input
                  type="text"
                  value={editUserId}
                  onChange={(e) => setEditUserId(e.target.value)}
                  placeholder="e.g. aguatech_pune"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Profile ID</label>
                <input
                  type="text"
                  value={editProfileId}
                  onChange={(e) => setEditProfileId(e.target.value)}
                  placeholder="e.g. 98223017"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">API Key / Auth Token</label>
                <input
                  type="password"
                  value={editApiKey}
                  onChange={(e) => setEditApiKey(e.target.value)}
                  placeholder="Paste TradeIndia Inquiries API Key"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Find this under TradeIndia Seller Dashboard &gt; Inquiries API &gt; Key Generator.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <span className="text-slate-300 font-medium">Auto-dispatch WhatsApp & Email on fetch</span>
                <input
                  type="checkbox"
                  checked={editAutoOutreach}
                  onChange={(e) => setEditAutoOutreach(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowTiConfigModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTiConfig}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-600/30"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TradeIndia Bulk CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <UploadCloud className="w-5 h-5 text-amber-400" />
                Bulk Import TradeIndia Inquiries (CSV / Excel)
              </div>
              <button onClick={() => setShowCsvModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Exported your historical inquiries or BuyLeads from TradeIndia portal? Paste the CSV contents below to import all backdated leads in bulk with automatic de-duplication.
            </p>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="text-slate-300 font-semibold">CSV Content (Header + Rows)</label>
                <button
                  type="button"
                  onClick={() => setCsvText(
                    `Sender Name,Sender Co,Mobile,Email,City,Product Name,Message\n` +
                    `Rajesh Gaikwad,Gaikwad Engineering Works,+919822456789,noreply@tradeindia.com,Pune,Electric Stacker 2 Ton,Need heavy duty stacker with 3.5m lift\n` +
                    `Sanjay Mahajan,Mahajan Cold Storage,+919890123450,noreply@tradeindia.com,Nashik,Hydraulic Scissor Lift Table,Need 1.5 ton scissor table for unloading dock`
                  )}
                  className="text-[11px] text-amber-400 hover:underline"
                >
                  Paste Sample TradeIndia CSV
                </button>
              </div>

              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste CSV rows here..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs"
              />
            </div>

            {csvResult && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 flex items-center justify-between font-mono">
                <span>Imported: {csvResult.imported}</span>
                <span className="text-slate-400">Skipped (Duplicates): {csvResult.skipped}</span>
                <span>Total Processed: {csvResult.totalRows}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setShowCsvModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
              <button
                onClick={handleImportCsv}
                disabled={csvImporting || !csvText.trim()}
                className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 text-white rounded-lg text-xs font-bold disabled:opacity-50"
              >
                {csvImporting ? 'Importing...' : 'Start Bulk Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IndiaMART API Settings Modal */}
      {showImConfigModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-blue-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Database className="w-5 h-5 text-blue-400" />
                IndiaMART CRM API Settings
              </div>
              <button onClick={() => setShowImConfigModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Registered Seller Mobile Number</label>
                <input
                  type="text"
                  value={editImMobile}
                  onChange={(e) => setEditImMobile(e.target.value)}
                  placeholder="e.g. 7030914657"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  The primary 10-digit mobile number linked to your Aguatech IndiaMART seller account.
                </span>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">GLUSR Mobile CRM Key</label>
                <input
                  type="password"
                  value={editImKey}
                  onChange={(e) => setEditImKey(e.target.value)}
                  placeholder="Enter or paste IndiaMART CRM Key"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Obtain from IndiaMART Seller Panel &gt; Settings &gt; CRM Integration &gt; Generate Key.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <span className="text-slate-300 font-medium">Auto-dispatch WhatsApp & Email on fetch</span>
                <input
                  type="checkbox"
                  checked={editImAutoOutreach}
                  onChange={(e) => setEditImAutoOutreach(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowImConfigModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveImConfig}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-600/30"
              >
                Save IndiaMART Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Aguatech Mailbox Configuration Modal (info@aguatech.in) */}
      {showMailboxModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-cyan-500/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Inbox className="w-5 h-5 text-cyan-400" />
                Configure Mailbox Credentials
              </div>
              <button onClick={() => setShowMailboxModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {/* Provider Presets */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMailProvider('gmail');
                  setMailHost('imap.gmail.com');
                  setMailPort(993);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${mailProvider === 'gmail'
                    ? 'bg-blue-600/20 border-blue-500 text-white font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
              >
                <div className="text-xs text-blue-400">Google Workspace / Gmail</div>
                <div className="text-[10px] text-slate-400">imap.gmail.com:993</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMailProvider('cpanel');
                  setMailHost('mail.aguatech.in');
                  setMailPort(993);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${mailProvider === 'cpanel'
                    ? 'bg-cyan-600/20 border-cyan-500 text-white font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
              >
                <div className="text-xs text-cyan-400">cPanel / Custom Mail</div>
                <div className="text-[10px] text-slate-400">mail.aguatech.in:993</div>
              </button>
            </div>

            {/* Instruction Notice */}
            <div className="p-3 bg-blue-950/40 border border-blue-500/20 rounded-xl text-[11px] text-blue-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-blue-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>How to authenticate info@aguatech.in:</span>
              </div>
              <p className="leading-relaxed">
                • <strong>Google Account:</strong> Go to <a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer" className="underline text-blue-300">Google Account &gt; Security</a> &gt; 2-Step Verification &gt; App Passwords. Generate a 16-character password and paste below.
              </p>
              <p className="leading-relaxed">
                • <strong>Private / cPanel Mail:</strong> Select cPanel above and enter your standard email password.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Email Address</label>
                <input
                  type="email"
                  value={mailUser}
                  onChange={(e) => setMailUser(e.target.value)}
                  placeholder="info@aguatech.in"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  {mailProvider === 'gmail' ? 'Google 16-character App Password' : 'Email Password'}
                </label>
                <input
                  type="password"
                  value={mailPass}
                  onChange={(e) => setMailPass(e.target.value)}
                  placeholder="Paste 16-character App Password or Mail Password"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">IMAP Host</label>
                  <input
                    type="text"
                    value={mailHost}
                    onChange={(e) => setMailHost(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Port (SSL)</label>
                  <input
                    type="number"
                    value={mailPort}
                    onChange={(e) => setMailPort(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowMailboxModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMailboxConfig}
                disabled={isSavingMailbox || !mailUser}
                className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 text-white rounded-lg text-xs font-bold disabled:opacity-50 flex items-center gap-1.5"
              >
                {isSavingMailbox ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Testing Connection...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Test & Save Connection</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
