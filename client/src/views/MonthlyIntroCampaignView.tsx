import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Mail,
  Send,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  Users,
  SlidersHorizontal,
  Eye,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Ban,
  Layers
} from 'lucide-react';

type AttachmentMode = 'NONE' | 'INTRO_LETTER' | 'INTRO_AND_BROCHURE' | 'ALL_4_DOCS';

interface MonthlyIntroTemplate {
  subject: string;
  greeting: string;
  openingParagraph1: string;
  openingParagraph2: string;
  highlightsHeading: string;
  bullet1Title: string;
  bullet1Body: string;
  bullet2Title: string;
  bullet2Body: string;
  bullet3Title: string;
  bullet3Body: string;
  bullet4Title: string;
  bullet4Body: string;
  closingParagraph1: string;
  closingParagraph2: string;
  closingParagraph3: string;
}

interface MonthlyIntroConfig {
  enabled: boolean;
  autoRunDayOfMonth: number;
  batchSize: number;
  dailyLimitPerConnectedRep: number;
  dailyLimitInfoFallback: number;
  attachmentMode: AttachmentMode;
  ccAddress: string;
  template: MonthlyIntroTemplate;
}

interface RepPlan {
  mailboxEmail: string;
  repName: string;
  repDesignation: string;
  repPhone: string;
  repEmail: string;
  isPersonalConnected: boolean;
  dailyLimit: number;
  sentToday: number;
  remainingToday: number;
  eligibleRemainingCount: number;
  totalLeadsCount: number;
  skippedBouncedOrInvalid: number;
  alreadySentThisMonth: number;
  batchCount: number;
  estimatedDays: number;
}

interface FirstTimeTemplateConfig {
  greetingLine: string;
  openingGreeting: string;
  introParagraph: string;
  advisoryHeading: string;
  advisoryBody: string;
  dealershipHeading: string;
  dealershipBullet1: string;
  dealershipBullet2: string;
  dealershipBullet3: string;
  questionnaireIntro: string;
  closingNote: string;
  footerNotice: string;
}

interface SamplePreset {
  key: string;
  label: string;
  productName: string;
  source: string;
  buyerName: string;
  companyName: string;
}

export const MonthlyIntroCampaignView: React.FC = () => {
  const [subTab, setSubTab] = useState<'studio' | 'first_time' | 'batches' | 'settings'>('studio');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);
  const [resendingBatchId, setResendingBatchId] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);

  const [config, setConfig] = useState<MonthlyIntroConfig | null>(null);
  const [defaultTemplate, setDefaultTemplate] = useState<MonthlyIntroTemplate | null>(null);
  const [state, setState] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [repBreakdown, setRepBreakdown] = useState<RepPlan[]>([]);
  const [todayYmd, setTodayYmd] = useState<string>('');

  const [previewRepEmail, setPreviewRepEmail] = useState<string>('');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [testEmail, setTestEmail] = useState<string>('marketing@aguatech.in');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // First-Time Lead Email Studio State
  const [firstTimeTpl, setFirstTimeTpl] = useState<FirstTimeTemplateConfig | null>(null);
  const [defaultFirstTimeTpl, setDefaultFirstTimeTpl] = useState<FirstTimeTemplateConfig | null>(null);
  const [samplePresets, setSamplePresets] = useState<SamplePreset[]>([]);
  const [selectedSampleKey, setSelectedSampleKey] = useState<string>('STACKER');
  const [sampleBuyerName, setSampleBuyerName] = useState<string>('Ramesh Kulkarni');
  const [sampleCompanyName, setSampleCompanyName] = useState<string>('Apex Precision Engineering Pvt. Ltd.');
  const [sampleProductName, setSampleProductName] = useState<string>('Full Electric Stacker 1500 Kg');
  const [sampleSource, setSampleSource] = useState<string>('TradeIndia');
  const [firstTimePreviewSubject, setFirstTimePreviewSubject] = useState<string>('');
  const [firstTimePreviewHtml, setFirstTimePreviewHtml] = useState<string>('');
  const [savingFirstTime, setSavingFirstTime] = useState<boolean>(false);
  const [sendingFirstTimeTest, setSendingFirstTimeTest] = useState<boolean>(false);

  const loadCampaign = useCallback(async (repEmailOverride?: string) => {
    setLoading(true);
    try {
      const targetRep = repEmailOverride !== undefined ? repEmailOverride : previewRepEmail;
      const res = await axios.get('/api/campaigns/monthly-intro', {
        params: targetRep ? { previewRepEmail: targetRep } : undefined
      });
      if (res.data?.ok) {
        setConfig(res.data.config);
        setDefaultTemplate(res.data.defaultTemplate);
        setState(res.data.state);
        setStats(res.data.stats);
        setRepBreakdown(res.data.repBreakdown || []);
        setTodayYmd(res.data.todayYmd || '');
        if (res.data.preview?.html) {
          setPreviewHtml(res.data.preview.html);
        }
        if (!targetRep && res.data.preview?.repEmail) {
          setPreviewRepEmail(res.data.preview.repEmail);
        }
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to load campaign data' });
    } finally {
      setLoading(false);
    }
  }, [previewRepEmail]);

  useEffect(() => {
    loadCampaign('');
    axios.get('/api/campaigns/first-time-template')
      .then((res) => {
        if (res.data?.ok) {
          setFirstTimeTpl(res.data.template);
          setDefaultFirstTimeTpl(res.data.defaultTemplate);
          setSamplePresets(res.data.presets || []);
          setFirstTimePreviewSubject(res.data.preview?.emailSubject || '');
          setFirstTimePreviewHtml(res.data.preview?.emailHtml || '');
        }
      })
      .catch(() => { });
  }, []);

  const refreshFirstTimePreview = async (
    tplOverride: FirstTimeTemplateConfig,
    overrides?: { sampleKey?: string; repEmail?: string; buyerName?: string; companyName?: string; productName?: string; source?: string }
  ) => {
    try {
      const res = await axios.post('/api/campaigns/first-time-template/render-preview', {
        template: tplOverride,
        sampleKey: overrides?.sampleKey ?? selectedSampleKey,
        repEmail: overrides?.repEmail ?? previewRepEmail,
        buyerName: overrides?.buyerName ?? sampleBuyerName,
        companyName: overrides?.companyName ?? sampleCompanyName,
        productName: overrides?.productName ?? sampleProductName,
        source: overrides?.source ?? sampleSource
      });
      if (res.data?.ok) {
        setFirstTimePreviewSubject(res.data.emailSubject || '');
        setFirstTimePreviewHtml(res.data.emailHtml || '');
      }
    } catch { }
  };

  const handleFirstTimeFieldChange = (field: keyof FirstTimeTemplateConfig, value: string) => {
    if (!firstTimeTpl) return;
    const next = { ...firstTimeTpl, [field]: value };
    setFirstTimeTpl(next);
    refreshFirstTimePreview(next);
  };

  const handlePresetChange = (key: string) => {
    setSelectedSampleKey(key);
    const preset = samplePresets.find((p) => p.key === key);
    if (preset && firstTimeTpl) {
      setSampleBuyerName(preset.buyerName);
      setSampleCompanyName(preset.companyName);
      setSampleProductName(preset.productName);
      setSampleSource(preset.source);
      refreshFirstTimePreview(firstTimeTpl, {
        sampleKey: key,
        buyerName: preset.buyerName,
        companyName: preset.companyName,
        productName: preset.productName,
        source: preset.source
      });
    }
  };

  const handleSaveFirstTimeTemplate = async () => {
    if (!firstTimeTpl) return;
    setSavingFirstTime(true);
    setBanner(null);
    try {
      const res = await axios.put('/api/campaigns/first-time-template', { template: firstTimeTpl });
      if (res.data?.ok) {
        setFirstTimeTpl(res.data.template);
        setBanner({ type: 'success', text: '1st-Time Lead Email template saved. All future fresh inquiry auto-replies will use this format.' });
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to save 1st-time template' });
    } finally {
      setSavingFirstTime(false);
    }
  };

  const handleSendFirstTimeTest = async () => {
    if (!firstTimeTpl) return;
    setSendingFirstTimeTest(true);
    setBanner(null);
    try {
      const res = await axios.post('/api/campaigns/first-time-template/send-test', {
        testEmail,
        senderEmail: previewRepEmail,
        template: firstTimeTpl,
        sampleKey: selectedSampleKey,
        buyerName: sampleBuyerName,
        companyName: sampleCompanyName,
        productName: sampleProductName,
        source: sampleSource
      });
      setBanner({ type: 'success', text: res.data?.message || `1st-Time sample email sent to ${testEmail}` });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to send 1st-time sample email' });
    } finally {
      setSendingFirstTimeTest(false);
    }
  };

  const refreshLivePreview = async (nextConfig: MonthlyIntroConfig, repEmail: string) => {
    const rep = repBreakdown.find((r) => r.mailboxEmail === repEmail) || repBreakdown[0];
    try {
      const res = await axios.post('/api/campaigns/monthly-intro/render-preview', {
        template: nextConfig.template,
        attachmentMode: nextConfig.attachmentMode,
        repName: rep?.repName || 'Yogesh Patil',
        repDesignation: rep?.repDesignation || 'Manager Sales and AfterSales',
        repPhone: rep?.repPhone || '7030914656',
        repEmail: rep?.repEmail || 'marketing@aguatech.in',
        isFallbackDesk: !rep?.isPersonalConnected
      });
      if (res.data?.ok && res.data.html) {
        setPreviewHtml(res.data.html);
      }
    } catch { }
  };

  const handleTemplateChange = (field: keyof MonthlyIntroTemplate, value: string) => {
    if (!config) return;
    const nextConfig: MonthlyIntroConfig = {
      ...config,
      template: {
        ...config.template,
        [field]: value
      }
    };
    setConfig(nextConfig);
    refreshLivePreview(nextConfig, previewRepEmail);
  };

  const handleRepPreviewSelect = (repEmail: string) => {
    setPreviewRepEmail(repEmail);
    if (config) {
      refreshLivePreview(config, repEmail);
    }
    if (firstTimeTpl) {
      refreshFirstTimePreview(firstTimeTpl, { repEmail });
    }
  };

  const handleSaveConfig = async () => {
    if (!config) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await axios.put('/api/campaigns/monthly-intro/config', config);
      if (res.data?.ok) {
        setConfig(res.data.config);
        setBanner({ type: 'success', text: 'Email template, batch limits, and monthly schedule saved cleanly.' });
        await loadCampaign(previewRepEmail);
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to save configuration' });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!config) return;
    setSendingTest(true);
    setBanner(null);
    try {
      const res = await axios.post('/api/campaigns/monthly-intro/send-test', {
        testEmail,
        senderEmail: previewRepEmail,
        template: config.template,
        attachmentMode: config.attachmentMode
      });
      setBanner({ type: 'success', text: res.data?.message || `Sample email sent to ${testEmail}` });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to send sample email' });
    } finally {
      setSendingTest(false);
    }
  };

  const handleLaunchDaily = async () => {
    if (!window.confirm(`Queue today's permitted ${config?.batchSize || 40}-Bcc batches across active mailboxes (${config?.dailyLimitPerConnectedRep || 200}/day per connected rep, ${config?.dailyLimitInfoFallback || 300}/day for info@)?`)) {
      return;
    }
    setLaunching(true);
    setBanner(null);
    try {
      const res = await axios.post('/api/campaigns/monthly-intro/launch');
      setBanner({ type: 'success', text: res.data?.message || 'Batches queued successfully.' });
      await loadCampaign(previewRepEmail);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to launch daily batches' });
    } finally {
      setLaunching(false);
    }
  };

  const handleLaunchForRep = async (rep: RepPlan, maxBatches?: number) => {
    const batchDesc = maxBatches === 1
      ? `1 test email (${Math.min(config?.batchSize || 40, rep.eligibleRemainingCount, rep.remainingToday)} BCC leads)`
      : `today's ${rep.remainingToday} daily limit (${Math.min(rep.eligibleRemainingCount, rep.remainingToday)} leads)`;
    if (!window.confirm(`Queue ${batchDesc} ONLY from ${rep.mailboxEmail} (${rep.repName})? Other salespersons will NOT be queued.`)) {
      return;
    }
    setLaunching(true);
    setBanner(null);
    try {
      const res = await axios.post('/api/campaigns/monthly-intro/launch', {
        targetMailboxEmail: rep.mailboxEmail,
        maxBatchesPerRep: maxBatches
      });
      setBanner({ type: res.data?.ok === false ? 'error' : 'success', text: res.data?.message || 'Batch queued successfully.' });
      await loadCampaign(previewRepEmail);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to queue batch' });
    } finally {
      setLaunching(false);
    }
  };

  const handleResendBatch = async (batch: any) => {
    if (!window.confirm(`Resend batch ${batch.id} (${batch.recipientCount} BCC recipients) from ${batch.senderEmail} using the latest fixed email links & template?`)) {
      return;
    }
    setResendingBatchId(batch.id);
    setBanner(null);
    try {
      const res = await axios.post('/api/campaigns/monthly-intro/resend-batch', { batchId: batch.id });
      setBanner({ type: 'success', text: res.data?.message || `Resent batch ${batch.id} cleanly.` });
      await loadCampaign(previewRepEmail);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message || 'Failed to resend batch' });
    } finally {
      setResendingBatchId(null);
    }
  };

  const handleStateAction = async (action: 'PAUSE' | 'RESUME' | 'RESET_CYCLE') => {
    if (action === 'RESET_CYCLE' && !window.confirm('Reset this month’s sent list and batch log? Only do this if you want to start this month’s cycle from scratch.')) {
      return;
    }
    try {
      await axios.post('/api/campaigns/monthly-intro/action', { action });
      setBanner({ type: 'success', text: `Campaign state updated (${action}).` });
      await loadCampaign(previewRepEmail);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.error || err.message });
    }
  };

  if (loading && !config) {
    return (
      <div className="p-8 text-slate-300 flex items-center gap-3">
        <RefreshCw className="w-5 h-5 animate-spin text-sky-400" />
        <span>Loading Monthly Per-Salesperson 40-Bcc Campaign Engine...</span>
      </div>
    );
  }

  const connectedRepsCount = repBreakdown.filter((r) => r.isPersonalConnected).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-900/70 border border-slate-700/60 rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 rounded-xl bg-sky-500/20 border border-sky-500/30 text-sky-400">
              <Mail className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-white">Monthly Per-Salesperson 40-Bcc Intro Engine & Email Studio</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              state?.status === 'RUNNING' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
              state?.status === 'COMPLETED' ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' :
              state?.status === 'PAUSED' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
              'bg-slate-700/60 text-slate-300 border-slate-600'
            }`}>
              Cycle {state?.currentMonthKey} · {state?.status || 'IDLE'}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              config?.enabled
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              {config?.enabled ? `Auto-Schedule ON (Day ${config.autoRunDayOfMonth})` : 'Manual Launch Mode'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Automatically skips BOUNCED, INVALID, FAILED, masked, and duplicate emails · Sends generic {config?.batchSize || 40}-recipient Bcc batches from each assigned salesperson’s own Google Workspace mailbox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => loadCampaign(previewRepEmail)}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {state?.status === 'PAUSED' ? (
            <button
              onClick={() => handleStateAction('RESUME')}
              className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              Resume
            </button>
          ) : (
            <button
              onClick={() => handleStateAction('PAUSE')}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          )}
          <button
            onClick={() => handleStateAction('RESET_CYCLE')}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-600/40 text-slate-300 hover:text-rose-200 text-xs font-medium flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Month
          </button>
          <button
            onClick={handleLaunchDaily}
            disabled={launching || (stats?.eligibleRemainingThisMonth || 0) === 0}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-900/30"
          >
            <Send className="w-3.5 h-3.5" />
            {launching ? 'Queuing Batches...' : "Run Today's 40-Bcc Batches"}
          </button>
        </div>
      </div>

      {banner && (
        <div className={`p-3.5 rounded-xl border text-sm flex items-center justify-between ${
          banner.type === 'success'
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
            : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
        }`}>
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
            <span>{banner.text}</span>
          </div>
          <button onClick={() => setBanner(null)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-700/60 rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Eligible Remaining This Month</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1">{(stats?.eligibleRemainingThisMonth || 0).toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {stats?.totalBatchesRemaining || 0} batches of {config?.batchSize || 40} Bcc remaining
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-700/60 rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Bounced / Invalid Skipped</span>
            <Ban className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-300 mt-1">{(stats?.skippedBouncedOrInvalid || 0).toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Auto-excluded from monthly intro blasts
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-700/60 rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Already Sent This Month</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-300 mt-1">{(stats?.alreadySentThisMonth || 0).toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Out of {(stats?.uniqueValidEmails || 0).toLocaleString('en-IN')} unique valid leads
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-700/60 rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Licensed Mailboxes Active</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1">{connectedRepsCount} Rep + 1 Fallback</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Limits: {config?.dailyLimitPerConnectedRep || 200}/day rep · {config?.dailyLimitInfoFallback || 300}/day info@
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setSubTab('studio')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
            subTab === 'studio'
              ? 'bg-sky-600 text-white shadow-md shadow-sky-900/40'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
          }`}
        >
          <Eye className="w-4 h-4" />
          Monthly Intro Email Studio (40-Bcc)
        </button>
        <button
          onClick={() => setSubTab('first_time')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
            subTab === 'first_time'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          1st-Time Lead Email Studio (≤90d Auto)
        </button>
        <button
          onClick={() => setSubTab('batches')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
            subTab === 'batches'
              ? 'bg-sky-600 text-white shadow-md shadow-sky-900/40'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
          }`}
        >
          <Layers className="w-4 h-4" />
          Salesperson 40-Bcc Batch Plan & Logs ({repBreakdown.length})
        </button>
        <button
          onClick={() => setSubTab('settings')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
            subTab === 'settings'
              ? 'bg-sky-600 text-white shadow-md shadow-sky-900/40'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Daily Caps & Monthly Auto-Schedule
        </button>
      </div>

      {/* TAB 1: EMAIL SAMPLE STUDIO */}
      {subTab === 'studio' && config && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Editable Content + Sample Send */}
          <div className="xl:col-span-5 space-y-4 bg-slate-900/70 border border-slate-700/60 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-400" />
                Edit Monthly Intro Email Content
              </h2>
              {defaultTemplate && (
                <button
                  onClick={() => {
                    const resetCfg = { ...config, template: { ...defaultTemplate } };
                    setConfig(resetCfg);
                    refreshLivePreview(resetCfg, previewRepEmail);
                  }}
                  className="text-[11px] text-slate-400 hover:text-sky-300 underline"
                >
                  Reset Default Copy
                </button>
              )}
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Preview / Test Sender Mailbox</label>
              <select
                value={previewRepEmail}
                onChange={(e) => handleRepPreviewSelect(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                {repBreakdown.map((r) => (
                  <option key={r.mailboxEmail} value={r.mailboxEmail}>
                    {r.repName} ({r.mailboxEmail}) {r.isPersonalConnected ? '· Personal SMTP Connected' : '· Central Fallback'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Email Subject Line</label>
              <input
                type="text"
                value={config.template.subject}
                onChange={(e) => handleTemplateChange('subject', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                Generic Bcc Greeting (shared across all 40 Bcc recipients)
              </label>
              <input
                type="text"
                value={config.template.greeting}
                onChange={(e) => handleTemplateChange('greeting', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Opening Paragraph 1</label>
              <textarea
                rows={3}
                value={config.template.openingParagraph1}
                onChange={(e) => handleTemplateChange('openingParagraph1', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Opening Paragraph 2</label>
              <textarea
                rows={2}
                value={config.template.openingParagraph2}
                onChange={(e) => handleTemplateChange('openingParagraph2', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2.5">
              <label className="text-[11px] font-semibold text-emerald-300 block">Product & Dealership Highlights Box</label>
              <input
                type="text"
                value={config.template.highlightsHeading}
                onChange={(e) => handleTemplateChange('highlightsHeading', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
              />
              {([1, 2, 3, 4] as const).map((idx) => {
                const titleKey = `bullet${idx}Title` as keyof MonthlyIntroTemplate;
                const bodyKey = `bullet${idx}Body` as keyof MonthlyIntroTemplate;
                return (
                  <div key={idx} className="bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
                    <input
                      type="text"
                      value={config.template[titleKey]}
                      onChange={(e) => handleTemplateChange(titleKey, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs font-semibold text-emerald-300"
                    />
                    <textarea
                      rows={2}
                      value={config.template[bodyKey]}
                      onChange={(e) => handleTemplateChange(bodyKey, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200"
                    />
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2">
              <label className="text-[11px] font-semibold text-slate-300 block">Closing Paragraphs</label>
              <textarea
                rows={2}
                value={config.template.closingParagraph1}
                onChange={(e) => handleTemplateChange('closingParagraph1', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <textarea
                rows={2}
                value={config.template.closingParagraph2}
                onChange={(e) => handleTemplateChange('closingParagraph2', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                value={config.template.closingParagraph3}
                onChange={(e) => handleTemplateChange('closingParagraph3', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleSaveConfig}
                disabled={saving}
                className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving Template...' : 'Save Template Changes'}
              </button>
            </div>

            {/* Send Test Sample Email */}
            <div className="border-t border-slate-800 pt-4">
              <label className="text-xs font-bold text-amber-300 block mb-1.5">Send Test Sample Email to Your Inbox</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="marketing@aguatech.in"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={handleSendTest}
                  disabled={sendingTest}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingTest ? 'Sending...' : 'Send Sample'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Sends 1 test copy with your selected salesperson signature & attachments so you can verify exact formatting in Gmail.
              </p>
            </div>
          </div>

          {/* Right: Live Full HTML Email Preview */}
          <div className="xl:col-span-7 bg-slate-900/70 border border-slate-700/60 rounded-2xl p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3 px-1">
              <div>
                <h3 className="text-sm font-bold text-white">Live Customer Email Preview</h3>
                <p className="text-[11px] text-slate-400">
                  From: <span className="text-sky-300">{previewRepEmail || 'info@aguatech.in'}</span> · Subject: <span className="text-slate-200">{config.template.subject}</span>
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-[11px] text-slate-300 border border-slate-700">
                Attachments: {config.attachmentMode}
              </span>
            </div>
            <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 bg-slate-100 min-h-[760px]">
              <iframe
                title="Monthly Intro Email Preview"
                srcDoc={previewHtml}
                className="w-full h-full min-h-[760px] border-0 bg-slate-100"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SALESPERSON BATCH PLAN & LOGS */}
      {subTab === 'batches' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-700/60 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">Per-Salesperson Bcc Batch Allocation ({todayYmd})</h2>
                <p className="text-xs text-slate-400">
                  Each connected salesperson uses their own Google Workspace quota ({config?.dailyLimitPerConnectedRep || 200}/day); unassigned or non-licensed reps fall back to info@aguatech.in ({config?.dailyLimitInfoFallback || 300}/day).
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/70 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Salesperson / Desk</th>
                    <th className="px-4 py-3">Sender Mailbox</th>
                    <th className="px-4 py-3">SMTP Mode</th>
                    <th className="px-4 py-3 text-right">Daily Cap</th>
                    <th className="px-4 py-3 text-right">Sent Today</th>
                    <th className="px-4 py-3 text-right">Eligible Remaining</th>
                    <th className="px-4 py-3 text-right">40-Bcc Batches</th>
                    <th className="px-4 py-3 text-right">Bounced Skipped</th>
                    <th className="px-4 py-3 text-right">Est. Days</th>
                    <th className="px-4 py-3 text-right">Actions (Per-Salesperson)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {repBreakdown.map((rep) => (
                    <tr key={rep.mailboxEmail} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-white">{rep.repName}</td>
                      <td className="px-4 py-3 text-sky-300 font-mono">{rep.mailboxEmail}</td>
                      <td className="px-4 py-3">
                        {rep.isPersonalConnected ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                            Personal Workspace SMTP
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px]">
                            Central info@ Fallback
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{rep.dailyLimit}</td>
                      <td className="px-4 py-3 text-right text-amber-300">{rep.sentToday}</td>
                      <td className="px-4 py-3 text-right font-bold text-white">{rep.eligibleRemainingCount.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right text-sky-300 font-semibold">{rep.batchCount}</td>
                      <td className="px-4 py-3 text-right text-rose-300">{rep.skippedBouncedOrInvalid}</td>
                      <td className="px-4 py-3 text-right text-slate-300">{rep.estimatedDays}d</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              handleRepPreviewSelect(rep.mailboxEmail);
                              setSubTab('studio');
                            }}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-sky-600 text-[11px] text-slate-200 hover:text-white"
                          >
                            Preview
                          </button>
                          <button
                            onClick={() => handleLaunchForRep(rep, 1)}
                            disabled={launching || rep.eligibleRemainingCount === 0 || rep.remainingToday <= 0}
                            title={`Queue 1 single ${config?.batchSize || 40}-Bcc test email from ${rep.mailboxEmail}`}
                            className="px-2 py-1 rounded bg-amber-600/25 hover:bg-amber-600 border border-amber-500/40 disabled:opacity-40 text-[11px] font-semibold text-amber-200 hover:text-white whitespace-nowrap"
                          >
                            1 Batch ({Math.min(config?.batchSize || 40, rep.eligibleRemainingCount, rep.remainingToday)})
                          </button>
                          <button
                            onClick={() => handleLaunchForRep(rep)}
                            disabled={launching || rep.eligibleRemainingCount === 0 || rep.remainingToday <= 0}
                            title={`Queue today's remaining daily cap (${rep.remainingToday}) only for ${rep.mailboxEmail}`}
                            className="px-2 py-1 rounded bg-emerald-600/25 hover:bg-emerald-600 border border-emerald-500/40 disabled:opacity-40 text-[11px] font-semibold text-emerald-200 hover:text-white whitespace-nowrap"
                          >
                            Run Today
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Batch Log */}
          <div className="bg-slate-900/70 border border-slate-700/60 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white">Recent 40-Bcc Batch Queue & Delivery Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/70 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Batch ID</th>
                    <th className="px-4 py-3">Sender</th>
                    <th className="px-4 py-3 text-right">Bcc Count</th>
                    <th className="px-4 py-3">Recipients (Click to View All)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(!state?.batches || state.batches.length === 0) ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No batches queued yet for {state?.currentMonthKey}. Click "Run Today's 40-Bcc Batches" when ready.
                      </td>
                    </tr>
                  ) : (
                    state.batches.map((b: any) => {
                      const fullList: string[] = Array.isArray(b.recipients) && b.recipients.length > 0
                        ? b.recipients
                        : (b.sampleRecipients || []);
                      const isExpanded = expandedBatchId === b.id;
                      return (
                      <tr key={b.id} className="hover:bg-slate-800/40 align-top">
                        <td className="px-4 py-2.5 font-mono text-sky-300 whitespace-nowrap">{b.id}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div className="font-semibold text-white">{b.senderName}</div>
                          <div className="text-[11px] text-slate-400">{b.senderEmail}</div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold">{b.recipientCount}</td>
                        <td className="px-4 py-2.5 text-slate-300 text-[11px] max-w-md">
                          {!isExpanded ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate">{(b.sampleRecipients || []).join(', ')}</span>
                              <button
                                onClick={() => setExpandedBatchId(b.id)}
                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-700 text-[10px] text-sky-300 font-semibold whitespace-nowrap"
                              >
                                View All ({fullList.length})
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-sky-300 uppercase">All {fullList.length} BCC Email IDs:</span>
                                <button
                                  onClick={() => setExpandedBatchId(null)}
                                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300"
                                >
                                  Hide
                                </button>
                              </div>
                              <div className="max-h-36 overflow-y-auto bg-slate-950/80 border border-slate-800 rounded-lg p-2 flex flex-wrap gap-1">
                                {fullList.map((em: string, idx: number) => (
                                  <span key={em} className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700/80 font-mono text-[10px] text-slate-200">
                                    {idx + 1}. {em}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            b.status === 'SENT' ? 'bg-emerald-500/20 text-emerald-300' :
                            b.status === 'FAILED' ? 'bg-rose-500/20 text-rose-300' :
                            'bg-amber-500/20 text-amber-300'
                          }`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-400 text-[11px] whitespace-nowrap">
                          {new Date(b.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleResendBatch(b)}
                            disabled={resendingBatchId === b.id}
                            className="px-2.5 py-1 rounded bg-amber-600/25 hover:bg-amber-600 border border-amber-500/40 disabled:opacity-40 text-[11px] font-semibold text-amber-200 hover:text-white"
                          >
                            {resendingBatchId === b.id ? 'Resending...' : 'Resend'}
                          </button>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS & SCHEDULE */}
      {subTab === 'settings' && config && (
        <div className="max-w-3xl bg-slate-900/70 border border-slate-700/60 rounded-2xl p-6 space-y-5">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-400" />
            Batch Rules, Per-Mailbox Daily Caps & Automatic Monthly Trigger
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Recipients per Generic Bcc Email (Max 80, Recommended 40)
              </label>
              <input
                type="number"
                min={10}
                max={80}
                value={config.batchSize}
                onChange={(e) => setConfig({ ...config, batchSize: Number(e.target.value) || 40 })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Daily Cap per Connected Salesperson (Default 200)
              </label>
              <input
                type="number"
                min={40}
                max={1800}
                step={20}
                value={config.dailyLimitPerConnectedRep}
                onChange={(e) => setConfig({ ...config, dailyLimitPerConnectedRep: Number(e.target.value) || 200 })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                = {Math.floor(config.dailyLimitPerConnectedRep / Math.max(1, config.batchSize))} full batches of {config.batchSize} Bcc per rep/day
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Daily Cap for info@aguatech.in Fallback (Default 300)
              </label>
              <input
                type="number"
                min={40}
                max={1800}
                step={20}
                value={config.dailyLimitInfoFallback}
                onChange={(e) => setConfig({ ...config, dailyLimitInfoFallback: Number(e.target.value) || 300 })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Covers unassigned leads & reps without personal App Password
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                PDF Attachment Mode
              </label>
              <select
                value={config.attachmentMode}
                onChange={(e) => {
                  const next = { ...config, attachmentMode: e.target.value as AttachmentMode };
                  setConfig(next);
                  refreshLivePreview(next, previewRepEmail);
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="INTRO_LETTER">Introduction Letter.pdf only (297 KB · Fast & Safe)</option>
                <option value="INTRO_AND_BROCHURE">Intro Letter + AEPL Brochure (2.9 MB)</option>
                <option value="ALL_4_DOCS">All 4 Corporate Docs (Intro + AEPL + Dingli + Stakon)</option>
                <option value="NONE">HTML Download Buttons Only (Lightest · Zero Attachment)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Optional CC Email (leave blank to avoid extra Cc copies)
              </label>
              <input
                type="text"
                value={config.ccAddress}
                onChange={(e) => setConfig({ ...config, ccAddress: e.target.value })}
                placeholder="Optional e.g. marketing@aguatech.in"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Auto-Trigger Day of Every Month (1–28 IST)
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={config.autoRunDayOfMonth}
                onChange={(e) => setConfig({ ...config, autoRunDayOfMonth: Number(e.target.value) || 1 })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 p-4 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
              className="w-4 h-4 accent-emerald-500"
            />
            <div>
              <div className="text-sm font-semibold text-white">Enable Automatic Monthly Trigger</div>
              <div className="text-xs text-slate-400">
                When ON, starting on Day {config.autoRunDayOfMonth} of every month, the server automatically queues each mailbox’s permitted daily batches until all valid non-bounced leads are completed.
              </div>
            </div>
          </label>

          <button
            onClick={handleSaveConfig}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Settings...' : 'Save Settings & Schedule'}
          </button>
        </div>
      )}

      {/* TAB 4: 1ST-TIME LEAD EMAIL SAMPLE STUDIO */}
      {subTab === 'first_time' && firstTimeTpl && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Sample Scenario Picker + Editable 1st-Time Email Sections */}
          <div className="xl:col-span-5 space-y-4 bg-slate-900/70 border border-slate-700/60 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                1st-Time Inquiry Auto-Email Studio (≤ 90 Days)
              </h2>
              {defaultFirstTimeTpl && (
                <button
                  onClick={() => {
                    const reset = { ...defaultFirstTimeTpl };
                    setFirstTimeTpl(reset);
                    refreshFirstTimePreview(reset);
                  }}
                  className="text-[11px] text-slate-400 hover:text-emerald-300 underline"
                >
                  Reset Default Copy
                </button>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300">
              Dynamic tokens: <code className="text-emerald-300">{'{{buyerName}}'}</code>, <code className="text-emerald-300">{'{{companyName}}'}</code>, <code className="text-emerald-300">{'{{productName}}'}</code>, <code className="text-emerald-300">{'{{source}}'}</code>, <code className="text-emerald-300">{'{{repName}}'}</code>, <code className="text-emerald-300">{'{{repDesignation}}'}</code>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Sample Equipment Category</label>
                <select
                  value={selectedSampleKey}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
                >
                  {samplePresets.map((p) => (
                    <option key={p.key} value={p.key}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Assigned Salesperson Preview</label>
                <select
                  value={previewRepEmail}
                  onChange={(e) => handleRepPreviewSelect(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
                >
                  {repBreakdown.map((r) => (
                    <option key={r.mailboxEmail} value={r.mailboxEmail}>
                      {r.repName} ({r.mailboxEmail})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Greeting Line</label>
              <input
                type="text"
                value={firstTimeTpl.greetingLine}
                onChange={(e) => handleFirstTimeFieldChange('greetingLine', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Opening Salutation</label>
              <input
                type="text"
                value={firstTimeTpl.openingGreeting}
                onChange={(e) => handleFirstTimeFieldChange('openingGreeting', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Personal Salesperson Intro Paragraph</label>
              <textarea
                rows={3}
                value={firstTimeTpl.introParagraph}
                onChange={(e) => handleFirstTimeFieldChange('introParagraph', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2">
              <label className="text-[11px] font-semibold text-emerald-300 block">Consultative Technical Review Banner</label>
              <input
                type="text"
                value={firstTimeTpl.advisoryHeading}
                onChange={(e) => handleFirstTimeFieldChange('advisoryHeading', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
              />
              <textarea
                rows={3}
                value={firstTimeTpl.advisoryBody}
                onChange={(e) => handleFirstTimeFieldChange('advisoryBody', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2">
              <input
                type="text"
                value={firstTimeTpl.dealershipHeading}
                onChange={(e) => handleFirstTimeFieldChange('dealershipHeading', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-emerald-300 font-semibold"
              />
              <textarea
                rows={2}
                value={firstTimeTpl.dealershipBullet1}
                onChange={(e) => handleFirstTimeFieldChange('dealershipBullet1', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              />
              <textarea
                rows={2}
                value={firstTimeTpl.dealershipBullet2}
                onChange={(e) => handleFirstTimeFieldChange('dealershipBullet2', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              />
              <textarea
                rows={2}
                value={firstTimeTpl.dealershipBullet3}
                onChange={(e) => handleFirstTimeFieldChange('dealershipBullet3', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              />
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2">
              <label className="text-[11px] font-semibold text-slate-300 block">Technical Questionnaire Intro & Closing Note</label>
              <textarea
                rows={2}
                value={firstTimeTpl.questionnaireIntro}
                onChange={(e) => handleFirstTimeFieldChange('questionnaireIntro', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <textarea
                rows={2}
                value={firstTimeTpl.closingNote}
                onChange={(e) => handleFirstTimeFieldChange('closingNote', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                value={firstTimeTpl.footerNotice}
                onChange={(e) => handleFirstTimeFieldChange('footerNotice', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            <button
              onClick={handleSaveFirstTimeTemplate}
              disabled={savingFirstTime}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {savingFirstTime ? 'Saving 1st-Time Template...' : 'Save Live 1st-Time Email Template'}
            </button>

            <div className="border-t border-slate-800 pt-4">
              <label className="text-xs font-bold text-amber-300 block mb-1.5">Send 1st-Time Email Sample to Your Inbox</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="marketing@aguatech.in"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={handleSendFirstTimeTest}
                  disabled={sendingFirstTimeTest}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingFirstTimeTest ? 'Sending...' : 'Send Sample'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Live 1st-Time Email Preview */}
          <div className="xl:col-span-7 bg-slate-900/70 border border-slate-700/60 rounded-2xl p-4 flex flex-col">
            <div className="mb-3 px-1">
              <h3 className="text-sm font-bold text-white">Live 1st-Time Technical Qualification Email Preview</h3>
              <p className="text-[11px] text-slate-400">
                Sample Lead: <span className="text-emerald-300">{sampleBuyerName} ({sampleCompanyName})</span> · Subject: <span className="text-slate-200">{firstTimePreviewSubject}</span>
              </p>
            </div>
            <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 bg-slate-100 min-h-[760px]">
              <iframe
                title="First-Time Lead Email Preview"
                srcDoc={firstTimePreviewHtml}
                className="w-full h-full min-h-[760px] border-0 bg-slate-100"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

