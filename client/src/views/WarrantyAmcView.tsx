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
  Sparkles,
  Trash2,
  Edit3,
  PhoneCall,
  Mail,
  MapPin,
  UserCheck,
  Factory,
  Share2,
  Search,
  Filter,
  User,
  ExternalLink
} from 'lucide-react';
import { WarrantyRecord, AmcContract, ServiceTicket, CustomerMaster, EmployeeMaster } from '../types';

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

  // Master Data
  const [customers, setCustomers] = useState<CustomerMaster[]>([]);
  const [employees, setEmployees] = useState<EmployeeMaster[]>([]);

  // Ticket Status Filter
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'ALL' | 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED'>('ALL');

  // Service Head Ticket Allocation & Management Modal State
  const [managingTicket, setManagingTicket] = useState<ServiceTicket | null>(null);
  const [ticketManageForm, setTicketManageForm] = useState({
    status: 'ASSIGNED',
    technicianName: '',
    engineerPhone: '',
    scheduledVisitDate: '',
    serviceHeadNotes: '',
    rootCause: '',
    workDoneSummary: '',
    resolutionNotes: ''
  });
  const [savingTicket, setSavingTicket] = useState(false);

  // New Ticket Form State
  const [ticketFormData, setTicketFormData] = useState({
    selectedCustomerId: '',
    customerName: '',
    customerCompany: '',
    contactPerson: '',
    customerPhone: '',
    customerEmail: '',
    siteAddress: '',
    equipmentModel: '',
    machineSerialNo: '',
    severity: 'CRITICAL',
    issueDescription: '',
    raisedByName: 'Sales / Service Desk',
    technicianName: '',
    engineerPhone: '',
    scheduledVisitDate: '',
    serviceHeadNotes: ''
  });

  // Printable AMC Agreement Modal State & Dispatch
  const [selectedPrintAmc, setSelectedPrintAmc] = useState<AmcContract | null>(null);
  const [dispatchingAmc, setDispatchingAmc] = useState(false);

  // Enhanced AMC Contract Modal State
  const [isAmcModalOpen, setIsAmcModalOpen] = useState<boolean>(false);
  const [amcFormData, setAmcFormData] = useState({
    selectedCustomerId: '',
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
    breakdownVisitsIncluded: 'Unlimited Priority Breakdown Calls',
    responseTimeSla: 'Within 4 Hours (Pune Industrial Area)',
    equipmentFleet: [
      { model: '1.5T Full Electric Stacker (AG-STK-1530)', serialNumber: 'AG-STK-2025-0019', location: 'Warehouse Bay 3', specs: '1500 Kg @ 3000mm Lift', condition: 'Good' },
      { model: '2.0T Hydraulic Scissor Lift (AG-SLT-2000)', serialNumber: 'AG-SLT-2024-0044', location: 'Assembly Line 1', specs: '2000 Kg @ 6000mm Lift', condition: 'Operational' }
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
      const [wRes, aRes, tRes, cRes, eRes] = await Promise.all([
        axios.get('/api/warranty/warranties'),
        axios.get('/api/warranty/amcs'),
        axios.get('/api/warranty/tickets'),
        axios.get('/api/masters/customers'),
        axios.get('/api/masters/employees')
      ]);

      if (wRes.data.warranties) setWarranties(wRes.data.warranties);
      if (aRes.data.amcs) setAmcs(aRes.data.amcs);
      if (tRes.data.tickets) setTickets(tRes.data.tickets);
      if (cRes.data.customers) setCustomers(cRes.data.customers);
      if (eRes.data.employees) setEmployees(eRes.data.employees);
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

  const handleSelectCustomerForAmc = (customerId: string) => {
    const cust = customers.find(c => c.id === customerId);
    if (!cust) return;
    setAmcFormData(prev => ({
      ...prev,
      selectedCustomerId: cust.id,
      customerCompany: cust.companyName,
      customerName: cust.companyName,
      customerPhone: cust.phone || '',
      customerEmail: cust.email || ''
    }));
  };

  const handleAmcStartDateChange = (startStr: string) => {
    try {
      const d = new Date(startStr);
      d.setFullYear(d.getFullYear() + 1);
      const endStr = d.toISOString().split('T')[0];
      setAmcFormData(prev => ({
        ...prev,
        startDate: startStr,
        endDate: endStr
      }));
    } catch {
      setAmcFormData(prev => ({ ...prev, startDate: startStr }));
    }
  };

  const handleAddFleetRow = () => {
    setAmcFormData(prev => ({
      ...prev,
      equipmentFleet: [
        ...prev.equipmentFleet,
        { model: '', serialNumber: '', location: '', specs: '', condition: 'Operational' }
      ]
    }));
  };

  const handleRemoveFleetRow = (index: number) => {
    setAmcFormData(prev => ({
      ...prev,
      equipmentFleet: prev.equipmentFleet.filter((_, i) => i !== index)
    }));
  };

  const handleFleetRowChange = (index: number, field: string, value: string) => {
    setAmcFormData(prev => {
      const updated = [...prev.equipmentFleet];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, equipmentFleet: updated };
    });
  };

  const handleApplyFleetPreset = (presetType: string) => {
    let preset = { model: '', serialNumber: '', location: 'Main Plant Bay', specs: '', condition: 'Operational' };
    const yr = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    if (presetType === 'stacker') {
      preset = { model: '1.5T Full Electric Stacker (AG-STK-1530)', serialNumber: `AG-STK-${yr}-${rand}`, location: 'Warehouse Bay 1', specs: '1500 Kg @ 3.0m Lift', condition: 'Operational' };
    } else if (presetType === 'goodslift') {
      preset = { model: 'Hydraulic Goods Lift (AG-GL-2000)', serialNumber: `AG-GL-${yr}-${rand}`, location: 'Plant G+2 Floors', specs: '2000 Kg / 7m Travel', condition: 'Operational' };
    } else if (presetType === 'scissor') {
      preset = { model: 'Hydraulic Scissor Lift Table (AG-SLT-2000)', serialNumber: `AG-SLT-${yr}-${rand}`, location: 'Assembly Line 2', specs: '2000 Kg / 1200mm Stroke', condition: 'Operational' };
    } else if (presetType === 'crane') {
      preset = { model: 'Pillar Mounted Jib Crane (AG-JC-2T)', serialNumber: `AG-JC-${yr}-${rand}`, location: 'Heavy Machining Bay', specs: '2.0 Ton / 5m Arm Radius', condition: 'Operational' };
    } else if (presetType === 'tilter') {
      preset = { model: 'Hydraulic Drum Tilter & Stacker (AG-DT-350)', serialNumber: `AG-DT-${yr}-${rand}`, location: 'Chemical Loading Area', specs: '350 Kg / 210L Drum Rotator', condition: 'Operational' };
    }
    setAmcFormData(prev => ({
      ...prev,
      equipmentFleet: [...prev.equipmentFleet, preset]
    }));
  };

  const handleDispatchAmcContract = async (amc: AmcContract) => {
    try {
      setDispatchingAmc(true);
      const res = await axios.post(`/api/warranty/amcs/${amc.id}/dispatch`, {
        recipientEmail: amc.customerEmail,
        recipientPhone: amc.customerPhone
      });
      alert(res.data.message || 'AMC Agreement successfully dispatched to customer via Email & WhatsApp!');
    } catch (err: any) {
      alert(`Error dispatching AMC Agreement: ${err.response?.data?.error || err.message}`);
    } finally {
      setDispatchingAmc(false);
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

  const handleSelectCustomerForTicket = (customerId: string) => {
    const cust = customers.find(c => c.id === customerId);
    if (!cust) return;
    const siteAddr = cust.shippingAddresses?.[0]?.address 
      ? `${cust.shippingAddresses[0].plantName ? cust.shippingAddresses[0].plantName + ': ' : ''}${cust.shippingAddresses[0].address}, ${cust.shippingAddresses[0].city || ''}`
      : cust.billingAddress || `${cust.city || ''}, ${cust.state || ''}`;
    
    setTicketFormData(prev => ({
      ...prev,
      selectedCustomerId: cust.id,
      customerName: cust.companyName,
      customerCompany: cust.companyName,
      contactPerson: cust.contactPerson || '',
      customerPhone: cust.phone || '',
      customerEmail: cust.email || '',
      siteAddress: siteAddr
    }));
  };

  const handleCreateTicket = async () => {
    if (!ticketFormData.customerName.trim() || !ticketFormData.issueDescription.trim()) {
      alert('Please select/enter customer name and issue description');
      return;
    }

    try {
      await axios.post('/api/warranty/tickets', ticketFormData);
      alert('Field Service / Breakdown Ticket registered successfully! Service Team Head can now allocate engineers and schedule visits.');
      setIsTicketModalOpen(false);
      setTicketFormData({
        selectedCustomerId: '',
        customerName: '',
        customerCompany: '',
        contactPerson: '',
        customerPhone: '',
        customerEmail: '',
        siteAddress: '',
        equipmentModel: '',
        machineSerialNo: '',
        severity: 'CRITICAL',
        issueDescription: '',
        raisedByName: 'Sales / Service Desk',
        technicianName: '',
        engineerPhone: '',
        scheduledVisitDate: '',
        serviceHeadNotes: ''
      });
      fetchData();
    } catch (err: any) {
      alert(`Error creating ticket: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenManageTicket = (ticket: ServiceTicket) => {
    setManagingTicket(ticket);
    setTicketManageForm({
      status: ticket.status || 'ASSIGNED',
      technicianName: ticket.technicianName || '',
      engineerPhone: ticket.engineerPhone || '',
      scheduledVisitDate: ticket.scheduledVisitDate ? new Date(ticket.scheduledVisitDate).toISOString().slice(0, 16) : '',
      serviceHeadNotes: ticket.serviceHeadNotes || '',
      rootCause: ticket.rootCause || '',
      workDoneSummary: ticket.workDoneSummary || '',
      resolutionNotes: ticket.resolutionNotes || ''
    });
  };

  const handleSelectEmployeeForTicket = (empName: string) => {
    const emp = employees.find(e => e.name === empName);
    setTicketManageForm(prev => ({
      ...prev,
      technicianName: empName,
      engineerPhone: emp?.phone || prev.engineerPhone
    }));
  };

  const handleSaveTicketManagement = async () => {
    if (!managingTicket) return;
    try {
      setSavingTicket(true);
      await axios.patch(`/api/warranty/tickets/${managingTicket.id}`, ticketManageForm);
      alert(`Service Ticket ${managingTicket.ticketNumber} updated successfully! Scheduled visit synced with Team Outlook Calendar.`);
      setManagingTicket(null);
      fetchData();
    } catch (err: any) {
      alert(`Error updating ticket: ${err.response?.data?.error || err.message}`);
    } finally {
      setSavingTicket(false);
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

          <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-270px)] min-h-[350px] border border-slate-800 rounded-2xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4 sticky left-0 z-30 bg-slate-900 min-w-[130px] shadow-[2px_0_5px_rgba(0,0,0,0.5)]">Contract No.</th>
                  <th className="py-3 px-4 sticky left-[130px] z-30 bg-slate-900 min-w-[200px] border-r border-slate-800 shadow-[4px_0_8px_rgba(0,0,0,0.3)]">Client / Company</th>
                  <th className="py-3 px-4 min-w-[130px]">Contract Type</th>
                  <th className="py-3 px-4 min-w-[190px]">Fleet Covered</th>
                  <th className="py-3 px-4 min-w-[130px]">Contract Value</th>
                  <th className="py-3 px-4 min-w-[120px]">Expiry Date</th>
                  <th className="py-3 px-4 min-w-[140px]">PM & Breakdown Scope</th>
                  <th className="py-3 px-4 min-w-[120px]">Renewal Status</th>
                  <th className="py-3 px-4 text-right min-w-[260px]">Actions</th>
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
                    <tr key={amc.id} className="hover:bg-slate-850/60 group">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400 sticky left-0 z-10 bg-slate-900/95 backdrop-blur group-hover:bg-slate-850 shadow-[2px_0_5px_rgba(0,0,0,0.5)] whitespace-nowrap">
                        {amc.contractNumber}
                      </td>
                      <td className="py-3.5 px-4 sticky left-[130px] z-10 bg-slate-900/95 backdrop-blur group-hover:bg-slate-850 border-r border-slate-800 shadow-[4px_0_8px_rgba(0,0,0,0.3)]">
                        <div className="font-bold text-white whitespace-nowrap">{amc.customerCompany || amc.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{amc.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-300 border border-slate-700 whitespace-nowrap">
                          {amc.contractType || 'COMPREHENSIVE'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200">
                          {fleetCount > 1 ? `${fleetCount} Equipment Fleet` : (amc.machineSerial?.product?.name || '1 Equipment')}
                        </div>
                        <div className="font-mono text-[10px] text-emerald-400 truncate max-w-[180px]">
                          {amc.machineSerial?.serialNumber || 'Multi-Asset Covered'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white whitespace-nowrap">
                        ₹{amc.contractValue.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                        {new Date(amc.endDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        <div>{amc.visitsDoneCount} / {amc.preventiveVisitsCount} PM Visits</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[150px]">{amc.breakdownVisitsIncluded || 'Priority Breakdown'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap ${
                          amc.renewalStatus === 'EXPIRING_SOON'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {amc.renewalStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedPrintAmc(amc)}
                            title="View & Print Official AMC Contract"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-slate-700"
                          >
                            <Printer className="w-3.5 h-3.5 text-blue-400" />
                            <span>Print Contract</span>
                          </button>
                          <button
                            onClick={() => handleDispatchAmcContract(amc)}
                            disabled={dispatchingAmc}
                            title="Dispatch AMC Agreement via Email & WhatsApp"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 border border-emerald-500/30"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Send Agreement</span>
                          </button>
                          <button
                            onClick={() => handleSendAmcRenewalAlert(amc)}
                            disabled={sendingAmcId === amc.id}
                            title="Send Automated WhatsApp Renewal Notice"
                            className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow-md shadow-amber-600/20"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{sendingAmcId === amc.id ? 'Sending...' : 'Renewal'}</span>
                          </button>
                        </div>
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
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <span>Active Field Service & Breakdown Tickets</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                  {tickets.length} Registered
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Logged by Sales or Service Desk. Service Team Head reviews, allocates field engineers, sets scheduled visit times, and updates calendar automatically.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Filter pills */}
              <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
                {(['ALL', 'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'] as const).map((st) => {
                  const count = st === 'ALL' ? tickets.length : tickets.filter(t => t.status === st).length;
                  return (
                    <button
                      key={st}
                      onClick={() => setTicketStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all flex items-center gap-1 ${
                        ticketStatusFilter === st
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>{st}</span>
                      <span className="text-[10px] opacity-75 font-mono">({count})</span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setIsTicketModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Raise Service Ticket</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-270px)] min-h-[350px] border border-slate-800 rounded-2xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4 sticky left-0 z-30 bg-slate-900 min-w-[120px] shadow-[2px_0_5px_rgba(0,0,0,0.5)]">Ticket No.</th>
                  <th className="py-3 px-4 sticky left-[120px] z-30 bg-slate-900 min-w-[210px] border-r border-slate-800 shadow-[4px_0_8px_rgba(0,0,0,0.3)]">Customer & Site Address</th>
                  <th className="py-3 px-4 min-w-[160px]">Contact Person & Phone</th>
                  <th className="py-3 px-4 min-w-[180px]">Equipment & Serial No.</th>
                  <th className="py-3 px-4 min-w-[200px]">Reported Issue</th>
                  <th className="py-3 px-4 min-w-[110px]">Severity</th>
                  <th className="py-3 px-4 min-w-[190px]">Assigned Engineer & Visit</th>
                  <th className="py-3 px-4 min-w-[110px]">Status</th>
                  <th className="py-3 px-4 text-right min-w-[140px]">Service Head Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tickets
                  .filter(t => ticketStatusFilter === 'ALL' || t.status === ticketStatusFilter)
                  .map((t) => (
                    <tr key={t.id} className="hover:bg-slate-850/60 group">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-400 sticky left-0 z-10 bg-slate-900/95 backdrop-blur group-hover:bg-slate-850 shadow-[2px_0_5px_rgba(0,0,0,0.5)] whitespace-nowrap">
                        {t.ticketNumber}
                      </td>
                      <td className="py-3.5 px-4 sticky left-[120px] z-10 bg-slate-900/95 backdrop-blur group-hover:bg-slate-850 border-r border-slate-800 shadow-[4px_0_8px_rgba(0,0,0,0.3)]">
                        <div className="font-bold text-white whitespace-nowrap">{t.customerCompany || t.customerName}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 max-w-[200px] truncate" title={t.siteAddress || 'Works Pune'}>
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate">{t.siteAddress || 'Factory Site'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200">{t.contactPerson || 'Site In-charge'}</div>
                        {t.customerPhone ? (
                          <a
                            href={`tel:${t.customerPhone}`}
                            className="text-[11px] text-blue-400 hover:underline font-mono flex items-center gap-1"
                          >
                            <PhoneCall className="w-3 h-3 text-emerald-400" />
                            <span>{t.customerPhone}</span>
                          </a>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-mono">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200 truncate max-w-[170px]">
                          {t.equipmentModel || t.machineSerial?.product?.name || 'MHE Machinery'}
                        </div>
                        <div className="font-mono text-[10px] text-emerald-400">
                          {t.machineSerialNo || t.machineSerial?.serialNumber || 'S/N: Not Specified'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 max-w-[200px]">
                        <p className="line-clamp-2 text-xs" title={t.issueDescription}>{t.issueDescription}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          t.severity === 'CRITICAL'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse'
                            : t.severity === 'HIGH'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        }`}>
                          {t.severity}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200 flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-blue-400" />
                          <span>{t.technicianName || <span className="text-amber-400 text-[11px] italic">Unassigned</span>}</span>
                        </div>
                        {t.scheduledVisitDate ? (
                          <div className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            <span>{new Date(t.scheduledVisitDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500">Visit: Not Scheduled</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          t.status === 'RESOLVED' || t.status === 'CLOSED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : t.status === 'IN_PROGRESS'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : t.status === 'ASSIGNED'
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenManageTicket(t)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] flex items-center gap-1.5 ml-auto shadow-md shadow-blue-600/20"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Assign / Manage</span>
                        </button>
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
          <div className="w-full max-w-4xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">New Enterprise Multi-Equipment AMC Agreement</h3>
              </div>
              <button onClick={() => setIsAmcModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Customer Master Auto-Fill Selection */}
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Select Customer from Customer Master (Auto-Fills Details):</label>
                  <select
                    value={amcFormData.selectedCustomerId}
                    onChange={(e) => handleSelectCustomerForAmc(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Choose Existing Master Client --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.companyName} ({c.customerCode})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Customer / Company Name *</label>
                  <input
                    type="text"
                    value={amcFormData.customerName}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerName: e.target.value, customerCompany: e.target.value })}
                    placeholder="e.g. Tata AutoComp Systems Ltd"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Contact Phone * (WhatsApp Enabled)</label>
                  <input
                    type="text"
                    value={amcFormData.customerPhone}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerPhone: e.target.value })}
                    placeholder="+91-9822301760"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Customer Email (For Formal Agreement)</label>
                  <input
                    type="email"
                    value={amcFormData.customerEmail}
                    onChange={(e) => setAmcFormData({ ...amcFormData, customerEmail: e.target.value })}
                    placeholder="maintenance@company.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              {/* Commercials, Contract Types & Timeline Dates */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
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
                  <label className="text-slate-400 block mb-1">AMC Start Date *</label>
                  <input
                    type="date"
                    value={amcFormData.startDate}
                    onChange={(e) => handleAmcStartDateChange(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">AMC Expiry Date (1 Year) *</label>
                  <input
                    type="date"
                    value={amcFormData.endDate}
                    onChange={(e) => setAmcFormData({ ...amcFormData, endDate: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono text-amber-400 font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Total Contract Value (₹) *</label>
                  <input
                    type="number"
                    value={amcFormData.contractValue}
                    onChange={(e) => setAmcFormData({ ...amcFormData, contractValue: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono font-bold"
                  />
                </div>
              </div>

              {/* SLA & Service Scope */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Preventive Visits (Per Year)</label>
                  <input
                    type="number"
                    value={amcFormData.preventiveVisitsCount}
                    onChange={(e) => setAmcFormData({ ...amcFormData, preventiveVisitsCount: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Breakdown Visits Included</label>
                  <input
                    type="text"
                    value={amcFormData.breakdownVisitsIncluded}
                    onChange={(e) => setAmcFormData({ ...amcFormData, breakdownVisitsIncluded: e.target.value })}
                    placeholder="e.g. Unlimited Priority Breakdown Calls"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Response Time SLA</label>
                  <input
                    type="text"
                    value={amcFormData.responseTimeSla}
                    onChange={(e) => setAmcFormData({ ...amcFormData, responseTimeSla: e.target.value })}
                    placeholder="e.g. Within 4 Hours"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Billing & Commercial Payment Terms</label>
                <input
                  type="text"
                  value={amcFormData.billingTerms}
                  onChange={(e) => setAmcFormData({ ...amcFormData, billingTerms: e.target.value })}
                  placeholder="e.g. Quarterly in Advance (25% every 3 months against Tax Invoice)"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              {/* Multi-Equipment Fleet List - FULLY EDITABLE ROWS */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-white">Covered Equipment Fleet ({amcFormData.equipmentFleet.length} Machines):</span>
                    <p className="text-[10px] text-slate-400">Directly enter exact customer machinery, serial number, plant location, capacity, and current operational status.</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleAddFleetRow}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] flex items-center gap-1 shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Row</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('stacker')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Stacker
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('goodslift')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Goods Lift
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('scissor')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Scissor Lift
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFleetPreset('crane')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                    >
                      + Jib Crane
                    </button>
                  </div>
                </div>

                {/* Fleet Header */}
                <div className="grid grid-cols-12 gap-2 text-[10px] uppercase font-bold text-slate-400 px-2">
                  <div className="col-span-3">Equipment / Model</div>
                  <div className="col-span-2">Serial Number</div>
                  <div className="col-span-2">Plant Bay / Location</div>
                  <div className="col-span-2">Capacity / Specs</div>
                  <div className="col-span-2">Condition</div>
                  <div className="col-span-1 text-right">Action</div>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {amcFormData.equipmentFleet.map((eq, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 bg-slate-950 p-2 rounded-lg text-xs items-center border border-slate-800/80">
                      <div className="col-span-3">
                        <input
                          type="text"
                          placeholder="e.g. 1.5T Electric Stacker"
                          value={eq.model}
                          onChange={(e) => handleFleetRowChange(idx, 'model', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white text-[11px] focus:border-blue-500"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Serial Number"
                          value={eq.serialNumber}
                          onChange={(e) => handleFleetRowChange(idx, 'serialNumber', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-emerald-400 font-mono text-[11px] focus:border-emerald-500"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Location / Bay"
                          value={eq.location}
                          onChange={(e) => handleFleetRowChange(idx, 'location', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-300 text-[11px]"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Specs (e.g. 2T / 6m)"
                          value={eq.specs || ''}
                          onChange={(e) => handleFleetRowChange(idx, 'specs', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-400 text-[11px]"
                        />
                      </div>
                      <div className="col-span-2">
                        <select
                          value={eq.condition}
                          onChange={(e) => handleFleetRowChange(idx, 'condition', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-cyan-300 text-[11px]"
                        >
                          <option value="Operational">Operational</option>
                          <option value="Good">Good</option>
                          <option value="Needs Servicing">Needs Servicing</option>
                          <option value="Critical">Critical</option>
                        </select>
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveFleetRow(idx)}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                          title="Remove Equipment Row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Raise Breakdown / Field Service Ticket</h3>
              </div>
              <button onClick={() => setIsTicketModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Customer Selection from Master */}
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 space-y-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Select Customer from Customer Master (Auto-Fills Plant & Site Details):</label>
                  <select
                    value={ticketFormData.selectedCustomerId}
                    onChange={(e) => handleSelectCustomerForTicket(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">-- Choose Existing Master Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.companyName} ({c.customerCode})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Customer / Company Name *</label>
                    <input
                      type="text"
                      value={ticketFormData.customerName}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, customerName: e.target.value, customerCompany: e.target.value })}
                      placeholder="e.g. Kalyani Technoforge Ltd"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Customer Email</label>
                    <input
                      type="email"
                      value={ticketFormData.customerEmail}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, customerEmail: e.target.value })}
                      placeholder="site@customer.com"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">On-Site Contact Person *</label>
                    <input
                      type="text"
                      value={ticketFormData.contactPerson}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, contactPerson: e.target.value })}
                      placeholder="e.g. Mr. Anil Patil (Plant Head)"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Phone (For Field Engineer to Call) *</label>
                    <input
                      type="text"
                      value={ticketFormData.customerPhone}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, customerPhone: e.target.value })}
                      placeholder="+91-98XXXXXXXX"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Site / Factory Plant Address (For Field Dispatch) *</label>
                  <input
                    type="text"
                    value={ticketFormData.siteAddress}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, siteAddress: e.target.value })}
                    placeholder="e.g. Gate No. 4, Chakan MIDC Phase 2, Pune"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              {/* Equipment & Machine Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Equipment Model / Name</label>
                  <input
                    type="text"
                    value={ticketFormData.equipmentModel}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, equipmentModel: e.target.value })}
                    placeholder="e.g. Hydraulic Goods Lift 2000 Kg"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Machine Serial Number</label>
                  <input
                    type="text"
                    value={ticketFormData.machineSerialNo}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, machineSerialNo: e.target.value })}
                    placeholder="e.g. AG-GL-2026-0012"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono text-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Severity Level</label>
                  <select
                    value={ticketFormData.severity}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, severity: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-semibold"
                  >
                    <option value="CRITICAL">Critical (Machine Breakdown / Plant Stoppage)</option>
                    <option value="HIGH">High (Hydraulic Leakage / Electrical Contactor Trip)</option>
                    <option value="MEDIUM">Medium (Scheduled PM Visit / Roller Alignment)</option>
                    <option value="LOW">Low (Cosmetic / Operator Clarification)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Ticket Raised By</label>
                  <input
                    type="text"
                    value={ticketFormData.raisedByName}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, raisedByName: e.target.value })}
                    placeholder="e.g. Yogiraj Burase (Sales) / Service Helpline"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Problem / Symptom Reported by Client *</label>
                <textarea
                  rows={3}
                  value={ticketFormData.issueDescription}
                  onChange={(e) => setTicketFormData({ ...ticketFormData, issueDescription: e.target.value })}
                  placeholder="Describe failure symptom, error code, cylinder creep, hydraulic pressure loss, or spare parts needed..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsTicketModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateTicket}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Service Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Official Printable AMC Agreement Document */}
      {selectedPrintAmc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-3xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto animate-fade-in print:p-0">
            {/* Header Letterhead */}
            <div className="border-b-2 border-amber-600 pb-4 flex items-center justify-between">
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                  Aguatech Engineers Pvt. Ltd.
                </h1>
                <p className="text-xs text-slate-600">Material Handling Equipment & Hydraulic Automation Systems</p>
                <p className="text-xs text-slate-500">Works & Regd. Office: Wagholi, Pune – 412207, Maharashtra, India</p>
                <p className="text-[10px] text-slate-400 font-mono">CIN: U29100PN2021PTC206352 | GSTIN: 27AAMCA1592J1ZZ | Web: www.aguatech.in</p>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono font-bold text-amber-700 uppercase">Annual Maintenance Contract</div>
                <div className="text-sm font-bold font-mono text-slate-900">
                  {selectedPrintAmc.contractNumber}
                </div>
                <div className="text-[10px] text-slate-500">
                  Date: {new Date(selectedPrintAmc.createdAt || Date.now()).toLocaleDateString()}
                </div>
              </div>
            </div>

            <div className="text-center py-1">
              <h2 className="text-base font-black tracking-wider text-slate-800 uppercase border-y border-slate-200 py-1.5">
                Annual Maintenance Contract (AMC) Agreement
              </h2>
            </div>

            {/* Customer & Agreement Meta */}
            <div className="grid grid-cols-2 gap-4 text-xs p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Contract Executed With:</div>
                <div className="font-bold text-sm text-slate-900">{selectedPrintAmc.customerCompany || selectedPrintAmc.customerName}</div>
                <div className="text-slate-600">Contact: {selectedPrintAmc.customerPhone}</div>
                <div className="text-slate-600">{selectedPrintAmc.customerEmail || 'maintenance@client.com'}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Commercial Terms & Period:</div>
                <div className="font-semibold text-slate-800">
                  Validity: <span className="font-mono text-emerald-700">{new Date(selectedPrintAmc.startDate).toLocaleDateString()}</span> to <span className="font-mono text-emerald-700">{new Date(selectedPrintAmc.endDate).toLocaleDateString()}</span> (1 Year)
                </div>
                <div className="font-bold text-amber-800">Contract Value: ₹{selectedPrintAmc.contractValue.toLocaleString('en-IN')} + GST</div>
                <div className="text-slate-600 text-[11px]">Billing: {selectedPrintAmc.billingTerms || 'Quarterly in Advance'}</div>
                <div className="text-[11px] font-semibold text-slate-700">Contract Type: {selectedPrintAmc.contractType || 'Comprehensive'}</div>
              </div>
            </div>

            {/* Fleet Schedule */}
            <div className="space-y-1.5">
              <div className="font-bold text-xs text-slate-800 uppercase tracking-wide">
                Schedule of Covered Equipment Fleet:
              </div>
              <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold border-b border-slate-300">
                    <th className="p-2 border-r border-slate-300">#</th>
                    <th className="p-2 border-r border-slate-300">Equipment Model & Description</th>
                    <th className="p-2 border-r border-slate-300">Machine Serial No.</th>
                    <th className="p-2 border-r border-slate-300">Plant Bay / Location</th>
                    <th className="p-2 border-r border-slate-300">Capacity / Specs</th>
                    <th className="p-2">Condition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(() => {
                    let fleet: any[] = [];
                    try {
                      if (selectedPrintAmc.equipmentFleetJson) {
                        fleet = JSON.parse(selectedPrintAmc.equipmentFleetJson);
                      }
                    } catch (e) {}

                    if (fleet.length === 0) {
                      return (
                        <tr>
                          <td className="p-2 border-r border-slate-300">1</td>
                          <td className="p-2 font-semibold border-r border-slate-300">{selectedPrintAmc.machineSerial?.product?.name || 'Material Handling Equipment'}</td>
                          <td className="p-2 font-mono text-blue-700 border-r border-slate-300">{selectedPrintAmc.machineSerial?.serialNumber || 'Fleet Asset'}</td>
                          <td className="p-2 border-r border-slate-300">Customer Works</td>
                          <td className="p-2 border-r border-slate-300">Standard</td>
                          <td className="p-2 text-emerald-700 font-semibold">Operational</td>
                        </tr>
                      );
                    }

                    return fleet.map((eq: any, idx: number) => (
                      <tr key={idx}>
                        <td className="p-2 border-r border-slate-300 font-mono">{idx + 1}</td>
                        <td className="p-2 font-semibold border-r border-slate-300">{eq.model || 'Machinery'}</td>
                        <td className="p-2 font-mono text-blue-700 border-r border-slate-300">{eq.serialNumber || '—'}</td>
                        <td className="p-2 border-r border-slate-300">{eq.location || 'Site Bay'}</td>
                        <td className="p-2 border-r border-slate-300">{eq.specs || 'Standard'}</td>
                        <td className="p-2 text-emerald-700 font-semibold">{eq.condition || 'Operational'}</td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Scope of Services */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-800">Contract Scope & SLA Commitments:</div>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Preventive Maintenance:</span>
                  <strong className="text-slate-800">{selectedPrintAmc.preventiveVisitsCount || 4} Scheduled Visits / Year</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Breakdown Service:</span>
                  <strong className="text-blue-800">{selectedPrintAmc.breakdownVisitsIncluded || 'Priority Breakdown Calls Included'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Response Time SLA:</span>
                  <strong className="text-emerald-800">{selectedPrintAmc.responseTimeSla || 'Within 4 Hours (Pune MIDC)'}</strong>
                </div>
              </div>
            </div>

            {/* Spares Diversification */}
            <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-600">
              <div className="p-2.5 bg-emerald-50/50 border border-emerald-200 rounded-lg">
                <strong className="text-emerald-900 block mb-1">Included Spares & Consumables:</strong>
                <p>Piston rod wiper seals, O-rings, return-line hydraulic oil filters, grease lubrication, pendant push-button switches, contactor kits.</p>
              </div>
              <div className="p-2.5 bg-rose-50/50 border border-rose-200 rounded-lg">
                <strong className="text-rose-900 block mb-1">Excluded Items & Abuse:</strong>
                <p>Traction batteries, battery chargers, collision/structural damage caused by vehicular accident or structural overloading.</p>
              </div>
            </div>

            {/* Signature Block */}
            <div className="flex items-center justify-between pt-6 border-t border-slate-300 text-xs">
              <div className="space-y-1">
                <div className="text-slate-500">For {selectedPrintAmc.customerCompany || selectedPrintAmc.customerName}:</div>
                <div className="font-bold text-slate-800 pt-8">Authorized Client Signatory</div>
                <div className="text-[10px] text-slate-400">Designation & Plant Seal</div>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 border-2 border-amber-600 rounded-lg flex items-center justify-center font-mono text-[9px] text-amber-700 font-bold text-center leading-tight mx-auto">
                  AEPL<br/>AMC<br/>AUTHENTIC
                </div>
              </div>
              <div className="text-right space-y-1">
                <div className="text-slate-500">For Aguatech Engineers Pvt. Ltd.:</div>
                <div className="font-bold text-slate-800 pt-8">Authorized Service Head</div>
                <div className="text-[10px] text-slate-400">Works: Wagholi, Pune – 412207</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedPrintAmc(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDispatchAmcContract(selectedPrintAmc)}
                disabled={dispatchingAmc}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{dispatchingAmc ? 'Dispatching...' : 'Dispatch via Email & WhatsApp'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Agreement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Service Team Head Ticket Review & Engineer Allocation Modal */}
      {managingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-[#0c1322] border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Service Head Ticket Allocation & Work Order</h3>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Ticket Ref: <strong className="text-blue-400">{managingTicket.ticketNumber}</strong> | Severity: <span className="text-rose-400 font-bold">{managingTicket.severity}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setManagingTicket(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {/* Ticket Summary Box */}
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400">Customer:</span> <strong className="text-white">{managingTicket.customerCompany || managingTicket.customerName}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Equipment:</span> <strong className="text-blue-400">{managingTicket.equipmentModel || 'MHE Equipment'}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Site Contact:</span> <strong className="text-slate-200">{managingTicket.contactPerson || 'Site In-charge'}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Contact Phone:</span>{' '}
                  {managingTicket.customerPhone ? (
                    <a href={`tel:${managingTicket.customerPhone}`} className="text-emerald-400 hover:underline font-mono inline-flex items-center gap-1">
                      <PhoneCall className="w-3 h-3" />
                      <span>{managingTicket.customerPhone}</span>
                    </a>
                  ) : <span className="text-slate-500">—</span>}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Site Address:</span> <span className="text-slate-300">{managingTicket.siteAddress || 'Works Pune'}</span>
              </div>
              <div className="pt-1 border-t border-slate-800/80">
                <span className="text-slate-400">Reported Problem:</span>
                <p className="text-slate-200 bg-slate-950 p-2 rounded-lg mt-1 border border-slate-800">{managingTicket.issueDescription}</p>
              </div>
            </div>

            {/* Allocation Form */}
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Assign Field Service Engineer (From Employee Master):</label>
                  <select
                    value={ticketManageForm.technicianName}
                    onChange={(e) => handleSelectEmployeeForTicket(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-semibold"
                  >
                    <option value="">-- Select Field Engineer --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>
                        {emp.name} ({emp.department} - {emp.designation})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Field Engineer Contact Phone</label>
                  <input
                    type="text"
                    value={ticketManageForm.engineerPhone}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, engineerPhone: e.target.value })}
                    placeholder="+91-98XXXXXXXX"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Scheduled Visit Date & Time (Calendar Sync):</label>
                  <input
                    type="datetime-local"
                    value={ticketManageForm.scheduledVisitDate}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, scheduledVisitDate: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-emerald-400 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Ticket Progress Status:</label>
                  <select
                    value={ticketManageForm.status}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, status: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white font-bold"
                  >
                    <option value="OPEN">OPEN (Awaiting Review)</option>
                    <option value="ASSIGNED">ASSIGNED (Engineer Allocated)</option>
                    <option value="IN_PROGRESS">IN_PROGRESS (Engineer on Site)</option>
                    <option value="RESOLVED">RESOLVED (Service Completed)</option>
                    <option value="CLOSED">CLOSED (Sign-off Done)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Service Head Work Order Instructions / Site Notes:</label>
                <input
                  type="text"
                  value={ticketManageForm.serviceHeadNotes}
                  onChange={(e) => setTicketManageForm({ ...ticketManageForm, serviceHeadNotes: e.target.value })}
                  placeholder="e.g. Carry 20L Tellus 68 hydraulic oil, seal kit AG-SK-44, and safety harness for overhead platform."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              {/* Resolution Section (When Resolving or Closing) */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Resolution & Site Clearance Report:</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 text-[11px] block mb-1">Root Cause Identified</label>
                    <input
                      type="text"
                      value={ticketManageForm.rootCause}
                      onChange={(e) => setTicketManageForm({ ...ticketManageForm, rootCause: e.target.value })}
                      placeholder="e.g. Blown solenoid coil due to voltage spike"
                      className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 text-[11px] block mb-1">Work Done & Spares Replaced</label>
                    <input
                      type="text"
                      value={ticketManageForm.workDoneSummary}
                      onChange={(e) => setTicketManageForm({ ...ticketManageForm, workDoneSummary: e.target.value })}
                      placeholder="e.g. Replaced 24V DC coil, topped up hydraulic fluid, tested load"
                      className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-[11px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 text-[11px] block mb-1">Customer Sign-off / Resolution Notes</label>
                  <input
                    type="text"
                    value={ticketManageForm.resolutionNotes}
                    onChange={(e) => setTicketManageForm({ ...ticketManageForm, resolutionNotes: e.target.value })}
                    placeholder="e.g. Signed service slip #482 received from plant manager Mr. Anil Patil."
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-[11px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setManagingTicket(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTicketManagement}
                disabled={savingTicket}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{savingTicket ? 'Saving...' : 'Save & Sync to Team Calendar'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
