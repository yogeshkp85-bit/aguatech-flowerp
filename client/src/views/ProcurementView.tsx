import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Truck, 
  ShoppingBag, 
  Receipt, 
  FileCheck, 
  Plus, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Building2, 
  X,
  Trash2,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { PurchaseOrder, GoodsReceiptNote, VendorBill, VendorMaster } from '../types';

type ProcurementTab = 'orders' | 'grns' | 'bills';

export const ProcurementView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ProcurementTab>('orders');

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [grns, setGrns] = useState<GoodsReceiptNote[]>([]);
  const [bills, setBills] = useState<VendorBill[]>([]);
  const [vendors, setVendors] = useState<VendorMaster[]>([]);

  // Create PO Modal
  const [isPoModalOpen, setIsPoModalOpen] = useState<boolean>(false);
  const [poVendorId, setPoVendorId] = useState<string>('');
  const [deliveryDate, setDeliveryDate] = useState<string>('');
  const [paymentTerms, setPaymentTerms] = useState<string>('45 Days Credit from MRN');
  const [deliveryTerms, setDeliveryTerms] = useState<string>('Door Delivery Wagholi Plant');
  const [specialNotes, setSpecialNotes] = useState<string>('');
  const [poItems, setPoItems] = useState<any[]>([
    {
      itemCode: 'RAW-MS-PLT-12',
      description: 'IS 2062 Grade E250 Mild Steel Plates (12mm)',
      hsnCode: '7208',
      quantity: 2,
      unit: 'MT',
      unitRate: 58000,
      taxPercent: 18.0
    }
  ]);

  // Create GRN Modal
  const [isGrnModalOpen, setIsGrnModalOpen] = useState<boolean>(false);
  const [selectedPoForGrn, setSelectedPoForGrn] = useState<PurchaseOrder | null>(null);
  const [vendorDcNo, setVendorDcNo] = useState<string>('');
  const [vendorInvoiceNo, setVendorInvoiceNo] = useState<string>('');
  const [vehicleNumber, setVehicleNumber] = useState<string>('MH-14-EA-7711');
  const [grnRemarks, setGrnRemarks] = useState<string>('Material received in sound condition. Thickness & mill TC verified.');

  useEffect(() => {
    fetchProcurementData();
  }, []);

  const fetchProcurementData = async () => {
    try {
      const [poRes, grnRes, billRes, vendRes] = await Promise.all([
        axios.get('/api/procurement/orders'),
        axios.get('/api/procurement/grns'),
        axios.get('/api/procurement/bills'),
        axios.get('/api/masters/vendors')
      ]);

      if (poRes.data.orders) setOrders(poRes.data.orders);
      if (grnRes.data.grns) setGrns(grnRes.data.grns);
      if (billRes.data.bills) setBills(billRes.data.bills);
      if (vendRes.data.vendors) {
        setVendors(vendRes.data.vendors);
        if (vendRes.data.vendors.length > 0 && !poVendorId) {
          setPoVendorId(vendRes.data.vendors[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch procurement data:', err);
    }
  };

  const handleAddPoItem = () => {
    setPoItems([
      ...poItems,
      {
        itemCode: 'HYD-VALVE-01',
        description: 'Hydraulic Directional Control Valve Block',
        hsnCode: '8481',
        quantity: 2,
        unit: 'Nos',
        unitRate: 14500,
        taxPercent: 18.0
      }
    ]);
  };

  const handleRemovePoItem = (index: number) => {
    if (poItems.length <= 1) return;
    const items = [...poItems];
    items.splice(index, 1);
    setPoItems(items);
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    const items = [...poItems];
    items[index] = { ...items[index], [field]: val };
    setPoItems(items);
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/procurement/orders', {
        vendorId: poVendorId,
        deliveryExpectedDate: deliveryDate || undefined,
        paymentTerms,
        deliveryTerms,
        specialNotes,
        items: poItems
      });

      alert('Purchase Order successfully issued to Vendor!');
      setIsPoModalOpen(false);
      fetchProcurementData();
    } catch (err: any) {
      alert(`Error creating PO: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleCreateGrn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPoForGrn) return;
    try {
      await axios.post('/api/procurement/grns', {
        purchaseOrderId: selectedPoForGrn.id,
        vendorId: selectedPoForGrn.vendorId,
        vendorDcNumber: vendorDcNo || `DC-${Math.floor(1000 + Math.random() * 9000)}`,
        vendorInvoiceRef: vendorInvoiceNo || `INV-${Math.floor(1000 + Math.random() * 9000)}`,
        vehicleNumber,
        itemsReceived: `${selectedPoForGrn.items?.length || 1} line items verified at Wagholi Gate Store`,
        remarks: grnRemarks
      });

      alert(`Goods Receipt Note (GRN) created! Warehouse stock updated.`);
      setIsGrnModalOpen(false);
      setSelectedPoForGrn(null);
      fetchProcurementData();
      setActiveTab('grns');
    } catch (err: any) {
      alert(`Error creating GRN: ${err.response?.data?.error || err.message}`);
    }
  };

  const subTotal = poItems.reduce((acc, it) => acc + (Number(it.quantity) * Number(it.unitRate)), 0);
  const tax = subTotal * 0.18;
  const total = subTotal + tax;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Procurement & Supply Chain Hub (P2P)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              SAP MM Equivalent
            </span>
          </h2>
          <p className="text-xs text-slate-400">Manage Vendor Purchase Orders, Inward Goods Receipt Notes (GRN/MRN), and Vendor Bills with 3-Way Matching</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'orders' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Purchase Orders ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('grns')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'grns' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Goods Receipt (GRN) ({grns.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bills')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'bills' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Vendor Bills & 3-Way Match ({bills.length})</span>
            </button>
          </div>

          <button
            onClick={() => setIsPoModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>New Vendor PO</span>
          </button>
        </div>
      </div>

      {/* 1. PURCHASE ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Vendor Purchase Orders (PO)</h3>
              <p className="text-xs text-slate-400">Purchase orders for structural steel, hydraulic packs, traction motors, and engineering components</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{orders.length} Orders</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">PO Number</th>
                  <th className="py-3 px-4">PO Date</th>
                  <th className="py-3 px-4">Supplier / Vendor</th>
                  <th className="py-3 px-4">Items Summary</th>
                  <th className="py-3 px-4">Total Amount (₹)</th>
                  <th className="py-3 px-4">Expected Delivery</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Inward Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {orders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{po.poNumber}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(po.poDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{po.vendor?.companyName}</div>
                      <div className="text-[11px] text-slate-400">{po.vendor?.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 max-w-xs truncate">
                      {po.items?.[0]?.description || 'Industrial Raw Materials'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      ₹{po.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      {po.deliveryExpectedDate ? new Date(po.deliveryExpectedDate).toLocaleDateString() : '7 Days'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        po.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                      }`}>
                        {po.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {po.status !== 'COMPLETED' ? (
                        <button
                          onClick={() => {
                            setSelectedPoForGrn(po);
                            setIsGrnModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] inline-flex items-center gap-1.5 shadow"
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>Receive (GRN)</span>
                        </button>
                      ) : (
                        <span className="text-emerald-400 font-bold text-[11px] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Received</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. GOODS RECEIPT NOTES (GRN / MRN) TAB */}
      {activeTab === 'grns' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <span>Goods Receipt Notes (GRN / MRN) & Inward Inspection</span>
              </h3>
              <p className="text-xs text-slate-400">Stores gate inward records with material test certificate verification and physical thickness checks</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{grns.length} GRNs</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">GRN Number</th>
                  <th className="py-3 px-4">Receipt Date</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">PO Reference</th>
                  <th className="py-3 px-4">Supplier DC / Challan</th>
                  <th className="py-3 px-4">Vehicle No.</th>
                  <th className="py-3 px-4">Quality Inspector</th>
                  <th className="py-3 px-4 text-right">QC Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {grns.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{g.grnNumber}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(g.receiptDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{g.vendor?.companyName}</td>
                    <td className="py-3.5 px-4 font-mono text-cyan-400">{g.purchaseOrder?.poNumber}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{g.vendorDcNumber || 'N/A'}</td>
                    <td className="py-3.5 px-4 font-mono text-cyan-300">{g.vehicleNumber || 'MH-12-XX-0000'}</td>
                    <td className="py-3.5 px-4 text-slate-300">{g.inspectedBy}</td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {g.inspectionStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. VENDOR BILLS (INWARD INVOICES) & 3-WAY MATCH */}
      {activeTab === 'bills' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-purple-400" />
                <span>Vendor Bills & 3-Way Matching (PO $\leftrightarrow$ GRN $\leftrightarrow$ Inward Bill)</span>
              </h3>
              <p className="text-xs text-slate-400">Verifies that supplier invoice matches purchase order rate and gate quantity received before payment</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{bills.length} Inward Bills</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Bill Number</th>
                  <th className="py-3 px-4">Bill Date</th>
                  <th className="py-3 px-4">Supplier Invoice Ref</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Taxable Value</th>
                  <th className="py-3 px-4">GST (18%)</th>
                  <th className="py-3 px-4">Grand Total (₹)</th>
                  <th className="py-3 px-4">3-Way Match</th>
                  <th className="py-3 px-4 text-right">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {bills.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-purple-400">{b.billNumber}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(b.billDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-200">{b.vendorBillRef}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{b.vendor?.companyName}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">₹{b.taxableAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">₹{(b.cgstAmount + b.sgstAmount + b.igstAmount).toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">₹{b.grandTotal.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {b.matchStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        b.paymentStatus === 'PAID'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {b.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE PURCHASE ORDER MODAL */}
      {isPoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-cyan-400" />
                  <span>Issue Vendor Purchase Order (PO)</span>
                </h3>
                <p className="text-xs text-slate-400">Procure raw materials, hydraulic packs, motors, and engineering components</p>
              </div>
              <button onClick={() => setIsPoModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePo} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Approved Vendor / Supplier *</label>
                  <select
                    required
                    value={poVendorId}
                    onChange={(e) => setPoVendorId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    {vendors.map(v => (
                      <option key={v.id} value={v.id}>{v.companyName} ({v.category})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Delivery Expected Date</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Delivery Incoterms</label>
                  <input
                    type="text"
                    value={deliveryTerms}
                    onChange={(e) => setDeliveryTerms(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              {/* Items Section */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs uppercase tracking-wider">Purchase Order Items:</span>
                  <button
                    type="button"
                    onClick={handleAddPoItem}
                    className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {poItems.map((it, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-800/60 border border-slate-700 grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-12 md:col-span-5">
                        <label className="text-[11px] text-slate-400 block mb-1">Description *</label>
                        <input
                          type="text"
                          required
                          value={it.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <label className="text-[11px] text-slate-400 block mb-1">HSN Code</label>
                        <input
                          type="text"
                          value={it.hsnCode}
                          onChange={(e) => handleItemChange(idx, 'hsnCode', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-1">
                        <label className="text-[11px] text-slate-400 block mb-1">Qty</label>
                        <input
                          type="number"
                          value={it.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <label className="text-[11px] text-slate-400 block mb-1">Unit Rate (₹)</label>
                        <input
                          type="number"
                          value={it.unitRate}
                          onChange={(e) => handleItemChange(idx, 'unitRate', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                        />
                      </div>
                      <div className="col-span-1 md:col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemovePoItem(idx)}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-xs font-mono">
                  <span className="text-slate-400">Taxable: ₹{subTotal.toLocaleString('en-IN')} | GST (18%): ₹{tax.toLocaleString('en-IN')}</span>
                  <span className="font-bold text-white bg-cyan-600/20 border border-cyan-500/30 px-3 py-1 rounded-lg">
                    PO Total: ₹{total.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Technical Specifications / Mill Test Certificate Notes</label>
                <textarea
                  rows={2}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder="e.g. Mill test certificate for chemical composition & tensile strength mandatory with dispatch."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPoModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold shadow-lg shadow-cyan-600/20"
                >
                  Issue Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE GRN MODAL */}
      {isGrnModalOpen && selectedPoForGrn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Inward Goods Receipt Note (GRN)</h3>
                <p className="text-xs text-slate-400">Against {selectedPoForGrn.poNumber} ({selectedPoForGrn.vendor?.companyName})</p>
              </div>
              <button onClick={() => setIsGrnModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGrn} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Supplier DC / Delivery Challan No. *</label>
                <input
                  type="text"
                  required
                  value={vendorDcNo}
                  onChange={(e) => setVendorDcNo(e.target.value)}
                  placeholder="e.g. JINDAL/DC/8842"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Supplier Invoice Number</label>
                <input
                  type="text"
                  value={vendorInvoiceNo}
                  onChange={(e) => setVendorInvoiceNo(e.target.value)}
                  placeholder="e.g. JINDAL/INV/9921"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Delivery Truck / Vehicle Number *</label>
                <input
                  type="text"
                  required
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Store Quality Inspection Remarks</label>
                <textarea
                  rows={2}
                  value={grnRemarks}
                  onChange={(e) => setGrnRemarks(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGrnModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-600/20"
                >
                  Confirm Inward GRN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
