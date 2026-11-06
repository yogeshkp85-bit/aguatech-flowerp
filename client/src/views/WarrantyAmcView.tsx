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
  X
} from 'lucide-react';
import { WarrantyRecord, AmcContract, ServiceTicket } from '../types';

export const WarrantyAmcView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'warranty' | 'amc' | 'tickets'>('amc');
  
  const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
  const [amcs, setAmcs] = useState<AmcContract[]>([]);
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);

  const [sendingAmcId, setSendingAmcId] = useState<string | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState<boolean>(false);

  // New ticket state
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [issueDescription, setIssueDescription] = useState<string>('');
  const [severity, setSeverity] = useState<string>('HIGH');

  useEffect(() => {
    fetchData();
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

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Post-Sales, Warranty & AMC Service Hub</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
              DealByte Scope + Autonomous WhatsApp
            </span>
          </h2>
          <p className="text-xs text-slate-400">Complete replacement of vendor's proposal: machine warranties, automated WhatsApp AMC renewals, and service ticketing</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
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
        </div>
      </div>

      {/* AMC Management Tab */}
      {activeTab === 'amc' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Smart AMC Retention Engine: </strong>
                Contracts expiring within 30 days trigger automated WhatsApp renewal quotations directly to the procurement/maintenance manager.
              </span>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Contract No.</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Machine & Serial No.</th>
                  <th className="py-3 px-4">Contract Value</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">PM Visits</th>
                  <th className="py-3 px-4">Renewal Status</th>
                  <th className="py-3 px-4 text-right">Autonomous Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {amcs.map((amc) => (
                  <tr key={amc.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{amc.contractNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{amc.customerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{amc.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{amc.machineSerial?.product.name}</div>
                      <div className="font-mono text-[10px] text-emerald-400">{amc.machineSerial?.serialNumber}</div>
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
                        <span>{sendingAmcId === amc.id ? 'Sending...' : 'Send WhatsApp Renewal'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Warranties Tab */}
      {activeTab === 'warranty' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Machine Serial No.</th>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Equipment Model</th>
                <th className="py-3 px-4">Warranty Start</th>
                <th className="py-3 px-4">Warranty End</th>
                <th className="py-3 px-4">Warranty Terms</th>
                <th className="py-3 px-4 text-right">Certificate Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {warranties.map((w) => (
                <tr key={w.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{w.machineSerial?.serialNumber}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-white">{w.customerName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{w.customerPhone}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-200">{w.machineSerial?.product.name}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-400">{new Date(w.startDate).toLocaleDateString()}</td>
                  <td className="py-3.5 px-4 font-mono text-emerald-400 font-semibold">{new Date(w.endDate).toLocaleDateString()}</td>
                  <td className="py-3.5 px-4 text-slate-400 truncate max-w-[200px]">{w.terms}</td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ACTIVE (100% COVERED)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Service Tickets Tab */}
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
                  <th className="py-3 px-4 text-right">Action</th>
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
                    <td className="py-3.5 px-4 text-right">
                      <button className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]">
                        Resolve
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ticket Modal */}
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
