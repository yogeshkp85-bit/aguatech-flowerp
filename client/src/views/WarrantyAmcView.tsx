import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  MessageSquare, 
  Plus, 
  Wrench, 
  AlertCircle,
  FileCheck,
  Send,
  X,
  CreditCard,
  FileText,
  Printer,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Building,
  Calendar,
  Check,
  DollarSign,
  Layers,
  Sparkles
} from 'lucide-react';
import { WarrantyRecord, AmcContract, ServiceTicket } from '../types';

export const WarrantyAmcView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'warranty' | 'amc' | 'tickets' | 'payments'>('amc');
  
  const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
  const [amcs, setAmcs] = useState<AmcContract[]>([]);
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);

  // Payment Recovery State
  const [receivables, setReceivables] = useState<any[]>([]);
  const [receivablesSummary, setReceivablesSummary] = useState<any>({
    totalInvoices: 0,
    totalReceivable: 0,
    overdueTotal: 0,
    currentBucket: 0,
    bucket_1_15: 0,
    bucket_16_30: 0,
    bucket_31_60: 0,
    bucket_60_plus: 0
  });
  const [selectedPaymentReminder, setSelectedPaymentReminder] = useState<any | null>(null);
  const [reminderStage, setReminderStage] = useState<number>(1);
  const [reminderNotes, setReminderNotes] = useState<string>('');
  const [sendingReminder, setSendingReminder] = useState<boolean>(false);
  const [reminderSuccess, setReminderSuccess] = useState<string | null>(null);

  const [sendingAmcId, setSendingAmcId] = useState<string | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState<boolean>(false);

  // New ticket state
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [issueDescription, setIssueDescription] = useState<string>('');
  const [severity, setSeverity] = useState<string>('HIGH');

  // New AMC Contract Modal State
  const [isAmcModalOpen, setIsAmcModalOpen] = useState<boolean>(false);
  const [amcFormData, setAmcFormData] = useState({
    customerName: '',
    customerCompany: '',
    customerPhone: '',
    customerEmail: '',
    contractType: 'COMPREHENSIVE',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
    contractValue: 45000,
    billingTerms: 'Quarterly in Advance (25% every 3 months)',
    preventiveVisitsCount: 4,
    equipmentFleet: [
      { model: '1.5T Full Electric Stacker (AG-STK-1530)', serialNumber: 'AG-STK-2025-0019', location: 'Warehouse Bay 3', year: '2025', condition: 'Good' },
      { model: '2.0T Hydraulic Scissor Lift (AG-SLT-2000)', serialNumber: 'AG-SLT-2024-0044', location: 'Assembly Line 1', year: '2024', condition: 'Operational' }
    ],
    includedSpares: 'Piston rod wiper seals, O-rings, return-line hydraulic oil filters, grease lubrication, pendant push-button switches, contactor kits',
    excludedSpares: 'Traction batteries, battery chargers, physical vehicular crash damage, structure deformation due to overload',
    visitSchedule: [
      { quarter: 'Q1 (Month 3)', plannedDate: '2026-06-15', engineer: 'Ramesh Patil', status: 'SCHEDULED' },
      { quarter: 'Q2 (Month 6)', plannedDate: '2026-09-15', engineer: 'Sandeep Shinde', status: 'SCHEDULED' },
      { quarter: 'Q3 (Month 9)', plannedDate: '2026-12-15', engineer: 'Ramesh Patil', status: 'SCHEDULED' },
      { quarter: 'Q4 (Month 12)', plannedDate: '2027-03-15', engineer: 'Field Service Lead', status: 'SCHEDULED' }
    ]
  });

  // Warranty Certificate Modal State
  const [selectedCertificateWarranty, setSelectedCertificateWarranty] = useState<WarrantyRecord | null>(null);

  useEffect(() => {
    fetchData();
    fetchReceivables();
  }, []);

  const fetchData = async () => {
    try {
      const [wRes, aRes, tRes] = await Promise.all([
        axios.get('/api/warranty/warranties'),
        axios.get('/api/warranty/amcs'),
        axios.get('/api/warranty/tickets')
      ]);

      if (wRes.data.warranties) setWarranties(wRes.data.warranties);
      if (aRes.data.amcs) setAmcs(aRes.data.amcs);
      if (tRes.data.tickets) setTickets(tRes.data.tickets);
    } catch (err) {
      console.error('Failed to fetch warranty/AMC data:', err);
    }
  };

  const fetchReceivables = async () => {
    try {
      const res = await axios.get('/api/warranty/payment-recovery/receivables');
      if (res.data.items) setReceivables(res.data.items);
      if (res.data.summary) setReceivablesSummary(res.data.summary);
    } catch (err) {
      console.error('Failed to fetch receivables:', err);
    }
  };

  const handleSendAmcRenewalAlert = async (amc: AmcContract) => {
    setSendingAmcId(amc.id);
    try {
      const res = await axios.post(`/api/warranty/amcs/${amc.id}/send-renewal-alert`);
      alert(`Automated WhatsApp AMC Renewal Notice successfully dispatched to ${amc.customerName} (${amc.customerPhone})!`);
      fetchData();
    } catch (err: any) {
      alert(`Error sending renewal notice: ${err.message}`);
    } finally {
      setSendingAmcId(null);
    }
  };

  const handleCreateTicket = async () => {
    if (!customerName || !issueDescription) {
      alert('Please enter customer name and issue description');
      return;
    }

    try {
      await axios.post('/api/warranty/tickets', {
        customerName,
        customerPhone,
        issueDescription,
        severity
      });

      alert('Service breakdown ticket registered and assigned to field service engineer!');
      setIsTicketModalOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setIssueDescription('');
      fetchData();
    } catch (err: any) {
      alert(`Error creating ticket: ${err.message}`);
    }
  };

  const handleCreateAmcContract = async () => {
    if (!amcFormData.customerName.trim() || !amcFormData.contractValue) {
      alert('Please enter customer name and contract value.');
      return;
    }

    try {
      await axios.post('/api/warranty/amcs', amcFormData);
      alert('Enterprise Multi-Equipment AMC Contract registered successfully!');
      setIsAmcModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(`Error creating AMC Contract: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSendPaymentReminder = async () => {
    if (!selectedPaymentReminder) return;
    try {
      setSendingReminder(true);
      const res = await axios.post('/api/warranty/payment-recovery/send-reminder', {
        invoiceId: selectedPaymentReminder.id,
        recipientEmail: selectedPaymentReminder.customerEmail,
        recipientPhone: selectedPaymentReminder.customerPhone,
        stage: reminderStage,
        customNotes: reminderNotes
      });

      setReminderSuccess(`Reminder dispatched: ${res.data.message}`);
      setTimeout(() => {
        setReminderSuccess(null);
        setSelectedPaymentReminder(null);
      }, 3500);
      fetchReceivables();
    } catch (err: any) {
      alert(`Error dispatching reminder: ${err.response?.data?.error || err.message}`);
    } finally {
      setSendingReminder(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Post-Sales, Warranty & AMC Service Hub</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              Enterprise Lifecycle & Recovery
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Multi-equipment warranties, comprehensive enterprise AMC fleet contracts, field ticketing & automated polite payment recovery.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs gap-1">
          <button
            onClick={() => setActiveTab('amc')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'amc' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>AMC Contracts ({amcs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('warranty')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'warranty' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Active Warranties ({warranties.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'tickets' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Service Desk ({tickets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'payments' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payment Recovery ({receivables.length})</span>
          </button>
        </div>
      </div>

      {/* 1. AMC Management Tab */}
      {activeTab === 'amc' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Smart AMC Retention Engine: </strong>
                Contracts expiring within 30 days trigger automated WhatsApp & Email renewal quotations directly to client maintenance leads.
              </span>
            </div>
            <button
              onClick={() => setIsAmcModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-600/30 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ New Multi-Equipment AMC</span>
            </button>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Contract No.</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Contract Type</th>
                  <th className="py-3 px-4">Fleet Covered</th>
                  <th className="py-3 px-4">Contract Value</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">PM Visits</th>
                  <th className="py-3 px-4">Renewal Status</th>
                  <th className="py-3 px-4 text-right">Autonomous Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {amcs.map((amc: any) => {
                  let fleetCount = 1;
                  try {
                    if (amc.equipmentFleetJson) {
                      const fleet = JSON.parse(amc.equipmentFleetJson);
                      if (Array.isArray(fleet)) fleetCount = fleet.length;
                    }
                  } catch (e) {}

                  return (
                    <tr key={amc.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{amc.contractNumber}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{amc.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{amc.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-300 border border-slate-700">
                          {amc.contractType || 'COMPREHENSIVE'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200">
                          {fleetCount > 1 ? `${fleetCount} Equipment Fleet` : (amc.machineSerial?.product?.name || '1 Equipment')}
                        </div>
                        <div className="font-mono text-[10px] text-emerald-400">
                          {amc.machineSerial?.serialNumber || 'Fleet Covered'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white">
                        ₹{amc.contractValue.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {new Date(amc.endDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {amc.visitsDoneCount} / {amc.preventiveVisitsCount} Completed
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          amc.renewalStatus === 'EXPIRING_SOON'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {amc.renewalStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleSendAmcRenewalAlert(amc)}
                          disabled={sendingAmcId === amc.id}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[11px] flex items-center gap-1.5 ml-auto shadow-md shadow-amber-600/20"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{sendingAmcId === amc.id ? 'Sending...' : 'Send Renewal'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Warranties Tab */}
      {activeTab === 'warranty' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Factory Warranty Assurance: </strong>
                All dispatched equipment includes 12 months comprehensive warranty against manufacturing defects. Real-time countdown tracks warranty validity.
              </span>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Serial Number</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Equipment Model</th>
                  <th className="py-3 px-4">Dispatch & Start</th>
                  <th className="py-3 px-4">Warranty End</th>
                  <th className="py-3 px-4">Timeline Countdown</th>
                  <th className="py-3 px-4 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {warranties.map((w) => {
                  const daysLeft = Math.ceil((new Date(w.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  const isExpiring = daysLeft > 0 && daysLeft <= 60;
                  const isExpired = daysLeft <= 0;

                  return (
                    <tr key={w.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        {w.machineSerial?.serialNumber || 'AG-MACH-SERIAL'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{w.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{w.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-200">{w.machineSerial?.product?.name || 'MHE Equipment'}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {new Date(w.startDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400 font-semibold">
                        {new Date(w.endDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                          isExpired
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : isExpiring
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        }`}>
                          {isExpired ? 'EXPIRED' : isExpiring ? `EXPIRING (${daysLeft}d left)` : `ACTIVE (${daysLeft}d left)`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedCertificateWarranty(w)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1.5 ml-auto shadow-md"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Warranty Certificate</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Service Tickets Tab */}
      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-white text-sm">Active Field Service & Breakdown Tickets</h3>
            <button
              onClick={() => setIsTicketModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Raise Service Ticket</span>
            </button>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Ticket No.</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Reported Issue</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Assigned Engineer</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{t.ticketNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{t.customerName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{t.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 max-w-xs">{t.issueDescription}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        t.severity === 'CRITICAL' || t.severity === 'HIGH'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {t.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{t.technicianName || 'Field Service Team'}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Payment Recovery Hub Tab */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* Receivables Summary Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-slate-400 font-semibold">Total Outstanding</div>
              <div className="text-xl font-bold text-white mt-1">
                ₹{receivablesSummary.totalReceivable?.toLocaleString('en-IN') || '0'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{receivablesSummary.totalInvoices || 0} Total Invoices</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-amber-400 font-semibold">Overdue (1 - 30 Days)</div>
              <div className="text-xl font-bold text-amber-400 mt-1">
                ₹{((receivablesSummary.bucket_1_15 || 0) + (receivablesSummary.bucket_16_30 || 0)).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Stage 1 & 2 Polite Reminders</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-rose-400 font-semibold">Critical Overdue (&gt; 30 Days)</div>
              <div className="text-xl font-bold text-rose-400 mt-1">
                ₹{((receivablesSummary.bucket_31_60 || 0) + (receivablesSummary.bucket_60_plus || 0)).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-rose-400/80 mt-1">Stage 3 & 4 Escalation Notices</div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="text-xs text-emerald-400 font-semibold">Current (Not Overdue)</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">
                ₹{receivablesSummary.currentBucket?.toLocaleString('en-IN') || '0'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Within Credit Days</div>
            </div>
          </div>

          {/* Outstanding Invoices Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Invoice No.</th>
                  <th className="py-3 px-4">Client Company</th>
                  <th className="py-3 px-4">Customer PO Ref</th>
                  <th className="py-3 px-4">Assigned Sales / Rep</th>
                  <th className="py-3 px-4">Total Amount</th>
                  <th className="py-3 px-4">Balance Outstanding</th>
                  <th className="py-3 px-4">Aging / Overdue</th>
                  <th className="py-3 px-4 text-right">Recovery Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {receivables.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">{r.invoiceNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{r.customerCompany || r.customerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{r.customerPoNumber}</td>
                    <td className="py-3.5 px-4 text-slate-300">{r.assignedSalesRep}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">₹{r.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                      ₹{r.balanceAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        r.overdueDays > 30
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                          : r.overdueDays > 0
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}>
                        {r.overdueDays > 0 ? `${r.overdueDays} Days Overdue` : 'Current (On Time)'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedPaymentReminder(r);
                          setReminderStage(r.overdueDays > 30 ? 4 : r.overdueDays > 15 ? 3 : r.overdueDays > 0 ? 2 : 1);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1.5 ml-auto shadow-md shadow-indigo-600/30"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Polite Reminder</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Polite Payment Reminder Dispatcher */}
      {selectedPaymentReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">Automated Polite Payment Follow-up</h3>
              </div>
              <button onClick={() => setSelectedPaymentReminder(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {reminderSuccess && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{reminderSuccess}</span>
              </div>
            )}

            {/* Invoice Info Header */}
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400">Customer:</span> <strong className="text-white">{selectedPaymentReminder.customerCompany}</strong>
              </div>
              <div>
                <span className="text-slate-400">Invoice Ref:</span> <strong className="text-indigo-400">{selectedPaymentReminder.invoiceNumber}</strong>
              </div>
              <div>
                <span className="text-slate-400">PO Ref:</span> <span className="text-slate-300 font-mono">{selectedPaymentReminder.customerPoNumber}</span>
              </div>
              <div>
                <span className="text-slate-400">Balance Payable:</span> <strong className="text-amber-400">₹{selectedPaymentReminder.balanceAmount.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* Select Reminder Stage */}
            <div className="space-y-2 text-xs">
              <label className="text-slate-300 font-semibold block">Select Polite Reminder Tone & Cadence:</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {[
                  { stage: 1, title: 'Stage 1: Pre-Due Courtesy', desc: 'Courteous advisory 3 days before payment due' },
                  { stage: 2, title: 'Stage 2: Due Date Follow-up', desc: 'Helpful inquiry regarding paperwork or payment run' },
                  { stage: 3, title: 'Stage 3: Reconciliation', desc: 'Formal accounts inquiry for 15+ days overdue' },
                  { stage: 4, title: 'Stage 4: Executive Escalation', desc: 'Firm notice to avoid PM visit / service holds' }
                ].map((s) => (
                  <button
                    key={s.stage}
                    type="button"
                    onClick={() => setReminderStage(s.stage)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      reminderStage === s.stage
                        ? 'bg-indigo-600/30 border-indigo-500 text-white shadow'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-xs">{s.title}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Live Message Preview */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
              <div className="font-semibold text-slate-300">Email Preview Content:</div>
              <div className="text-[11px] text-slate-400 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                {reminderStage === 1 && (
                  <p>Gentle courtesy intimation that invoice {selectedPaymentReminder.invoiceNumber} for ₹{selectedPaymentReminder.balanceAmount.toLocaleString('en-IN')} is falling due soon. AEPL bank coordinates attached for easy clearance.</p>
                )}
                {reminderStage === 2 && (
                  <p>Inquiry regarding status of invoice {selectedPaymentReminder.invoiceNumber}. Kindly confirm if any supporting PDI / DC documentation is required to release payment.</p>
                )}
                {reminderStage === 3 && (
                  <p>Accounts reconciliation request for overdue invoice {selectedPaymentReminder.invoiceNumber}. Please advise the tentative payment release date.</p>
                )}
                {reminderStage === 4 && (
                  <p>Executive escalation: Invoice {selectedPaymentReminder.invoiceNumber} remains pending &gt; 30 days. Clearance requested to prevent PM visit or warranty dispatch holds.</p>
                )}
                <div className="mt-2 text-emerald-400 font-mono text-[10px]">
                  ✓ Automatically includes AEPL HDFC Bank Account: 50200064892145 (IFSC: HDFC0001812)
                </div>
              </div>
            </div>

            <div>
              <label className="text-slate-400 text-xs font-semibold block mb-1">Optional Personalized Note:</label>
              <input
                type="text"
                value={reminderNotes}
                onChange={(e) => setReminderNotes(e.target.value)}
                placeholder="e.g. As discussed with Mr. Sharma over phone yesterday..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedPaymentReminder(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendPaymentReminder}
                disabled={sendingReminder}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingReminder ? 'Dispatching...' : 'Dispatch Polite Reminder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: New Enterprise Multi-Equipment AMC Contract */}
      {isAmcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">New Enterprise Multi-Equipment AMC Agreement</h3>
              </div>
              <button onClick={() => setIsAmcModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Customer / Company Name *</label>
                  <input
                    type="text"
                    value={amcFormData.customerName}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerName: e.target.value })}
                    placeholder="e.g. Tata AutoComp Systems Ltd"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Contact Phone *</label>
                  <input
                    type="text"
                    value={amcFormData.customerPhone}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerPhone: e.target.value })}
                    placeholder="+91-9822301760"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Contract Type</label>
                  <select
                    value={amcFormData.contractType}
                    onChange={(e) => setAmcFormData({ ...amcFormData, contractType: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  >
                    <option value="COMPREHENSIVE">Comprehensive (CAMC)</option>
                    <option value="NON_COMPREHENSIVE">Non-Comprehensive (Labor Only)</option>
                    <option value="SAFETY_AUDIT">Mandatory Safety & Proof Audit</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Total Contract Value (₹) *</label>
                  <input
                    type="number"
                    value={amcFormData.contractValue}
                    onChange={(e) => setAmcFormData({ ...amcFormData, contractValue: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Billing Terms</label>
                  <input
                    type="text"
                    value={amcFormData.billingTerms}
                    onChange={(e) => setAmcFormData({ ...amcFormData, billingTerms: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              {/* Multi-Equipment Fleet List */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Covered Equipment Fleet ({amcFormData.equipmentFleet.length} Machines):</span>
                  <button
                    type="button"
                    onClick={() => setAmcFormData({
                      ...amcFormData,
                      equipmentFleet: [
                        ...amcFormData.equipmentFleet,
                        { model: 'Hydraulic Goods Lift', serialNumber: 'AG-GL-2024-0012', location: 'Plant G+2', year: '2024', condition: 'Operational' }
                      ]
                    })}
                    className="text-[10px] text-cyan-400 hover:underline"
                  >
                    + Add Equipment Row
                  </button>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {amcFormData.equipmentFleet.map((eq, idx) => (
                    <div key={idx} className="grid grid-cols-4 gap-2 bg-slate-950 p-2 rounded-lg text-[11px] font-mono">
                      <div className="truncate text-slate-200">{eq.model}</div>
                      <div className="text-emerald-400">{eq.serialNumber}</div>
                      <div className="text-slate-400 truncate">{eq.location}</div>
                      <div className="text-cyan-300">{eq.condition}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Spares Inclusions / Exclusions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Included Spares (Diversification)</label>
                  <textarea
                    rows={2}
                    value={amcFormData.includedSpares}
                    onChange={(e) => setAmcFormData({ ...amcFormData, includedSpares: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Excluded Spares & Abuse</label>
                  <textarea
                    rows={2}
                    value={amcFormData.excludedSpares}
                    onChange={(e) => setAmcFormData({ ...amcFormData, excludedSpares: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-[11px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsAmcModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateAmcContract}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Register AMC Agreement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Printable Warranty Certificate */}
      {selectedCertificateWarranty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto animate-fade-in print:p-0">
            {/* Certificate Header */}
            <div className="border-b-2 border-blue-900 pb-4 flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-blue-950 uppercase">
                  Aguatech Engineers Pvt. Ltd.
                </h1>
                <p className="text-xs text-slate-600">Register Office & Works: Wagholi, Pune – 412207, Maharashtra, India</p>
                <p className="text-[10px] text-slate-500 font-mono">GSTIN: 27AAMCA1592J1ZZ | CIN: U29100PN2021PTC206352</p>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono font-bold text-blue-900 uppercase">Official Factory Certificate</div>
                <div className="text-sm font-bold font-mono text-emerald-700">
                  {selectedCertificateWarranty.certificateNumber || 'AEPL/WC/2026-27/001'}
                </div>
              </div>
            </div>

            <div className="text-center py-2">
              <h2 className="text-lg font-black tracking-widest text-slate-800 uppercase border-y border-slate-200 py-1">
                Certificate of Manufacturer Warranty
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-slate-500">Issued To Client:</span>
                <div className="font-bold text-sm text-slate-900">{selectedCertificateWarranty.customerName}</div>
                <div className="text-slate-600 font-mono">{selectedCertificateWarranty.customerPhone}</div>
              </div>
              <div className="space-y-1">
                <span className="text-slate-500">Equipment Details:</span>
                <div className="font-bold text-sm text-blue-900">
                  {selectedCertificateWarranty.machineSerial?.product?.name || 'Material Handling Equipment'}
                </div>
                <div className="font-mono font-bold text-emerald-700">
                  Machine S/N: {selectedCertificateWarranty.machineSerial?.serialNumber || 'AG-STK-2026-0038'}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-2 text-xs text-center">
              <div>
                <span className="text-slate-500 text-[10px] block">Warranty Commencement</span>
                <strong className="text-slate-800 font-mono">
                  {new Date(selectedCertificateWarranty.startDate).toLocaleDateString()}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block">Standard Duration</span>
                <strong className="text-blue-900 font-mono">12 Calendar Months</strong>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block">Expiration Date</span>
                <strong className="text-emerald-700 font-mono">
                  {new Date(selectedCertificateWarranty.endDate).toLocaleDateString()}
                </strong>
              </div>
            </div>

            <div className="text-[11px] text-slate-600 space-y-2 leading-relaxed border-t border-slate-200 pt-4">
              <div className="font-bold text-slate-800">Standard Scope & Warranty Terms:</div>
              <p>1. This certificate guarantees the covered equipment against manufacturing defects in structural fabrication weldments, hydraulic cylinders, power pack valves, and contactor logic under standard rated capacity.</p>
              <p>2. Pre-Dispatch Proof Load Inspection (PDI) at 125% safe working capacity verified at Aguatech Wagholi plant prior to clearance.</p>
              <p>3. Exclusions: Collision damage, incorrect hydraulic oil grades, operator physical abuse, or running electric motors without neutral/earth connection.</p>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-slate-200 text-xs">
              <div>
                <div className="w-16 h-16 border-2 border-emerald-600 rounded-lg flex items-center justify-center font-mono text-[9px] text-emerald-700 font-bold text-center leading-tight">
                  AEPL<br/>SEAL<br/>VERIFIED
                </div>
              </div>
              <div className="text-right space-y-1">
                <div className="text-slate-400 font-mono">For Aguatech Engineers Pvt. Ltd.</div>
                <div className="font-bold text-slate-800 pt-4">Authorized Quality Signatory</div>
                <div className="text-[10px] text-slate-500">Works: Wagholi, Pune – 412207</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedCertificateWarranty(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Raise Breakdown Service Ticket */}
      {isTicketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Raise Breakdown / Service Ticket</h3>
              <button onClick={() => setIsTicketModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-400 block mb-1">Customer / Plant Name *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tata AutoComp Systems"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91-XXXXXXXXXX"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Severity Level</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="CRITICAL">Critical (Machine Breakdown / Plant Stoppage)</option>
                  <option value="HIGH">High (Hydraulic Leakage / Electrical Glitch)</option>
                  <option value="MEDIUM">Medium (Scheduled PM Visit / Roller Wear)</option>
                  <option value="LOW">Low (Cosmetic / Manual Query)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Issue Description *</label>
                <textarea
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe machine symptom, error code, or required spare parts..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setIsTicketModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTicket}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                Register & Dispatch Engineer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
