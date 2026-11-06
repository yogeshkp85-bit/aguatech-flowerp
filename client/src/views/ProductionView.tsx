import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Cpu, 
  Layers, 
  CheckCircle2, 
  ArrowRight, 
  Play, 
  Clock, 
  ShieldCheck, 
  Plus, 
  Sparkles,
  Hammer,
  X,
  Calendar,
  UserCheck
} from 'lucide-react';
import { WorkOrder, Product } from '../types';

export const ProductionView: React.FC = () => {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [boms, setBoms] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stages, setStages] = useState<string[]>([]);
  const [advancingId, setAdvancingId] = useState<string | null>(null);

  // Create Work Order Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [productId, setProductId] = useState<string>('');
  const [bomId, setBomId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [supervisor, setSupervisor] = useState<string>('Rajesh Patil (Shop Floor Lead)');
  const [targetDate, setTargetDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [woRes, bomRes, prodRes] = await Promise.all([
        axios.get('/api/production/work-orders'),
        axios.get('/api/production/boms'),
        axios.get('/api/masters/products')
      ]);

      if (woRes.data.workOrders) setWorkOrders(woRes.data.workOrders);
      if (woRes.data.stages) setStages(woRes.data.stages);
      if (bomRes.data.boms) setBoms(bomRes.data.boms);
      if (prodRes.data.products) {
        setProducts(prodRes.data.products);
        if (prodRes.data.products.length > 0 && !productId) {
          setProductId(prodRes.data.products[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch production data:', err);
    }
  };

  const handleAdvanceStage = async (wo: WorkOrder) => {
    setAdvancingId(wo.id);
    try {
      const res = await axios.post(`/api/production/work-orders/${wo.id}/advance-stage`);
      fetchData();
      if (res.data.stage === 'TESTING_QC' || res.data.stage === 'COMPLETED') {
        alert(`Stage updated to ${res.data.stage}! Machine Serial Number registered for Asset & Warranty tracking.`);
      }
    } catch (err: any) {
      alert(`Error advancing stage: ${err.message}`);
    } finally {
      setAdvancingId(null);
    }
  };

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) {
      alert('Please select an equipment model');
      return;
    }

    try {
      await axios.post('/api/production/work-orders', {
        productId,
        bomId: bomId || undefined,
        quantity: Number(quantity),
        supervisor,
        targetDate: targetDate || undefined,
        notes
      });

      alert('Shop Floor Work Order & Job Card successfully created!');
      setIsModalOpen(false);
      setQuantity(1);
      setNotes('');
      fetchData();
    } catch (err: any) {
      alert(`Error creating Work Order: ${err.response?.data?.error || err.message}`);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Manufacturing & Production Planning (PPL / MRP)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              Wagholi Assembly Plant
            </span>
          </h2>
          <p className="text-xs text-slate-400">Manage multi-level Bill of Materials (BOM), shop-floor routing stages, and serial number generation upon QC</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-cyan-600/20"
        >
          <Plus className="w-4 h-4" />
          <span>New Work Order / Job Card</span>
        </button>
      </div>

      {/* Active Work Orders Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Hammer className="w-4 h-4 text-cyan-400" />
            <span>Active Shop Floor Work Orders & Job Cards</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">{workOrders.length} In Progress</span>
        </div>

        <div className="space-y-4">
          {workOrders.map((wo) => {
            const currentStageIndex = stages.indexOf(wo.currentStage);
            return (
              <div key={wo.id} className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-cyan-400">{wo.workOrderNumber}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        Qty: {wo.quantity} Unit(s)
                      </span>
                      {wo.targetDate && (
                        <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-400" />
                          <span>Target: {new Date(wo.targetDate).toLocaleDateString()}</span>
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-white mt-1">{wo.product?.name}</h4>
                    <p className="text-xs text-slate-400">Supervisor: {wo.supervisor || 'Rajesh Patil'}</p>
                    {wo.notes && (
                      <p className="text-xs text-cyan-300/80 mt-1 italic">Note: {wo.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleAdvanceStage(wo)}
                      disabled={advancingId === wo.id || wo.currentStage === 'COMPLETED'}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-600/20 disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{wo.currentStage === 'COMPLETED' ? 'Production Completed' : 'Advance to Next Stage'}</span>
                    </button>
                  </div>
                </div>

                {/* Stage Routing Stepper */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Shop Floor Routing Progress:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {stages.map((stg, idx) => {
                      const isPassed = idx < currentStageIndex;
                      const isCurrent = idx === currentStageIndex;
                      return (
                        <div
                          key={stg}
                          className={`p-2 rounded-xl text-center border transition-all text-xs ${
                            isPassed
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              : isCurrent
                              ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-lg shadow-cyan-500/20 font-bold'
                              : 'bg-slate-900/40 border-slate-800 text-slate-600'
                          }`}
                        >
                          <div className="text-[10px] font-mono opacity-60">Step {idx + 1}</div>
                          <div className="text-[11px] truncate mt-0.5">{stg}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bill of Materials (BOM) Explorer */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              <span>Multi-Level Engineering Bill of Materials (BOM)</span>
            </h3>
            <p className="text-xs text-slate-400">Exploded assembly tree with raw materials, hydraulics, and sub-assemblies</p>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded bg-purple-500/10 text-purple-400 font-mono font-semibold">
            BOM-ELSTK-15-V1
          </span>
        </div>

        {boms.map((b) => (
          <div key={b.id} className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">{b.name}</span>
              <span className="text-slate-400">Linked Equipment: {b.product?.name}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-2.5 px-4">Item Code</th>
                    <th className="py-2.5 px-4">Component / Sub-Assembly</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Qty Required</th>
                    <th className="py-2.5 px-4">Unit</th>
                    <th className="py-2.5 px-4 text-right">Standard Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {b.items?.map((bi: any) => (
                    <tr key={bi.id} className="hover:bg-slate-850/40">
                      <td className="py-2.5 px-4 font-mono text-cyan-400 font-semibold">{bi.itemCode}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-200">{bi.name}</td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                          {bi.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-white">{bi.qtyRequired}</td>
                      <td className="py-2.5 px-4 text-slate-400">{bi.unit}</td>
                      <td className="py-2.5 px-4 font-mono text-right text-emerald-400">
                        ₹{bi.costPerUnit.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* CREATE WORK ORDER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Create Shop Floor Work Order</h3>
                <p className="text-xs text-slate-400">Initiate manufacturing job card on Wagholi factory routing</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkOrder} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Equipment Model *</label>
                <select
                  required
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.itemCode})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Production Batch Qty</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Target Completion Date</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Shop Floor Supervisor</label>
                <input
                  type="text"
                  value={supervisor}
                  onChange={(e) => setSupervisor(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Special Manufacturing Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Dual mast polyurethane coating, heavy load test report mandatory"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold shadow-lg shadow-cyan-600/20"
                >
                  Issue Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
