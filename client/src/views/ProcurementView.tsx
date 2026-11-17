import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AeplLogo } from '../components/AeplLogo';
import { DeleteAuditModal } from '../components/DeleteAuditModal';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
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
  Edit3,
  Calendar,
  AlertTriangle,
  Send,
  Mail,
  MessageSquare,
  Award,
  ArrowRight,
  Layers,
  FileText,
  Check,
  ExternalLink,
  ChevronRight,
  Printer,
  Share2,
  Eye,
  Copy,
  Sparkles,
  Lock,
  Package,
  Search
} from 'lucide-react';
import { 
  PurchaseOrder, 
  GoodsReceiptNote, 
  VendorBill, 
  VendorMaster, 
  VendorRfq, 
  RfqItem, 
  VendorBid,
  SparePartMaster
} from '../types';
import { printIsolatedElement } from '../utils/printUtils';

type ProcurementTab = 'rfqs' | 'orders' | 'grns' | 'bills';

export const ProcurementView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ProcurementTab>('rfqs');

  const [rfqs, setRfqs] = useState<VendorRfq[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [grns, setGrns] = useState<GoodsReceiptNote[]>([]);
  const [bills, setBills] = useState<VendorBill[]>([]);
  const [vendors, setVendors] = useState<VendorMaster[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [spares, setSpares] = useState<SparePartMaster[]>([]);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [procurementSearchTerm, setProcurementSearchTerm] = useState<string>('');

  // Audit-logged Deletions & Edits State
  const [procAuditItem, setProcAuditItem] = useState<{
    isOpen: boolean;
    itemType: string;
    itemNumber: string;
    partyName?: string;
    amount?: number | string;
    isTestEntry?: boolean;
    onConfirm: (auditData: { reasonCategory: string; reasonText: string }) => Promise<void>;
  } | null>(null);

  const [editingPo, setEditingPo] = useState<PurchaseOrder | null>(null);
  const [editPoForm, setEditPoForm] = useState({
    deliveryExpectedDate: '',
    status: 'ISSUED',
    specialNotes: '',
    editReason: ''
  });

  const [editingBill, setEditingBill] = useState<VendorBill | null>(null);
  const [editBillForm, setEditBillForm] = useState({
    paymentStatus: 'UNPAID',
    remarks: '',
    editReason: ''
  });

  // Quick Item Master Inline Creation Modal
  const [isQuickItemModalOpen, setIsQuickItemModalOpen] = useState<boolean>(false);
  const [quickItemTargetIndex, setQuickItemTargetIndex] = useState<number>(-1);
  const [quickItemCode, setQuickItemCode] = useState<string>('');
  const [quickItemName, setQuickItemName] = useState<string>('');
  const [quickItemCategory, setQuickItemCategory] = useState<string>('RAW_MATERIAL');
  const [quickItemUnit, setQuickItemUnit] = useState<string>('Nos');
  const [quickItemHsn, setQuickItemHsn] = useState<string>('8431');
  const [quickItemSpecs, setQuickItemSpecs] = useState<string>('');
  const [quickItemTargetCost, setQuickItemTargetCost] = useState<number>(0);
  const [quickItemLocation, setQuickItemLocation] = useState<string>('Wagholi Plant - Bay A');

  // RFQ Draft Preview Modal State
  const [isPreviewDraftModalOpen, setIsPreviewDraftModalOpen] = useState<boolean>(false);
  const [previewRfqData, setPreviewRfqData] = useState<any | null>(null);
  const [previewSelectedVendorId, setPreviewSelectedVendorId] = useState<string>('');
  const [previewMaskConfidentiality, setPreviewMaskConfidentiality] = useState<boolean>(true);
  const [previewIncludeTargetRates, setPreviewIncludeTargetRates] = useState<boolean>(false);
  const [previewCustomNotes, setPreviewCustomNotes] = useState<string>('');
  const [previewActiveTab, setPreviewActiveTab] = useState<'email' | 'whatsapp'>('email');
  const [copiedWa, setCopiedWa] = useState<boolean>(false);

  // Create RFQ Modal
  const [isRfqModalOpen, setIsRfqModalOpen] = useState<boolean>(false);
  const [rfqTitle, setRfqTitle] = useState<string>('');
  const [rfqProjectNumber, setRfqProjectNumber] = useState<string>('');
  const [rfqCategory, setRfqCategory] = useState<'RAW_MATERIAL' | 'HYDRAULICS' | 'ELECTRICAL' | 'SPARES' | 'FASTENERS' | 'JOBWORK'>('RAW_MATERIAL');
  const [rfqRequiredDate, setRfqRequiredDate] = useState<string>('');
  const [rfqSubmissionDeadline, setRfqSubmissionDeadline] = useState<string>('');
  const [rfqDeliveryLocation, setRfqDeliveryLocation] = useState<string>('Aguatech Wagholi Plant, Pune: 412207');
  const [rfqNotes, setRfqNotes] = useState<string>('');
  const [rfqVendorIds, setRfqVendorIds] = useState<string[]>([]);
  const [rfqItems, setRfqItems] = useState<RfqItem[]>([
    {
      itemCode: 'RAW-MS-PLT-16',
      description: 'IS 2062 Grade E250 Mild Steel Plates (16mm Thickness)',
      specs: 'Size 1500 x 6300mm with Mill Test Certificate (MTC)',
      quantity: 2.5,
      unit: 'MT',
      targetRate: 58000,
      preferredMake: 'Jindal / SAIL'
    }
  ]);

  // Record Bid Modal
  const [isBidModalOpen, setIsBidModalOpen] = useState<boolean>(false);
  const [selectedRfqForBid, setSelectedRfqForBid] = useState<VendorRfq | null>(null);
  const [bidVendorId, setBidVendorId] = useState<string>('');
  const [bidUnitRate, setBidUnitRate] = useState<number>(0);
  const [bidTotalAmount, setBidTotalAmount] = useState<number>(0);
  const [bidLeadTimeDays, setBidLeadTimeDays] = useState<number>(5);
  const [bidPaymentTerms, setBidPaymentTerms] = useState<string>('30 Days Credit from MRN');
  const [bidDeliveryTerms, setBidDeliveryTerms] = useState<string>('Door Delivery Wagholi Plant');
  const [bidRemarks, setBidRemarks] = useState<string>('Material available in stock. Ready for dispatch upon PO.');

  // Comparative Statement (CS) Modal
  const [isCsModalOpen, setIsCsModalOpen] = useState<boolean>(false);
  const [selectedRfqForCs, setSelectedRfqForCs] = useState<VendorRfq | null>(null);

  // Dispatching state
  const [dispatchingRfqId, setDispatchingRfqId] = useState<string | null>(null);

  // Create PO Modal (Direct manual)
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

  // Printable Purchase Order & GRN Modals
  const [selectedPrintPo, setSelectedPrintPo] = useState<PurchaseOrder | null>(null);
  const [selectedPrintGrn, setSelectedPrintGrn] = useState<GoodsReceiptNote | null>(null);

  useEffect(() => {
    fetchProcurementData();
  }, []);

  const fetchProcurementData = async () => {
    try {
      const [rfqRes, poRes, grnRes, billRes, vendRes, projRes, sparesRes, invRes] = await Promise.all([
        axios.get('/api/procurement/rfqs'),
        axios.get('/api/procurement/orders'),
        axios.get('/api/procurement/grns'),
        axios.get('/api/procurement/bills'),
        axios.get('/api/masters/vendors'),
        axios.get('/api/masters/projects').catch(() => ({ data: { projects: [] } })),
        axios.get('/api/masters/spares').catch(() => ({ data: { spares: [] } })),
        axios.get('/api/inventory/items').catch(() => ({ data: { items: [] } }))
      ]);

      if (rfqRes.data.rfqs) setRfqs(rfqRes.data.rfqs);
      if (poRes.data.orders) setOrders(poRes.data.orders);
      if (grnRes.data.grns) setGrns(grnRes.data.grns);
      if (billRes.data.bills) setBills(billRes.data.bills);
      if (projRes.data?.projects) setProjects(projRes.data.projects);
      if (sparesRes.data?.spares) setSpares(sparesRes.data.spares);
      if (invRes.data?.items) setInventoryItems(invRes.data.items);

      if (vendRes.data.vendors) {
        setVendors(vendRes.data.vendors);
        if (vendRes.data.vendors.length > 0) {
          if (!poVendorId) setPoVendorId(vendRes.data.vendors[0].id);
          if (!bidVendorId) setBidVendorId(vendRes.data.vendors[0].id);
          if (rfqVendorIds.length === 0) {
            setRfqVendorIds([vendRes.data.vendors[0].id]);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch procurement data:', err);
    }
  };

  // RFQ Item Handlers
  const handleAddRfqItem = () => {
    setRfqItems([
      ...rfqItems,
      {
        itemCode: 'HYD-PP-2HP',
        description: 'Hydraulic Powerpack Unit 2HP, 180 Bar',
        specs: 'With 15L Oil Tank & Bucher Proportional Valve Block',
        quantity: 2,
        unit: 'Nos',
        targetRate: 36000,
        preferredMake: 'Bucher / Polyhydron'
      }
    ]);
  };

  const handleRemoveRfqItem = (index: number) => {
    if (rfqItems.length <= 1) return;
    const items = [...rfqItems];
    items.splice(index, 1);
    setRfqItems(items);
  };

  const handleRfqItemChange = (index: number, field: keyof RfqItem, val: any) => {
    const items = [...rfqItems];
    items[index] = { ...items[index], [field]: val };
    setRfqItems(items);
  };

  const handleToggleVendorSelect = (vendorId: string) => {
    if (rfqVendorIds.includes(vendorId)) {
      setRfqVendorIds(rfqVendorIds.filter(id => id !== vendorId));
    } else {
      setRfqVendorIds([...rfqVendorIds, vendorId]);
    }
  };

  // Item Master selection handler
  const handleSelectItemMasterForLine = (index: number, codeOrId: string) => {
    if (!codeOrId) return;
    const foundSpare = spares.find(s => s.partCode === codeOrId || s.id === codeOrId);
    const foundInv = inventoryItems.find(i => i.itemCode === codeOrId || i.id === codeOrId);

    if (foundSpare) {
      handleRfqItemChange(index, 'itemCode', foundSpare.partCode);
      handleRfqItemChange(index, 'description', foundSpare.name);
      handleRfqItemChange(index, 'specs', foundSpare.compatibleMachines);
      handleRfqItemChange(index, 'targetRate', foundSpare.unitCost);
    } else if (foundInv) {
      handleRfqItemChange(index, 'itemCode', foundInv.itemCode);
      handleRfqItemChange(index, 'description', foundInv.name);
      handleRfqItemChange(index, 'unit', foundInv.unit || 'Nos');
      handleRfqItemChange(index, 'targetRate', foundInv.unitCost || 0);
      handleRfqItemChange(index, 'specs', foundInv.materialGrade || '');
    }
  };

  // Quick Inline Item Master Handlers
  const handleOpenQuickItemModal = (targetIndex: number = -1) => {
    setQuickItemTargetIndex(targetIndex);
    const count = (spares.length || 0) + 1;
    setQuickItemCode(`SPR-${String(count).padStart(3, '0')}`);
    setQuickItemName('');
    setQuickItemCategory(rfqCategory || 'RAW_MATERIAL');
    setQuickItemUnit(rfqCategory === 'RAW_MATERIAL' ? 'MT' : 'Nos');
    setQuickItemHsn(rfqCategory === 'RAW_MATERIAL' ? '7208' : '8431');
    setQuickItemSpecs('');
    setQuickItemTargetCost(0);
    setQuickItemLocation('Wagholi Plant - Bay A');
    setIsQuickItemModalOpen(true);
  };

  const handleSaveQuickItemMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickItemName.trim()) {
      alert('Item Name is required');
      return;
    }

    try {
      // 1. Persist to SparePartMaster
      const spareRes = await axios.post('/api/masters/spares', {
        partCode: quickItemCode,
        name: quickItemName,
        compatibleMachines: quickItemSpecs || 'All Hydraulic Equipment',
        hsnCode: quickItemHsn || '8431',
        unitCost: Number(quickItemTargetCost),
        sellingPrice: Number(quickItemTargetCost) * 1.25,
        shelfLocation: quickItemLocation
      });

      // 2. Also register in InventoryItem
      await axios.post('/api/inventory/items', {
        itemCode: quickItemCode,
        name: quickItemName,
        type: quickItemCategory,
        unit: quickItemUnit,
        unitCost: Number(quickItemTargetCost),
        warehouseLocation: quickItemLocation
      }).catch(() => {});

      const newSpare = spareRes.data.spare;
      const updatedSpares = [...spares, newSpare];
      setSpares(updatedSpares);

      const newItemObj: RfqItem = {
        itemCode: newSpare.partCode,
        description: newSpare.name,
        specs: quickItemSpecs || newSpare.compatibleMachines,
        quantity: quickItemUnit === 'MT' ? 1.0 : 1,
        unit: quickItemUnit,
        targetRate: Number(quickItemTargetCost),
        preferredMake: ''
      };

      if (quickItemTargetIndex >= 0 && quickItemTargetIndex < rfqItems.length) {
        const updatedItems = [...rfqItems];
        updatedItems[quickItemTargetIndex] = newItemObj;
        setRfqItems(updatedItems);
      } else {
        setRfqItems([...rfqItems, newItemObj]);
      }

      setIsQuickItemModalOpen(false);
      alert(`✅ New Item Master "${newSpare.partCode} - ${newSpare.name}" created and added to RFQ! Your active screen is completely intact.`);
    } catch (err: any) {
      alert(`Error creating item master: ${err.response?.data?.error || err.message}`);
    }
  };

  // RFQ Draft Preview Handlers
  const handleOpenRfqDraftPreview = (rfqObj: any) => {
    setPreviewRfqData(rfqObj);
    const invited = rfqObj.invitedVendors || [];
    const defaultVendorId = invited.length > 0 ? invited[0].id : (vendors[0]?.id || '');
    setPreviewSelectedVendorId(defaultVendorId);
    setPreviewMaskConfidentiality(true);
    setPreviewIncludeTargetRates(false);
    setPreviewCustomNotes(rfqObj.notes || '');
    setPreviewActiveTab('email');
    setIsPreviewDraftModalOpen(true);
  };

  const handlePreviewCurrentForm = () => {
    if (rfqVendorIds.length === 0) {
      alert('Please select at least 1 vendor to preview this RFQ draft.');
      return;
    }

    const invited = vendors.filter(v => rfqVendorIds.includes(v.id));
    const virtualRfq = {
      id: 'in-flight-rfq',
      rfqNumber: `AG/RFQ/2026-27/${String(rfqs.length + 1).padStart(3, '0')} (Draft)`,
      title: rfqTitle || `Procurement Inquiry - ${rfqCategory}`,
      projectNumber: rfqProjectNumber,
      category: rfqCategory,
      requiredDate: rfqRequiredDate,
      submissionDeadline: rfqSubmissionDeadline,
      deliveryLocation: rfqDeliveryLocation,
      notes: rfqNotes,
      parsedItems: rfqItems,
      invitedVendors: invited,
      status: 'DRAFT',
      isDraftMode: true
    };

    handleOpenRfqDraftPreview(virtualRfq);
  };

  const handleConfirmDispatchFromPreview = async () => {
    if (!previewRfqData) return;

    if (previewRfqData.isDraftMode) {
      try {
        const createRes = await axios.post('/api/procurement/rfqs', {
          title: rfqTitle || `Material Indent for ${rfqCategory}`,
          projectNumber: rfqProjectNumber || undefined,
          category: rfqCategory,
          requiredDate: rfqRequiredDate || undefined,
          submissionDeadline: rfqSubmissionDeadline || undefined,
          deliveryLocation: rfqDeliveryLocation,
          items: rfqItems,
          vendorIds: rfqVendorIds,
          notes: previewCustomNotes || rfqNotes
        });

        const createdRfq = createRes.data.rfq;
        await axios.post(`/api/procurement/rfqs/${createdRfq.id}/dispatch`, {
          maskConfidentiality: previewMaskConfidentiality,
          customNotes: previewCustomNotes,
          includeTargetRates: previewIncludeTargetRates
        });

        alert(`🚀 RFQ ${createdRfq.rfqNumber} successfully created and dispatched to ${previewRfqData.invitedVendors?.length || 1} vendor(s) via Email and WhatsApp!`);
        setIsPreviewDraftModalOpen(false);
        setIsRfqModalOpen(false);
        fetchProcurementData();
      } catch (err: any) {
        alert(`Error during dispatch: ${err.response?.data?.error || err.message}`);
      }
    } else {
      try {
        await axios.post(`/api/procurement/rfqs/${previewRfqData.id}/dispatch`, {
          maskConfidentiality: previewMaskConfidentiality,
          customNotes: previewCustomNotes,
          includeTargetRates: previewIncludeTargetRates
        });

        alert(`🚀 RFQ ${previewRfqData.rfqNumber} successfully dispatched to invited vendors!`);
        setIsPreviewDraftModalOpen(false);
        fetchProcurementData();
      } catch (err: any) {
        alert(`Error during dispatch: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  // Create RFQ
  const handleCreateRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rfqVendorIds.length === 0) {
      alert('Please select at least 1 vendor to send this RFQ to.');
      return;
    }

    try {
      const res = await axios.post('/api/procurement/rfqs', {
        title: rfqTitle || `Material Indent for ${rfqCategory}`,
        projectNumber: rfqProjectNumber || undefined,
        category: rfqCategory,
        requiredDate: rfqRequiredDate || undefined,
        submissionDeadline: rfqSubmissionDeadline || undefined,
        deliveryLocation: rfqDeliveryLocation,
        items: rfqItems,
        vendorIds: rfqVendorIds,
        notes: rfqNotes
      });

      alert(`Vendor RFQ ${res.data.rfq.rfqNumber} successfully created in FlowERP!`);
      setIsRfqModalOpen(false);
      fetchProcurementData();
    } catch (err: any) {
      alert(`Error creating RFQ: ${err.response?.data?.error || err.message}`);
    }
  };

  // Dispatch RFQ to Vendors via Email & WhatsApp
  const handleDispatchRfq = async (rfq: VendorRfq) => {
    if (dispatchingRfqId) return;
    setDispatchingRfqId(rfq.id);

    try {
      const res = await axios.post(`/api/procurement/rfqs/${rfq.id}/dispatch`);
      alert(`🚀 RFQ ${rfq.rfqNumber} Dispatched!\n\n${res.data.message}\nVendors have received formal inquiry email on Aguatech letterhead and instant WhatsApp notifications.`);
      fetchProcurementData();
    } catch (err: any) {
      alert(`Dispatch error: ${err.response?.data?.error || err.message}`);
    } finally {
      setDispatchingRfqId(null);
    }
  };

  // Open Record Bid Modal
  const handleOpenBidModal = (rfq: VendorRfq) => {
    setSelectedRfqForBid(rfq);
    const invitedIds = (rfq.invitedVendors || []).map(v => v.id);
    const defaultVendor = invitedIds.length > 0 ? invitedIds[0] : (vendors[0]?.id || '');
    setBidVendorId(defaultVendor);

    // Compute estimated total from items
    const estTotal = (rfq.parsedItems || []).reduce((acc, it) => acc + (it.quantity * (it.targetRate || 1000)), 0);
    setBidUnitRate(rfq.parsedItems?.[0]?.targetRate || 1000);
    setBidTotalAmount(estTotal);
    setIsBidModalOpen(true);
  };

  // Submit Vendor Bid
  const handleRecordBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRfqForBid) return;

    try {
      await axios.post(`/api/procurement/rfqs/${selectedRfqForBid.id}/record-bid`, {
        vendorId: bidVendorId,
        unitRate: bidUnitRate,
        totalAmount: bidTotalAmount,
        leadTimeDays: bidLeadTimeDays,
        paymentTerms: bidPaymentTerms,
        deliveryTerms: bidDeliveryTerms,
        remarks: bidRemarks
      });

      alert('Vendor quotation successfully recorded and evaluated against RFQ!');
      setIsBidModalOpen(false);
      setSelectedRfqForBid(null);
      fetchProcurementData();
    } catch (err: any) {
      alert(`Error recording bid: ${err.response?.data?.error || err.message}`);
    }
  };

  // Convert RFQ to PO
  const handleConvertToPo = async (rfqId: string, winningVendorId?: string) => {
    if (!window.confirm('Convert this approved Vendor RFQ quotation into an official binding Purchase Order (PO)?')) {
      return;
    }

    try {
      const res = await axios.post(`/api/procurement/rfqs/${rfqId}/convert-to-po`, {
        winningVendorId
      });

      alert(`🎉 Success! Purchase Order ${res.data.order.poNumber} generated for ${res.data.order.vendor?.companyName}!\n\nGrand Total: ₹${res.data.order.grandTotal.toLocaleString('en-IN')}\nStatus: ISSUED`);
      setIsCsModalOpen(false);
      setSelectedRfqForCs(null);
      await fetchProcurementData();
      setActiveTab('orders');
    } catch (err: any) {
      alert(`Conversion error: ${err.response?.data?.error || err.message}`);
    }
  };

  // PO & GRN Handlers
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

  // Delete & Edit Handlers for Procurement Modules with Mandatory Audit Reason
  const handleDeleteRfq = (rfq: VendorRfq) => {
    setProcAuditItem({
      isOpen: true,
      itemType: 'Vendor Request for Quotation (RFQ)',
      itemNumber: rfq.rfqNumber,
      partyName: rfq.title,
      amount: `${rfq.parsedItems?.length || 0} Item(s)`,
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/procurement/rfqs/${rfq.id}`, {
          data: {
            reason: reasonText || reasonCategory,
            reasonCategory,
            reasonText,
            deletedByName: 'Procurement Head',
            deletedByRole: 'PURCHASE'
          }
        });
        alert(`RFQ ${rfq.rfqNumber} deleted and audit logged.`);
        setProcAuditItem(null);
        fetchProcurementData();
      }
    });
  };

  const handleDeletePo = (po: PurchaseOrder) => {
    setProcAuditItem({
      isOpen: true,
      itemType: 'Purchase Order (PO)',
      itemNumber: po.poNumber,
      partyName: po.vendor?.companyName,
      amount: po.grandTotal,
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/procurement/orders/${po.id}`, {
          data: {
            reason: reasonText || reasonCategory,
            reasonCategory,
            reasonText,
            deletedByName: 'Procurement Head',
            deletedByRole: 'PURCHASE'
          }
        });
        alert(`Purchase Order ${po.poNumber} deleted and audit logged.`);
        setProcAuditItem(null);
        fetchProcurementData();
      }
    });
  };

  const handleOpenEditPo = (po: PurchaseOrder) => {
    setEditingPo(po);
    setEditPoForm({
      deliveryExpectedDate: po.deliveryExpectedDate ? new Date(po.deliveryExpectedDate).toISOString().split('T')[0] : '',
      status: po.status || 'ISSUED',
      specialNotes: po.specialNotes || '',
      editReason: ''
    });
  };

  const handleSaveEditPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPo) return;
    if (!editPoForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this Purchase Order (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/procurement/orders/${editingPo.id}`, editPoForm);
      alert(`Purchase Order ${editingPo.poNumber} updated successfully.`);
      setEditingPo(null);
      fetchProcurementData();
    } catch (err: any) {
      alert(`Failed to update Purchase Order: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteGrn = (grn: GoodsReceiptNote) => {
    setProcAuditItem({
      isOpen: true,
      itemType: 'Goods Receipt Note (GRN)',
      itemNumber: grn.grnNumber,
      partyName: grn.vendor?.companyName,
      amount: grn.purchaseOrder?.poNumber || 'Inward Gate DC',
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/procurement/grns/${grn.id}`, {
          data: {
            reason: reasonText || reasonCategory,
            reasonCategory,
            reasonText,
            deletedByName: 'Stores & Inward Manager',
            deletedByRole: 'STORES'
          }
        });
        alert(`Goods Receipt Note ${grn.grnNumber} deleted and audit logged.`);
        setProcAuditItem(null);
        fetchProcurementData();
      }
    });
  };

  const handleDeleteBill = (bill: VendorBill) => {
    setProcAuditItem({
      isOpen: true,
      itemType: 'Vendor Bill / Supplier Invoice',
      itemNumber: bill.billNumber,
      partyName: bill.vendor?.companyName,
      amount: bill.grandTotal,
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/procurement/bills/${bill.id}`, {
          data: {
            reason: reasonText || reasonCategory,
            reasonCategory,
            reasonText,
            deletedByName: 'Accounts & Finance',
            deletedByRole: 'FINANCE'
          }
        });
        alert(`Vendor Bill ${bill.billNumber} deleted and audit logged.`);
        setProcAuditItem(null);
        fetchProcurementData();
      }
    });
  };

  const handleOpenEditBill = (bill: VendorBill) => {
    setEditingBill(bill);
    setEditBillForm({
      paymentStatus: bill.paymentStatus || 'UNPAID',
      remarks: (bill as any).remarks || '',
      editReason: ''
    });
  };

  const handleSaveEditBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBill) return;
    if (!editBillForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this Vendor Bill (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/procurement/bills/${editingBill.id}`, editBillForm);
      alert(`Vendor Bill ${editingBill.billNumber} updated successfully.`);
      setEditingBill(null);
      fetchProcurementData();
    } catch (err: any) {
      alert(`Failed to update Vendor Bill: ${err.response?.data?.error || err.message}`);
    }
  };

  const subTotal = poItems.reduce((acc, it) => acc + (Number(it.quantity) * Number(it.unitRate)), 0);
  const tax = subTotal * 0.18;
  const total = subTotal + tax;

  // Filtered lists for live search across procurement tables
  const filteredRfqs = rfqs.filter((r) => {
    if (!procurementSearchTerm.trim()) return true;
    const term = procurementSearchTerm.toLowerCase();
    const itemsMatch = r.parsedItems?.some(it => it.description?.toLowerCase().includes(term) || it.itemCode?.toLowerCase().includes(term)) ||
      r.itemsJson?.toLowerCase().includes(term);
    return (
      r.rfqNumber?.toLowerCase().includes(term) ||
      r.title?.toLowerCase().includes(term) ||
      r.projectNumber?.toLowerCase().includes(term) ||
      r.category?.toLowerCase().includes(term) ||
      r.deliveryLocation?.toLowerCase().includes(term) ||
      r.status?.toLowerCase().includes(term) ||
      itemsMatch
    );
  });

  const filteredOrders = orders.filter((o) => {
    if (!procurementSearchTerm.trim()) return true;
    const term = procurementSearchTerm.toLowerCase();
    const itemsMatch = o.items?.some(it => it.description?.toLowerCase().includes(term) || it.itemCode?.toLowerCase().includes(term));
    return (
      o.poNumber?.toLowerCase().includes(term) ||
      o.vendor?.companyName?.toLowerCase().includes(term) ||
      o.paymentTerms?.toLowerCase().includes(term) ||
      o.deliveryTerms?.toLowerCase().includes(term) ||
      o.status?.toLowerCase().includes(term) ||
      itemsMatch
    );
  });

  const filteredGrns = grns.filter((g) => {
    if (!procurementSearchTerm.trim()) return true;
    const term = procurementSearchTerm.toLowerCase();
    return (
      g.grnNumber?.toLowerCase().includes(term) ||
      g.purchaseOrder?.poNumber?.toLowerCase().includes(term) ||
      g.vendor?.companyName?.toLowerCase().includes(term) ||
      g.vendorDcNumber?.toLowerCase().includes(term) ||
      g.vendorInvoiceRef?.toLowerCase().includes(term) ||
      g.vehicleNumber?.toLowerCase().includes(term) ||
      g.inspectionStatus?.toLowerCase().includes(term)
    );
  });

  const filteredBills = bills.filter((b) => {
    if (!procurementSearchTerm.trim()) return true;
    const term = procurementSearchTerm.toLowerCase();
    return (
      b.billNumber?.toLowerCase().includes(term) ||
      b.purchaseOrder?.poNumber?.toLowerCase().includes(term) ||
      b.vendor?.companyName?.toLowerCase().includes(term) ||
      b.vendorBillRef?.toLowerCase().includes(term) ||
      b.paymentStatus?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Procurement & Supply Chain Hub (P2P)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              Direct Vendor RFQ & 3-Way Match
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Create material inquiries for raw materials and spares, dispatch to vendors via Email/WhatsApp, evaluate quotes, and convert to Purchase Orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setActiveTab('rfqs')}
              className={`px-3 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'rfqs' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>RFQs & Vendor Inquiries ({rfqs.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'orders' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Purchase Orders ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('grns')}
              className={`px-3 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'grns' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Goods Receipt (GRN) ({grns.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bills')}
              className={`px-3 py-2 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'bills' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>3-Way Match Bills ({bills.length})</span>
            </button>
          </div>

          <button
            onClick={() => setIsRfqModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Vendor RFQ Inquiry</span>
          </button>
        </div>
      </div>

      {/* 1. RFQS & VENDOR INQUIRIES TAB */}
      {activeTab === 'rfqs' && (
        <div className="space-y-6">
          {/* Quick Stats Banner */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Total RFQ Inquiries</span>
                <Send className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-white">{rfqs.length}</div>
              <div className="text-[11px] text-slate-400 mt-1">Raw materials, hydraulics & spares</div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Dispatched to Vendors</span>
                <Clock className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-cyan-400">
                {rfqs.filter(r => r.status === 'DISPATCHED').length}
              </div>
              <div className="text-[11px] text-cyan-500/80 mt-1">Awaiting vendor quotes</div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Bids Received (Under CS)</span>
                <Award className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {rfqs.filter(r => r.status === 'BIDS_RECEIVED').length}
              </div>
              <div className="text-[11px] text-emerald-500/80 mt-1">Ready for PO conversion</div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Converted to PO</span>
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-blue-400">
                {rfqs.filter(r => r.status === 'PO_CONVERTED').length}
              </div>
              <div className="text-[11px] text-blue-500/80 mt-1">Binding POs issued</div>
            </div>
          </div>

          {/* RFQs Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-amber-400" />
                  <span>Vendor RFQs & Inbound Quotations Hub</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Direct inquiry dispatcher — automatically formats inquiries, sends Email & WhatsApp to multiple suppliers, compares quotes, and converts winning bid to PO.
                </p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search RFQ no, category, items..."
                    value={procurementSearchTerm}
                    onChange={(e) => setProcurementSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                  {procurementSearchTerm && (
                    <button onClick={() => setProcurementSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                  {procurementSearchTerm ? `${filteredRfqs.length} of ${rfqs.length}` : `${rfqs.length} RFQs`}
                </span>
                <button
                  onClick={() => setIsRfqModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-1 shadow shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ New RFQ</span>
                </button>
              </div>
            </div>

            <div className="table-scrollbar overflow-x-auto pb-2">
              <table className="w-full text-left text-xs min-w-[1330px] border-collapse table-fixed">
                <colgroup>
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '240px' }} />
                  <col style={{ width: '180px' }} />
                  <col style={{ width: '200px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '140px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4 w-36">RFQ Ref</th>
                    <th className="py-3 px-4 w-60">Requirement & Category</th>
                    <th className="py-3 px-4 w-44">Project Reference</th>
                    <th className="py-3 px-4 min-w-[200px]">Required Items</th>
                    <th className="py-3 px-4 w-28">Target Date</th>
                    <th className="py-3 px-4 w-40">Invited Vendors</th>
                    <th className="py-3 px-4 w-44">Status & Bids</th>
                    <th className="py-3 px-4 text-right w-36">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredRfqs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No RFQs found matching "{procurementSearchTerm}".
                        <button onClick={() => setProcurementSearchTerm('')} className="ml-2 text-amber-400 hover:underline font-semibold">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : filteredRfqs.map((rfq) => {
                    const bidsCount = rfq.parsedBids?.length || 0;
                    const winningBid = rfq.parsedBids?.find(b => b.isWinning || b.vendorId === rfq.winningVendorId);

                    return (
                      <tr key={rfq.id} className="hover:bg-slate-850/40">
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                          {rfq.rfqNumber}
                          <div className="text-[10px] text-slate-400">
                            {new Date(rfq.createdAt).toLocaleDateString()}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white text-xs">{rfq.title}</div>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-amber-300 border border-amber-500/20">
                            {rfq.category}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {rfq.projectNumber ? (
                            <span className="font-mono text-cyan-400 font-semibold bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/30">
                              {rfq.projectNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Plant Buffer Stock</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-slate-200 font-medium">
                            {rfq.parsedItems?.[0]?.description || 'Industrial Bill of Materials'}
                          </div>
                          {(rfq.parsedItems?.length || 0) > 1 && (
                            <div className="text-[11px] text-slate-400">
                              + {(rfq.parsedItems?.length || 0) - 1} more items
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-300">
                          {rfq.requiredDate ? new Date(rfq.requiredDate).toLocaleDateString() : 'Immediate'}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {(rfq.invitedVendors || []).map((v) => (
                              <span
                                key={v.id}
                                className="px-2 py-0.5 rounded text-[10px] bg-slate-800 border border-slate-700 text-slate-300"
                                title={`${v.contactPerson || v.companyName} (${v.phone})`}
                              >
                                {v.companyName.split(' ')[0]}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-block ${
                              rfq.status === 'PO_CONVERTED'
                                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                : rfq.status === 'BIDS_RECEIVED'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : rfq.status === 'DISPATCHED'
                                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                                : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                            }`}>
                              {rfq.status === 'PO_CONVERTED' ? `PO: ${rfq.convertedPoNo || 'ISSUED'}` : rfq.status}
                            </span>

                            {bidsCount > 0 && (
                              <div className="text-[11px] text-emerald-400 font-mono font-semibold">
                                {bidsCount} Bid{bidsCount > 1 ? 's' : ''} Received
                                {winningBid && ` (L1: ₹${winningBid.totalAmount?.toLocaleString('en-IN')})`}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenRfqDraftPreview(rfq)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold text-[11px] border border-sky-500/20 flex items-center gap-1"
                              title="Preview Official RFQ Draft (Email & WhatsApp format with confidentiality guard)"
                            >
                              <Eye className="w-3 h-3 text-sky-400" />
                              <span>View Draft</span>
                            </button>

                            {rfq.status === 'DRAFT' && (
                              <button
                                onClick={() => handleDispatchRfq(rfq)}
                                disabled={dispatchingRfqId === rfq.id}
                                className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow"
                              >
                                <Send className="w-3 h-3" />
                                <span>{dispatchingRfqId === rfq.id ? 'Sending...' : 'Dispatch RFQ'}</span>
                              </button>
                            )}

                            {rfq.status !== 'PO_CONVERTED' && (
                              <button
                                onClick={() => handleOpenBidModal(rfq)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-[11px] border border-amber-500/20 flex items-center gap-1"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Record Quote</span>
                              </button>
                            )}

                            {bidsCount > 0 && (
                              <button
                                onClick={() => {
                                  setSelectedRfqForCs(rfq);
                                  setIsCsModalOpen(true);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow"
                              >
                                <Award className="w-3 h-3" />
                                <span>Compare Quotes (CS)</span>
                              </button>
                            )}

                            {rfq.status === 'PO_CONVERTED' && (
                              <span className="text-blue-400 font-bold text-[11px] flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>PO Active</span>
                              </span>
                            )}

                            <button
                              onClick={() => handleDeleteRfq(rfq)}
                              title="Delete / Void RFQ (with audit log)"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 shrink-0 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* 2. PURCHASE ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Vendor Purchase Orders (PO)</h3>
              <p className="text-xs text-slate-400">Official binding purchase orders generated from evaluated RFQs and direct indents</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search PO no, vendor, items..."
                  value={procurementSearchTerm}
                  onChange={(e) => setProcurementSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {procurementSearchTerm && (
                  <button onClick={() => setProcurementSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {procurementSearchTerm ? `${filteredOrders.length} of ${orders.length}` : `${orders.length} Orders`}
              </span>
              <button
                onClick={() => setIsPoModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Direct PO</span>
              </button>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto pb-2">
            <table className="w-full text-left text-xs min-w-[1220px] border-collapse table-fixed">
              <colgroup>
                <col style={{ width: '140px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '140px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">PO Number</th>
                  <th className="py-3 px-4">PO Date</th>
                  <th className="py-3 px-4">Supplier / Vendor</th>
                  <th className="py-3 px-4">Items Summary</th>
                  <th className="py-3 px-4 text-right">Total Amount (₹)</th>
                  <th className="py-3 px-4">RFQ Ref</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Inward Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No purchase orders found matching "{procurementSearchTerm}".
                      <button onClick={() => setProcurementSearchTerm('')} className="ml-2 text-cyan-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((po) => (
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
                      <td className="py-3.5 px-4 font-mono text-amber-400">
                        {po.rfqNumber || <span className="text-slate-500">Direct</span>}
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
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedPrintPo(po)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-[11px] border border-cyan-500/20 inline-flex items-center gap-1 shadow transition-colors"
                            title="Print Official Purchase Order"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print PO</span>
                          </button>

                          {po.status !== 'COMPLETED' ? (
                            <button
                              onClick={() => {
                                setSelectedPoForGrn(po);
                                setIsGrnModalOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] inline-flex items-center gap-1 shadow transition-colors"
                            >
                              <FileCheck className="w-3.5 h-3.5" />
                              <span>Receive (GRN)</span>
                            </button>
                          ) : (
                            <span className="text-emerald-400 font-bold text-[11px] inline-flex items-center gap-1 px-2 py-1 bg-emerald-500/10 rounded border border-emerald-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Received</span>
                            </span>
                          )}

                          <button
                            onClick={() => handleOpenEditPo(po)}
                            title="Edit Purchase Order"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeletePo(po)}
                            title="Delete / Void PO (with audit log)"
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
      )}

      {/* 3. GOODS RECEIPT NOTES (GRN / MRN) TAB */}
      {activeTab === 'grns' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <span>Goods Receipt Notes (GRN / MRN) & Inward Inspection</span>
              </h3>
              <p className="text-xs text-slate-400">Stores gate inward records with material test certificate verification and physical thickness checks</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search GRN no, PO, supplier, vehicle..."
                  value={procurementSearchTerm}
                  onChange={(e) => setProcurementSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                {procurementSearchTerm && (
                  <button onClick={() => setProcurementSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {procurementSearchTerm ? `${filteredGrns.length} of ${grns.length}` : `${grns.length} GRNs`}
              </span>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto pb-2">
            <table className="w-full text-left text-xs min-w-[1260px] border-collapse table-fixed">
              <colgroup>
                <col style={{ width: '140px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '120px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">GRN Number</th>
                  <th className="py-3 px-4">Receipt Date</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">PO Reference</th>
                  <th className="py-3 px-4">Supplier DC / Challan</th>
                  <th className="py-3 px-4">Vehicle No.</th>
                  <th className="py-3 px-4">Quality Inspector</th>
                  <th className="py-3 px-4 text-center">QC Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredGrns.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No GRN records found matching "{procurementSearchTerm}".
                      <button onClick={() => setProcurementSearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredGrns.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-850/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{g.grnNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(g.receiptDate).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 font-bold text-white">{g.vendor?.companyName}</td>
                      <td className="py-3.5 px-4 font-mono text-cyan-400">{g.purchaseOrder?.poNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{g.vendorDcNumber || 'N/A'}</td>
                      <td className="py-3.5 px-4 font-mono text-cyan-300">{g.vehicleNumber || 'MH-12-XX-0000'}</td>
                      <td className="py-3.5 px-4 text-slate-300">{g.inspectedBy}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {g.inspectionStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedPrintGrn(g)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold text-[11px] border border-emerald-500/20 inline-flex items-center gap-1 shadow transition-colors"
                            title="Print Inward Goods Receipt Note Slip"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print GRN</span>
                          </button>
                          <button
                            onClick={() => handleDeleteGrn(g)}
                            title="Delete / Void GRN (with audit log)"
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
      )}

      {/* 4. VENDOR BILLS (INWARD INVOICES) & 3-WAY MATCH */}
      {activeTab === 'bills' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-purple-400" />
                <span>Vendor Bills & 3-Way Matching (PO &harr; GRN &harr; Inward Bill)</span>
              </h3>
              <p className="text-xs text-slate-400">Verifies that supplier invoice matches purchase order rate and gate quantity received before payment</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search bill no, invoice ref, supplier..."
                  value={procurementSearchTerm}
                  onChange={(e) => setProcurementSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
                {procurementSearchTerm && (
                  <button onClick={() => setProcurementSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {procurementSearchTerm ? `${filteredBills.length} of ${bills.length}` : `${bills.length} Inward Bills`}
              </span>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto pb-2">
            <table className="w-full text-left text-xs min-w-[1220px] border-collapse table-fixed">
              <colgroup>
                <col style={{ width: '140px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '100px' }} />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                  <th className="py-3 px-4">Bill Number</th>
                  <th className="py-3 px-4">Bill Date</th>
                  <th className="py-3 px-4">Supplier Invoice Ref</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4 text-right">Taxable Value</th>
                  <th className="py-3 px-4 text-right">GST (18%)</th>
                  <th className="py-3 px-4 text-right">Grand Total (₹)</th>
                  <th className="py-3 px-4 text-center">3-Way Match</th>
                  <th className="py-3 px-4 text-right">Payment Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredBills.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      No vendor bills found matching "{procurementSearchTerm}".
                      <button onClick={() => setProcurementSearchTerm('')} className="ml-2 text-purple-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredBills.map((b) => (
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
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditBill(b)}
                            title="Edit Vendor Bill"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteBill(b)}
                            title="Delete / Void Vendor Bill (with audit log)"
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
      )}

      {/* CREATE NEW VENDOR RFQ MODAL */}
      {isRfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-amber-400" />
                  <span>Create Vendor Request for Quotation (RFQ) / Material Indent</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Select required raw materials or spares, attach project reference, and pick vendors to automatically dispatch inquiry via Email & WhatsApp.
                </p>
              </div>
              <button onClick={() => setIsRfqModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRfq} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="text-slate-400 font-semibold block mb-1">Inquiry / RFQ Title *</label>
                  <input
                    type="text"
                    required
                    value={rfqTitle}
                    onChange={(e) => setRfqTitle(e.target.value)}
                    placeholder="e.g. Mild Steel Plates & Honed Tubes for Stacker Project"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Procurement Category</label>
                  <select
                    value={rfqCategory}
                    onChange={(e: any) => setRfqCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="RAW_MATERIAL">Raw Material (Steel / Profiles)</option>
                    <option value="HYDRAULICS">Hydraulics (Powerpacks / Valves)</option>
                    <option value="ELECTRICAL">Electrical & Automation</option>
                    <option value="SPARES">Machine Spare Parts & Wheels</option>
                    <option value="FASTENERS">Hardware & Fasteners</option>
                    <option value="JOBWORK">Outsourced Jobwork (Laser / Machining)</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-400 font-semibold block">Link to Active Project (Internal Tracking Only)</label>
                    <span className="text-[10px] text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 font-medium">
                      <Lock className="w-2.5 h-2.5" />
                      <span>Confidential (Hidden from Vendors)</span>
                    </span>
                  </div>
                  <SearchableSelect
                    value={rfqProjectNumber}
                    allowClear
                    clearLabel="General Buffer Plant Stock (Wagholi)"
                    accentColor="emerald"
                    placeholder="General Buffer Plant Stock (Wagholi) — Search Project..."
                    searchPlaceholder="Search project no., customer, equipment..."
                    options={projects.map((p): SearchableOption => ({
                      value: `${p.projectNumber} - ${p.customerName}`,
                      code: p.projectNumber,
                      label: p.customerName,
                      sublabel: p.equipmentModel || p.equipmentName || 'Active Project',
                      badge: p.status || 'ACTIVE',
                      badgeColor: 'emerald',
                      keywords: [p.projectNumber, p.customerName, p.equipmentModel, p.equipmentName].filter(Boolean).join(' ')
                    }))}
                    onChange={(val) => setRfqProjectNumber(val)}
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Customer identity & project commercial details are strictly confidential. Dispatched RFQs only receive Aguatech technical specifications.
                  </p>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Quotation Submission Deadline</label>
                  <input
                    type="date"
                    value={rfqSubmissionDeadline}
                    onChange={(e) => setRfqSubmissionDeadline(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Target Delivery On-Site</label>
                  <input
                    type="date"
                    value={rfqRequiredDate}
                    onChange={(e) => setRfqRequiredDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              {/* Items Section */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-amber-400" />
                      <span>Inquiry Line Items / Bill of Materials ({rfqItems.length} items):</span>
                    </span>
                    <span className="text-[10px] text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded-full font-mono">
                      No Line Limit
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenQuickItemModal(-1)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold text-xs flex items-center gap-1 shadow-sm transition-colors"
                      title="Quick create a new Item/Spare Master without leaving this screen"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      <span>+ Quick Create Item Master</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddRfqItem}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-1 shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Line Item</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {rfqItems.map((it, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-slate-700/50">
                        <span className="font-bold text-amber-400 font-mono">Line Item #{idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400 text-[10px]">Select from Master:</span>
                          <SearchableSelect
                            actionMode
                            size="sm"
                            accentColor="amber"
                            className="w-72 sm:w-80"
                            placeholder="Search Item Master / Spares Catalog..."
                            searchPlaceholder="Search part code, item name, raw material..."
                            options={[
                              ...spares.map((s): SearchableOption => ({
                                value: s.partCode,
                                code: s.partCode,
                                label: s.name,
                                sublabel: s.compatibleMachines || 'Spare Part',
                                badge: 'SPARE',
                                badgeColor: 'purple',
                                meta: `Stock: ${s.stockQuantity ?? 0}`,
                                keywords: [s.partCode, s.name, s.compatibleMachines].filter(Boolean).join(' ')
                              })),
                              ...inventoryItems.map((i): SearchableOption => ({
                                value: i.itemCode,
                                code: i.itemCode,
                                label: i.name,
                                sublabel: [i.category, i.unit].filter(Boolean).join(' • '),
                                badge: 'INVENTORY',
                                badgeColor: 'cyan',
                                meta: `Stock: ${i.stockQuantity ?? 0} ${i.unit || ''}`,
                                keywords: [i.itemCode, i.name, i.category, i.unit].filter(Boolean).join(' ')
                              }))
                            ]}
                            onChange={(code) => {
                              if (code) handleSelectItemMasterForLine(idx, code);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleOpenQuickItemModal(idx)}
                            className="px-1.5 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-0.5"
                            title="Create new Master for this line"
                          >
                            <Plus className="w-2.5 h-2.5" />
                            <span>New Master</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-12 md:col-span-3">
                          <label className="text-[11px] text-slate-400 block mb-1">Item Code / Part No. *</label>
                          <input
                            type="text"
                            required
                            value={it.itemCode}
                            onChange={(e) => handleRfqItemChange(idx, 'itemCode', e.target.value)}
                            placeholder="e.g. RAW-MS-PLT-16"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                          />
                        </div>

                        <div className="col-span-12 md:col-span-4">
                          <label className="text-[11px] text-slate-400 block mb-1">Description & Specifications *</label>
                          <input
                            type="text"
                            required
                            value={it.description}
                            onChange={(e) => handleRfqItemChange(idx, 'description', e.target.value)}
                            placeholder="e.g. IS 2062 Grade E250 Mild Steel Plates"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                          />
                        </div>

                        <div className="col-span-4 md:col-span-2">
                          <label className="text-[11px] text-slate-400 block mb-1">Qty & UOM</label>
                          <div className="flex gap-1">
                            <input
                              type="number"
                              required
                              step="any"
                              value={it.quantity}
                              onChange={(e) => handleRfqItemChange(idx, 'quantity', Number(e.target.value))}
                              className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                            />
                            <input
                              type="text"
                              value={it.unit}
                              onChange={(e) => handleRfqItemChange(idx, 'unit', e.target.value)}
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-white text-xs"
                            />
                          </div>
                        </div>

                        <div className="col-span-4 md:col-span-2">
                          <label className="text-[11px] text-slate-400 block mb-1">Target Rate / Make</label>
                          <input
                            type="text"
                            value={it.preferredMake || ''}
                            onChange={(e) => handleRfqItemChange(idx, 'preferredMake', e.target.value)}
                            placeholder="e.g. SAIL/Jindal"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                          />
                        </div>

                        <div className="col-span-4 md:col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveRfqItem(idx)}
                            disabled={rfqItems.length <= 1}
                            className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400 disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Remove Line Item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {it.specs && (
                        <div className="text-[11px] text-slate-400 bg-slate-900/60 px-2 py-1 rounded font-mono truncate">
                          <span className="text-slate-400 font-sans">Specs:</span> {it.specs}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Items Summary Footer */}
                <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs">
                  <div className="text-slate-400">
                    Total Inquiry Scope: <strong className="text-white">{rfqItems.length} Line Item(s)</strong>
                  </div>
                  <div className="font-mono text-amber-400 font-bold">
                    Est. Benchmark Value: ₹{rfqItems.reduce((acc, it) => acc + ((it.quantity || 0) * (it.targetRate || 0)), 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Vendors Multi-Selection */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Select Target Vendors / Suppliers to Receive Inquiry:</span>
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Inquiry will be delivered via Email & WhatsApp to the checked vendors.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-amber-400 font-bold">
                    {rfqVendorIds.length} Selected
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                  {vendors.map((v) => {
                    const isSelected = rfqVendorIds.includes(v.id);
                    return (
                      <label
                        key={v.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-amber-950/20 border-amber-500/50 text-white'
                            : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleVendorSelect(v.id)}
                          className="mt-0.5 rounded border-slate-700 text-amber-500 focus:ring-amber-400"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="font-bold flex items-center justify-between">
                            <span className="truncate">{v.companyName}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 border border-slate-700">
                              {v.category}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span>{v.contactPerson}</span>
                            <span>&bull;</span>
                            <span className="font-mono">{v.phone}</span>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Special Procurement Instructions / QC Criteria</label>
                <textarea
                  rows={2}
                  value={rfqNotes}
                  onChange={(e) => setRfqNotes(e.target.value)}
                  placeholder="e.g. Mill test certificate (MTC) required with chemical composition and ultrasonic test report. Quote must be inclusive of freight up to Wagholi works."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handlePreviewCurrentForm}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-xs flex items-center gap-1.5 border border-sky-500/30 shadow transition-colors"
                  title="Inspect exact Letterhead Email & WhatsApp drafts before submitting"
                >
                  <Eye className="w-4 h-4 text-sky-400" />
                  <span>Preview Official Draft Before Dispatch</span>
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsRfqModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs shadow-lg shadow-amber-600/20 flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    <span>Create Vendor RFQ</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD VENDOR BID / QUOTATION RESPONSE MODAL */}
      {isBidModalOpen && selectedRfqForBid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-amber-400" />
                  <span>Record Received Vendor Quotation</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Against {selectedRfqForBid.rfqNumber} ({selectedRfqForBid.title})
                </p>
              </div>
              <button onClick={() => setIsBidModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordBid} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Quoting Vendor *</label>
                <SearchableSelect
                  value={bidVendorId}
                  accentColor="amber"
                  placeholder="Search & Select Quoting Vendor..."
                  searchPlaceholder="Search vendor name, contact, GSTIN, category..."
                  options={vendors.map((v): SearchableOption => ({
                    value: v.id,
                    label: v.companyName,
                    sublabel: [v.contactPerson, v.phone, v.category].filter(Boolean).join(' • '),
                    badge: v.category || 'VENDOR',
                    badgeColor: 'amber',
                    meta: v.gstin || undefined,
                    keywords: [v.companyName, v.contactPerson, v.phone, v.email, v.gstin, v.category].filter(Boolean).join(' ')
                  }))}
                  onChange={(val) => setBidVendorId(val)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Quoted Unit Rate (₹) *</label>
                  <input
                    type="number"
                    required
                    value={bidUnitRate}
                    onChange={(e) => {
                      const r = Number(e.target.value);
                      setBidUnitRate(r);
                      const q = selectedRfqForBid.parsedItems?.[0]?.quantity || 1;
                      setBidTotalAmount(r * q);
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Total Quoted Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={bidTotalAmount}
                    onChange={(e) => setBidTotalAmount(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono font-bold text-emerald-400"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Delivery Lead Time (Days)</label>
                  <input
                    type="number"
                    value={bidLeadTimeDays}
                    onChange={(e) => setBidLeadTimeDays(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={bidPaymentTerms}
                    onChange={(e) => setBidPaymentTerms(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Delivery Terms</label>
                <input
                  type="text"
                  value={bidDeliveryTerms}
                  onChange={(e) => setBidDeliveryTerms(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Vendor Remarks & Reference</label>
                <textarea
                  rows={2}
                  value={bidRemarks}
                  onChange={(e) => setBidRemarks(e.target.value)}
                  placeholder="e.g. Quoted as per their email ref JINDAL/QT/4412 dated today."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBidModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-600/20"
                >
                  Save Vendor Quotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPARATIVE STATEMENT (CS) & ONE-CLICK PO CONVERTER MODAL */}
      {isCsModalOpen && selectedRfqForCs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-5xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-400" />
                    <span>Vendor Bid Comparison Statement (CS)</span>
                  </h3>
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    {selectedRfqForCs.rfqNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Side-by-side commercial & technical analysis of all quotations received for {selectedRfqForCs.title}
                </p>
              </div>
              <button onClick={() => setIsCsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scope Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block">Project / Destination:</span>
                <span className="font-bold text-white">
                  {selectedRfqForCs.projectNumber || 'Aguatech Wagholi Plant'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Total Line Items:</span>
                <span className="font-bold text-cyan-400">
                  {selectedRfqForCs.parsedItems?.length || 1} Item(s)
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Total Quotes Received:</span>
                <span className="font-bold text-emerald-400">
                  {selectedRfqForCs.parsedBids?.length || 0} Vendors Quoted
                </span>
              </div>
            </div>

            {/* Comparison Matrix Table */}
            <div className="table-scrollbar overflow-x-auto pb-2">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-3 px-4">Vendor / Supplier</th>
                    <th className="py-3 px-4">Quoted Rate (₹)</th>
                    <th className="py-3 px-4">Total Amount (₹)</th>
                    <th className="py-3 px-4">Lead Time</th>
                    <th className="py-3 px-4">Payment & Delivery Terms</th>
                    <th className="py-3 px-4">Commercial Rank</th>
                    <th className="py-3 px-4 text-right">Award Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {selectedRfqForCs.parsedBids && selectedRfqForCs.parsedBids.length > 0 ? (
                    (() => {
                      // Sort by totalAmount ascending to find L1
                      const sortedBids = [...selectedRfqForCs.parsedBids].sort((a, b) => (a.totalAmount || 0) - (b.totalAmount || 0));
                      const l1Amount = sortedBids[0]?.totalAmount;

                      return sortedBids.map((bid, rankIdx) => {
                        const isL1 = bid.totalAmount === l1Amount;

                        return (
                          <tr
                            key={bid.vendorId}
                            className={`hover:bg-slate-850/40 ${
                              isL1 ? 'bg-emerald-950/20 border-l-2 border-emerald-500' : ''
                            }`}
                          >
                            <td className="py-4 px-4">
                              <div className="font-bold text-white text-xs">{bid.vendorName}</div>
                              <div className="text-[11px] text-slate-400">{bid.vendorPhone}</div>
                              {bid.remarks && (
                                <div className="text-[10px] text-slate-400 italic mt-0.5">&ldquo;{bid.remarks}&rdquo;</div>
                              )}
                            </td>

                            <td className="py-4 px-4 font-mono font-semibold text-slate-200">
                              ₹{bid.unitRate?.toLocaleString('en-IN')}
                            </td>

                            <td className="py-4 px-4 font-mono font-bold text-base text-emerald-400">
                              ₹{bid.totalAmount?.toLocaleString('en-IN')}
                            </td>

                            <td className="py-4 px-4 font-mono text-cyan-300">
                              {bid.leadTimeDays} Days
                            </td>

                            <td className="py-4 px-4 text-slate-300">
                              <div>{bid.paymentTerms}</div>
                              <div className="text-[10px] text-slate-400">{bid.deliveryTerms}</div>
                            </td>

                            <td className="py-4 px-4">
                              {isL1 ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 w-fit">
                                  <Award className="w-3.5 h-3.5" />
                                  <span>L1 (Lowest Bid)</span>
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                                  L{rankIdx + 1} (+₹{((bid.totalAmount || 0) - (l1Amount || 0)).toLocaleString('en-IN')})
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-4 text-right">
                              <button
                                onClick={() => handleConvertToPo(selectedRfqForCs.id, bid.vendorId)}
                                className={`px-3 py-1.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 shadow ${
                                  isL1
                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-600/30'
                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                                }`}
                              >
                                <span>Convert to PO</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    })()
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No vendor bids recorded yet. Click &ldquo;Record Quote&rdquo; to log quotations received from suppliers.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-800">
              <button
                onClick={() => setIsCsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
              >
                Close Statement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE DIRECT PURCHASE ORDER MODAL */}
      {isPoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-cyan-400" />
                  <span>Issue Direct Vendor Purchase Order (PO)</span>
                </h3>
                <p className="text-xs text-slate-400">Issue direct PO to pre-approved supplier without going through RFQ bidding</p>
              </div>
              <button onClick={() => setIsPoModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePo} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Approved Vendor / Supplier *</label>
                  <SearchableSelect
                    value={poVendorId}
                    accentColor="blue"
                    placeholder="Search & Select Approved Vendor..."
                    searchPlaceholder="Search vendor name, contact, GSTIN, category..."
                    options={vendors.map((v): SearchableOption => ({
                      value: v.id,
                      label: v.companyName,
                      sublabel: [v.contactPerson, v.phone, v.category].filter(Boolean).join(' • '),
                      badge: v.category || 'SUPPLIER',
                      badgeColor: 'blue',
                      meta: v.gstin || undefined,
                      keywords: [v.companyName, v.contactPerson, v.phone, v.email, v.gstin, v.category].filter(Boolean).join(' ')
                    }))}
                    onChange={(val) => setPoVendorId(val)}
                  />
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

      {/* PRINTABLE PURCHASE ORDER (PO) MODAL */}
      {selectedPrintPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto text-slate-200">
            {/* Action Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-700 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Purchase Order: {selectedPrintPo.poNumber}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  {selectedPrintPo.status}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('po-printable-document', `Purchase_Order_${selectedPrintPo.poNumber}`)}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / Save PDF</span>
                </button>
                {selectedPrintPo.vendor?.phone && (
                  <button
                    type="button"
                    onClick={() => {
                      const text = encodeURIComponent(
                        `*PURCHASE ORDER: ${selectedPrintPo.poNumber}*\n` +
                        `From: Aguatech Engineers Pvt. Ltd., Wagholi, Pune\n` +
                        `To: ${selectedPrintPo.vendor?.companyName}\n` +
                        `Date: ${new Date(selectedPrintPo.poDate).toLocaleDateString()}\n` +
                        `Total Amount: ₹${selectedPrintPo.grandTotal.toLocaleString('en-IN')}\n` +
                        `Delivery Due: ${selectedPrintPo.deliveryExpectedDate ? new Date(selectedPrintPo.deliveryExpectedDate).toLocaleDateString() : 'As per schedule'}\n` +
                        `Please dispatch material along with MTC to Aguatech Wagholi plant.`
                      );
                      const phone = selectedPrintPo.vendor?.phone?.replace(/\D/g, '') || '';
                      window.open(`https://wa.me/${phone.startsWith('91') ? phone : '91' + phone}?text=${text}`, '_blank');
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp PO</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPrintPo(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Document Sheet - Clean Official A4 White Paper Design */}
            <div id="po-printable-document" className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 text-xs print-document-sheet shadow-sm">
              {/* Header Letterhead */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900">
                <div className="flex items-center gap-4">
                  <AeplLogo size="lg" />
                  <div>
                    <div className="text-xl font-black text-slate-900 tracking-wider flex items-center gap-2">
                      <span className="text-blue-700">AGUATECH</span> ENGINEERS PVT. LTD.
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      Gat No. 124, Wagholi Industrial Belt, Nagar Road, Pune - 412207, Maharashtra, India
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      GSTIN: 27AAWCA1592J1Z2 | PAN: AAWCA1592J | CIN: U29100PN2021PTC206352
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Email: purchase@aguatech.in | Phone: +91-7030914656 / +91-7030914657
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold uppercase tracking-wider text-blue-900 border border-blue-400 px-3 py-1 rounded bg-blue-50 inline-block font-mono">
                    PURCHASE ORDER
                  </div>
                  <div className="mt-2 text-xs">
                    <span className="text-slate-600 font-semibold">PO No:</span> <strong className="text-slate-900 font-mono">{selectedPrintPo.poNumber}</strong>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-600 font-semibold">PO Date:</span> <span className="font-mono text-slate-900">{new Date(selectedPrintPo.poDate).toLocaleDateString('en-GB')}</span>
                  </div>
                  {selectedPrintPo.rfqNumber && (
                    <div className="text-[11px]">
                      <span className="text-slate-600 font-semibold">RFQ Ref:</span> <span className="font-mono text-amber-800">{selectedPrintPo.rfqNumber}</span>
                    </div>
                  )}
                  {selectedPrintPo.deliveryExpectedDate && (
                    <div className="text-[11px]">
                      <span className="text-slate-600 font-semibold">Delivery Target:</span> <span className="font-mono text-emerald-800 font-bold">{new Date(selectedPrintPo.deliveryExpectedDate).toLocaleDateString('en-GB')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Vendor & Delivery Plant Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-300">
                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-600">SUPPLIER / VENDOR DETAILS:</div>
                  <div className="text-sm font-bold text-slate-900">{selectedPrintPo.vendor?.companyName}</div>
                  {selectedPrintPo.vendor?.contactPerson && (
                    <div className="text-slate-700">Attn: {selectedPrintPo.vendor.contactPerson}</div>
                  )}
                  <div className="text-slate-600">{selectedPrintPo.vendor?.address || 'Industrial Area, Pune'}</div>
                  <div className="text-slate-800 font-mono">Phone: {selectedPrintPo.vendor?.phone || 'N/A'}</div>
                  <div className="text-slate-800 font-mono font-bold">GSTIN: {selectedPrintPo.vendor?.gstin || '27XXXXX0000X1Z5'}</div>
                </div>

                <div className="space-y-1 md:border-l md:border-slate-300 md:pl-4">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-600">DELIVERY & INVOICING ADDRESS:</div>
                  <div className="text-sm font-bold text-blue-900">AGUATECH ENGINEERS PVT. LTD. (Wagholi Works)</div>
                  <div className="text-slate-600">Gat No. 124, Wagholi-Lohegaon Industrial Road, Wagholi, Pune - 412207</div>
                  <div className="text-slate-800 font-mono">Inward Gate Contact: +91-7030914656</div>
                  <div className="text-slate-600">Inward Working Hours: 08:30 AM to 05:30 PM (Mon-Sat)</div>
                </div>
              </div>

              {/* Commercial Terms Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Payment Terms:</span>
                  <span className="font-semibold text-slate-900">{selectedPrintPo.paymentTerms || '45 Days Credit from MRN'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Delivery Terms:</span>
                  <span className="font-semibold text-slate-900">{selectedPrintPo.deliveryTerms || 'Door Delivery Wagholi Plant'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Dispatch Mode:</span>
                  <span className="font-semibold text-slate-900">Road Transport / Door Delivery</span>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="overflow-x-auto rounded-lg border border-slate-300">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-800 text-[11px] uppercase tracking-wider border-b border-slate-300 font-bold">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center border-r border-slate-300">#</th>
                      <th className="py-2.5 px-3 border-r border-slate-300">Item Code</th>
                      <th className="py-2.5 px-3 border-r border-slate-300">Description & Specifications</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-300">HSN</th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-300">Qty</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-300">Unit</th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-300">Unit Rate (₹)</th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-300">Tax (%)</th>
                      <th className="py-2.5 px-3 text-right">Line Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-slate-900">
                    {(selectedPrintPo.items || []).map((it, idx) => {
                      const basic = (it.quantity || 1) * (it.unitRate || 0);
                      const tax = basic * ((it.taxPercent || 18) / 100);
                      const lineTot = basic + tax;
                      return (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 text-center text-slate-600 border-r border-slate-200">{idx + 1}</td>
                          <td className="py-2.5 px-3 text-blue-900 font-semibold border-r border-slate-200">{it.itemCode}</td>
                          <td className="py-2.5 px-3 font-sans text-slate-900 border-r border-slate-200">{it.description}</td>
                          <td className="py-2.5 px-3 text-center text-slate-700 border-r border-slate-200">{it.hsnCode || '7208'}</td>
                          <td className="py-2.5 px-3 text-right text-slate-900 font-bold border-r border-slate-200">{it.quantity}</td>
                          <td className="py-2.5 px-3 text-center text-slate-700 font-sans border-r border-slate-200">{it.unit}</td>
                          <td className="py-2.5 px-3 text-right text-slate-900 border-r border-slate-200">₹{(it.unitRate || 0).toLocaleString('en-IN')}</td>
                          <td className="py-2.5 px-3 text-right text-slate-700 border-r border-slate-200">{it.taxPercent || 18}%</td>
                          <td className="py-2.5 px-3 text-right text-slate-900 font-bold">₹{lineTot.toLocaleString('en-IN')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Total Summary */}
              <div className="flex justify-end pt-2">
                <div className="w-full sm:w-80 space-y-1.5 p-3 rounded-lg bg-slate-50 border border-slate-300 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Value:</span>
                    <span className="font-mono font-semibold text-slate-900">₹{(selectedPrintPo.subTotal || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>GST (CGST 9% + SGST 9% / IGST 18%):</span>
                    <span className="font-mono font-semibold text-slate-900">₹{(selectedPrintPo.taxAmount || (selectedPrintPo.grandTotal - selectedPrintPo.subTotal) || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold pt-2 border-t-2 border-slate-300 text-blue-900">
                    <span>Grand Total:</span>
                    <span className="font-mono">₹{(selectedPrintPo.grandTotal || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Special Instructions & Terms */}
              <div className="space-y-2 pt-2 border-t border-slate-300 text-[11px] text-slate-600">
                <div className="font-bold text-slate-800 uppercase tracking-wider">Terms & Conditions of Purchase:</div>
                <ol className="list-decimal pl-4 space-y-0.5 leading-relaxed">
                  <li>Original Mill Test Certificate (MTC) detailing chemical composition and physical properties is mandatory with every dispatch.</li>
                  <li>Inspection & acceptance will take place at Aguatech Wagholi works within 48 hours of goods receipt.</li>
                  <li>Rejected materials must be lifted by supplier within 7 calendar days at vendor's risk and cost.</li>
                  <li>Delivery schedule is the essence of this contract. Delay beyond promised date is subject to liquidated damages of 0.5% per week.</li>
                  <li>Material must be securely packed to prevent corrosion and transit handling damage.</li>
                </ol>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 pt-8 border-t border-slate-300 text-xs">
                <div>
                  <div className="text-slate-600 font-semibold">Prepared by:</div>
                  <div className="font-bold text-slate-900 mt-1">Procurement & SCM Team</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-44 my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Aguatech Engineers Pvt. Ltd., Pune</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-600 font-semibold">Authorized Signatory:</div>
                  <div className="font-bold text-slate-900 mt-1">FOR AGUATECH ENGINEERS PVT. LTD.</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-44 ml-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Authorized Signature & Seal</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE GOODS RECEIPT NOTE (GRN) SLIP MODAL */}
      {selectedPrintGrn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto text-slate-200">
            {/* Action Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-700 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Goods Receipt Note (GRN): {selectedPrintGrn.grnNumber}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {selectedPrintGrn.inspectionStatus}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('grn-printable-document', `GRN_${selectedPrintGrn.grnNumber}`)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPrintGrn(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Slip Sheet - Clean Official A4 White Paper Design */}
            <div id="grn-printable-document" className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-8 space-y-5 text-xs print-document-sheet shadow-sm">
              {/* Slip Header */}
              <div className="flex items-start justify-between pb-3 border-b-2 border-slate-900">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <div className="text-lg font-black text-slate-900 tracking-wider flex items-center gap-2">
                      <span className="text-blue-700">AGUATECH</span> ENGINEERS PVT. LTD.
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Stores Gate Inward & Quality Inspection Slip &bull; Wagholi Works, Pune - 412207
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-900 border border-emerald-400 px-3 py-1 rounded bg-emerald-50 inline-block font-mono">
                    GOODS RECEIPT NOTE (GRN)
                  </div>
                  <div className="mt-1 font-mono font-bold text-slate-900 text-sm">{selectedPrintGrn.grnNumber}</div>
                  <div className="text-[11px] text-slate-600">Date: {new Date(selectedPrintGrn.receiptDate).toLocaleDateString('en-GB')}</div>
                </div>
              </div>

              {/* Inward Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-300 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Supplier / Vendor:</span>
                  <span className="font-bold text-slate-900">{selectedPrintGrn.vendor?.companyName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">PO Reference No:</span>
                  <span className="font-mono font-bold text-blue-900">{selectedPrintGrn.purchaseOrder?.poNumber || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Supplier DC / Challan No:</span>
                  <span className="font-mono font-bold text-amber-900">{selectedPrintGrn.vendorDcNumber || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Supplier Invoice No:</span>
                  <span className="font-mono font-semibold text-slate-800">{selectedPrintGrn.vendorInvoiceRef || 'Pending'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Truck / Vehicle No:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedPrintGrn.vehicleNumber || 'MH-14-EA-7711'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Inspected By:</span>
                  <span className="font-semibold text-slate-900">{selectedPrintGrn.inspectedBy || 'Stores QC Inspector'}</span>
                </div>
              </div>

              {/* Received Items */}
              <div className="space-y-2">
                <div className="font-bold text-slate-900 text-[11px] uppercase tracking-wider">Inward Items Verification:</div>
                <div className="overflow-x-auto rounded-lg border border-slate-300">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-800 text-[11px] uppercase tracking-wider border-b border-slate-300 font-bold">
                      <tr>
                        <th className="py-2 px-3 border-r border-slate-300">Description</th>
                        <th className="py-2 px-3 text-center border-r border-slate-300">Challan Qty</th>
                        <th className="py-2 px-3 text-center border-r border-slate-300">Accepted Qty</th>
                        <th className="py-2 px-3 text-center border-r border-slate-300">Rejected Qty</th>
                        <th className="py-2 px-3 text-right">Verification Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-slate-900">
                      <tr>
                        <td className="py-2.5 px-3 font-sans text-slate-900 border-r border-slate-200">
                          {selectedPrintGrn.purchaseOrder?.items?.[0]?.description || 'Industrial Raw Materials & Fabricated Plates'}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-700 border-r border-slate-200">
                          {selectedPrintGrn.purchaseOrder?.items?.[0]?.quantity || 1} {selectedPrintGrn.purchaseOrder?.items?.[0]?.unit || 'MT'}
                        </td>
                        <td className="py-2.5 px-3 text-center text-emerald-800 font-bold border-r border-slate-200">
                          {selectedPrintGrn.purchaseOrder?.items?.[0]?.quantity || 1} {selectedPrintGrn.purchaseOrder?.items?.[0]?.unit || 'MT'}
                        </td>
                        <td className="py-2.5 px-3 text-center text-rose-700 font-bold border-r border-slate-200">0</td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="text-emerald-800 font-bold font-sans text-[11px]">PASSED &bull; MTC VERIFIED</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Store & Quality Remarks */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-300 text-[11px] space-y-1">
                <span className="text-slate-600 block font-semibold">Store Quality & Inspection Remarks:</span>
                <p className="text-slate-800 italic">{selectedPrintGrn.remarks || 'Material received in sound condition. Thickness & mill TC verified.'}</p>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 pt-8 border-t border-slate-300 text-xs">
                <div>
                  <div className="text-slate-600 font-semibold">Stores Inward Officer:</div>
                  <div className="font-bold text-slate-900 mt-1">Wagholi Central Stores</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-44 my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Sign & Date</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-600 font-semibold">Quality Assurance Inspector:</div>
                  <div className="font-bold text-slate-900 mt-1">{selectedPrintGrn.inspectedBy || 'Quality Assurance Head'}</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-44 ml-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">QC Stamp & Sign</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUICK INLINE ITEM MASTER CREATION MODAL */}
      {isQuickItemModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0a1120] border border-emerald-500/30 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">⚡ Quick Create Item / Spare Master</h3>
                  <p className="text-xs text-slate-400">Save new item directly to Master Data Hub & auto-fill this RFQ line</p>
                </div>
              </div>
              <button onClick={() => setIsQuickItemModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickItemMaster} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Item / Part Code *</label>
                  <input
                    type="text"
                    required
                    value={quickItemCode}
                    onChange={(e) => setQuickItemCode(e.target.value)}
                    placeholder="e.g. SPR-007 or AE-HYD-04"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Classification / Type *</label>
                  <select
                    value={quickItemCategory}
                    onChange={(e) => setQuickItemCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="RAW_MATERIAL">RAW MATERIAL (Plates / Tubes)</option>
                    <option value="HYDRAULICS">HYDRAULICS (Powerpacks / Valves)</option>
                    <option value="ELECTRICAL">ELECTRICAL & MOTORS</option>
                    <option value="SPARES">SPARE PARTS & WHEELS</option>
                    <option value="FASTENERS">FASTENERS & HARDWARE</option>
                    <option value="BEARINGS">BEARINGS & SEALS</option>
                    <option value="CONSUMABLES">CONSUMABLES & OILS</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Item Description / Part Name *</label>
                <input
                  type="text"
                  required
                  value={quickItemName}
                  onChange={(e) => setQuickItemName(e.target.value)}
                  placeholder="e.g. Polyurethane Load Roller (Ø80 x 70mm) with 6204-2RS Bearings"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">UOM *</label>
                  <select
                    value={quickItemUnit}
                    onChange={(e) => setQuickItemUnit(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="Nos">Nos (Pieces)</option>
                    <option value="MT">MT (Metric Tons)</option>
                    <option value="KG">KG (Kilograms)</option>
                    <option value="MTR">MTR (Meters)</option>
                    <option value="SET">SET (Sets)</option>
                    <option value="LTR">LTR (Liters)</option>
                    <option value="PAIR">PAIR (Pairs)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={quickItemHsn}
                    onChange={(e) => setQuickItemHsn(e.target.value)}
                    placeholder="e.g. 8431 / 7208"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Benchmark Rate (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={quickItemTargetCost}
                    onChange={(e) => setQuickItemTargetCost(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Standard Technical Specs / Compatible Models</label>
                <input
                  type="text"
                  value={quickItemSpecs}
                  onChange={(e) => setQuickItemSpecs(e.target.value)}
                  placeholder="e.g. 93 Shore A Red PU, for Stakon Walkie Stacker 1.5T"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Central Stores / Warehouse Location</label>
                <input
                  type="text"
                  value={quickItemLocation}
                  onChange={(e) => setQuickItemLocation(e.target.value)}
                  placeholder="e.g. Wagholi Plant - Bay B / Rack 04"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsQuickItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save to Master & Add to RFQ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFFICIAL VENDOR RFQ DISPATCH PREVIEW MODAL */}
      {isPreviewDraftModalOpen && previewRfqData && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#0b1329] border border-cyan-500/30 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[94vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white">Official Vendor RFQ Dispatch Preview</h3>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono font-bold">
                      {previewRfqData.rfqNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Review and customize exact Email & WhatsApp formats before sharing with vendors.
                  </p>
                </div>
              </div>
              <button onClick={() => setIsPreviewDraftModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Confidentiality & Controls Bar */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={previewMaskConfidentiality}
                    onChange={(e) => setPreviewMaskConfidentiality(e.target.checked)}
                    className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-400 w-4 h-4"
                  />
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Protect Customer Confidentiality (Active)</span>
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      Strips client company name and end-customer project identity from vendor email & WhatsApp dispatches.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={previewIncludeTargetRates}
                    onChange={(e) => setPreviewIncludeTargetRates(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-400 w-4 h-4"
                  />
                  <span className="text-xs font-bold text-slate-300">
                    Display Benchmark Rates to Vendor
                  </span>
                </label>
              </div>

              {/* Vendor Selector & Draft Tab Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400 font-semibold">Preview for Supplier:</span>
                  <select
                    value={previewSelectedVendorId}
                    onChange={(e) => setPreviewSelectedVendorId(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-semibold text-xs"
                  >
                    {(previewRfqData.invitedVendors || []).map((v: any) => (
                      <option key={v.id} value={v.id}>
                        {v.companyName} ({v.email || 'No Email'} / {v.phone || 'No Phone'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs">
                  <button
                    onClick={() => setPreviewActiveTab('email')}
                    className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-all ${
                      previewActiveTab === 'email' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Official Letterhead Email</span>
                  </button>
                  <button
                    onClick={() => setPreviewActiveTab('whatsapp')}
                    className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-all ${
                      previewActiveTab === 'whatsapp' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Instant WhatsApp Inquiry</span>
                  </button>
                </div>
              </div>
            </div>

            {/* TAB CONTENT 1: OFFICIAL EMAIL DRAFT */}
            {previewActiveTab === 'email' && (() => {
              const currentVendor = (previewRfqData.invitedVendors || []).find((v: any) => v.id === previewSelectedVendorId) || previewRfqData.invitedVendors?.[0] || { companyName: 'Vendor / Supplier', contactPerson: 'Sales Team', email: 'vendor@supplier.com' };
              const deadline = previewRfqData.submissionDeadline ? new Date(previewRfqData.submissionDeadline).toLocaleDateString('en-IN') : 'Within 3 Business Days';
              const deliveryDate = previewRfqData.requiredDate ? new Date(previewRfqData.requiredDate).toLocaleDateString('en-IN') : 'Immediate / 2 Weeks';
              const safeScope = previewMaskConfidentiality 
                ? `${previewRfqData.title} ${previewRfqData.projectNumber ? `(Job Ref: ${previewRfqData.projectNumber.split(' - ')[0]})` : ''}`
                : `${previewRfqData.title} ${previewRfqData.projectNumber ? `(${previewRfqData.projectNumber})` : ''}`;

              return (
                <div className="space-y-4">
                  {/* Email Meta Info */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs space-y-1 font-mono">
                    <div><span className="text-slate-400">To:</span> <span className="text-white font-bold">{currentVendor.contactPerson || currentVendor.companyName} &lt;{currentVendor.email || 'procurement-dispatch@aguatech.in'}&gt;</span></div>
                    <div><span className="text-slate-400">Subject:</span> <span className="text-amber-400 font-bold">Request for Quotation: {previewRfqData.rfqNumber} - {previewRfqData.title} | Aguatech Engineers Pvt. Ltd.</span></div>
                    <div><span className="text-slate-400">From:</span> <span className="text-slate-300">Aguatech Purchase Cell &lt;procurement@aguatech.in&gt;</span></div>
                  </div>

                  {/* Rendered HTML Letterhead Container */}
                  <div className="bg-white text-slate-800 rounded-xl border border-slate-300 overflow-hidden shadow-lg p-6 font-sans text-xs space-y-4">
                    {/* Aguatech Formal Header */}
                    <div className="bg-[#0f172a] text-white p-5 rounded-lg text-center space-y-1">
                      <h1 className="text-xl font-bold tracking-wider text-sky-400 m-0">AGUATECH ENGINEERS PVT. LTD.</h1>
                      <p className="text-xs text-slate-300 m-0">Manufacturers of Material Handling Equipment (MHE) & Hydraulic Systems</p>
                      <p className="text-[11px] text-slate-400 m-0">Works: M. No. 2/2109, Sarmane Wasti, Wagholi-Lohegaon Road, Wagholi, Pune - 412207, Maharashtra</p>
                    </div>

                    <div className="flex items-center justify-between border-b-2 border-sky-600 pb-2">
                      <div>
                        <span className="text-base font-bold text-sky-800">OFFICIAL REQUEST FOR QUOTATION (RFQ)</span><br/>
                        <span className="text-xs font-bold text-slate-700">Ref No: {previewRfqData.rfqNumber}</span>
                      </div>
                      <div className="text-right text-[11px] text-slate-600">
                        Date: <strong>{new Date().toLocaleDateString('en-IN')}</strong><br/>
                        Quotation Deadline: <strong className="text-rose-600">{deadline}</strong>
                      </div>
                    </div>

                    <p className="text-slate-700 text-xs">
                      Dear <strong>{currentVendor.contactPerson || currentVendor.companyName}</strong>,
                    </p>
                    <p className="text-slate-600 text-xs leading-relaxed">
                      Aguatech Engineers Pvt. Ltd. invites your most competitive quotation for the following bill of materials/spare parts. Please ensure rates quoted are valid for 30 days and itemized specifications are strictly adhered to.
                    </p>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1 text-slate-700">
                      <div><strong>Requirement Scope:</strong> {safeScope}</div>
                      <div><strong>Delivery Destination:</strong> {previewRfqData.deliveryLocation || 'Aguatech Wagholi Plant Works, Sarmane Wasti, Pune - 412207'}</div>
                      <div><strong>Required On-Site Date:</strong> {deliveryDate}</div>
                      {(previewCustomNotes || previewRfqData.notes) && (
                        <div><strong>Special Notes:</strong> {previewCustomNotes || previewRfqData.notes}</div>
                      )}
                    </div>

                    {/* Table of Items */}
                    <div className="overflow-x-auto border border-slate-300 rounded-lg">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-sky-700 text-white text-[11px] uppercase tracking-wider">
                          <tr>
                            <th className="py-2.5 px-3 text-center w-10">#</th>
                            <th className="py-2.5 px-3">Item Code</th>
                            <th className="py-2.5 px-3">Description & Specifications</th>
                            <th className="py-2.5 px-3 text-center">Quantity</th>
                            {previewIncludeTargetRates && <th className="py-2.5 px-3 text-right">Target Rate</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-slate-800">
                          {(previewRfqData.parsedItems || []).map((it: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="py-2 px-3 text-center text-slate-500">{idx + 1}</td>
                              <td className="py-2 px-3 font-mono font-bold text-sky-900">{it.itemCode}</td>
                              <td className="py-2 px-3">
                                <div className="font-bold text-slate-900">{it.description}</div>
                                {it.specs && <div className="text-[11px] text-slate-500">Specs: {it.specs}</div>}
                                {it.preferredMake && <div className="text-[11px] text-sky-700 font-semibold">Preferred Make: {it.preferredMake}</div>}
                              </td>
                              <td className="py-2 px-3 text-center font-bold font-mono">{it.quantity} {it.unit}</td>
                              {previewIncludeTargetRates && (
                                <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                                  ₹{Number(it.targetRate || 0).toLocaleString('en-IN')}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Submission Guidelines */}
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                      <strong>Quotation Submission Guidelines:</strong>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[11px]">
                        <li>Kindly mention applicable GST rate, HSN Code, and freight terms (Ex-Works vs Door Delivery Wagholi).</li>
                        <li>Confirm exact delivery lead time in calendar days from PO date.</li>
                        <li>Submit your quotation by replying directly to this email or via WhatsApp at <strong>+91-7030914657</strong>.</li>
                      </ul>
                    </div>

                    <div className="pt-2 text-slate-700 text-xs">
                      Warm Regards,<br/>
                      <strong>Procurement & Supply Chain Management Cell</strong><br/>
                      Aguatech Engineers Pvt. Ltd., Pune<br/>
                      Email: procurement@aguatech.in | Phone: +91-7030914657
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* TAB CONTENT 2: WHATSAPP MESSAGE DRAFT */}
            {previewActiveTab === 'whatsapp' && (() => {
              const currentVendor = (previewRfqData.invitedVendors || []).find((v: any) => v.id === previewSelectedVendorId) || previewRfqData.invitedVendors?.[0] || { companyName: 'Vendor / Supplier', contactPerson: 'Sales Team', phone: '+91-XXXXXXXXXX' };
              const deadline = previewRfqData.submissionDeadline ? new Date(previewRfqData.submissionDeadline).toLocaleDateString('en-IN') : 'Within 3 Business Days';
              const deliveryDate = previewRfqData.requiredDate ? new Date(previewRfqData.requiredDate).toLocaleDateString('en-IN') : 'Immediate / 2 Weeks';
              const itemLines = (previewRfqData.parsedItems || []).map((it: any, idx: number) => 
                `${idx + 1}. *${it.itemCode}* — ${it.description}\n   • Qty: *${it.quantity} ${it.unit}*\n   • Specs: ${it.specs || 'Standard industrial MHE grade'}${it.preferredMake ? `\n   • Make: ${it.preferredMake}` : ''}`
              ).join('\n\n');

              const waText = 
`🏢 *AGUATECH ENGINEERS PVT. LTD.*
*OFFICIAL REQUEST FOR QUOTATION (RFQ)*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 *RFQ Ref*: ${previewRfqData.rfqNumber}
📅 *Date*: ${new Date().toLocaleDateString('en-IN')}
⏰ *Quotation Deadline*: ${deadline}

Dear *${currentVendor.contactPerson || currentVendor.companyName}*,
Aguatech Engineers invites your most competitive quotation for the following materials:

📦 *Required Items*:
${itemLines}

📍 *Delivery Location*: ${previewRfqData.deliveryLocation || 'Aguatech Wagholi Works, Pune: 412207'}
🚚 *Required On-Site Date*: ${deliveryDate}
${previewCustomNotes || previewRfqData.notes ? `📝 *Notes*: ${previewCustomNotes || previewRfqData.notes}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Kindly reply with your itemized rates, HSN codes, GST % and delivery lead time by replying to this chat or emailing *procurement@aguatech.in*.
_Procurement Cell | Aguatech Engineers Pvt. Ltd., Pune_`;

              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs">
                    <div>
                      <span className="text-slate-400">Recipient Phone:</span> <span className="font-mono text-emerald-400 font-bold">{currentVendor.phone || '+91-7030914657'}</span>
                      <span className="text-slate-400 ml-2">({currentVendor.companyName})</span>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(waText);
                        setCopiedWa(true);
                        setTimeout(() => setCopiedWa(false), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      {copiedWa ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedWa ? 'Copied to Clipboard!' : 'Copy WhatsApp Text'}</span>
                    </button>
                  </div>

                  {/* WhatsApp Smartphone Bubble Mockup */}
                  <div className="bg-[#0b141a] border border-slate-800 rounded-2xl p-6 max-w-lg mx-auto shadow-2xl">
                    <div className="bg-[#005c4b] text-white p-4 rounded-2xl rounded-tl-none font-sans text-xs leading-relaxed whitespace-pre-wrap shadow">
                      {waText}
                      <div className="text-[10px] text-emerald-200 text-right mt-2 flex items-center justify-end gap-1">
                        <span>Just now</span>
                        <Check className="w-3 h-3 text-cyan-300" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Custom Notes / Instructions Box */}
            <div className="space-y-1">
              <label className="text-slate-400 text-xs font-semibold block">Optional Custom Note to Append on this Dispatch:</label>
              <input
                type="text"
                value={previewCustomNotes}
                onChange={(e) => setPreviewCustomNotes(e.target.value)}
                placeholder="e.g. Please quote urgently by tomorrow 4:00 PM as this is required for scheduled shop-floor assembly."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
              <div className="text-xs text-slate-400">
                Inquiry will be sent to <strong className="text-white">{(previewRfqData.invitedVendors || []).length} pre-selected vendor(s)</strong>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPreviewDraftModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
                >
                  Close Preview
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDispatchFromPreview}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/20 flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span>🚀 Confirm & Dispatch to Vendors (Email & WhatsApp)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Universal Procurement Audit Delete Modal */}
      {procAuditItem && (
        <DeleteAuditModal
          isOpen={procAuditItem.isOpen}
          onClose={() => setProcAuditItem(null)}
          onConfirm={procAuditItem.onConfirm}
          itemType={procAuditItem.itemType}
          itemNumber={procAuditItem.itemNumber}
          partyName={procAuditItem.partyName}
          amount={procAuditItem.amount}
          isTestEntry={procAuditItem.isTestEntry}
        />
      )}

      {/* Edit Purchase Order Modal */}
      {editingPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Edit Purchase Order {editingPo.poNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPo(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPo} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Expected Delivery Date</label>
                  <input
                    type="date"
                    value={editPoForm.deliveryExpectedDate}
                    onChange={(e) => setEditPoForm({ ...editPoForm, deliveryExpectedDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">PO Status</label>
                  <select
                    value={editPoForm.status}
                    onChange={(e) => setEditPoForm({ ...editPoForm, status: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="ISSUED">ISSUED (Open)</option>
                    <option value="PARTIAL_RECEIVED">PARTIAL RECEIVED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Special Notes / Scope Updates</label>
                <textarea
                  rows={2}
                  value={editPoForm.specialNotes}
                  onChange={(e) => setEditPoForm({ ...editPoForm, specialNotes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <label className="block text-amber-300 font-bold mb-1">
                  Reason for Modification (Mandatory Audit Trail) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Supplier delivery date extension / specification correction"
                  value={editPoForm.editReason}
                  onChange={(e) => setEditPoForm({ ...editPoForm, editReason: e.target.value })}
                  className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingPo(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save PO Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Vendor Bill Modal */}
      {editingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Edit Vendor Bill {editingBill.billNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBill(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBill} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Payment Status</label>
                <select
                  value={editBillForm.paymentStatus}
                  onChange={(e) => setEditBillForm({ ...editBillForm, paymentStatus: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-purple-500 focus:outline-none"
                >
                  <option value="UNPAID">UNPAID (Pending Payment)</option>
                  <option value="PARTIALLY_PAID">PARTIALLY PAID</option>
                  <option value="PAID">PAID (Settled)</option>
                  <option value="DISPUTED">DISPUTED</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Internal Remarks</label>
                <textarea
                  rows={2}
                  value={editBillForm.remarks}
                  onChange={(e) => setEditBillForm({ ...editBillForm, remarks: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <label className="block text-amber-300 font-bold mb-1">
                  Reason for Modification (Mandatory Audit Trail) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Updated payment settlement status / accounts notes"
                  value={editBillForm.editReason}
                  onChange={(e) => setEditBillForm({ ...editBillForm, editReason: e.target.value })}
                  className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingBill(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save Bill Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
