import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AeplLogo } from '../components/AeplLogo';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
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
  Printer,
  ArrowDownToLine,
  ArrowUpFromLine,
  Search,
  Trash2,
  Edit3,
  Filter,
  PackageCheck,
  FileText,
  Boxes,
  Wrench,
  AlertCircle,
  Building,
  Check,
  RefreshCw
} from 'lucide-react';
import { WorkOrder, Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { DeleteAuditModal } from '../components/DeleteAuditModal';
import { printIsolatedElement } from '../utils/printUtils';

interface AuditDeleteVoucher {
  isOpen: boolean;
  itemType: string;
  itemNumber: string;
  partyName?: string;
  amount?: string | number;
  isTestEntry?: boolean;
  onConfirm: (auditData: { reasonCategory: string; reasonText: string }) => Promise<void>;
}

export const ProductionView: React.FC = () => {
  const { currentUser } = useAuth();
  const [auditDeleteVoucher, setAuditDeleteVoucher] = useState<AuditDeleteVoucher | null>(null);

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'JOB_CARDS' | 'INPUT_PRODUCTION' | 'OUTPUT_PRODUCTION' | 'BOM'>('INPUT_PRODUCTION');
  const [prodSearchTerm, setProdSearchTerm] = useState<string>('');

  // Existing Data States
  const [workOrders, setWorkOrders] = useState<any[]>([]);
  const [boms, setBoms] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stages, setStages] = useState<string[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [expandedMisId, setExpandedMisId] = useState<string | null>(null);
  const [selectedPrintJobCard, setSelectedPrintJobCard] = useState<any | null>(null);

  // Edit Work Order State
  const [editingWo, setEditingWo] = useState<any | null>(null);
  const [editWoForm, setEditWoForm] = useState({
    targetDate: '',
    supervisor: '',
    currentStage: '',
    notes: '',
    editReason: ''
  });

  // Create Work Order Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [productId, setProductId] = useState<string>('');
  const [bomId, setBomId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [supervisor, setSupervisor] = useState<string>('Rajesh Patil (Shop Floor Lead)');
  const [targetDate, setTargetDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // ==========================================
  // INPUT TO PRODUCTION (IP/2627/XXXX) STATE
  // ==========================================
  const [inputVouchers, setInputVouchers] = useState<any[]>([]);
  const [selectedProjectNo, setSelectedProjectNo] = useState<string>('PR/26-27/0102|00001');
  const [ipDate, setIpDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [ipPartyName, setIpPartyName] = useState<string>('USE FOR PRODUCTION');
  const [ipType, setIpType] = useState<string>('SELF');
  const [ipProcessStage, setIpProcessStage] = useState<string>('FABRICATION & ASSEMBLY');
  const [ipItems, setIpItems] = useState<any[]>([]);
  const [ipIssuedBy, setIpIssuedBy] = useState<string>('Wagholi Central Store (Adarsh Storekeeper)');
  const [ipReceivedBy, setIpReceivedBy] = useState<string>('Rajesh Patil (Shop Floor Lead)');
  const [ipRemarks, setIpRemarks] = useState<string>('');
  const [subBomModalOpen, setSubBomModalOpen] = useState<boolean>(false);
  const [availableSubBoms, setAvailableSubBoms] = useState<any[]>([]);
  const [selectedSubBomCategory, setSelectedSubBomCategory] = useState<string>('ALL');
  const [loadingSubBom, setLoadingSubBom] = useState<boolean>(false);
  const [submittingIp, setSubmittingIp] = useState<boolean>(false);
  const [selectedPrintIpSlip, setSelectedPrintIpSlip] = useState<any | null>(null);

  // ==========================================
  // OUTPUT TO PRODUCTION (OP/2627/XXXX) STATE
  // ==========================================
  const [outputVouchers, setOutputVouchers] = useState<any[]>([]);
  const [opProjectNo, setOpProjectNo] = useState<string>('PR/26-27/0102|00001');
  const [opDate, setOpDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [opPartyName, setOpPartyName] = useState<string>('PRODUCTION SHOP FLOOR');
  const [opType, setOpType] = useState<string>('SELF');
  const [opEquipmentName, setOpEquipmentName] = useState<string>('Electro-Hydraulic Goods Lift 0.5T (1.2x1.2m, H: 4.2m)');
  const [opPartNumber, setOpPartNumber] = useState<string>('AEPL-E-0049');
  const [opQuantity, setOpQuantity] = useState<number>(1);
  const [opSerialNumbers, setOpSerialNumbers] = useState<string>('AG-LFT-2026-0091');
  const [opQcStatus, setOpQcStatus] = useState<string>('PASSED (125% Static Proof Load & Pressure Hold Test Cleared)');
  const [opTransferredCost, setOpTransferredCost] = useState<number>(310000);
  const [opDestinationBay, setOpDestinationBay] = useState<string>('Wagholi Finished Goods & PDI Yard (Bay 3)');
  const [opInspectedBy, setOpInspectedBy] = useState<string>('Yogesh Patil (QA Lead)');
  const [opSupervisor, setOpSupervisor] = useState<string>('Rajesh Patil (Shop Floor Lead)');
  const [opRemarks, setOpRemarks] = useState<string>('125% Proof load test executed with calibrated weights. Anti-burst velocity fuse verified at 165 Bar.');
  const [submittingOp, setSubmittingOp] = useState<boolean>(false);
  const [selectedPrintOpSlip, setSelectedPrintOpSlip] = useState<any | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [woRes, bomRes, prodRes, projRes, ipRes, opRes] = await Promise.all([
        axios.get('/api/production/work-orders').catch(() => ({ data: {} })),
        axios.get('/api/production/boms').catch(() => ({ data: {} })),
        axios.get('/api/masters/products').catch(() => ({ data: {} })),
        axios.get('/api/production/projects').catch(() => ({ data: {} })),
        axios.get('/api/production/input-vouchers').catch(() => ({ data: {} })),
        axios.get('/api/production/output-vouchers').catch(() => ({ data: {} }))
      ]);

      if (woRes.data?.workOrders) setWorkOrders(woRes.data.workOrders);
      if (woRes.data?.stages) setStages(woRes.data.stages);
      if (bomRes.data?.boms) setBoms(bomRes.data.boms);
      if (prodRes.data?.products) {
        setProducts(prodRes.data.products);
        if (prodRes.data.products.length > 0 && !productId) {
          setProductId(prodRes.data.products[0].id);
        }
      }
      if (projRes.data?.projects) {
        setProjects(projRes.data.projects);
        if (projRes.data.projects.length > 0 && !selectedProjectNo) {
          setSelectedProjectNo(projRes.data.projects[0].projectNumber);
          setOpProjectNo(projRes.data.projects[0].projectNumber);
          setOpEquipmentName(projRes.data.projects[0].equipmentName);
          setOpPartNumber(projRes.data.projects[0].partNumber || 'AEPL-MHE-001');
        }
      }
      if (ipRes.data?.vouchers) setInputVouchers(ipRes.data.vouchers);
      if (opRes.data?.vouchers) setOutputVouchers(opRes.data.vouchers);
    } catch (err) {
      console.error('Failed to fetch production data:', err);
    }
  };

  // Sync Project selection for Input to Production
  const handleSelectProjectForIp = (projNo: string) => {
    setSelectedProjectNo(projNo);
    const proj = projects.find(p => p.projectNumber === projNo);
    if (proj) {
      setIpRemarks(`Material issue for ${proj.equipmentName} (${proj.customerName})`);
    }
  };

  // Sync Project selection for Output to Production
  const handleSelectProjectForOp = (projNo: string) => {
    setOpProjectNo(projNo);
    const proj = projects.find(p => p.projectNumber === projNo);
    if (proj) {
      setOpEquipmentName(proj.equipmentName);
      setOpPartNumber(proj.partNumber || 'AEPL-MHE-001');
      setOpRemarks(`Finished goods handover for ${proj.equipmentName} (${proj.customerName})`);
      const codeClean = (proj.partNumber || 'MHE').replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
      const rand = Math.floor(1000 + Math.random() * 9000);
      setOpSerialNumbers(`AG-${codeClean}-2026-${rand}`);
      if (proj.poAmount) {
        setOpTransferredCost(Math.round(proj.poAmount * 0.65)); // 65% standard production WIP cost
      }
    }
  };

  // "Pick-Up from Sub-BOM"
  const handleOpenSubBomPicker = async () => {
    if (!selectedProjectNo) {
      alert('Please select a Project Number first');
      return;
    }
    setLoadingSubBom(true);
    setSubBomModalOpen(true);
    try {
      const res = await axios.get(`/api/production/sub-bom-items/${encodeURIComponent(selectedProjectNo)}`);
      if (res.data?.items) {
        setAvailableSubBoms(res.data.items);
      }
    } catch (err: any) {
      alert(`Error loading Sub-BOM: ${err.message}`);
    } finally {
      setLoadingSubBom(false);
    }
  };

  // Confirm Pick-Up from Sub-BOM
  const handleConfirmSubBomPickup = () => {
    let itemsToLoad = availableSubBoms;
    if (selectedSubBomCategory !== 'ALL') {
      itemsToLoad = availableSubBoms.filter(i => i.category === selectedSubBomCategory);
    }

    const formatted = itemsToLoad.map((itm, idx) => ({
      srNo: idx + 1,
      partCode: itm.partCode,
      description: itm.description,
      category: itm.category,
      uom: itm.uom,
      storeStock: itm.storeStock,
      requiredQty: itm.requiredQty,
      issueQty: itm.requiredQty, // default issue qty equals required qty
      rate: itm.unitRate,
      amount: Math.round(itm.requiredQty * itm.unitRate * 100) / 100
    }));

    setIpItems(formatted);
    setSubBomModalOpen(false);
  };

  // Update item in IP table
  const handleUpdateIpItem = (index: number, field: string, value: any) => {
    const updated = [...ipItems];
    updated[index][field] = value;
    if (field === 'issueQty' || field === 'rate') {
      const qty = Number(updated[index].issueQty || 0);
      const rate = Number(updated[index].rate || 0);
      updated[index].amount = Math.round(qty * rate * 100) / 100;
    }
    setIpItems(updated);
  };

  // Remove item from IP table
  const handleRemoveIpItem = (index: number) => {
    const updated = ipItems.filter((_, i) => i !== index).map((itm, i) => ({ ...itm, srNo: i + 1 }));
    setIpItems(updated);
  };

  // Add custom line item in IP table
  const handleAddCustomIpItem = () => {
    const newItem = {
      srNo: ipItems.length + 1,
      partCode: `AE-CUSTOM-0${ipItems.length + 1}`,
      description: 'Additional Shop Floor Consumable / Material',
      category: 'CONSUMABLES',
      uom: 'NOS',
      storeStock: 10,
      requiredQty: 1,
      issueQty: 1,
      rate: 150,
      amount: 150
    };
    setIpItems([...ipItems, newItem]);
  };

  // Totals for Input to Production
  const totalIpQuantity = ipItems.reduce((acc, curr) => acc + Number(curr.issueQty || 0), 0);
  const totalIpAmount = ipItems.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

  // Submit Input to Production Voucher (IP/2627/XXXX)
  const handleSubmitInputVoucher = async () => {
    if (!selectedProjectNo) {
      alert('Please select a Project Number');
      return;
    }
    if (ipItems.length === 0) {
      alert('Please add or pick up materials from Sub-BOM first');
      return;
    }

    setSubmittingIp(true);
    try {
      const payload = {
        projectNumber: selectedProjectNo,
        partyName: ipPartyName,
        type: ipType,
        processStage: ipProcessStage,
        items: ipItems,
        totalQuantity: totalIpQuantity,
        netAmount: totalIpAmount,
        remarks: ipRemarks,
        issuedBy: ipIssuedBy,
        receivedBy: ipReceivedBy
      };

      const res = await axios.post('/api/production/input-vouchers', payload);
      alert(res.data.message || 'Material Issue Note (IP) successfully created!');
      setSelectedPrintIpSlip(res.data.voucher);
      fetchData();
    } catch (err: any) {
      alert(`Error creating Material Issue Voucher: ${err.response?.data?.error || err.message}`);
    } finally {
      setSubmittingIp(false);
    }
  };

  // Submit Output to Production Voucher (OP/2627/XXXX)
  const handleSubmitOutputVoucher = async () => {
    if (!opProjectNo) {
      alert('Please select a Project Number');
      return;
    }
    if (!opEquipmentName) {
      alert('Please enter Equipment Name / Model');
      return;
    }

    setSubmittingOp(true);
    try {
      const serialArray = opSerialNumbers
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const payload = {
        projectNumber: opProjectNo,
        partyName: opPartyName,
        type: opType,
        equipmentName: opEquipmentName,
        partNumber: opPartNumber,
        quantity: Number(opQuantity),
        serialNumbers: serialArray,
        qcStatus: opQcStatus,
        transferredCost: Number(opTransferredCost),
        destinationBay: opDestinationBay,
        remarks: opRemarks,
        inspectedBy: opInspectedBy,
        supervisor: opSupervisor
      };

      const res = await axios.post('/api/production/output-vouchers', payload);
      alert(res.data.message || 'Production Output (OP) successfully recorded!');
      setSelectedPrintOpSlip(res.data.voucher);
      fetchData();
    } catch (err: any) {
      alert(`Error creating Production Output Voucher: ${err.response?.data?.error || err.message}`);
    } finally {
      setSubmittingOp(false);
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

  // Work Order Edit & Audit Delete Handlers
  const handleDeleteWo = (wo: any) => {
    setAuditDeleteVoucher({
      isOpen: true,
      itemType: 'Work Order (Job Card)',
      itemNumber: wo.workOrderNumber,
      partyName: wo.customerName || wo.projectNumber,
      amount: `${wo.quantity} Unit(s)`,
      isTestEntry: true,
      onConfirm: async ({ reasonCategory, reasonText }) => {
        await axios.delete(`/api/production/work-orders/${wo.id}`, {
          data: {
            reasonCategory,
            reason: reasonText,
            deletedByName: currentUser?.name || 'Production Head',
            deletedByRole: currentUser?.role || 'PRODUCTION_MANAGER'
          }
        });
        alert(`Work Order ${wo.workOrderNumber} deleted and audit logged.`);
        fetchData();
      }
    });
  };

  const handleOpenEditWo = (wo: any) => {
    setEditingWo(wo);
    setEditWoForm({
      targetDate: wo.targetDate ? new Date(wo.targetDate).toISOString().split('T')[0] : '',
      supervisor: wo.supervisor || 'Rajesh Patil',
      currentStage: wo.currentStage || 'CUTTING',
      notes: wo.notes || '',
      editReason: ''
    });
  };

  const handleSaveEditWo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWo) return;
    if (!editWoForm.editReason.trim()) {
      alert('Please specify the mandatory reason for modifying this Work Order (Audit requirement).');
      return;
    }
    try {
      await axios.put(`/api/production/work-orders/${editingWo.id}`, editWoForm);
      alert(`Work Order ${editingWo.workOrderNumber} updated successfully.`);
      setEditingWo(null);
      fetchData();
    } catch (err: any) {
      alert(`Failed to update Work Order: ${err.response?.data?.error || err.message}`);
    }
  };

  const selectedProjectDetails = projects.find(p => p.projectNumber === selectedProjectNo);
  const selectedOpProjectDetails = projects.find(p => p.projectNumber === opProjectNo);

  // Filtered lists for live search across production tables
  const filteredInputVouchers = inputVouchers.filter((v) => {
    if (!prodSearchTerm.trim()) return true;
    const term = prodSearchTerm.toLowerCase();
    return (
      v.voucherNumber?.toLowerCase().includes(term) ||
      v.projectNumber?.toLowerCase().includes(term) ||
      v.partyName?.toLowerCase().includes(term) ||
      v.remarks?.toLowerCase().includes(term) ||
      v.status?.toLowerCase().includes(term)
    );
  });

  const filteredOutputVouchers = outputVouchers.filter((v) => {
    if (!prodSearchTerm.trim()) return true;
    const term = prodSearchTerm.toLowerCase();
    const serialsMatch = v.serials?.some((s: string) => s.toLowerCase().includes(term));
    return (
      v.voucherNumber?.toLowerCase().includes(term) ||
      v.projectNumber?.toLowerCase().includes(term) ||
      v.equipmentName?.toLowerCase().includes(term) ||
      v.partyName?.toLowerCase().includes(term) ||
      v.qcStatus?.toLowerCase().includes(term) ||
      serialsMatch
    );
  });

  const filteredWorkOrders = workOrders.filter((wo) => {
    if (!prodSearchTerm.trim()) return true;
    const term = prodSearchTerm.toLowerCase();
    return (
      wo.workOrderNumber?.toLowerCase().includes(term) ||
      wo.projectNumber?.toLowerCase().includes(term) ||
      wo.partNumber?.toLowerCase().includes(term) ||
      wo.product?.name?.toLowerCase().includes(term) ||
      wo.currentStage?.toLowerCase().includes(term) ||
      wo.status?.toLowerCase().includes(term) ||
      wo.supervisor?.toLowerCase().includes(term)
    );
  });

  const filteredBoms = boms.filter((b) => {
    if (!prodSearchTerm.trim()) return true;
    const term = prodSearchTerm.toLowerCase();
    const itemsMatch = b.items?.some((it: any) =>
      it.itemCode?.toLowerCase().includes(term) ||
      it.name?.toLowerCase().includes(term) ||
      it.category?.toLowerCase().includes(term)
    );
    return (
      b.bomNumber?.toLowerCase().includes(term) ||
      b.name?.toLowerCase().includes(term) ||
      b.product?.name?.toLowerCase().includes(term) ||
      itemsMatch
    );
  });

  return (
    <div className="p-6 md:p-8 max-w-[1750px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Manufacturing & Production Planning (PPL / MRP)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              Wagholi Assembly Works (Udyog ERP Parity)
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Store Material Issue Notes (IP), Production Output Receipts (OP), multi-level Sub-BOM pick-up, and shop floor job cards
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-cyan-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>New Work Order / Job Card</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('INPUT_PRODUCTION')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${activeTab === 'INPUT_PRODUCTION'
            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-lg shadow-amber-500/10'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
        >
          <ArrowDownToLine className="w-4 h-4 text-amber-400" />
          <span>Input to Production (IP Voucher)</span>
          <span className="px-1.5 py-0.2 bg-amber-500/20 rounded text-[10px] font-mono text-amber-300">
            {inputVouchers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('OUTPUT_PRODUCTION')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${activeTab === 'OUTPUT_PRODUCTION'
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-lg shadow-emerald-500/10'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
        >
          <ArrowUpFromLine className="w-4 h-4 text-emerald-400" />
          <span>Output to Production (OP Voucher)</span>
          <span className="px-1.5 py-0.2 bg-emerald-500/20 rounded text-[10px] font-mono text-emerald-300">
            {outputVouchers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('JOB_CARDS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${activeTab === 'JOB_CARDS'
            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-lg shadow-cyan-500/10'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
        >
          <Hammer className="w-4 h-4 text-cyan-400" />
          <span>Job Cards & Routing</span>
          <span className="px-1.5 py-0.2 bg-cyan-500/20 rounded text-[10px] font-mono text-cyan-300">
            {workOrders.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('BOM')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${activeTab === 'BOM'
            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-lg shadow-purple-500/10'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
        >
          <Layers className="w-4 h-4 text-purple-400" />
          <span>Bill of Materials (BOM)</span>
          <span className="px-1.5 py-0.2 bg-purple-500/20 rounded text-[10px] font-mono text-purple-300">
            {boms.length}
          </span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: INPUT TO PRODUCTION (STORE ISSUE VOUCHER IP/2627/XXXX)         */}
      {/* ==================================================================== */}
      {activeTab === 'INPUT_PRODUCTION' && (
        <div className="space-y-8 animate-fade-in">
          {/* Main Issue Voucher Generator Card */}
          <div className="glass-panel rounded-2xl p-6 sm:p-7 border border-amber-500/30 bg-slate-900/60 space-y-6 shadow-xl">
            {/* Header / Info Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
                    <ArrowDownToLine className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>INPUT TO PRODUCTION — Store Issue Voucher (IP)</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 font-mono">
                        Issue to Shop Floor
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Pick up raw materials, hydraulics, electricals & machined parts from Wagholi Central Store for project assembly
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Voucher Ref:</span>
                <span className="font-mono font-bold text-amber-400 bg-amber-950/40 border border-amber-500/30 px-3 py-1 rounded-lg text-sm">
                  {inputVouchers.length > 0 ? `IP/2627/${String(193 + inputVouchers.length + 1).padStart(4, '0')}` : 'IP/2627/0194'} (Auto)
                </span>
              </div>
            </div>

            {/* Voucher Metadata Inputs Grid (Mirrors Udyog ERP Header) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Transaction Date</label>
                <input
                  type="date"
                  value={ipDate}
                  onChange={(e) => setIpDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Party Name</label>
                <input
                  type="text"
                  value={ipPartyName}
                  onChange={(e) => setIpPartyName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Issue Type</label>
                <select
                  value={ipType}
                  onChange={(e) => setIpType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold"
                >
                  <option value="SELF">SELF (In-House Production)</option>
                  <option value="SUB_CONTRACTOR">SUB_CONTRACTOR (Job Work Out)</option>
                  <option value="SAMPLE">SAMPLE / TRIAL</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Manufacturing Stage / Process</label>
                <select
                  value={ipProcessStage}
                  onChange={(e) => setIpProcessStage(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  <option value="FABRICATION & ASSEMBLY">Fabrication & Assembly</option>
                  <option value="FABRICATION">1. Laser Cutting & Blanking</option>
                  <option value="MACHINING">2. CNC Bending & Machining</option>
                  <option value="WELDING">3. Structural Welding</option>
                  <option value="ASSEMBLY">5. Mechanical & Hydraulic Assembly</option>
                  <option value="ELECTRICAL">6. Electrical Wiring & Panel</option>
                  <option value="TESTING_QC">7. Final QC Testing & PDI</option>
                </select>
              </div>

              {/* Project Selection Dropdown */}
              <div className="sm:col-span-2">
                <label className="text-amber-400 font-bold block mb-1 flex items-center justify-between">
                  <span>Select Project Number *</span>
                  {selectedProjectDetails && (
                    <span className="text-[11px] font-normal text-slate-400 font-sans">
                      Client: <strong className="text-white">{selectedProjectDetails.customerName}</strong>
                    </span>
                  )}
                </label>
                <SearchableSelect
                  value={selectedProjectNo}
                  accentColor="amber"
                  placeholder="Search & Select Project Number..."
                  searchPlaceholder="Search project no., customer, equipment, type..."
                  options={projects.map((p): SearchableOption => {
                    const tag = p.manufacturingType === 'M'
                      ? 'Retrofit / Mod'
                      : p.manufacturingType === 'Dingli' || p.manufacturingType === 'Stackon' || p.manufacturingType === 'Trading'
                        ? 'Dealership'
                        : p.manufacturingType === 'A'
                          ? 'In-House Mfg'
                          : 'Outsourced';
                    return {
                      value: p.projectNumber,
                      code: p.projectNumber,
                      label: p.equipmentName,
                      sublabel: `Client: ${p.customerName}`,
                      badge: tag,
                      badgeColor: 'amber',
                      keywords: [p.projectNumber, p.equipmentName, p.customerName, tag].filter(Boolean).join(' ')
                    };
                  })}
                  onChange={(val) => handleSelectProjectForIp(val)}
                />
              </div>

              <div className="sm:col-span-2 flex flex-col justify-end">
                {selectedProjectDetails ? (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-bold text-white flex items-center gap-2">
                          <span>{selectedProjectDetails.equipmentName}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${selectedProjectDetails.manufacturingType === 'M'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                            : selectedProjectDetails.manufacturingType === 'Dingli' || selectedProjectDetails.manufacturingType === 'Stackon' || selectedProjectDetails.manufacturingType === 'Trading'
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                            }`}>
                            {selectedProjectDetails.manufacturingType === 'M' ? 'Retrofit Mod' : selectedProjectDetails.manufacturingType === 'Dingli' || selectedProjectDetails.manufacturingType === 'Stackon' || selectedProjectDetails.manufacturingType === 'Trading' ? 'Dealership Traded' : 'In-House Mfg'}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          Part No: {selectedProjectDetails.partNumber || 'AEPL-MHE-001'} &bull; PO Ref: {selectedProjectDetails.customerPoRef || 'Direct'} &bull; PO Value: ₹{selectedProjectDetails.poAmount?.toLocaleString('en-IN') || '0'}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedProjectDetails.status === 'READY'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                        {selectedProjectDetails.status}
                      </span>
                    </div>

                    {selectedProjectDetails.manufacturingType === 'M' && (
                      <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/30 text-[11px] text-purple-300 flex items-start gap-2">
                        <Wrench className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Ready Product Customization / Retrofit:</strong> Base machine (e.g. Standard Hand Pallet Truck / Table Lifter / High Lift Trolley) will be drawn from Central Store inventory under Line 1 of Sub-BOM, and modified on shop floor with custom spares & fabrication sleeves.
                        </div>
                      </div>
                    )}
                    {(selectedProjectDetails.manufacturingType === 'Dingli' || selectedProjectDetails.manufacturingType === 'Stackon' || selectedProjectDetails.manufacturingType === 'Trading') && (
                      <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-[11px] text-cyan-300 flex items-start gap-2">
                        <PackageCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Direct Dealership / Trading Equipment:</strong> 100% finished standard machine from {selectedProjectDetails.manufacturingType}. Maintained in buffer stock at Wagholi central yard. Ready for direct Pre-Dispatch PDI & Delivery Challan dispatch without shop-floor fabrication!
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-slate-500 italic p-2">Select a project above to inspect equipment details</div>
                )}
              </div>
            </div>

            {/* Action Bar for Loading Items */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenSubBomPicker}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-600/20 transition-all"
                >
                  <Boxes className="w-4 h-4" />
                  <span>Pick-Up from Sub-BOM</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddCustomIpItem}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Add Line Item</span>
                </button>
              </div>

              {ipItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIpItems([])}
                  className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All Items</span>
                </button>
              )}
            </div>

            {/* Supply Details Table (Mirrors Udyog ERP Layout) */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs min-w-[1220px] table-fixed">
                <colgroup>
                  <col style={{ width: '50px' }} />
                  <col style={{ width: '170px' }} />
                  <col style={{ width: '220px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '70px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '50px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-950/80">
                    <th className="py-2.5 px-3 w-12 text-center">Sr.</th>
                    <th className="py-2.5 px-4 w-44">Supply Name (Part Code)</th>
                    <th className="py-2.5 px-4">Description / Particulars</th>
                    <th className="py-2.5 px-3 w-28">Category</th>
                    <th className="py-2.5 px-3 w-28 text-right">Central Store Stock</th>
                    <th className="py-2.5 px-3 w-24 text-right">Req. Qty</th>
                    <th className="py-2.5 px-3 w-28 text-center bg-amber-500/10 text-amber-300">Issue Qty *</th>
                    <th className="py-2.5 px-3 w-16 text-center">UOM</th>
                    <th className="py-2.5 px-3 w-24 text-right">Rate (₹)</th>
                    <th className="py-2.5 px-4 w-28 text-right">Amount (₹)</th>
                    <th className="py-2.5 px-3 w-12 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {ipItems.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-10 text-center text-slate-500 font-sans">
                        <Boxes className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-60" />
                        <div className="font-semibold text-slate-400">No Materials Loaded Yet</div>
                        <div className="text-xs text-slate-500 mt-1">
                          Click <strong className="text-amber-400">"Pick-Up from Sub-BOM"</strong> above to auto-load all required steel, hydraulics, and electrical components.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    ipItems.map((item, index) => {
                      const isStockLow = item.storeStock < item.issueQty;
                      return (
                        <tr key={index} className="hover:bg-slate-850/40 text-[11px]">
                          <td className="py-2.5 px-3 text-center text-slate-400 font-bold">{item.srNo}</td>
                          <td className="py-2.5 px-4 font-bold text-amber-400">
                            <input
                              type="text"
                              value={item.partCode}
                              onChange={(e) => handleUpdateIpItem(index, 'partCode', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-amber-300 font-mono"
                            />
                          </td>
                          <td className="py-2.5 px-4 font-sans text-slate-200">
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) => handleUpdateIpItem(index, 'description', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200 font-sans text-xs"
                            />
                          </td>
                          <td className="py-2.5 px-3 font-sans">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span className={`font-bold ${isStockLow ? 'text-rose-400' : 'text-emerald-400'}`}>
                              {item.storeStock}
                            </span>
                            {isStockLow && (
                              <span className="block text-[9px] text-rose-400 font-sans font-semibold">Low Stock</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-300">{item.requiredQty}</td>
                          <td className="py-2.5 px-3 text-center bg-amber-500/5">
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={item.issueQty}
                              onChange={(e) => handleUpdateIpItem(index, 'issueQty', Number(e.target.value))}
                              className="w-20 bg-slate-900 border border-amber-500/40 rounded px-2 py-1 text-center font-bold text-white font-mono"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-400">{item.uom}</td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              step="any"
                              value={item.rate}
                              onChange={(e) => handleUpdateIpItem(index, 'rate', Number(e.target.value))}
                              className="w-20 bg-slate-900 border border-slate-800 rounded px-2 py-1 text-right text-slate-200 font-mono text-xs"
                            />
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-emerald-400">
                            ₹{Number(item.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveIpItem(index)}
                              className="text-slate-500 hover:text-rose-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Totals & Cost Summary Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 gap-4">
              <div className="flex items-center gap-6 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Items:</span>
                  <span className="font-mono font-bold text-white text-sm">{ipItems.length} Parts</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Quantity:</span>
                  <span className="font-mono font-bold text-amber-400 text-sm">
                    {totalIpQuantity.toFixed(2)} Units
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">WIP Value Transferred:</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">
                    ₹{totalIpAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Confirm Issue Action */}
              <button
                type="button"
                onClick={handleSubmitInputVoucher}
                disabled={submittingIp || ipItems.length === 0}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xl shadow-amber-600/20 disabled:opacity-50 transition-all"
              >
                <Check className="w-4 h-4" />
                <span>{submittingIp ? 'Confirming Issue...' : 'Confirm Issue & Deduct Central Store Stock'}</span>
              </button>
            </div>
          </div>

          {/* Past Material Issue Notes (IP) Table */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ArrowDownToLine className="w-4 h-4 text-amber-400" />
                  <span>Recent Material Issue Notes (IP/2627/XXXX)</span>
                </h3>
                <p className="text-xs text-slate-400">Official Aguatech Store Issue Vouchers recorded for Wagholi shop floor</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search IP no, project, party..."
                    value={prodSearchTerm}
                    onChange={(e) => setProdSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                  {prodSearchTerm && (
                    <button onClick={() => setProdSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                  {prodSearchTerm ? `${filteredInputVouchers.length} of ${inputVouchers.length}` : `${inputVouchers.length} Vouchers Issued`}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 glass-panel">
              <table className="w-full text-left text-xs min-w-[1110px] table-fixed">
                <colgroup>
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '240px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '120px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-2.5 px-4">Voucher No.</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-4">Project Number</th>
                    <th className="py-2.5 px-4">Party & Remarks</th>
                    <th className="py-2.5 px-3 text-right">Total Qty</th>
                    <th className="py-2.5 px-4 text-right">Net Amount</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-center">Print Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {filteredInputVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No material issue vouchers found matching "{prodSearchTerm}".
                        <button onClick={() => setProdSearchTerm('')} className="ml-2 text-amber-400 hover:underline font-semibold font-sans">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredInputVouchers.map((v) => {
                      const isTest = (v.remarks && v.remarks.includes('TEST ENTRY')) || v.voucherNumber.includes('0115') || v.voucherNumber.includes('0116');
                      return (
                        <tr key={v.id} className="hover:bg-slate-850/40 text-[11px]">
                          <td className="py-3 px-4 font-bold text-amber-400">
                            <div className="flex items-center gap-1.5">
                              <span>{v.voucherNumber}</span>
                              {isTest && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  🧪 Test
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-400">{new Date(v.date).toLocaleDateString()}</td>
                          <td className="py-3 px-4 font-bold text-cyan-400">{v.projectNumber}</td>
                          <td className="py-3 px-4 font-sans">
                            <div className="text-white font-semibold">{v.partyName}</div>
                            <div className="text-[10px] text-slate-400">{v.remarks || 'Standard production issue'}</div>
                          </td>
                          <td className="py-3 px-3 text-right text-slate-200">{v.totalQuantity}</td>
                          <td className="py-3 px-4 text-right font-bold text-emerald-400">
                            ₹{Number(v.netAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3 text-center font-sans">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              {v.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedPrintIpSlip(v)}
                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[10px] flex items-center gap-1 border border-amber-500/30 transition-colors"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Print Slip</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAuditDeleteVoucher({
                                    isOpen: true,
                                    itemType: 'Store Issue Voucher (IP)',
                                    itemNumber: v.voucherNumber,
                                    partyName: v.partyName,
                                    amount: `₹${Number(v.netAmount || 0).toLocaleString('en-IN')}`,
                                    isTestEntry: Boolean(isTest),
                                    onConfirm: async ({ reasonCategory, reasonText }) => {
                                      await axios.delete(`/api/production/input-vouchers/${v.id}`, {
                                        data: {
                                          reasonCategory,
                                          reason: reasonText,
                                          deletedByName: currentUser?.name || 'Shop Floor Supervisor',
                                          deletedByRole: currentUser?.role || 'PRODUCTION_MANAGER'
                                        }
                                      });
                                      alert(`Store Issue Voucher ${v.voucherNumber} deleted and recorded in Audit Log.`);
                                      fetchData();
                                    }
                                  });
                                }}
                                className="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                                title="Delete Store Issue Voucher (with mandatory audit reason)"
                              >
                                <Trash2 className="w-3 h-3 text-rose-400" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: OUTPUT TO PRODUCTION (FG RECEIPT OP/2627/XXXX)                 */}
      {/* ==================================================================== */}
      {activeTab === 'OUTPUT_PRODUCTION' && (
        <div className="space-y-8 animate-fade-in">
          {/* Main Production Output Generator Card */}
          <div className="glass-panel rounded-2xl p-6 sm:p-7 border border-emerald-500/30 bg-slate-900/60 space-y-6 shadow-xl">
            {/* Header / Info Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                    <ArrowUpFromLine className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>OUTPUT TO PRODUCTION — Finished Goods Handover (OP)</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-mono">
                        Handover to Quality / PDI Yard
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Record completed equipment handover from shop floor, assign serial numbers, and capitalize WIP into Finished Goods
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Voucher Ref:</span>
                <span className="font-mono font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-3 py-1 rounded-lg text-sm">
                  {outputVouchers.length > 0 ? `OP/2627/${String(52 + outputVouchers.length + 1).padStart(4, '0')}` : 'OP/2627/0053'} (Auto)
                </span>
              </div>
            </div>

            {/* Output Metadata Form (Matching Structure to Input Voucher) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Receipt Date</label>
                <input
                  type="date"
                  value={opDate}
                  onChange={(e) => setOpDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Delivering Party Name</label>
                <input
                  type="text"
                  value={opPartyName}
                  onChange={(e) => setOpPartyName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Voucher Type</label>
                <select
                  value={opType}
                  onChange={(e) => setOpType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-semibold"
                >
                  <option value="SELF">SELF (In-House Completed Machine)</option>
                  <option value="SUB_CONTRACTOR">SUB_CONTRACTOR (Outsourced Job Handover)</option>
                  <option value="STOCK_ASSEMBLY">STOCK ASSEMBLY</option>
                </select>
              </div>

              <div>
                <label className="text-emerald-400 font-bold block mb-1">Select Project Number *</label>
                <SearchableSelect
                  value={opProjectNo}
                  accentColor="emerald"
                  placeholder="Search & Select Project Number..."
                  searchPlaceholder="Search project no., customer, equipment..."
                  options={projects.map((p): SearchableOption => {
                    const tag = p.manufacturingType === 'M'
                      ? 'Retrofit / Mod'
                      : p.manufacturingType === 'Dingli' || p.manufacturingType === 'Stackon' || p.manufacturingType === 'Trading'
                        ? 'Dealership'
                        : p.manufacturingType === 'A'
                          ? 'In-House Mfg'
                          : 'Outsourced';
                    return {
                      value: p.projectNumber,
                      code: p.projectNumber,
                      label: p.equipmentName,
                      sublabel: `Client: ${p.customerName}`,
                      badge: tag,
                      badgeColor: 'emerald',
                      keywords: [p.projectNumber, p.equipmentName, p.customerName, tag].filter(Boolean).join(' ')
                    };
                  })}
                  onChange={(val) => handleSelectProjectForOp(val)}
                />
              </div>

              {/* Equipment Model & Specs */}
              <div className="sm:col-span-2">
                <label className="text-slate-400 font-semibold block mb-1">Equipment Name / Model *</label>
                <input
                  type="text"
                  required
                  value={opEquipmentName}
                  onChange={(e) => setOpEquipmentName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-bold"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Internal Part Number</label>
                <input
                  type="text"
                  value={opPartNumber}
                  onChange={(e) => setOpPartNumber(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-amber-300 font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Produced Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={opQuantity}
                  onChange={(e) => setOpQuantity(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono font-bold"
                />
              </div>

              {/* Serial Number & QC Clearance */}
              <div className="sm:col-span-2">
                <label className="text-cyan-400 font-bold block mb-1 flex items-center justify-between">
                  <span>Assigned Machine Serial Number(s) *</span>
                  <button
                    type="button"
                    onClick={() => {
                      const codeClean = (opPartNumber || 'MHE').replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
                      const rand = Math.floor(1000 + Math.random() * 9000);
                      setOpSerialNumbers(`AG-${codeClean}-2026-${rand}`);
                    }}
                    className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-sans"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Regenerate Serial No.</span>
                  </button>
                </label>
                <input
                  type="text"
                  required
                  value={opSerialNumbers}
                  onChange={(e) => setOpSerialNumbers(e.target.value)}
                  placeholder="e.g. AG-LFT-2026-0091"
                  className="w-full bg-slate-900 border border-cyan-500/40 rounded-lg px-3 py-2 text-cyan-300 font-mono font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-emerald-400 font-bold block mb-1">QC Inspection Point / Status</label>
                <select
                  value={opQcStatus}
                  onChange={(e) => setOpQcStatus(e.target.value)}
                  className="w-full bg-slate-900 border border-emerald-500/40 rounded-lg px-3 py-2 text-emerald-300 font-semibold"
                >
                  <option value="PASSED (125% Static Proof Load & Pressure Hold Test Cleared)">
                    PASSED (125% Static Proof Load & Pressure Hold Test Cleared)
                  </option>
                  <option value="READY FOR PDI & ENDURANCE RUN">READY FOR PDI & ENDURANCE RUN</option>
                  <option value="INSPECTION IN PROGRESS">INSPECTION IN PROGRESS</option>
                </select>
              </div>

              {/* Cost & Destination */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Capitalized WIP Cost (₹)</label>
                <input
                  type="number"
                  value={opTransferredCost}
                  onChange={(e) => setOpTransferredCost(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-emerald-400 font-mono font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-slate-400 font-semibold block mb-1">Destination Location / Yard</label>
                <input
                  type="text"
                  value={opDestinationBay}
                  onChange={(e) => setOpDestinationBay(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-200"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">PDI QC Inspector</label>
                <input
                  type="text"
                  value={opInspectedBy}
                  onChange={(e) => setOpInspectedBy(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-200"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="text-slate-400 font-semibold block mb-1">Technical Verification & Handover Remarks</label>
                <textarea
                  rows={2}
                  value={opRemarks}
                  onChange={(e) => setOpRemarks(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-slate-200"
                />
              </div>
            </div>

            {/* Confirm Output Action Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 gap-4">
              <div className="flex items-center gap-6 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Project:</span>
                  <span className="font-mono font-bold text-cyan-400 text-sm">{opProjectNo}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Finished Quantity:</span>
                  <span className="font-mono font-bold text-white text-sm">{opQuantity} Machine Unit</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Capitalized Asset Value:</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">
                    ₹{Number(opTransferredCost || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmitOutputVoucher}
                disabled={submittingOp}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/20 disabled:opacity-50 transition-all"
              >
                <PackageCheck className="w-4 h-4" />
                <span>{submittingOp ? 'Recording Handover...' : 'Confirm Production Output & Handover to QC'}</span>
              </button>
            </div>
          </div>

          {/* Past Production Output Notes (OP) Table */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ArrowUpFromLine className="w-4 h-4 text-emerald-400" />
                  <span>Recent Production Output Notes (OP/2627/XXXX)</span>
                </h3>
                <p className="text-xs text-slate-400">Official Aguatech Finished Goods Receipts recorded from shop floor</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search OP no, equipment, S/N..."
                    value={prodSearchTerm}
                    onChange={(e) => setProdSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  {prodSearchTerm && (
                    <button onClick={() => setProdSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                  {prodSearchTerm ? `${filteredOutputVouchers.length} of ${outputVouchers.length}` : `${outputVouchers.length} Vouchers Recorded`}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 glass-panel">
              <table className="w-full text-left text-xs min-w-[1110px] table-fixed">
                <colgroup>
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '240px' }} />
                  <col style={{ width: '80px' }} />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '110px' }} />
                  <col style={{ width: '120px' }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                    <th className="py-2.5 px-4">Voucher No.</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-4">Project Number</th>
                    <th className="py-2.5 px-4">Equipment & Serial No.</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-4 text-right">Capitalized WIP</th>
                    <th className="py-2.5 px-3 text-center">QC Status</th>
                    <th className="py-2.5 px-3 text-center">Print Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {filteredOutputVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No production output vouchers found matching "{prodSearchTerm}".
                        <button onClick={() => setProdSearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold font-sans">
                          Clear Filter
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredOutputVouchers.map((v) => {
                      const isTest = (v.equipmentName && (v.equipmentName.includes('MOD') || v.equipmentName.includes('Custom') || v.equipmentName.includes('Dingli'))) || v.voucherNumber.includes('0054') || v.voucherNumber.includes('0055');
                      return (
                        <tr key={v.id} className="hover:bg-slate-850/40 text-[11px]">
                          <td className="py-3 px-4 font-bold text-emerald-400">
                            <div className="flex items-center gap-1.5">
                              <span>{v.voucherNumber}</span>
                              {isTest && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  🧪 Test
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-400">{new Date(v.date).toLocaleDateString()}</td>
                          <td className="py-3 px-4 font-bold text-cyan-400">{v.projectNumber}</td>
                          <td className="py-3 px-4 font-sans">
                            <div className="text-white font-semibold">{v.equipmentName}</div>
                            <div className="text-[10px] text-cyan-300 font-mono">
                              S/N: {v.serials?.join(', ') || 'AG-MHE-2026-001'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center text-slate-200">{v.quantity}</td>
                          <td className="py-3 px-4 text-right font-bold text-emerald-400">
                            ₹{Number(v.transferredCost || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-3 text-center font-sans">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              {v.qcStatus?.split(' ')[0] || 'PASSED'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedPrintOpSlip(v)}
                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-[10px] flex items-center gap-1 border border-emerald-500/30 transition-colors"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Print Note</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAuditDeleteVoucher({
                                    isOpen: true,
                                    itemType: 'Production Output Receipt (OP)',
                                    itemNumber: v.voucherNumber,
                                    partyName: v.partyName || v.equipmentName,
                                    amount: `₹${Number(v.transferredCost || 0).toLocaleString('en-IN')}`,
                                    isTestEntry: Boolean(isTest),
                                    onConfirm: async ({ reasonCategory, reasonText }) => {
                                      await axios.delete(`/api/production/output-vouchers/${v.id}`, {
                                        data: {
                                          reasonCategory,
                                          reason: reasonText,
                                          deletedByName: currentUser?.name || 'Shop Floor Supervisor',
                                          deletedByRole: currentUser?.role || 'PRODUCTION_MANAGER'
                                        }
                                      });
                                      alert(`Output Voucher ${v.voucherNumber} deleted and recorded in Audit Log.`);
                                      fetchData();
                                    }
                                  });
                                }}
                                className="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors"
                                title="Delete Output Voucher (with mandatory audit reason)"
                              >
                                <Trash2 className="w-3 h-3 text-rose-400" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: ACTIVE WORK ORDERS & JOB CARDS                                */}
      {/* ==================================================================== */}
      {activeTab === 'JOB_CARDS' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Hammer className="w-4 h-4 text-cyan-400" />
                <span>Active Shop Floor Work Orders & Job Cards</span>
              </h3>
              <p className="text-xs text-slate-400">Track real-time engineering fabrication stages, traveller cards and supervisory sign-offs</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search WO no, project, part, client..."
                  value={prodSearchTerm}
                  onChange={(e) => setProdSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {prodSearchTerm && (
                  <button onClick={() => setProdSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                {prodSearchTerm ? `${filteredWorkOrders.length} of ${workOrders.length}` : `${workOrders.length} In Progress`}
              </span>
            </div>
          </div>

          {filteredWorkOrders.length === 0 ? (
            <div className="p-12 text-center text-slate-500 glass-panel rounded-2xl border border-slate-800">
              No work orders found matching "{prodSearchTerm}".
              <button onClick={() => setProdSearchTerm('')} className="ml-2 text-cyan-400 hover:underline font-semibold font-sans">
                Clear Filter
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredWorkOrders.map((wo) => {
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

                        <button
                          type="button"
                          onClick={() => handleOpenEditWo(wo)}
                          title="Edit Work Order"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteWo(wo)}
                          title="Delete / Void Work Order (with audit log)"
                          className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition"
                        >
                          <Trash2 className="w-4 h-4" />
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
                              className={`p-2 rounded-xl text-center border transition-all text-xs ${isPassed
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
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: BILL OF MATERIALS (BOM) EXPLORER                             */}
      {/* ==================================================================== */}
      {activeTab === 'BOM' && (
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Multi-Level Engineering Bill of Materials (BOM) & Sub-BOM Catalog</span>
              </h3>
              <p className="text-xs text-slate-400">
                Component breakdown categorized into Raw Materials, Machining, Laser Profiles, Hydraulics, and Electricals
              </p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search BOM no, item, component..."
                  value={prodSearchTerm}
                  onChange={(e) => setProdSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
                {prodSearchTerm && (
                  <button onClick={() => setProdSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                {prodSearchTerm ? `${filteredBoms.length} of ${boms.length}` : `${boms.length} BOMs`}
              </span>
            </div>
          </div>

          {filteredBoms.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No BOM items found matching "{prodSearchTerm}".
              <button onClick={() => setProdSearchTerm('')} className="ml-2 text-purple-400 hover:underline font-semibold font-sans">
                Clear Filter
              </button>
            </div>
          ) : (
            filteredBoms.map((b) => (
              <div key={b.id} className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{b.name}</span>
                  <span className="text-slate-400">Linked Equipment: {b.product?.name}</span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs min-w-[880px] table-fixed">
                    <colgroup>
                      <col style={{ width: '140px' }} />
                      <col style={{ width: '250px' }} />
                      <col style={{ width: '140px' }} />
                      <col style={{ width: '120px' }} />
                      <col style={{ width: '90px' }} />
                      <col style={{ width: '140px' }} />
                    </colgroup>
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
            ))
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-BOM PICK-UP MODAL                                                */}
      {/* ==================================================================== */}
      {subBomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#0f172a] border border-amber-500/40 rounded-2xl shadow-2xl p-6 space-y-5 my-8 max-h-[85vh] overflow-y-auto text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Pick-Up Material from Sub-BOM</h3>
                <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono">
                  {selectedProjectNo}
                </span>
              </div>
              <button onClick={() => setSubBomModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingSubBom ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <RefreshCw className="w-6 h-6 text-amber-400 animate-spin mx-auto mb-2" />
                <span>Loading Sub-BOM Catalog and Wagholi central store stock levels...</span>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Sub-BOM Category Selector */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1.5">Select Sub-BOM Scope:</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { code: 'ALL', label: 'All Sub-BOMs (Full Machine)' },
                      { code: 'RAW_MATERIAL', label: 'Raw Material List' },
                      { code: 'MACHINING', label: 'Machining Parts' },
                      { code: 'LASER_CUTTING', label: 'Laser Cutting & Bending' },
                      { code: 'HYDRAULIC', label: 'Hydraulics List' },
                      { code: 'ELECTRICAL', label: 'Electricals List' },
                      { code: 'STANDARD_PARTS', label: 'Standard Parts & Rollers' },
                      { code: 'CONSUMABLES', label: 'Consumables & Finish' }
                    ].map((cat) => (
                      <button
                        key={cat.code}
                        type="button"
                        onClick={() => setSelectedSubBomCategory(cat.code)}
                        className={`p-2 rounded-xl text-left border transition-all text-xs font-semibold ${selectedSubBomCategory === cat.code
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview of items to be loaded */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Items in selection:{' '}
                      <strong className="text-white">
                        {selectedSubBomCategory === 'ALL'
                          ? availableSubBoms.length
                          : availableSubBoms.filter(i => i.category === selectedSubBomCategory).length}
                      </strong>{' '}
                      parts
                    </span>
                    <span className="text-emerald-400 font-mono">Verified Against Wagholi Stock</span>
                  </div>

                  <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-2 space-y-1">
                    {(selectedSubBomCategory === 'ALL'
                      ? availableSubBoms
                      : availableSubBoms.filter(i => i.category === selectedSubBomCategory)
                    ).map((itm, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded bg-slate-900/60 text-[11px] font-mono">
                        <div className="flex items-center gap-2">
                          <span className="text-amber-400 font-bold">{itm.partCode}</span>
                          <span className="text-slate-300 font-sans truncate max-w-xs">{itm.description}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-400 font-sans">Stock: {itm.storeStock} {itm.uom}</span>
                          <span className="text-white font-bold">Req: {itm.requiredQty} {itm.uom}</span>
                          <span className="text-emerald-400">₹{itm.unitRate}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSubBomModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSubBomPickup}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold shadow-lg shadow-amber-600/20"
                  >
                    Load Items to Issue Table
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PRINTABLE MATERIAL ISSUE NOTE (IP/2627/XXXX) MODAL                   */}
      {/* ==================================================================== */}
      {selectedPrintIpSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-slate-900 border border-amber-500/30 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto text-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-700 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Store Material Issue Note: {selectedPrintIpSlip.voucherNumber}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {selectedPrintIpSlip.status}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('ip-slip-printable-document', `Store_Material_Issue_Note_${selectedPrintIpSlip.voucherNumber}`)}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPrintIpSlip(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Sheet - Clean Official A4 White Paper Design */}
            <div id="ip-slip-printable-document" className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 text-xs print-document-sheet shadow-sm">
              {/* Header Letterhead */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <div className="text-xl font-black text-slate-900 tracking-wider flex items-center gap-2">
                      <span className="text-blue-700">AGUATECH</span> ENGINEERS PVT. LTD.
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      Heavy MHE Fabrication & Assembly Plant &bull; Gat No. 124, Wagholi Works, Pune - 412207
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      Central Store Division &bull; ISO 9001:2015 &bull; GSTIN: 27AAWCA1592J1Z2
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-900 border border-amber-400 px-3 py-1 rounded bg-amber-50 inline-block font-mono">
                    STORE MATERIAL ISSUE NOTE (IP)
                  </div>
                  <div className="mt-2 text-xs">
                    <span className="text-slate-600 font-semibold">Transaction No:</span>{' '}
                    <strong className="text-slate-900 font-mono">{selectedPrintIpSlip.voucherNumber}</strong>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-600 font-semibold">Issue Date:</span>{' '}
                    <span className="font-mono text-slate-900">{new Date(selectedPrintIpSlip.date).toLocaleDateString('en-GB')}</span>
                  </div>
                </div>
              </div>

              {/* Transaction Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-300 text-[11px]">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PROJECT NUMBER:</span>
                  <span className="font-mono font-bold text-blue-900 text-xs">{selectedPrintIpSlip.projectNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PARTY NAME:</span>
                  <span className="font-bold text-slate-900 text-xs">{selectedPrintIpSlip.partyName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">TRANSACTION TYPE:</span>
                  <span className="font-mono font-semibold text-slate-800">{selectedPrintIpSlip.type}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PROCESS STAGE:</span>
                  <span className="font-bold text-amber-800 text-xs">{selectedPrintIpSlip.processStage || 'FABRICATION & ASSEMBLY'}</span>
                </div>
                <div className="sm:col-span-4 border-t border-slate-200 pt-2 mt-1">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">REMARKS / REFERENCE:</span>
                  <span className="text-slate-800 italic">{selectedPrintIpSlip.remarks || 'Material issued for production against approved Sub-BOM'}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <span className="font-bold text-slate-900 uppercase text-[11px] tracking-wider block">
                  Material Supply Details:
                </span>
                <div className="overflow-x-auto rounded-lg border border-slate-300">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-800 text-[11px] uppercase tracking-wider border-b border-slate-300 font-bold">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center border-r border-slate-300">Sr.</th>
                        <th className="py-2.5 px-3 border-r border-slate-300">Part Code</th>
                        <th className="py-2.5 px-3 border-r border-slate-300">Description</th>
                        <th className="py-2.5 px-3 text-center border-r border-slate-300">UOM</th>
                        <th className="py-2.5 px-3 text-right border-r border-slate-300">Issue Qty</th>
                        <th className="py-2.5 px-3 text-right border-r border-slate-300">Rate (₹)</th>
                        <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px] text-slate-900">
                      {(selectedPrintIpSlip.items || []).map((itm: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center text-slate-600 border-r border-slate-200">{idx + 1}</td>
                          <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-200">{itm.partCode}</td>
                          <td className="py-2 px-3 font-sans text-slate-800 border-r border-slate-200">{itm.description}</td>
                          <td className="py-2 px-3 text-center text-slate-700 font-sans border-r border-slate-200">{itm.uom}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900 border-r border-slate-200">{itm.issueQty}</td>
                          <td className="py-2 px-3 text-right text-slate-800 border-r border-slate-200">{Number(itm.rate).toFixed(2)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">
                            {Number(itm.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 font-mono font-bold border-t-2 border-slate-300 text-slate-900">
                      <tr>
                        <td colSpan={4} className="py-2.5 px-3 text-right uppercase text-slate-700 font-sans border-r border-slate-300">
                          Totals:
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-900 border-r border-slate-300">
                          {selectedPrintIpSlip.totalQuantity}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-700 border-r border-slate-300">Line Total:</td>
                        <td className="py-2.5 px-3 text-right text-slate-900 text-sm">
                          ₹{Number(selectedPrintIpSlip.netAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Sign-offs */}
              <div className="grid grid-cols-3 pt-8 border-t border-slate-300 text-xs">
                <div>
                  <div className="text-slate-600 font-semibold">Issued By (Store Keeper):</div>
                  <div className="font-bold text-slate-900 mt-1">{selectedPrintIpSlip.issuedBy || 'Adarsh (Central Store)'}</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-36 my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Wagholi Central Store</div>
                </div>
                <div className="text-center">
                  <div className="text-slate-600 font-semibold">Received By (Shop Floor):</div>
                  <div className="font-bold text-slate-900 mt-1">{selectedPrintIpSlip.receivedBy || 'Rajesh Patil'}</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-36 mx-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Assembly Shop Lead</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-600 font-semibold">Verified By (Works Head):</div>
                  <div className="font-bold text-slate-900 mt-1">AGUATECH PRODUCTION</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-36 ml-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Plant Operations Sign</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PRINTABLE PRODUCTION OUTPUT NOTE (OP/2627/XXXX) MODAL                */}
      {/* ==================================================================== */}
      {selectedPrintOpSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto text-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-700 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Production Output Receipt: {selectedPrintOpSlip.voucherNumber}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {selectedPrintOpSlip.status}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('op-slip-printable-document', `Production_Output_${selectedPrintOpSlip.voucherNumber}`)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Note</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPrintOpSlip(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Sheet - Clean Official A4 White Paper Design */}
            <div id="op-slip-printable-document" className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 text-xs print-document-sheet shadow-sm">
              {/* Header Letterhead */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <div className="text-xl font-black text-slate-900 tracking-wider flex items-center gap-2">
                      <span className="text-emerald-700">AGUATECH</span> ENGINEERS PVT. LTD.
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      Heavy MHE Fabrication & Assembly Plant &bull; Gat No. 124, Wagholi Works, Pune - 412207
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      Quality Assurance & Dispatch Division &bull; ISO 9001:2015 &bull; GSTIN: 27AAWCA1592J1Z2
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-900 border border-emerald-400 px-3 py-1 rounded bg-emerald-50 inline-block font-mono">
                    PRODUCTION OUTPUT / FG HANDOVER NOTE (OP)
                  </div>
                  <div className="mt-2 text-xs">
                    <span className="text-slate-600 font-semibold">Transaction No:</span>{' '}
                    <strong className="text-slate-900 font-mono">{selectedPrintOpSlip.voucherNumber}</strong>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-600 font-semibold">Receipt Date:</span>{' '}
                    <span className="font-mono text-slate-900">{new Date(selectedPrintOpSlip.date).toLocaleDateString('en-GB')}</span>
                  </div>
                </div>
              </div>

              {/* Machine Handover Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-300 text-[11px]">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PROJECT NUMBER:</span>
                  <span className="font-mono font-bold text-blue-900 text-xs">{selectedPrintOpSlip.projectNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PART NUMBER:</span>
                  <span className="font-mono font-bold text-amber-900 text-xs">{selectedPrintOpSlip.partNumber || 'AEPL-MHE-001'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">COMPLETED QUANTITY:</span>
                  <span className="font-bold text-slate-900 text-xs">{selectedPrintOpSlip.quantity} Unit(s)</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">DESTINATION YARD:</span>
                  <span className="font-semibold text-slate-800">{selectedPrintOpSlip.destinationBay}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">EQUIPMENT MODEL & TYPE:</span>
                  <span className="font-bold text-slate-900 text-xs">{selectedPrintOpSlip.equipmentName}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">SERIAL NUMBER(S) ASSIGNED:</span>
                  <span className="font-mono font-bold text-blue-900 text-xs">{selectedPrintOpSlip.serials?.join(', ') || 'N/A'}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">QC INSPECTION CLEARANCE:</span>
                  <span className="font-bold text-emerald-800">{selectedPrintOpSlip.qcStatus}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">CAPITALIZED WIP VALUE:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    ₹{Number(selectedPrintOpSlip.transferredCost || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="sm:col-span-4 border-t border-slate-200 pt-2 mt-1">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">TESTING & VERIFICATION NOTES:</span>
                  <span className="text-slate-800 italic">{selectedPrintOpSlip.remarks}</span>
                </div>
              </div>

              {/* Quality Inspection Checkpoints Clearance Block */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-300 text-[11px]">
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-900 uppercase text-[10px] border-b border-slate-200 pb-1">Mechanical & Structural Inspection:</div>
                  <div className="text-slate-800 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Structure squareness, weld integrity & PU paint DFT verified</div>
                  <div className="text-slate-800 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Pin tolerances and bearing alignments smooth with zero friction</div>
                  <div className="text-slate-800 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Mast guide rollers and safety stops operational</div>
                </div>
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-900 uppercase text-[10px] border-b border-slate-200 pb-1">Hydraulic & Electrical PDI:</div>
                  <div className="text-slate-800 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> 125% Static Proof Load Test: Held for 10 mins with zero creep</div>
                  <div className="text-slate-800 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Hydraulic relief valve set to 165 Bar, velocity fuse checked</div>
                  <div className="text-slate-800 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Emergency stop & deadman switch trip tests PASSED</div>
                </div>
              </div>

              {/* Sign-offs */}
              <div className="grid grid-cols-3 pt-8 border-t border-slate-300 text-xs">
                <div>
                  <div className="text-slate-600 font-semibold">Shop Floor Supervisor:</div>
                  <div className="font-bold text-slate-900 mt-1">{selectedPrintOpSlip.supervisor || 'Rajesh Patil'}</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-36 my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Wagholi Production Shop</div>
                </div>
                <div className="text-center">
                  <div className="text-slate-600 font-semibold">QA Lead / PDI Inspector:</div>
                  <div className="font-bold text-slate-900 mt-1">{selectedPrintOpSlip.inspectedBy || 'Yogesh Patil (QA Lead)'}</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-36 mx-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">PDI Inspection Stamp & Sign</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-600 font-semibold">Works Director:</div>
                  <div className="font-bold text-slate-900 mt-1">AGUATECH ENTERPRISE</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-36 ml-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Dispatch Clearance Sign</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
                <SearchableSelect
                  value={productId}
                  accentColor="blue"
                  placeholder="Search & Select Equipment Model..."
                  searchPlaceholder="Search model code, equipment name, category..."
                  options={products.map((p): SearchableOption => ({
                    value: p.id,
                    code: p.itemCode,
                    label: p.name,
                    sublabel: [p.category, p.hsnCode ? `HSN ${p.hsnCode}` : ''].filter(Boolean).join(' • '),
                    badge: p.category || 'MHE',
                    badgeColor: 'blue',
                    meta: p.basePrice ? `₹${p.basePrice.toLocaleString('en-IN')}` : undefined,
                    keywords: [p.itemCode, p.name, p.category, p.hsnCode].filter(Boolean).join(' ')
                  }))}
                  onChange={(val) => setProductId(val)}
                />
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
            <div className="flex items-center justify-between pb-4 border-b border-slate-700 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Shop Floor Job Card: {selectedPrintJobCard.workOrderNumber}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  {selectedPrintJobCard.currentStage}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printIsolatedElement('jobcard-printable-document', `Job_Card_${selectedPrintJobCard.workOrderNumber}`)}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Job Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPrintJobCard(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Sheet - Clean Official A4 White Paper Design */}
            <div id="jobcard-printable-document" className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 text-xs print-document-sheet shadow-sm">
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900">
                <div className="flex items-center gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <div className="text-xl font-black text-slate-900 tracking-wider flex items-center gap-2">
                      <span className="text-blue-700">AGUATECH</span> ENGINEERS PVT. LTD.
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      Heavy MHE Fabrication & Assembly Plant &bull; Gat No. 124, Wagholi Works, Pune - 412207
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      ISO 9001:2015 Certified Manufacturing Facility &bull; CIN: U29100PN2021PTC206352
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-900 border border-blue-400 px-3 py-1 rounded bg-blue-50 inline-block font-mono">
                    SHOP FLOOR JOB CARD & ROUTING TRAVELLER
                  </div>
                  <div className="mt-2 text-xs">
                    <span className="text-slate-600 font-semibold">Card Ref:</span> <strong className="text-slate-900 font-mono">JC-{selectedPrintJobCard.workOrderNumber}</strong>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-600 font-semibold">Issue Date:</span> <span className="font-mono text-slate-900">{new Date().toLocaleDateString('en-GB')}</span>
                  </div>
                </div>
              </div>

              {/* Manufacturing Job Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-300 text-[11px]">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PROJECT NUMBER:</span>
                  <span className="font-mono font-bold text-blue-900 text-xs">{selectedPrintJobCard.projectNumber || 'AEPL/26-27/0135'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">PART NUMBER:</span>
                  <span className="font-mono font-bold text-amber-900 text-xs">{selectedPrintJobCard.partNumber || selectedPrintJobCard.product?.itemCode || 'MHE-PART-01'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">SALES ORDER REF:</span>
                  <span className="font-mono font-semibold text-slate-800">{selectedPrintJobCard.salesOrder?.orderNumber || 'SO-2026-0046'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">BATCH QUANTITY:</span>
                  <span className="font-bold text-emerald-800 text-xs">{selectedPrintJobCard.quantity} Unit(s)</span>
                </div>
                <div className="sm:col-span-2 border-t border-slate-200 pt-2 mt-1">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">CUSTOMER & PO REF:</span>
                  <span className="font-bold text-slate-900">{selectedPrintJobCard.customerName || 'M/s NLMK India Coating Pvt. Ltd.'}</span>
                </div>
                <div className="sm:col-span-2 border-t border-slate-200 pt-2 mt-1">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">EQUIPMENT MODEL & SPECS:</span>
                  <span className="font-bold text-blue-900">{selectedPrintJobCard.product?.name || 'Heavy Material Handling Equipment'}</span>
                </div>
              </div>

              {/* Routing Stages & Sign-offs */}
              <div className="space-y-2">
                <span className="font-bold text-slate-900 uppercase text-[11px] tracking-wider block">
                  Shop Floor Production Routing Sign-Offs:
                </span>
                <table className="w-full text-left text-xs border border-slate-300">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">Process Stage</th>
                      <th className="p-2 border-r border-slate-300">Workstation / Bay</th>
                      <th className="p-2 border-r border-slate-300">Operator Sign</th>
                      <th className="p-2">Supervisor QC Sign</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-[11px] text-slate-900">
                    <tr>
                      <td className="p-2 border-r border-slate-200 font-bold">1. Material Cutting & Prep</td>
                      <td className="p-2 border-r border-slate-200 font-mono">B-101 (Bandsaw / Laser)</td>
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-600">Verified</td>
                      <td className="p-2 font-mono text-emerald-700 font-bold">Passed QC</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-200 font-bold">2. Fabrication & Welding</td>
                      <td className="p-2 border-r border-slate-200 font-mono">B-102 (MIG Weld Fixture)</td>
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-600">Weld Complete</td>
                      <td className="p-2 font-mono text-emerald-700 font-bold">Passed NDT</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-200 font-bold">3. Machining & Boring</td>
                      <td className="p-2 border-r border-slate-200 font-mono">B-104 (Horizontal Borer)</td>
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-600">Tolerances Met</td>
                      <td className="p-2 font-mono text-emerald-700 font-bold">Cleared (H7/p6)</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-200 font-bold">4. Surface Treatment & Paint</td>
                      <td className="p-2 border-r border-slate-200 font-mono">B-201 (Shot Blast / PU)</td>
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-600">80 Micron DFT</td>
                      <td className="p-2 font-mono text-emerald-700 font-bold">Passed Adhesion</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-200 font-bold">5. Assembly & PDI Load Test</td>
                      <td className="p-2 border-r border-slate-200 font-mono">B-301 (Final Integration)</td>
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-600">Commissioned</td>
                      <td className="p-2 font-mono text-emerald-700 font-bold">125% Test Passed</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Authorized Plant Signatures */}
              <div className="grid grid-cols-2 pt-6 border-t border-slate-300 text-xs">
                <div>
                  <div className="text-slate-600 font-semibold">Production In-Charge:</div>
                  <div className="font-bold text-slate-900 mt-1">Shop Floor Operations Lead</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-44 my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Aguatech Wagholi Plant</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-600 font-semibold">Plant Head / Works Manager:</div>
                  <div className="font-bold text-slate-900 mt-1">For Aguatech Engineers Pvt. Ltd.</div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-44 ml-auto my-2" />
                  <div className="text-[10px] text-slate-500 font-mono">Authorized Signatory</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit-Logged Production Voucher Deletion Modal */}
      {auditDeleteVoucher && (
        <DeleteAuditModal
          isOpen={auditDeleteVoucher.isOpen}
          onClose={() => setAuditDeleteVoucher(null)}
          onConfirm={auditDeleteVoucher.onConfirm}
          itemType={auditDeleteVoucher.itemType}
          itemNumber={auditDeleteVoucher.itemNumber}
          partyName={auditDeleteVoucher.partyName}
          amount={auditDeleteVoucher.amount}
          isTestEntry={auditDeleteVoucher.isTestEntry}
        />
      )}

      {/* Edit Work Order Modal */}
      {editingWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Edit Work Order {editingWo.workOrderNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingWo(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditWo} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Target Completion Date</label>
                  <input
                    type="date"
                    value={editWoForm.targetDate}
                    onChange={(e) => setEditWoForm({ ...editWoForm, targetDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Shop Supervisor</label>
                  <input
                    type="text"
                    value={editWoForm.supervisor}
                    onChange={(e) => setEditWoForm({ ...editWoForm, supervisor: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Current Routing Stage</label>
                <select
                  value={editWoForm.currentStage}
                  onChange={(e) => setEditWoForm({ ...editWoForm, currentStage: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-500 focus:outline-none"
                >
                  {stages.map((stg) => (
                    <option key={stg} value={stg}>{stg}</option>
                  ))}
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Supervisor Notes / Revisions</label>
                <textarea
                  rows={2}
                  value={editWoForm.notes}
                  onChange={(e) => setEditWoForm({ ...editWoForm, notes: e.target.value })}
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
                  placeholder="e.g. Rescheduled target date / re-assigned supervisor"
                  value={editWoForm.editReason}
                  onChange={(e) => setEditWoForm({ ...editWoForm, editReason: e.target.value })}
                  className="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 text-white focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingWo(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save Work Order Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
