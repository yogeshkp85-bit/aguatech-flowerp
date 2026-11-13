import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Boxes, 
  Truck, 
  ShieldCheck, 
  CheckCircle2, 
  Search, 
  Plus, 
  Hash, 
  Building2, 
  PhoneCall,
  X,
  Edit3,
  Trash2
} from 'lucide-react';
import { MachineSerialNumber, Product } from '../types';
import { DeleteAuditModal } from '../components/DeleteAuditModal';

export const InventoryView: React.FC = () => {
  const [serials, setSerials] = useState<MachineSerialNumber[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventorySearchTerm, setInventorySearchTerm] = useState<string>('');
  const [dispatchModalItem, setDispatchModalItem] = useState<MachineSerialNumber | null>(null);

  // Audit-logged Deletions & Edits State
  const [deletingSerial, setDeletingSerial] = useState<MachineSerialNumber | null>(null);
  const [editingSerial, setEditingSerial] = useState<MachineSerialNumber | null>(null);
  const [editSerialForm, setEditSerialForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    invoiceNumber: '',
    status: 'IN_STOCK',
    warrantyEndDate: '',
    editReason: ''
  });

  // Dispatch Form
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    fetchSerials();
  }, []);

  const fetchSerials = async () => {
    try {
      const res = await axios.get('/api/inventory/serials');
      if (res.data.serials) setSerials(res.data.serials);
    } catch (err) {
      console.error('Failed to fetch serials:', err);
    }
  };

  const handleDispatch = async () => {
    if (!dispatchModalItem || !customerName) {
      alert('Please enter customer name');
      return;
    }
    setIsSubmitting(true);
    try {
      await axios.post(`/api/inventory/serials/${dispatchModalItem.id}/dispatch`, {
        customerName,
        customerPhone,
        customerEmail,
        invoiceNumber: invoiceNumber || 'AG/INV/2026-27/015'
      });

      alert(`Machine ${dispatchModalItem.serialNumber} dispatched! 1-Year Comprehensive Warranty certificate automatically registered.`);
      setDispatchModalItem(null);
      fetchSerials();
    } catch (err: any) {
      alert(`Error dispatching: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSerial = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingSerial) return;
    try {
      await axios.delete(`/api/inventory/serials/${deletingSerial.id}`, {
        data: {
          reason: auditData.reasonText || auditData.reasonCategory,
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Inventory Manager',
          deletedByRole: 'STORES'
        }
      });
      alert(`Machine Serial ${deletingSerial.serialNumber} deleted and audit logged.`);
      setDeletingSerial(null);
      fetchSerials();
    } catch (err: any) {
      alert(`Failed to delete machine serial: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenEditSerial = (s: MachineSerialNumber) => {
    setEditingSerial(s);
    setEditSerialForm({
      customerName: s.customerName || '',
      customerPhone: s.customerPhone || '',
      customerEmail: s.customerEmail || '',
      invoiceNumber: s.invoiceNumber || '',
      status: s.status || 'IN_STOCK',
      warrantyEndDate: s.warrantyEndDate ? new Date(s.warrantyEndDate).toISOString().split('T')[0] : '',
      editReason: ''
    });
  };

  const handleSaveEditSerial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSerial) return;
    if (!editSerialForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this machine serial (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/inventory/serials/${editingSerial.id}`, editSerialForm);
      alert(`Machine Serial ${editingSerial.serialNumber} updated successfully.`);
      setEditingSerial(null);
      fetchSerials();
    } catch (err: any) {
      alert(`Failed to update machine serial: ${err.response?.data?.error || err.message}`);
    }
  };

  const filteredSerials = serials.filter((s) => {
    if (!inventorySearchTerm.trim()) return true;
    const term = inventorySearchTerm.toLowerCase();
    return (
      s.serialNumber?.toLowerCase().includes(term) ||
      s.product?.name?.toLowerCase().includes(term) ||
      s.product?.itemCode?.toLowerCase().includes(term) ||
      s.customerName?.toLowerCase().includes(term) ||
      s.customerPhone?.toLowerCase().includes(term) ||
      s.invoiceNumber?.toLowerCase().includes(term) ||
      s.status?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <span>Machine Serial Number & Asset Registry</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
            Traceability Node
          </span>
        </h2>
        <p className="text-xs text-slate-400">Unique S/N tracking per manufactured machine from QC Pass through Delivery, Warranty, and AMC</p>
      </div>

      {/* Machine Serial Numbers Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Hash className="w-4 h-4 text-emerald-400" />
              <span>Registered Industrial Machines & Assets</span>
            </h3>
            <p className="text-xs text-slate-400">Links physical machine to buyer, invoice number, and warranty expiry</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search S/N, machine, client, invoice..."
                value={inventorySearchTerm}
                onChange={(e) => setInventorySearchTerm(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
              />
              {inventorySearchTerm && (
                <button onClick={() => setInventorySearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
              {inventorySearchTerm ? `${filteredSerials.length} of ${serials.length}` : `${serials.length} Registered Machines`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1260px] table-fixed">
            <colgroup>
              <col style={{ width: '160px' }} />
              <col style={{ width: '250px' }} />
              <col style={{ width: '220px' }} />
              <col style={{ width: '150px' }} />
              <col style={{ width: '130px' }} />
              <col style={{ width: '130px' }} />
              <col style={{ width: '220px' }} />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Serial Number</th>
                <th className="py-3 px-4">Machine / Equipment</th>
                <th className="py-3 px-4">Assigned Client</th>
                <th className="py-3 px-4">Invoice No.</th>
                <th className="py-3 px-4">Warranty Expiry</th>
                <th className="py-3 px-4">Asset Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSerials.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No machine serial records found matching "{inventorySearchTerm}".
                    <button onClick={() => setInventorySearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : (
                filteredSerials.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{s.serialNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{s.product?.name}</div>
                      <div className="text-[11px] text-slate-400">{s.product?.itemCode}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {s.customerName ? (
                        <div>
                          <div className="font-bold text-slate-200">{s.customerName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{s.customerPhone}</div>
                        </div>
                      ) : (
                        <span className="text-slate-500 italic">Unassigned (Factory Stock)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      {s.invoiceNumber || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      {s.warrantyEndDate ? new Date(s.warrantyEndDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        s.status === 'UNDER_WARRANTY'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : s.status === 'IN_STOCK'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {s.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                        {s.status === 'IN_STOCK' ? (
                          <button
                            onClick={() => {
                              setDispatchModalItem(s);
                              setCustomerName('');
                              setCustomerPhone('');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow-md shadow-emerald-600/20"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dispatch</span>
                          </button>
                        ) : (
                          <span className="text-emerald-400 font-bold text-[10px] flex items-center gap-1 px-1.5 py-1 bg-emerald-500/10 rounded border border-emerald-500/20">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Warranty</span>
                          </span>
                        )}
                        <button
                          onClick={() => handleOpenEditSerial(s)}
                          title="Edit Machine Serial Details"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingSerial(s)}
                          title="Delete / Void Serial (with audit log)"
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Modal */}
      {dispatchModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>Dispatch & Activate Warranty</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono">
                    {dispatchModalItem.serialNumber}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">{dispatchModalItem.product?.name}</p>
              </div>
              <button
                onClick={() => setDispatchModalItem(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-400 block mb-1">Customer / Company Name *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tata AutoComp Systems Ltd."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Customer Phone / WhatsApp</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91-9881023456"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Customer Email</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="procurement@company.com"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Tax Invoice / DC Number</label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="AG/INV/2026-27/015"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                <strong>Automatic Lifecycle Action: </strong>
                Dispatching will register a 12-month digital warranty and schedule preventive maintenance & AMC countdowns.
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setDispatchModalItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDispatch}
                disabled={isSubmitting}
                className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 disabled:opacity-50"
              >
                {isSubmitting ? 'Dispatching...' : 'Confirm Dispatch & Register Warranty'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Machine Serial Delete Audit Modal */}
      {deletingSerial && (
        <DeleteAuditModal
          isOpen={!!deletingSerial}
          onClose={() => setDeletingSerial(null)}
          onConfirm={handleDeleteSerial}
          itemType="Machine Serial Asset"
          itemNumber={deletingSerial.serialNumber}
          partyName={deletingSerial.customerName || deletingSerial.product?.name || 'Factory Stock'}
          amount={deletingSerial.invoiceNumber || 'In Inventory'}
          isTestEntry={true}
        />
      )}

      {/* Edit Machine Serial Modal */}
      {editingSerial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Edit Machine Serial {editingSerial.serialNumber}</h3>
              </div>
              <button onClick={() => setEditingSerial(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSerial} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Customer / Company</label>
                  <input
                    type="text"
                    value={editSerialForm.customerName}
                    onChange={(e) => setEditSerialForm({ ...editSerialForm, customerName: e.target.value })}
                    placeholder="e.g. Tata AutoComp Systems Ltd."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Customer Phone</label>
                  <input
                    type="text"
                    value={editSerialForm.customerPhone}
                    onChange={(e) => setEditSerialForm({ ...editSerialForm, customerPhone: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Invoice Number</label>
                  <input
                    type="text"
                    value={editSerialForm.invoiceNumber}
                    onChange={(e) => setEditSerialForm({ ...editSerialForm, invoiceNumber: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Asset Status</label>
                  <select
                    value={editSerialForm.status}
                    onChange={(e) => setEditSerialForm({ ...editSerialForm, status: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="IN_STOCK">IN STOCK (Warehouse)</option>
                    <option value="DISPATCHED">DISPATCHED</option>
                    <option value="UNDER_WARRANTY">UNDER WARRANTY</option>
                    <option value="UNDER_AMC">UNDER AMC</option>
                    <option value="SCRAPPED">SCRAPPED / RETIRED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Warranty Expiry Date</label>
                <input
                  type="date"
                  value={editSerialForm.warrantyEndDate}
                  onChange={(e) => setEditSerialForm({ ...editSerialForm, warrantyEndDate: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <label className="block text-amber-300 font-bold mb-1">
                  Reason for Modification (Mandatory Audit Trail) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Corrected buyer name / updated warranty expiry date"
                  value={editSerialForm.editReason}
                  onChange={(e) => setEditSerialForm({ ...editSerialForm, editReason: e.target.value })}
                  className="w-full bg-slate-900 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingSerial(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save Serial Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
