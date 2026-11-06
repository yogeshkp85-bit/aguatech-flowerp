import React, { useState, useEffect } from 'react';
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
  Boxes
} from 'lucide-react';

type ReportTab = 'sales' | 'demand' | 'debtors' | 'amc' | 'production';

export const ReportsHubView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>('demand');

  const [salesFunnel, setSalesFunnel] = useState<any>(null);
  const [demandData, setDemandData] = useState<any>(null);
  const [receivables, setReceivables] = useState<any>(null);
  const [amcForecast, setAmcForecast] = useState<any>(null);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      const [sfRes, demandRes, recRes, amcRes] = await Promise.all([
        axios.get('/api/reports/sales-funnel'),
        axios.get('/api/reports/demand-analytics'),
        axios.get('/api/reports/receivables'),
        axios.get('/api/reports/amc-forecast')
      ]);

      if (sfRes.data) setSalesFunnel(sfRes.data);
      if (demandRes.data) setDemandData(demandRes.data);
      if (recRes.data) setReceivables(recRes.data);
      if (amcRes.data) setAmcForecast(amcRes.data);
    } catch (err) {
      console.error('Failed to fetch report data:', err);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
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
            onClick={() => setActiveTab('demand')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'demand' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Product & Area Demand Intelligence</span>
          </button>

          <button
            onClick={() => setActiveTab('sales')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'sales' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Sales & Leads Funnel</span>
          </button>

          <button
            onClick={() => setActiveTab('debtors')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'debtors' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Debtors Aging (AR)</span>
          </button>

          <button
            onClick={() => setActiveTab('amc')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'amc' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>AMC Cash Flow Forecast</span>
          </button>
        </div>
      </div>

      {/* 1. SALES & LEAD FUNNEL REPORT */}
      {activeTab === 'sales' && salesFunnel && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Inquiries Captured</span>
              <div className="text-2xl font-black text-white">{salesFunnel.totalLeads}</div>
              <div className="text-xs text-blue-400 font-mono">
                {salesFunnel.indiamartCount} IndiaMART • {salesFunnel.tradeindiaCount} TradeIndia
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Proposals Generated</span>
              <div className="text-2xl font-black text-purple-400">{salesFunnel.totalQuotes} Quotes</div>
              <div className="text-xs text-slate-400 font-mono">
                Total Value: ₹{(salesFunnel.totalQuotesValue / 100000).toFixed(2)} Lakhs
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Quotation Win Rate</span>
              <div className="text-2xl font-black text-emerald-400">{salesFunnel.winRate}%</div>
              <div className="text-xs text-emerald-500 font-mono">
                {salesFunnel.acceptedQuotesCount} Accepted Orders
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Confirmed Sales Orders</span>
              <div className="text-2xl font-black text-cyan-400">₹{(salesFunnel.confirmedOrdersValue / 100000).toFixed(2)} L</div>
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
                <div>
                  <div className="flex justify-between mb-1 font-semibold text-slate-300">
                    <span>IndiaMART BuyLeads</span>
                    <span className="font-mono text-blue-400">{salesFunnel.indiamartCount} Leads</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '60%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1 font-semibold text-slate-300">
                    <span>TradeIndia Verified Inquiries</span>
                    <span className="font-mono text-amber-400">{salesFunnel.tradeindiaCount} Leads</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: '30%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1 font-semibold text-slate-300">
                    <span>Direct Website & WhatsApp</span>
                    <span className="font-mono text-emerald-400">{salesFunnel.directCount} Leads</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '10%' }} />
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
      {activeTab === 'demand' && demandData && (
        <div className="space-y-6 animate-fade-in">
          {/* Top KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-5 border border-cyan-500/20 bg-slate-900/60 space-y-1">
              <span className="text-xs text-cyan-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5" /> Total Inquiries Analyzed
              </span>
              <div className="text-2xl font-black text-white">{demandData.totalLeads} Records</div>
              <div className="text-xs text-slate-400 font-mono">
                Historical Marketplace Leads
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-blue-500/20 bg-slate-900/60 space-y-1">
              <span className="text-xs text-blue-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Top Machinery Segment
              </span>
              <div className="text-2xl font-black text-blue-400">
                {Object.entries(demandData.categoryCounts || {})
                  .sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'Scissor Lifts'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Highest Inbound Buying Intent
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-emerald-500/20 bg-slate-900/60 space-y-1">
              <span className="text-xs text-emerald-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Primary Industrial State
              </span>
              <div className="text-2xl font-black text-emerald-400">
                {demandData.topStates?.[0]?.state || 'Maharashtra'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                {demandData.topStates?.[0]?.percentage || 0}% of Total Inquiries
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-purple-500/20 bg-slate-900/60 space-y-1">
              <span className="text-xs text-purple-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> Buyer Portfolio Intent
              </span>
              <div className="text-2xl font-black text-purple-400">
                {demandData.requirementTypeCounts?.['Business Use'] ? 'Direct End-User' : 'Commercial'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Business & Industrial Procurement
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
                  Breakdown of customer requirements across Aguatech product lines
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
                  <div key={category} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-300">{category}</span>
                      <span className="font-mono text-cyan-400 font-bold">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all"
                        style={{ width: `${Math.max(pct, 5)}%` }}
                      />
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
                <span className="text-[11px] text-slate-400">Ranked by Lead Volume</span>
              </div>

              <div className="space-y-3">
                {demandData.topProducts?.map((p: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 font-bold text-[10px] flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-white truncate">{p.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono">
                      <span className="text-cyan-300 font-bold">{p.count} Inquiries</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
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
                  State and industrial hub breakdown to target regional sales and distribution
                </p>
              </div>

              {/* State Bars */}
              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Top Demand States</span>
                {demandData.topStates?.map((s: any, idx: number) => (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>{s.state}</span>
                      <span className="font-mono text-emerald-400 font-bold">{s.count} Leads ({s.percentage}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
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
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-300 flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <strong>{c.city}</strong>
                      <span className="text-slate-500 text-[10px]">({c.count})</span>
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
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">0 - 30 Days (Current)</span>
              <div className="text-xl font-black text-emerald-400">₹{receivables.bucket0_30.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-emerald-500">Normal credit cycle</span>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">31 - 60 Days (Follow-up)</span>
              <div className="text-xl font-black text-amber-400">₹{receivables.bucket31_60.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-amber-500">Due for payment reminder</span>
            </div>

            <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">61 - 90 Days (Overdue)</span>
              <div className="text-xl font-black text-orange-400">₹{receivables.bucket61_90.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-orange-500">Formal demand letter</span>
            </div>

            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">&gt; 90 Days (Critical)</span>
              <div className="text-xl font-black text-rose-400">₹{receivables.bucketOver90.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-rose-500">Hold dispatch / Service stop</span>
            </div>
          </div>

          {/* Debtors List Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Outstanding Client Balances Register</h3>
                <p className="text-xs text-slate-400">Total Outstanding: ₹{receivables.totalOutstanding.toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">SO Number</th>
                    <th className="py-3 px-4">Client Company</th>
                    <th className="py-3 px-4">Order Value</th>
                    <th className="py-3 px-4">Advance Paid</th>
                    <th className="py-3 px-4">Balance Outstanding</th>
                    <th className="py-3 px-4">Days Pending</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {receivables.debtorsList?.map((d: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{d.orderNumber}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{d.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{d.phone}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">₹{d.totalAmount.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400">₹{d.advanceReceived.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">₹{d.balanceAmount.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{d.daysOld} Days</td>
                      <td className="py-3.5 px-4 text-right">
                        <a
                          href={`https://wa.me/${d.phone?.replace(/\D/g, '')}?text=${encodeURIComponent(
                            `Dear ${d.customerName}, payment reminder regarding balance Rs. ${d.balanceAmount.toLocaleString('en-IN')} for order ${d.orderNumber} with Aguatech Engineers.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] inline-flex items-center gap-1.5"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>WhatsApp Reminder</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. AMC & WARRANTY CASHFLOW FORECAST */}
      {activeTab === 'amc' && amcForecast && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">AMCs Due in 30 Days</span>
              <div className="text-2xl font-black text-amber-400">{amcForecast.amcsDueIn30Days} Contract(s)</div>
              <span className="text-[10px] text-amber-500">Auto WhatsApp renewal triggered</span>
            </div>

            <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">AMCs Due in 90 Days</span>
              <div className="text-2xl font-black text-blue-400">{amcForecast.amcsDueIn90Days} Contract(s)</div>
              <span className="text-[10px] text-blue-500">Early renewal pipeline</span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
              <span className="text-slate-400 font-semibold uppercase">Projected 90-Day AMC Cash Flow</span>
              <div className="text-2xl font-black text-emerald-400">₹{amcForecast.projectedCashflow90Days.toLocaleString('en-IN')}</div>
              <span className="text-[10px] text-emerald-500">Recurring maintenance revenue</span>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Upcoming AMC Contract Expiries & Renewals</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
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
                  {amcForecast.renewalList?.map((r: any, idx: number) => (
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
    </div>
  );
};
