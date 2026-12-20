import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FileText, 
  Plus, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  Download, 
  Share2, 
  ArrowRight,
  ShieldCheck,
  Building2,
  X
} from 'lucide-react';
import { Quotation, Product, Lead } from '../types';
import { ProductModelSelector } from '../components/ProductModelSelector';
import { detectPresetForProduct, PRESET_MAP } from '../utils/quotationPresets';

interface QuotationsViewProps {
  initialLead?: Lead | null;
  onClearInitialLead?: () => void;
  onOrderCreated?: () => void;
}

export const QuotationsView: React.FC<QuotationsViewProps> = ({ 
  initialLead, 
  onClearInitialLead,
  onOrderCreated 
}) => {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  // Form State
  const [customerName, setCustomerName] = useState<string>('');
  const [customerCompany, setCustomerCompany] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [stateCode, setStateCode] = useState<string>('MH');
  const [discountType, setDiscountType] = useState<'AMOUNT' | 'PERCENT'>('AMOUNT');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [leadId, setLeadId] = useState<string | undefined>(undefined);

  const [items, setItems] = useState<any[]>([
    {
      productId: '',
      modelCode: 'AEFE 1.5',
      description: 'AEPL Fully Electric Walkie Stacker 1.5 Ton (3.0m Duplex)',
      technicalScope: PRESET_MAP.ELECTRIC_STACKER.defaultBullets,
      hsnCode: '84271000',
      quantity: 1,
      unitRate: 265000,
      gstPercent: 18.0,
      scopeManuallyEdited: false,
      hsnManuallyEdited: false,
      rateManuallyEdited: false
    }
  ]);

  useEffect(() => {
    fetchQuotations();
    fetchProducts();
  }, []);

  useEffect(() => {
    if (initialLead) {
      setCustomerName(initialLead.buyerName);
      setCustomerCompany(initialLead.companyName || '');
      setCustomerEmail(initialLead.email || '');
      setCustomerPhone(initialLead.phone || '');
      setCustomerAddress(`${initialLead.city || 'Pune'}, ${initialLead.state || 'MH'}`);
      setLeadId(initialLead.id);
      
      // Auto-populate inquiry item(s) — supports multi-product RFQs
      let multiItems: Array<{ selectedProductCode?: string; productName: string; quantity?: number; unitPrice?: number; customSpecs?: string; hsnCode?: string }> = [];
      if (initialLead.buyerDetailsJson) {
        try {
          const parsed = JSON.parse(initialLead.buyerDetailsJson);
          if (Array.isArray(parsed.productItems)) {
            multiItems = parsed.productItems.filter((it: any) => it && String(it.productName || '').trim().length > 0);
          }
        } catch (e) {}
      }

      setItems(
        multiItems.length > 0
          ? multiItems.map((it) => {
              const desc = `${it.productName}${it.customSpecs ? ` (${it.customSpecs})` : ''}`;
              const matchedProd = it.selectedProductCode
                ? products.find(p => p.itemCode.toLowerCase() === String(it.selectedProductCode).toLowerCase())
                : undefined;
              const detected = detectPresetForProduct(desc, matchedProd?.itemCode || it.selectedProductCode);
              const grossRate = Number(it.unitPrice) || 0;
              const basicRate = grossRate > 0
                ? Math.round((grossRate / 1.18) * 100) / 100
                : (matchedProd?.basePrice || detected.defaultRate || 285000);
              return {
                productId: matchedProd?.id || '',
                modelCode: matchedProd?.itemCode || it.selectedProductCode || '',
                description: desc,
                technicalScope: matchedProd?.description || detected.defaultBullets,
                hsnCode: (it.hsnCode && it.hsnCode !== '84279000') ? it.hsnCode : (matchedProd?.hsnCode || detected.defaultHsn || '84279000'),
                quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
                unitRate: basicRate,
                gstPercent: matchedProd?.gstRate || 18.0,
                scopeManuallyEdited: false,
                hsnManuallyEdited: false,
                rateManuallyEdited: grossRate > 0
              };
            })
          : (() => {
              const detected = detectPresetForProduct(initialLead.productName || '');
              return [
                {
                  productId: '',
                  modelCode: '',
                  description: initialLead.productName,
                  technicalScope: detected.defaultBullets,
                  hsnCode: detected.defaultHsn || '84279000',
                  quantity: Number(initialLead.quantity) || 1,
                  unitRate: detected.defaultRate || 285000,
                  gstPercent: 18.0,
                  scopeManuallyEdited: false,
                  hsnManuallyEdited: false,
                  rateManuallyEdited: false
                }
              ];
            })()
      );
      setIsModalOpen(true);
    }
  }, [initialLead, products]);

  const fetchQuotations = async () => {
    try {
      const res = await axios.get('/api/quotations');
      if (res.data.quotations) setQuotations(res.data.quotations);
    } catch (err) {
      console.error('Failed to fetch quotations:', err);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get('/api/masters/products');
      if (res.data.products) setProducts(res.data.products);
    } catch (err) {
      console.error('Failed to fetch products:', err);
    }
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        productId: '',
        modelCode: '',
        description: '',
        technicalScope: '',
        hsnCode: '84279000',
        quantity: 1,
        unitRate: 0,
        gstPercent: 18.0,
        scopeManuallyEdited: false,
        hsnManuallyEdited: false,
        rateManuallyEdited: false
      }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleProductSelectForRow = (index: number, prod: Product) => {
    const detected = detectPresetForProduct(prod.name, prod.itemCode);
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      productId: prod.id,
      modelCode: prod.itemCode,
      description: prod.name,
      technicalScope: prod.description || detected.defaultBullets,
      hsnCode: prod.hsnCode || detected.defaultHsn || '84279000',
      unitRate: prod.basePrice || detected.defaultRate || 0,
      gstPercent: prod.gstRate || 18.0,
      scopeManuallyEdited: false,
      hsnManuallyEdited: false,
      rateManuallyEdited: false
    };
    setItems(updated);
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...items];
    const row = { ...updated[index], [field]: value };
    if (field === 'technicalScope') row.scopeManuallyEdited = true;
    if (field === 'hsnCode') row.hsnManuallyEdited = true;
    if (field === 'unitRate') row.rateManuallyEdited = true;
    if (field === 'description' || field === 'modelCode') {
      const nextDesc = field === 'description' ? String(value || '') : String(row.description || '');
      const nextModel = field === 'modelCode' ? String(value || '') : String(row.modelCode || '');
      const matched = nextModel.trim()
        ? products.find(p => p.itemCode.trim().toLowerCase() === nextModel.trim().toLowerCase())
        : undefined;
      if (matched) {
        row.productId = matched.id;
        if (field === 'modelCode' && !nextDesc.trim()) row.description = matched.name;
      }
      const detected = detectPresetForProduct(nextDesc, matched?.itemCode || nextModel);
      if (nextDesc.trim().length >= 3 || nextModel.trim().length >= 3) {
        if (!row.scopeManuallyEdited) row.technicalScope = matched?.description || detected.defaultBullets;
        if (!row.hsnManuallyEdited) row.hsnCode = matched?.hsnCode || detected.defaultHsn || '84279000';
        if (!row.rateManuallyEdited) row.unitRate = matched?.basePrice || detected.defaultRate || 0;
      }
    }
    updated[index] = row;
    setItems(updated);
  };

  // Calculations
  const subTotal = items.reduce((acc, it) => acc + (Number(it.quantity || 1) * Number(it.unitRate || 0)), 0);
  const effectiveDiscountAmt = discountType === 'PERCENT'
    ? Math.min(subTotal, Math.round((subTotal * Math.min(100, Math.max(0, Number(discountValue) || 0))) / 100))
    : Math.min(subTotal, Math.max(0, Number(discountAmount || 0)));
  const taxable = Math.max(0, subTotal - effectiveDiscountAmt);
  const isIntraState = stateCode === 'MH';
  const cgst = isIntraState ? taxable * 0.09 : 0;
  const sgst = isIntraState ? taxable * 0.09 : 0;
  const igst = !isIntraState ? taxable * 0.18 : 0;
  const grandTotal = Math.round(taxable + cgst + sgst + igst);

  const handleCreateQuotation = async () => {
    if (!customerName || items.length === 0) {
      alert('Please enter customer name and at least one item');
      return;
    }

    try {
      await axios.post('/api/quotations', {
        leadId,
        customerName,
        customerCompany,
        customerEmail,
        customerPhone,
        customerAddress,
        stateCode,
        discountType,
        discountValue,
        discountAmount: effectiveDiscountAmt,
        specificationsNotes: JSON.stringify({ discountType, discountValue }),
        items: items.map((it) => ({
          productId: it.productId || undefined,
          description: it.description,
          hsnCode: it.hsnCode || '84279000',
          quantity: Number(it.quantity) || 1,
          unitRate: Number(it.unitRate) || 0,
          gstPercent: Number(it.gstPercent) || 18.0,
          itemSpecsJson: JSON.stringify({
            modelCode: it.modelCode || '',
            technicalScope: it.technicalScope || '',
            uom: 'NOS',
            itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance'
          })
        }))
      });

      setIsModalOpen(false);
      fetchQuotations();
      if (onClearInitialLead) onClearInitialLead();
    } catch (err: any) {
      alert(`Error creating quotation: ${err.message}`);
    }
  };

  const handleConvertToOrder = async (quote: Quotation) => {
    setConvertingId(quote.id);
    try {
      await axios.post(`/api/quotations/${quote.id}/convert-to-order`, {
        advanceReceived: Math.round(quote.grandTotal * 0.5) // default 50% advance
      });
      fetchQuotations();
      if (onOrderCreated) onOrderCreated();
      alert(`Quotation ${quote.quotationNumber} successfully converted to Confirmed Sales Order!`);
    } catch (err: any) {
      alert(`Error converting: ${err.message}`);
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>CPQ & Industrial Quotation Studio</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono">
              GST Compliant
            </span>
          </h2>
          <p className="text-xs text-slate-400">Generate professional machinery proposals, calculate GST tiers, and convert to Sales Orders</p>
        </div>

        <button
          onClick={() => {
            setLeadId(undefined);
            setIsModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Quotation</span>
        </button>
      </div>

      {/* Quotations List */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Quote No.</th>
                <th className="py-3 px-4">Client / Company</th>
                <th className="py-3 px-4">Equipments / Scope</th>
                <th className="py-3 px-4">Taxable Value</th>
                <th className="py-3 px-4">GST (18%)</th>
                <th className="py-3 px-4">Grand Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {quotations.map((q) => (
                <tr key={q.id} className="hover:bg-slate-850/50 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{q.quotationNumber}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-white leading-snug">
                      {q.customerCompany || (q as any).lead?.companyName || q.customerName}
                    </div>
                    {(() => {
                      const comp = (q.customerCompany || (q as any).lead?.companyName || '').trim();
                      const contact = (q.customerName || (q as any).lead?.buyerName || '').trim();
                      if (contact && (!comp || contact.toLowerCase() !== comp.toLowerCase())) {
                        return <div className="text-[11px] text-slate-300 font-medium mt-0.5">👤 {contact}</div>;
                      }
                      return null;
                    })()}
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">{q.customerPhone || (q as any).lead?.phone}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">
                    {q.items && q.items.length > 0 ? (
                      <div className="truncate max-w-[220px]" title={q.items.map(i => i.description).join(', ')}>
                        {q.items[0].description} {q.items.length > 1 ? `(+${q.items.length - 1} more)` : ''}
                      </div>
                    ) : 'Industrial Equipment'}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">
                    ₹{q.taxableAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-400">
                    ₹{(q.cgstAmount + q.sgstAmount + q.igstAmount).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                    ₹{q.grandTotal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      q.status === 'ACCEPTED'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {q.status !== 'ACCEPTED' ? (
                      <button
                        onClick={() => handleConvertToOrder(q)}
                        disabled={convertingId === q.id}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1.5 ml-auto shadow-md shadow-emerald-600/20"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Convert to Order</span>
                      </button>
                    ) : (
                      <span className="text-emerald-400 font-bold text-[11px] flex items-center justify-end gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sales Order Active</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {quotations.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 italic">
                    No quotations generated yet. Click "Create New Quotation" or generate from any lead.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Quotation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>Generate Aguatech Official Quotation</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono">
                    GST Ready
                  </span>
                </h3>
                <p className="text-xs text-slate-400">Formal equipment estimate with HSN codes and breakdown</p>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  if (onClearInitialLead) onClearInitialLead();
                }}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-semibold text-slate-400 block mb-1">Customer / Buyer Name *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. PRIYAMVADA Puranik"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Company Name</label>
                <input
                  type="text"
                  value={customerCompany}
                  onChange={(e) => setCustomerCompany(e.target.value)}
                  placeholder="e.g. Praneeja Engineering Pvt Ltd"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91-XXXXXXXXXX"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Email Address</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="buyer@domain.com"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Delivery Destination / City</label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Pune, Maharashtra"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">GST Tax Jurisdiction</label>
                <select
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="MH">Intra-State Maharashtra (CGST 9% + SGST 9%)</option>
                  <option value="INTER">Inter-State Pan-India (IGST 18%)</option>
                </select>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Equipment Scope & Pricing Items:
                </span>
                <button
                  onClick={handleAddItem}
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="space-y-3">
                {items.map((it, idx) => (
                  <div key={idx} className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 text-xs space-y-2.5">
                    <ProductModelSelector
                      products={products}
                      selectedProductId={it.productId}
                      modelCode={it.modelCode}
                      onSelectProduct={(prod) => handleProductSelectForRow(idx, prod)}
                    />
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-3">
                        <input
                          type="text"
                          value={it.modelCode || ''}
                          onChange={(e) => handleItemChange(idx, 'modelCode', e.target.value)}
                          placeholder="Model No. (e.g. ASP1000)"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-purple-300 font-mono font-bold"
                        />
                      </div>
                      <div className="col-span-4">
                        <input
                          type="text"
                          value={it.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          placeholder="Item description & specifications..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          value={it.hsnCode}
                          onChange={(e) => handleItemChange(idx, 'hsnCode', e.target.value)}
                          placeholder="HSN (84279000)"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div className="col-span-1">
                        <input
                          type="number"
                          value={it.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          placeholder="Qty"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono text-center"
                        />
                      </div>
                      <div className="col-span-1">
                        <input
                          type="number"
                          value={it.unitRate}
                          onChange={(e) => handleItemChange(idx, 'unitRate', e.target.value)}
                          placeholder="Rate"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div className="col-span-1 text-right">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea
                      rows={8}
                      value={it.technicalScope || ''}
                      onChange={(e) => handleItemChange(idx, 'technicalScope', e.target.value)}
                      placeholder="Technical specification bullet points (one per line)..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 text-xs font-mono min-h-[160px] resize-y leading-relaxed"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Totals & Tax Summary */}
            <div className="flex justify-end pt-4 border-t border-slate-800">
              <div className="w-80 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal (Before Tax):</span>
                  <span className="font-mono text-white">₹{subTotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span>Discount:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountType('AMOUNT');
                        setDiscountValue(effectiveDiscountAmt);
                        setDiscountAmount(effectiveDiscountAmt);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${discountType === 'AMOUNT' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                    >
                      ₹
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const pct = subTotal > 0 ? Number(((effectiveDiscountAmt / subTotal) * 100).toFixed(2)) : 0;
                        setDiscountType('PERCENT');
                        setDiscountValue(pct);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${discountType === 'PERCENT' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                    >
                      %
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={discountType === 'PERCENT' ? 100 : undefined}
                      step="any"
                      value={discountType === 'PERCENT' ? discountValue : discountAmount}
                      onChange={(e) => {
                        const num = Math.max(0, Number(e.target.value) || 0);
                        if (discountType === 'PERCENT') {
                          setDiscountValue(num);
                          setDiscountAmount(Math.min(subTotal, Math.round((subTotal * Math.min(100, num)) / 100)));
                        } else {
                          setDiscountValue(num);
                          setDiscountAmount(num);
                        }
                      }}
                      className="w-24 bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-right font-mono text-white text-xs"
                    />
                    {discountType === 'PERCENT' && effectiveDiscountAmt > 0 && (
                      <span className="text-[10px] font-mono text-emerald-400">-₹{effectiveDiscountAmt.toLocaleString('en-IN')}</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Taxable Value:</span>
                  <span className="font-mono text-white">₹{taxable.toLocaleString('en-IN')}</span>
                </div>
                {isIntraState ? (
                  <>
                    <div className="flex justify-between text-slate-400">
                      <span>CGST (9.0%):</span>
                      <span className="font-mono text-white">₹{cgst.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>SGST (9.0%):</span>
                      <span className="font-mono text-white">₹{sgst.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-slate-400">
                    <span>IGST (18.0%):</span>
                    <span className="font-mono text-white">₹{igst.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold pt-2 border-t border-slate-800">
                  <span className="text-white">Grand Total (Incl. GST):</span>
                  <span className="font-mono text-emerald-400">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateQuotation}
                className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-500/25"
              >
                Generate & Save Quotation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
