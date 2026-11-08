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
  Boxes,
  FileSpreadsheet,
  Upload,
  Search,
  Filter,
  X,
  Briefcase
} from 'lucide-react';

type ReportTab = 'keyline' | 'sales' | 'demand' | 'debtors' | 'amc' | 'production';

export const ReportsHubView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>('keyline');

  const [salesFunnel, setSalesFunnel] = useState<any>(null);
  const [demandData, setDemandData] = useState<any>(null);
  const [receivables, setReceivables] = useState<any>(null);
  const [amcForecast, setAmcForecast] = useState<any>(null);
  const [keylineData, setKeylineData] = useState<any>(null);

  // Keyline Report State
  const [keylineSubTab, setKeylineSubTab] = useState<'QUOTES' | 'ORDERS'>('QUOTES');
  const [keylineSearch, setKeylineSearch] = useState<string>('');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');

  // CSV Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [importCsvText, setImportCsvText] = useState<string>('');
  const [importType, setImportType] = useState<'QUOTATIONS' | 'ORDERS'>('QUOTATIONS');
  const [isImporting, setIsImporting] = useState<boolean>(false);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      const [sfRes, demandRes, recRes, amcRes, klRes] = await Promise.all([
        axios.get('/api/reports/sales-funnel'),
        axios.get('/api/reports/demand-analytics'),
        axios.get('/api/reports/receivables'),
        axios.get('/api/reports/amc-forecast'),
        axios.get('/api/reports/keyline')
      ]);

      if (sfRes.data) setSalesFunnel(sfRes.data);
      if (demandRes.data) setDemandData(demandRes.data);
      if (recRes.data) setReceivables(recRes.data);
      if (amcRes.data) setAmcForecast(amcRes.data);
      if (klRes.data) setKeylineData(klRes.data);
    } catch (err) {
      console.error('Failed to fetch report data:', err);
    }
  };

  const handleExportKeylineCsv = () => {
    if (!keylineData) return;
    if (keylineSubTab === 'QUOTES') {
      const headers = ['Sr. No.', 'Sales Person', 'Customer Name', 'Location', 'State', 'Quot. No.', 'Quot. Date', 'Product', 'Qty.', 'Rate (Rs)', 'Value (Rs)', 'Expected PO / Value (Rs.)', 'Contact Person', 'Contact No', 'Mail ID', 'Current Status', 'PO Expected by', 'Remarks'];
      const rows = (keylineData.quotations || []).map((q: any) => [
        q.srNo,
        `"${q.salesPerson || ''}"`,
        `"${q.customerName || ''}"`,
        `"${q.location || ''}"`,
        `"${q.state || ''}"`,
        `"${q.quotNo || ''}"`,
        `"${q.quotDate || ''}"`,
        `"${q.product || ''}"`,
        q.qty,
        q.rate,
        q.value,
        q.expectedPoValue,
        `"${q.contactPerson || ''}"`,
        `"${q.contactNo || ''}"`,
        `"${q.mailId || ''}"`,
        `"${q.statusCurrent || ''}"`,
        `"${q.poExpectedBy || ''}"`,
        `"${q.remarks || ''}"`
      ]);
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r: any) => r.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Aguatech_Keyline_Quotations_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = ['Sr. No.', 'Customer', 'P.O. Ref.', 'Project Number', 'PO Amt (Rs)', 'Qty', 'Equipment', 'Delivery Promise', 'MFG', 'Status', 'Remarks'];
      const rows = (keylineData.orders || []).map((o: any) => [
        o.srNo,
        `"${o.customer || ''}"`,
        `"${o.poRef || ''}"`,
        `"${o.projectNo || ''}"`,
        o.poAmount,
        o.qty,
        `"${o.equipment || ''}"`,
        `"${o.deliveryDate || ''}"`,
        `"${o.mfg || ''}"`,
        `"${o.status || ''}"`,
        `"${o.remarks || ''}"`
      ]);
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r: any) => r.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Aguatech_Customer_Order_Status_${new Date().toISOString().slice(0, 10)}.csv`);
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
            onClick={() => setActiveTab('keyline')}
            className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'keyline' ? 'bg-purple-600 text-white shadow ring-2 ring-purple-400/40' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-purple-300" />
            <span>⚡ Keyline Orders & Friday Mgmt Review</span>
          </button>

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

      {/* 0. KEYLINE CUSTOMERS & FRIDAY MANAGEMENT REVIEW REPORT */}
      {activeTab === 'keyline' && (
        <div className="space-y-6">
          {/* Executive Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-5 border border-purple-500/30 bg-purple-950/20 space-y-1">
              <span className="text-xs text-purple-300 uppercase tracking-wider font-semibold">Total Keyline Pipeline Value</span>
              <div className="text-2xl font-black text-white">
                ₹{(keylineData?.summary?.totalQuotationsValue || 69337000).toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-purple-400 font-mono">
                {keylineData?.quotations?.length || 40} Active Engineering Proposals
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-emerald-500/30 bg-emerald-950/20 space-y-1">
              <span className="text-xs text-emerald-300 uppercase tracking-wider font-semibold">Expected POs (High Probability)</span>
              <div className="text-2xl font-black text-emerald-400">
                ₹{(keylineData?.summary?.expectedPoValue || 15464000).toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-emerald-500 font-mono">
                Immediate PO Expected in 1-3 Weeks
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-blue-500/30 bg-blue-950/20 space-y-1">
              <span className="text-xs text-blue-300 uppercase tracking-wider font-semibold">Confirmed Active Orders</span>
              <div className="text-2xl font-black text-blue-400">
                ₹{(keylineData?.summary?.totalOrdersValue || 7527009).toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-blue-400 font-mono">
                {keylineData?.orders?.length || 15} Orders (Under MFG / Ready / Service)
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-slate-700 bg-slate-900/60 space-y-1">
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Management Review Cadence</span>
              <div className="text-sm font-bold text-white flex items-center gap-1.5 pt-1">
                <Calendar className="w-4 h-4 text-cyan-400" />
                <span>Updated as on 06-11-2026</span>
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Executive review every Friday for progress tracking
              </div>
            </div>
          </div>

          {/* Controls & Sub-tab Navigation */}
          <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              {/* Sub-view Switcher */}
              <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs gap-1 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => setKeylineSubTab('QUOTES')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    keylineSubTab === 'QUOTES' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Key Quotations & Expected POs ({keylineData?.quotations?.length || 40})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKeylineSubTab('ORDERS')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    keylineSubTab === 'ORDERS' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Customer Order Status ({keylineData?.orders?.length || 15})</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setImportType(keylineSubTab === 'QUOTES' ? 'QUOTATIONS' : 'ORDERS');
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
                  title="Export this complete management review sheet to Excel"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                  title="Print official review document"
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

              {keylineSubTab === 'QUOTES' && (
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
                      <option value="AVP">AVP</option>
                      <option value="GGL">GGL</option>
                      <option value="Yogiraj">Yogiraj</option>
                      <option value="Akshay">Akshay</option>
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
                      <option value="Under Discussion">Under Discussion</option>
                      <option value="Final Price Submitted">Final Price Submitted</option>
                      <option value="Under Process">Under Process</option>
                      <option value="Site under process">Site Under Process</option>
                      <option value="Waiting">Waiting for Client Reply</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 1. KEY QUOTATIONS TABLE */}
          {keylineSubTab === 'QUOTES' && (
            <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
              <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                    <span>Key Quotations & Expected POs (Management Discussion Pipeline)</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">Regular Friday Progress Tracking & Expected PO Timeline</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20 text-xs font-mono font-bold">
                  {keylineData?.quotations?.length || 40} Opportunities
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">#</th>
                      <th className="py-3 px-3 w-16">Rep</th>
                      <th className="py-3 px-4">Customer Name</th>
                      <th className="py-3 px-3">Location</th>
                      <th className="py-3 px-3 font-mono">Quot. No.</th>
                      <th className="py-3 px-4">Product & Scope</th>
                      <th className="py-3 px-2 text-center w-12">Qty</th>
                      <th className="py-3 px-3 text-right">Value (₹)</th>
                      <th className="py-3 px-3 text-right text-emerald-400 font-bold">Expected PO (₹)</th>
                      <th className="py-3 px-3">Contact</th>
                      <th className="py-3 px-3">Status (06-11-2026)</th>
                      <th className="py-3 px-3">Expected By</th>
                      <th className="py-3 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {(keylineData?.quotations || []).map((q: any) => {
                      const matchesSearch = !keylineSearch ||
                        q.customerName?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        q.product?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        q.quotNo?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        q.contactPerson?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        q.location?.toLowerCase().includes(keylineSearch.toLowerCase());
                      const matchesRep = selectedSalesRep === 'ALL' || q.salesPerson?.includes(selectedSalesRep);
                      const matchesStatus = selectedStatusFilter === 'ALL' || q.statusCurrent?.toLowerCase().includes(selectedStatusFilter.toLowerCase());

                      if (!matchesSearch || !matchesRep || !matchesStatus) return null;

                      return (
                        <tr key={q.srNo} className="hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-500 font-mono">{q.srNo}</td>
                          <td className="py-3 px-3">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-purple-300 font-mono font-bold text-[10px]">
                              {q.salesPerson}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-white whitespace-nowrap">
                            {q.customerName}
                          </td>
                          <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                            {q.location}
                          </td>
                          <td className="py-3 px-3 font-mono text-cyan-300 whitespace-nowrap text-[11px]">
                            {q.quotNo}
                          </td>
                          <td className="py-3 px-4 text-slate-200">
                            {q.product}
                          </td>
                          <td className="py-3 px-2 text-center text-slate-300 font-mono">
                            {q.qty}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-300 whitespace-nowrap">
                            ₹{Number(q.value).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                            ₹{Number(q.expectedPoValue).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-3 text-[11px] whitespace-nowrap">
                            <div className="font-semibold text-slate-200">{q.contactPerson}</div>
                            <div className="text-slate-400 font-mono text-[10px]">{q.contactNo}</div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              q.statusCurrent === 'Final Price Submitted'
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                : q.statusCurrent === 'Under Discussion'
                                ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20'
                                : q.statusCurrent?.includes('Process')
                                ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}>
                              {q.statusCurrent}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-amber-300 font-semibold whitespace-nowrap text-[11px]">
                            {q.poExpectedBy || '—'}
                          </td>
                          <td className="py-3 px-3 text-slate-400 text-[11px] max-w-xs truncate">
                            {q.remarks || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. CUSTOMER ORDER STATUS TABLE */}
          {keylineSubTab === 'ORDERS' && (
            <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
              <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-blue-400" />
                    <span>Customer Order Status (Live & In-Progress Orders)</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">Weekly Manufacturing & Delivery Progress Tracking</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20 text-xs font-mono font-bold">
                  {keylineData?.orders?.length || 15} Orders
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">#</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-3 font-mono">P.O. Ref</th>
                      <th className="py-3 px-3 font-mono">Project No.</th>
                      <th className="py-3 px-3 text-right text-emerald-400 font-bold">PO Amt (₹)</th>
                      <th className="py-3 px-2 text-center w-12">Qty</th>
                      <th className="py-3 px-4">Equipment Description</th>
                      <th className="py-3 px-3">Delivery Promised</th>
                      <th className="py-3 px-2 text-center">MFG</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {(keylineData?.orders || []).map((o: any) => {
                      const matchesSearch = !keylineSearch ||
                        o.customer?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        o.equipment?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        o.poRef?.toLowerCase().includes(keylineSearch.toLowerCase()) ||
                        o.status?.toLowerCase().includes(keylineSearch.toLowerCase());

                      if (!matchesSearch) return null;

                      return (
                        <tr key={o.srNo} className="hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-500 font-mono">{o.srNo}</td>
                          <td className="py-3 px-4 font-bold text-white whitespace-nowrap">
                            {o.customer}
                          </td>
                          <td className="py-3 px-3 font-mono text-cyan-300 whitespace-nowrap">
                            {o.poRef}
                          </td>
                          <td className="py-3 px-3 font-mono text-purple-300 whitespace-nowrap text-[11px]">
                            {o.projectNo || '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                            ₹{Number(o.poAmount).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-2 text-center text-slate-300 font-mono">
                            {o.qty}
                          </td>
                          <td className="py-3 px-4 text-slate-200 font-medium">
                            {o.equipment}
                          </td>
                          <td className="py-3 px-3 text-slate-300 font-mono whitespace-nowrap text-[11px]">
                            {o.deliveryDate || '—'}
                          </td>
                          <td className="py-3 px-2 text-center">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                              {o.mfg || 'A'}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              o.status === 'Ready'
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                : o.status === 'Under MFG'
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                : o.status === 'Completed'
                                ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}>
                              {o.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400 text-[11px] max-w-xs truncate">
                            {o.remarks || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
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
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    importType === 'QUOTATIONS'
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
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    importType === 'ORDERS'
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

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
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
      )}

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
