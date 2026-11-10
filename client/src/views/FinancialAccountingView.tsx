import React, { useState, useEffect } from 'react';
import axios from 'axios';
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
  Trash2
} from 'lucide-react';
import { FinancialVoucher, GatePass, ChartOfAccounts } from '../types';
import { DeleteAuditModal } from '../components/DeleteAuditModal';

type AccountingTab = 'statements' | 'vouchers' | 'gate-passes' | 'accounts';

export const FinancialAccountingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AccountingTab>('statements');

  const [statements, setStatements] = useState<any>(null);
  const [vouchers, setVouchers] = useState<FinancialVoucher[]>([]);
  const [gatePasses, setGatePasses] = useState<GatePass[]>([]);
  const [accounts, setAccounts] = useState<ChartOfAccounts[]>([]);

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
  const [gpVehicle, setGpVehicle] = useState<string>('MH-12-PQ-3312');
  const [gpDriver, setGpDriver] = useState<string>('Maruti Jadhav');
  const [gpItems, setGpItems] = useState<string>('');
  const [gpPurpose, setGpPurpose] = useState<string>('HEAT_TREATMENT');

  // Printable Gate Pass
  const [viewGatePass, setViewGatePass] = useState<GatePass | null>(null);

  // Audit Deletion Modal State
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    entityType: 'FINANCIAL_VOUCHER' | 'GATE_PASS';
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
      const [stmtRes, vchRes, gpRes, accRes] = await Promise.all([
        axios.get('/api/accounting/financial-statements'),
        axios.get('/api/accounting/vouchers'),
        axios.get('/api/accounting/gate-passes'),
        axios.get('/api/masters/accounts')
      ]);

      if (stmtRes.data) setStatements(stmtRes.data);
      if (vchRes.data.vouchers) setVouchers(vchRes.data.vouchers);
      if (gpRes.data.gatePasses) setGatePasses(gpRes.data.gatePasses);
      if (accRes.data.accounts) setAccounts(accRes.data.accounts);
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

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Financial Accounting, Ledgers & Gate Control (FICO)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
              SAP FICO & Zoho Books Equivalent
            </span>
          </h2>
          <p className="text-xs text-slate-400">Live Double-Entry General Ledger, GST Tax Inflow/Outflow, Financial Statements & Returnable Gate Passes</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setActiveTab('statements')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'statements' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Financial Statements</span>
            </button>

            <button
              onClick={() => setActiveTab('vouchers')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'vouchers' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Vouchers ({vouchers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('gate-passes')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'gate-passes' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Gate Passes ({gatePasses.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('accounts')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'accounts' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Chart of Accounts</span>
            </button>
          </div>

          <button
            onClick={() => setIsVoucherModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Post Voucher</span>
          </button>
        </div>
      </div>

      {/* 1. FINANCIAL STATEMENTS TAB */}
      {activeTab === 'statements' && statements && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">B2B Manufacturing Revenue</span>
              <div className="text-xl font-bold text-emerald-400 font-mono">
                ₹{statements.summary?.totalSalesRevenue.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">From Confirmed Machinery Invoices</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Raw Material Inflow Cost (P2P)</span>
              <div className="text-xl font-bold text-rose-400 font-mono">
                ₹{statements.summary?.totalRawMaterialExpense.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Steel Plates, Hydraulics & Motors</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Gross Manufacturing Margin</span>
              <div className="text-xl font-bold text-cyan-400 font-mono">
                ₹{statements.summary?.grossProfit.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Sales less Raw Material COGS</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400 font-medium">Net GST Liability (GSTR-3B)</span>
              <div className="text-xl font-bold text-amber-400 font-mono">
                ₹{statements.summary?.gstPayableNet.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500">Output GST less Input Tax Credit (ITC)</p>
            </div>
          </div>

          {/* GST Inflow vs Outflow Register */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-amber-400" />
                  <span>GST Reconciliation & Input Tax Credit (ITC) Register</span>
                </h3>
                <p className="text-xs text-slate-400">Section 16 CGST Act compliance: Outward Tax on Machinery vs Inward Input Tax Credit on Raw Steel</p>
              </div>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-bold">
                GSTR-1 & 3B Compliant
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-400">Total Output GST Collected:</span>
                <div className="text-lg font-bold text-white">₹{statements.summary?.totalGstCollected.toLocaleString('en-IN')}</div>
                <div className="text-[10px] text-slate-500">CGST (9%) + SGST (9%) on Finished Machinery</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-400">Input Tax Credit (ITC) on Purchases:</span>
                <div className="text-lg font-bold text-emerald-400">₹{statements.summary?.totalInputGst.toLocaleString('en-IN')}</div>
                <div className="text-[10px] text-slate-500">Credited from Jindal Steel & Wipro Hydraulics bills</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-400">Net Tax Payable by Cash/Bank:</span>
                <div className="text-lg font-bold text-amber-400">₹{statements.summary?.gstPayableNet.toLocaleString('en-IN')}</div>
                <div className="text-[10px] text-slate-500">Payable via PMT-06 electronic cash ledger</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. VOUCHERS TAB */}
      {activeTab === 'vouchers' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">General Ledger Vouchers & Journal Register</h3>
              <p className="text-xs text-slate-400">Payments, receipts, contra cash-bank transfers, and monthly depreciation journal adjustments</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{vouchers.length} Vouchers</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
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
                {vouchers.map((v) => (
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

      {/* 3. GATE PASSES TAB */}
      {activeTab === 'gate-passes' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-400" />
                <span>Security Gate In/Out Passes (RGP & NRGP)</span>
              </h3>
              <p className="text-xs text-slate-400">Returnable gate passes for outside heat treatment/machining & Non-returnable gate passes for machine delivery</p>
            </div>
            <button
              onClick={() => setIsGatePassModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Issue Gate Pass</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Gate Pass No.</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Destination / Party</th>
                  <th className="py-3 px-4">Vehicle & Driver</th>
                  <th className="py-3 px-4">Items Carried</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {gatePasses.map((gp) => (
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
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">{gp.purpose}</td>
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

      {/* 4. CHART OF ACCOUNTS TAB */}
      {activeTab === 'accounts' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Chart of Accounts & General Ledger Heads</h3>
              <p className="text-xs text-slate-400">Assets, Liabilities, Direct Incomes, Direct Expenses, Duties & Taxes</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{accounts.length} Ledgers</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Account Code</th>
                  <th className="py-3 px-4">Ledger Account Name</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Opening Balance</th>
                  <th className="py-3 px-4 text-right">Current Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {accounts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{a.accountCode}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{a.accountName}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                        {a.groupType.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">₹{a.openingBalance.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">₹{a.currentBalance.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE VOUCHER MODAL */}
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
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-semibold"
                >
                  <option value="PAYMENT">PAYMENT (Vendor Bill / Expense Payment)</option>
                  <option value="RECEIPT">RECEIPT (Customer Advance / Balance Receipt)</option>
                  <option value="JOURNAL">JOURNAL (Adjustment / Depreciation / Accrual)</option>
                  <option value="CONTRA">CONTRA (Cash $\leftrightarrow$ Bank Transfer)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Debit Account (Receives Value) *</label>
                <input
                  type="text"
                  required
                  value={debitAccount}
                  onChange={(e) => setDebitAccount(e.target.value)}
                  placeholder="e.g. Jindal Steel & Power Ltd. (Sundry Creditors)"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Credit Account (Gives Value) *</label>
                <input
                  type="text"
                  required
                  value={creditAccount}
                  onChange={(e) => setCreditAccount(e.target.value)}
                  placeholder="e.g. HDFC Bank Current A/c - 50200012345678"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Cheque / UTR / Reference</label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="NEFT-994821"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Narration / Description *</label>
                <textarea
                  rows={2}
                  required
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  placeholder="Part payment towards invoice..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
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
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold shadow-lg shadow-indigo-600/20"
                >
                  Post Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE GATE PASS MODAL */}
      {isGatePassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Issue Security Gate Pass</h3>
                <p className="text-xs text-slate-400">Controls factory inward/outward vehicle movement</p>
              </div>
              <button onClick={() => setIsGatePassModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGatePass} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Gate Pass Type *</label>
                <select
                  value={gpType}
                  onChange={(e: any) => setGpType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-semibold"
                >
                  <option value="RETURNABLE">RETURNABLE (RGP - Outside Job Work / Heat Treatment)</option>
                  <option value="NON_RETURNABLE">NON-RETURNABLE (NRGP - Machine Dispatch / Scrap)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Destination Party / Client *</label>
                <input
                  type="text"
                  required
                  value={gpRecipient}
                  onChange={(e) => setGpRecipient(e.target.value)}
                  placeholder="e.g. Apex Heat Treaters Pvt. Ltd., Bhosari"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Vehicle Number *</label>
                  <input
                    type="text"
                    required
                    value={gpVehicle}
                    onChange={(e) => setGpVehicle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Driver Name *</label>
                  <input
                    type="text"
                    required
                    value={gpDriver}
                    onChange={(e) => setGpDriver(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Items Carried Out *</label>
                <textarea
                  rows={2}
                  required
                  value={gpItems}
                  onChange={(e) => setGpItems(e.target.value)}
                  placeholder="e.g. 4 Nos Fabricated Mast Guide Rails for Induction Hardening"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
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

      {/* PRINTABLE GATE PASS MODAL */}
      {viewGatePass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">SECURITY GATE PASS</h1>
                <p className="text-xs text-slate-600">({viewGatePass.type === 'RETURNABLE' ? 'RETURNABLE GATE PASS - RGP' : 'NON-RETURNABLE GATE PASS - NRGP'})</p>
              </div>
              <button onClick={() => setViewGatePass(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6 text-xs border-b pb-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h3>
                <p className="text-slate-600 mt-1">Gat No. 124, Wagholi Industrial Area, Pune - 412207, MH</p>
                <p><strong>Factory Gate:</strong> Main Gate Security Post No. 1</p>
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

            {/* Items Carried */}
            <div className="p-4 rounded-xl bg-slate-50 border space-y-2 text-xs">
              <span className="font-bold text-slate-900">Description of Materials / Equipment:</span>
              <p className="text-slate-800 font-mono">{viewGatePass.itemsSummary}</p>
              <p className="text-[11px] text-slate-500 pt-1 border-t"><strong>Purpose of Outward Movement:</strong> {viewGatePass.purpose}</p>
            </div>

            {/* Signatures */}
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

            <div className="flex justify-end gap-3 pt-4 border-t print:hidden">
              <button
                onClick={() => window.print()}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Gate Pass</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT DELETION REASON MODAL */}
      <DeleteAuditModal
        isOpen={deleteModalState.isOpen}
        onClose={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmDelete}
        itemType={deleteModalState.entityType === 'FINANCIAL_VOUCHER' ? 'Financial Voucher' : 'Security Gate Pass'}
        itemNumber={deleteModalState.entityNumber}
        partyName={deleteModalState.partyName}
        amount={deleteModalState.amount}
        isTestEntry={true}
      />
    </div>
  );
};
