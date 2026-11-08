import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FileText, 
  ShoppingBag, 
  Receipt, 
  Truck, 
  Plus, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Printer, 
  ShieldCheck, 
  CreditCard,
  ChevronDown,
  ChevronUp,
  X,
  Trash2,
  ExternalLink,
  MapPin,
  PhoneCall,
  Sparkles,
  Edit3,
  AlertTriangle
} from 'lucide-react';
import { Quotation, SalesOrder, SalesInvoice, DeliveryChallan, CustomerMaster, Product, Lead } from '../types';
import { useAuth } from '../context/AuthContext';

type SalesTab = 'quotations' | 'orders' | 'invoices';

interface SalesOperationsViewProps {
  initialLead?: Lead | null;
  onClearInitialLead?: () => void;
}

export const SalesOperationsView: React.FC<SalesOperationsViewProps> = ({
  initialLead,
  onClearInitialLead
}) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<SalesTab>('quotations');

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [challans, setChallans] = useState<DeliveryChallan[]>([]);
  const [customers, setCustomers] = useState<CustomerMaster[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Create & Edit Quotation Modal
  const [isCreateQuoteOpen, setIsCreateQuoteOpen] = useState<boolean>(false);
  const [editingQuote, setEditingQuote] = useState<Quotation | null>(null);
  const [editReason, setEditReason] = useState<string>('');

  // Delete Quotation Modal
  const [deletingQuote, setDeletingQuote] = useState<Quotation | null>(null);
  const [deleteReasonPreset, setDeleteReasonPreset] = useState<string>('CREATED_BY_MISTAKE');
  const [deleteCustomReason, setDeleteCustomReason] = useState<string>('');
  const [isDeletingQuote, setIsDeletingQuote] = useState<boolean>(false);

  const [quoteFormData, setQuoteFormData] = useState<any>({
    customerId: '',
    customerName: '',
    customerCompany: '',
    customerEmail: '',
    customerPhone: '',
    customerAddress: '',
    customerGst: '',
    stateCode: 'MH',
    discountAmount: 0,
    paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
    deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance',
    validityDays: 30,
    warrantyTerms: '12 Months Comprehensive Factory Warranty against manufacturing defects',
    freightTerms: 'Freight, transit insurance and unloading charges extra at actuals',
    customerScope: 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
    inspectionTerms: 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
    items: [
      {
        description: 'Material Handling Electric Stacker 1.5 Ton (3.0m Duplex Mast)',
        hsnCode: '8427',
        quantity: 1,
        unitRate: 285000,
        gstPercent: 18.0
      }
    ]
  });

  // Convert to order modal
  const [convertingQuote, setConvertingQuote] = useState<Quotation | null>(null);
  const [poNumber, setPoNumber] = useState<string>('');
  const [poAdvance, setPoAdvance] = useState<number>(0);
  const [poInstructions, setPoInstructions] = useState<string>('');

  // Generate invoice modal
  const [generatingOrder, setGeneratingOrder] = useState<SalesOrder | null>(null);
  const [vehicleNo, setVehicleNo] = useState<string>('MH-12-RN-5842');
  const [transporter, setTransporter] = useState<string>('VRL Logistics / SafeXpress');
  const [eWayBill, setEWayBill] = useState<string>('');

  // Printable preview modals
  const [viewInvoice, setViewInvoice] = useState<SalesInvoice | null>(null);
  const [viewQuotation, setViewQuotation] = useState<Quotation | null>(null);
  const [viewChallan, setViewChallan] = useState<DeliveryChallan | null>(null);

  useEffect(() => {
    fetchSalesData();
  }, []);

  // Pre-fill quotation when initialLead is passed
  useEffect(() => {
    if (initialLead) {
      setQuoteFormData({
        leadId: initialLead.id,
        customerId: '',
        customerName: initialLead.buyerName,
        customerCompany: initialLead.companyName || initialLead.buyerName,
        customerEmail: initialLead.email || '',
        customerPhone: initialLead.phone || '',
        customerAddress: `${initialLead.city || 'Pune'}, ${initialLead.state || 'MH'}`,
        customerGst: '',
        stateCode: initialLead.state?.toUpperCase().includes('MAHA') || initialLead.state === 'MH' ? 'MH' : 'OT',
        discountAmount: 0,
        paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
        deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance',
        validityDays: 30,
        warrantyTerms: '12 Months Comprehensive Factory Warranty against manufacturing defects',
        freightTerms: 'Freight, transit insurance and unloading charges extra at actuals',
        customerScope: 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
        inspectionTerms: 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
        items: [
          {
            description: initialLead.productName || 'Industrial Machinery Equipment',
            hsnCode: '8427',
            quantity: Number(initialLead.quantity) || 1,
            unitRate: 285000,
            gstPercent: 18.0
          }
        ]
      });
      setIsCreateQuoteOpen(true);
      setActiveTab('quotations');
      if (onClearInitialLead) onClearInitialLead();
    }
  }, [initialLead]);

  const fetchSalesData = async () => {
    try {
      const [qRes, oRes, iRes, cRes, custRes, prodRes] = await Promise.all([
        axios.get('/api/quotations'),
        axios.get('/api/orders'),
        axios.get('/api/orders/invoices'),
        axios.get('/api/orders/challans'),
        axios.get('/api/masters/customers'),
        axios.get('/api/masters/products')
      ]);

      if (qRes.data.quotations) setQuotations(qRes.data.quotations);
      if (oRes.data.orders) setOrders(oRes.data.orders);
      if (iRes.data.invoices) setInvoices(iRes.data.invoices);
      if (cRes.data.challans) setChallans(cRes.data.challans);
      if (custRes.data.customers) setCustomers(custRes.data.customers);
      if (prodRes.data.products) setProducts(prodRes.data.products);
    } catch (err) {
      console.error('Failed to fetch sales operations data:', err);
    }
  };

  const handleSelectCustomer = (customerId: string) => {
    const cust = customers.find(c => c.id === customerId);
    if (cust) {
      setQuoteFormData({
        ...quoteFormData,
        customerId: cust.id,
        customerName: cust.contactPerson || cust.companyName,
        customerCompany: cust.companyName,
        customerEmail: cust.email || '',
        customerPhone: cust.phone,
        customerAddress: cust.billingAddress,
        customerGst: cust.gstin || '',
        stateCode: cust.stateCode || 'MH',
        paymentTerms: cust.paymentTerms || quoteFormData.paymentTerms
      });
    }
  };

  const handleAddItem = () => {
    setQuoteFormData({
      ...quoteFormData,
      items: [
        ...quoteFormData.items,
        {
          description: 'Industrial Hydraulic Scissor Lift Table (1.0 Ton Capacity)',
          hsnCode: '8428',
          quantity: 1,
          unitRate: 195000,
          gstPercent: 18.0
        }
      ]
    });
  };

  const handleRemoveItem = (index: number) => {
    if (quoteFormData.items.length <= 1) return;
    const newItems = [...quoteFormData.items];
    newItems.splice(index, 1);
    setQuoteFormData({ ...quoteFormData, items: newItems });
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    const newItems = [...quoteFormData.items];
    newItems[index] = { ...newItems[index], [field]: val };
    setQuoteFormData({ ...quoteFormData, items: newItems });
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find(p => p.id === productId);
    if (prod) {
      const newItems = [...quoteFormData.items];
      newItems[index] = {
        ...newItems[index],
        productId: prod.id,
        description: prod.name,
        hsnCode: prod.hsnCode || '8427',
        unitRate: prod.basePrice,
        gstPercent: prod.gstRate || 18.0
      };
      setQuoteFormData({ ...quoteFormData, items: newItems });
    }
  };

  const calculateQuoteTotals = () => {
    const subtotal = quoteFormData.items.reduce((sum: number, it: any) => {
      const q = Number(it.quantity) || 0;
      const r = Number(it.unitRate) || 0;
      return sum + (q * r);
    }, 0);

    const taxable = Math.max(0, subtotal - (Number(quoteFormData.discountAmount) || 0));
    const isMH = !quoteFormData.stateCode || quoteFormData.stateCode === 'MH';
    const cgst = isMH ? taxable * 0.09 : 0;
    const sgst = isMH ? taxable * 0.09 : 0;
    const igst = !isMH ? taxable * 0.18 : 0;
    const grandTotal = taxable + cgst + sgst + igst;

    return { subtotal, taxable, cgst, sgst, igst, grandTotal, isMH };
  };

  const handleOpenEditQuotation = (q: Quotation) => {
    setEditingQuote(q);
    setEditReason('');
    setQuoteFormData({
      leadId: q.leadId || '',
      customerId: q.customerId || '',
      customerName: q.customerName || '',
      customerCompany: q.customerCompany || '',
      customerEmail: q.customerEmail || '',
      customerPhone: q.customerPhone || '',
      customerAddress: q.customerAddress || '',
      customerGst: q.customerGst || '',
      stateCode: q.stateCode || 'MH',
      discountAmount: q.discountAmount || 0,
      paymentTerms: q.paymentTerms || '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
      deliveryTerms: q.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance',
      validityDays: q.validityDays || 30,
      warrantyTerms: q.warrantyTerms || '12 Months Comprehensive Factory Warranty against manufacturing defects',
      freightTerms: q.freightTerms || 'Freight, transit insurance and unloading charges extra at actuals',
      customerScope: q.customerScope || 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
      inspectionTerms: q.inspectionTerms || 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
      specificationsNotes: q.specificationsNotes || '',
      items: (q.items && q.items.length > 0)
        ? q.items.map(it => ({
            description: it.description,
            hsnCode: it.hsnCode || '8427',
            quantity: it.quantity,
            unitRate: it.unitRate,
            gstPercent: it.gstPercent || 18.0,
            itemSpecsJson: it.itemSpecsJson
          }))
        : [
            {
              description: 'Industrial Machinery Equipment',
              hsnCode: '8427',
              quantity: 1,
              unitRate: 100000,
              gstPercent: 18.0
            }
          ]
    });
    setIsCreateQuoteOpen(true);
  };

  const handleOpenNewQuotation = () => {
    setEditingQuote(null);
    setEditReason('');
    setQuoteFormData({
      customerId: '',
      customerName: '',
      customerCompany: '',
      customerEmail: '',
      customerPhone: '',
      customerAddress: '',
      customerGst: '',
      stateCode: 'MH',
      discountAmount: 0,
      paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
      deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance',
      validityDays: 30,
      warrantyTerms: '12 Months Comprehensive Factory Warranty against manufacturing defects',
      freightTerms: 'Freight, transit insurance and unloading charges extra at actuals',
      customerScope: 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
      inspectionTerms: 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
      items: [
        {
          description: 'Material Handling Electric Stacker 1.5 Ton (3.0m Duplex Mast)',
          hsnCode: '8427',
          quantity: 1,
          unitRate: 285000,
          gstPercent: 18.0
        }
      ]
    });
    setIsCreateQuoteOpen(true);
  };

  const handleSaveQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingQuote) {
        await axios.put(`/api/quotations/${editingQuote.id}`, {
          ...quoteFormData,
          editReason: editReason.trim() || 'Specification / Price adjustment',
          editedByName: currentUser?.name || 'Sales Engineer'
        });
        alert(`Formal Engineering Quotation ${editingQuote.quotationNumber} updated successfully!`);
        setEditingQuote(null);
      } else {
        await axios.post('/api/quotations', quoteFormData);
        alert('Formal Engineering Quotation generated successfully as Draft!\n\n🛡️ [Safe Testing Mode Active]: Saved internally in CPQ engine. No email was sent to customer.');
      }
      setIsCreateQuoteOpen(false);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error saving quotation: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleConfirmDeleteQuotation = async () => {
    if (!deletingQuote) return;
    const presetLabels: Record<string, string> = {
      CREATED_BY_MISTAKE: 'Created by mistake / Wrongly entered',
      INTERNAL_TESTING: 'Internal system testing / Dummy quote',
      CLIENT_REQUIREMENTS_REVISED: 'Customer requirements revised / Superseded by new quote',
      CLIENT_CANCELLED: 'Customer cancelled requirement / Project deferred',
      OTHER: 'Other logical reason'
    };

    const presetText = presetLabels[deleteReasonPreset] || deleteReasonPreset;
    const finalReason = deleteCustomReason.trim() 
      ? `${presetText}: ${deleteCustomReason.trim()}` 
      : presetText;

    try {
      setIsDeletingQuote(true);
      await axios.delete(`/api/quotations/${deletingQuote.id}`, {
        data: {
          reason: finalReason,
          deletedByName: currentUser?.name || 'Sales Engineer',
          revertLeadStage: true
        }
      });

      alert(`Quotation ${deletingQuote.quotationNumber} deleted successfully.\nReason recorded in audit history.`);
      setDeletingQuote(null);
      setDeleteCustomReason('');
      fetchSalesData();
    } catch (err: any) {
      alert(`Error deleting quotation: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDeletingQuote(false);
    }
  };

  const handleExecuteConvertToOrder = async () => {
    if (!convertingQuote) return;
    try {
      await axios.post(`/api/quotations/${convertingQuote.id}/convert-to-order`, {
        customerPoNumber: poNumber || `PO-CLIENT-${Math.floor(1000 + Math.random() * 9000)}`,
        customerPoDate: new Date(),
        advanceReceived: Number(poAdvance) || Math.round(convertingQuote.grandTotal * 0.5),
        specialInstructions: poInstructions
      });

      alert(`Quotation ${convertingQuote.quotationNumber} successfully converted to Confirmed Sales Order!`);
      setConvertingQuote(null);
      fetchSalesData();
      setActiveTab('orders');
    } catch (err: any) {
      alert(`Error converting: ${err.message}`);
    }
  };

  const handleExecuteGenerateInvoice = async () => {
    if (!generatingOrder) return;
    try {
      await axios.post(`/api/orders/${generatingOrder.id}/generate-invoice`, {
        vehicleNumber: vehicleNo,
        transporterName: transporter,
        eWayBillNumber: eWayBill || `2810${Date.now().toString().slice(-8)}`
      });

      alert(`Official GST Tax Invoice and Delivery Challan generated!`);
      setGeneratingOrder(null);
      fetchSalesData();
      setActiveTab('invoices');
    } catch (err: any) {
      alert(`Error generating invoice: ${err.message}`);
    }
  };

  const totals = calculateQuoteTotals();

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Sales Operations & Commercial Nerve Center</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              Lead-to-Cash
            </span>
          </h2>
          <p className="text-xs text-slate-400">Complete enterprise workflow: Engineering Quotations $\to$ Confirmed Sales Orders $\to$ GST Tax Invoices & Delivery Challans</p>
        </div>

        {/* Tab Switcher & New Quote Button */}
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setActiveTab('quotations')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'quotations' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Quotations ({quotations.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'orders' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Confirmed Sales Orders ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'invoices' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>GST Invoices & Challans ({invoices.length})</span>
            </button>
          </div>

          <button
            onClick={handleOpenNewQuotation}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-purple-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>New Quotation</span>
          </button>
        </div>
      </div>

      {/* 1. QUOTATIONS TAB */}
      {activeTab === 'quotations' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Engineering Proposals & Quotations</h3>
              <p className="text-xs text-slate-400">Includes equipment specifications, commercial terms, CGST/SGST/IGST, edit mistakes, delete with reasoning, and 1-click conversion to Sales Order</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{quotations.length} Active Quotes</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Quote No.</th>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Equipment Description</th>
                  <th className="py-3 px-4">Grand Total (₹)</th>
                  <th className="py-3 px-4">Payment Terms</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Formal Print</th>
                  <th className="py-3 px-4 text-center">Manage</th>
                  <th className="py-3 px-4 text-right">Convert Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-purple-400">{q.quotationNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{q.customerCompany || q.customerName}</div>
                      <div className="text-[11px] text-slate-400">{q.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 max-w-xs truncate">
                      {q.items?.[0]?.description || 'Industrial Machinery Equipment'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      ₹{q.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-[180px] truncate text-[11px]">
                      {q.paymentTerms}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        q.status === 'ACCEPTED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : q.status === 'DRAFT'
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                          : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                      }`}>
                        {q.status === 'DRAFT' ? 'DRAFT (INTERNAL)' : q.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setViewQuotation(q)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-slate-700"
                        title="View printable PDF quotation"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEditQuotation(q)}
                          disabled={q.status === 'ACCEPTED'}
                          className="px-2 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-blue-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          title={q.status === 'ACCEPTED' ? 'Quotation converted to Confirmed Order' : 'Edit quotation details, items, or commercial clauses'}
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => {
                            setDeletingQuote(q);
                            setDeleteReasonPreset('CREATED_BY_MISTAKE');
                            setDeleteCustomReason('');
                          }}
                          disabled={q.status === 'ACCEPTED'}
                          className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-rose-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          title={q.status === 'ACCEPTED' ? 'Cannot delete confirmed order' : 'Delete quotation with mandatory audit reason'}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {q.status !== 'ACCEPTED' ? (
                        <button
                          onClick={() => {
                            setConvertingQuote(q);
                            setPoAdvance(Math.round(q.grandTotal * 0.5));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1.5 ml-auto shadow-md shadow-emerald-600/20"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Accept & Issue PO</span>
                        </button>
                      ) : (
                        <span className="text-emerald-400 font-bold text-[11px] flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>SO Confirmed</span>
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

      {/* 2. CONFIRMED SALES ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Confirmed Industrial Sales Orders</h3>
              <p className="text-xs text-slate-400">Tracks Client PO References, advance received, delivery promise dates, and triggers GST Invoicing</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{orders.length} Confirmed Orders</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">SO Number</th>
                  <th className="py-3 px-4">Customer PO Ref</th>
                  <th className="py-3 px-4">Client Company</th>
                  <th className="py-3 px-4">Total Order Value</th>
                  <th className="py-3 px-4">Advance Paid</th>
                  <th className="py-3 px-4">Balance Payable</th>
                  <th className="py-3 px-4">Delivery Promise</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{o.orderNumber}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-200">
                      <div>{o.customerPoNumber || 'PO-DIRECT'}</div>
                      <div className="text-[10px] text-slate-500">{new Date(o.orderDate).toLocaleDateString()}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{o.customerCompany || o.customerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{o.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      ₹{o.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-400 font-semibold">
                      ₹{o.advanceReceived.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-amber-400">
                      ₹{o.balanceAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      {o.deliveryPromiseDate ? new Date(o.deliveryPromiseDate).toLocaleDateString() : '2-3 Weeks'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        o.status === 'DISPATCHED'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                          : o.status === 'READY_FOR_DISPATCH'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {o.status !== 'DISPATCHED' ? (
                        <button
                          onClick={() => setGeneratingOrder(o)}
                          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-[11px] flex items-center gap-1.5 ml-auto shadow-md"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Generate Tax Invoice & DC</span>
                        </button>
                      ) : (
                        <span className="text-purple-400 font-bold text-[11px] flex items-center justify-end gap-1">
                          <Truck className="w-3.5 h-3.5" />
                          <span>Dispatched</span>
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

      {/* 3. GST TAX INVOICES & DELIVERY CHALLANS TAB */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          {/* Tax Invoices Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  <span>GST Tax Invoices (Form GST INV-1 Compliant)</span>
                </h3>
                <p className="text-xs text-slate-400">Includes CGST/SGST/IGST breakdown, E-Way Bill Number, and transporter logistics</p>
              </div>
              <span className="text-xs font-mono text-slate-400">{invoices.length} Invoices</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Invoice No.</th>
                    <th className="py-3 px-4">Invoice Date</th>
                    <th className="py-3 px-4">Client GSTIN</th>
                    <th className="py-3 px-4">E-Way Bill No.</th>
                    <th className="py-3 px-4">Transporter & Vehicle</th>
                    <th className="py-3 px-4">Taxable Value</th>
                    <th className="py-3 px-4">GST</th>
                    <th className="py-3 px-4">Grand Total</th>
                    <th className="py-3 px-4 text-right">Print Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{inv.invoiceNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{inv.customerGst || '27AAACT2727Q1ZT'}</td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-cyan-400">{inv.eWayBillNumber || '281098451290'}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{inv.transporterName}</div>
                        <div className="font-mono text-[10px] text-slate-400">{inv.vehicleNumber} (LR: {inv.lrNumber})</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">₹{inv.taxableAmount.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">₹{(inv.cgstAmount + inv.sgstAmount + inv.igstAmount).toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">₹{inv.grandTotal.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setViewInvoice(inv)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-[11px] flex items-center gap-1.5 ml-auto border border-slate-700"
                        >
                          <Printer className="w-3.5 h-3.5 text-emerald-400" />
                          <span>View / Print</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Delivery Challans Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Truck className="w-4 h-4 text-purple-400" />
                  <span>Delivery Challans (Rule 55 - Capital Goods Transport)</span>
                </h3>
                <p className="text-xs text-slate-400">Accompanies machinery shipment for transit checkposts and gate pass verification</p>
              </div>
              <span className="text-xs font-mono text-slate-400">{challans.length} Challans</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">DC Number</th>
                    <th className="py-3 px-4">Challan Date</th>
                    <th className="py-3 px-4">Dispatched Items</th>
                    <th className="py-3 px-4">Transporter</th>
                    <th className="py-3 px-4">Vehicle Number</th>
                    <th className="py-3 px-4">Driver Phone</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Print Challan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {challans.map((dc) => (
                    <tr key={dc.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-purple-400">{dc.challanNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(dc.challanDate).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-200">{dc.itemsSummary}</td>
                      <td className="py-3.5 px-4 text-slate-300">{dc.transporterName}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{dc.vehicleNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400">{dc.driverPhone}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">
                          {dc.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setViewChallan(dc)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-semibold text-[11px] inline-flex items-center gap-1.5 border border-slate-700"
                        >
                          <Printer className="w-3.5 h-3.5 text-purple-400" />
                          <span>Print DC</span>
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

      {/* CREATE NEW QUOTATION MODAL */}
      {isCreateQuoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    editingQuote 
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' 
                      : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                  }`}>
                    {editingQuote ? 'EDIT & REVISE QUOTATION' : 'NEW PROPOSAL'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    🛡️ SAFE TESTING (DRAFT)
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-400" />
                  <span>
                    {editingQuote 
                      ? `Edit Commercial Quotation: ${editingQuote.quotationNumber}` 
                      : 'Create Formal Engineering Quotation'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {editingQuote 
                    ? 'Update equipment items, unit rates, tax jurisdiction, or commercial clauses. Linked lead timeline will record revision.' 
                    : 'Generate professional quotation with equipment specs, commercial clauses & GST jurisdiction'}
                </p>
              </div>
              <button 
                onClick={() => {
                  setIsCreateQuoteOpen(false);
                  setEditingQuote(null);
                }} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuotation} className="space-y-6 text-xs">
              {/* Revision Reason Input when Editing */}
              {editingQuote && (
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-2">
                  <label className="text-xs font-bold text-white flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-blue-400" />
                    <span>Reason for Quotation Revision / Modification:</span>
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="e.g. Corrected mistake in unit rate, updated client specs, or revised payment terms..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  />
                </div>
              )}
              {/* Customer Details */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-400" />
                    <span>Customer & Billing Information</span>
                  </span>
                  {customers.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 text-[11px]">Or select from master:</span>
                      <select
                        onChange={(e) => handleSelectCustomer(e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-white text-[11px]"
                      >
                        <option value="">-- Choose Existing Customer --</option>
                        {customers.map(c => (
                          <option key={c.id} value={c.id}>{c.companyName}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Company / Entity Name *</label>
                    <input
                      type="text"
                      required
                      value={quoteFormData.customerCompany}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerCompany: e.target.value })}
                      placeholder="e.g. Tata AutoComp Systems Ltd."
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Person Name</label>
                    <input
                      type="text"
                      value={quoteFormData.customerName}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerName: e.target.value })}
                      placeholder="e.g. Ramesh Shinde"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Phone / Mobile *</label>
                    <input
                      type="text"
                      required
                      value={quoteFormData.customerPhone}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerPhone: e.target.value })}
                      placeholder="+91-9822301760"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Email Address</label>
                    <input
                      type="email"
                      value={quoteFormData.customerEmail}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerEmail: e.target.value })}
                      placeholder="purchase@tatacomponents.com"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={quoteFormData.customerGst}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerGst: e.target.value.toUpperCase() })}
                      placeholder="27AAACT2727Q1ZT"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">State Code (MH vs Other State)</label>
                    <select
                      value={quoteFormData.stateCode}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, stateCode: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    >
                      <option value="MH">MH (Maharashtra - CGST 9% + SGST 9%)</option>
                      <option value="DL">DL (Delhi - IGST 18%)</option>
                      <option value="KA">KA (Karnataka - IGST 18%)</option>
                      <option value="GJ">GJ (Gujarat - IGST 18%)</option>
                      <option value="TN">TN (Tamil Nadu - IGST 18%)</option>
                      <option value="OT">Other Inter-State (IGST 18%)</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-slate-400 block mb-1">Registered Billing Address</label>
                    <input
                      type="text"
                      value={quoteFormData.customerAddress}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerAddress: e.target.value })}
                      placeholder="Plot No. 12, Bhosari Industrial Area, MIDC Pune - 411026"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Machinery Items Table */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                    <Truck className="w-4 h-4 text-purple-400" />
                    <span>Equipment Items & Pricing</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {quoteFormData.items.map((it: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-800/60 border border-slate-700 grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-12 md:col-span-5">
                        <label className="text-[11px] text-slate-400 block mb-1">Equipment Description / Model *</label>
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
                          min={1}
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
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Calculation Summary Bar */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center pt-3 border-t border-slate-800 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">Discount (₹):</span>
                    <input
                      type="number"
                      value={quoteFormData.discountAmount}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, discountAmount: e.target.value })}
                      className="w-24 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                    />
                  </div>

                  <div className="flex items-center gap-6 mt-2 md:mt-0 font-mono">
                    <span className="text-slate-400">Taxable: <strong className="text-white">₹{totals.taxable.toLocaleString('en-IN')}</strong></span>
                    {totals.isMH ? (
                      <span className="text-slate-400">CGST+SGST (18%): <strong className="text-emerald-400">₹{(totals.cgst + totals.sgst).toLocaleString('en-IN')}</strong></span>
                    ) : (
                      <span className="text-slate-400">IGST (18%): <strong className="text-emerald-400">₹{totals.igst.toLocaleString('en-IN')}</strong></span>
                    )}
                    <span className="text-sm font-bold text-white bg-purple-600/20 border border-purple-500/30 px-3 py-1 rounded-lg">
                      Total: ₹{totals.grandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Commercial Terms & Conditions Accordion */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <span className="font-bold text-white text-xs uppercase tracking-wider block">
                  Commercial Terms & Engineering Scope Clauses
                </span>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Payment Terms Clause</label>
                    <input
                      type="text"
                      value={quoteFormData.paymentTerms}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, paymentTerms: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Delivery Incoterms Clause</label>
                    <input
                      type="text"
                      value={quoteFormData.deliveryTerms}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, deliveryTerms: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Factory Warranty Clause</label>
                    <input
                      type="text"
                      value={quoteFormData.warrantyTerms}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, warrantyTerms: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Customer Site Scope</label>
                    <input
                      type="text"
                      value={quoteFormData.customerScope}
                      onChange={(e) => setQuoteFormData({ ...quoteFormData, customerScope: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Safety Notice Banner */}
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-2.5 text-xs text-amber-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Safe Testing Mode:</strong> Generates a draft quotation internally with full tax calculation. No customer email will be sent without explicit authorization.
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateQuoteOpen(false);
                    setEditingQuote(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-6 py-2 rounded-xl text-white font-bold shadow-lg transition-all ${
                    editingQuote
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 shadow-blue-500/20'
                      : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-500/20'
                  }`}
                >
                  {editingQuote ? 'Save & Update Quotation' : 'Generate Draft Quotation (Internal Review)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE QUOTATION MODAL WITH MANDATORY REASONING */}
      {deletingQuote && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1424] border border-rose-500/40 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-bold text-white">Delete Quotation: {deletingQuote.quotationNumber}</h3>
              </div>
              <button
                onClick={() => setDeletingQuote(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quote details summary */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 text-xs space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Customer / Company:</span>
                <span className="font-bold text-white">{deletingQuote.customerCompany || deletingQuote.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Equipment:</span>
                <span className="font-semibold text-slate-200 truncate max-w-[240px]">{deletingQuote.items?.[0]?.description || 'Equipment'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Grand Total:</span>
                <span className="font-mono font-bold text-emerald-400">₹{deletingQuote.grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Mandatory Reason Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">
                Mandatory Logical Reason for Deletion: <span className="text-rose-400">*</span>
              </label>
              <select
                value={deleteReasonPreset}
                onChange={(e) => setDeleteReasonPreset(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 font-semibold"
              >
                <option value="CREATED_BY_MISTAKE">❌ Wrongly Created / Entry Error by Mistake</option>
                <option value="INTERNAL_TESTING">🧪 Internal System Testing / Dummy Quote</option>
                <option value="CLIENT_REQUIREMENTS_REVISED">🔄 Customer Requirements Revised (Superseded by New Quote)</option>
                <option value="CLIENT_CANCELLED">🚫 Customer Cancelled Inquired Requirement / Project Deferred</option>
                <option value="OTHER">📝 Other Logical Reason (Specify Details Below)</option>
              </select>
            </div>

            {/* Detailed Notes */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 block">
                Additional Audit Notes / Remarks:
              </label>
              <textarea
                value={deleteCustomReason}
                onChange={(e) => setDeleteCustomReason(e.target.value)}
                placeholder="Explain why this quotation is being voided or deleted..."
                rows={3}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Audit Compliance:</strong> Deleting this quotation will log an official deletion entry in the Customer Discussion History with your reason, and revert the pipeline stage back to <strong>Specs Qualified</strong> if no other quotes exist.
              </span>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingQuote(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteQuotation}
                disabled={isDeletingQuote}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingQuote ? 'Deleting...' : 'Confirm & Delete Quotation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Convert Quote to Sales Order Modal */}
      {convertingQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Issue Confirmed Sales Order</h3>
                <p className="text-xs text-slate-400">From Quotation {convertingQuote.quotationNumber}</p>
              </div>
              <button onClick={() => setConvertingQuote(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-400 block mb-1">Customer PO Number *</label>
                <input
                  type="text"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  placeholder="e.g. PO-TA-2026-8842"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Advance Amount Received (₹)</label>
                <input
                  type="number"
                  value={poAdvance}
                  onChange={(e) => setPoAdvance(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Total Order Value: ₹{convertingQuote.grandTotal.toLocaleString('en-IN')} (50% = ₹{Math.round(convertingQuote.grandTotal * 0.5).toLocaleString('en-IN')})
                </span>
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Special Manufacturing / Delivery Notes</label>
                <textarea
                  rows={2}
                  value={poInstructions}
                  onChange={(e) => setPoInstructions(e.target.value)}
                  placeholder="e.g. Paint color: Industrial Yellow, non-marking PU rollers"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setConvertingQuote(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteConvertToOrder}
                className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                Confirm Sales Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate Tax Invoice Modal */}
      {generatingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Generate GST Tax Invoice & Delivery Challan</h3>
                <p className="text-xs text-slate-400">Order: {generatingOrder.orderNumber}</p>
              </div>
              <button onClick={() => setGeneratingOrder(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-400 block mb-1">Transporter Name *</label>
                <input
                  type="text"
                  value={transporter}
                  onChange={(e) => setTransporter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">Vehicle / Truck Number *</label>
                <input
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1">E-Way Bill Number (Optional)</label>
                <input
                  type="text"
                  value={eWayBill}
                  onChange={(e) => setEWayBill(e.target.value)}
                  placeholder="Auto-generated if left blank"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setGeneratingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteGenerateInvoice}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                Generate GST Invoice & DC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Quotation Printable Preview Modal */}
      {viewQuotation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">COMMERCIAL QUOTATION & SPECIFICATION</h1>
                <p className="text-xs text-slate-600">Ref: {viewQuotation.quotationNumber} | Valid for 30 Days</p>
              </div>
              <button onClick={() => setViewQuotation(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Supplier & Customer Details */}
            <div className="grid grid-cols-2 gap-6 text-xs border-b pb-6">
              <div>
                <h3 className="font-bold text-sm text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h3>
                <p className="text-slate-600 mt-1">M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India</p>
                <p className="mt-1"><strong>GSTIN:</strong> 27AABCA1234F1Z5 | <strong>Email:</strong> marketing@aguatech.in | <strong>Contact:</strong> Yogesh Patil</p>
                <p><strong>Direct Sales Helpline:</strong> +91-7030914657 / +91-7030914656 / +91-8956482548</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border">
                <div className="font-bold text-slate-800">Quotation Issued To:</div>
                <div className="mt-2 text-slate-700">
                  <p className="font-bold text-sm text-slate-900">{viewQuotation.customerCompany || viewQuotation.customerName}</p>
                  <p><strong>Attention:</strong> {viewQuotation.customerName}</p>
                  <p><strong>Mobile:</strong> {viewQuotation.customerPhone}</p>
                  <p><strong>Billing Address:</strong> {viewQuotation.customerAddress}</p>
                  <p><strong>GSTIN:</strong> {viewQuotation.customerGst || 'Unregistered'}</p>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full text-left text-xs border">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="p-2.5">Item & Technical Scope</th>
                  <th className="p-2.5">HSN</th>
                  <th className="p-2.5 text-center">Qty</th>
                  <th className="p-2.5 text-right">Unit Rate (₹)</th>
                  <th className="p-2.5 text-right">Taxable Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {viewQuotation.items?.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900">{it.description}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Heavy-duty structural fabrication, hydraulic cylinders, powerpack, and safety overload valves included.</div>
                    </td>
                    <td className="p-2.5 font-mono">{it.hsnCode}</td>
                    <td className="p-2.5 text-center">{it.quantity} Unit</td>
                    <td className="p-2.5 text-right font-mono">₹{it.unitRate.toLocaleString('en-IN')}</td>
                    <td className="p-2.5 text-right font-mono font-bold">₹{it.taxableRate.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Taxes and Totals */}
            <div className="flex justify-end text-xs">
              <div className="w-80 space-y-1.5 border p-4 rounded-xl bg-slate-50">
                <div className="flex justify-between">
                  <span>Taxable Subtotal:</span>
                  <span className="font-mono">₹{viewQuotation.taxableAmount.toLocaleString('en-IN')}</span>
                </div>
                {viewQuotation.cgstAmount > 0 && (
                  <div className="flex justify-between">
                    <span>CGST (9.0%):</span>
                    <span className="font-mono">₹{viewQuotation.cgstAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {viewQuotation.sgstAmount > 0 && (
                  <div className="flex justify-between">
                    <span>SGST (9.0%):</span>
                    <span className="font-mono">₹{viewQuotation.sgstAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {viewQuotation.igstAmount > 0 && (
                  <div className="flex justify-between">
                    <span>IGST (18.0%):</span>
                    <span className="font-mono">₹{viewQuotation.igstAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-2 border-t text-slate-900">
                  <span>Grand Total:</span>
                  <span className="font-mono text-purple-600">₹{viewQuotation.grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Commercial Clauses */}
            <div className="space-y-2 pt-4 border-t text-[11px] text-slate-600">
              <p className="font-bold text-slate-800 text-xs">Commercial Terms & Conditions:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Payment Terms:</strong> {viewQuotation.paymentTerms}</li>
                <li><strong>Delivery & Freight:</strong> {viewQuotation.deliveryTerms}</li>
                <li><strong>Factory Warranty:</strong> {viewQuotation.warrantyTerms}</li>
                <li><strong>Customer Scope:</strong> {viewQuotation.customerScope}</li>
                <li><strong>Inspection:</strong> {viewQuotation.inspectionTerms}</li>
              </ul>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-6 pt-4 border-t text-[11px] text-slate-600">
              <div>
                <p className="font-bold text-slate-800">Aguatech Bank Details for Advance RTGS/NEFT:</p>
                <p>Bank: HDFC Bank Ltd. | A/C No: 50200012345678 | IFSC: HDFC0001234</p>
                <p>Branch: Wagholi Branch, Pune</p>
              </div>
              <div className="text-right flex flex-col justify-end">
                <div className="h-12 border-b border-dashed w-48 ml-auto" />
                <p className="font-bold text-slate-800 mt-1">For AGUATECH ENGINEERS PVT. LTD.</p>
                <p>Authorized Sales Signatory</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t print:hidden">
              <button
                onClick={() => window.print()}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Quotation PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Tax Invoice Printable Preview Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">TAX INVOICE</h1>
                <p className="text-xs text-slate-600">(Issued under Section 31 of CGST Act, 2017)</p>
              </div>
              <button onClick={() => setViewInvoice(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Supplier & Consignee Details */}
            <div className="grid grid-cols-2 gap-6 text-xs border-b pb-6">
              <div>
                <h3 className="font-bold text-sm text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h3>
                <p className="text-slate-600 mt-1">M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India</p>
                <p className="mt-1"><strong>GSTIN:</strong> 27AABCA1234F1Z5 | <strong>PAN:</strong> AABCA1234F</p>
                <p><strong>Email:</strong> marketing@aguatech.in | <strong>Phone:</strong> +91-7030914657 / +91-7030914656 / +91-8956482548</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border">
                <div className="flex justify-between font-bold">
                  <span>Invoice No: {viewInvoice.invoiceNumber}</span>
                  <span>Date: {new Date(viewInvoice.invoiceDate).toLocaleDateString()}</span>
                </div>
                <div className="mt-2 text-slate-700">
                  <p><strong>Billed To:</strong> {viewInvoice.billingAddress}</p>
                  <p><strong>Client GSTIN:</strong> {viewInvoice.customerGst}</p>
                  <p><strong>E-Way Bill:</strong> {viewInvoice.eWayBillNumber}</p>
                  <p><strong>Transporter:</strong> {viewInvoice.transporterName} (Veh: {viewInvoice.vehicleNumber})</p>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full text-left text-xs border">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="p-2.5">Item Description</th>
                  <th className="p-2.5">HSN Code</th>
                  <th className="p-2.5 text-center">Qty</th>
                  <th className="p-2.5 text-right">Unit Rate (₹)</th>
                  <th className="p-2.5 text-right">Taxable Value</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="p-2.5 font-bold">Material Handling Electric Stacker 1.5 Ton (3.0m Lift)</td>
                  <td className="p-2.5 font-mono">8427</td>
                  <td className="p-2.5 text-center">1 Unit</td>
                  <td className="p-2.5 text-right font-mono">₹2,70,000</td>
                  <td className="p-2.5 text-right font-mono font-bold">₹2,70,000</td>
                </tr>
              </tbody>
            </table>

            {/* Taxes and Totals */}
            <div className="flex justify-end text-xs">
              <div className="w-72 space-y-1.5 border p-4 rounded-xl bg-slate-50">
                <div className="flex justify-between">
                  <span>Taxable Subtotal:</span>
                  <span className="font-mono">₹{viewInvoice.taxableAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Output CGST (9.0%):</span>
                  <span className="font-mono">₹{viewInvoice.cgstAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Output SGST (9.0%):</span>
                  <span className="font-mono">₹{viewInvoice.sgstAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold text-sm pt-2 border-t text-slate-900">
                  <span>Invoice Total (INR):</span>
                  <span className="font-mono text-emerald-600">₹{viewInvoice.grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Terms and Signatures */}
            <div className="grid grid-cols-2 gap-6 pt-4 border-t text-[11px] text-slate-600">
              <div>
                <p className="font-bold text-slate-800">Declaration & Bank Details:</p>
                <p>Bank: HDFC Bank Ltd. | A/C: 50200012345678 | IFSC: HDFC0001234</p>
                <p className="mt-1">We declare that this invoice shows actual price of machinery described and all particulars are true and correct.</p>
              </div>
              <div className="text-right flex flex-col justify-end">
                <div className="h-12 border-b border-dashed w-48 ml-auto" />
                <p className="font-bold text-slate-800 mt-1">For AGUATECH ENGINEERS PVT. LTD.</p>
                <p>Authorized Signatory</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t print:hidden">
              <button
                onClick={() => window.print()}
                className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Tax Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Delivery Challan Printable Preview Modal */}
      {viewChallan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">DELIVERY CHALLAN</h1>
                <p className="text-xs text-slate-600">(Issued under Rule 55 of CGST Rules, 2017 for Transportation of Capital Goods)</p>
              </div>
              <button onClick={() => setViewChallan(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Consignor and Consignee */}
            <div className="grid grid-cols-2 gap-6 text-xs border-b pb-6">
              <div>
                <h3 className="font-bold text-sm text-slate-900">CONSIGNOR (DISPATCH FROM):</h3>
                <p className="text-slate-900 font-bold mt-1">AGUATECH ENGINEERS PVT. LTD.</p>
                <p className="text-slate-600">Gat No. 124, Wagholi Industrial Area, Pune - 412207, MH</p>
                <p><strong>GSTIN:</strong> 27AABCA1234F1Z5</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border">
                <div className="flex justify-between font-bold">
                  <span>Challan No: {viewChallan.challanNumber}</span>
                  <span>Date: {new Date(viewChallan.challanDate).toLocaleDateString()}</span>
                </div>
                <div className="mt-2 text-slate-700">
                  <p><strong>Transporter:</strong> {viewChallan.transporterName}</p>
                  <p><strong>Vehicle No:</strong> {viewChallan.vehicleNumber}</p>
                  <p><strong>Driver Contact:</strong> {viewChallan.driverPhone}</p>
                  <p><strong>E-Way Bill:</strong> {viewChallan.eWayBillNumber || '281098451290'}</p>
                </div>
              </div>
            </div>

            {/* Machinery Dispatched */}
            <table className="w-full text-left text-xs border">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="p-2.5">Item Description</th>
                  <th className="p-2.5">HSN Code</th>
                  <th className="p-2.5 text-center">Quantity</th>
                  <th className="p-2.5">Condition</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2.5 font-bold">{viewChallan.itemsSummary || 'Electric Stacker 1.5T'}</td>
                  <td className="p-2.5 font-mono">8427</td>
                  <td className="p-2.5 text-center font-bold">1 Unit</td>
                  <td className="p-2.5 text-emerald-600 font-bold">Brand New Factory Manufactured (Passed QC)</td>
                </tr>
              </tbody>
            </table>

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-4 pt-12 text-[11px] text-center border-t text-slate-700">
              <div>
                <div className="h-10 border-b border-dashed w-32 mx-auto" />
                <p className="mt-1 font-bold">Driver / Carrier Signature</p>
              </div>
              <div>
                <div className="h-10 border-b border-dashed w-32 mx-auto" />
                <p className="mt-1 font-bold">Security Gate Pass Out</p>
              </div>
              <div>
                <div className="h-10 border-b border-dashed w-32 mx-auto" />
                <p className="mt-1 font-bold">For AGUATECH ENGINEERS</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t print:hidden">
              <button
                onClick={() => window.print()}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Delivery Challan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
