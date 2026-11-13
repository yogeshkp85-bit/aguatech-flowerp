import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  Boxes, 
  Truck, 
  ShieldCheck, 
  Search, 
  Plus, 
  Hash, 
  X,
  Edit3,
  Trash2,
  RefreshCw,
  Layers,
  Wrench,
  Cpu,
  Eye,
  AlertTriangle,
  Building,
  CheckCircle2,
  Filter
} from 'lucide-react';
import { MachineSerialNumber, Product, InventoryItem, InventoryCategorySummary } from '../types';
import { DeleteAuditModal } from '../components/DeleteAuditModal';

export const InventoryView: React.FC = () => {
  // Main View Navigation
  const [activeTab, setActiveTab] = useState<'MATERIALS' | 'SERIALS'>('MATERIALS');

  // ==========================================
  // 1. RAW MATERIALS & ENGINEERING STORES
  // ==========================================
  const [materials, setMaterials] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<InventoryCategorySummary[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [materialSearch, setMaterialSearch] = useState<string>('');
  const [loadingMaterials, setLoadingMaterials] = useState<boolean>(false);
  const [isSyncingCatalog, setIsSyncingCatalog] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  // Material Modals
  const [inspectingMaterial, setInspectingMaterial] = useState<InventoryItem | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<InventoryItem | null>(null);
  const [deletingMaterial, setDeletingMaterial] = useState<InventoryItem | null>(null);
  const [isAddingMaterial, setIsAddingMaterial] = useState<boolean>(false);

  // Edit / Add Form State
  const [materialForm, setMaterialForm] = useState({
    itemCode: '',
    name: '',
    category: 'RAW_MATERIAL',
    goodsType: 'Raw Material',
    description: '',
    warehouseLocation: 'Bay A - Steel Yard',
    currentStock: 0,
    unit: 'NOS',
    salesUnit: 'NOS',
    purchaseUnit: 'NOS',
    unitCost: 0,
    sellingPrice: 0,
    reorderLevel: 5,
    hsnCode: '',
    gstrUom: 'NOS',
    alias: '',
    editReason: ''
  });

  // ==========================================
  // 2. FINISHED MACHINE SERIAL NUMBERS
  // ==========================================
  const [serials, setSerials] = useState<MachineSerialNumber[]>([]);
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
    fetchMaterials();
    fetchCategories();
    fetchSerials();
  }, []);

  const fetchMaterials = async () => {
    setLoadingMaterials(true);
    try {
      const res = await axios.get('/api/inventory/items');
      if (res.data?.items) {
        setMaterials(res.data.items);
      }
    } catch (err) {
      console.error('Failed to fetch inventory items:', err);
    } finally {
      setLoadingMaterials(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axios.get('/api/inventory/categories');
      if (res.data?.categories) {
        setCategories(res.data.categories);
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const fetchSerials = async () => {
    try {
      const res = await axios.get('/api/inventory/serials');
      if (res.data.serials) setSerials(res.data.serials);
    } catch (err) {
      console.error('Failed to fetch serials:', err);
    }
  };

  const handleSyncCatalog = async () => {
    if (!window.confirm('Re-run automated ingestion of the 2026 ERP Engineering Material & Spares Catalog? All existing items will be safely refreshed.')) return;
    setIsSyncingCatalog(true);
    setSyncFeedback(null);
    try {
      const res = await axios.post('/api/inventory/migrate-materials-catalog');
      setSyncFeedback(res.data?.message || 'Ingestion complete!');
      await fetchMaterials();
      await fetchCategories();
      setTimeout(() => setSyncFeedback(null), 6000);
    } catch (err: any) {
      alert(`Catalog sync error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSyncingCatalog(false);
    }
  };

  const handleOpenEditMaterial = (item: InventoryItem) => {
    setEditingMaterial(item);
    setMaterialForm({
      itemCode: item.itemCode,
      name: item.name,
      category: item.category,
      goodsType: item.goodsType || 'Raw Material',
      description: item.description || '',
      warehouseLocation: item.warehouseLocation || 'Wagholi Central Stores',
      currentStock: item.currentStock || 0,
      unit: item.unit || 'NOS',
      salesUnit: item.salesUnit || item.unit || 'NOS',
      purchaseUnit: item.purchaseUnit || item.unit || 'NOS',
      unitCost: item.unitCost || 0,
      sellingPrice: item.sellingPrice || 0,
      reorderLevel: item.reorderLevel || 5,
      hsnCode: item.hsnCode || '',
      gstrUom: item.gstrUom || item.unit || 'NOS',
      alias: item.alias || '',
      editReason: ''
    });
  };

  const handleSaveEditMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMaterial) return;
    try {
      await axios.put(`/api/inventory/items/${editingMaterial.id}`, materialForm);
      setEditingMaterial(null);
      await fetchMaterials();
      await fetchCategories();
    } catch (err: any) {
      alert(`Failed to update material: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSaveNewMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialForm.name.trim()) {
      alert('Please enter material name');
      return;
    }
    try {
      await axios.post('/api/inventory/items', materialForm);
      setIsAddingMaterial(false);
      await fetchMaterials();
      await fetchCategories();
    } catch (err: any) {
      alert(`Failed to add material: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteMaterial = async (auditData: { reasonCategory: string; reasonText: string }) => {
    if (!deletingMaterial) return;
    try {
      await axios.delete(`/api/inventory/items/${deletingMaterial.id}`, {
        data: {
          reason: auditData.reasonText || auditData.reasonCategory,
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: 'Stores & Production Lead',
          deletedByRole: 'INVENTORY'
        }
      });
      setDeletingMaterial(null);
      await fetchMaterials();
      await fetchCategories();
    } catch (err: any) {
      alert(`Failed to delete material: ${err.response?.data?.error || err.message}`);
    }
  };

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    return materials.filter((itm) => {
      const matchCat = selectedCategory === 'ALL' || itm.category === selectedCategory;
      if (!matchCat) return false;
      if (!materialSearch.trim()) return true;
      const q = materialSearch.toLowerCase();
      return (
        itm.itemCode?.toLowerCase().includes(q) ||
        itm.name?.toLowerCase().includes(q) ||
        itm.description?.toLowerCase().includes(q) ||
        itm.hsnCode?.toLowerCase().includes(q) ||
        itm.warehouseLocation?.toLowerCase().includes(q) ||
        itm.alias?.toLowerCase().includes(q)
      );
    });
  }, [materials, selectedCategory, materialSearch]);

  // Statistics for materials
  const totalStockCount = useMemo(() => {
    return materials.reduce((acc, m) => acc + (m.currentStock || 0), 0);
  }, [materials]);

  const inStockItemsCount = useMemo(() => {
    return materials.filter(m => (m.currentStock || 0) > 0).length;
  }, [materials]);

  // ==========================================
  // DISPATCH & SERIAL ACTIONS
  // ==========================================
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
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Boxes className="w-6 h-6 text-emerald-400" />
              <span>Stores & Engineering Inventory</span>
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              PPL / MRP Core
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            2026 ERP Material Master for Production Planning, Multi-Level BOM Explosion, Spares & Physical Stores
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center bg-slate-900/90 border border-slate-800 p-1 rounded-xl shadow-lg">
          <button
            onClick={() => setActiveTab('MATERIALS')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'MATERIALS'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Raw Materials & Stores Stock</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === 'MATERIALS' ? 'bg-black/30 text-emerald-100' : 'bg-slate-800 text-slate-400'
            }`}>
              {materials.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('SERIALS')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'SERIALS'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span>Machine Serial Registry</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === 'SERIALS' ? 'bg-black/30 text-blue-100' : 'bg-slate-800 text-slate-400'
            }`}>
              {serials.length}
            </span>
          </button>
        </div>
      </div>

      {/* ========================================== */}
      {/* TAB 1: RAW MATERIALS & ENGINEERING STORES  */}
      {/* ========================================== */}
      {activeTab === 'MATERIALS' && (
        <div className="space-y-6">
          {/* Sync notification banner */}
          {syncFeedback && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-300">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {syncFeedback}
              </span>
              <button onClick={() => setSyncFeedback(null)} className="text-emerald-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5 text-emerald-400" />
                <span>Total Catalog SKUs</span>
              </div>
              <div className="text-2xl font-bold text-white font-mono mt-1">
                {materials.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Across 15 ERP Engineering Sections</div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>Active Categories</span>
              </div>
              <div className="text-2xl font-bold text-white font-mono mt-1">
                {categories.length || 15}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Steel, Hydraulics, Electrical, Spares</div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                <span>In-Stock Components</span>
              </div>
              <div className="text-2xl font-bold text-teal-400 font-mono mt-1">
                {inStockItemsCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Physical Store Inventory Ready</div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Zero / Reorder Stock</span>
              </div>
              <div className="text-2xl font-bold text-amber-400 font-mono mt-1">
                {materials.length - inStockItemsCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Trigger PO on MRP Demand</div>
            </div>
          </div>

          {/* Action Toolbar & Category Selector */}
          <div className="glass-panel rounded-2xl border border-slate-800 p-4 space-y-4">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search item code, description, HSN, bay..."
                  value={materialSearch}
                  onChange={(e) => setMaterialSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                {materialSearch && (
                  <button onClick={() => setMaterialSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleSyncCatalog}
                  disabled={isSyncingCatalog}
                  title="Re-run ingestion of ERP item code catalog"
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 disabled:opacity-50 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isSyncingCatalog ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCatalog ? 'Syncing...' : 'Re-Sync 2026 Catalog'}</span>
                </button>

                <button
                  onClick={() => {
                    setMaterialForm({
                      itemCode: '',
                      name: '',
                      category: selectedCategory !== 'ALL' ? selectedCategory : 'RAW_MATERIAL',
                      goodsType: 'Raw Material',
                      description: '',
                      warehouseLocation: 'Bay A - Steel Yard',
                      currentStock: 0,
                      unit: 'NOS',
                      salesUnit: 'NOS',
                      purchaseUnit: 'NOS',
                      unitCost: 0,
                      sellingPrice: 0,
                      reorderLevel: 5,
                      hsnCode: '',
                      gstrUom: 'NOS',
                      alias: '',
                      editReason: ''
                    });
                    setIsAddingMaterial(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Material Item</span>
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 pt-1 text-xs no-scrollbar border-t border-slate-800/80">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium text-xs transition flex items-center gap-1.5 ${
                  selectedCategory === 'ALL'
                    ? 'bg-emerald-500 text-white font-bold shadow-sm'
                    : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                }`}
              >
                <span>All Sections</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 font-mono">
                  {materials.length}
                </span>
              </button>

              {categories.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setSelectedCategory(c.code)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium text-xs transition flex items-center gap-1.5 ${
                    selectedCategory === c.code
                      ? 'bg-emerald-500 text-white font-bold shadow-sm'
                      : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <span>{c.label.split('(')[0].trim()}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 font-mono">
                    {c.itemCount}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Table Container */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>
                Showing {filteredMaterials.length} of {materials.length} items
                {selectedCategory !== 'ALL' ? ` in ${selectedCategory}` : ''}
              </span>
              <span className="text-[11px] text-slate-500">Live Stores Ledger</span>
            </div>

            <div className="overflow-x-auto max-h-[650px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[1300px] table-fixed">
                <colgroup>
                  <col style={{ width: '150px' }} />
                  <col style={{ width: '300px' }} />
                  <col style={{ width: '160px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '180px' }} />
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '120px' }} />
                </colgroup>
                <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Item Code</th>
                    <th className="py-3 px-4">Name & Engineering Spec</th>
                    <th className="py-3 px-4">Category / Goods Type</th>
                    <th className="py-3 px-4">HSN / SAC</th>
                    <th className="py-3 px-4">Current Stock</th>
                    <th className="py-3 px-4">Warehouse Location</th>
                    <th className="py-3 px-4">UOM</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {loadingMaterials ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-400 mb-2" />
                        Loading ERP material items...
                      </td>
                    </tr>
                  ) : filteredMaterials.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No materials found matching criteria.
                        <button onClick={() => { setMaterialSearch(''); setSelectedCategory('ALL'); }} className="ml-2 text-emerald-400 underline font-semibold">
                          Reset Filter
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredMaterials.map((item) => {
                      const hasStock = (item.currentStock || 0) > 0;
                      return (
                        <tr key={item.id} className="hover:bg-slate-850/50 transition-colors group">
                          {/* Item Code */}
                          <td className="py-3 px-4 font-mono font-bold">
                            <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-emerald-400">
                              {item.itemCode}
                            </span>
                          </td>

                          {/* Name & Spec */}
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white group-hover:text-emerald-300 transition-colors">
                              {item.name}
                            </div>
                            {item.description && (
                              <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 whitespace-pre-line font-mono">
                                {item.description}
                              </div>
                            )}
                            {item.alias && (
                              <span className="inline-block mt-1 text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-mono">
                                Alias: {item.alias}
                              </span>
                            )}
                          </td>

                          {/* Category / Goods Type */}
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 border border-slate-700 text-slate-300">
                              {item.goodsType || item.category}
                            </span>
                          </td>

                          {/* HSN */}
                          <td className="py-3 px-4 font-mono text-slate-300 text-[11px]">
                            {item.hsnCode || '—'}
                          </td>

                          {/* Stock */}
                          <td className="py-3 px-4 font-mono">
                            <span className={`px-2 py-1 rounded text-xs font-bold border ${
                              hasStock
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-slate-800 text-slate-500 border-slate-700'
                            }`}>
                              {item.currentStock || 0} {item.unit}
                            </span>
                          </td>

                          {/* Warehouse Location */}
                          <td className="py-3 px-4 text-slate-400 text-xs">
                            <div className="flex items-center gap-1.5">
                              <Building className="w-3 h-3 text-slate-500 shrink-0" />
                              <span className="truncate">{item.warehouseLocation || 'Wagholi Central Stores'}</span>
                            </div>
                          </td>

                          {/* UOM */}
                          <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                            <div>Pur: {item.purchaseUnit || item.unit}</div>
                            <div className="text-[10px] text-slate-500">GSTR: {item.gstrUom || item.unit}</div>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setInspectingMaterial(item)}
                                title="Inspect Complete Technical Details"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
                              >
                                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                              </button>
                              <button
                                onClick={() => handleOpenEditMaterial(item)}
                                title="Edit Material / Update Stock"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                              </button>
                              <button
                                onClick={() => setDeletingMaterial(item)}
                                title="Delete Material (with audit log)"
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 2: MACHINE SERIAL REGISTRY & DISPATCH  */}
      {/* ========================================== */}
      {activeTab === 'SERIALS' && (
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
      )}

      {/* ========================================== */}
      {/* MODALS & DRAWERS                           */}
      {/* ========================================== */}

      {/* Inspect Material Modal */}
      {inspectingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Engineering Material Details</h3>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/30">
                  {inspectingMaterial.itemCode}
                </span>
              </div>
              <button onClick={() => setInspectingMaterial(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Item Name</label>
                <div className="text-base font-bold text-white mt-0.5">{inspectingMaterial.name}</div>
              </div>

              {inspectingMaterial.description && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Engineering Specifications & Dimensions</label>
                  <pre className="mt-1 p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono text-xs whitespace-pre-wrap">
                    {inspectingMaterial.description}
                  </pre>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">ERP Category</span>
                  <span className="font-semibold text-slate-200">{inspectingMaterial.category}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Goods Type</span>
                  <span className="font-semibold text-slate-200">{inspectingMaterial.goodsType || 'Raw Material'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">HSN / SAC</span>
                  <span className="font-mono font-bold text-emerald-400">{inspectingMaterial.hsnCode || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Current Stock</span>
                  <span className="font-mono font-bold text-emerald-400">{inspectingMaterial.currentStock || 0} {inspectingMaterial.unit}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Purchase UOM</span>
                  <span className="font-mono text-slate-200">{inspectingMaterial.purchaseUnit || inspectingMaterial.unit}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Warehouse Bay</span>
                  <span className="text-slate-200">{inspectingMaterial.warehouseLocation}</span>
                </div>
              </div>

              {inspectingMaterial.alias && (
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Item Alias</span>
                  <span className="font-mono text-cyan-300 font-semibold">{inspectingMaterial.alias}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  const m = inspectingMaterial;
                  setInspectingMaterial(null);
                  handleOpenEditMaterial(m);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Item</span>
              </button>
              <button
                onClick={() => setInspectingMaterial(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Material Modal */}
      {editingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Edit Material {editingMaterial.itemCode}</h3>
              </div>
              <button onClick={() => setEditingMaterial(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditMaterial} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={materialForm.name}
                  onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Technical Specification / Dimensions</label>
                <textarea
                  rows={3}
                  value={materialForm.description}
                  onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Current Physical Stock</label>
                  <input
                    type="number"
                    step="any"
                    value={materialForm.currentStock}
                    onChange={(e) => setMaterialForm({ ...materialForm, currentStock: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Stock UOM</label>
                  <input
                    type="text"
                    value={materialForm.unit}
                    onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">HSN / SAC Code</label>
                  <input
                    type="text"
                    value={materialForm.hsnCode}
                    onChange={(e) => setMaterialForm({ ...materialForm, hsnCode: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Warehouse Bay / Location</label>
                  <input
                    type="text"
                    value={materialForm.warehouseLocation}
                    onChange={(e) => setMaterialForm({ ...materialForm, warehouseLocation: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingMaterial(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Save Material Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Material Modal */}
      {isAddingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Create New Engineering Material</h3>
              </div>
              <button onClick={() => setIsAddingMaterial(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewMaterial} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Item Code (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. AE-0R-00500"
                    value={materialForm.itemCode}
                    onChange={(e) => setMaterialForm({ ...materialForm, itemCode: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Category *</label>
                  <select
                    value={materialForm.category}
                    onChange={(e) => setMaterialForm({ ...materialForm, category: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="RAW_MATERIAL">Raw Material (Steel / Sheets)</option>
                    <option value="HYDRAULICS">Hydraulics (Powerpacks / Cylinders)</option>
                    <option value="LASER_PROFILE">Laser & Profile Parts</option>
                    <option value="ELECTRICAL">Electrical Parts</option>
                    <option value="MACHINING">Machined Components</option>
                    <option value="STANDARD_PARTS">Standard Hardware & Bearings</option>
                    <option value="CONSUMABLES">Consumables & Paints</option>
                    <option value="WHEELS">Wheels & Castors</option>
                    <option value="AWP_SPARES">AWP Spares</option>
                    <option value="STACKER_SPARES">Stacker Spares</option>
                    <option value="HPT_SPARES">HPT Spares</option>
                    <option value="FORKLIFT_SPARES">Forklift Spares</option>
                    <option value="SPARES">General Spares</option>
                    <option value="SUB_ASSEMBLY">Sub-Assemblies</option>
                    <option value="ASSETS">Fixed Assets</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Material Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ISMC 150 Channel / Hydraulic Cylinder 63x40"
                  value={materialForm.name}
                  onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Technical Specification / Size</label>
                <textarea
                  rows={2}
                  placeholder="Detailed dimensions, grade (IS 2062 / EN8), stroke length, voltage..."
                  value={materialForm.description}
                  onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Opening Stock</label>
                  <input
                    type="number"
                    step="any"
                    value={materialForm.currentStock}
                    onChange={(e) => setMaterialForm({ ...materialForm, currentStock: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">UOM</label>
                  <input
                    type="text"
                    value={materialForm.unit}
                    onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value.toUpperCase() })}
                    placeholder="KG / NOS / MTR"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={materialForm.hsnCode}
                    onChange={(e) => setMaterialForm({ ...materialForm, hsnCode: e.target.value })}
                    placeholder="7208 / 8413"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Warehouse Bay Location</label>
                <input
                  type="text"
                  value={materialForm.warehouseLocation}
                  onChange={(e) => setMaterialForm({ ...materialForm, warehouseLocation: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddingMaterial(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg"
                >
                  Create Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Material Delete Audit Modal */}
      {deletingMaterial && (
        <DeleteAuditModal
          isOpen={!!deletingMaterial}
          onClose={() => setDeletingMaterial(null)}
          onConfirm={handleDeleteMaterial}
          itemType="Inventory Material Item"
          itemNumber={deletingMaterial.itemCode}
          partyName={deletingMaterial.name}
          amount={`${deletingMaterial.currentStock} ${deletingMaterial.unit}`}
          isTestEntry={true}
        />
      )}

      {/* Machine Serial Dispatch Modal */}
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
