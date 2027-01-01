import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Zap, 
  Radio, 
  MessageSquare, 
  ShieldCheck, 
  ChevronDown, 
  User as UserIcon,
  Check,
  Users,
  Eye,
  LogOut,
  ArrowLeft,
  Key,
  Smartphone,
  Palette,
  Type,
  Mail,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, THEME_OPTIONS, FONT_SIZE_CONFIG, FontSize } from '../context/ThemeContext';
import { UserRole } from '../types';

interface HeaderProps {
  stats: {
    totalLeads: number;
    responseRate: number;
    activeWorkOrders: number;
    amcsExpiring: number;
  };
  wsConnected: boolean;
  onNavigateToUsers?: () => void;
  onOpenLoginModal?: () => void;
}

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const Header: React.FC<HeaderProps> = ({ stats, wsConnected, onNavigateToUsers, onOpenLoginModal }) => {
  const { currentUser, users, switchUser, isSupervising, isRealAdmin, originalAdminUser, exitSupervision, logout, updateUserPassword } = useAuth();
  const { theme, setTheme, fontSize, setFontSize, increaseFontSize, decreaseFontSize } = useTheme();
  const [showUserDropdown, setShowUserDropdown] = useState<boolean>(false);
  const [showThemeDropdown, setShowThemeDropdown] = useState<boolean>(false);
  const [showFontDropdown, setShowFontDropdown] = useState<boolean>(false);
  const [showChangePwdForm, setShowChangePwdForm] = useState<boolean>(false);
  const [currentPwd, setCurrentPwd] = useState<string>('');
  const [newPwd, setNewPwd] = useState<string>('');
  const [confirmPwd, setConfirmPwd] = useState<string>('');
  const [pwdSaving, setPwdSaving] = useState<boolean>(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [imapLiveStatus, setImapLiveStatus] = useState<{ status?: string; lastPolledAt?: string; lastSuccessfulPollAt?: string; pollingIntervalSeconds?: number; lastError?: string | null; hasPassword?: boolean } | null>(null);
  const [emailConfigStatus, setEmailConfigStatus] = useState<{ 
    liveCustomerEmailsEnabled?: boolean; 
    autoDispatchEnabled?: boolean;
    stats?: {
      sentToday: number;
      quotaLimit: number;
      remainingQuota: number;
      pendingFreshCount: number;
      pendingBacklogCount: number;
    };
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadEngineStatus = async () => {
      try {
        const [imapRes, cfgRes] = await Promise.allSettled([
          axios.get('/api/scraper/imap-status'),
          axios.get('/api/leads/config/auto-dispatch')
        ]);
        if (!mounted) return;
        if (imapRes.status === 'fulfilled' && imapRes.value.data?.status) {
          setImapLiveStatus(imapRes.value.data.status);
        }
        if (cfgRes.status === 'fulfilled' && cfgRes.value.data) {
          setEmailConfigStatus(cfgRes.value.data);
        }
      } catch (e) {}
    };
    loadEngineStatus();
    const timer = setInterval(loadEngineStatus, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const resetPwdForm = () => {
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdFeedback(null);
    setShowChangePwdForm(false);
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!currentPwd.trim()) {
      setPwdFeedback({ type: 'error', text: 'Enter your current password.' });
      return;
    }
    if (newPwd.trim().length < 4) {
      setPwdFeedback({ type: 'error', text: 'New password must be at least 4 characters.' });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    try {
      setPwdSaving(true);
      setPwdFeedback(null);
      const res = await updateUserPassword(currentUser.id, newPwd.trim(), currentPwd.trim());
      if (res.success) {
        setCurrentPwd('');
        setNewPwd('');
        setConfirmPwd('');
        setPwdFeedback({ type: 'success', text: 'Password updated! Use it on your next login.' });
      } else {
        setPwdFeedback({ type: 'error', text: res.error || 'Could not update password.' });
      }
    } finally {
      setPwdSaving(false);
    }
  };

  const getRoleColor = (r?: UserRole) => {
    switch (r) {
      case 'ADMIN': return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      case 'MANAGER': return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'SALES': return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'ACCOUNTS': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'DESIGN': return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'SERVICE': return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
      case 'PRODUCTION': return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
      default: return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    }
  };

  return (
    <>
      {/* Top Supervision / Monitoring Alert Banner */}
      {isSupervising && originalAdminUser && (
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 px-6 py-2 text-white flex items-center justify-between text-xs font-medium shadow-md sticky top-0 z-50 border-b border-orange-400/40">
          <div className="flex items-center gap-2.5">
            <div className="p-1 bg-black/20 rounded-md">
              <Eye className="w-4 h-4 text-amber-200 animate-pulse" />
            </div>
            <div>
              <span className="font-extrabold uppercase tracking-wider bg-black/30 px-2 py-0.5 rounded text-[11px] mr-2 border border-white/20">
                Supervision Watch Mode Active
              </span>
              <span>
                Viewing as <strong>{currentUser?.name}</strong> ({currentUser?.role} — {currentUser?.designation || currentUser?.department})
              </span>
              {currentUser?.phone && (
                <span className="ml-2 text-amber-100 font-mono text-[11px] bg-black/20 px-1.5 py-0.5 rounded">
                  Login ID: {currentUser.phone}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={exitSupervision}
            className="flex items-center gap-1.5 bg-slate-950 hover:bg-black text-amber-200 px-3.5 py-1 rounded-lg border border-amber-400/40 transition font-bold shadow-sm hover:scale-[1.02] active:scale-[0.98]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to {originalAdminUser.name} ({originalAdminUser.role})
          </button>
        </div>
      )}

      <header className="h-16 border-b border-blue-900/50 bg-[#0a1b38]/95 backdrop-blur-md px-3 lg:px-4 flex items-center justify-between gap-2 sticky top-0 z-40 shadow-sm shadow-blue-950/40">
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20 font-black text-white text-base tracking-wider shrink-0">
            AG
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <h1 className="font-bold text-sm tracking-tight text-white">AGUATECH FlowERP</h1>
              <span className="hidden 2xl:inline-block text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Enterprise Hub
              </span>
            </div>
            <p className="hidden 2xl:block text-[11px] text-slate-400 truncate">Industrial Automation, Omnichannel CRM &amp; Inbuilt ERP</p>
          </div>
        </div>

        {/* Live Engine Status Badges */}
        <div className="hidden xl:flex items-center gap-1.5 ml-2 pl-2 border-l border-blue-900/60 shrink-0 whitespace-nowrap">
          {(() => {
            const hasError = imapLiveStatus?.status === 'ERROR';
            const standby = imapLiveStatus?.status === 'STANDBY_NO_CREDENTIALS';
            const pollTimeStr = imapLiveStatus?.lastSuccessfulPollAt
              ? new Date(imapLiveStatus.lastSuccessfulPollAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
              : null;
            return (
              <div
                className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full border whitespace-nowrap ${
                  hasError
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    : standby
                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}
                title={
                  hasError
                    ? `Gmail IMAP Error: ${imapLiveStatus?.lastError}`
                    : pollTimeStr
                    ? `Continuous Gmail Watch (${imapLiveStatus?.pollingIntervalSeconds || 30}s cycle) • Last synced ${pollTimeStr}`
                    : `Continuous Gmail Watch (${imapLiveStatus?.pollingIntervalSeconds || 30}s cycle)`
                }
              >
                <Radio className={`w-3.5 h-3.5 ${hasError || standby ? '' : 'animate-pulse'}`} />
                <span className="font-medium">
                  {hasError
                    ? 'Gmail: RETRY'
                    : standby
                    ? 'Gmail: STANDBY'
                    : `Gmail: LIVE${pollTimeStr ? ` • ${pollTimeStr}` : ''}`}
                </span>
              </div>
            );
          })()}

          <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 whitespace-nowrap">
            <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-medium">WA: READY</span>
          </div>

          <div className="hidden 2xl:flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 whitespace-nowrap">
            <Zap className="w-3.5 h-3.5 text-orange-400" />
            <span className="font-medium">Round-Robin: AUTO</span>
          </div>

          {emailConfigStatus?.liveCustomerEmailsEnabled ? (
            <div
              className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 whitespace-nowrap"
              title={
                emailConfigStatus.autoDispatchEnabled
                  ? `Live Google SMTP & Auto-Dispatch Active. Daily Quota: ${emailConfigStatus.stats?.sentToday ?? 0}/${emailConfigStatus.stats?.quotaLimit ?? 350} sent today (${emailConfigStatus.stats?.remainingQuota ?? 0} remaining). Fresh queue: ${emailConfigStatus.stats?.pendingFreshCount ?? 0} leads.`
                  : 'Live SMTP active (Review-First): Manual & quotation sends deliver real emails; turn ON Auto-Dispatch in B2B CRM for automatic sending.'
              }
            >
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-semibold">
                {emailConfigStatus.autoDispatchEnabled
                  ? `Email: ${emailConfigStatus.stats?.sentToday ?? 0}/${emailConfigStatus.stats?.quotaLimit ?? 350} LIVE`
                  : 'Email: MANUAL'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 whitespace-nowrap" title="Safe Testing Mode: Set ENABLE_LIVE_CUSTOMER_EMAILS=true on server to enable real SMTP sending.">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold">SIMULATION</span>
            </div>
          )}
        </div>
      </div>

      {/* KPI Ticker & Active User Switcher */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden lg:flex items-center gap-2.5 bg-[#0e2347]/90 border border-blue-800/60 rounded-xl px-3 py-1.5 text-xs shadow-inner shadow-blue-950/30 whitespace-nowrap">
          <div>
            <span className="text-slate-400">Leads: </span>
            <span className="font-bold text-white">{stats.totalLeads}</span>
          </div>
          <div className="h-3.5 w-px bg-blue-800/60" />
          <div>
            <span className="text-slate-400">SLA: </span>
            <span className="font-bold text-emerald-400">&lt;60s ({stats.responseRate}%)</span>
          </div>
          <div className="h-3.5 w-px bg-blue-800/60" />
          <div>
            <span className="text-slate-400">Floor: </span>
            <span className="font-bold text-cyan-400">{stats.activeWorkOrders} Active</span>
          </div>
          {stats.amcsExpiring > 0 && (
            <>
              <div className="h-3.5 w-px bg-blue-800/60" />
              <div className="text-amber-400 flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{stats.amcsExpiring} AMC</span>
              </div>
            </>
          )}
        </div>

        {/* Real-time WebSocket connection indicator */}
        <div 
          className={`w-2.5 h-2.5 rounded-full ${wsConnected ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-rose-500'} animate-pulse`} 
          title={wsConnected ? 'Realtime Engine Connected' : 'Connecting to Engine...'} 
        />

        {/* Universal Font Size Controller */}
        <div className="relative">
          <div className="flex items-center bg-[#0e2347] border border-blue-800/70 rounded-xl overflow-hidden shadow-sm">
            <button
              onClick={decreaseFontSize}
              className="px-2 py-1.5 hover:bg-blue-600/30 text-slate-300 hover:text-white text-xs font-bold transition-colors"
              title="Decrease Text Size across Full System (A-)"
            >
              A-
            </button>
            <button
              onClick={() => {
                setShowFontDropdown(!showFontDropdown);
                setShowThemeDropdown(false);
                setShowUserDropdown(false);
              }}
              className="px-2 py-1.5 hover:bg-blue-600/30 text-white text-xs font-bold border-x border-blue-800/60 flex items-center gap-1 transition-colors"
              title={`Adjust Universal Text Size (Currently: ${FONT_SIZE_CONFIG[fontSize]?.label} ${FONT_SIZE_CONFIG[fontSize]?.px})`}
            >
              <Type className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden xl:inline">{FONT_SIZE_CONFIG[fontSize]?.label.split(' ')[0]}</span>
            </button>
            <button
              onClick={increaseFontSize}
              className="px-2 py-1.5 hover:bg-blue-600/30 text-slate-300 hover:text-white text-xs font-bold transition-colors"
              title="Increase Text Size across Full System (A+)"
            >
              A+
            </button>
          </div>

          {showFontDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-700/80 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Universal Text Size</span>
                <span className="text-blue-400">{FONT_SIZE_CONFIG[fontSize]?.scale}</span>
              </div>
              <div className="space-y-1 mt-1">
                {(Object.keys(FONT_SIZE_CONFIG) as FontSize[]).map(sizeKey => {
                  const item = FONT_SIZE_CONFIG[sizeKey];
                  const isSelected = fontSize === sizeKey;
                  return (
                    <button
                      key={sizeKey}
                      onClick={() => {
                        setFontSize(sizeKey);
                        setShowFontDropdown(false);
                      }}
                      className={`w-full p-2 rounded-xl text-left flex items-center justify-between text-xs transition ${
                        isSelected
                          ? 'bg-blue-600/25 text-blue-300 border border-blue-500/40 font-bold'
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Type className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                        <span>{item.label}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">{item.scale}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Enterprise & Banking Background Themes */}
        <div className="relative">
          <button
            onClick={() => {
              setShowThemeDropdown(!showThemeDropdown);
              setShowFontDropdown(false);
              setShowUserDropdown(false);
            }}
            className="flex items-center gap-1.5 bg-[#0e2347] hover:bg-[#132c58] border border-blue-800/70 rounded-xl px-2.5 py-1.5 transition text-xs shadow-sm text-slate-200"
            title="Switch Workspace Background Theme (Official Banking, Fintech & High-Contrast Dark)"
          >
            <Palette className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden xl:inline text-xs font-semibold">
              {THEME_OPTIONS.find(t => t.id === theme)?.name.split(' ')[0]}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showThemeDropdown && (
            <div className="absolute right-0 mt-2 w-84 sm:w-96 max-h-[82vh] overflow-y-auto bg-slate-900 border border-slate-700/80 rounded-2xl p-2.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 scrollbar-thin scrollbar-thumb-slate-700">
              <div className="p-2 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Working Background Themes</span>
                <span className="text-cyan-400 font-mono">{THEME_OPTIONS.length} Themes</span>
              </div>

              {/* Categorized Themes */}
              {(['Official Production (Light)', 'Specialized Financial', 'High-Contrast Dark'] as const).map(category => {
                const groupThemes = THEME_OPTIONS.filter(t => t.category === category);
                if (groupThemes.length === 0) return null;

                return (
                  <div key={category} className="mt-2.5">
                    <div className="px-2 py-1 text-[9px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center justify-between bg-slate-800/40 rounded-lg mb-1">
                      <span>
                        {category === 'Official Production (Light)' && '🏛️ Official Production & Banking (Daytime)'}
                        {category === 'Specialized Financial' && '📈 Financial Trading Terminal'}
                        {category === 'High-Contrast Dark' && '🌌 High-Contrast Dark (Original)'}
                      </span>
                      <span className="text-slate-500 font-normal">({groupThemes.length})</span>
                    </div>

                    <div className="space-y-1">
                      {groupThemes.map(opt => {
                        const isSelected = theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setTheme(opt.id);
                              setShowThemeDropdown(false);
                            }}
                            className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between text-xs transition border ${
                              isSelected
                                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50 font-bold shadow-sm'
                                : 'hover:bg-slate-800/80 text-slate-300 border-transparent'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              {/* Dual-Color Preview Dot (Background circle + Accent center) */}
                              <div
                                className="w-5 h-5 rounded-full border border-white/30 shadow-md shrink-0 mt-0.5 flex items-center justify-center"
                                style={{ backgroundColor: opt.bgPreviewColor }}
                                title={`Workspace: ${opt.bgPreviewColor}`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full shadow-inner"
                                  style={{ backgroundColor: opt.previewColor }}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-semibold text-xs text-white leading-tight">
                                    {opt.name}
                                  </span>
                                  {opt.recommended && (
                                    <span className="text-[9px] font-extrabold px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full tracking-wide">
                                      ★ Recommended
                                    </span>
                                  )}
                                  <span className="text-[9px] font-semibold px-1.5 py-0.2 bg-slate-800 text-slate-400 border border-slate-700/60 rounded">
                                    {opt.badge}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                                  {opt.description}
                                </div>
                              </div>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0 ml-2" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Role & User Switcher / Personal Account Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowUserDropdown(!showUserDropdown);
              setShowThemeDropdown(false);
              setShowFontDropdown(false);
            }}
            className="flex items-center gap-2.5 bg-[#0e2347] hover:bg-[#132c58] border border-blue-800/70 rounded-xl px-3 py-1.5 transition text-xs shadow-sm"
          >
            {currentUser?.avatar && !currentUser.avatar.includes('unsplash') ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-7 h-7 rounded-full object-cover border border-blue-500/30 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600/40 via-slate-800 to-slate-900 border border-blue-500/50 flex items-center justify-center font-bold text-[10px] text-blue-300 shadow-sm shrink-0 uppercase tracking-wider">
                {getInitials(currentUser?.name)}
              </div>
            )}
            <div className="text-left hidden sm:block">
              <div className="font-bold text-white leading-tight flex items-center gap-1.5">
                {currentUser?.name || 'Loading...'}
                <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${getRoleColor(currentUser?.role)}`}>
                  {currentUser?.role || 'USER'}
                </span>
              </div>
              <div className="text-[10px] text-slate-400">{currentUser?.designation || currentUser?.department}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
          </button>

          {/* Dropdown Menu: Admin Live Staff Switcher vs Employee My Account */}
          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700/80 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
              {isRealAdmin ? (
                <>
                  <div className="p-2.5 border-b border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Switch Active Role / User</div>
                      <div className="text-xs font-semibold text-slate-200 mt-0.5">Admin Live Testing & Supervision</div>
                    </div>
                    {onNavigateToUsers && currentUser?.role === 'ADMIN' && (
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          onNavigateToUsers();
                        }}
                        className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition"
                        title="Open User Management Hub"
                      >
                        <Users className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto py-1 divide-y divide-slate-800/40">
                    {users.map((u) => {
                      const isCurrent = currentUser?.id === u.id;
                      return (
                        <button
                          key={u.id}
                          onClick={() => {
                            switchUser(u.id);
                            setShowUserDropdown(false);
                            resetPwdForm();
                          }}
                          className={`w-full text-left p-2.5 rounded-xl transition flex items-center justify-between ${
                            isCurrent ? 'bg-blue-600/20 border border-blue-500/30' : 'hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {u.avatar && !u.avatar.includes('unsplash') ? (
                              <img
                                src={u.avatar}
                                alt={u.name}
                                className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600/30 via-slate-800 to-slate-900 border border-blue-500/40 flex items-center justify-center font-bold text-xs text-blue-300 shadow-sm shrink-0 uppercase tracking-wider">
                                {getInitials(u.name)}
                              </div>
                            )}
                            <div>
                              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                {u.name}
                                <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${getRoleColor(u.role)}`}>
                                  {u.role}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400">{u.designation || u.department}</div>
                              {u.phone && (
                                <div className="text-[10px] text-cyan-400 font-mono mt-0.5 flex items-center gap-1">
                                  <Smartphone className="w-2.5 h-2.5 text-cyan-400" />
                                  <span>Login ID: {u.phone}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          {isCurrent && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {!isSupervising && showChangePwdForm && (
                    <form onSubmit={handleChangeOwnPassword} className="p-2.5 border-t border-slate-800 space-y-2 bg-slate-950/60 rounded-xl my-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Lock className="w-3 h-3 text-cyan-400" />
                        Change My Password
                      </div>
                      {pwdFeedback && (
                        <div className={`text-[10px] p-1.5 rounded-lg border ${
                          pwdFeedback.type === 'success'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}>
                          {pwdFeedback.text}
                        </div>
                      )}
                      <input
                        type="password"
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                        placeholder="Current password"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                      <input
                        type="password"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        placeholder="New password (min 4 chars)"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                      <input
                        type="password"
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={resetPwdForm}
                          className="px-2.5 py-1 text-[10px] text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={pwdSaving}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-bold"
                        >
                          {pwdSaving ? 'Saving...' : 'Update Password'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Footer Controls: Exit Supervision / Switch Account / Sign Out */}
                  <div className="p-2 border-t border-slate-800 space-y-2 text-xs">
                    {isSupervising ? (
                      <button
                        onClick={() => {
                          exitSupervision();
                          setShowUserDropdown(false);
                        }}
                        className="w-full flex items-center justify-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 py-1.5 rounded-xl transition font-semibold"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Exit Supervision
                      </button>
                    ) : (
                      <>
                        <div className="w-full flex items-center justify-between text-slate-400 text-[11px] px-1">
                          <span>{users.length} Active Enterprise Staff</span>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setShowChangePwdForm(!showChangePwdForm);
                                setPwdFeedback(null);
                              }}
                              className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
                            >
                              <Lock className="w-3 h-3" />
                              Password
                            </button>
                            {onOpenLoginModal && (
                              <button
                                onClick={() => {
                                  setShowUserDropdown(false);
                                  onOpenLoginModal();
                                }}
                                className="text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                              >
                                <Key className="w-3 h-3" />
                                Sign In
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setShowUserDropdown(false);
                            resetPwdForm();
                            logout();
                          }}
                          className="w-full flex items-center justify-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 py-1.5 rounded-xl transition font-semibold text-[11px]"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Non-Admin Employee Personal Account View Only (No Account Switcher) */}
                  <div className="p-2.5 border-b border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">My Account</div>
                      <div className="text-xs font-semibold text-slate-200 mt-0.5">Authenticated Staff Session</div>
                    </div>
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  </div>

                  <div className="p-3 space-y-2.5">
                    <div className="flex items-center gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                      {currentUser?.avatar && !currentUser.avatar.includes('unsplash') ? (
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600/30 via-slate-800 to-slate-900 border border-blue-500/40 flex items-center justify-center font-bold text-sm text-blue-300 shadow-sm shrink-0 uppercase tracking-wider">
                          {getInitials(currentUser?.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                          <span className="truncate">{currentUser?.name}</span>
                          <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${getRoleColor(currentUser?.role)}`}>
                            {currentUser?.role}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {currentUser?.designation || currentUser?.department}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 bg-slate-950/50 border border-slate-800/80 rounded-xl p-2.5 text-[11px]">
                      {currentUser?.phone && (
                        <div className="flex items-center gap-2 text-cyan-300 font-mono">
                          <Smartphone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>Login ID: {currentUser.phone}</span>
                        </div>
                      )}
                      {currentUser?.email && (
                        <div className="flex items-center gap-2 text-slate-300 truncate">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{currentUser.email}</span>
                        </div>
                      )}
                    </div>

                    {showChangePwdForm ? (
                      <form onSubmit={handleChangeOwnPassword} className="p-2.5 border border-slate-800 space-y-2 bg-slate-950/70 rounded-xl">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-cyan-400" />
                          Change My Password
                        </div>
                        {pwdFeedback && (
                          <div className={`text-[10px] p-1.5 rounded-lg border ${
                            pwdFeedback.type === 'success'
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                          }`}>
                            {pwdFeedback.text}
                          </div>
                        )}
                        <input
                          type="password"
                          value={currentPwd}
                          onChange={(e) => setCurrentPwd(e.target.value)}
                          placeholder="Current password"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                        <input
                          type="password"
                          value={newPwd}
                          onChange={(e) => setNewPwd(e.target.value)}
                          placeholder="New password (min 4 chars)"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                        <input
                          type="password"
                          value={confirmPwd}
                          onChange={(e) => setConfirmPwd(e.target.value)}
                          placeholder="Confirm new password"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={resetPwdForm}
                            className="px-2.5 py-1 text-[10px] text-slate-400 hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={pwdSaving}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-bold"
                          >
                            {pwdSaving ? 'Saving...' : 'Update Password'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowChangePwdForm(true);
                          setPwdFeedback(null);
                        }}
                        className="w-full flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-1.5 rounded-xl transition font-semibold text-[11px]"
                      >
                        <Key className="w-3.5 h-3.5 text-cyan-400" />
                        Change My Password
                      </button>
                    )}
                  </div>

                  <div className="p-2 border-t border-slate-800">
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        resetPwdForm();
                        logout();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 py-2 rounded-xl transition font-bold text-xs"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  </>
  );
};
