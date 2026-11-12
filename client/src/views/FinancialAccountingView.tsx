import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AeplLogo } from '../components/AeplLogo';
import { 
  BookOpen, 
  DollarSign, 
  CreditCard, 
  Printer, 
  Plus, 
  CheckCircle2, 
  ArrowRight, 
  X, 
  FileText, 
  Truck, 
  ShieldCheck, 
  TrendingUp, 
  Receipt, 
  Trash2,
  Building,
  Laptop,
  Layers,
  Landmark,
  Calendar,
  History,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Scale,
  PieChart,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  HelpCircle,
  Edit2,
  Clock,
  Search
} from 'lucide-react';
import { FinancialVoucher, GatePass, ChartOfAccounts } from '../types';
import { DeleteAuditModal } from '../components/DeleteAuditModal';
import { printIsolatedElement } from '../utils/printUtils';

type AccountingTab = 
  | 'statements' 
  | 'vouchers' 
  | 'assets' 
  | 'gate-passes' 
  | 'accounts' 
  | 'brs' 
  | 'migration';

export const FinancialAccountingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AccountingTab>('statements');
  const [financeSearchTerm, setFinanceSearchTerm] = useState<string>('');

  const [statements, setStatements] = useState<any>(null);
  const [vouchers, setVouchers] = useState<FinancialVoucher[]>([]);
  const [gatePasses, setGatePasses] = useState<GatePass[]>([]);
  const [accounts, setAccounts] = useState<ChartOfAccounts[]>([]);
  
  // Enterprise Fixed Assets
  const [assets, setAssets] = useState<any[]>([]);
  const [isAssetModalOpen, setIsAssetModalOpen] = useState<boolean>(false);
  const [isDepreciationRunning, setIsDepreciationRunning] = useState<boolean>(false);
  const [assetForm, setAssetForm] = useState({
    name: '',
    category: 'PLANT_MACHINERY',
    purchaseDate: new Date().toISOString().split('T')[0],
    purchaseCost: 0,
    depreciationMethod: 'WDV',
    usefulLifeYears: 10,
    depreciationRatePercent: 15.0,
    depreciationStartDate: new Date().toISOString().split('T')[0],
    depreciationEndDate: new Date(new Date().setFullYear(new Date().getFullYear() + 10)).toISOString().split('T')[0],
    rateCompaniesAct: 15.0,
    rateIncomeTax: 15.0,
    location: 'Wagholi Plant',
    assignedTo: '',
    invoiceRef: '',
    notes: ''
  });

  // Bank Reconciliation (BRS) & Modal State
  const [brsData, setBrsData] = useState<any>(null);
  const [brsEditItem, setBrsEditItem] = useState<any | null>(null);
  const [brsStatus, setBrsStatus] = useState<string>('MATCHED');
  const [brsValueDate, setBrsValueDate] = useState<string>('');
  const [brsReasonNote, setBrsReasonNote] = useState<string>('');
  const [brsVoucherNo, setBrsVoucherNo] = useState<string>('');
  const [isUpdatingBrs, setIsUpdatingBrs] = useState<boolean>(false);

  // Legacy ERP Migration
  const [migrationData, setMigrationData] = useState<any>(null);
  const [isMigrationModalOpen, setIsMigrationModalOpen] = useState<boolean>(false);
  const [migrationForm, setMigrationForm] = useState({
    migrationType: 'OPEN_CUSTOMER_INVOICE',
    entityReference: '',
    partyName: '',
    amount: 0,
    isDebit: true,
    notes: ''
  });

  // Create Voucher Modal
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);
  const [voucherType, setVoucherType] = useState<'PAYMENT' | 'RECEIPT' | 'JOURNAL' | 'CONTRA'>('PAYMENT');
  const [debitAccount, setDebitAccount] = useState<string>('');
  const [creditAccount, setCreditAccount] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [narration, setNarration] = useState<string>('');

  // Create Gate Pass Modal
  const [isGatePassModalOpen, setIsGatePassModalOpen] = useState<boolean>(false);
  const [gpType, setGpType] = useState<'RETURNABLE' | 'NON_RETURNABLE'>('RETURNABLE');
  const [gpRecipient, setGpRecipient] = useState<string>('');
  const [gpAddress, setGpAddress] = useState<string>('');
  const [gpVehicle, setGpVehicle] = useState<string>('MH-12-RN-5842');
  const [gpDriver, setGpDriver] = useState<string>('Maruti Jadhav');
  const [gpItems, setGpItems] = useState<string>('');
  const [gpPurpose, setGpPurpose] = useState<string>('HEAT_TREATMENT');

  // Printable Gate Pass
  const [viewGatePass, setViewGatePass] = useState<GatePass | null>(null);

  // Audit Deletion Modal State
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    entityType: 'FINANCIAL_VOUCHER' | 'GATE_PASS' | 'FIXED_ASSET';
    entityId: string;
    entityNumber: string;
    partyName: string;
    amount: number;
    apiEndpoint: string;
  }>({
    isOpen: false,
    entityType: 'FINANCIAL_VOUCHER',
    entityId: '',
    entityNumber: '',
    partyName: '',
    amount: 0,
    apiEndpoint: ''
  });

  const handleConfirmDelete = async (auditData: { reasonCategory: string; reasonText: string }) => {
    try {
      await axios.delete(deleteModalState.apiEndpoint, { data: auditData });
      fetchAccountingData();
      setDeleteModalState(prev => ({ ...prev, isOpen: false }));
    } catch (err: any) {
      alert(`Failed to delete: ${err.response?.data?.error || err.message}`);
    }
  };

  useEffect(() => {
    fetchAccountingData();
  }, []);

  const fetchAccountingData = async () => {
    try {
      const [stmtRes, vchRes, gpRes, accRes, assetRes, brsRes, migRes] = await Promise.all([
        axios.get('/api/accounting/financial-statements'),
        axios.get('/api/accounting/vouchers'),
        axios.get('/api/accounting/gate-passes'),
        axios.get('/api/masters/accounts'),
        axios.get('/api/accounting/assets').catch(() => ({ data: { assets: [] } })),
        axios.get('/api/accounting/brs').catch(() => ({ data: null })),
        axios.get('/api/accounting/migration').catch(() => ({ data: null }))
      ]);

      if (stmtRes.data) setStatements(stmtRes.data);
      if (vchRes.data.vouchers) setVouchers(vchRes.data.vouchers);
      if (gpRes.data.gatePasses) setGatePasses(gpRes.data.gatePasses);
      if (accRes.data.accounts) setAccounts(accRes.data.accounts);
      if (assetRes.data.assets) setAssets(assetRes.data.assets);
      if (brsRes.data) setBrsData(brsRes.data);
      if (migRes.data) setMigrationData(migRes.data);
    } catch (err) {
      console.error('Failed to fetch accounting data:', err);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/accounting/vouchers', {
        voucherType,
        debitAccount,
        creditAccount,
        amount: Number(amount),
        referenceNumber: referenceNo,
        narration
      });

      alert(`Financial Voucher successfully posted to General Ledger!`);
      setIsVoucherModalOpen(false);
      setAmount(0);
      setReferenceNo('');
      setNarration('');
      fetchAccountingData();
    } catch (err: any) {
      alert(`Error creating voucher: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleCreateGatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/accounting/gate-passes', {
        type: gpType,
        recipient: gpRecipient,
        address: gpAddress,
        vehicleNo: gpVehicle,
        driverName: gpDriver,
        itemsSummary: gpItems,
        purpose: gpPurpose
      });

      alert('Gate Pass successfully issued at Factory Gate!');
      setIsGatePassModalOpen(false);
      setGpRecipient('');
      setGpItems('');
      fetchAccountingData();
    } catch (err: any) {
      alert(`Error creating gate pass: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/accounting/assets', assetForm);
      alert(`Fixed Asset "${assetForm.name}" registered successfully with dual-book depreciation profile!`);
      setIsAssetModalOpen(false);
      setAssetForm({
        name: '',
        category: 'PLANT_MACHINERY',
        purchaseDate: new Date().toISOString().split('T')[0],
        purchaseCost: 0,
        depreciationMethod: 'WDV',
        usefulLifeYears: 10,
        depreciationRatePercent: 15.0,
        depreciationStartDate: new Date().toISOString().split('T')[0],
        depreciationEndDate: new Date(new Date().setFullYear(new Date().getFullYear() + 10)).toISOString().split('T')[0],
        rateCompaniesAct: 15.0,
        rateIncomeTax: 15.0,
        location: 'Wagholi Plant',
        assignedTo: '',
        invoiceRef: '',
        notes: ''
      });
      fetchAccountingData();
    } catch (err: any) {
      alert(`Error registering asset: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleRunMonthlyDepreciation = async () => {
    if (!window.confirm('Execute automated monthly dual-book depreciation across all active capital assets? This will update Net Book Values and post a Journal Voucher to General Ledger.')) return;
    try {
      setIsDepreciationRunning(true);
      const res = await axios.post('/api/accounting/assets/run-depreciation', {
        performedBy: 'Yogesh Patil (Managing Director & Systems Admin)'
      });
      alert(res.data.message || 'Depreciation run successfully executed!');
      fetchAccountingData();
    } catch (err: any) {
      alert(`Depreciation execution failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDepreciationRunning(false);
    }
  };

  const handleBrsClear = async (id: string, description: string) => {
    try {
      await axios.post(`/api/accounting/brs/clear/${id}`, {
        accountHead: description.includes('ELECTRICITY') 
          ? 'Direct Expense - Factory Electricity & Heavy Power (MSEDCL)' 
          : 'Indirect Expense - Rates, Municipal Taxes & Compliance'
      });
      alert('Statement transaction reconciled and automatically cleared to General Ledger!');
      fetchAccountingData();
    } catch (err: any) {
      alert(`BRS clearance error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenBrsEdit = (item: any) => {
    setBrsEditItem(item);
    setBrsStatus(item.reconciliationStatus === 'UNRECONCILED' ? 'MATCHED' : item.reconciliationStatus);
    setBrsValueDate(item.valueDate ? item.valueDate.slice(0, 10) : (item.transactionDate ? item.transactionDate.slice(0, 10) : new Date().toISOString().slice(0, 10)));
    setBrsReasonNote(item.reasonNote || (item.reconciliationStatus === 'UNRECONCILED' ? 'Cleared and verified against bank statement & ERP voucher' : ''));
    setBrsVoucherNo(item.matchedVoucherNo || '');
  };

  const handleSaveBrsStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brsEditItem) return;
    try {
      setIsUpdatingBrs(true);
      await axios.post(`/api/accounting/brs/update-status/${brsEditItem.id}`, {
        reconciliationStatus: brsStatus,
        valueDate: brsValueDate,
        matchedVoucherNo: brsVoucherNo,
        reasonNote: brsReasonNote
      });
      alert(`Bank entry updated to "${brsStatus}" with reconciliation reason!`);
      setBrsEditItem(null);
      fetchAccountingData();
    } catch (err: any) {
      alert(`Failed to update reconciliation: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsUpdatingBrs(false);
    }
  };

  const handleCreateMigration = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/accounting/migration/open-item', migrationForm);
      alert(`Legacy ERP open item ${migrationForm.entityReference} absorbed into system continuity ledger!`);
      setIsMigrationModalOpen(false);
      setMigrationForm({
        migrationType: 'OPEN_CUSTOMER_INVOICE',
        entityReference: '',
        partyName: '',
        amount: 0,
        isDebit: true,
        notes: ''
      });
      fetchAccountingData();
    } catch (err: any) {
      alert(`Migration error: ${err.response?.data?.error || err.message}`);
    }
  };

  // Filtered lists for live search across accounting tables
  const filteredVouchers = vouchers.filter((v) => {
    if (!financeSearchTerm.trim()) return true;
    const term = financeSearchTerm.toLowerCase();
    return (
      v.voucherNumber?.toLowerCase().includes(term) ||
      v.voucherType?.toLowerCase().includes(term) ||
      v.debitAccount?.toLowerCase().includes(term) ||
      v.creditAccount?.toLowerCase().includes(term) ||
      v.referenceNumber?.toLowerCase().includes(term) ||
      v.narration?.toLowerCase().includes(term)
    );
  });

  const filteredAssets = assets.filter((a) => {
    if (!financeSearchTerm.trim()) return true;
    const term = financeSearchTerm.toLowerCase();
    return (
      a.assetCode?.toLowerCase().includes(term) ||
      a.name?.toLowerCase().includes(term) ||
      a.category?.toLowerCase().includes(term) ||
      a.location?.toLowerCase().includes(term) ||
      a.assignedTo?.toLowerCase().includes(term) ||
      a.invoiceRef?.toLowerCase().includes(term)
    );
  });

  const filteredGatePasses = gatePasses.filter((gp) => {
    if (!financeSearchTerm.trim()) return true;
    const term = financeSearchTerm.toLowerCase();
    return (
      gp.gatePassNo?.toLowerCase().includes(term) ||
      gp.type?.toLowerCase().includes(term) ||
      gp.recipient?.toLowerCase().includes(term) ||
      gp.vehicleNo?.toLowerCase().includes(term) ||
      gp.driverName?.toLowerCase().includes(term) ||
      gp.itemsSummary?.toLowerCase().includes(term) ||
      gp.status?.toLowerCase().includes(term)
    );
  });

  const filteredAccounts = accounts.filter((a) => {
    if (!financeSearchTerm.trim()) return true;
    const term = financeSearchTerm.toLowerCase();
    return (
      a.accountCode?.toLowerCase().includes(term) ||
      a.accountName?.toLowerCase().includes(term) ||
      a.groupType?.toLowerCase().includes(term)
    );
  });

  const filteredBrsStatements = (brsData?.statements || []).filter((s: any) => {
    if (!financeSearchTerm.trim()) return true;
    const term = financeSearchTerm.toLowerCase();
    return (
      s.description?.toLowerCase().includes(term) ||
      s.referenceNo?.toLowerCase().includes(term) ||
      s.reconciliationStatus?.toLowerCase().includes(term) ||
      s.reasonNote?.toLowerCase().includes(term)
    );
  });

  const filteredMigrationRecords = (migrationData?.records || []).filter((m: any) => {
    if (!financeSearchTerm.trim()) return true;
    const term = financeSearchTerm.toLowerCase();
    return (
      m.entityReference?.toLowerCase().includes(term) ||
      m.partyName?.toLowerCase().includes(term) ||
      m.migrationType?.toLowerCase().includes(term) ||
      m.status?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Financial Accounting, Ledgers & Gate Control (FICO)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
              Enterprise SAP FICO & Zoho Books Tier
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Real-Time Balance Sheet, P&L (EBITDA), Fixed Assets & Dual-Book Depreciation, Bank Reconciliation (BRS), Gate Passes & Legacy Continuity
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'assets' && (
            <button
              onClick={handleRunMonthlyDepreciation}
              disabled={isDepreciationRunning}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-600/20"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDepreciationRunning ? 'animate-spin' : ''}`} />
              <span>{isDepreciationRunning ? 'Calculating...' : '⚡ Run Monthly Depreciation'}</span>
            </button>
          )}

          {activeTab === 'assets' && (
            <button
              onClick={() => setIsAssetModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Register Capital Asset</span>
            </button>
          )}

          {activeTab === 'vouchers' && (
            <button
              onClick={() => setIsVoucherModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Post Voucher</span>
            </button>
          )}

          {activeTab === 'migration' && (
            <button
              onClick={() => setIsMigrationModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Import Legacy Open Item</span>
            </button>
          )}
        </div>
      </div>

      {/* 7 Enterprise Navigation Tabs */}
      <div className="flex bg-slate-900 border border-slate-800 rounded-2xl p-1.5 text-xs overflow-x-auto gap-1">
        <button
          onClick={() => setActiveTab('statements')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'statements' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Statements & Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('vouchers')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'vouchers' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Vouchers & Journal ({vouchers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('assets')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'assets' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Laptop className="w-3.5 h-3.5" />
          <span>Fixed Assets & Depr ({assets.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('gate-passes')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'gate-passes' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>Gate Passes ({gatePasses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('accounts')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'accounts' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Chart of Accounts ({accounts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('brs')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'brs' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Landmark className="w-3.5 h-3.5" />
          <span>Bank Reconciliation (BRS)</span>
        </button>

        <button
          onClick={() => setActiveTab('migration')}
          className={`px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'migration' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Legacy ERP Continuity</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* 1. FINANCIAL STATEMENTS & ANALYTICS TAB */}
      {/* ============================================================== */}
      {activeTab === 'statements' && statements && (
        <div className="space-y-6">
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">B2B Manufacturing Turnover</span>
              <div className="text-2xl font-bold text-emerald-400 font-mono">
                ₹{statements.summary?.totalSalesRevenue.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Invoiced Machinery & Goods Lifts</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Gross Manufacturing Margin</span>
              <div className="text-2xl font-bold text-cyan-400 font-mono">
                ₹{statements.summary?.grossProfit.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Sales less Steel COGS & Direct Power</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Operating Profit (EBITDA)</span>
              <div className="text-2xl font-bold text-indigo-400 font-mono">
                ₹{statements.summary?.ebitda.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Earnings Before Interest, Tax & Depr</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Net Profit (P&L Bottomline)</span>
              <div className="text-2xl font-bold text-amber-400 font-mono">
                ₹{statements.summary?.netProfit.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">After Monthly Capital Asset Depr</p>
            </div>
          </div>

          {/* DYNAMIC BALANCE SHEET (REAL-TIME) */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-cyan-400" />
                  <span>Real-Time Balance Sheet (Assets, Liabilities & Equity)</span>
                </h3>
                <p className="text-xs text-slate-400">Section 129 Companies Act 2013 compliant: Live Capital Assets vs Working Capital & Payables</p>
              </div>
              <span className="text-xs font-mono px-3 py-1 rounded bg-cyan-500/10 text-cyan-400 font-bold border border-cyan-500/20">
                Live Auto-Balanced
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
              {/* ASSETS COLUMN */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <span className="text-sm font-bold text-emerald-400 uppercase tracking-wider">TOTAL ASSETS</span>
                  <span className="text-sm font-bold text-emerald-400">₹{statements.balanceSheet?.totalAssets.toLocaleString('en-IN')}</span>
                </div>
                
                <div className="space-y-2 text-slate-300">
                  <div className="flex justify-between">
                    <span>1. Fixed Assets (Net Book Value):</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.fixedAssets?.netFixedAssetBookValue.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 pl-3">
                    (Gross Cost: ₹{statements.balanceSheet?.fixedAssets?.totalAssetCost.toLocaleString('en-IN')} less Accum. Depr: ₹{statements.balanceSheet?.fixedAssets?.totalAccumDepreciation.toLocaleString('en-IN')})
                  </div>

                  <div className="flex justify-between pt-1">
                    <span>2. Central Store Inventory (Raw Steel & Spares):</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.currentAssets?.inventoryValuation.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between pt-1">
                    <span>3. Sundry Debtors (Customer Receivables):</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.currentAssets?.debtorsReceivables.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between pt-1">
                    <span>4. Cash & Bank Balances (HDFC Current A/c):</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.currentAssets?.cashBankBalance.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* LIABILITIES & EQUITY COLUMN */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <span className="text-sm font-bold text-blue-400 uppercase tracking-wider">LIABILITIES & EQUITY</span>
                  <span className="text-sm font-bold text-blue-400">₹{statements.balanceSheet?.totalAssets.toLocaleString('en-IN')}</span>
                </div>

                <div className="space-y-2 text-slate-300">
                  <div className="flex justify-between">
                    <span>1. Sundry Creditors (Raw Material Suppliers):</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.liabilities?.sundryCreditors.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between pt-1">
                    <span>2. MSME Creditors (Mandatory 45-Day Priority):</span>
                    <span className="font-bold text-amber-300">₹{statements.balanceSheet?.liabilities?.msmePayables.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between pt-1">
                    <span>3. Accrued Factory Electricity & Salaries:</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.liabilities?.accruedExpenses.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between pt-1">
                    <span>4. Statutory GST Liability (Net GSTR-3B):</span>
                    <span className="font-bold text-white">₹{statements.balanceSheet?.liabilities?.statutoryGstPayable.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between pt-2 border-t border-slate-800 text-indigo-400">
                    <span className="font-bold">5. Retained Earnings & Shareholder Equity:</span>
                    <span className="font-bold font-mono">₹{statements.balanceSheet?.netEquity.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* DEPARTMENT BUDGETING VS ACTUALS & CASH FLOW */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Department Budgeting vs Actuals */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <PieChart className="w-4 h-4 text-purple-400" />
                  <span>Department Budget vs Actuals (Variance Alerts)</span>
                </h3>
                <span className="text-[10px] text-slate-400 font-mono">FY 2026-27</span>
              </div>

              <div className="space-y-3 text-xs">
                {statements.budgetVsActual?.map((b: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">{b.department}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Budget: ₹{b.budget.toLocaleString('en-IN')} | Actual: ₹{b.actual.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        b.status === 'WITHIN_BUDGET' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {b.variance >= 0 ? `+₹${b.variance.toLocaleString('en-IN')} Saved` : `-₹${Math.abs(b.variance).toLocaleString('en-IN')} Over`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Automated 3-Part Cash Flow Statement */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>Automated 3-Part Cash Flow Statement</span>
                </h3>
                <span className="text-[10px] text-emerald-400 font-mono font-bold">Inflow Positive</span>
              </div>

              <div className="space-y-3 text-xs font-mono">
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>A. Operating Cash Flow:</span>
                    <span className="font-bold text-emerald-400">+₹{statements.cashFlow?.operatingCashFlow.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-sans">Cash generated from machinery billing less raw material payments and factory wages</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>B. Investing Cash Flow (CapEx):</span>
                    <span className="font-bold text-rose-400">₹{statements.cashFlow?.investingCashFlow.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-sans">Capital outlays for CNC machines, IT CAD workstations and welding stations</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>C. Financing Cash Flow:</span>
                    <span className="font-bold text-slate-400">₹0 (Zero Debt / Equity Funded)</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-sans">Zero external bank borrowings or debt service obligations</p>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-800/40 flex justify-between items-center text-sm">
                  <span className="font-bold text-indigo-300 font-sans">Net Cash Position Change:</span>
                  <span className="font-bold text-emerald-400 font-mono">+₹{statements.cashFlow?.netCashChange.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. VOUCHERS & GENERAL LEDGER TAB */}
      {/* ============================================================== */}
      {activeTab === 'vouchers' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">General Ledger Vouchers & Journal Register</h3>
              <p className="text-xs text-slate-400">Double-entry booking for payments, receipts, contra bank transfers, and monthly depreciation adjustments</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search voucher no, account, UTR..."
                  value={financeSearchTerm}
                  onChange={(e) => setFinanceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {financeSearchTerm && (
                  <button onClick={() => setFinanceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {financeSearchTerm ? `${filteredVouchers.length} of ${vouchers.length} Vouchers` : `${vouchers.length} Vouchers`}
              </span>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto pb-2">
            <table className="min-w-[1340px] w-full table-fixed text-left text-xs">
              <colgroup>
                <col style={{ width: '160px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '90px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Voucher No.</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Debit Account</th>
                  <th className="py-3 px-4">Credit Account</th>
                  <th className="py-3 px-4">Amount (₹)</th>
                  <th className="py-3 px-4">Reference / UTR</th>
                  <th className="py-3 px-4">Narration</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredVouchers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No vouchers found matching "{financeSearchTerm}".
                      <button onClick={() => setFinanceSearchTerm('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredVouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{v.voucherNumber}</span>
                        {(v.referenceNumber?.includes('TEST') || v.narration?.toLowerCase().includes('test') || v.voucherNumber?.includes('2026')) && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-sans font-semibold">
                            🧪 Test Entry
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(v.entryDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        v.voucherType === 'RECEIPT' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        v.voucherType === 'PAYMENT' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                        v.voucherType === 'JOURNAL' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                        'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {v.voucherType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">{v.debitAccount}</td>
                    <td className="py-3.5 px-4 text-slate-300">{v.creditAccount}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      ₹{v.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">{v.referenceNumber || 'N/A'}</td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate text-[11px]">{v.narration}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setDeleteModalState({
                          isOpen: true,
                          entityType: 'FINANCIAL_VOUCHER',
                          entityId: v.id,
                          entityNumber: v.voucherNumber,
                          partyName: `${v.debitAccount} / ${v.creditAccount}`,
                          amount: v.amount,
                          apiEndpoint: `/api/accounting/vouchers/${v.id}`
                        })}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-800 transition-colors"
                        title="Delete with Audit Reason"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. FIXED ASSET MANAGEMENT & DUAL-BOOK DEPRECIATION TAB */}
      {/* ============================================================== */}
      {activeTab === 'assets' && (
        <div className="space-y-6">
          {/* Asset Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Active Capital Assets</span>
              <div className="text-2xl font-bold text-cyan-400 font-mono">{assets.length} Units</div>
              <p className="text-[11px] text-slate-500">CNC Machines, CAD Laptops, Trucks</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Gross Acquisition Cost</span>
              <div className="text-2xl font-bold text-white font-mono">
                ₹{assets.reduce((s, a) => s + Number(a.purchaseCost || 0), 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Total Historic Capital Outlay</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Accumulated Depreciation</span>
              <div className="text-2xl font-bold text-rose-400 font-mono">
                ₹{assets.reduce((s, a) => s + Number(a.accumulatedDepreciation || 0), 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Written Off via Dual-Book Method</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Net Book Value (Balance Sheet)</span>
              <div className="text-2xl font-bold text-emerald-400 font-mono">
                ₹{assets.reduce((s, a) => s + Number(a.currentBookValue || 0), 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Remaining Capitalized Valuation</p>
            </div>
          </div>

          {/* Assets Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-cyan-400" />
                  <span>Fixed Asset Registry & Depreciation Cycles (WDV / SLM)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Computers, IT Hardware, Plant Machinery, Office Furniture & Vehicles tracked with Dual Companies Act vs Income Tax Act rates
                </p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search asset code, name, category..."
                    value={financeSearchTerm}
                    onChange={(e) => setFinanceSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                  {financeSearchTerm && (
                    <button onClick={() => setFinanceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-cyan-400 whitespace-nowrap">
                  {financeSearchTerm ? `${filteredAssets.length} of ${assets.length} Assets` : `${assets.length} Assets`}
                </span>
              </div>
            </div>

            <div className="table-scrollbar overflow-x-auto pb-2">
              <table className="min-w-[1330px] w-full table-fixed text-left text-xs">
                <colgroup>
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '200px' }} />
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '90px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Asset Code</th>
                    <th className="py-3 px-4">Asset Description</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Acquisition Date</th>
                    <th className="py-3 px-4">Purchase Cost (₹)</th>
                    <th className="py-3 px-4">Accum. Depr (₹)</th>
                    <th className="py-3 px-4">Net Book Value (₹)</th>
                    <th className="py-3 px-4">WDV Rate</th>
                    <th className="py-3 px-4">Assigned Location</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        No fixed assets found matching "{financeSearchTerm}".
                        <button onClick={() => setFinanceSearchTerm('')} className="ml-2 text-cyan-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : filteredAssets.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{a.assetCode}</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-sans font-semibold">
                            🧪 Test Entry
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-white max-w-xs">{a.name}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          a.category === 'COMPUTERS_IT' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                          a.category === 'PLANT_MACHINERY' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' :
                          a.category === 'VEHICLES' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {a.category?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {new Date(a.purchaseDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300 font-medium">
                        ₹{Number(a.purchaseCost).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-rose-400 font-medium">
                        ₹{Number(a.accumulatedDepreciation).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        ₹{Number(a.currentBookValue).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-amber-400">
                        {a.rateCompaniesAct}% WDV
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 text-[11px]">{a.location}</td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setDeleteModalState({
                            isOpen: true,
                            entityType: 'FIXED_ASSET',
                            entityId: a.id,
                            entityNumber: a.assetCode,
                            partyName: a.name,
                            amount: a.purchaseCost,
                            apiEndpoint: `/api/accounting/assets/${a.id}`
                          })}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-800 transition-colors"
                          title="Delete with Audit Reason"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. GATE PASSES (RGP & NRGP) TAB */}
      {/* ============================================================== */}
      {activeTab === 'gate-passes' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-400" />
                <span>Security Gate In/Out Passes (RGP & NRGP)</span>
              </h3>
              <p className="text-xs text-slate-400">Returnable gate passes with aging alerts for job-work and Non-returnable gate passes for finished machine dispatch</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search gate pass, party, vehicle..."
                  value={financeSearchTerm}
                  onChange={(e) => setFinanceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                {financeSearchTerm && (
                  <button onClick={() => setFinanceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {financeSearchTerm ? `${filteredGatePasses.length} of ${gatePasses.length}` : `${gatePasses.length} Passes`}
              </span>
              <button
                onClick={() => setIsGatePassModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Issue Gate Pass</span>
              </button>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto pb-2">
            <table className="min-w-[1230px] w-full table-fixed text-left text-xs">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '240px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '90px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Gate Pass No.</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Destination / Party</th>
                  <th className="py-3 px-4">Vehicle & Driver</th>
                  <th className="py-3 px-4">Items Carried</th>
                  <th className="py-3 px-4">Aging / Return Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredGatePasses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No gate passes found matching "{financeSearchTerm}".
                      <button onClick={() => setFinanceSearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredGatePasses.map((gp) => (
                  <tr key={gp.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{gp.gatePassNo}</span>
                        {(gp.gatePassNo?.includes('26-27') || gp.itemsSummary?.toLowerCase().includes('test')) && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-sans font-semibold">
                            🧪 Test Entry
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        gp.type === 'RETURNABLE'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {gp.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(gp.issueDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{gp.recipient}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-cyan-300">{gp.vehicleNo}</div>
                      <div className="text-[11px] text-slate-400">{gp.driverName}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 max-w-xs truncate">{gp.itemsSummary}</td>
                    <td className="py-3.5 px-4">
                      {gp.type === 'RETURNABLE' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1 w-fit">
                          <AlertTriangle className="w-3 h-3 text-amber-400" />
                          <span>Active (Return Pending)</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Cleared Outward
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewGatePass(gp)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-[11px] inline-flex items-center gap-1.5 border border-slate-700"
                      >
                        <Printer className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Print Pass</span>
                      </button>
                      <button
                        onClick={() => setDeleteModalState({
                          isOpen: true,
                          entityType: 'GATE_PASS',
                          entityId: gp.id,
                          entityNumber: gp.gatePassNo,
                          partyName: gp.recipient,
                          amount: 0,
                          apiEndpoint: `/api/accounting/gate-passes/${gp.id}`
                        })}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-800 transition-colors"
                        title="Delete with Audit Reason"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. CHART OF ACCOUNTS (COA) & MASTER LEDGERS TAB */}
      {/* ============================================================== */}
      {activeTab === 'accounts' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Chart of Accounts & General Ledger Taxonomy</h3>
              <p className="text-xs text-slate-400">
                Direct Manufacturing Costs (Power, Consumables, Wages), Indirect Administrative Expenses, MSME Creditors & Statutory Tax Heads
              </p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search ledger name, code, group..."
                  value={financeSearchTerm}
                  onChange={(e) => setFinanceSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
                {financeSearchTerm && (
                  <button onClick={() => setFinanceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-purple-400 font-bold whitespace-nowrap">
                {financeSearchTerm ? `${filteredAccounts.length} of ${accounts.length} Ledgers` : `${accounts.length} Master Ledgers`}
              </span>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto pb-2">
            <table className="min-w-[1050px] w-full table-fixed text-left text-xs">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '380px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '170px' }} />
                <col style={{ width: '170px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Account Code</th>
                  <th className="py-3 px-4">Ledger Account Description</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Opening Balance (₹)</th>
                  <th className="py-3 px-4 text-right">Current Ledger Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No accounts found matching "{financeSearchTerm}".
                      <button onClick={() => setFinanceSearchTerm('')} className="ml-2 text-purple-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredAccounts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{a.accountCode}</td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      {a.accountName}
                      {a.accountName.includes('MSME') && (
                        <span className="ml-2 text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-normal">
                          45-Day Sec 43B(h) Compliant
                        </span>
                      )}
                      {a.accountName.includes('TDS') && (
                        <span className="ml-2 text-[9px] px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 font-normal">
                          Statutory Withholding
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.groupType === 'ASSETS' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        a.groupType === 'LIABILITIES' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                        a.groupType === 'DIRECT_EXPENSE' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                        a.groupType === 'INDIRECT_EXPENSE' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        a.groupType === 'DIRECT_INCOME' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' :
                        'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                      }`}>
                        {a.groupType.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">₹{a.openingBalance.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                      ₹{a.currentBalance.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 6. BANK RECONCILIATION STATEMENT (BRS) TAB */}
      {/* ============================================================== */}
      {activeTab === 'brs' && brsData && (
        <div className="space-y-6">
          {/* BRS KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Bank Statement Balance</span>
              <div className="text-2xl font-bold text-white font-mono">
                ₹{brsData.bankBalance?.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">HDFC Bank Current A/c 502000348821</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">ERP General Ledger Balance</span>
              <div className="text-2xl font-bold text-emerald-400 font-mono">
                ₹{brsData.bookBalance?.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">ACC-1002 Book Balance</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Auto-Matched Transactions</span>
              <div className="text-2xl font-bold text-cyan-400 font-mono">
                {brsData.matchedCount} Cleared
              </div>
              <p className="text-[11px] text-slate-500">Matched via RTGS/NEFT/IMPS UTR</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Unreconciled Difference</span>
              <div className="text-2xl font-bold text-amber-400 font-mono">
                {brsData.unreconciledCount} Pending
              </div>
              <p className="text-[11px] text-slate-500">Electricity Auto-Debit & Bank Charges</p>
            </div>
          </div>

          {/* Statement Reconciliation Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-amber-400" />
                  <span>HDFC Bank Statement Live Reconciliation Table</span>
                </h3>
                <p className="text-xs text-slate-400">Match bank credits and debits against ERP customer receipts and supplier payments</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search UTR, narration, status..."
                    value={financeSearchTerm}
                    onChange={(e) => setFinanceSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                  {financeSearchTerm && (
                    <button onClick={() => setFinanceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-emerald-400 font-bold px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 whitespace-nowrap">
                  {financeSearchTerm ? `${filteredBrsStatements.length} of ${brsData.statements?.length || 0} Entries` : 'Rule-Based UTR Matching'}
                </span>
              </div>
            </div>

            <div className="table-scrollbar overflow-x-auto pb-2">
              <table className="min-w-[1380px] w-full table-fixed text-left text-xs">
                <colgroup>
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '280px' }} />
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '180px' }} />
                  <col style={{ width: '120px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Transaction Narration</th>
                    <th className="py-3 px-4">Reference / UTR</th>
                    <th className="py-3 px-4">Withdrawal (Dr)</th>
                    <th className="py-3 px-4">Deposit (Cr)</th>
                    <th className="py-3 px-4">Bank Balance</th>
                    <th className="py-3 px-4">Reconciliation Status</th>
                    <th className="py-3 px-4">Audit Reason / Note</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredBrsStatements.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500">
                        No bank statement transactions found matching "{financeSearchTerm}".
                        <button onClick={() => setFinanceSearchTerm('')} className="ml-2 text-amber-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : filteredBrsStatements.map((s: any) => (
                    <tr key={s.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {new Date(s.transactionDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-white max-w-sm">{s.description}</td>
                      <td className="py-3.5 px-4 font-mono text-cyan-400 text-[11px]">{s.referenceNo || 'N/A'}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-rose-400">
                        {s.debitAmount > 0 ? `₹${Number(s.debitAmount).toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        {s.creditAmount > 0 ? `₹${Number(s.creditAmount).toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        ₹{Number(s.balance).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          s.reconciliationStatus === 'MATCHED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : s.reconciliationStatus === 'MANUALLY_CLEARED'
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {s.reconciliationStatus}
                        </span>
                        {s.matchedVoucherNo && (
                          <span className="block text-[10px] font-mono text-slate-500 mt-0.5">
                            {s.matchedVoucherNo}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs max-w-xs">
                        {s.reasonNote ? (
                          <span className="text-slate-300 text-[11px] block truncate" title={s.reasonNote}>
                            💬 {s.reasonNote}
                          </span>
                        ) : (
                          <span className="text-slate-600 text-[10px] italic">No remarks recorded</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {s.reconciliationStatus === 'UNRECONCILED' ? (
                            <button
                              onClick={() => handleOpenBrsEdit(s)}
                              className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[10px] inline-flex items-center gap-1 shadow"
                              title="Reconcile and enter reason / details"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Clear / Reconcile</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleOpenBrsEdit(s)}
                              className="px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-semibold inline-flex items-center gap-1"
                              title="Edit clearance status or note"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Edit Status</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 7. LEGACY ERP MIGRATION & CONTINUITY TAB */}
      {/* ============================================================== */}
      {activeTab === 'migration' && migrationData && (
        <div className="space-y-6">
          {/* Migration Verification Banner */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-rose-400" />
                <h3 className="text-base font-bold text-white">Legacy Data Migration & ERP Continuity Framework</h3>
              </div>
              <p className="text-xs text-slate-400">
                Phase 1 Cut-over Opening Balances (Total Debits = Total Credits verification) & Phase 2 Open Customer Invoices, Bills & Active RGPs
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Opening Trial Balance: ₹1,85,40,000 Verified (Debits = Credits)</span>
              </div>
            </div>
          </div>

          {/* Open Items Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Live Document Continuity (Pending Invoices & Active RGPs)</h3>
                <p className="text-xs text-slate-400">Un-cleared entries absorbed from old ERP for seamless operational settlement</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search ref no, party, status..."
                    value={financeSearchTerm}
                    onChange={(e) => setFinanceSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                  {financeSearchTerm && (
                    <button onClick={() => setFinanceSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                  {financeSearchTerm ? `${filteredMigrationRecords.length} of ${migrationData.records?.length || 0} Items` : `${migrationData.records?.length} Continuity Items`}
                </span>
              </div>
            </div>

            <div className="table-scrollbar overflow-x-auto pb-2">
              <table className="min-w-[1200px] w-full table-fixed text-left text-xs">
                <colgroup>
                  <col style={{ width: '200px' }} />
                  <col style={{ width: '180px' }} />
                  <col style={{ width: '240px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '140px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Migration Category</th>
                    <th className="py-3 px-4">Historical Ref No.</th>
                    <th className="py-3 px-4">Party / Vendor Name</th>
                    <th className="py-3 px-4">Pending Debit (Receivable)</th>
                    <th className="py-3 px-4">Pending Credit (Payable)</th>
                    <th className="py-3 px-4">As of Date</th>
                    <th className="py-3 px-4">Operational Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredMigrationRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">
                        No migration records found matching "{financeSearchTerm}".
                        <button onClick={() => setFinanceSearchTerm('')} className="ml-2 text-rose-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : filteredMigrationRecords.map((m: any) => (
                    <tr key={m.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-bold text-white">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.migrationType === 'TRIAL_BALANCE_OPENING' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                          m.migrationType === 'OPEN_CUSTOMER_INVOICE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          m.migrationType === 'OPEN_VENDOR_BILL' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {m.migrationType?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{m.entityReference}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-200">{m.partyName}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        {m.debitAmount > 0 ? `₹${Number(m.debitAmount).toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-rose-400">
                        {m.creditAmount > 0 ? `₹${Number(m.creditAmount).toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {new Date(m.asOfDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                          {m.status}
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

      {/* ============================================================== */}
      {/* MODAL: POST FINANCIAL VOUCHER */}
      {/* ============================================================== */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Post Financial Voucher</h3>
                <p className="text-xs text-slate-400">Record double-entry transaction to General Ledger</p>
              </div>
              <button onClick={() => setIsVoucherModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVoucher} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Voucher Type *</label>
                <select
                  value={voucherType}
                  onChange={(e: any) => setVoucherType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="PAYMENT">Payment Voucher (Supplier / Vendor Payout)</option>
                  <option value="RECEIPT">Receipt Voucher (Customer Advance / Collection)</option>
                  <option value="JOURNAL">Journal Voucher (Depreciation / Provision)</option>
                  <option value="CONTRA">Contra Voucher (Bank to Cash / Cash to Bank)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Debit Account *</label>
                  <input
                    type="text"
                    value={debitAccount}
                    onChange={(e) => setDebitAccount(e.target.value)}
                    placeholder="e.g. Sundry Creditors / Factory Power"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Credit Account *</label>
                  <input
                    type="text"
                    value={creditAccount}
                    onChange={(e) => setCreditAccount(e.target.value)}
                    placeholder="e.g. HDFC Bank / Cash"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Cheque / UTR Ref</label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="e.g. HDFCR520261110001"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Narration / Remarks *</label>
                <textarea
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  rows={3}
                  placeholder="e.g. Advance paid against purchase order PO/26-27/0102 for 12mm IS 2062 steel plates"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsVoucherModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-600/20"
                >
                  Post to General Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTER FIXED ASSET */}
      {/* ============================================================== */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-cyan-400" />
                  <span>Register Capital Fixed Asset</span>
                </h3>
                <p className="text-xs text-slate-400">Initialize asset profile with dual-book depreciation policies</p>
              </div>
              <button onClick={() => setIsAssetModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Asset Description *</label>
                <input
                  type="text"
                  value={assetForm.name}
                  onChange={(e) => setAssetForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Dell Precision 5820 3D CAD Workstation"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Asset Category *</label>
                  <select
                    value={assetForm.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const rate = cat === 'COMPUTERS_IT' ? 40.0 : cat === 'FURNITURE_FIXTURES' ? 10.0 : 15.0;
                      setAssetForm(prev => ({ ...prev, category: cat, rateIncomeTax: rate, rateCompaniesAct: rate }));
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="COMPUTERS_IT">Computers & IT Hardware (40% WDV)</option>
                    <option value="PLANT_MACHINERY">Plant & Heavy Machinery (15% WDV)</option>
                    <option value="FURNITURE_FIXTURES">Furniture & Fixtures (10% WDV)</option>
                    <option value="VEHICLES">Vehicles & Trucks (15% WDV)</option>
                    <option value="OFFICE_EQUIPMENT">Office Equipment (15% WDV)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Acquisition Cost (₹) *</label>
                  <input
                    type="number"
                    value={assetForm.purchaseCost}
                    onChange={(e) => setAssetForm(prev => ({ ...prev, purchaseCost: Number(e.target.value) }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Acquisition Date</label>
                  <input
                    type="date"
                    value={assetForm.purchaseDate}
                    onChange={(e) => setAssetForm(prev => ({ ...prev, purchaseDate: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Invoice Ref</label>
                  <input
                    type="text"
                    value={assetForm.invoiceRef}
                    onChange={(e) => setAssetForm(prev => ({ ...prev, invoiceRef: e.target.value }))}
                    placeholder="e.g. DELL/INV/2026/09"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Plant Location</label>
                  <input
                    type="text"
                    value={assetForm.location}
                    onChange={(e) => setAssetForm(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Assigned Department / User</label>
                  <input
                    type="text"
                    value={assetForm.assignedTo}
                    onChange={(e) => setAssetForm(prev => ({ ...prev, assignedTo: e.target.value }))}
                    placeholder="e.g. Design CAD Team"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              {/* Depreciation Policy & Period Logging */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-cyan-300 flex items-center gap-1.5 text-xs">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    Depreciation Schedule & Policy Logging
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">Companies Act 2013 & IT Rules</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-[11px]">Depreciation Method</label>
                    <select
                      value={assetForm.depreciationMethod}
                      onChange={(e) => setAssetForm(prev => ({ ...prev, depreciationMethod: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs font-semibold"
                    >
                      <option value="WDV">WDV (Written Down Value)</option>
                      <option value="SLM">SLM (Straight Line Method)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-[11px]">Useful Life (Years) *</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={assetForm.usefulLifeYears}
                      onChange={(e) => {
                        const years = Number(e.target.value) || 1;
                        const startDate = new Date(assetForm.depreciationStartDate || assetForm.purchaseDate);
                        const endDate = new Date(startDate);
                        endDate.setFullYear(startDate.getFullYear() + years);
                        setAssetForm(prev => ({
                          ...prev,
                          usefulLifeYears: years,
                          depreciationEndDate: endDate.toISOString().split('T')[0]
                        }));
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-[11px]">Depreciation Rate (%/Yr) *</label>
                    <input
                      type="number"
                      step="0.1"
                      value={assetForm.depreciationRatePercent}
                      onChange={(e) => {
                        const r = Number(e.target.value) || 0;
                        setAssetForm(prev => ({
                          ...prev,
                          depreciationRatePercent: r,
                          rateCompaniesAct: r,
                          rateIncomeTax: r
                        }));
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-cyan-300 font-mono font-bold text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-[11px]">Depreciation Start Date (From) *</label>
                    <input
                      type="date"
                      value={assetForm.depreciationStartDate}
                      onChange={(e) => {
                        const sDate = e.target.value;
                        const startDate = new Date(sDate);
                        const endDate = new Date(startDate);
                        endDate.setFullYear(startDate.getFullYear() + (Number(assetForm.usefulLifeYears) || 10));
                        setAssetForm(prev => ({
                          ...prev,
                          depreciationStartDate: sDate,
                          depreciationEndDate: endDate.toISOString().split('T')[0]
                        }));
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-[11px]">Depreciation End Date (To) *</label>
                    <input
                      type="date"
                      value={assetForm.depreciationEndDate}
                      onChange={(e) => setAssetForm(prev => ({ ...prev, depreciationEndDate: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
                      required
                    />
                  </div>
                </div>

                {/* Live Real-time Calculation Badge */}
                {assetForm.purchaseCost > 0 && (
                  <div className="p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-500/20 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400">Annual Depr.</div>
                      <div className="text-xs font-mono font-bold text-cyan-300">
                        ₹{Math.round(assetForm.purchaseCost * (assetForm.depreciationRatePercent / 100)).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Monthly Depr.</div>
                      <div className="text-xs font-mono font-bold text-emerald-300">
                        ₹{Math.round((assetForm.purchaseCost * (assetForm.depreciationRatePercent / 100)) / 12).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Est. Residual (5%)</div>
                      <div className="text-xs font-mono font-bold text-amber-300">
                        ₹{Math.round(assetForm.purchaseCost * 0.05).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAssetModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold shadow-lg shadow-cyan-600/20"
                >
                  Register in Asset Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: ISSUE GATE PASS */}
      {/* ============================================================== */}
      {isGatePassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Issue Factory Gate Pass</h3>
                <p className="text-xs text-slate-400">Formal transit authorization for materials and machinery</p>
              </div>
              <button onClick={() => setIsGatePassModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGatePass} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Gate Pass Type *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGpType('RETURNABLE')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold ${
                      gpType === 'RETURNABLE' ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    RETURNABLE (RGP)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGpType('NON_RETURNABLE')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold ${
                      gpType === 'NON_RETURNABLE' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    NON-RETURNABLE (NRGP)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Destination Consignee / Party *</label>
                <input
                  type="text"
                  value={gpRecipient}
                  onChange={(e) => setGpRecipient(e.target.value)}
                  placeholder="e.g. Hard Chrome Precision Bhosari / Asian Paints"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Delivery Address *</label>
                <input
                  type="text"
                  value={gpAddress}
                  onChange={(e) => setGpAddress(e.target.value)}
                  placeholder="e.g. Plot 45, MIDC Bhosari, Pune"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Vehicle Number *</label>
                  <input
                    type="text"
                    value={gpVehicle}
                    onChange={(e) => setGpVehicle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Driver Name</label>
                  <input
                    type="text"
                    value={gpDriver}
                    onChange={(e) => setGpDriver(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Materials / Equipment Carried *</label>
                <textarea
                  value={gpItems}
                  onChange={(e) => setGpItems(e.target.value)}
                  rows={2}
                  placeholder="e.g. 2x EN8 Hydraulic Cylinders 60x4200mm for hard-chrome plating"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Purpose of Movement *</label>
                <select
                  value={gpPurpose}
                  onChange={(e) => setGpPurpose(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="HEAT_TREATMENT">Job Work / Heat Treatment / Hard-Chrome Plating</option>
                  <option value="DISPATCH">Commercial Machinery Dispatch to Client Site</option>
                  <option value="CUSTOMER_DEMO">Customer Demonstration / Trial</option>
                  <option value="SCRAP_REMOVAL">Factory Scrap Off-cut Removal</option>
                  <option value="REPAIR">Asset Servicing / Factory Tool Repair</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGatePassModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-600/20"
                >
                  Authorize Gate Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: IMPORT LEGACY OPEN ITEM */}
      {/* ============================================================== */}
      {isMigrationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-rose-400" />
                  <span>Import Legacy ERP Open Item</span>
                </h3>
                <p className="text-xs text-slate-400">Absorb historical pending customer invoices, vendor bills, or active RGPs</p>
              </div>
              <button onClick={() => setIsMigrationModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMigration} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Item Category *</label>
                <select
                  value={migrationForm.migrationType}
                  onChange={(e) => setMigrationForm(prev => ({ 
                    ...prev, 
                    migrationType: e.target.value,
                    isDebit: e.target.value === 'OPEN_CUSTOMER_INVOICE'
                  }))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="OPEN_CUSTOMER_INVOICE">Outstanding Customer Invoice (Sundry Debtor)</option>
                  <option value="OPEN_VENDOR_BILL">Pending Vendor Purchase Bill (Sundry Creditor)</option>
                  <option value="OPEN_RGP">Open Historical Returnable Gate Pass (RGP)</option>
                  <option value="TRIAL_BALANCE_OPENING">Trial Balance Opening Balance</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Old Doc / Voucher No. *</label>
                  <input
                    type="text"
                    value={migrationForm.entityReference}
                    onChange={(e) => setMigrationForm(prev => ({ ...prev, entityReference: e.target.value }))}
                    placeholder="e.g. OLD-INV-2026-095"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    value={migrationForm.amount}
                    onChange={(e) => setMigrationForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Party / Company Name *</label>
                <input
                  type="text"
                  value={migrationForm.partyName}
                  onChange={(e) => setMigrationForm(prev => ({ ...prev, partyName: e.target.value }))}
                  placeholder="e.g. Asian Paints Ltd / Jindal Steel"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Notes / Equipment Details</label>
                <textarea
                  value={migrationForm.notes}
                  onChange={(e) => setMigrationForm(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  placeholder="e.g. Pending 50% dispatch balance for 2T Hand Pallet Truck"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsMigrationModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-lg shadow-rose-600/20"
                >
                  Import to Continuity Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: PRINTABLE GATE PASS */}
      {/* ============================================================== */}
      {viewGatePass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans">
            <div className="flex items-center justify-between border-b pb-4 print:hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gate Pass Document Preview</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('gatepass-printable-document', `Gate_Pass_${viewGatePass.gatePassNo}`)}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Gate Pass</span>
                </button>
                <button onClick={() => setViewGatePass(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Document Container */}
            <div id="gatepass-printable-document" className="space-y-6 print-document-sheet">
              <div className="border-b-2 border-slate-900 pb-4">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">SECURITY GATE PASS</h1>
                <p className="text-xs text-slate-600">
                  ({viewGatePass.type === 'RETURNABLE' ? 'RETURNABLE GATE PASS - RGP' : 'NON-RETURNABLE GATE PASS - NRGP'})
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6 text-xs border-b pb-4">
                <div className="flex items-start gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h3>
                    <p className="text-slate-600 mt-1">Gat No. 124, Wagholi Industrial Area, Pune - 412207, MH</p>
                    <p><strong>Factory Gate:</strong> Main Gate Security Post No. 1</p>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border">
                  <div className="flex justify-between font-bold">
                    <span>Pass No: {viewGatePass.gatePassNo}</span>
                    <span>Date: {new Date(viewGatePass.issueDate).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-2 text-slate-700">
                    <p><strong>Consignee / Party:</strong> {viewGatePass.recipient}</p>
                    <p><strong>Vehicle No:</strong> <span className="font-mono font-bold text-blue-600">{viewGatePass.vehicleNo}</span></p>
                    <p><strong>Driver:</strong> {viewGatePass.driverName}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border space-y-2 text-xs">
                <span className="font-bold text-slate-900">Description of Materials / Equipment:</span>
                <p className="text-slate-800 font-mono">{viewGatePass.itemsSummary}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t"><strong>Purpose of Outward Movement:</strong> {viewGatePass.purpose}</p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-8 text-[11px] text-center border-t text-slate-700">
                <div>
                  <div className="h-10 border-b border-dashed w-32 mx-auto" />
                  <p className="mt-1 font-bold">Prepared By (Store Dept)</p>
                </div>
                <div>
                  <div className="h-10 border-b border-dashed w-32 mx-auto" />
                  <p className="mt-1 font-bold">Security Gate Out-Time & Sign</p>
                </div>
                <div>
                  <div className="h-10 border-b border-dashed w-32 mx-auto" />
                  <p className="mt-1 font-bold">Carrier / Driver Signature</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t print:hidden">
              <button
                type="button"
                onClick={() => printIsolatedElement('gatepass-printable-document', `Gate_Pass_${viewGatePass.gatePassNo}`)}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Gate Pass</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: BANK RECONCILIATION STATEMENT (BRS) CLEARANCE & NOTES */}
      {/* ============================================================== */}
      {brsEditItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-amber-400" />
                  <span>Bank Statement Clearance & Reconciliation</span>
                </h3>
                <p className="text-xs text-slate-400">Match transaction against ERP vouchers or log clearance audit reason</p>
              </div>
              <button onClick={() => setBrsEditItem(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Transaction Overview Card */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span>Date: <strong className="text-white font-mono">{new Date(brsEditItem.transactionDate).toLocaleDateString()}</strong></span>
                <span>Ref / UTR: <strong className="text-cyan-400 font-mono">{brsEditItem.referenceNo || 'N/A'}</strong></span>
              </div>
              <div className="text-slate-200 font-semibold">{brsEditItem.description}</div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-850">
                <span className="text-slate-400">Amount:</span>
                <span className={`font-mono font-bold ${Number(brsEditItem.debitAmount) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {Number(brsEditItem.debitAmount) > 0 ? `Withdrawal ₹${Number(brsEditItem.debitAmount).toLocaleString('en-IN')}` : `Deposit ₹${Number(brsEditItem.creditAmount).toLocaleString('en-IN')}`}
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveBrsStatus} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Reconciliation Clearance Status *</label>
                <select
                  value={brsStatus}
                  onChange={(e) => setBrsStatus(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-semibold"
                >
                  <option value="MATCHED">✅ MATCHED (Cleared & Fully Reconciled)</option>
                  <option value="MANUALLY_CLEARED">🟦 MANUALLY CLEARED (Cleared against Direct Expense/Bank Charge)</option>
                  <option value="UNRECONCILED">⚠️ UNRECONCILED (Pending / In Dispute / Unclear)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Bank Value / Clearance Date</label>
                  <input
                    type="date"
                    value={brsValueDate}
                    onChange={(e) => setBrsValueDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Matched Voucher / UTR Ref</label>
                  <input
                    type="text"
                    value={brsVoucherNo}
                    onChange={(e) => setBrsVoucherNo(e.target.value)}
                    placeholder="e.g. VCH-REC-2026-002"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  Reconciliation Reason / Audit Explanation *
                </label>
                <textarea
                  rows={3}
                  value={brsReasonNote}
                  onChange={(e) => setBrsReasonNote(e.target.value)}
                  placeholder="e.g. Auto-debited by MSEDCL towards monthly industrial electricity substation meter billing; verified against factory consumption."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-amber-500"
                  required
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Mandatory reason explanation logged for Statutory Auditor and Bank Reconciliation Statement.
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setBrsEditItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingBrs}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-lg shadow-amber-600/20 disabled:opacity-50 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isUpdatingBrs ? 'Saving...' : 'Save Clearance & Update BRS'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* AUDIT DELETION REASON MODAL */}
      {/* ============================================================== */}
      <DeleteAuditModal
        isOpen={deleteModalState.isOpen}
        onClose={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmDelete}
        itemType={
          deleteModalState.entityType === 'FINANCIAL_VOUCHER' ? 'Financial Voucher' :
          deleteModalState.entityType === 'FIXED_ASSET' ? 'Fixed Capital Asset' :
          'Security Gate Pass'
        }
        itemNumber={deleteModalState.entityNumber}
        partyName={deleteModalState.partyName}
        amount={deleteModalState.amount}
        isTestEntry={true}
      />
    </div>
  );
};
