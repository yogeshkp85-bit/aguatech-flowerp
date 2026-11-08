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
  AlertTriangle,
  FileSpreadsheet,
  QrCode,
  Info,
  Calendar,
  Layers,
  Award
} from 'lucide-react';
import { Quotation, SalesOrder, SalesInvoice, DeliveryChallan, CustomerMaster, Product, Lead } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  TechnicalSpecsMatrix, 
  PRESET_MAP, 
  detectPresetForProduct, 
  parseItemSpecs, 
  STACKER_PRESET, 
  CRANE_PRESET 
} from '../utils/quotationPresets';

// Authentic Aguatech Engineers Brand Logo Component
export const AeplLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="flex flex-col">
        <div className="flex items-baseline leading-none">
          <span className={`${size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-2xl' : 'text-3xl'} font-black italic tracking-tighter text-blue-700 font-serif`}>
            A
          </span>
          <span className={`${size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-xl' : 'text-2xl'} font-black tracking-tight text-slate-900 font-sans ml-0.5`}>
            EPL
          </span>
        </div>
        <span className="text-[9px] font-bold tracking-wider text-slate-700 border-t border-slate-400 pt-0.5 uppercase whitespace-nowrap">
          for MHE & Hydraulic
        </span>
      </div>
    </div>
  );
};

// Indian Currency Number to Words Formatter
export function numberToIndianWords(n: number): string {
  if (isNaN(n) || n === 0) return 'Rupees Zero Only.';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function numToWordsUnderThousand(num: number): string {
    let str = '';
    if (num >= 100) {
      str += ones[Math.floor(num / 100)] + ' Hundred ';
      num %= 100;
    }
    if (num >= 20) {
      str += tens[Math.floor(num / 10)] + ' ';
      num %= 10;
    }
    if (num > 0) {
      str += ones[num] + ' ';
    }
    return str.trim();
  }

  const integerPart = Math.floor(Math.abs(n));
  let remaining = integerPart;

  const crore = Math.floor(remaining / 10000000);
  remaining %= 10000000;
  const lakh = Math.floor(remaining / 100000);
  remaining %= 100000;
  const thousand = Math.floor(remaining / 1000);
  remaining %= 1000;
  const hundredAndBelow = remaining;

  const parts: string[] = [];
  if (crore > 0) parts.push(numToWordsUnderThousand(crore) + ' Crore');
  if (lakh > 0) parts.push(numToWordsUnderThousand(lakh) + ' Lakh');
  if (thousand > 0) parts.push(numToWordsUnderThousand(thousand) + ' Thousand');
  if (hundredAndBelow > 0) parts.push(numToWordsUnderThousand(hundredAndBelow));

  const result = parts.join(' ').replace(/\s+/g, ' ').trim();
  return result ? `Rupees ${result} Only.` : 'Rupees Zero Only.';
}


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
    technicalMatrix: { ...STACKER_PRESET },
    items: [
      {
        description: 'Fully Electric Walkie Pallet Stacker (500 Kg to 1.5 Ton)',
        technicalScope: PRESET_MAP.STACKER.defaultBullets,
        hsnCode: '8427',
        quantity: 1,
        uom: 'NOS',
        unitRate: 265000,
        gstPercent: 18.0,
        itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance'
      }
    ]
  });

  // Active section inside the Technical Specifications Matrix Editor
  const [activeTechSection, setActiveTechSection] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'>('A');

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

  // Printable preview modals & document format switchers
  const [viewInvoice, setViewInvoice] = useState<SalesInvoice | null>(null);
  const [viewQuotation, setViewQuotation] = useState<Quotation | null>(null);
  const [viewChallan, setViewChallan] = useState<DeliveryChallan | null>(null);
  const [viewOrderAcceptance, setViewOrderAcceptance] = useState<SalesOrder | null>(null);
  const [quotationFormat, setQuotationFormat] = useState<'STANDARD' | 'TECHNO_COMMERCIAL'>('STANDARD');
  const [invoiceFormat, setInvoiceFormat] = useState<'TAX_INVOICE' | 'PROFORMA_INVOICE'>('TAX_INVOICE');

  // 2-Stage Approval Workflow State
  const [approvalActionModal, setApprovalActionModal] = useState<{
    quote: Quotation;
    action: 'SUBMIT' | 'APPROVE_MANAGER' | 'APPROVE_MANAGEMENT' | 'REJECT';
  } | null>(null);
  const [approvalNotes, setApprovalNotes] = useState<string>('');

  // Delete test sales orders and invoices state
  const [deletingOrder, setDeletingOrder] = useState<SalesOrder | null>(null);
  const [orderDeleteReason, setOrderDeleteReason] = useState<string>('Internal testing / Voided order');
  const [isDeletingOrder, setIsDeletingOrder] = useState<boolean>(false);

  useEffect(() => {
    fetchSalesData();
  }, []);

  // Pre-fill quotation when initialLead is passed
  useEffect(() => {
    if (initialLead) {
      const detected = detectPresetForProduct(initialLead.productName || '');
      let customMatrix = { ...detected.matrix };
      const matchCap = (initialLead.productName || '').match(/(\d+\s*(?:kg|ton|t|tonnes|kgs))/i);
      if (matchCap) {
        customMatrix.capacity = `${matchCap[1].toUpperCase()} (Rated Safe Working Load)`;
      }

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
        technicalMatrix: customMatrix,
        items: [
          {
            description: initialLead.productName || 'Industrial Machinery Equipment',
            technicalScope: detected.defaultBullets,
            hsnCode: detected.defaultHsn || '8427',
            quantity: Number(initialLead.quantity) || 1,
            uom: 'NOS',
            unitRate: detected.defaultRate || 265000,
            gstPercent: 18.0,
            itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance'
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
    const detected = detectPresetForProduct('Electric Stacker');
    setQuoteFormData({
      ...quoteFormData,
      items: [
        ...quoteFormData.items,
        {
          description: 'Material Handling Equipment',
          technicalScope: detected.defaultBullets,
          hsnCode: '8427',
          quantity: 1,
          uom: 'NOS',
          unitRate: 195000,
          gstPercent: 18.0,
          itemDeliveryRemark: quoteFormData.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance'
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
      const detected = detectPresetForProduct(prod.name);
      const newItems = [...quoteFormData.items];
      newItems[index] = {
        ...newItems[index],
        productId: prod.id,
        description: prod.name,
        technicalScope: prod.description || detected.defaultBullets,
        hsnCode: prod.hsnCode || detected.defaultHsn || '8427',
        unitRate: prod.basePrice,
        gstPercent: prod.gstRate || 18.0
      };
      setQuoteFormData({ ...quoteFormData, items: newItems });
    }
  };

  const handleApplyPreset = (presetKey: string) => {
    const preset = PRESET_MAP[presetKey];
    if (!preset) return;
    setQuoteFormData((prev: any) => {
      const updatedItems = prev.items.map((it: any, idx: number) => {
        if (idx === 0) {
          return {
            ...it,
            hsnCode: it.hsnCode || preset.defaultHsn,
            unitRate: it.unitRate > 0 ? it.unitRate : preset.defaultRate,
            technicalScope: it.technicalScope ? it.technicalScope : preset.defaultBullets
          };
        }
        return it;
      });
      return {
        ...prev,
        technicalMatrix: { ...preset.matrix },
        items: updatedItems
      };
    });
  };

  const handleMatrixChange = (field: keyof TechnicalSpecsMatrix, value: any) => {
    setQuoteFormData((prev: any) => ({
      ...prev,
      technicalMatrix: {
        ...(prev.technicalMatrix || STACKER_PRESET),
        [field]: value
      }
    }));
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

    let matrix: TechnicalSpecsMatrix = { ...STACKER_PRESET };
    if (q.specificationsNotes) {
      try {
        const parsed = JSON.parse(q.specificationsNotes);
        if (parsed && typeof parsed === 'object') {
          matrix = { ...STACKER_PRESET, ...parsed };
        }
      } catch {
        matrix = { ...STACKER_PRESET, siteScopeNotes: q.specificationsNotes };
      }
    } else {
      const detected = detectPresetForProduct(q.items?.[0]?.description || '');
      matrix = { ...detected.matrix };
      const matchCap = (q.items?.[0]?.description || '').match(/(\d+\s*(?:kg|ton|t|tonnes|kgs))/i);
      if (matchCap) {
        matrix.capacity = `${matchCap[1].toUpperCase()} (Rated Safe Working Load)`;
      }
    }

    const mappedItems = (q.items && q.items.length > 0)
      ? q.items.map(it => {
          const specs = parseItemSpecs(it.itemSpecsJson);
          const detected = detectPresetForProduct(it.description || '');
          return {
            description: it.description,
            technicalScope: specs.technicalScope || detected.defaultBullets,
            hsnCode: it.hsnCode || detected.defaultHsn || '8427',
            quantity: it.quantity,
            uom: specs.uom || 'NOS',
            unitRate: it.unitRate,
            gstPercent: it.gstPercent || 18.0,
            itemDeliveryRemark: specs.itemDeliveryRemark || q.deliveryTerms || 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance'
          };
        })
      : [
          {
            description: 'Material Handling Equipment',
            technicalScope: matrix.equipmentType,
            hsnCode: '8427',
            quantity: 1,
            uom: 'NOS',
            unitRate: 100000,
            gstPercent: 18.0,
            itemDeliveryRemark: 'Ex-Works Wagholi Pune'
          }
        ];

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
      technicalMatrix: matrix,
      items: mappedItems
    });
    setIsCreateQuoteOpen(true);
  };

  const handleOpenNewQuotation = () => {
    setEditingQuote(null);
    setEditReason('');
    const defaultPreset = PRESET_MAP.STACKER;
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
      technicalMatrix: { ...defaultPreset.matrix },
      items: [
        {
          description: 'Fully Electric Walkie Pallet Stacker (500 Kg to 1.5 Ton)',
          technicalScope: defaultPreset.defaultBullets,
          hsnCode: defaultPreset.defaultHsn,
          quantity: 1,
          uom: 'NOS',
          unitRate: defaultPreset.defaultRate,
          gstPercent: 18.0,
          itemDeliveryRemark: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance'
        }
      ]
    });
    setIsCreateQuoteOpen(true);
  };

  const handleSaveQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...quoteFormData,
        specificationsNotes: JSON.stringify(quoteFormData.technicalMatrix || STACKER_PRESET),
        items: quoteFormData.items.map((it: any) => ({
          description: it.description,
          hsnCode: it.hsnCode || '8427',
          quantity: Number(it.quantity) || 1,
          unitRate: Number(it.unitRate) || 0,
          gstPercent: Number(it.gstPercent) || 18.0,
          itemSpecsJson: JSON.stringify({
            technicalScope: it.technicalScope || '',
            uom: it.uom || 'NOS',
            itemDeliveryRemark: it.itemDeliveryRemark || quoteFormData.deliveryTerms
          })
        }))
      };

      if (editingQuote) {
        const res = await axios.put(`/api/quotations/${editingQuote.id}`, {
          ...payload,
          editReason: editReason.trim() || 'Specification / Price adjustment',
          editedByName: currentUser?.name || 'Sales Engineer'
        });
        alert(`Formal Engineering Quotation ${editingQuote.quotationNumber} updated successfully!`);
        if (viewQuotation && viewQuotation.id === editingQuote.id) {
          setViewQuotation(res.data.quotation);
        }
        setEditingQuote(null);
      } else {
        const res = await axios.post('/api/quotations', payload);
        alert('Formal Engineering Quotation generated successfully as Draft!\n\n🛡️ [Safe Testing Mode Active]: Saved internally in CPQ engine. No email was sent to customer.');
        if (res.data.quotation) {
          setViewQuotation(res.data.quotation);
        }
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

  const handleExecuteApproval = async () => {
    if (!approvalActionModal) return;
    const { quote, action } = approvalActionModal;
    try {
      if (action === 'SUBMIT') {
        await axios.post(`/api/quotations/${quote.id}/submit-for-approval`, {
          submittedByName: currentUser?.name || 'Sales Engineer'
        });
        alert(`Quotation ${quote.quotationNumber} submitted for Stage 1 (Sales Manager) approval!`);
      } else if (action === 'APPROVE_MANAGER') {
        await axios.post(`/api/quotations/${quote.id}/approve-manager`, {
          managerName: currentUser?.name || 'Sales Manager',
          notes: approvalNotes || 'Approved technical and commercial scope.'
        });
        alert(`Stage 1 Approval granted! Quotation ${quote.quotationNumber} forwarded to Management for Stage 2 approval.`);
      } else if (action === 'APPROVE_MANAGEMENT') {
        await axios.post(`/api/quotations/${quote.id}/approve-management`, {
          adminName: currentUser?.name || 'Managing Director',
          notes: approvalNotes || 'Final Management approval granted.'
        });
        alert(`Stage 2 Final Approval granted! Quotation ${quote.quotationNumber} is now APPROVED for dispatch to customer!`);
      } else if (action === 'REJECT') {
        await axios.post(`/api/quotations/${quote.id}/reject-approval`, {
          reviewerName: currentUser?.name || 'Reviewer',
          reviewerRole: currentUser?.role || 'MANAGER',
          reason: approvalNotes || 'Revision required before approval.'
        });
        alert(`Quotation ${quote.quotationNumber} returned to Draft state for revisions.`);
      }

      setApprovalActionModal(null);
      setApprovalNotes('');
      fetchSalesData();
      if (viewQuotation && viewQuotation.id === quote.id) {
        setViewQuotation(null);
      }
    } catch (err: any) {
      alert(`Approval workflow error: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleExecuteDeleteOrder = async () => {
    if (!deletingOrder) return;
    try {
      setIsDeletingOrder(true);
      await axios.delete(`/api/orders/${deletingOrder.id}`, {
        data: {
          reason: orderDeleteReason,
          deletedByName: currentUser?.name || 'Administrator'
        }
      });
      alert(`Sales Order ${deletingOrder.orderNumber} deleted/voided successfully.`);
      setDeletingOrder(null);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error deleting Sales Order: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsDeletingOrder(false);
    }
  };

  const handleExecuteDeleteInvoice = async (inv: SalesInvoice) => {
    if (!window.confirm(`Are you sure you want to delete/void Invoice ${inv.invoiceNumber}?\nThis is useful during testing to clean up invoices.`)) return;
    try {
      await axios.delete(`/api/orders/invoices/${inv.id}`, {
        data: { reason: 'Internal testing / Voided invoice' }
      });
      alert(`Invoice ${inv.invoiceNumber} deleted/voided successfully.`);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error deleting invoice: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleExecuteDeleteChallan = async (ch: DeliveryChallan) => {
    if (!window.confirm(`Are you sure you want to delete/void Delivery Challan ${ch.challanNumber}?`)) return;
    try {
      await axios.delete(`/api/orders/challans/${ch.id}`, {
        data: { reason: 'Internal testing / Voided challan' }
      });
      alert(`Delivery Challan ${ch.challanNumber} deleted/voided successfully.`);
      fetchSalesData();
    } catch (err: any) {
      alert(`Error deleting challan: ${err.response?.data?.error || err.message}`);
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
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap ${
                        q.status === 'ACCEPTED'
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          : q.status === 'APPROVED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : q.status === 'PENDING_MANAGEMENT'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                          : q.status === 'PENDING_SALES_MANAGER'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                      }`}>
                        {q.status === 'DRAFT' && 'Draft (Unsubmitted)'}
                        {q.status === 'PENDING_SALES_MANAGER' && '⏳ Stage 1: Sales Mgr Review'}
                        {q.status === 'PENDING_MANAGEMENT' && '⏳ Stage 2: MD Review'}
                        {q.status === 'APPROVED' && '✅ Approved by Mgmt'}
                        {q.status === 'SENT' && 'Dispatched to Client'}
                        {q.status === 'ACCEPTED' && 'Converted to SO'}
                        {q.status === 'REJECTED' && 'Rejected'}
                        {!['DRAFT', 'PENDING_SALES_MANAGER', 'PENDING_MANAGEMENT', 'APPROVED', 'SENT', 'ACCEPTED', 'REJECTED'].includes(q.status) && q.status}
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
                        {/* 2-Stage Approval Action Triggers */}
                        {q.status === 'DRAFT' && (
                          <button
                            onClick={() => setApprovalActionModal({ quote: q, action: 'SUBMIT' })}
                            className="px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-amber-500/30 transition-colors"
                            title="Submit for 2-stage approval"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span>Submit</span>
                          </button>
                        )}
                        {q.status === 'PENDING_SALES_MANAGER' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'APPROVE_MANAGER' })}
                              className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-emerald-500/30 transition-colors"
                              title="Approve as Sales Manager (Stage 1)"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Stage 1 Approve</span>
                            </button>
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'REJECT' })}
                              className="px-1.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-[11px] inline-flex items-center border border-rose-500/30 transition-colors"
                              title="Return to Draft for Revisions"
                            >
                              <span>Revise</span>
                            </button>
                          </div>
                        )}
                        {q.status === 'PENDING_MANAGEMENT' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'APPROVE_MANAGEMENT' })}
                              className="px-2 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-purple-500/30 transition-colors"
                              title="Grant Final Management Approval (Stage 2)"
                            >
                              <Award className="w-3.5 h-3.5 text-purple-400" />
                              <span>Final Approve</span>
                            </button>
                            <button
                              onClick={() => setApprovalActionModal({ quote: q, action: 'REJECT' })}
                              className="px-1.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-[11px] inline-flex items-center border border-rose-500/30 transition-colors"
                              title="Return to Draft for Revisions"
                            >
                              <span>Revise</span>
                            </button>
                          </div>
                        )}

                        {/* Edit & Delete Buttons */}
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
                      {q.status === 'APPROVED' ? (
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
                      ) : q.status === 'ACCEPTED' ? (
                        <span className="text-emerald-400 font-bold text-[11px] flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>SO Confirmed</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px] italic" title="Quotation must be approved by Sales Manager and Management before converting to PO">
                          Pending Approval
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
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setViewOrderAcceptance(o)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition-all"
                          title="View & Print Official Order Acceptance (OA)"
                        >
                          <Printer className="w-3 h-3 text-cyan-400" />
                          <span>Print OA</span>
                        </button>
                        {o.status !== 'DISPATCHED' ? (
                          <button
                            onClick={() => setGeneratingOrder(o)}
                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-md"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Tax Invoice & DC</span>
                          </button>
                        ) : (
                          <span className="text-purple-400 font-bold text-[11px] flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dispatched</span>
                          </span>
                        )}
                        <button
                          onClick={() => {
                            setDeletingOrder(o);
                            setOrderDeleteReason('Internal testing / Voided order');
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                          title="Void / Delete Sales Order (Useful for testing cleanup)"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        </button>
                      </div>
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
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewInvoice(inv)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-[11px] flex items-center gap-1.5 border border-slate-700"
                          >
                            <Printer className="w-3.5 h-3.5 text-emerald-400" />
                            <span>View / Print</span>
                          </button>
                          <button
                            onClick={() => handleExecuteDeleteInvoice(inv)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                            title="Void / Delete Invoice (Useful for testing cleanup)"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                          </button>
                        </div>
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
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewChallan(dc)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-semibold text-[11px] inline-flex items-center gap-1.5 border border-slate-700"
                          >
                            <Printer className="w-3.5 h-3.5 text-purple-400" />
                            <span>Print DC</span>
                          </button>
                          <button
                            onClick={() => handleExecuteDeleteChallan(dc)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                            title="Void / Delete Challan"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                          </button>
                        </div>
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
                  <div>
                    <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                      <Truck className="w-4 h-4 text-purple-400" />
                      <span>Equipment Items, Technical Bullet Points & Pricing</span>
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Enter machine title, technical scope bullet points, HSN, quantity, and delivery remarks for each item.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {quoteFormData.items.map((it: any, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-850/80 border border-slate-700/80 space-y-2.5">
                      <div className="grid grid-cols-12 gap-2.5 items-end">
                        <div className="col-span-12 md:col-span-5">
                          <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                            Equipment Description / Machine Model *
                          </label>
                          <input
                            type="text"
                            required
                            value={it.description}
                            onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                            placeholder="e.g. GODREJ 500 kg Fully Electric Stacker"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-medium"
                          />
                        </div>
                        <div className="col-span-4 md:col-span-2">
                          <label className="text-[11px] text-slate-400 block mb-1">HSN Code</label>
                          <input
                            type="text"
                            value={it.hsnCode}
                            onChange={(e) => handleItemChange(idx, 'hsnCode', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono"
                          />
                        </div>
                        <div className="col-span-4 md:col-span-1">
                          <label className="text-[11px] text-slate-400 block mb-1">Qty</label>
                          <input
                            type="number"
                            min={1}
                            value={it.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs font-mono text-center"
                          />
                        </div>
                        <div className="col-span-4 md:col-span-1">
                          <label className="text-[11px] text-slate-400 block mb-1">UOM</label>
                          <select
                            value={it.uom || 'NOS'}
                            onChange={(e) => handleItemChange(idx, 'uom', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1.5 text-white text-xs font-mono text-center"
                          >
                            <option value="NOS">NOS</option>
                            <option value="SET">SET</option>
                            <option value="UNIT">UNIT</option>
                            <option value="LOT">LOT</option>
                          </select>
                        </div>
                        <div className="col-span-10 md:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-300 block mb-1">Unit Rate (₹)</label>
                          <input
                            type="number"
                            value={it.unitRate}
                            onChange={(e) => handleItemChange(idx, 'unitRate', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono font-bold"
                          />
                        </div>
                        <div className="col-span-2 md:col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-2 rounded-lg hover:bg-rose-500/20 text-rose-400 transition-colors"
                            title="Remove this item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Item Scope Bullet Points & Delivery Remark */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-1 border-t border-slate-800">
                        <div className="md:col-span-8">
                          <label className="text-[11px] text-slate-400 block mb-1 flex items-center justify-between">
                            <span>Detailed Technical Features / Scope (Printed as Bullet Points in Format 1)</span>
                            <span className="text-[10px] text-slate-500">1 bullet point per line</span>
                          </label>
                          <textarea
                            rows={3}
                            value={it.technicalScope || ''}
                            onChange={(e) => handleItemChange(idx, 'technicalScope', e.target.value)}
                            placeholder="• Heavy-Duty Structural Fabrication & Prime Quality Mild Steel IS-2062 Grade&#10;• Equipped with Curtis AC Traction Controller & Regenerative Braking&#10;• Built-in Overload Protection Valves & Safety End-Limit Switches"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-xs leading-relaxed font-sans"
                          />
                        </div>
                        <div className="md:col-span-4">
                          <label className="text-[11px] text-slate-400 block mb-1">
                            Item Delivery / Scope Remark
                          </label>
                          <input
                            type="text"
                            value={it.itemDeliveryRemark || ''}
                            onChange={(e) => handleItemChange(idx, 'itemDeliveryRemark', e.target.value)}
                            placeholder="e.g. Ex-Works Wagholi Pune. Dispatch in 2-3 Weeks"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                          />
                          <p className="text-[10px] text-slate-500 mt-1">
                            Appears in the "Remark (Delivery)" column of the commercial schedule.
                          </p>
                        </div>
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

              {/* TECHNO-COMMERCIAL SPECIFICATIONS MATRIX (SECTIONS A - G) */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                      <span>Techno-Commercial Specifications Matrix (Sections A – G)</span>
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Full engineering parameters matrix matching Pleiad & NLMK formats. Customise any field or use 1-click presets.
                    </p>
                  </div>

                  {/* 1-Click Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1 mr-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Presets:</span>
                    </span>
                    {Object.entries(PRESET_MAP).map(([key, p]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleApplyPreset(key)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-purple-600/30 hover:border-purple-500/50 text-slate-200 text-[11px] border border-slate-700 flex items-center gap-1 transition-all"
                      >
                        <span>{p.icon}</span>
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Section Selector Tabs */}
                <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-2">
                  {[
                    { id: 'A', label: 'A: Overview', icon: '📋' },
                    { id: 'B', label: 'B: Hoisting', icon: '⚙️' },
                    { id: 'C', label: 'C: Cross Travel', icon: '↔️' },
                    { id: 'D', label: 'D: Long Travel', icon: '↕️' },
                    { id: 'E', label: 'E: Structure & Paint', icon: '🏗️' },
                    { id: 'F', label: 'F: Electricals', icon: '⚡' },
                    { id: 'G', label: 'G: Site Scope & Installation', icon: '🛠️' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTechSection(tab.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        activeTechSection === tab.id
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                {/* Section A: Overview */}
                {activeTechSection === 'A' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div>
                      <label className="text-slate-400 block mb-1">A.1 Equipment Type / Category *</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.equipmentType || ''}
                        onChange={(e) => handleMatrixChange('equipmentType', e.target.value)}
                        placeholder="e.g. Fully Electric Walkie Pallet Stacker"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">A.2 Rated Capacity *</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.capacity || ''}
                        onChange={(e) => handleMatrixChange('capacity', e.target.value)}
                        placeholder="e.g. 500 Kg (Rated Safe Working Load)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">A.3 Lift Height</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.liftHeight || ''}
                        onChange={(e) => handleMatrixChange('liftHeight', e.target.value)}
                        placeholder="e.g. 3000 mm / As per site requirement"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">A.4 Cross Travel (Span) / Fork Dimensions</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.crossTravelSpan || ''}
                        onChange={(e) => handleMatrixChange('crossTravelSpan', e.target.value)}
                        placeholder="e.g. Fork Dimensions: 1150 mm (L) x 560 mm (W)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">A.5 Long Travel Length / Turning Radius</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.longTravelLength || ''}
                        onChange={(e) => handleMatrixChange('longTravelLength', e.target.value)}
                        placeholder="e.g. Turning Radius: 1450 mm | Aisle: 2250 mm"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">A.6 Class of Duty</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.dutyClass || ''}
                        onChange={(e) => handleMatrixChange('dutyClass', e.target.value)}
                        placeholder="e.g. Class – II / M5 as per IS 3177 / 807 standard"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-slate-400 block mb-1">A.7 Mode of Operation & Control</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.operationMode || ''}
                        onChange={(e) => handleMatrixChange('operationMode', e.target.value)}
                        placeholder="e.g. Ergonomic Tiller Handle with Dual Butterfly Controls & Belly Reverse Switch"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Section B: Hoisting System */}
                {activeTechSection === 'B' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div>
                      <label className="text-slate-400 block mb-1">B.1 Hoisting Lift Height</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.hoistingLift || ''}
                        onChange={(e) => handleMatrixChange('hoistingLift', e.target.value)}
                        placeholder="e.g. 3000 mm"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">B.2 Chain / Wire Dia / Hydraulic Medium</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.hoistingMedium || ''}
                        onChange={(e) => handleMatrixChange('hoistingMedium', e.target.value)}
                        placeholder="e.g. High-Tensile Leaf Chain & Heavy Duty Cylinder"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">B.3 No. of Falls / Ram Cylinders</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.noOfFalls || ''}
                        onChange={(e) => handleMatrixChange('noOfFalls', e.target.value)}
                        placeholder="e.g. Twin Hydraulic Ram Cylinders"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">B.4 Hook / Fork Specification</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.hookOrFork || ''}
                        onChange={(e) => handleMatrixChange('hookOrFork', e.target.value)}
                        placeholder="e.g. Solid Forged Steel Forks 1150 mm length"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">B.5 Lifting Speed</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.hoistingSpeed || ''}
                        onChange={(e) => handleMatrixChange('hoistingSpeed', e.target.value)}
                        placeholder="e.g. 0.12 m/s Laden / 0.15 m/s Unladen"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">B.6 Motor Rating & Make</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.hoistingMotor || ''}
                        onChange={(e) => handleMatrixChange('hoistingMotor', e.target.value)}
                        placeholder="e.g. 2.2 kW DC Hydraulic Powerpack Motor, Bucher"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-slate-400 block mb-1">B.7 Hoisting Brake / Safety Valve</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.hoistingBrake || ''}
                        onChange={(e) => handleMatrixChange('hoistingBrake', e.target.value)}
                        placeholder="e.g. Hose-Burst Check Valve + Electromagnetic Hold Valve"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Section C: Cross Travel (CT) */}
                {activeTechSection === 'C' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div>
                      <label className="text-slate-400 block mb-1">C.1 Cross Travel Span / Steering Mechanism</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ctSpan || ''}
                        onChange={(e) => handleMatrixChange('ctSpan', e.target.value)}
                        placeholder="e.g. Mechanical Tiller Steering with Dual Gas Struts"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">C.2 Cross Travel Speed</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ctSpeed || ''}
                        onChange={(e) => handleMatrixChange('ctSpeed', e.target.value)}
                        placeholder="e.g. 4.5 km/h Laden / 5.2 km/h Unladen"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">C.3 Motor Rating & Make</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ctMotor || ''}
                        onChange={(e) => handleMatrixChange('ctMotor', e.target.value)}
                        placeholder="e.g. 1.5 kW High-Torque AC Traction Drive Motor"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">C.4 Brake Type</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ctBrake || ''}
                        onChange={(e) => handleMatrixChange('ctBrake', e.target.value)}
                        placeholder="e.g. Electromagnetic Disc Brake with Regenerative Braking"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-slate-400 block mb-1">C.5 Drive Wheels / Bearings</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ctWheels || ''}
                        onChange={(e) => handleMatrixChange('ctWheels', e.target.value)}
                        placeholder="e.g. High-Grade Polyurethane Drive Wheel (Ø 210 x 70 mm)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Section D: Long Travel (LT) */}
                {activeTechSection === 'D' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div>
                      <label className="text-slate-400 block mb-1">D.1 Mast Type / Long Travel Length</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ltLength || ''}
                        onChange={(e) => handleMatrixChange('ltLength', e.target.value)}
                        placeholder="e.g. 2-Stage High-Visibility Clear-View Mast IS 2062"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">D.2 Travel Speed Control</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ltSpeed || ''}
                        onChange={(e) => handleMatrixChange('ltSpeed', e.target.value)}
                        placeholder="e.g. Infinitely Variable Speed with Turtle Creep Mode"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">D.3 Controller / Motor Make</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ltMotor || ''}
                        onChange={(e) => handleMatrixChange('ltMotor', e.target.value)}
                        placeholder="e.g. Curtis Microprocessor Programmable Controller (USA)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">D.4 Parking Brake Type</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ltBrake || ''}
                        onChange={(e) => handleMatrixChange('ltBrake', e.target.value)}
                        placeholder="e.g. Automatic Electromagnetic Parking Brake on Incline"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-slate-400 block mb-1">D.5 Load Rollers / Wheels</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.ltWheels || ''}
                        onChange={(e) => handleMatrixChange('ltWheels', e.target.value)}
                        placeholder="e.g. Tandem Polyurethane Load Rollers (Ø 80 x 70 mm)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Section E: Structure & Paint */}
                {activeTechSection === 'E' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div>
                      <label className="text-slate-400 block mb-1">E.1 Main Girder / Chassis Fabrication</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.mainGirderOrChassis || ''}
                        onChange={(e) => handleMatrixChange('mainGirderOrChassis', e.target.value)}
                        placeholder="e.g. Heavy Duty Robotic Welded Steel Chassis with Low CG"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">E.2 End Carriage / Mast Channels</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.endCarriageOrMast || ''}
                        onChange={(e) => handleMatrixChange('endCarriageOrMast', e.target.value)}
                        placeholder="e.g. Heavy-Section Cold Drawn Mast Channels with Needle Bearings"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">E.3 Maximum Wheel Load</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.wheelLoad || ''}
                        onChange={(e) => handleMatrixChange('wheelLoad', e.target.value)}
                        placeholder="e.g. Max Axle Load 680 Kg with Full Rated Load"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">E.4 Total Equipment Weight (Approx.)</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.totalWeight || ''}
                        onChange={(e) => handleMatrixChange('totalWeight', e.target.value)}
                        placeholder="e.g. 580 Kg (approx. including battery pack)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-slate-400 block mb-1">E.5 Surface Treatment & Paint Specification</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.paintSpec || ''}
                        onChange={(e) => handleMatrixChange('paintSpec', e.target.value)}
                        placeholder="e.g. Shot Blasted, 7-Tank Treated + High Durability Polyurethane Enamel Yellow RAL 1003"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Section F: Electrical & Control */}
                {activeTechSection === 'F' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div>
                      <label className="text-slate-400 block mb-1">F.1 Power Supply / Battery Pack</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.powerSupply || ''}
                        onChange={(e) => handleMatrixChange('powerSupply', e.target.value)}
                        placeholder="e.g. 24V / 210Ah Industrial Traction Battery with 24V/30A Smart Charger"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">F.2 Control Voltage</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.controlVoltage || ''}
                        onChange={(e) => handleMatrixChange('controlVoltage', e.target.value)}
                        placeholder="e.g. 24V DC Safe Control Circuit"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">F.3 Component & Motor Makes</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.motorMakes || ''}
                        onChange={(e) => handleMatrixChange('motorMakes', e.target.value)}
                        placeholder="e.g. Curtis Controller | Mahle/Iskra Drive Motor | Bucher Hydraulics"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">F.4 Safety Switches & Emergency Cut-offs</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.limitSwitches || ''}
                        onChange={(e) => handleMatrixChange('limitSwitches', e.target.value)}
                        placeholder="e.g. Top Mast Cut-Off Limit Switch, Low-Battery Auto Cut-off, Emergency Stop"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-slate-400 block mb-1">F.5 Drive Controller / VFD Inverter</label>
                      <input
                        type="text"
                        value={quoteFormData.technicalMatrix?.vfdOrDrive || ''}
                        onChange={(e) => handleMatrixChange('vfdOrDrive', e.target.value)}
                        placeholder="e.g. Curtis 1212P MOSFET Electronic Speed Controller"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Section G: Site Scope & Installation */}
                {activeTechSection === 'G' && (
                  <div className="space-y-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-400 block mb-1">Installation & Commissioning Charges (₹)</label>
                        <input
                          type="number"
                          value={quoteFormData.technicalMatrix?.installationCharges ?? 0}
                          onChange={(e) => handleMatrixChange('installationCharges', Number(e.target.value))}
                          disabled={quoteFormData.technicalMatrix?.installationIncluded}
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono disabled:opacity-50"
                        />
                      </div>
                      <div className="flex items-center gap-2 pt-6">
                        <input
                          type="checkbox"
                          id="installIncluded"
                          checked={quoteFormData.technicalMatrix?.installationIncluded || false}
                          onChange={(e) => handleMatrixChange('installationIncluded', e.target.checked)}
                          className="w-4 h-4 rounded text-purple-600 bg-slate-800 border-slate-700"
                        />
                        <label htmlFor="installIncluded" className="text-white text-xs cursor-pointer font-semibold">
                          Installation is Included in Basic Machine Price (₹0 extra charge)
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Note on Site Scope & Client Facilities</label>
                      <textarea
                        rows={3}
                        value={quoteFormData.technicalMatrix?.siteScopeNotes || ''}
                        onChange={(e) => handleMatrixChange('siteScopeNotes', e.target.value)}
                        placeholder="e.g. Level concrete floor (±3mm), 230V 15A single-phase battery charging point to be provided by buyer at site."
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-xs leading-relaxed"
                      />
                    </div>
                  </div>
                )}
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

      {/* Official Quotation Printable Preview Modal (Format 1: Emerson Standard vs Format 2: Pleiad Techno-Commercial) */}
      {viewQuotation && (() => {
        const currentMatrix: TechnicalSpecsMatrix = (() => {
          if (viewQuotation.specificationsNotes) {
            try {
              const parsed = JSON.parse(viewQuotation.specificationsNotes);
              if (parsed && typeof parsed === 'object') {
                return { ...STACKER_PRESET, ...parsed };
              }
            } catch {
              return { ...STACKER_PRESET, siteScopeNotes: viewQuotation.specificationsNotes };
            }
          }
          const detected = detectPresetForProduct(viewQuotation.items?.[0]?.description || '');
          let m = { ...detected.matrix };
          const matchCap = (viewQuotation.items?.[0]?.description || '').match(/(\d+\s*(?:kg|ton|t|tonnes|kgs))/i);
          if (matchCap) {
            m.capacity = `${matchCap[1].toUpperCase()} (Rated Safe Working Load)`;
          }
          return m;
        })();

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
            <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
              {/* Header controls & format switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 print:hidden">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setQuotationFormat('STANDARD')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      quotationFormat === 'STANDARD' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Format 1: Standard Commercial Quotation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuotationFormat('TECHNO_COMMERCIAL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      quotationFormat === 'TECHNO_COMMERCIAL' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />
                    <span>Format 2: Techno-Commercial Engineering Offer</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenEditQuotation(viewQuotation);
                      setViewQuotation(null);
                    }}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                    title="Edit quotation fields, items and technical specifications matrix"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit Quotation & Specs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Quotation ({quotationFormat === 'STANDARD' ? 'Format 1' : 'Format 2'})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewQuotation(null)}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Draft vs Approved Notice Banner (Printed / Downloadable with Status Indicator) */}
              {viewQuotation.status !== 'APPROVED' && viewQuotation.status !== 'ACCEPTED' && viewQuotation.status !== 'SENT' ? (
                <div className="bg-amber-50 border-2 border-dashed border-amber-400 rounded-xl p-3 text-amber-950 text-xs shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
                  <div>
                    <div className="font-black tracking-wider uppercase text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>DRAFT PROPOSAL — FOR INTERNAL REVIEW & PRELIMINARY CUSTOMER DISCUSSION ONLY</span>
                    </div>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Current Status: <strong>{viewQuotation.status.replace(/_/g, ' ')}</strong>. You can print or download this draft for discussions. 2-Stage Executive Approval is required prior to formal finalization.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 print:hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenEditQuotation(viewQuotation);
                        setViewQuotation(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      title="Edit all fields, items, and technical specs"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Specs & Items</span>
                    </button>
                    {viewQuotation.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'SUBMIT' })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Submit for Approval</span>
                      </button>
                    )}
                  {viewQuotation.status === 'PENDING_SALES_MANAGER' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'APPROVE_MANAGER' })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Stage 1: Approve (Mgr)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'REJECT' })}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs border border-rose-300"
                      >
                        Request Revision
                      </button>
                    </>
                  )}
                  {viewQuotation.status === 'PENDING_MANAGEMENT' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'APPROVE_MANAGEMENT' })}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Stage 2: Final Approve (MD)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setApprovalActionModal({ quote: viewQuotation, action: 'REJECT' })}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs border border-rose-300"
                      >
                        Request Revision
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 flex items-center justify-between text-emerald-950 text-xs shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold">OFFICIALLY APPROVED DOCUMENT</span>
                  <span className="text-[11px] text-emerald-800 font-mono hidden md:inline">— Fully passed Stage 1 (Sales Manager) & Stage 2 (Management)</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-mono font-bold text-[10px] uppercase">
                  Ready for Client Dispatch
                </span>
              </div>
            )}

            {/* FORMAT 1: STANDARD COMMERCIAL QUOTATION (Emerson Style) */}
            {quotationFormat === 'STANDARD' && (
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                  <div className="flex items-center gap-4">
                    <AeplLogo size="lg" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">AGUATECH ENGINEERS PVT. LTD.</h2>
                      <p className="text-[11px] text-slate-600 leading-tight">
                        Register Office & Works: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Phone: +91-7030914656 / +91-7030914657 / +91-7030914655 | Email: marketing@aguatech.in | CIN: U29100PN2021PTC206352
                      </p>
                      <p className="text-[10px] text-slate-800 font-bold">
                        GSTIN: <span className="font-mono">27AAWCA1592J1Z2</span> (State: Maharashtra, Code: 27)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center font-black tracking-widest text-base border-y-2 border-slate-900 py-1 uppercase bg-slate-100">
                  QUOTATION
                </div>

                {/* Two-column Metadata Box */}
                <div className="grid grid-cols-2 text-xs border border-slate-800 divide-x divide-slate-800">
                  <div className="p-3 space-y-1">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">To,</div>
                    <div className="font-bold text-slate-900 text-sm">M/s: {viewQuotation.customerCompany || viewQuotation.customerName}</div>
                    <div className="text-slate-700">{viewQuotation.customerAddress || 'Pune, Maharashtra'}</div>
                    <div className="pt-2 text-[11px] space-y-0.5 border-t border-slate-200 mt-2">
                      <p><span className="font-semibold text-slate-700">Contact Person:</span> {viewQuotation.customerName}</p>
                      <p><span className="font-semibold text-slate-700">Mob No.:</span> {viewQuotation.customerPhone || 'N/A'}</p>
                      <p><span className="font-semibold text-slate-700">Email:</span> {viewQuotation.customerEmail || 'N/A'}</p>
                      <p><span className="font-semibold text-slate-700">GSTIN:</span> {viewQuotation.customerGst || 'Unregistered'}</p>
                    </div>
                  </div>
                  <div className="p-3 text-xs space-y-1.5 bg-slate-50/50">
                    <div className="flex justify-between border-b border-slate-200 pb-1">
                      <span className="font-semibold text-slate-600">Quotation No.:</span>
                      <span className="font-mono font-bold text-slate-900">{viewQuotation.quotationNumber}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1">
                      <span className="font-semibold text-slate-600">Date:</span>
                      <span className="font-mono text-slate-900">{new Date().toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1">
                      <span className="font-semibold text-slate-600">Enquiry No.:</span>
                      <span className="font-mono text-slate-900">{viewQuotation.leadId ? 'Mail / Inbound Lead' : 'Direct Inquiry'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-600">Enquiry Date:</span>
                      <span className="font-mono text-slate-900">{new Date().toLocaleDateString('en-GB')}</span>
                    </div>
                  </div>
                </div>

                {/* Items Schedule */}
                <table className="w-full text-left text-xs border border-slate-800">
                  <thead className="bg-slate-200 text-slate-900 border-b border-slate-800 font-bold">
                    <tr>
                      <th className="p-2 border-r border-slate-800">Item type & Technical Scope</th>
                      <th className="p-2 border-r border-slate-800 text-center w-24">HSN Code</th>
                      <th className="p-2 border-r border-slate-800 text-center w-16">Qty.</th>
                      <th className="p-2 border-r border-slate-800 text-right w-28">Unit Price (₹)</th>
                      <th className="p-2 border-r border-slate-800 text-right w-28">Total Value (₹)</th>
                      <th className="p-2 text-center w-36">Remark (Delivery)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {viewQuotation.items?.map((it, idx) => {
                      const specs = parseItemSpecs(it.itemSpecsJson);
                      const detected = detectPresetForProduct(it.description || '');
                      const rawBullets = specs.technicalScope || detected.defaultBullets || '';
                      const bullets = rawBullets
                        .split('\n')
                        .map(line => line.trim())
                        .filter(Boolean);

                      return (
                        <tr key={idx}>
                          <td className="p-2.5 border-r border-slate-300">
                            <div className="font-bold text-slate-900 text-sm">{it.description}</div>
                            {bullets.length > 0 && (
                              <div className="text-[11px] text-slate-600 mt-1 space-y-0.5">
                                {bullets.map((b, bIdx) => (
                                  <p key={bIdx}>{b.startsWith('•') ? b : `• ${b}`}</p>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5 border-r border-slate-300 text-center font-mono">{it.hsnCode || '8427'}</td>
                          <td className="p-2.5 border-r border-slate-300 text-center font-bold">
                            {it.quantity} <span className="text-[10px] text-slate-500 font-normal">{specs.uom || 'NOS'}</span>
                          </td>
                          <td className="p-2.5 border-r border-slate-300 text-right font-mono">₹{it.unitRate.toLocaleString('en-IN')}</td>
                          <td className="p-2.5 border-r border-slate-300 text-right font-mono font-bold">₹{it.taxableRate.toLocaleString('en-IN')}</td>
                          <td className="p-2.5 text-center font-medium text-slate-700">{specs.itemDeliveryRemark || viewQuotation.deliveryTerms || '7-8 Weeks'}</td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-50 font-semibold">
                      <td colSpan={4} className="p-2 border-r border-slate-300 text-right text-slate-700">Sub Total:</td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-slate-900">₹{viewQuotation.taxableAmount.toLocaleString('en-IN')}</td>
                      <td className="p-2"></td>
                    </tr>
                    <tr className="bg-slate-50 font-semibold">
                      <td colSpan={4} className="p-2 border-r border-slate-300 text-right text-slate-700">GST 18%:</td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-slate-900">
                        ₹{(viewQuotation.cgstAmount + viewQuotation.sgstAmount + viewQuotation.igstAmount || Math.round(viewQuotation.taxableAmount * 0.18)).toLocaleString('en-IN')}
                      </td>
                      <td className="p-2"></td>
                    </tr>
                    <tr className="bg-slate-200 font-bold text-sm text-slate-900">
                      <td colSpan={4} className="p-2.5 border-r border-slate-800 text-right">Total:</td>
                      <td className="p-2.5 border-r border-slate-800 text-right font-mono text-purple-700">₹{viewQuotation.grandTotal.toLocaleString('en-IN')}</td>
                      <td className="p-2.5 text-center text-xs font-mono font-semibold">INR Total</td>
                    </tr>
                  </tbody>
                </table>

                {/* Emerson General Terms and Conditions */}
                <div className="border border-slate-800 text-xs">
                  <div className="bg-slate-200 font-bold p-1.5 border-b border-slate-800 uppercase tracking-wider text-center text-slate-900">
                    GENERAL TERMS AND CONDITIONS
                  </div>
                  <div className="divide-y divide-slate-200 text-[11px]">
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Price</span>
                      <span className="col-span-8 text-slate-700">: Ex Works (Aguatech Wagholi, Pune)</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">TAX's</span>
                      <span className="col-span-8 text-slate-700">: GST 18% Extra as applicable</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Packing & Forwarding</span>
                      <span className="col-span-8 text-slate-700">: 3% Extra - Nil / Included</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Freight & Insurance</span>
                      <span className="col-span-8 text-slate-700">: Extra at actual - To Customer Scope</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Validity</span>
                      <span className="col-span-8 text-slate-700">: {viewQuotation.validityDays || 30} days from quotation date</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Estimated Delivery Period</span>
                      <span className="col-span-8 text-slate-700">: {viewQuotation.deliveryTerms || '7-8 Weeks from confirmed formal PO'}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Payment</span>
                      <span className="col-span-8 text-slate-700">: {viewQuotation.paymentTerms || '30% advance against ABG, 50% against installation and delivery, 20% Net 30 Days against delivery'}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Installation & Commissioning</span>
                      <span className="col-span-8 text-slate-700">: Included by Aguatech technical team</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Unloading, Storage & Movement</span>
                      <span className="col-span-8 text-slate-700">: Your Scope (Client scope at erection site)</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">All Civil & Electrical Works</span>
                      <span className="col-span-8 text-slate-700">: Not Included (In your scope - power isolator & foundation)</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5">
                      <span className="col-span-4 font-bold text-slate-800">Warranty</span>
                      <span className="col-span-8 text-slate-700">: {viewQuotation.warrantyTerms || '12 months from the date delivery against any manufacturing defects. Not for misuse and consumables.'}</span>
                    </div>
                    <div className="grid grid-cols-12 p-1.5 bg-slate-50/50">
                      <span className="col-span-4 font-bold text-slate-800">Important Note</span>
                      <span className="col-span-8 text-slate-700">: Hydra crane, mobile crane and test weights are to be provided by buyer at site during installation.</span>
                    </div>
                  </div>
                </div>

                {/* Signatory Footer */}
                <div className="flex justify-between items-end pt-6 text-xs">
                  <div>
                    <p className="font-bold text-slate-800">Company Banking Details for RTGS/NEFT:</p>
                    <p className="text-slate-600 text-[11px]">Bank: ICICI Bank Limited | Branch: Pune Vimannagar</p>
                    <p className="text-slate-600 text-[11px] font-mono">Current A/c No.: 091505010175 | IFSC: ICIC0000915</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">For Aguatech Engineers Pvt. Ltd.</p>
                    <div className="h-12 border-b border-dashed w-48 ml-auto my-2" />
                    <p className="text-slate-700 font-semibold">(Authorized Signatory)</p>
                  </div>
                </div>
              </div>
            )}

            {/* FORMAT 2: TECHNO-COMMERCIAL ENGINEERING OFFER (Pleiad Style) */}
            {quotationFormat === 'TECHNO_COMMERCIAL' && (
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b pb-3">
                  <div className="flex items-center gap-3">
                    <AeplLogo size="lg" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">AGUATECH ENGINEERS PVT. LTD.</h2>
                      <p className="text-[11px] text-slate-600 leading-tight">
                        Register Office & Works - M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune – 412207
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Phone: +91-7030914656 / 7030914655 | Email: aguatechengg@gmail.com
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs space-y-0.5 font-mono">
                    <p className="font-bold text-slate-900">GST No. : 27AAWCA1592J1Z2</p>
                    <p className="text-slate-600">CIN No. : U29100PN2021PTC206352</p>
                  </div>
                </div>

                {/* Reference & Recipient */}
                <div className="flex justify-between items-start text-xs border-b pb-3 pt-2">
                  <div>
                    <p><strong className="text-slate-900">Quot. No:</strong> <span className="font-mono font-bold text-slate-900">{viewQuotation.quotationNumber}</span></p>
                    <p className="mt-1"><strong className="text-slate-900">To, M/s.</strong> {viewQuotation.customerCompany || viewQuotation.customerName}</p>
                    <p className="text-slate-600">{viewQuotation.customerAddress || 'Pune, Maharashtra'}</p>
                  </div>
                  <div className="text-right">
                    <p><strong className="text-slate-900">Date:</strong> <span className="font-mono">{new Date().toLocaleDateString('en-GB')}</span></p>
                    <p className="mt-1"><strong>Kind Attn:</strong> {viewQuotation.customerName}</p>
                    <p><strong>Mob No.:</strong> {viewQuotation.customerPhone || 'N/A'}</p>
                    <p><strong>Mail ID:</strong> {viewQuotation.customerEmail || 'N/A'}</p>
                  </div>
                </div>

                <div className="text-xs text-slate-800 space-y-1">
                  <p className="font-bold">Dear Sir,</p>
                  <p>
                    This has reference to your inquiry and subsequent telephonic discussion regarding your requirement of <strong>"{viewQuotation.items?.[0]?.description || currentMatrix.equipmentType || 'Industrial Equipment'}"</strong>. We are pleased to submit our techno-commercial offer as under.
                  </p>
                </div>

                {/* Techno-Commercial Engineering Matrix */}
                <div className="border border-slate-800 text-xs">
                  <div className="bg-slate-800 text-white font-bold px-3 py-1.5 uppercase tracking-wider flex justify-between">
                    <span>TECHNO-COMMERCIAL SPECIFICATIONS MATRIX</span>
                    <span className="font-mono text-[10px] text-slate-300">AS PER IS 3177 / 807</span>
                  </div>
                  <table className="w-full text-left text-xs divide-y divide-slate-200">
                    <thead className="bg-slate-100 font-bold text-slate-800 text-[11px]">
                      <tr>
                        <th className="p-2 border-r border-slate-300 w-16 text-center">SR. NR.</th>
                        <th className="p-2 border-r border-slate-300 w-56">DETAILS</th>
                        <th className="p-2">MODEL / SPECIFICATIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {/* Section A */}
                      <tr className="bg-slate-200/80 font-bold text-slate-900">
                        <td className="p-1.5 text-center border-r border-slate-300">A</td>
                        <td colSpan={2} className="p-1.5 uppercase tracking-wide">EQUIPMENT & CRANE OVERVIEW</td>
                      </tr>
                      <tr><td className="p-1.5 text-center border-r">1</td><td className="p-1.5 border-r font-semibold">Type</td><td className="p-1.5 font-bold text-slate-900">{currentMatrix.equipmentType}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">2</td><td className="p-1.5 border-r font-semibold">Capacity</td><td className="p-1.5 font-bold text-purple-900">{currentMatrix.capacity}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">3</td><td className="p-1.5 border-r font-semibold">Lift Height</td><td className="p-1.5">{currentMatrix.liftHeight}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">4</td><td className="p-1.5 border-r font-semibold">Cross Travel (Span)</td><td className="p-1.5">{currentMatrix.crossTravelSpan}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">5</td><td className="p-1.5 border-r font-semibold">Long Travel</td><td className="p-1.5">{currentMatrix.longTravelLength}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">6</td><td className="p-1.5 border-r font-semibold">Class of Duty</td><td className="p-1.5">{currentMatrix.dutyClass}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">7</td><td className="p-1.5 border-r font-semibold">Operation</td><td className="p-1.5 font-medium">{currentMatrix.operationMode}</td></tr>

                      {/* Section B */}
                      <tr className="bg-slate-200/80 font-bold text-slate-900">
                        <td className="p-1.5 text-center border-r border-slate-300">B</td>
                        <td colSpan={2} className="p-1.5 uppercase tracking-wide">HOISTING / LIFTING SYSTEM</td>
                      </tr>
                      <tr><td className="p-1.5 text-center border-r">1</td><td className="p-1.5 border-r font-semibold">Lift height</td><td className="p-1.5">{currentMatrix.hoistingLift}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">2</td><td className="p-1.5 border-r font-semibold">Chain / Wire Dia / Medium</td><td className="p-1.5">{currentMatrix.hoistingMedium}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">3</td><td className="p-1.5 border-r font-semibold">No of Fall / Cylinders</td><td className="p-1.5">{currentMatrix.noOfFalls}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">4</td><td className="p-1.5 border-r font-semibold">Hook / Fork Specification</td><td className="p-1.5">{currentMatrix.hookOrFork}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">5</td><td className="p-1.5 border-r font-semibold">Lifting Speed</td><td className="p-1.5">{currentMatrix.hoistingSpeed}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">6</td><td className="p-1.5 border-r font-semibold">Motor Rating & Make</td><td className="p-1.5 font-medium">{currentMatrix.hoistingMotor}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">7</td><td className="p-1.5 border-r font-semibold">Brake Type / Safety Valve</td><td className="p-1.5">{currentMatrix.hoistingBrake}</td></tr>

                      {/* Section C */}
                      <tr className="bg-slate-200/80 font-bold text-slate-900">
                        <td className="p-1.5 text-center border-r border-slate-300">C</td>
                        <td colSpan={2} className="p-1.5 uppercase tracking-wide">CROSS TRAVEL (CT) / STEERING</td>
                      </tr>
                      <tr><td className="p-1.5 text-center border-r">1</td><td className="p-1.5 border-r font-semibold">Cross Travel Span / Steering</td><td className="p-1.5">{currentMatrix.ctSpan}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">2</td><td className="p-1.5 border-r font-semibold">Cross Travel Speed</td><td className="p-1.5">{currentMatrix.ctSpeed}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">3</td><td className="p-1.5 border-r font-semibold">Motor Rating & Make</td><td className="p-1.5">{currentMatrix.ctMotor}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">4</td><td className="p-1.5 border-r font-semibold">Brake Type</td><td className="p-1.5">{currentMatrix.ctBrake}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">5</td><td className="p-1.5 border-r font-semibold">Wheels / Rollers</td><td className="p-1.5">{currentMatrix.ctWheels}</td></tr>

                      {/* Section D */}
                      <tr className="bg-slate-200/80 font-bold text-slate-900">
                        <td className="p-1.5 text-center border-r border-slate-300">D</td>
                        <td colSpan={2} className="p-1.5 uppercase tracking-wide">LONG TRAVEL (LT) / MAST TRACK</td>
                      </tr>
                      <tr><td className="p-1.5 text-center border-r">1</td><td className="p-1.5 border-r font-semibold">Long Travel / Mast Details</td><td className="p-1.5">{currentMatrix.ltLength}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">2</td><td className="p-1.5 border-r font-semibold">Long Travel Speed Control</td><td className="p-1.5">{currentMatrix.ltSpeed}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">3</td><td className="p-1.5 border-r font-semibold">Controller / Motor Make</td><td className="p-1.5">{currentMatrix.ltMotor}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">4</td><td className="p-1.5 border-r font-semibold">Brake Type</td><td className="p-1.5">{currentMatrix.ltBrake}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">5</td><td className="p-1.5 border-r font-semibold">Wheels / Load Rollers</td><td className="p-1.5">{currentMatrix.ltWheels}</td></tr>

                      {/* Section E */}
                      <tr className="bg-slate-200/80 font-bold text-slate-900">
                        <td className="p-1.5 text-center border-r border-slate-300">E</td>
                        <td colSpan={2} className="p-1.5 uppercase tracking-wide">STRUCTURE & FABRICATION</td>
                      </tr>
                      <tr><td className="p-1.5 text-center border-r">1</td><td className="p-1.5 border-r font-semibold">Main Girder / Chassis</td><td className="p-1.5">{currentMatrix.mainGirderOrChassis}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">2</td><td className="p-1.5 border-r font-semibold">End Carriage / Mast Channels</td><td className="p-1.5">{currentMatrix.endCarriageOrMast}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">3</td><td className="p-1.5 border-r font-semibold">Wheel Load</td><td className="p-1.5">{currentMatrix.wheelLoad}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">4</td><td className="p-1.5 border-r font-semibold">Total Equipment Weight</td><td className="p-1.5 font-bold">{currentMatrix.totalWeight}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">5</td><td className="p-1.5 border-r font-semibold">Paint Specification</td><td className="p-1.5">{currentMatrix.paintSpec}</td></tr>

                      {/* Section F */}
                      <tr className="bg-slate-200/80 font-bold text-slate-900">
                        <td className="p-1.5 text-center border-r border-slate-300">F</td>
                        <td colSpan={2} className="p-1.5 uppercase tracking-wide">ELECTRICAL & CONTROL GEAR</td>
                      </tr>
                      <tr><td className="p-1.5 text-center border-r">1</td><td className="p-1.5 border-r font-semibold">Power Supply / Battery</td><td className="p-1.5 font-bold">{currentMatrix.powerSupply}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">2</td><td className="p-1.5 border-r font-semibold">Control Voltage</td><td className="p-1.5">{currentMatrix.controlVoltage}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">3</td><td className="p-1.5 border-r font-semibold">Motor & Component Makes</td><td className="p-1.5 font-medium">{currentMatrix.motorMakes}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">4</td><td className="p-1.5 border-r font-semibold">Limit Switches & Safety</td><td className="p-1.5">{currentMatrix.limitSwitches}</td></tr>
                      <tr><td className="p-1.5 text-center border-r">5</td><td className="p-1.5 border-r font-semibold">Drive Controller / VFD</td><td className="p-1.5">{currentMatrix.vfdOrDrive}</td></tr>
                    </tbody>
                  </table>
                </div>

                {/* Price Schedule & Commercial Scope */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Price Schedule & Commercial Scope:</h4>
                  <table className="w-full text-left text-xs border border-slate-800">
                    <thead className="bg-slate-100 font-bold border-b border-slate-800">
                      <tr>
                        <th className="p-2 border-r border-slate-800 w-16 text-center">Sr. No.</th>
                        <th className="p-2 border-r border-slate-800">Description</th>
                        <th className="p-2 text-right w-44">Basic Unit Rate (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      <tr>
                        <td className="p-2 text-center border-r border-slate-300 font-bold">1</td>
                        <td className="p-2 border-r border-slate-300">
                          <div className="font-bold text-slate-900">Design, Manufacturing & Supply of {viewQuotation.items?.[0]?.description || currentMatrix.equipmentType || 'MHE & Crane System'}</div>
                          <div className="text-[11px] text-slate-600">Qty: {viewQuotation.items?.[0]?.quantity || 1} Nos | HSN Code: {viewQuotation.items?.[0]?.hsnCode || '8427'} | Delivery: {viewQuotation.deliveryTerms || '7 to 8 weeks'}</div>
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">₹{viewQuotation.taxableAmount.toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="p-2 text-center border-r border-slate-300 font-bold">2</td>
                        <td className="p-2 border-r border-slate-300">
                          <div className="font-semibold text-slate-800">Installation, Erection & Commissioning Charges at Buyer Site</div>
                          <div className="text-[11px] text-slate-500">Includes erection supervision, alignment, and load testing</div>
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {currentMatrix.installationIncluded ? 'Included in Basic Price' : `₹${(currentMatrix.installationCharges || 0).toLocaleString('en-IN')}`}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
                    <p className="font-bold">⚠️ Note on Site Scope:</p>
                    <p>{currentMatrix.siteScopeNotes || 'Hydra crane, mobile crane, unloading equipment, and 415V power point are to be provided by buyer at site during installation.'}</p>
                  </div>
                </div>

                {/* Client Responsibilities */}
                <div className="space-y-1.5 text-[11px] text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-900 text-xs">CLIENT RESPONSIBILITIES (Customer to provide the following):</p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    <li>A clear, level and freely accessible site suitable for all forms of access and mobile cranes.</li>
                    <li>Power available to operate erection tools and commission crane (3 Phase 415V AC).</li>
                    <li>A suitable isolator fitted at operator level, with supply cable terminating in a terminal box at high level at a point to be advised.</li>
                    <li>Any special access or scaffolding required at site.</li>
                    <li>Please ensure civil foundation work is set to tolerances as per generally accepted standards.</li>
                    <li>Any civil work and grouting.</li>
                    <li>Unloading of the crane / hoist close to the actual erection site.</li>
                    <li>Test loads and slings for the load testing.</li>
                  </ul>
                </div>

                {/* 12 Commercial Terms & Conditions */}
                <div className="space-y-1 text-[11px] text-slate-700">
                  <p className="font-bold text-slate-900 text-xs">Commercial Terms and Conditions:</p>
                  <ol className="list-decimal pl-5 space-y-1">
                    <li><strong>PRICE:</strong> Above prices are basic Ex-Works Pune.</li>
                    <li><strong>FREIGHT:</strong> Extra at actual to your account.</li>
                    <li><strong>PACKING & FORWARDING:</strong> To your account / Nil.</li>
                    <li><strong>TAXES:</strong> GST 18% Applicable Extra.</li>
                    <li><strong>WARRANTY:</strong> 12 months from the date delivery against any manufacturing defects. Not for misuse and consumable parts.</li>
                    <li><strong>DELIVERY:</strong> {viewQuotation.deliveryTerms || '7 to 8 weeks'} from the date of your confirmed formal PO with all Techno-commercial details and advance payment.</li>
                    <li><strong>PAYMENT:</strong> 50% Advance against PI, 40% + GST 18% before dispatch, 10% after commissioning within 1 week.</li>
                    <li><strong>VALIDITY:</strong> 30 days from the date of this quotation and subject to confirmation thereafter.</li>
                    <li><strong>INSURANCE:</strong> Transit insurance extra to your account.</li>
                    <li><strong>ADVANCE:</strong> Advance will not be refunded once order is placed and accepted.</li>
                    <li><strong>JURISDICTION:</strong> All the contracts referring this offer between buyer and seller are subject to Pune jurisdiction.</li>
                    <li><strong>PENALTY:</strong> We will not be in position to accept any penalty clause. However, we shall make every endeavor to supply the material within the stipulated period without any undue delay.</li>
                  </ol>
                </div>

                {/* Signatory Footer */}
                <div className="pt-4 border-t text-xs space-y-2">
                  <p className="text-slate-600 text-[11px]">
                    In case of any query or clarification required please contact the undersigned. We trust you will find our offer competitive and oblige us with your valued order.
                  </p>
                  <div className="flex justify-between items-end pt-4">
                    <div>
                      <p className="font-bold text-slate-800">Regd. Office:</p>
                      <p className="text-slate-600 text-[11px]">M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune, Maharashtra - 412207</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">For Aguatech Engineers Pvt. Ltd.</p>
                      <div className="h-12 border-b border-dashed w-48 ml-auto my-2" />
                      <p className="text-slate-900 font-bold">Gajanan Lad / Yogesh Patil</p>
                      <p className="text-slate-600 text-[11px]">CEO / Managing Director</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    })()}

      {/* Official Order Acceptance (OA) Printable Preview Modal (Matching Document 5: NLMK OA) */}
      {viewOrderAcceptance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            {/* Top print and close controls */}
            <div className="flex items-center justify-between border-b pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-black text-slate-900">OFFICIAL ORDER ACCEPTANCE (OA)</h2>
                <span className="text-xs font-mono bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold">
                  {viewOrderAcceptance.orderNumber.replace('SO-', 'PR/26-27/')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Order Acceptance</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewOrderAcceptance(null)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* --- PAGE 1: HEADER, PARTIES, SALUTATION & SUPPLY SCHEDULE --- */}
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <AeplLogo size="lg" />
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">AGUATECH ENGINEERS PVT. LTD.</h2>
                    <p className="text-[11px] text-slate-600 leading-tight">
                      Register Office & Works - M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi - 412207
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                      Phone: +91-7030914655 / 7030914656 | Email: aguatechengineers@gmail.com
                    </p>
                    <p className="text-[10px] text-slate-800 font-bold">
                      GST No: <span className="font-mono">27AAWCA1592J1Z2</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center font-black tracking-widest text-lg bg-slate-900 text-white py-1.5 uppercase rounded-lg shadow-sm">
                ORDER ACCEPTANCE
              </div>

              {/* Bill To / Ship To and OA/PO Metadata Grid */}
              <div className="grid grid-cols-2 text-xs border border-slate-800 divide-x divide-slate-800">
                <div className="p-3 space-y-3">
                  <div>
                    <div className="font-bold text-slate-500 text-[10px] uppercase">Bill To,</div>
                    <div className="font-bold text-slate-900 text-sm">{viewOrderAcceptance.customerCompany || viewOrderAcceptance.customerName}</div>
                    <div className="text-slate-700">{viewOrderAcceptance.customer?.billingAddress || 'Plot No 24 Sector 13 Auric, Shendra MIDC, Chhatrapati Sambhajinagar - 431154'}</div>
                    <p className="mt-1 font-bold text-slate-800">Customer GST No: <span className="font-mono">{viewOrderAcceptance.customer?.gstin || '27AAGCN8366F1Z4'}</span></p>
                    <p className="text-slate-600">Contact Person: {viewOrderAcceptance.customerName} | Phone: {viewOrderAcceptance.customerPhone}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">Ship To,</div>
                    <div className="font-bold text-slate-900 text-sm">{viewOrderAcceptance.customerCompany || viewOrderAcceptance.customerName}</div>
                    <div className="text-slate-700">{viewOrderAcceptance.customer?.shippingAddress || viewOrderAcceptance.customer?.billingAddress || 'Plot No 24 Sector 13 Auric, Shendra MIDC, Chhatrapati Sambhajinagar - 431154'}</div>
                    <p className="mt-1 font-bold text-slate-800">Customer GST No: <span className="font-mono">{viewOrderAcceptance.customer?.gstin || '27AAGCN8366F1Z4'}</span></p>
                    <p className="text-slate-600">Contact Person: {viewOrderAcceptance.customerName} | Phone: {viewOrderAcceptance.customerPhone}</p>
                  </div>
                </div>

                <div className="p-3 text-xs space-y-2 bg-slate-50/60 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex justify-between border-b border-slate-200 pb-1.5">
                      <span className="font-bold text-slate-700">O.A. No:</span>
                      <span className="font-mono font-black text-blue-700 text-sm">
                        {viewOrderAcceptance.orderNumber.replace('SO-', 'PR/26-27/')}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1.5">
                      <span className="font-bold text-slate-700">O.A. Date:</span>
                      <span className="font-mono text-slate-900">{new Date(viewOrderAcceptance.orderDate).toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1.5">
                      <span className="font-bold text-slate-700">PO No:</span>
                      <span className="font-mono font-bold text-slate-900">{viewOrderAcceptance.customerPoNumber || '8200026921'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-bold text-slate-700">PO Date:</span>
                      <span className="font-mono text-slate-900">
                        {viewOrderAcceptance.customerPoDate
                          ? new Date(viewOrderAcceptance.customerPoDate).toLocaleDateString('en-GB')
                          : new Date(viewOrderAcceptance.orderDate).toLocaleDateString('en-GB')}
                      </span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900 font-medium">
                    Order Status: <span className="font-bold">{viewOrderAcceptance.status.replace(/_/g, ' ')}</span> | Advance Received: <span className="font-bold font-mono">₹{viewOrderAcceptance.advanceReceived.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Salutation */}
              <div className="text-xs text-slate-800 space-y-1">
                <p className="font-bold">Dear Sir/Madam,</p>
                <p>
                  We thank you for your Purchase Order for the below mentioned equipment. We are pleased to accept your order and assure you of best quality, reliability & Service.
                </p>
              </div>

              {/* Supply Schedule Table */}
              <table className="w-full text-left text-xs border border-slate-800">
                <thead className="bg-slate-200 text-slate-900 border-b border-slate-800 font-bold">
                  <tr>
                    <th className="p-2 border-r border-slate-800 w-14 text-center">Sr. No</th>
                    <th className="p-2 border-r border-slate-800">Supply Name & Technical Description</th>
                    <th className="p-2 border-r border-slate-800 text-center w-16">Qty</th>
                    <th className="p-2 border-r border-slate-800 text-center w-24">HSN Code</th>
                    <th className="p-2 border-r border-slate-800 text-right w-28">Unit Price (₹)</th>
                    <th className="p-2 border-r border-slate-800 text-center w-32">Delivery</th>
                    <th className="p-2 text-right w-32">Total Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {viewOrderAcceptance.quotation?.items && viewOrderAcceptance.quotation.items.length > 0 ? (
                    viewOrderAcceptance.quotation.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 border-r border-slate-300 text-center font-bold">{idx + 1}</td>
                        <td className="p-2.5 border-r border-slate-300">
                          <div className="font-bold text-slate-900 text-sm">{it.description}</div>
                          <div className="text-[11px] text-slate-600 mt-1 space-y-0.5">
                            <p>• Capacity: 1000 - 1500 Kg | Lift Height: 3000 mm - 5000 mm</p>
                            <p>• Motorised Lifting & Movement | Heavy Duty Structural MHE</p>
                            <p>• Power Supply: 24V / 175Ah Industrial Battery / 3 Ph 415V AC</p>
                            <p>• Make: AEPL / Industrial Certified Series</p>
                          </div>
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-center font-bold">{it.quantity}</td>
                        <td className="p-2.5 border-r border-slate-300 text-center font-mono">{it.hsnCode || '84289090'}</td>
                        <td className="p-2.5 border-r border-slate-300 text-right font-mono">₹{it.unitRate.toLocaleString('en-IN')}</td>
                        <td className="p-2.5 border-r border-slate-300 text-center text-slate-700">
                          After Payment received, 1-2 Weeks
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-900">₹{it.taxableRate.toLocaleString('en-IN')}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="p-2.5 border-r border-slate-300 text-center font-bold">1</td>
                      <td className="p-2.5 border-r border-slate-300">
                        <div className="font-bold text-slate-900 text-sm">Industrial Heavy Duty Material Handling Equipment</div>
                        <div className="text-[11px] text-slate-600 mt-1">
                          Model No: AEPL-E-0120 | Capacity: 1500 Kg | Motorised Movement & Lifting | Industrial Make AEPL
                        </div>
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-bold">1.00</td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-mono">84289090</td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-mono">₹{viewOrderAcceptance.totalAmount.toLocaleString('en-IN')}</td>
                      <td className="p-2.5 border-r border-slate-300 text-center text-slate-700">After Payment received, 1-2 Weeks</td>
                      <td className="p-2.5 text-right font-mono font-bold text-slate-900">₹{viewOrderAcceptance.totalAmount.toLocaleString('en-IN')}</td>
                    </tr>
                  )}
                  <tr className="bg-slate-100 font-bold text-sm text-slate-900">
                    <td colSpan={6} className="p-2.5 border-r border-slate-800 text-right uppercase">Total (Basic Value):</td>
                    <td className="p-2.5 text-right font-mono text-blue-700">₹{viewOrderAcceptance.totalAmount.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* --- PAGE 2: SPECIAL INSTRUCTIONS, 10 TERMS & CONDITIONS, 7-DAY DEVIATION & SIGNATURES --- */}
            <div className="space-y-4 pt-4 border-t-2 border-slate-400">
              {/* Special Instructions (Yellow Highlighted Box matching NLMK OA) */}
              <div className="p-3 bg-amber-50 border-2 border-amber-300 rounded-xl text-xs text-amber-950">
                <span className="font-black tracking-wide">⚠️ Special Instructions:</span>
                <span className="ml-1.5 font-semibold">
                  Hydra Crane, Major Tools and tackles will be in your scope during Unloading at your site and Commissioning.
                </span>
              </div>

              {/* 10 Terms and Conditions Table */}
              <div className="border border-slate-800 text-xs">
                <div className="bg-slate-200 font-bold p-1.5 border-b border-slate-800 text-slate-900">
                  Terms and Conditions: As per terms outlined in our quotation, we confirm the same as under:
                </div>
                <table className="w-full text-left text-[11px] divide-y divide-slate-200">
                  <tbody className="divide-y divide-slate-200">
                    <tr><td className="p-1.5 font-bold w-12 text-center border-r">1</td><td className="p-1.5 font-semibold w-56 border-r">Price Basis</td><td className="p-1.5">Ex Works (Pune Factory)</td></tr>
                    <tr className="bg-slate-50/50"><td className="p-1.5 font-bold w-12 text-center border-r">2</td><td className="p-1.5 font-semibold w-56 border-r">GST</td><td className="p-1.5">18% Extra as applicable</td></tr>
                    <tr><td className="p-1.5 font-bold w-12 text-center border-r">3</td><td className="p-1.5 font-semibold w-56 border-r">Packing charges</td><td className="p-1.5">Nil</td></tr>
                    <tr className="bg-slate-50/50"><td className="p-1.5 font-bold w-12 text-center border-r">4</td><td className="p-1.5 font-semibold w-56 border-r">Freight Charges</td><td className="p-1.5">To Customer Scope</td></tr>
                    <tr><td className="p-1.5 font-bold w-12 text-center border-r">5</td><td className="p-1.5 font-semibold w-56 border-r">Transit Insurance</td><td className="p-1.5">To Customer Scope</td></tr>
                    <tr className="bg-slate-50/50"><td className="p-1.5 font-bold w-12 text-center border-r">6</td><td className="p-1.5 font-semibold w-56 border-r">Terms of Payment</td><td className="p-1.5 font-bold text-slate-900">50% Advance & 50% Against delivery within 7 days</td></tr>
                    <tr><td className="p-1.5 font-bold w-12 text-center border-r">7</td><td className="p-1.5 font-semibold w-56 border-r">Installation and Commissioning</td><td className="p-1.5">Included</td></tr>
                    <tr className="bg-slate-50/50"><td className="p-1.5 font-bold w-12 text-center border-r">8</td><td className="p-1.5 font-semibold w-56 border-r">Warranty</td><td className="p-1.5">24 Months warranty against any Manufacturing Defect, not consider for misuse and consumable parts.</td></tr>
                    <tr><td className="p-1.5 font-bold w-12 text-center border-r">9</td><td className="p-1.5 font-semibold w-56 border-r">LD Clause</td><td className="p-1.5">NA / Nil</td></tr>
                    <tr className="bg-slate-50/50"><td className="p-1.5 font-bold w-12 text-center border-r">10</td><td className="p-1.5 font-semibold w-56 border-r">Any other</td><td className="p-1.5">Nil</td></tr>
                  </tbody>
                </table>
              </div>

              {/* 7-Day Deviation Clause */}
              <div className="p-3 bg-slate-100 border border-slate-300 rounded-xl text-[11px] text-slate-800 font-semibold italic text-center">
                Please revert within 07 days in case of any deviation observed beyond which we shall not accept any change and our Order Acceptance as above will be the final document to proceed.
              </div>

              {/* Dual Signature Blocks */}
              <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                <div>
                  <div className="h-14 border-b border-dashed w-56" />
                  <p className="font-bold text-slate-800 mt-1.5">Customer's Seal and Signature</p>
                  <p className="text-slate-500 text-[10px]">Authorized Buyer Acceptance Signatory</p>
                </div>
                <div className="text-right flex flex-col justify-end">
                  <div className="h-14 border-b border-dashed w-56 ml-auto" />
                  <p className="font-bold text-slate-900 mt-1.5">For, Aguatech Engineers Pvt Ltd</p>
                  <p className="text-slate-700 font-semibold text-[11px]">(Authorised Signatory)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Invoice Modal (Switch between Tax Invoice GST INV-1 & Proforma Invoice PI) */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            {/* Header switcher & print buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 print:hidden">
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setInvoiceFormat('TAX_INVOICE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    invoiceFormat === 'TAX_INVOICE' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tax Invoice (GST INV-1 / E-Invoice)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceFormat('PROFORMA_INVOICE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    invoiceFormat === 'PROFORMA_INVOICE' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Proforma Invoice (PI)</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print {invoiceFormat === 'TAX_INVOICE' ? 'Tax Invoice' : 'Proforma Invoice'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewInvoice(null)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* FORMAT 1: OFFICIAL TAX INVOICE (GST INV-1 / E-Invoice - Axletech Style) */}
            {invoiceFormat === 'TAX_INVOICE' && (
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                  <div className="flex items-center gap-3">
                    <AeplLogo size="lg" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">Aguatech Engineers Pvt. Ltd.</h2>
                      <p className="text-[11px] text-slate-600 leading-tight">
                        M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune, Maharashtra - 412207, India
                      </p>
                      <p className="text-[10px] text-slate-700 font-bold mt-0.5">
                        GSTIN/UIN: <span className="font-mono">27AAWCA1592J1Z2</span> | State Name: Maharashtra, Code: 27
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        Contact: 7030914656 / 7030914657 | E-Mail: aguatechengineers@gmail.com
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="inline-block px-3 py-1 bg-slate-900 text-white text-xs font-black uppercase tracking-wider rounded">
                      Tax Invoice
                    </span>
                    <p className="text-[10px] font-bold text-slate-600 uppercase">Original For Recipient</p>
                    <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                      E-Invoice
                    </span>
                  </div>
                </div>

                {/* E-Invoice IRN and Ack Bar */}
                <div className="border border-slate-300 bg-slate-50 p-2.5 rounded-lg text-[10px] font-mono grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-8">
                    <p className="truncate"><strong className="text-slate-800">IRN No.:</strong> b4ee7dccb38853538f98e242ac879b40f8959fcc282e5590bf43bd16d02c98d5</p>
                    <p className="mt-0.5"><strong className="text-slate-800">Ack No.:</strong> 122635120329927 | <strong className="text-slate-800">Ack Date:</strong> {new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB')}</p>
                  </div>
                  <div className="col-span-4 text-right flex items-center justify-end gap-1.5 text-emerald-700 font-bold">
                    <QrCode className="w-7 h-7 text-slate-900" />
                    <span>GST PORTAL VERIFIED</span>
                  </div>
                </div>

                {/* Meta Grid */}
                <div className="grid grid-cols-2 text-[11px] border border-slate-800 divide-x divide-slate-800">
                  <div className="p-2.5 space-y-1 divide-y divide-slate-200">
                    <div className="flex justify-between pb-1">
                      <span className="font-semibold text-slate-600">Invoice No.:</span>
                      <span className="font-mono font-bold text-slate-900">{viewInvoice.invoiceNumber.replace('INV-', 'AEPL/2627/E')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-semibold text-slate-600">Date:</span>
                      <span className="font-mono text-slate-900">{new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-semibold text-slate-600">E-way Bill No. & Date:</span>
                      <span className="font-mono text-slate-900">{viewInvoice.eWayBillNumber || '242307327372'} {new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-semibold text-slate-600">Terms of Payment:</span>
                      <span className="text-slate-900 font-semibold">45 Days Against Tax Invoice</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="font-semibold text-slate-600">Reference No. & Date:</span>
                      <span className="font-mono text-slate-900">PR/26-27/0108|00001</span>
                    </div>
                  </div>

                  <div className="p-2.5 space-y-1 divide-y divide-slate-200 bg-slate-50/50">
                    <div className="flex justify-between pb-1">
                      <span className="font-semibold text-slate-600">Buyer's Order No. (PO):</span>
                      <span className="font-mono font-bold text-slate-900">{viewInvoice.salesOrder?.customerPoNumber || '26015346'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-semibold text-slate-600">PO Date:</span>
                      <span className="font-mono text-slate-900">{new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-semibold text-slate-600">Transporter Name:</span>
                      <span className="text-slate-900 font-medium">{viewInvoice.transporterName || 'Oasis Express Cargo And Logistics Pvt Ltd'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-semibold text-slate-600">Transporter ID:</span>
                      <span className="font-mono text-slate-900">27AABCO1196R1ZT</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="font-semibold text-slate-600">LR No. & Vehicle No.:</span>
                      <span className="font-mono font-bold text-slate-900">{viewInvoice.lrNumber || 'LR-89211'} | {viewInvoice.vehicleNumber || 'MH12YL7997'}</span>
                    </div>
                  </div>
                </div>

                {/* Consignee & Buyer Split Grid */}
                <div className="grid grid-cols-2 text-xs border border-slate-800 divide-x divide-slate-800">
                  <div className="p-3">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">Consignee (Ship to)</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">{viewInvoice.salesOrder?.customerCompany || viewInvoice.salesOrder?.customerName || 'M/s. Axletech India Private Limited'}</div>
                    <div className="text-slate-700 text-[11px] mt-1">{viewInvoice.shippingAddress || viewInvoice.billingAddress || 'RSC Global Defense Mfg. Hub, Sur #609, Pathakotta Road, Shoolagiri, Tamil Nadu - 635117'}</div>
                    <div className="mt-2 text-[11px] space-y-0.5 border-t pt-1.5 border-slate-200">
                      <p><span className="font-semibold text-slate-600">State:</span> Tamil Nadu | <span className="font-semibold text-slate-600">Code:</span> 33</p>
                      <p><span className="font-semibold text-slate-600">GST Number:</span> <span className="font-mono font-bold">{viewInvoice.customerGst || '33AAECG4831C1Z4'}</span></p>
                      <p><span className="font-semibold text-slate-600">Contact Person:</span> Pankaj Hon (9665147476)</p>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50/50">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">Buyer (Bill to)</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">{viewInvoice.salesOrder?.customerCompany || viewInvoice.salesOrder?.customerName || 'M/s. Axletech India Private Limited'}</div>
                    <div className="text-slate-700 text-[11px] mt-1">{viewInvoice.billingAddress || 'RSC Global Defense Mfg. Hub, Sur #609, Pathakotta Road, Shoolagiri, Tamil Nadu - 635117'}</div>
                    <div className="mt-2 text-[11px] space-y-0.5 border-t pt-1.5 border-slate-200">
                      <p><span className="font-semibold text-slate-600">State:</span> Tamil Nadu | <span className="font-semibold text-slate-600">Code:</span> 33</p>
                      <p><span className="font-semibold text-slate-600">GST Number:</span> <span className="font-mono font-bold">{viewInvoice.customerGst || '33AAECG4831C1Z4'}</span></p>
                      <p><span className="font-semibold text-slate-600">Contact Person:</span> Pankaj Hon (9665147476)</p>
                    </div>
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left text-xs border border-slate-800">
                  <thead className="bg-slate-200 text-slate-900 border-b border-slate-800 font-bold">
                    <tr>
                      <th className="p-2 border-r border-slate-800 w-12 text-center">SNo</th>
                      <th className="p-2 border-r border-slate-800">Description</th>
                      <th className="p-2 border-r border-slate-800 text-center w-24">HSN/SAC</th>
                      <th className="p-2 border-r border-slate-800 text-center w-16">Quantity</th>
                      <th className="p-2 border-r border-slate-800 text-center w-14">UOM</th>
                      <th className="p-2 border-r border-slate-800 text-right w-24">Rate (₹)</th>
                      <th className="p-2 text-right w-28">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    <tr>
                      <td className="p-2 text-center border-r border-slate-300 font-bold">1</td>
                      <td className="p-2 border-r border-slate-300">
                        <div className="font-bold text-slate-900">AEPL-E-0032 High Lift Pallet Truck / MHE System</div>
                        <div className="text-[11px] text-slate-600 mt-1 space-y-0.5 font-mono">
                          <p>Capacity - 1500 Kg | Fork Length - 1150 mm | Fork Over Width - 550 mm</p>
                          <p>Min Height - 90 mm | Max Height - 800 mm | Movement & Lifting - Manual/Motorised</p>
                          <p>Wheel - Heavy Duty Nylon | Make - AEPL</p>
                        </div>
                      </td>
                      <td className="p-2 text-center border-r border-slate-300 font-mono">84279000</td>
                      <td className="p-2 text-center border-r border-slate-300 font-bold">2.00</td>
                      <td className="p-2 text-center border-r border-slate-300 font-mono text-center">NOS</td>
                      <td className="p-2 text-right border-r border-slate-300 font-mono">₹{Math.round(viewInvoice.taxableAmount / 2).toLocaleString('en-IN')}</td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">₹{viewInvoice.taxableAmount.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>

                {/* Calculation and Financial Breakdown Grid */}
                <div className="grid grid-cols-12 text-xs border border-slate-800">
                  <div className="col-span-7 p-3 border-r border-slate-800 flex flex-col justify-between">
                    <div>
                      <p className="font-bold text-slate-700">Amount Chargeable (in words):</p>
                      <p className="font-bold text-slate-950 mt-1 italic text-sm">{numberToIndianWords(viewInvoice.grandTotal)}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-200 mt-3">
                      <p className="font-bold text-slate-800">Declaration:</p>
                      <p className="text-slate-600 text-[11px] mt-0.5">
                        We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                      </p>
                    </div>
                  </div>

                  <div className="col-span-5 divide-y divide-slate-200 text-[11px]">
                    <div className="flex justify-between p-1.5 font-medium">
                      <span>Basic Amount:</span>
                      <span className="font-mono font-bold">₹{viewInvoice.taxableAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between p-1.5">
                      <span>Total Discount:</span>
                      <span className="font-mono">₹0.00</span>
                    </div>
                    <div className="flex justify-between p-1.5">
                      <span>P & F Charges:</span>
                      <span className="font-mono">₹0.00</span>
                    </div>
                    {viewInvoice.cgstAmount > 0 && (
                      <div className="flex justify-between p-1.5">
                        <span>CGST Amount (9%):</span>
                        <span className="font-mono">₹{viewInvoice.cgstAmount.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {viewInvoice.sgstAmount > 0 && (
                      <div className="flex justify-between p-1.5">
                        <span>SGST Amount (9%):</span>
                        <span className="font-mono">₹{viewInvoice.sgstAmount.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {(viewInvoice.igstAmount > 0 || (viewInvoice.cgstAmount === 0 && viewInvoice.sgstAmount === 0)) && (
                      <div className="flex justify-between p-1.5">
                        <span>IGST Amount (18%):</span>
                        <span className="font-mono">
                          ₹{(viewInvoice.igstAmount || Math.round(viewInvoice.taxableAmount * 0.18)).toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between p-2 bg-slate-100 font-bold text-slate-900 text-sm">
                      <span>Gross Amount:</span>
                      <span className="font-mono text-emerald-700">₹{viewInvoice.grandTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Bank Details & Dual Signatures */}
                <div className="grid grid-cols-2 gap-6 pt-2 text-xs">
                  <div className="p-3 border border-slate-300 rounded-xl bg-slate-50 space-y-1">
                    <p className="font-bold text-slate-900 uppercase tracking-wide text-[10px]">Company's Bank Details:</p>
                    <p><strong className="text-slate-700">A/c Holder's Name:</strong> Aguatech Engineers Pvt. Ltd.</p>
                    <p><strong className="text-slate-700">Bank Name:</strong> ICICI Bank Limited</p>
                    <p><strong className="text-slate-700">A/c No.:</strong> <span className="font-mono font-bold">091505010175</span></p>
                    <p><strong className="text-slate-700">Branch & IFS Code:</strong> Pune Vimannagar & <span className="font-mono font-bold">ICIC0000915</span></p>
                  </div>

                  <div className="flex flex-col justify-between text-right">
                    <div className="text-left text-slate-500 text-[10px]">
                      Customer's Seal and Signature
                    </div>
                    <div>
                      <div className="h-12 border-b border-dashed w-48 ml-auto" />
                      <p className="font-bold text-slate-900 mt-1">For Aguatech Engineers Pvt Ltd</p>
                      <p className="text-slate-600 text-[11px] font-semibold">Authorized Signatory</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FORMAT 2: PROFORMA INVOICE (PI - NLMK Style) */}
            {invoiceFormat === 'PROFORMA_INVOICE' && (
              <div className="space-y-4">
                {/* Green Header Banner matching Document 2 */}
                <div className="text-center font-black tracking-widest text-lg bg-emerald-700 text-white py-2 uppercase rounded-lg shadow-sm">
                  PROFORMA INVOICE
                </div>

                {/* Company Details */}
                <div className="flex items-start justify-between border-b pb-3">
                  <div className="flex items-center gap-3">
                    <AeplLogo size="lg" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">Aguatech Engineers Pvt Ltd</h2>
                      <p className="text-[11px] text-slate-600 leading-tight">
                        M. No. 2/2109, Sarmane Wasti, More Corner, Rohan Abhilasha Society, Wagholi, Pune – 412207, Maharashtra
                      </p>
                      <p className="text-[10px] text-slate-800 font-bold mt-0.5">
                        GSTIN: <span className="font-mono">27AAWCA1592J1Z2</span>
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        Contact: 7030914656 / 7030914657 | Email: aguatechengineers@gmail.com
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs space-y-1 font-mono">
                    <div className="p-2 rounded bg-slate-50 border">
                      <p><strong className="text-slate-800">PI No :</strong> <span className="font-bold text-blue-700">{viewInvoice.invoiceNumber.replace('INV-', 'PI/2627/0000')}</span></p>
                      <p><strong className="text-slate-800">Date :</strong> {new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB')}</p>
                      <p className="mt-1"><strong className="text-slate-800">PO No:</strong> {viewInvoice.salesOrder?.customerPoNumber || '8200026921'}</p>
                      <p><strong className="text-slate-800">Date :</strong> {new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB')}</p>
                    </div>
                  </div>
                </div>

                {/* Bill To / Ship To Grid */}
                <div className="grid grid-cols-2 text-xs border border-slate-800 divide-x divide-slate-800">
                  <div className="p-3">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">Bill To,</div>
                    <div className="font-bold text-slate-900 text-sm">{viewInvoice.salesOrder?.customerCompany || viewInvoice.salesOrder?.customerName || 'M/s. NLMK India Coating Pvt. Ltd.'}</div>
                    <div className="text-slate-700 text-[11px] mt-1">{viewInvoice.billingAddress || 'Plot No 24 Sector 13 Auric, Shendra MIDC, Chhatrapati Sambhaji Nagar, 431154'}</div>
                    <p className="mt-2 text-[11px] font-bold text-slate-800">Customer GST No : <span className="font-mono">{viewInvoice.customerGst || '27AAGCN8366F1Z4'}</span></p>
                    <p className="text-[11px] text-slate-600">Contact Person : Mr. Urvish Agnihotri (7087505876)</p>
                  </div>

                  <div className="p-3 bg-slate-50/50">
                    <div className="font-bold text-slate-500 text-[10px] uppercase">Ship To,</div>
                    <div className="font-bold text-slate-900 text-sm">{viewInvoice.salesOrder?.customerCompany || viewInvoice.salesOrder?.customerName || 'M/s. NLMK India Coating Pvt. Ltd.'}</div>
                    <div className="text-slate-700 text-[11px] mt-1">{viewInvoice.shippingAddress || viewInvoice.billingAddress || 'Plot No 24 Sector 13 Auric, Shendra MIDC, Chhatrapati Sambhaji Nagar, 431154'}</div>
                    <p className="mt-2 text-[11px] font-bold text-slate-800">Customer GST No : <span className="font-mono">{viewInvoice.customerGst || '27AAGCN8366F1Z4'}</span></p>
                    <p className="text-[11px] text-slate-600">Contact Person : Mr. Urvish Agnihotri (7087505876)</p>
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left text-xs border border-slate-800">
                  <thead className="bg-slate-200 text-slate-900 border-b border-slate-800 font-bold">
                    <tr>
                      <th className="p-2 border-r border-slate-800">Item Type/Name & Specifications</th>
                      <th className="p-2 border-r border-slate-800 text-center w-24">HSN Code</th>
                      <th className="p-2 border-r border-slate-800 text-center w-16">Qty</th>
                      <th className="p-2 border-r border-slate-800 text-center w-24">Model No</th>
                      <th className="p-2 border-r border-slate-800 text-right w-28">Unit Price (Rs)</th>
                      <th className="p-2 text-right w-28">Total Value (Rs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    <tr>
                      <td className="p-2.5 border-r border-slate-300">
                        <div className="font-bold text-slate-900 text-sm">Self Propelled Scissor Lift / Industrial Equipment</div>
                        <div className="text-[11px] text-slate-600 mt-1 space-y-0.5">
                          <p>Capacity - 350 kg | Max Platform Height - 11800 mm | Working Height - 13800 mm</p>
                          <p>Platform Size - 2270 x 1120 mm | Movement - Motorised | Lifting - Motorised</p>
                          <p>Power Supply - 28.8V / 175Ah | Make - DINGLI / AEPL</p>
                        </div>
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-mono">84289090</td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-bold">1.000</td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-mono">S1412AC+</td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-mono">₹{viewInvoice.taxableAmount.toLocaleString('en-IN')}</td>
                      <td className="p-2.5 text-right font-mono font-bold text-slate-900">₹{viewInvoice.taxableAmount.toLocaleString('en-IN')}</td>
                    </tr>
                    <tr className="bg-slate-50 font-semibold text-[11px]">
                      <td colSpan={5} className="p-2 border-r border-slate-300 text-right">Sub Total(Rs) :</td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">₹{viewInvoice.taxableAmount.toLocaleString('en-IN')}</td>
                    </tr>
                    <tr className="bg-slate-50 text-[11px]">
                      <td colSpan={5} className="p-1.5 border-r border-slate-300 text-right">CGST 9.00% :</td>
                      <td className="p-1.5 text-right font-mono">₹{(viewInvoice.cgstAmount || Math.round(viewInvoice.taxableAmount * 0.09)).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr className="bg-slate-50 text-[11px]">
                      <td colSpan={5} className="p-1.5 border-r border-slate-300 text-right">SGST 9.00% :</td>
                      <td className="p-1.5 text-right font-mono">₹{(viewInvoice.sgstAmount || Math.round(viewInvoice.taxableAmount * 0.09)).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr className="bg-slate-200 font-bold text-sm text-slate-900">
                      <td colSpan={5} className="p-2 border-r border-slate-800 text-right uppercase">Grand Total :</td>
                      <td className="p-2 text-right font-mono text-emerald-700">₹{viewInvoice.grandTotal.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>

                {/* Yellow Highlighted Advance Payment Box (Matching Document 2) */}
                <div className="p-4 bg-yellow-100 border-2 border-yellow-400 rounded-xl space-y-2 text-slate-900 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between font-bold text-sm">
                    <span className="tracking-wide uppercase text-yellow-950">ADVANCE PAYMENT (50% advance on basic):</span>
                    <span className="text-base font-mono text-purple-900 font-black">
                      ₹{Math.round(viewInvoice.taxableAmount * 0.5).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-yellow-300 pt-1 text-slate-800">
                    <span>ADVANCE RECEIVED (Rs): ₹0.00</span>
                    <span className="font-semibold">TOTAL (INR) in words: {numberToIndianWords(Math.round(viewInvoice.taxableAmount * 0.5))}</span>
                  </div>
                </div>

                {/* Terms & Bank Deposit Notice */}
                <div className="space-y-2 text-[11px] text-slate-700">
                  <div className="grid grid-cols-2 gap-4 border p-3 rounded-xl bg-slate-50">
                    <div>
                      <p><strong>FREIGHT:</strong> To Customer Scope</p>
                      <p className="mt-1"><strong>INSURANCE:</strong> To Customer Scope</p>
                    </div>
                    <div>
                      <p><strong>PAYMENT TERMS :</strong> 50% advance against PI & 50% Against delivery within 7 Days</p>
                      <p className="mt-1"><strong>Delivery :</strong> 1-2 Weeks / As agreed</p>
                    </div>
                  </div>
                  <p className="italic text-slate-500">
                    Note : Interest will be charged at prevailing rate charges by our bankers if invoice is not paid on the agreed due date.
                  </p>
                  
                  {/* ICICI Bank Deposit Box */}
                  <div className="p-3 bg-blue-50 border border-blue-300 rounded-xl text-blue-950 font-medium">
                    <strong>NOTE :</strong> You can deposit the above amount in our Current Account with <strong>ICICI Bank, Vimannagar Branch, Account No. 091505010175 and IFSC Code ICIC0000915</strong>. Please email the Bank Advice copy immediately.
                  </div>
                </div>

                {/* Signatory */}
                <div className="flex justify-end pt-4 border-t text-xs">
                  <div className="text-right">
                    <p className="font-bold text-slate-900">For, Aguatech Engineers Pvt Ltd</p>
                    <div className="h-12 border-b border-dashed w-48 ml-auto my-2" />
                    <p className="text-slate-700 font-semibold">(Authorised Signatory)</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Official Delivery Challan Printable Preview Modal */}
      {viewChallan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print-modal-container">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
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
              <div className="flex items-start gap-3">
                <AeplLogo size="md" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900">CONSIGNOR (DISPATCH FROM):</h3>
                  <p className="text-slate-900 font-bold mt-1">AGUATECH ENGINEERS PVT. LTD.</p>
                  <p className="text-slate-600">M. No. 2/2109, Sarmane Wasti, Near Rohan Abhilasha Building, Wagholi, Pune – 412207</p>
                  <p><strong>GSTIN:</strong> 27AAWCA1592J1Z2</p>
                </div>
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

      {/* 2-Stage Approval Action Modal */}
      {approvalActionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                  <span>
                    {approvalActionModal.action === 'SUBMIT' && 'Submit Quotation for Approval'}
                    {approvalActionModal.action === 'APPROVE_MANAGER' && 'Stage 1: Sales Manager Approval'}
                    {approvalActionModal.action === 'APPROVE_MANAGEMENT' && 'Stage 2: Final Management Sign-off'}
                    {approvalActionModal.action === 'REJECT' && 'Return Quotation for Revisions'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Quotation: <span className="font-mono font-bold text-purple-300">{approvalActionModal.quote.quotationNumber}</span> ({approvalActionModal.quote.customerCompany || approvalActionModal.quote.customerName})
                </p>
              </div>
              <button onClick={() => setApprovalActionModal(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-2">
              <p>
                {approvalActionModal.action === 'SUBMIT' && 'This will submit the quotation for Stage 1 Sales Manager review. The quotation will remain locked as a draft proposal until fully approved.'}
                {approvalActionModal.action === 'APPROVE_MANAGER' && 'As Sales Manager, confirm you have vetted the engineering specifications, item rates, and delivery feasibility before passing to Management.'}
                {approvalActionModal.action === 'APPROVE_MANAGEMENT' && 'As Management / MD, grant final commercial authorization. Once approved, the salesperson is authorized to dispatch this proposal to the customer.'}
                {approvalActionModal.action === 'REJECT' && 'Enter your feedback/correction points. The quotation will return to editable Draft state for the salesperson to revise.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {approvalActionModal.action === 'REJECT' ? 'Mandatory Revision Feedback:' : 'Review Notes / Remarks (Optional):'}
              </label>
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder={approvalActionModal.action === 'REJECT' ? 'Specify required modifications...' : 'e.g. Technical specs verified, pricing approved.'}
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setApprovalActionModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteApproval}
                disabled={approvalActionModal.action === 'REJECT' && !approvalNotes.trim()}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow disabled:opacity-50 ${
                  approvalActionModal.action === 'REJECT'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : approvalActionModal.action === 'APPROVE_MANAGEMENT'
                    ? 'bg-purple-600 hover:bg-purple-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {approvalActionModal.action === 'SUBMIT' && 'Submit for Review'}
                {approvalActionModal.action === 'APPROVE_MANAGER' && 'Confirm Stage 1 Approval'}
                {approvalActionModal.action === 'APPROVE_MANAGEMENT' && 'Grant Final Approval'}
                {approvalActionModal.action === 'REJECT' && 'Return to Draft'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void / Delete Sales Order Modal */}
      {deletingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-white font-sans">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                  <span>Void / Delete Sales Order</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Order: <span className="font-mono font-bold text-blue-300">{deletingOrder.orderNumber}</span>
                </p>
              </div>
              <button onClick={() => setDeletingOrder(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              This will remove the sales order and any linked invoices/challans. The underlying quotation will be safely restored so you can re-test or re-issue cleanly.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Reason for Deletion / Cancellation:</label>
              <select
                value={orderDeleteReason}
                onChange={(e) => setOrderDeleteReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs mb-2"
              >
                <option value="Internal testing / Voided order">Internal testing / Test cleanup</option>
                <option value="Wrongly created by mistake">Wrongly created by mistake</option>
                <option value="Customer cancelled purchase order">Customer cancelled purchase order</option>
                <option value="Commercial terms revised by client">Commercial terms revised by client</option>
                <option value="Other">Other reason</option>
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDeleteOrder}
                disabled={isDeletingOrder}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow disabled:opacity-50 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeletingOrder ? 'Voiding...' : 'Confirm Void / Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
