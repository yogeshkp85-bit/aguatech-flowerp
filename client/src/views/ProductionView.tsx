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
  UserCheck,
  Printer
} from 'lucide-react';
import { WorkOrder, Product } from '../types';

export const ProductionView: React.FC = () => {
  const [workOrders, setWorkOrders] = useState<any[]>([]);
  const [boms, setBoms] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stages, setStages] = useState<string[]>([]);
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [expandedMisId, setExpandedMisId] = useState<string | null>(null);
  const [selectedPrintJobCard, setSelectedPrintJobCard] = useState<any | null>(null);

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
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-sm text-cyan-400">{wo.workOrderNumber}</span>
                      {wo.projectNumber && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          Project: {wo.projectNumber}
                        </span>
                      )}
                      {wo.partNumber && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Part No: {wo.partNumber}
                        </span>
                      )}
                      {wo.salesOrder && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          SO: {wo.salesOrder.orderNumber}
                        </span>
                      )}
                      {wo.customerName && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                          Client: {wo.customerName} {wo.customerPoNumber ? `(PO: ${wo.customerPoNumber})` : ''}
                        </span>
                      )}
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
                    <h4 className="text-base font-bold text-white mt-1.5 flex items-center gap-2">
                      <span>{wo.product?.name}</span>
                      <button
                        type="button"
                        onClick={() => setExpandedMisId(expandedMisId === wo.id ? null : wo.id)}
                        className="text-[11px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold border border-slate-700 flex items-center gap-1 ml-2 transition-colors"
                      >
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>{expandedMisId === wo.id ? 'Hide MIS Plan' : '📋 View MIS Input & Output Plan'}</span>
                      </button>
                    </h4>
                    <p className="text-xs text-slate-400">Shop Supervisor: {wo.supervisor || 'Rajesh Patil'}</p>
                    {wo.notes && (
                      <p className="text-xs text-cyan-300/80 mt-0.5 italic">Note: {wo.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPrintJobCard(wo)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-1.5 border border-cyan-500/30 transition-colors shadow"
                      title="Print Official Shop Floor Job Card & Routing Traveller"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Job Card</span>
                    </button>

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

                {/* Expandable MIS Process Plan (Input / Output inline tracking) */}
                {expandedMisId === wo.id && (
                  <div className="p-4 bg-slate-950/80 rounded-xl border border-cyan-500/30 space-y-3 animate-fade-in text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <div className="font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                        <span>Management Information System (MIS) — Shop Floor Process Plan</span>
                      </div>
                      <span className="font-mono text-[10px] text-cyan-300">
                        Project: {wo.projectNumber || 'PRJ-2026-001'} | Part: {wo.partNumber || wo.product?.itemCode}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        {
                          stage: '1. FABRICATION & LASER BLANKING',
                          input: 'Prime MS Plates IS-2062, Laser Blanking released to CNC nesting',
                          output: 'Chassis & Mast structural frame ready for pin machining'
                        },
                        {
                          stage: '2. PRECISION MACHINING',
                          input: 'EN-8 pivot pins, bushing housings, wheel axles',
                          output: 'Boring to ±0.02 mm H7/g6 pin clearance verified'
                        },
                        {
                          stage: '3. MIG/CO2 WELDING & NDT',
                          input: 'ER-70S-6 filler wire, continuous fillet & butt welds',
                          output: 'Dye Penetrant (DPI) & visual weld check PASSED'
                        },
                        {
                          stage: '4. SHOT BLAST & PU PAINTING',
                          input: 'SA 2.5 shot blast, Epoxy primer (40µm), PU top coat',
                          output: 'Signal Blue finish cured, DFT 75-80 microns verified'
                        },
                        {
                          stage: '5. MECHANICAL & HYDRAULIC ASSEMBLY',
                          input: 'Powerpack 2.2kW, gear pump, hydraulic cylinders, tandem rollers',
                          output: 'Complete mechanical assembly ready for wiring'
                        },
                        {
                          stage: '6. ELECTRICAL & CONTROLLER',
                          input: 'AC motor controller, Curtis/Zapi harness, micro-switches',
                          output: 'Electrical dry test, belly button & horn verified'
                        },
                        {
                          stage: '7. 125% PDI PROOF LOAD TEST',
                          input: 'Calibrated test weights, 165 Bar hydraulic pressure hold',
                          output: 'PDI Pass Certificate issued & Machine Serial No. Assigned'
                        }
                      ].map((s, sIdx) => (
                        <div key={sIdx} className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                          <div className="font-bold text-cyan-300 text-[11px]">{s.stage}</div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-semibold">MIS Input:</span>
                            <div className="text-[11px] text-slate-300">{s.input}</div>
                          </div>
                          <div>
                            <span className="text-[10px] text-emerald-400 uppercase font-semibold">MIS Output:</span>
                            <div className="text-[11px] text-emerald-300 font-mono">{s.output}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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

                {/* Expandable MIS Process Plan (Input / Output inline tracking) */}
                {expandedMisId === wo.id && (
                  <div className="p-4 bg-slate-950/80 rounded-xl border border-cyan-500/30 space-y-3 animate-fade-in text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <div className="font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                        <span>Management Information System (MIS) — Shop Floor Process Plan</span>
                      </div>
                      <span className="font-mono text-[10px] text-cyan-300">
                        Project: {wo.projectNumber || 'PRJ-2026-001'} | Part: {wo.partNumber || wo.product?.itemCode}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        {
                          stage: '1. FABRICATION & LASER BLANKING',
                          input: 'Prime MS Plates IS-2062, Laser Blanking released to CNC nesting',
                          output: 'Chassis & Mast structural frame ready for pin machining'
                        },
                        {
                          stage: '2. PRECISION MACHINING',
                          input: 'EN-8 pivot pins, bushing housings, wheel axles',
                          output: 'Boring to ±0.02 mm H7/g6 pin clearance verified'
                        },
                        {
                          stage: '3. MIG/CO2 WELDING & NDT',
                          input: 'ER-70S-6 filler wire, continuous fillet & butt welds',
                          output: 'Dye Penetrant (DPI) & visual weld check PASSED'
                        },
                        {
                          stage: '4. SHOT BLAST & PU PAINTING',
                          input: 'SA 2.5 shot blast, Epoxy primer (40µm), PU top coat',
                          output: 'Signal Blue finish cured, DFT 75-80 microns verified'
                        },
                        {
                          stage: '5. MECHANICAL & HYDRAULIC ASSEMBLY',
                          input: 'Powerpack 2.2kW, gear pump, hydraulic cylinders, tandem rollers',
                          output: 'Complete mechanical assembly ready for wiring'
                        },
                        {
                          stage: '6. ELECTRICAL & CONTROLLER',
                          input: 'AC motor controller, Curtis/Zapi harness, micro-switches',
                          output: 'Electrical dry test, belly button & horn verified'
                        },
                        {
                          stage: '7. 125% PDI PROOF LOAD TEST',
                          input: 'Calibrated test weights, 165 Bar hydraulic pressure hold',
                          output: 'PDI Pass Certificate issued & Machine Serial No. Assigned'
                        }
                      ].map((s, sIdx) => (
                        <div key={sIdx} className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                          <div className="font-bold text-cyan-300 text-[11px]">{s.stage}</div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-semibold">MIS Input:</span>
                            <div className="text-[11px] text-slate-300">{s.input}</div>
                          </div>
                          <div>
                            <span className="text-[10px] text-emerald-400 uppercase font-semibold">MIS Output:</span>
                            <div className="text-[11px] text-emerald-300 font-mono">{s.output}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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

      {/* PRINTABLE SHOP FLOOR JOB CARD & ROUTING TRAVELLER MODAL */}
      {selectedPrintJobCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto text-slate-200">
            {/* Action Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Shop Floor Job Card: {selectedPrintJobCard.woNumber}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  {selectedPrintJobCard.currentStage}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Job Card</span>
                </button>
                <button
                  onClick={() => setSelectedPrintJobCard(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Sheet */}
            <div className="bg-slate-950 border border-slate-700/80 rounded-xl p-6 sm:p-8 space-y-6 text-xs text-slate-300">
              {/* Header Letterhead */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-cyan-500/40">
                <div>
                  <div className="text-xl font-black text-white tracking-wider flex items-center gap-2">
                    <span className="text-cyan-400">AGUATECH</span> ENTERPRISE
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Heavy MHE Fabrication & Assembly Plant &bull; Gat No. 124, Wagholi Works, Pune - 412207
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    ISO 9001:2015 Certified Manufacturing Facility &bull; Plant Works Tel: +91-9890123456
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 border border-cyan-500/30 px-3 py-1 rounded bg-cyan-950/40 inline-block font-mono">
                    SHOP FLOOR JOB CARD & ROUTING TRAVELLER
                  </div>
                  <div className="mt-2 text-xs">
                    <span className="text-slate-400">Card Ref:</span> <strong className="text-white font-mono">JC-{selectedPrintJobCard.woNumber}</strong>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-400">Issue Date:</span> <span className="font-mono">{new Date().toLocaleDateString()}</span>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-400">Target Dispatch:</span> <span className="font-mono text-emerald-400 font-bold">{selectedPrintJobCard.targetDate ? new Date(selectedPrintJobCard.targetDate).toLocaleDateString() : 'As Per Schedule'}</span>
                  </div>
                </div>
              </div>

              {/* Manufacturing Job Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">PROJECT NUMBER:</span>
                  <span className="font-mono font-bold text-cyan-400 text-xs">{selectedPrintJobCard.projectNumber || 'AEPL/26-27/0135'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">PART NUMBER:</span>
                  <span className="font-mono font-bold text-amber-400 text-xs">{selectedPrintJobCard.partNumber || selectedPrintJobCard.product?.itemCode || 'MHE-PART-01'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">SALES ORDER REF:</span>
                  <span className="font-mono font-semibold text-slate-200">{selectedPrintJobCard.salesOrder?.orderNumber || 'SO-2026-0046'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">BATCH QUANTITY:</span>
                  <span className="font-bold text-emerald-400 text-xs">{selectedPrintJobCard.quantity} Unit(s)</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">CUSTOMER & PO REF:</span>
                  <span className="font-semibold text-white">{selectedPrintJobCard.customerName || 'M/s NLMK India Coating Pvt. Ltd.'}</span>
                  {selectedPrintJobCard.customerPoNumber && (
                    <span className="font-mono text-slate-300 ml-1.5">(PO: {selectedPrintJobCard.customerPoNumber})</span>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">EQUIPMENT MODEL & SPECS:</span>
                  <span className="font-bold text-cyan-300">{selectedPrintJobCard.product?.name || 'Heavy Material Handling Equipment'}</span>
                  <div className="text-[10px] text-slate-400">{selectedPrintJobCard.product?.category} &bull; Capacity: {selectedPrintJobCard.product?.specs?.capacity || 'Standard'}</div>
                </div>
              </div>

              {/* 7 Standard Routing Stages Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white uppercase text-[11px] tracking-wider">Manufacturing Process Routing (7 Stages):</span>
                  <span className="text-[10px] text-cyan-400 font-mono">Traveller Must Accompany Workpiece</span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 w-8 text-center">#</th>
                        <th className="py-2.5 px-3">Process Stage</th>
                        <th className="py-2.5 px-3">Workstation / Machine</th>
                        <th className="py-2.5 px-3">Key Process Parameters</th>
                        <th className="py-2.5 px-3 text-center">Operator</th>
                        <th className="py-2.5 px-3 text-center">QC Stamp</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {[
                        { stage: '1. Laser Cutting & Blanking', station: 'CNC Fiber Laser 6kW', param: 'IS 2062 MS Plates, Nesting tolerance ±0.2mm', op: 'K. More', status: 'COMPLETED' },
                        { stage: '2. CNC Bending & Forming', station: '150T CNC Press Brake', param: 'Bend angle 90° ±0.5°, Mast channel forming', op: 'S. Jadhav', status: 'COMPLETED' },
                        { stage: '3. MIG Welding & Fixturing', station: 'Fronius MIG Station', param: 'CO2 Shielding, Continuous fillet, DPI Weld check', op: 'R. Shinde', status: 'COMPLETED' },
                        { stage: '4. Shot Blasting & PU Coating', station: 'Wheelabrator & Spray Booth', param: 'SA 2.5 cleanliness, PU Topcoat DFT 80µm', op: 'D. Gaikwad', status: selectedPrintJobCard.currentStage === 'ASSEMBLY' || selectedPrintJobCard.currentStage === 'TESTING_QC' || selectedPrintJobCard.currentStage === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS' },
                        { stage: '5. Mechanical & Hydraulic Assembly', station: 'Assembly Bay 2', param: 'Cylinder alignment, Powerpack 2.2kW, Rollers', op: 'P. Pawar', status: selectedPrintJobCard.currentStage === 'TESTING_QC' || selectedPrintJobCard.currentStage === 'COMPLETED' ? 'COMPLETED' : selectedPrintJobCard.currentStage === 'ASSEMBLY' ? 'IN_PROGRESS' : 'PENDING' },
                        { stage: '6. Electrical Wiring & Control Harness', station: 'Electrical Wiring Cell', param: 'Curtis controller harness, emergency stop, limit sw.', op: 'A. Kulkarni', status: selectedPrintJobCard.currentStage === 'TESTING_QC' || selectedPrintJobCard.currentStage === 'COMPLETED' ? 'COMPLETED' : 'PENDING' },
                        { stage: '7. 125% Proof Load Testing & PDI', station: 'Static & Dynamic Test Pit', param: '125% Static Load (5 min), Deflection < L/800, PDI Cert', op: 'Y. Patil (QA)', status: selectedPrintJobCard.currentStage === 'COMPLETED' ? 'COMPLETED' : 'PENDING' }
                      ].map((step, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/30 text-[11px]">
                          <td className="py-2.5 px-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-sans font-bold text-white">{step.stage}</td>
                          <td className="py-2.5 px-3 font-sans text-cyan-300">{step.station}</td>
                          <td className="py-2.5 px-3 font-sans text-slate-400">{step.param}</td>
                          <td className="py-2.5 px-3 text-center font-sans text-slate-300">{step.op}</td>
                          <td className="py-2.5 px-3 text-center">
                            {step.status === 'COMPLETED' ? (
                              <span className="text-emerald-400 font-bold text-[10px] border border-emerald-500/30 px-1.5 py-0.5 rounded bg-emerald-950/40 font-sans">
                                PASSED
                              </span>
                            ) : (
                              <span className="text-slate-500 font-sans text-[10px]">Pending</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-sans">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              step.status === 'COMPLETED'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : step.status === 'IN_PROGRESS'
                                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}>
                              {step.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* QA Verification Checklist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-900/40 border border-slate-800 text-[11px]">
                <div className="space-y-1">
                  <div className="font-bold text-white uppercase text-[10px]">Quality Gate Checkpoints:</div>
                  <div className="text-slate-300 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> IS 2062 Grade E250 Steel Chemical Composition MTC Verified</div>
                  <div className="text-slate-300 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Dye Penetrant Inspection (DPI) on weld joints: Zero Crack/Pores</div>
                  <div className="text-slate-300 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Surface preparation SA 2.5 + PU paint DFT: 80 - 100 Microns</div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-white uppercase text-[10px]">PDI & Dispatch Clearance:</div>
                  <div className="text-slate-300 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 125% Proof Load Test executed on test rig: Zero permanent set</div>
                  <div className="text-slate-300 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Hydraulic pressure relief valve calibrated to 160 Bar</div>
                  <div className="text-slate-300 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Deadman safety belly-button & emergency stop trip test: PASSED</div>
                </div>
              </div>

              {/* Sign-off Blocks */}
              <div className="grid grid-cols-3 pt-6 border-t border-slate-800 text-xs">
                <div>
                  <div className="text-slate-400">Shop Floor Supervisor:</div>
                  <div className="font-bold text-white mt-1">{selectedPrintJobCard.supervisor || 'Rajesh Patil'}</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-4">Wagholi Production Shop</div>
                </div>
                <div className="text-center">
                  <div className="text-slate-400">Quality Assurance Lead:</div>
                  <div className="font-bold text-emerald-400 mt-1">Yogesh Patil / QA Head</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-4">PDI Inspection Stamp & Sign</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400">Works Director:</div>
                  <div className="font-bold text-cyan-400 mt-1">AGUATECH ENTERPRISE</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-4">Dispatch Clearance Sign</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
