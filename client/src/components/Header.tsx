import React from 'react';
import { 
  Zap, 
  Mail, 
  MessageSquare, 
  ShieldCheck, 
  Bell, 
  Radio, 
  Activity,
  Layers
} from 'lucide-react';

interface HeaderProps {
  stats: {
    totalLeads: number;
    responseRate: number;
    activeWorkOrders: number;
    amcsExpiring: number;
  };
  wsConnected: boolean;
}

export const Header: React.FC<HeaderProps> = ({ stats, wsConnected }) => {
  return (
    <header className="h-16 border-b border-blue-900/50 bg-[#0a1b38]/95 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40 shadow-sm shadow-blue-950/40">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20 font-black text-white text-lg tracking-wider">
            AG
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base tracking-tight text-white">AGUATECH FlowERP</h1>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Enterprise Hub
              </span>
            </div>
            <p className="text-xs text-slate-400">Industrial Automation, Omnichannel CRM & Inbuilt ERP</p>
          </div>
        </div>

        {/* Live Engine Status Badges */}
        <div className="hidden lg:flex items-center gap-3 ml-6 pl-6 border-l border-blue-900/60">
          <div className="flex items-center gap-2 text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
            <span className="font-medium">Gmail Watch: ACTIVE</span>
          </div>

          <div className="flex items-center gap-2 text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-medium">WhatsApp Engine: READY</span>
          </div>

          <div className="flex items-center gap-2 text-xs px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
            <Zap className="w-3.5 h-3.5 text-orange-400" />
            <span className="font-medium">Sub-60s Ingestion: AUTO</span>
          </div>
        </div>
      </div>

      {/* KPI Ticker & Notifications */}
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-4 bg-[#0e2347]/90 border border-blue-800/60 rounded-xl px-4 py-1.5 text-xs shadow-inner shadow-blue-950/30">
          <div>
            <span className="text-slate-400">Total Leads: </span>
            <span className="font-bold text-white ml-1">{stats.totalLeads}</span>
          </div>
          <div className="h-4 w-px bg-blue-800/60" />
          <div>
            <span className="text-slate-400">Speed-to-Lead: </span>
            <span className="font-bold text-emerald-400 ml-1">&lt; 60s ({stats.responseRate}%)</span>
          </div>
          <div className="h-4 w-px bg-blue-800/60" />
          <div>
            <span className="text-slate-400">Shop Floor: </span>
            <span className="font-bold text-cyan-400 ml-1">{stats.activeWorkOrders} Active</span>
          </div>
          {stats.amcsExpiring > 0 && (
            <>
              <div className="h-4 w-px bg-blue-800/60" />
              <div className="text-amber-400 flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{stats.amcsExpiring} AMC Due</span>
              </div>
            </>
          )}
        </div>

        {/* Real-time indicator */}
        <div className={`w-2.5 h-2.5 rounded-full ${wsConnected ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-rose-500'} animate-pulse`} title={wsConnected ? 'Realtime Engine Connected' : 'Connecting to Engine...'} />
      </div>
    </header>
  );
};
