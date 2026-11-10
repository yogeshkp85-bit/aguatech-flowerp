import React from 'react';
import { 
  Zap, 
  Users, 
  MessageSquare,
  Cpu, 
  Boxes, 
  ShieldAlert, 
  GitFork,
  Building2,
  Receipt,
  BarChart3,
  Truck,
  ShieldCheck,
  Landmark,
  Sparkles,
  UserCog,
  Lock,
  Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type ActiveTab = 
  | 'inbound' 
  | 'leads' 
  | 'whatsapp'
  | 'calendar'
  | 'masters' 
  | 'sales' 
  | 'procurement'
  | 'production' 
  | 'quality'
  | 'inventory' 
  | 'warranty' 
  | 'accounting'
  | 'reports' 
  | 'automation'
  | 'users';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  leadCount: number;
  amcDueCount: number;
}

interface NavSection {
  title: string;
  items: {
    id: ActiveTab;
    label: string;
    sublabel: string;
    icon: React.ElementType;
    badge?: string;
    badgeColor?: string;
    highlight?: boolean;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, leadCount, amcDueCount }) => {
  const sections: NavSection[] = [
    {
      title: 'LEAD INGESTION & AI SALES',
      items: [
        {
          id: 'inbound',
          label: 'Lead Ingestion & Portal Sync',
          sublabel: 'IndiaMART & TradeIndia Live',
          icon: Zap,
          badge: 'Live Sync',
          badgeColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20'
        },
        {
          id: 'leads',
          label: 'B2B Sales CRM',
          sublabel: 'Kanban Pipeline & Speed-to-Lead',
          icon: Users,
          badge: leadCount > 0 ? `${leadCount}` : undefined,
          badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
        },
        {
          id: 'whatsapp',
          label: 'WhatsApp AI Desk',
          sublabel: 'Conversational Qualifier & RAG',
          icon: MessageSquare,
          badge: 'Live AI',
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
          highlight: true
        },
        {
          id: 'calendar',
          label: 'Team Schedule & Calendar',
          sublabel: 'Visits, Meetings, AMC & Tasks',
          icon: Calendar,
          badge: 'Outlook Hub',
          badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
        }
      ]
    },
    {
      title: 'SUPPLY CHAIN & MANUFACTURING',
      items: [
        {
          id: 'masters',
          label: 'Master Data Hub',
          sublabel: 'Customers, Vendors, UOM, Terms',
          icon: Building2,
          badge: '11 Masters',
          badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
        },
        {
          id: 'sales',
          label: 'Sales Orders & Invoicing',
          sublabel: 'Quotes, SO, GST Invoices & DC',
          icon: Receipt,
          badge: 'CPQ & GST',
          badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
        },
        {
          id: 'procurement',
          label: 'Procurement (P2P)',
          sublabel: 'Vendor PO, GRN & 3-Way Match',
          icon: Truck,
          badge: 'SAP MM',
          badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        },
        {
          id: 'production',
          label: 'Manufacturing & BOM',
          sublabel: 'PPL / MRP & Job Card Routing',
          icon: Cpu
        },
        {
          id: 'inventory',
          label: 'Inventory & Serial Nos',
          sublabel: 'Stock Levels & Machine S/N',
          icon: Boxes
        }
      ]
    },
    {
      title: 'QUALITY, FINANCE & SERVICE',
      items: [
        {
          id: 'quality',
          label: 'Quality & PDI (QM)',
          sublabel: '125% Load Test & Certificate',
          icon: ShieldCheck,
          badge: 'PDI Cert',
          badgeColor: 'bg-teal-500/10 text-teal-400 border-teal-500/20'
        },
        {
          id: 'warranty',
          label: 'Warranty & AMC Desk',
          sublabel: 'Post-Sales, AMCs & Tickets',
          icon: ShieldAlert,
          badge: amcDueCount > 0 ? `${amcDueCount} Due` : undefined,
          badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
        },
        {
          id: 'accounting',
          label: 'Finance & Accounts',
          sublabel: 'P&L, Vouchers, GST & Gate Pass',
          icon: Landmark,
          badge: 'SAP FICO',
          badgeColor: 'bg-violet-500/10 text-violet-400 border-violet-500/20'
        },
        {
          id: 'reports',
          label: 'MIS & Financial Reports',
          sublabel: 'Sales Funnel, Aging, AMC Forecast',
          icon: BarChart3,
          badge: 'Executive',
          badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
        },
        {
          id: 'automation',
          label: 'Visual Zapier Canvas',
          sublabel: 'Triggers, Parsers & Actions',
          icon: GitFork,
          badge: 'Node Flow',
          badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
        }
      ]
    },
    {
      title: 'ACCESS CONTROL & ENTERPRISE ROLES',
      items: [
        {
          id: 'users',
          label: 'User Management',
          sublabel: '7 Roles & Round-Robin Queue',
          icon: UserCog,
          badge: 'RBAC',
          badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
        }
      ]
    }
  ];

  const { canAccessTab, currentUser } = useAuth();

  return (
    <aside className="w-72 border-r border-blue-900/40 bg-[#09172e] flex flex-col justify-between shrink-0 h-full overflow-hidden select-none">
      <div className="p-3 space-y-4 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700/80 hover:scrollbar-thumb-slate-600 flex-1">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1">
            <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase flex items-center justify-between">
              <span>{section.title}</span>
            </div>

            <div className="space-y-1">
              {section.items.map((item) => {
                // Lead Ingestion & Portal Sync is strictly restricted to Admin users
                if (item.id === 'inbound' && currentUser?.role !== 'ADMIN') {
                  return null;
                }

                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const isAuthorized = canAccessTab(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    className={`w-full text-left py-2 px-2.5 rounded-xl transition-all flex items-center gap-2.5 relative group ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/25 to-blue-500/10 text-white border border-blue-500/40 shadow-lg shadow-blue-500/10'
                        : item.highlight
                        ? 'bg-emerald-950/20 text-emerald-300 hover:bg-emerald-900/30 border border-emerald-500/20'
                        : isAuthorized
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                        : 'text-slate-600 hover:text-slate-400 hover:bg-slate-900/40 border border-transparent opacity-60'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                        : item.highlight
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : isAuthorized
                        ? 'bg-slate-800/80 text-slate-400 group-hover:text-white group-hover:bg-slate-700'
                        : 'bg-slate-900 text-slate-600'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-xs font-semibold truncate ${isActive ? 'text-white' : item.highlight ? 'text-emerald-300 font-bold' : isAuthorized ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.label}
                        </span>
                        {!isAuthorized ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-900 text-slate-500 border border-slate-800 shrink-0 flex items-center gap-0.5" title={`Requires ${item.badge || 'elevated'} authorization`}>
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        ) : item.badge && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${item.badgeColor}`}>
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 truncate">{item.sublabel}</p>
                    </div>

                    {isActive && (
                      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-1 h-4 bg-blue-500 rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Plant Node */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60 shrink-0">
        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
          <div>
            <div className="font-semibold text-slate-300 text-xs">Aguatech Plant</div>
            <div className="text-[10px] text-slate-500">Tier-1 MHE Industrial Hub</div>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded font-mono border border-emerald-500/20">
            Wagholi, Pune
          </span>
        </div>
      </div>
    </aside>
  );
};
