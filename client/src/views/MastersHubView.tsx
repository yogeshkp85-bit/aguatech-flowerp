import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { downloadBackendFile } from '../utils/apiUrl';
import {
  Building2,
  Truck,
  Boxes,
  Wrench,
  Users,
  BookOpen,
  Cpu,
  Plus,
  Search,
  CheckCircle2,
  X,
  Hash,
  ShieldCheck,
  CreditCard,
  MapPin,
  PhoneCall,
  Mail,
  Scale,
  DollarSign,
  FileText,
  Navigation,
  FolderGit2,
  Workflow,
  RefreshCw,
  HardDrive,
  Database,
  Upload,
  Download,
  ArrowRight,
  ArrowRightLeft,
  Edit3,
  Trash2,
  Eye,
  ExternalLink,
  Calendar,
  Archive,
  Sparkles,
  Zap,
  Loader2
} from 'lucide-react';
import {
  CustomerMaster,
  VendorMaster,
  Product,
  SparePartMaster,
  EmployeeMaster,
  ChartOfAccounts,
  WorkstationMaster,
  ProjectMaster,
  ProcessRoutingMaster,
  BackupStatus
} from '../types';
import { parseProductCatalogMeta } from '../utils/quotationPresets';

type MasterTab = 'customers' | 'vendors' | 'products' | 'projects' | 'process-routings' | 'spares' | 'uoms' | 'payment-terms' | 'delivery-terms' | 'transporters' | 'employees' | 'accounts' | 'workstations' | 'udyog-sync' | 'backup';

export const MastersHubView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MasterTab>('customers');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Data states
  const [customers, setCustomers] = useState<CustomerMaster[]>([]);
  const [vendors, setVendors] = useState<VendorMaster[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [projects, setProjects] = useState<ProjectMaster[]>([]);
  const [processRoutings, setProcessRoutings] = useState<ProcessRoutingMaster[]>([]);
  const [spares, setSpares] = useState<SparePartMaster[]>([]);
  const [uoms, setUoms] = useState<any[]>([]);
  const [paymentTerms, setPaymentTerms] = useState<any[]>([]);
  const [deliveryTerms, setDeliveryTerms] = useState<any[]>([]);
  const [transporters, setTransporters] = useState<any[]>([]);
  const [employees, setEmployees] = useState<EmployeeMaster[]>([]);
  const [accounts, setAccounts] = useState<ChartOfAccounts[]>([]);
  const [workstations, setWorkstations] = useState<WorkstationMaster[]>([]);

  // Cloud Backup State
  const [backupStatus, setBackupStatus] = useState<BackupStatus | null>(null);
  const [isTriggeringBackup, setIsTriggeringBackup] = useState<boolean>(false);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState<string | null>(null);

  // Udyog / Tally Data Exchange Hub State
  const [importEntityType, setImportEntityType] = useState<'CUSTOMERS' | 'PROJECTS'>('CUSTOMERS');
  const [importTextRaw, setImportTextRaw] = useState<string>('');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<any | null>(null);

  // Modal State for adding new master record
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [formData, setFormData] = useState<any>({});

  // Edit Master Record Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editingType, setEditingType] = useState<MasterTab>('customers');
  const [editingId, setEditingId] = useState<string>('');
  const [editFormData, setEditFormData] = useState<any>({});
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  // Structured Excel (.xlsx) Export & Re-Import State (Customers & Products)
  const [isUploadingExcel, setIsUploadingExcel] = useState<'customers' | 'products' | null>(null);
  const [excelImportBanner, setExcelImportBanner] = useState<{ target: 'customers' | 'products'; message: string; errors?: string[] } | null>(null);
  const customerExcelInputRef = useRef<HTMLInputElement | null>(null);
  const productExcelInputRef = useRef<HTMLInputElement | null>(null);

  // Deep Inspection Drawer State
  const [inspectingItem, setInspectingItem] = useState<any | null>(null);
  const [inspectingType, setInspectingType] = useState<MasterTab | null>(null);

  // Product Catalog Segmentation Filter State
  const [productFilterTab, setProductFilterTab] = useState<'ACTIVE' | 'DEACTIVATED' | 'ALL'>('ACTIVE');

  // View / Add / Edit Customer Shipping Addresses Drawer
  const [selectedCustomerAddresses, setSelectedCustomerAddresses] = useState<any | null>(null);
  const [isAddingPlant, setIsAddingPlant] = useState<boolean>(false);
  const [editingPlantId, setEditingPlantId] = useState<string | null>(null);
  const [isSavingPlant, setIsSavingPlant] = useState<boolean>(false);
  const [plantFormData, setPlantFormData] = useState<any>({
    plantName: '',
    address: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    stateCode: 'MH',
    branchGstin: '',
    siteContactName: '',
    sitePhone: '',
    plantEmails: '',
    isDefault: false
  });

  // ---------------------------------------------------------------------------
  // GSTIN Live Registry Lookup & Smart Auto-Fill State
  // ---------------------------------------------------------------------------
  const [isFetchingGst, setIsFetchingGst] = useState<boolean>(false);
  const [gstLookupNotice, setGstLookupNotice] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const GST_STATE_CODE_MAP: Record<string, { stateName: string; stateCode: string }> = {
    '01': { stateName: 'Jammu & Kashmir', stateCode: 'JK' },
    '02': { stateName: 'Himachal Pradesh', stateCode: 'HP' },
    '03': { stateName: 'Punjab', stateCode: 'PB' },
    '04': { stateName: 'Chandigarh', stateCode: 'CH' },
    '05': { stateName: 'Uttarakhand', stateCode: 'UK' },
    '06': { stateName: 'Haryana', stateCode: 'HR' },
    '07': { stateName: 'Delhi', stateCode: 'DL' },
    '08': { stateName: 'Rajasthan', stateCode: 'RJ' },
    '09': { stateName: 'Uttar Pradesh', stateCode: 'UP' },
    '10': { stateName: 'Bihar', stateCode: 'BR' },
    '11': { stateName: 'Sikkim', stateCode: 'SK' },
    '12': { stateName: 'Arunachal Pradesh', stateCode: 'AR' },
    '13': { stateName: 'Nagaland', stateCode: 'NL' },
    '14': { stateName: 'Manipur', stateCode: 'MN' },
    '15': { stateName: 'Mizoram', stateCode: 'MZ' },
    '16': { stateName: 'Tripura', stateCode: 'TR' },
    '17': { stateName: 'Meghalaya', stateCode: 'ML' },
    '18': { stateName: 'Assam', stateCode: 'AS' },
    '19': { stateName: 'West Bengal', stateCode: 'WB' },
    '20': { stateName: 'Jharkhand', stateCode: 'JH' },
    '21': { stateName: 'Odisha', stateCode: 'OD' },
    '22': { stateName: 'Chhattisgarh', stateCode: 'CG' },
    '23': { stateName: 'Madhya Pradesh', stateCode: 'MP' },
    '24': { stateName: 'Gujarat', stateCode: 'GJ' },
    '26': { stateName: 'Dadra & Nagar Haveli and Daman & Diu', stateCode: 'DD' },
    '27': { stateName: 'Maharashtra', stateCode: 'MH' },
    '28': { stateName: 'Andhra Pradesh', stateCode: 'AP' },
    '29': { stateName: 'Karnataka', stateCode: 'KA' },
    '30': { stateName: 'Goa', stateCode: 'GA' },
    '31': { stateName: 'Lakshadweep', stateCode: 'LD' },
    '32': { stateName: 'Kerala', stateCode: 'KL' },
    '33': { stateName: 'Tamil Nadu', stateCode: 'TN' },
    '34': { stateName: 'Puducherry', stateCode: 'PY' },
    '35': { stateName: 'Andaman & Nicobar Islands', stateCode: 'AN' },
    '36': { stateName: 'Telangana', stateCode: 'TS' },
    '37': { stateName: 'Andhra Pradesh', stateCode: 'AP' },
    '38': { stateName: 'Ladakh', stateCode: 'LA' },
    '97': { stateName: 'Other Territory', stateCode: 'OT' },
    '99': { stateName: 'Centre Jurisdiction', stateCode: 'CJ' }
  };

  const handleGstinInputChange = (
    rawVal: string,
    isEdit = false,
    masterType: 'customers' | 'vendors' = 'customers'
  ) => {
    const clean = rawVal.toUpperCase().replace(/[^0-9A-Z]/g, '');
    const stateNum = clean.slice(0, 2);
    const pan = clean.length >= 12 ? clean.slice(2, 12) : '';
    const stateInfo = GST_STATE_CODE_MAP[stateNum];

    const current = isEdit ? { ...editFormData } : { ...formData };
    current.gstin = clean;
    if (pan) current.pan = pan;
    if (stateInfo) {
      current.state = stateInfo.stateName;
      if (masterType === 'customers') {
        current.stateCode = stateInfo.stateCode;
      }
    }

    if (isEdit) {
      setEditFormData(current);
    } else {
      setFormData(current);
    }

    if (gstLookupNotice) setGstLookupNotice(null);
  };

  const executeGstLookup = async (
    isEdit = false,
    masterType: 'customers' | 'vendors' = 'customers'
  ) => {
    const current = isEdit ? editFormData : formData;
    const rawGstin = (current.gstin || '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '');

    if (!rawGstin || rawGstin.length < 15) {
      setGstLookupNotice({
        type: 'error',
        text: 'Please enter a valid 15-character GSTIN first (e.g. 27AAWCA1592J1Z2).'
      });
      return;
    }

    setIsFetchingGst(true);
    setGstLookupNotice({ type: 'info', text: `Verifying GSTIN ${rawGstin}...` });

    try {
      const res = await axios.get(`/api/masters/gst-lookup/${rawGstin}`);
      const data = res.data;

      if (data && data.success) {
        const updated = isEdit ? { ...editFormData } : { ...formData };

        if (data.companyName) {
          if (masterType === 'customers') updated.companyName = data.companyName;
          if (masterType === 'vendors') updated.companyName = data.companyName;
        }
        if (data.pan) updated.pan = data.pan;
        if (data.state) updated.state = data.state;
        if (data.stateCode && masterType === 'customers') updated.stateCode = data.stateCode;
        if (data.city) updated.city = data.city;
        if (data.pincode && masterType === 'customers') updated.pincode = data.pincode;
        if (data.billingAddress) {
          if (masterType === 'customers') updated.billingAddress = data.billingAddress;
          if (masterType === 'vendors') updated.address = data.billingAddress;
        }

        if (isEdit) {
          setEditFormData(updated);
        } else {
          setFormData(updated);
        }

        setGstLookupNotice({
          type: data.source === 'OFFLINE_DECODER' ? 'info' : 'success',
          text: data.source === 'OFFLINE_DECODER'
            ? `⚡ Auto-filled PAN (${data.pan}) & State (${data.state}). Connect a free GST_API_KEY to pull live Registered Business Name & Street Address.`
            : `✅ ${data.companyName || data.legalName || 'GSTIN Verified'} • PAN: ${data.pan} • ${data.state} (${data.stateCode || ''}) • Status: ${data.gstStatus || 'ACTIVE'}`
        });
      } else {
        setGstLookupNotice({
          type: 'error',
          text: data?.message || 'Could not verify GSTIN.'
        });
      }
    } catch (err: any) {
      setGstLookupNotice({
        type: 'error',
        text: err.response?.data?.error || err.message || 'GST lookup failed.'
      });
    } finally {
      setIsFetchingGst(false);
    }
  };

  useEffect(() => {
    fetchAllMasters();
  }, []);

  const fetchAllMasters = async () => {
    try {
      const [cRes, vRes, pRes, prjRes, prcRes, sRes, uRes, ptRes, dtRes, trRes, eRes, aRes, wRes, bkpRes] = await Promise.all([
        axios.get('/api/masters/customers').catch(() => ({ data: { customers: [] } })),
        axios.get('/api/masters/vendors').catch(() => ({ data: { vendors: [] } })),
        axios.get('/api/masters/products').catch(() => ({ data: { products: [] } })),
        axios.get('/api/masters/projects').catch(() => ({ data: { projects: [] } })),
        axios.get('/api/masters/process-routings').catch(() => ({ data: { routings: [] } })),
        axios.get('/api/masters/spares').catch(() => ({ data: { spares: [] } })),
        axios.get('/api/masters/uoms').catch(() => ({ data: { uoms: [] } })),
        axios.get('/api/masters/payment-terms').catch(() => ({ data: { paymentTerms: [] } })),
        axios.get('/api/masters/delivery-terms').catch(() => ({ data: { deliveryTerms: [] } })),
        axios.get('/api/masters/transporters').catch(() => ({ data: { transporters: [] } })),
        axios.get('/api/masters/employees').catch(() => ({ data: { employees: [] } })),
        axios.get('/api/masters/accounts').catch(() => ({ data: { accounts: [] } })),
        axios.get('/api/masters/workstations').catch(() => ({ data: { workstations: [] } })),
        axios.get('/api/backup/status').catch(() => ({ data: null }))
      ]);

      if (cRes.data.customers) setCustomers(cRes.data.customers);
      if (vRes.data.vendors) setVendors(vRes.data.vendors);
      if (pRes.data.products) setProducts(pRes.data.products);
      if (prjRes.data.projects) setProjects(prjRes.data.projects);
      if (prcRes.data.routings) setProcessRoutings(prcRes.data.routings);
      if (sRes.data.spares) setSpares(sRes.data.spares);
      if (uRes.data.uoms) setUoms(uRes.data.uoms);
      if (ptRes.data.paymentTerms) setPaymentTerms(ptRes.data.paymentTerms);
      if (dtRes.data.deliveryTerms) setDeliveryTerms(dtRes.data.deliveryTerms);
      if (trRes.data.transporters) setTransporters(trRes.data.transporters);
      if (eRes.data.employees) setEmployees(eRes.data.employees);
      if (aRes.data.accounts) setAccounts(aRes.data.accounts);
      if (wRes.data.workstations) setWorkstations(wRes.data.workstations);
      if (bkpRes.data) setBackupStatus(bkpRes.data);
    } catch (err) {
      console.error('Failed to fetch masters:', err);
    }
  };

  const handleTriggerBackup = async () => {
    try {
      setIsTriggeringBackup(true);
      setBackupSuccessMsg(null);
      const res = await axios.post('/api/backup/trigger');
      setBackupSuccessMsg(`Snapshot created successfully: ${res.data.filename} (${res.data.sizeKb} KB)`);
      setTimeout(() => setBackupSuccessMsg(null), 5000);
      const bkpRes = await axios.get('/api/backup/status');
      if (bkpRes.data) setBackupStatus(bkpRes.data);
    } catch (err: any) {
      alert(`Backup error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsTriggeringBackup(false);
    }
  };


  const handleImportUdyogData = async () => {
    if (!importTextRaw.trim()) {
      alert('Please paste CSV or JSON data from Udyog ERP or Tally');
      return;
    }
    try {
      setIsImporting(true);
      setImportResult(null);

      let parsedRows: any[] = [];
      try {
        parsedRows = JSON.parse(importTextRaw.trim());
      } catch (jsonErr) {
        // Parse CSV lines
        const lines = importTextRaw.trim().split('\n');
        if (lines.length > 1) {
          const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
          for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            const values = lines[i].split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
            const obj: any = {};
            headers.forEach((h, idx) => {
              obj[h] = values[idx] || '';
            });
            parsedRows.push(obj);
          }
        }
      }

      const res = await axios.post('/api/masters/import-udyog', {
        entityType: importEntityType,
        rows: parsedRows
      });
      setImportResult(res.data);
      fetchAllMasters();
    } catch (err: any) {
      alert(`Import failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleMasterExcelUpload = async (target: 'customers' | 'products', file?: File | null) => {
    if (!file) return;
    try {
      setIsUploadingExcel(target);
      setExcelImportBanner(null);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected Excel file'));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const endpoint = target === 'products'
        ? '/api/masters/products/import-excel'
        : '/api/masters/customers/import-excel';
      const res = await axios.post(endpoint, { fileBase64: base64, fileName: file.name });
      const d = res.data || {};
      const msg = target === 'products'
        ? `Products Master updated from "${file.name}": ${d.updated || 0} updated, ${d.created || 0} created, ${d.skipped || 0} skipped.`
        : `Customer & Plants Master updated from "${file.name}": ${d.customersUpdated || 0} customers updated, ${d.customersCreated || 0} created, ${d.plantsUpdated || 0} plants updated, ${d.plantsCreated || 0} plants created.`;
      setExcelImportBanner({ target, message: msg, errors: Array.isArray(d.errors) ? d.errors : [] });
      await fetchAllMasters();
    } catch (err: any) {
      alert(`Excel import failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsUploadingExcel(null);
      if (customerExcelInputRef.current) customerExcelInputRef.current.value = '';
      if (productExcelInputRef.current) productExcelInputRef.current.value = '';
    }
  };

  const handleOpenCreateModal = () => {
    setFormData({});
    setIsModalOpen(true);
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let endpoint = '';
      if (activeTab === 'customers') endpoint = '/api/masters/customers';
      else if (activeTab === 'vendors') endpoint = '/api/masters/vendors';
      else if (activeTab === 'products') endpoint = '/api/masters/products';
      else if (activeTab === 'projects') endpoint = '/api/masters/projects';
      else if (activeTab === 'process-routings') endpoint = '/api/masters/process-routings';
      else if (activeTab === 'spares') endpoint = '/api/masters/spares';
      else if (activeTab === 'uoms') endpoint = '/api/masters/uoms';
      else if (activeTab === 'payment-terms') endpoint = '/api/masters/payment-terms';
      else if (activeTab === 'delivery-terms') endpoint = '/api/masters/delivery-terms';
      else if (activeTab === 'transporters') endpoint = '/api/masters/transporters';
      else if (activeTab === 'employees') endpoint = '/api/masters/employees';
      else if (activeTab === 'accounts') endpoint = '/api/masters/accounts';
      else if (activeTab === 'workstations') endpoint = '/api/masters/workstations';

      if (endpoint) {
        await axios.post(endpoint, formData);
        alert(`Master record for ${activeTab.toUpperCase()} created successfully!`);
        setIsModalOpen(false);
        setFormData({});
        fetchAllMasters();
      }
    } catch (err: any) {
      alert(`Error creating record: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenEditModal = (type: MasterTab, item: any) => {
    setEditingType(type);
    setEditingId(item.id);
    setEditFormData({ ...item });
    setIsEditModalOpen(true);
  };

  const handleUpdateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingEdit(true);
    try {
      let endpoint = '';
      if (editingType === 'customers') endpoint = `/api/masters/customers/${editingId}`;
      else if (editingType === 'vendors') endpoint = `/api/masters/vendors/${editingId}`;
      else if (editingType === 'products') endpoint = `/api/masters/products/${editingId}`;
      else if (editingType === 'projects') endpoint = `/api/masters/projects/${editingId}`;
      else if (editingType === 'process-routings') endpoint = `/api/masters/process-routings/${editingId}`;
      else if (editingType === 'spares') endpoint = `/api/masters/spares/${editingId}`;
      else if (editingType === 'uoms') endpoint = `/api/masters/uoms/${editingId}`;
      else if (editingType === 'payment-terms') endpoint = `/api/masters/payment-terms/${editingId}`;
      else if (editingType === 'delivery-terms') endpoint = `/api/masters/delivery-terms/${editingId}`;
      else if (editingType === 'transporters') endpoint = `/api/masters/transporters/${editingId}`;
      else if (editingType === 'employees') endpoint = `/api/masters/employees/${editingId}`;
      else if (editingType === 'accounts') endpoint = `/api/masters/accounts/${editingId}`;
      else if (editingType === 'workstations') endpoint = `/api/masters/workstations/${editingId}`;

      if (endpoint) {
        await axios.put(endpoint, editFormData);
        alert(`Master record for ${editingType.toUpperCase()} updated successfully!`);
        setIsEditModalOpen(false);
        setEditFormData({});
        fetchAllMasters();
      }
    } catch (err: any) {
      alert(`Error updating record: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteRecord = async (type: MasterTab, id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" from ${type.toUpperCase()}? This action cannot be undone.`)) {
      return;
    }
    try {
      let endpoint = '';
      if (type === 'customers') endpoint = `/api/masters/customers/${id}`;
      else if (type === 'vendors') endpoint = `/api/masters/vendors/${id}`;
      else if (type === 'products') endpoint = `/api/masters/products/${id}`;
      else if (type === 'projects') endpoint = `/api/masters/projects/${id}`;
      else if (type === 'process-routings') endpoint = `/api/masters/process-routings/${id}`;
      else if (type === 'spares') endpoint = `/api/masters/spares/${id}`;
      else if (type === 'uoms') endpoint = `/api/masters/uoms/${id}`;
      else if (type === 'payment-terms') endpoint = `/api/masters/payment-terms/${id}`;
      else if (type === 'delivery-terms') endpoint = `/api/masters/delivery-terms/${id}`;
      else if (type === 'transporters') endpoint = `/api/masters/transporters/${id}`;
      else if (type === 'employees') endpoint = `/api/masters/employees/${id}`;
      else if (type === 'accounts') endpoint = `/api/masters/accounts/${id}`;
      else if (type === 'workstations') endpoint = `/api/masters/workstations/${id}`;

      if (endpoint) {
        const res = await axios.delete(endpoint);
        alert(res.data.message || `Deleted successfully`);
        fetchAllMasters();
      }
    } catch (err: any) {
      alert(`Error deleting record: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleOpenInspectDrawer = (type: MasterTab, item: any) => {
    setInspectingType(type);
    setInspectingItem(item);
  };

  const handleStartEditPlant = (sa: any) => {
    setEditingPlantId(sa.id);
    setPlantFormData({
      plantName: sa.plantName || '',
      address: sa.address || '',
      city: sa.city || '',
      state: sa.state || 'Maharashtra',
      pincode: sa.pincode || '',
      stateCode: sa.stateCode || 'MH',
      branchGstin: sa.branchGstin || '',
      siteContactName: sa.siteContactName || '',
      sitePhone: sa.sitePhone || '',
      plantEmails: sa.plantEmails || '',
      isDefault: Boolean(sa.isDefault)
    });
    setIsAddingPlant(true);
  };

  const handleCancelPlantForm = () => {
    setIsAddingPlant(false);
    setEditingPlantId(null);
    setPlantFormData({
      plantName: '',
      address: '',
      city: '',
      state: 'Maharashtra',
      pincode: '',
      stateCode: 'MH',
      branchGstin: '',
      siteContactName: '',
      sitePhone: '',
      plantEmails: '',
      isDefault: false
    });
  };

  const handleSaveShippingPlant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerAddresses) return;
    try {
      setIsSavingPlant(true);
      if (editingPlantId) {
        await axios.put(
          `/api/masters/customers/${selectedCustomerAddresses.id}/shipping-addresses/${editingPlantId}`,
          plantFormData
        );
        alert(`Shipping plant location "${plantFormData.plantName}" updated successfully!`);
      } else {
        await axios.post(
          `/api/masters/customers/${selectedCustomerAddresses.id}/shipping-addresses`,
          plantFormData
        );
        alert(`Shipping plant location "${plantFormData.plantName}" added successfully!`);
      }
      handleCancelPlantForm();

      // Refresh customer list and update selected
      const res = await axios.get('/api/masters/customers');
      if (res.data.customers) {
        setCustomers(res.data.customers);
        const updated = res.data.customers.find((c: any) => c.id === selectedCustomerAddresses.id);
        if (updated) {
          setSelectedCustomerAddresses(updated);
          if (inspectingItem && inspectingItem.id === updated.id) {
            setInspectingItem(updated);
          }
          if (editFormData && editFormData.id === updated.id) {
            setEditFormData((prev: any) => ({ ...prev, shippingAddresses: updated.shippingAddresses }));
          }
        }
      }
    } catch (err: any) {
      alert(`Error saving plant address: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSavingPlant(false);
    }
  };

  const handleDeleteShippingPlant = async (plantId: string, plantName: string) => {
    if (!selectedCustomerAddresses) return;
    if (!window.confirm(`Are you sure you want to delete delivery plant "${plantName}"?`)) return;
    try {
      await axios.delete(`/api/masters/customers/${selectedCustomerAddresses.id}/shipping-addresses/${plantId}`);
      alert(`Plant "${plantName}" deleted successfully.`);
      const res = await axios.get('/api/masters/customers');
      if (res.data.customers) {
        setCustomers(res.data.customers);
        const updated = res.data.customers.find((c: any) => c.id === selectedCustomerAddresses.id);
        if (updated) {
          setSelectedCustomerAddresses(updated);
          if (inspectingItem && inspectingItem.id === updated.id) setInspectingItem(updated);
          if (editFormData && editFormData.id === updated.id) {
            setEditFormData((prev: any) => ({ ...prev, shippingAddresses: updated.shippingAddresses }));
          }
        }
      }
    } catch (err: any) {
      alert(`Error deleting plant address: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSetDefaultShippingPlant = async (plantId: string, plantName: string) => {
    if (!selectedCustomerAddresses) return;
    try {
      await axios.post(`/api/masters/customers/${selectedCustomerAddresses.id}/shipping-addresses/${plantId}/default`);
      alert(`Plant "${plantName}" set as Default Dispatch Plant.`);
      const res = await axios.get('/api/masters/customers');
      if (res.data.customers) {
        setCustomers(res.data.customers);
        const updated = res.data.customers.find((c: any) => c.id === selectedCustomerAddresses.id);
        if (updated) {
          setSelectedCustomerAddresses(updated);
          if (inspectingItem && inspectingItem.id === updated.id) setInspectingItem(updated);
          if (editFormData && editFormData.id === updated.id) {
            setEditFormData((prev: any) => ({ ...prev, shippingAddresses: updated.shippingAddresses }));
          }
        }
      }
    } catch (err: any) {
      alert(`Error setting default plant: ${err.response?.data?.error || err.message}`);
    }
  };

  // 1-Click Toggle Active / Deactivated for Machinery Master
  const handleToggleProductActive = async (p: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isDeactivated = p.isActive === false;
    const confirmMsg = isDeactivated
      ? `Reactivate "${p.itemCode} - ${p.name}" back into the Live Sales Catalog?\n\nIt will immediately be available for auto-quotations, inquiries, and technical sales.`
      : `Move "${p.itemCode} - ${p.name}" to Deactivated / Legacy Fleet?\n\nIt will be hidden from new quotations and inquiry matching, but fully preserved for historical Service, Breakdowns, AMC, and Invoice lookup.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await axios.post(`/api/masters/products/${p.id}/toggle-active`);
      if (res.data?.success && res.data?.product) {
        setProducts((prev) =>
          prev.map((item) => (item.id === p.id ? { ...item, ...res.data.product } : item))
        );
        if (inspectingItem && inspectingItem.id === p.id) {
          setInspectingItem({ ...inspectingItem, ...res.data.product });
        }
      }
    } catch (err: any) {
      console.error('Failed to toggle product status:', err);
      alert(err.response?.data?.error || 'Failed to toggle product status.');
    }
  };

  // Filtered lists for live search across all master tables
  const filteredCustomers = customers.filter((c: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.customerCode?.toLowerCase().includes(q) ||
      c.companyName?.toLowerCase().includes(q) ||
      c.contactPerson?.toLowerCase().includes(q) ||
      c.phone?.includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.stateCode?.toLowerCase().includes(q) ||
      c.gstin?.toLowerCase().includes(q) ||
      c.pan?.toLowerCase().includes(q) ||
      c.billingAddress?.toLowerCase().includes(q)
    );
  });

  const filteredVendors = vendors.filter((v: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      v.vendorCode?.toLowerCase().includes(q) ||
      v.companyName?.toLowerCase().includes(q) ||
      v.contactPerson?.toLowerCase().includes(q) ||
      v.category?.toLowerCase().includes(q) ||
      v.phone?.includes(q) ||
      v.email?.toLowerCase().includes(q) ||
      v.city?.toLowerCase().includes(q) ||
      v.gstin?.toLowerCase().includes(q) ||
      v.pan?.toLowerCase().includes(q) ||
      v.paymentTerms?.toLowerCase().includes(q)
    );
  });

  const activeProductsCount = products.filter((p: any) => p.isActive !== false).length;
  const deactivatedProductsCount = products.filter((p: any) => p.isActive === false).length;

  const filteredProducts = products.filter((p: any) => {
    if (productFilterTab === 'ACTIVE' && p.isActive === false) return false;
    if (productFilterTab === 'DEACTIVATED' && p.isActive !== false) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const qCompact = q.replace(/[\s\-_]+/g, '');
    const codeCompact = (p.itemCode || '').toLowerCase().replace(/[\s\-_]+/g, '');
    return (
      p.itemCode?.toLowerCase().includes(q) ||
      codeCompact.includes(qCompact) ||
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.hsnCode?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.legacyDescription?.toLowerCase().includes(q) ||
      p.specsJson?.toLowerCase().includes(q)
    );
  });

  const filteredSpares = spares.filter((s: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.partCode?.toLowerCase().includes(q) ||
      s.name?.toLowerCase().includes(q) ||
      s.category?.toLowerCase().includes(q) ||
      s.compatibleMachines?.toLowerCase().includes(q) ||
      s.shelfLocation?.toLowerCase().includes(q) ||
      s.hsnCode?.toLowerCase().includes(q)
    );
  });

  const filteredUoms = uoms.filter((u: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.code?.toLowerCase().includes(q) ||
      u.name?.toLowerCase().includes(q) ||
      u.symbol?.toLowerCase().includes(q)
    );
  });

  const filteredPaymentTerms = paymentTerms.filter((pt: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      pt.code?.toLowerCase().includes(q) ||
      pt.name?.toLowerCase().includes(q) ||
      pt.description?.toLowerCase().includes(q)
    );
  });

  const filteredDeliveryTerms = deliveryTerms.filter((dt: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      dt.code?.toLowerCase().includes(q) ||
      dt.termCode?.toLowerCase().includes(q) ||
      dt.name?.toLowerCase().includes(q) ||
      dt.description?.toLowerCase().includes(q) ||
      dt.incoterm?.toLowerCase().includes(q)
    );
  });

  const filteredTransporters = transporters.filter((t: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.transporterCode?.toLowerCase().includes(q) ||
      t.name?.toLowerCase().includes(q) ||
      t.contactPerson?.toLowerCase().includes(q) ||
      t.phone?.includes(q) ||
      t.gstin?.toLowerCase().includes(q) ||
      t.branchGodownAddress?.toLowerCase().includes(q)
    );
  });

  const filteredEmployees = employees.filter((e: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.employeeCode?.toLowerCase().includes(q) ||
      e.name?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q) ||
      e.designation?.toLowerCase().includes(q) ||
      e.phone?.includes(q) ||
      e.email?.toLowerCase().includes(q)
    );
  });

  const filteredAccounts = accounts.filter((a: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.accountCode?.toLowerCase().includes(q) ||
      a.accountName?.toLowerCase().includes(q) ||
      a.groupType?.toLowerCase().includes(q)
    );
  });

  const filteredWorkstations = workstations.filter((w: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      w.stationCode?.toLowerCase().includes(q) ||
      w.name?.toLowerCase().includes(q) ||
      w.department?.toLowerCase().includes(q) ||
      w.supervisor?.toLowerCase().includes(q)
    );
  });

  const filteredProjects = projects.filter((p: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.projectNumber?.toLowerCase().includes(q) ||
      p.customerName?.toLowerCase().includes(q) ||
      p.customerPoRef?.toLowerCase().includes(q) ||
      p.equipmentName?.toLowerCase().includes(q) ||
      p.partNumber?.toLowerCase().includes(q) ||
      p.status?.toLowerCase().includes(q) ||
      p.generalRemarks?.toLowerCase().includes(q)
    );
  });

  const filteredProcessRoutings = processRoutings.filter((pr: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      pr.stageCode?.toLowerCase().includes(q) ||
      pr.stageName?.toLowerCase().includes(q) ||
      pr.department?.toLowerCase().includes(q) ||
      pr.workstationName?.toLowerCase().includes(q) ||
      pr.qcInspectionPoint?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-4 sm:p-8 max-w-[1750px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Enterprise Master Data Hub</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              15 Core Masters & Cloud Sync
            </span>
          </h2>
          <p className="text-xs text-slate-400">Customers (Multi-Sites), Projects (AEPL/26-27), Process Routings, Products, Vendors, Incoterms, Udyog ERP/Tally Sync & Cloud Backups</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={`Search in ${activeTab.replace('-', ' ')}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/20 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New {activeTab.replace('-', ' ').toUpperCase()}</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs Navigation - Wrap onto screen in 2 compact rows, zero horizontal scroll needed */}
      <div className="flex flex-wrap gap-1.5 p-2 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-sm">
        {[
          { id: 'customers', label: 'Customers & Sites', icon: Building2, count: customers.length },
          { id: 'projects', label: '📁 Projects (PRJ-2026)', icon: FolderGit2, count: projects.length },
          { id: 'process-routings', label: '⚙️ Process Routings', icon: Workflow, count: processRoutings.length },
          { id: 'products', label: 'Products & Machinery', icon: Boxes, count: products.length },
          { id: 'vendors', label: 'Vendors (Sundry Creditors)', icon: Truck, count: vendors.length },
          { id: 'udyog-sync', label: '🔄 Udyog & Tally Sync Hub', icon: ArrowRightLeft, count: null },
          { id: 'backup', label: '🛡️ Cloud Backup & Recovery', icon: HardDrive, count: backupStatus?.totalBackupsAvailable || 1 },
          { id: 'spares', label: 'Spare Parts', icon: Wrench, count: spares.length },
          { id: 'uoms', label: 'UOM Master', icon: Scale, count: uoms.length },
          { id: 'payment-terms', label: 'Payment Terms', icon: DollarSign, count: paymentTerms.length },
          { id: 'delivery-terms', label: 'Delivery Terms (Incoterms)', icon: Navigation, count: deliveryTerms.length },
          { id: 'transporters', label: 'Transporters & Logistics', icon: Truck, count: transporters.length },
          { id: 'employees', label: 'Employees', icon: Users, count: employees.length },
          { id: 'accounts', label: 'Chart of Accounts', icon: BookOpen, count: accounts.length },
          { id: 'workstations', label: 'Workstations', icon: Cpu, count: workstations.length }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as MasterTab)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all flex items-center gap-1.5 text-xs ${isActive
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-1 ring-blue-400/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-blue-800 text-white' : 'bg-slate-800 text-slate-400'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 1. CUSTOMERS & MULTI-SHIPPING PLANTS */}
      {activeTab === 'customers' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Customer Master with Multi-Plant Delivery Sites</h3>
              <p className="text-xs text-slate-400">Stores Registered GST Billing Addresses plus separate Works, Warehouses, and Project Site delivery locations</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search customer, GSTIN, city, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredCustomers.length} of ${customers.length} Accounts` : `${customers.length} Accounts`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadBackendFile('/api/masters/customers/export-excel', 'Aguatech_Customer_And_Plants_Master.xlsx')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  title="Download Customers & Multi-Plant Delivery Sites in editable Excel (.xlsx)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel (.xlsx)</span>
                </button>
                <input
                  ref={customerExcelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => handleMasterExcelUpload('customers', e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => customerExcelInputRef.current?.click()}
                  disabled={isUploadingExcel === 'customers'}
                  className="px-3 py-1.5 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
                  title="Upload verified & corrected Customer + Plants Excel (.xlsx / .csv) to update Master Data"
                >
                  {isUploadingExcel === 'customers' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{isUploadingExcel === 'customers' ? 'Importing...' : 'Re-Import Excel'}</span>
                </button>
              </div>
            </div>
          </div>

          {excelImportBanner?.target === 'customers' && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{excelImportBanner.message}</span>
                </div>
                {excelImportBanner.errors && excelImportBanner.errors.length > 0 && (
                  <ul className="mt-1 text-[11px] text-amber-300 list-disc pl-5">
                    {excelImportBanner.errors.slice(0, 5).map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                )}
              </div>
              <button onClick={() => setExcelImportBanner(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
          )}

          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1220px] table-fixed">
              <colgroup>
                <col style={{ width: '130px' }} />
                <col style={{ width: '230px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '160px' }} />
                <col style={{ width: '150px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4 bg-slate-900">Customer Code</th>
                  <th className="py-3 px-4 bg-slate-900">Company Name</th>
                  <th className="py-3 px-4 bg-slate-900">GSTIN / PAN</th>
                  <th className="py-3 px-4 bg-slate-900">Primary Contact</th>
                  <th className="py-3 px-4 bg-slate-900">Billing City / State</th>
                  <th className="py-3 px-4 bg-slate-900">Shipping Plants / Sites</th>
                  <th className="py-3 px-4 text-center sticky right-0 bg-slate-900 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No customer accounts found matching "{searchQuery}".
                      <button onClick={() => setSearchQuery('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredCustomers.map((c: any) => (
                  <tr key={c.id} className="hover:bg-slate-850/60 group cursor-pointer" onClick={() => handleOpenInspectDrawer('customers', c)}>
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-400 whitespace-nowrap">
                      {c.customerCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white whitespace-nowrap">{c.companyName}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-xs">{c.billingAddress}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] whitespace-nowrap">
                      <div className="text-slate-200">{c.gstin || 'Unregistered'}</div>
                      <div className="text-slate-500">{c.pan}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-slate-200 font-semibold">{c.contactPerson}</div>
                      <div className="text-emerald-400 font-mono text-[11px]">{c.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">{c.city}, {c.stateCode}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {c.shippingAddresses?.length || 1} Plant(s) Registered
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center align-middle sticky right-0 bg-slate-900 group-hover:bg-slate-850 z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-col gap-1 w-full max-w-[140px] mx-auto">
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() => {
                              setSelectedCustomerAddresses(c);
                              setIsAddingPlant(false);
                            }}
                            className="flex-1 py-1 px-1.5 rounded-md bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 font-medium text-[10px] inline-flex items-center justify-center gap-1 border border-blue-500/30"
                            title="Manage secondary works / site delivery addresses"
                          >
                            <MapPin className="w-3 h-3 text-blue-400" />
                            <span>Plants ({c.shippingAddresses?.length || 1})</span>
                          </button>
                          <button
                            onClick={() => handleOpenInspectDrawer('customers', c)}
                            className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                            title="Inspect complete details"
                          >
                            <Eye className="w-3 h-3 text-slate-400" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() => handleOpenEditModal('customers', c)}
                            className="flex-1 py-0.5 px-1.5 rounded-md bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-medium text-[10px] inline-flex items-center justify-center gap-1 border border-indigo-500/30"
                            title="Edit Customer"
                          >
                            <Edit3 className="w-3 h-3 text-indigo-400" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteRecord('customers', c.id, c.companyName)}
                            className="p-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20"
                            title="Delete Customer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. VENDORS MASTER */}
      {activeTab === 'vendors' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Approved Vendor & Supplier Master</h3>
              <p className="text-xs text-slate-400">Steel suppliers, hydraulic power pack manufacturers, motor winders, and electrical component vendors</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search vendor, GSTIN, category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredVendors.length} of ${vendors.length} Vendors` : `${vendors.length} Vendors`}
              </span>
            </div>
          </div>
          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1500px] table-fixed">
              <colgroup>
                <col style={{ width: '130px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '190px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '220px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '150px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Vendor Code</th>
                  <th className="py-3 px-4">Supplier Company</th>
                  <th className="py-3 px-4">Supply Category</th>
                  <th className="py-3 px-4">Official Email</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Works / Factory Address</th>
                  <th className="py-3 px-4">GSTIN</th>
                  <th className="py-3 px-4">Payment Terms</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredVendors.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No vendors found matching "{searchQuery}".
                      <button onClick={() => setSearchQuery('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredVendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-850/60 group cursor-pointer" onClick={() => handleOpenInspectDrawer('vendors', v)}>
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400 whitespace-nowrap">
                      {v.vendorCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white whitespace-nowrap">{v.companyName}</div>
                      <div className="text-[11px] text-slate-400">{v.contactPerson}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                        {v.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-cyan-300">
                      {v.email ? (
                        <a href={`mailto:${v.email}`} className="hover:underline flex items-center gap-1.5 whitespace-nowrap" title="Click to compose email to vendor" onClick={(e) => e.stopPropagation()}>
                          <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>{v.email}</span>
                        </a>
                      ) : (
                        <span className="text-slate-500 italic">No email</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-400 whitespace-nowrap">{v.phone}</td>
                    <td className="py-3.5 px-4 text-slate-300 max-w-xs">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-slate-200 text-xs font-medium">{v.address || `${v.city}, ${v.state}`}</div>
                          <div className="text-[10px] text-slate-400">{v.city ? `${v.city}, ${v.state}` : v.state}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">{v.gstin || 'Unregistered'}</td>
                    <td className="py-3.5 px-4 text-slate-300 text-xs whitespace-nowrap">{v.paymentTerms || '30 Days Credit'}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenInspectDrawer('vendors', v)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                          title="Inspect Vendor details"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal('vendors', v)}
                          className="px-2 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 font-medium text-[11px] inline-flex items-center gap-1 border border-cyan-500/30"
                          title="Edit Vendor"
                        >
                          <Edit3 className="w-3 h-3 text-cyan-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteRecord('vendors', v.id, v.companyName)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20"
                          title="Delete Vendor"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* 3. PRODUCTS MASTER */}
      {activeTab === 'products' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Product & Capital Machinery Catalog</h3>
              <p className="text-xs text-slate-400">Electric Stackers, Hydraulic Scissor Lifts, Goods Lifts, Car Wash Hoists, and Custom Attachments</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search model, code, HSN, category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredProducts.length} of ${products.length} Products` : `${products.length} Products`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const statusParam = productFilterTab === 'ACTIVE' ? 'active' : (productFilterTab === 'DEACTIVATED' ? 'deactivated' : 'all');
                    downloadBackendFile(`/api/masters/products/export-excel?status=${statusParam}`, `Aguatech_Product_Master_${statusParam}.xlsx`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  title="Download editable Product & Machinery Catalog Excel (.xlsx)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel (.xlsx)</span>
                </button>
                <input
                  ref={productExcelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => handleMasterExcelUpload('products', e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => productExcelInputRef.current?.click()}
                  disabled={isUploadingExcel === 'products'}
                  className="px-3 py-1.5 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
                  title="Upload verified & corrected Product Catalog Excel (.xlsx / .csv) to update or add products"
                >
                  {isUploadingExcel === 'products' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{isUploadingExcel === 'products' ? 'Importing...' : 'Re-Import Excel'}</span>
                </button>
              </div>
            </div>
          </div>

          {excelImportBanner?.target === 'products' && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{excelImportBanner.message}</span>
                </div>
                {excelImportBanner.errors && excelImportBanner.errors.length > 0 && (
                  <ul className="mt-1 text-[11px] text-amber-300 list-disc pl-5">
                    {excelImportBanner.errors.slice(0, 5).map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                )}
              </div>
              <button onClick={() => setExcelImportBanner(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* Machinery Segmentation Tabs */}
          <div className="flex items-center justify-between gap-3 flex-wrap pt-1 pb-1 border-b border-slate-800/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setProductFilterTab('ACTIVE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  productFilterTab === 'ACTIVE'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/10'
                    : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>🟢 Live Sales Catalog ({activeProductsCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setProductFilterTab('DEACTIVATED')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  productFilterTab === 'DEACTIVATED'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10'
                    : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Archive className="w-3.5 h-3.5 text-amber-400" />
                <span>📦 Deactivated / Legacy Fleet ({deactivatedProductsCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setProductFilterTab('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  productFilterTab === 'ALL'
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm shadow-purple-500/10'
                    : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Boxes className="w-3.5 h-3.5 text-purple-400" />
                <span>All Products ({products.length})</span>
              </button>
            </div>
            <div className="text-[11px] text-slate-400 hidden lg:block">
              {productFilterTab === 'ACTIVE' && (
                <span className="text-emerald-400/90 font-medium">
                  Showing 2026 active machinery specifications for quotation preparation & lead matching.
                </span>
              )}
              {productFilterTab === 'DEACTIVATED' && (
                <span className="text-amber-400/90 font-medium">
                  Archived models preserved for Service Desk, AMC, breakdown repairs & past invoice lookup.
                </span>
              )}
              {productFilterTab === 'ALL' && (
                <span className="text-purple-400/90 font-medium">
                  Complete fleet catalog: active sales offers + legacy service equipment.
                </span>
              )}
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1120px] table-fixed">
              <colgroup>
                <col style={{ width: '140px' }} />
                <col style={{ width: '250px' }} />
                <col style={{ width: '130px' }} />
                <col style={{ width: '100px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '85px' }} />
                <col style={{ width: '105px' }} />
                <col style={{ width: '220px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Item Code</th>
                  <th className="py-3 px-4">Equipment Model</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">HSN Code</th>
                  <th className="py-3 px-4 text-right">Base Rate (₹)</th>
                  <th className="py-3 px-4 text-right">GST Rate</th>
                  <th className="py-3 px-4 text-center">Factory Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No products found matching "{searchQuery}".
                      <button onClick={() => setSearchQuery('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredProducts.map((p) => {
                  const meta = parseProductCatalogMeta(p.specsJson);
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-850/60 group cursor-pointer transition-colors ${
                        p.isActive === false ? 'opacity-80 bg-slate-950/40' : ''
                      }`}
                      onClick={() => handleOpenInspectDrawer('products', p)}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-purple-400 whitespace-nowrap truncate" title={p.itemCode}>
                        <div className="flex items-center gap-1.5">
                          <span className="truncate">{p.itemCode}</span>
                          {p.isActive === false && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                              LEGACY
                            </span>
                          )}
                        </div>
                        {meta.erpCode && (
                          <div className="text-[10px] font-normal text-cyan-400/80 truncate" title={`ERP Code: ${meta.erpCode}`}>
                            {meta.erpCode}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white truncate" title={p.name}>{p.name}</div>
                        <div className="text-[11px] text-slate-400 truncate" title={p.description}>{p.description}</div>
                        {p.legacyDescription && (
                          <div className="text-[10px] text-amber-300/80 italic mt-0.5 truncate" title={`Archived previous spec: ${p.legacyDescription}`}>
                            📦 Prev Spec: {p.legacyDescription}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">{p.category.replace(/_/g, ' ')}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-400 whitespace-nowrap">{p.hsnCode}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white text-right whitespace-nowrap">₹{p.basePrice.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400 text-right whitespace-nowrap">{p.gstRate}%</td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-400 whitespace-nowrap">{p.stockQuantity} Units</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleToggleProductActive(p, e)}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 ${
                              p.isActive === false
                                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
                                : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/40 text-amber-300'
                            }`}
                            title={p.isActive === false ? 'Reactivate into Live Sales Catalog (Quotation Ready)' : 'Move to Deactivated / Legacy Fleet (Preserved for Service & AMC)'}
                          >
                            {p.isActive === false ? (
                              <>
                                <Sparkles className="w-3 h-3 text-emerald-400" />
                                <span>Reactivate</span>
                              </>
                            ) : (
                              <>
                                <Archive className="w-3 h-3 text-amber-400" />
                                <span>Deactivate</span>
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleOpenInspectDrawer('products', p)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                            title="Inspect Product details"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal('products', p)}
                            className="px-2 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 font-medium text-[11px] inline-flex items-center gap-1 border border-purple-500/30"
                            title="Edit Product"
                          >
                            <Edit3 className="w-3 h-3 text-purple-400" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteRecord('products', p.id, p.name)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20"
                            title="Delete Product"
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
      )}

      {/* 4. SPARE PARTS MASTER */}
      {activeTab === 'spares' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Spare Parts & Consumables Master</h3>
              <p className="text-xs text-slate-400">Pumps, hydraulic seals, contactors, wheels, hoses, valves, and electrical relays for maintenance</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search part code, name, shelf..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredSpares.length} of ${spares.length} Spares` : `${spares.length} Spares`}
              </span>
            </div>
          </div>
          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse min-w-[1450px] table-fixed">
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '380px' }} />
                <col style={{ width: '200px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '110px' }} />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Part Code</th>
                  <th className="py-3 px-4">Part Name &amp; Description</th>
                  <th className="py-3 px-4">Category / Equipment</th>
                  <th className="py-3 px-4">HSN Code</th>
                  <th className="py-3 px-4">Shelf Location</th>
                  <th className="py-3 px-4 text-right">Unit Cost (₹)</th>
                  <th className="py-3 px-4 text-right">Selling Price (₹)</th>
                  <th className="py-3 px-4 text-center">Stock &amp; ROL Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredSpares.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No spare parts found matching "{searchQuery}".
                      <button onClick={() => setSearchQuery('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredSpares.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-850/60 group cursor-pointer" onClick={() => handleOpenInspectDrawer('spares', s)}>
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400 align-top">
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[11px]">
                        {s.partCode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-white leading-relaxed break-words">
                        {s.name}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <span className="inline-block px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 text-[11px] font-medium leading-normal break-words">
                        {s.compatibleMachines || 'General MHE'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400 whitespace-nowrap align-top">
                      {s.hsnCode || '84312010'}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <span className="text-cyan-300 font-mono text-[11px] px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
                        {s.shelfLocation || 'Wagholi Bay E'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300 text-right whitespace-nowrap align-top">
                      ₹{s.unitCost ? s.unitCost.toLocaleString('en-IN') : '0'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400 text-right whitespace-nowrap align-top">
                      ₹{s.sellingPrice ? s.sellingPrice.toLocaleString('en-IN') : '0'}
                    </td>
                    <td className="py-3.5 px-4 text-center align-top whitespace-nowrap">
                      <div className="font-mono font-bold text-white text-xs">{s.stockQuantity ?? 0} Nos</div>
                      {(s.stockQuantity ?? 0) === 0 ? (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          🔴 OUT OF STOCK
                        </span>
                      ) : (s.stockQuantity ?? 0) <= (s.reorderLevel || 3) ? (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30" title={`Below ROL (${s.reorderLevel || 3} Nos)`}>
                          🟡 ROL TRIGGER
                        </span>
                      ) : (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                          🟢 HEALTHY
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenInspectDrawer('spares', s)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                          title="Inspect Spare details"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal('spares', s)}
                          className="px-2 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 font-medium text-[11px] inline-flex items-center gap-1 border border-amber-500/30"
                          title="Edit Spare"
                        >
                          <Edit3 className="w-3 h-3 text-amber-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteRecord('spares', s.id, s.name)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20"
                          title="Delete Spare"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* 5. UOM MASTER */}
      {activeTab === 'uoms' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Unit of Measurement (UOM) Master</h3>
              <p className="text-xs text-slate-400">GST-compliant standard units for engineering drawings, BOM, inventory, and sales invoicing</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search UOM code, name, symbol..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredUoms.length} of ${uoms.length} Units` : `${uoms.length} Units`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">UOM Code</th>
                <th className="py-3 px-4">Full Unit Name</th>
                <th className="py-3 px-4">Decimal Precision Allowed</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUoms.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No units found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-cyan-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredUoms.map((u) => (
                <tr key={u.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{u.code}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{u.name}</td>
                  <td className="py-3.5 px-4 text-slate-300">{u.isDecimalAllowed ? 'Yes (Allows 0.5, 2.75)' : 'No (Discrete Integers Only)'}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ACTIVE
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('uoms', u)}
                        className="p-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30"
                        title="Edit UOM"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('uoms', u.id, u.code)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete UOM"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. PAYMENT TERMS MASTER */}
      {activeTab === 'payment-terms' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Commercial Payment Terms Master</h3>
              <p className="text-xs text-slate-400">Pre-defined milestone splits: Advance on PO, Against PDI Before Dispatch, Credit against LC</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search payment term, clause..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredPaymentTerms.length} of ${paymentTerms.length} Terms` : `${paymentTerms.length} Terms`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Term Code</th>
                <th className="py-3 px-4">Commercial Term Name</th>
                <th className="py-3 px-4">Advance %</th>
                <th className="py-3 px-4">Balance Credit Days</th>
                <th className="py-3 px-4">Standard Quotation Clause</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredPaymentTerms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No payment terms found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-amber-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredPaymentTerms.map((pt) => (
                <tr key={pt.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{pt.termCode}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{pt.name}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{pt.advancePercentage}%</td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">{pt.balanceDays} Days</td>
                  <td className="py-3.5 px-4 text-slate-400 text-[11px]">{pt.description}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('payment-terms', pt)}
                        className="p-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30"
                        title="Edit Payment Term"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('payment-terms', pt.id, pt.name)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete Payment Term"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. DELIVERY TERMS / INCOTERMS MASTER */}
      {activeTab === 'delivery-terms' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Delivery Terms & Incoterms Master</h3>
              <p className="text-xs text-slate-400">Ex-Works Wagholi Pune, FOR Destination, Door Delivery To-Pay, CIF, FOB with clear scope allocation</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search delivery terms, incoterm..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredDeliveryTerms.length} of ${deliveryTerms.length} Terms` : `${deliveryTerms.length} Terms`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Term Code</th>
                <th className="py-3 px-4">Delivery & Freight Term</th>
                <th className="py-3 px-4">Incoterm</th>
                <th className="py-3 px-4">Freight Scope</th>
                <th className="py-3 px-4">Unloading Scope</th>
                <th className="py-3 px-4">Contractual Clause</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredDeliveryTerms.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No delivery terms found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-purple-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredDeliveryTerms.map((dt) => (
                <tr key={dt.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-purple-400">{dt.termCode}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{dt.name}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">{dt.incoterm}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${dt.freightResponsibility === 'SELLER' ? 'bg-blue-500/10 text-blue-400' : 'bg-slate-800 text-slate-300'
                      }`}>
                      {dt.freightResponsibility} SCOPE
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                      {dt.unloadingScope} SCOPE
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 text-[11px] max-w-sm">{dt.description}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('delivery-terms', dt)}
                        className="p-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30"
                        title="Edit Delivery Term"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('delivery-terms', dt.id, dt.name)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete Delivery Term"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 8. TRANSPORTER & LOGISTICS MASTER */}
      {activeTab === 'transporters' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Transporter & Logistics Master</h3>
              <p className="text-xs text-slate-400">VRL Logistics, SafeXpress, TCI Freight, Gati KWE with local branch godowns and online tracking</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search transporter, GSTIN, city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredTransporters.length} of ${transporters.length} Transporters` : `${transporters.length} Transporters`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Transporter Code</th>
                <th className="py-3 px-4">Transporter Name</th>
                <th className="py-3 px-4">GSTIN</th>
                <th className="py-3 px-4">Branch Contact & Phone</th>
                <th className="py-3 px-4">Local Godown Location</th>
                <th className="py-3 px-4 text-center">Tracking</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTransporters.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No transporters found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-blue-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredTransporters.map((tr) => (
                <tr key={tr.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{tr.transporterCode}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{tr.name}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">{tr.gstin || '27AAACG0000A1Z5'}</td>
                  <td className="py-3.5 px-4">
                    <div className="text-slate-200">{tr.contactPerson}</div>
                    <div className="text-emerald-400 font-mono text-[11px]">{tr.phone}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 text-[11px]">{tr.branchGodownAddress}</td>
                  <td className="py-3.5 px-4 text-center">
                    <a
                      href={tr.trackingUrl || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 font-mono text-[11px]"
                    >
                      Track LR
                    </a>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('transporters', tr)}
                        className="p-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30"
                        title="Edit Transporter"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('transporters', tr.id, tr.name)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete Transporter"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 9. EMPLOYEES MASTER */}
      {activeTab === 'employees' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Employee & Technical Staff Master</h3>
              <p className="text-xs text-slate-400">Sales engineers, shop floor supervisors, quality inspectors, service technicians, and accounts staff</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search employee, dept, role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredEmployees.length} of ${employees.length} Staff` : `${employees.length} Staff Members`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Emp Code</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Base Salary</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No employees found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-indigo-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredEmployees.map((e) => (
                <tr key={e.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">{e.employeeCode}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{e.name}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                      {e.department}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-200">{e.designation}</td>
                  <td className="py-3.5 px-4 font-mono text-emerald-400">{e.phone}</td>
                  <td className="py-3.5 px-4 text-slate-400">{e.email}</td>
                  <td className="py-3.5 px-4 font-mono text-white">₹{e.baseSalary.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {e.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('employees', e)}
                        className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30"
                        title="Edit Employee"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('employees', e.id, e.name)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete Employee"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 10. CHART OF ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Chart of Accounts & General Ledger Heads</h3>
              <p className="text-xs text-slate-400">Assets, Liabilities, Direct Incomes, Direct Expenses, Duties & Taxes (GST Input/Output)</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search ledger account, code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredAccounts.length} of ${accounts.length} Ledgers` : `${accounts.length} Ledgers`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Account Code</th>
                <th className="py-3 px-4">Ledger Account Name</th>
                <th className="py-3 px-4">Group Classification</th>
                <th className="py-3 px-4">Opening Balance</th>
                <th className="py-3 px-4 text-right">Current Balance</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No ledger accounts found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-cyan-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredAccounts.map((a) => (
                <tr key={a.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{a.accountCode}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{a.accountName}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                      {a.groupType.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-400">₹{a.openingBalance.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">₹{a.currentBalance.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('accounts', a)}
                        className="p-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30"
                        title="Edit Account"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('accounts', a.id, a.accountName)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete Account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 11. WORKSTATIONS MASTER */}
      {activeTab === 'workstations' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Shop Floor Workstations & Machine Centers</h3>
              <p className="text-xs text-slate-400">CNC Cutting, Hydraulic Press Brake, MIG Welding Bay, Powder Coating Booth, Load Test Rig</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search workstation, dept, bay..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                {searchQuery ? `${filteredWorkstations.length} of ${workstations.length} Stations` : `${workstations.length} Workstations`}
              </span>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Station Code</th>
                <th className="py-3 px-4">Machine Center Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Daily Capacity</th>
                <th className="py-3 px-4">Station Supervisor</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredWorkstations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No workstations found matching "{searchQuery}".
                    <button onClick={() => setSearchQuery('')} className="ml-2 text-pink-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : filteredWorkstations.map((w) => (
                <tr key={w.id} className="hover:bg-slate-850/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-pink-400">{w.stationCode}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{w.name}</td>
                  <td className="py-3.5 px-4 text-slate-300">{w.department}</td>
                  <td className="py-3.5 px-4 font-mono text-cyan-300">{w.capacityPerDay} Units/Day</td>
                  <td className="py-3.5 px-4 text-slate-200">{w.supervisor || 'Plant Engineer'}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {w.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal('workstations', w)}
                        className="p-1.5 rounded-lg bg-pink-600/20 hover:bg-pink-600/30 text-pink-300 border border-pink-500/30"
                        title="Edit Workstation"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord('workstations', w.id, w.name)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                        title="Delete Workstation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 12. PROJECT MASTER (CAPITAL ENGINEERING CONTRACTS) */}
      {activeTab === 'projects' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-indigo-400" />
                <span>Project Master (AEPL/26-27/XXXX Series)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Official capital machinery contracts tracking Customer PO, Equipment Model, Committed Delivery, Manufacturing Source & Shop Floor Status
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search project, client, PO..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 whitespace-nowrap">
                {searchQuery ? `${filteredProjects.length} of ${projects.length} Projects` : `${projects.length} Active Capital Projects`}
              </span>
              <button
                type="button"
                onClick={() => downloadBackendFile('/api/masters/export-udyog/projects', 'Customer_Order_Status_AEPL.json').catch((err: any) => alert('Export failed: ' + err.message))}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                Export Order Status
              </button>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4 w-[160px]">Project Number</th>
                  <th className="py-3 px-4 w-[240px]">Customer Name</th>
                  <th className="py-3 px-4 w-[140px]">Customer PO Ref</th>
                  <th className="py-3 px-4 min-w-[220px]">Equipment & Model</th>
                  <th className="py-3 px-4 text-center w-[70px]">Qty</th>
                  <th className="py-3 px-4 text-right w-[130px]">PO Amount (₹)</th>
                  <th className="py-3 px-4 w-[140px]">Committed Delivery</th>
                  <th className="py-3 px-4 text-center w-[120px]">MFG Source</th>
                  <th className="py-3 px-4 text-center w-[120px]">Status</th>
                  <th className="py-3 px-4 min-w-[180px]">Remarks & Progress</th>
                  <th className="py-3 px-4 text-right w-[150px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-500">
                      No capital projects found matching "{searchQuery}".
                      <button onClick={() => setSearchQuery('')} className="ml-2 text-indigo-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-850/60 group cursor-pointer" onClick={() => handleOpenInspectDrawer('projects', p)}>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400 whitespace-nowrap">
                      {p.projectNumber}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                      {p.customerName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                      {p.customerPoRef || 'LOI Awaited'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-200 font-medium">{p.equipmentName}</div>
                      {p.partNumber && (
                        <div className="text-[10px] font-mono text-slate-500">{p.partNumber}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-slate-300">
                      {p.quantity}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                      ₹{p.poAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      {p.deliveryCommittedDate ? new Date(p.deliveryCommittedDate).toLocaleDateString('en-IN') : 'As Per Schedule'}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${p.manufacturingType === 'A'
                        ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                        : p.manufacturingType === 'M'
                          ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                          : p.manufacturingType === 'Dingli'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : p.manufacturingType === 'Stackon'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : p.manufacturingType === 'Trading'
                                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                        }`}>
                        {p.manufacturingType === 'A' ? 'Aguatech (A)' : p.manufacturingType === 'M' ? 'Retrofit Mod (M)' : p.manufacturingType === 'Dingli' ? 'Dingli' : p.manufacturingType === 'Stackon' ? 'Stackon' : p.manufacturingType === 'Trading' ? 'Trading Unit' : 'Fabricated (F)'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${p.status === 'READY'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : p.status === 'UNDER_MFG'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}>
                        {p.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px] max-w-xs truncate">
                      {p.generalRemarks || p.problemRemarks || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenInspectDrawer('projects', p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                          title="Inspect Project details"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal('projects', p)}
                          className="px-2 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-medium text-[11px] inline-flex items-center gap-1 border border-indigo-500/30"
                          title="Edit Project"
                        >
                          <Edit3 className="w-3 h-3 text-indigo-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteRecord('projects', p.id, p.projectNumber)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20"
                          title="Delete Project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* 13. PROCESS & ROUTING MASTER (7 FACTORY STAGES) */}
      {activeTab === 'process-routings' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Workflow className="w-5 h-5 text-cyan-400" />
                <span>Process & Routing Master (7 Standard Manufacturing Stages)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Standard factory sequence routing from raw steel cutting to 125% proof load testing and PDI sign-off
              </p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search routing stage, dept..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/20 whitespace-nowrap">
                {searchQuery ? `${filteredProcessRoutings.length} of ${processRoutings.length} Stages` : `${processRoutings.length} Standard Stages`}
              </span>
            </div>
          </div>

          <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] min-h-[350px] border border-slate-800 rounded-xl relative shadow-inner">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 shadow-md">
                <tr className="text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4 text-center w-[80px]">Seq #</th>
                  <th className="py-3 px-4 w-[130px]">Stage Code</th>
                  <th className="py-3 px-4 w-[240px]">Manufacturing Stage Name</th>
                  <th className="py-3 px-4 w-[180px]">Shop Floor Department</th>
                  <th className="py-3 px-4 w-[200px]">Designated Workstation Bay</th>
                  <th className="py-3 px-4 text-right w-[120px]">Cycle Hours</th>
                  <th className="py-3 px-4 min-w-[240px]">Mandatory QA Inspection Checkpoint</th>
                  <th className="py-3 px-4 text-right w-[150px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredProcessRoutings.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No routing stages found matching "{searchQuery}".
                      <button onClick={() => setSearchQuery('')} className="ml-2 text-cyan-400 hover:underline font-semibold">
                        Clear Filter
                      </button>
                    </td>
                  </tr>
                ) : filteredProcessRoutings.map((pr) => (
                  <tr key={pr.id} className="hover:bg-slate-850/60 group cursor-pointer" onClick={() => handleOpenInspectDrawer('process-routings', pr)}>
                    <td className="py-3.5 px-4 text-center font-bold text-cyan-400 font-mono whitespace-nowrap">
                      {pr.sequenceOrder}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-300 whitespace-nowrap">
                      {pr.stageCode}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white whitespace-nowrap">
                      {pr.stageName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                        {pr.department}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">
                      {pr.workstationName}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-400 font-bold whitespace-nowrap">
                      {pr.standardCycleHours.toFixed(1)} hrs
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 text-[11px]">
                      <div className="flex items-center gap-1.5 text-amber-300">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                        <span>{pr.qcInspectionPoint}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenInspectDrawer('process-routings', pr)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                          title="Inspect Routing details"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal('process-routings', pr)}
                          className="px-2 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 font-medium text-[11px] inline-flex items-center gap-1 border border-cyan-500/30"
                          title="Edit Stage"
                        >
                          <Edit3 className="w-3 h-3 text-cyan-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteRecord('process-routings', pr.id, pr.stageName)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20"
                          title="Delete Stage"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* 14. UDYOG ERP & TALLY DATA EXCHANGE HUB */}
      {activeTab === 'udyog-sync' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-6 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-blue-400" />
                <span>Udyog ERP & Tally Prime Data Exchange Hub</span>
              </h3>
              <p className="text-xs text-slate-400">
                Bi-directional master and transaction synchronizer between FlowERP and Udyog MS SQL Server / Tally
              </p>
            </div>
            <span className="text-xs font-mono bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full border border-blue-500/20">
              Zero Double-Entry Bridge
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* INWARD IMPORT: From Udyog/Tally into FlowERP */}
            <div className="p-5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>Inward Import: Pull Masters from Udyog ERP / Tally</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Paste CSV or JSON exported from Udyog ERP (<code className="text-emerald-400">ACMAST</code>, <code className="text-emerald-400">Customer_Order_Status</code>). FlowERP automatically maps Tally Sundry Debtors and Customer POs directly into the master registry.
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportEntityType('CUSTOMERS')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${importEntityType === 'CUSTOMERS'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                >
                  Sundry Debtors (Customers)
                </button>
                <button
                  type="button"
                  onClick={() => setImportEntityType('PROJECTS')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${importEntityType === 'PROJECTS'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                >
                  Customer Order Status (Projects)
                </button>
              </div>

              <div>
                <label className="text-[11px] text-slate-300 font-semibold block mb-1">
                  Paste Raw Data (CSV or JSON):
                </label>
                <textarea
                  rows={6}
                  value={importTextRaw}
                  onChange={(e) => setImportTextRaw(e.target.value)}
                  placeholder={importEntityType === 'CUSTOMERS'
                    ? 'Company Name, GSTIN, Address, Phone, Contact Person\nNLMK India Coating Pvt. Ltd., 27AAGCN8366F1Z4, Shendra MIDC Sambhajinagar, 7087505876, Urvish Agnihotri'
                    : 'SR. NR.,CUSTOMER,P.O. REF.,Project Number,PO Amt,Qty,EQUIPMENT,STATUS\n1,Yanvior,PO/26-27/0418,AEPL/26-27/0095,635000,1,Ele Stacker,UNDER_MFG'
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleImportUdyogData}
                  disabled={isImporting || !importTextRaw.trim()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isImporting ? 'Importing...' : `Import ${importEntityType} to FlowERP`}
                </button>

                {importResult && (
                  <span className="text-xs font-semibold text-emerald-400">
                    ✓ Successfully imported {importResult.importedCount} records!
                  </span>
                )}
              </div>
            </div>

            {/* OUTWARD EXPORT: From FlowERP to Udyog/Tally Format */}
            <div className="p-5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Download className="w-4 h-4 text-blue-400" />
                <span>Outward Export: Feed Confirmed Orders to Udyog ERP</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Once a Sales Order is approved in FlowERP, export it in Udyog’s native schema so your accounts team never re-keys quotations or tax rates into Udyog or Tally.
              </p>

              <div className="space-y-3 pt-2">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white text-xs">Confirmed Sales Orders (SOMAST / SOITEM)</div>
                    <div className="text-[11px] text-slate-400">Exports Order No, Customer, GST breakdown, and Part Numbers</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBackendFile('/api/masters/export-udyog/orders', 'udyog-sales-orders-export.json').catch((err: any) => alert('Export failed: ' + err.message))}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Orders
                  </button>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white text-xs">Customer Order Status Report (AEPL Projects)</div>
                    <div className="text-[11px] text-slate-400">Exports full Friday Management review sheet in native Excel format</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBackendFile('/api/masters/export-udyog/projects', 'Customer_Order_Status_AEPL.json').catch((err: any) => alert('Export failed: ' + err.message))}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Projects
                  </button>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white text-xs">Tally Prime XML / JSON Customer Ledger</div>
                    <div className="text-[11px] text-slate-400">Sundry Debtors master with GSTIN and billing address</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBackendFile('/api/masters/export-udyog/customers', 'tally-sundry-debtors.json').catch((err: any) => alert('Export failed: ' + err.message))}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Ledger
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 15. CLOUD BACKUP & DISASTER RECOVERY */}
      {activeTab === 'backup' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-6 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-emerald-400" />
                <span>Automated Cloud Backup & Disaster Recovery Console</span>
              </h3>
              <p className="text-xs text-slate-400">
                Continuous cloud snapshots, SQLite WAL durability, and one-click universal database downloads
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerBackup}
                disabled={isTriggeringBackup}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTriggeringBackup ? 'animate-spin' : ''}`} />
                {isTriggeringBackup ? 'Creating Snapshot...' : 'Trigger Instant Cloud Backup'}
              </button>

              <button
                type="button"
                onClick={() => downloadBackendFile('/api/backup/download', 'aguatech-flowerp-backup.db').catch((err: any) => alert('Backup download failed: ' + err.message))}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/30 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Download Database (.db)
              </button>

              <button
                type="button"
                onClick={() => downloadBackendFile('/api/backup/export-json', 'aguatech-flowerp-backup.json').catch((err: any) => alert('JSON export failed: ' + err.message))}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
              >
                <FileText className="w-3.5 h-3.5" />
                Universal JSON Dump
              </button>
            </div>
          </div>

          {backupSuccessMsg && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{backupSuccessMsg}</span>
            </div>
          )}

          {/* Backup Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Database Engine</div>
              <div className="text-sm font-bold text-white mt-1">SQLite WAL High-Concurrency</div>
              <div className="text-[11px] text-emerald-400 mt-0.5">PostgreSQL Cloud Ready</div>
            </div>

            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Active Database Size</div>
              <div className="text-xl font-bold text-cyan-400 mt-1">
                {backupStatus?.databaseSizeMb || '12.4'} MB
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Compact & High-Performance</div>
            </div>

            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Automated Interval Schedule</div>
              <div className="text-xs font-bold text-emerald-400 mt-1">
                {backupStatus?.scheduledInterval || 'Daily at 02:00 AM IST'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">30-Day Rolling Cloud Retention</div>
            </div>

            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Last Verified Snapshot</div>
              <div className="text-xs font-bold text-slate-200 mt-1">
                {backupStatus?.lastBackupTimestamp ? new Date(backupStatus.lastBackupTimestamp).toLocaleString('en-IN') : 'Just now'}
              </div>
              <div className="text-[11px] text-emerald-400 mt-0.5">System Online & Protected</div>
            </div>
          </div>

          {/* Table Counts Overview */}
          {backupStatus?.tableCounts && (
            <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                Current Protected Records in Cloud Database:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3 text-center">
                {Object.entries(backupStatus.tableCounts).map(([tableName, count]) => (
                  <div key={tableName} className="p-2.5 bg-slate-950/80 rounded-lg border border-slate-800/80">
                    <div className="text-lg font-bold text-white font-mono">{count}</div>
                    <div className="text-[10px] text-slate-400 capitalize truncate mt-0.5">{tableName}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Backup Snapshots List */}
          {backupStatus?.backupFiles && backupStatus.backupFiles.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Recent Cloud Snapshots on Disk:
              </div>
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60 divide-y divide-slate-800/60 text-xs">
                {backupStatus.backupFiles.map((bf) => (
                  <div key={bf.filename} className="p-3 flex items-center justify-between hover:bg-slate-900/40 transition-colors">
                    <div className="flex items-center gap-2.5">
                      <Database className="w-4 h-4 text-emerald-400" />
                      <span className="font-mono text-slate-200 font-semibold">{bf.filename}</span>
                    </div>
                    <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
                      <span>{bf.sizeKb} KB</span>
                      <span>{new Date(bf.createdAt).toLocaleString('en-IN')}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                        Verified
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Slide-over Inspect Customer Shipping Plants Drawer */}
      {selectedCustomerAddresses && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-400" />
                  <span>{selectedCustomerAddresses.companyName}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Billing GSTIN: <span className="font-mono text-slate-200">{selectedCustomerAddresses.gstin || 'None'}</span> | Billing Address: {selectedCustomerAddresses.billingAddress}
                </p>
              </div>
              <button onClick={() => setSelectedCustomerAddresses(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* List of Registered Plants */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Registered Delivery Works &amp; Shipping Sites:
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Manage multi-plant factory works, branch GSTINs, and default dispatch addresses for this customer
                  </p>
                </div>
                {!isAddingPlant ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleCancelPlantForm();
                      setIsAddingPlant(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Plant Site</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCancelPlantForm}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Form</span>
                  </button>
                )}
              </div>

              {isAddingPlant && (
                <form onSubmit={handleSaveShippingPlant} className="p-4 rounded-xl bg-slate-900 border border-blue-500/40 space-y-3 text-xs shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="font-bold text-white text-xs flex items-center gap-2">
                      <span className="p-1 rounded bg-blue-500/20 text-blue-400">
                        {editingPlantId ? <Edit3 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                      <span>
                        {editingPlantId ? `Edit Plant / Works: ${plantFormData.plantName || 'Selected Site'}` : 'Register New Physical Delivery Location'}
                      </span>
                    </div>
                    {editingPlantId && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Editing ID: {editingPlantId.slice(-6)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Plant / Site Name *</label>
                      <input
                        type="text"
                        required
                        value={plantFormData.plantName}
                        onChange={(e) => setPlantFormData({ ...plantFormData, plantName: e.target.value })}
                        placeholder="e.g. Unit - Hariomkar 20 Km Stone / Talegaon Works"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Site Contact Person</label>
                      <input
                        type="text"
                        value={plantFormData.siteContactName}
                        onChange={(e) => setPlantFormData({ ...plantFormData, siteContactName: e.target.value })}
                        placeholder="e.g. Ramesh More / Mahesh Buwa"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[11px] text-slate-400 block mb-1">Site Delivery Address *</label>
                      <input
                        type="text"
                        required
                        value={plantFormData.address}
                        onChange={(e) => setPlantFormData({ ...plantFormData, address: e.target.value })}
                        placeholder="KH.No. 409/3, 410,411 Village.Gumthala, Tah. Kamptee"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">City</label>
                      <input
                        type="text"
                        value={plantFormData.city}
                        onChange={(e) => setPlantFormData({ ...plantFormData, city: e.target.value })}
                        placeholder="Nagpur / Pune"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Pincode</label>
                      <input
                        type="text"
                        value={plantFormData.pincode}
                        onChange={(e) => setPlantFormData({ ...plantFormData, pincode: e.target.value })}
                        placeholder="441104"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Site Phone / WhatsApp</label>
                      <input
                        type="text"
                        value={plantFormData.sitePhone}
                        onChange={(e) => setPlantFormData({ ...plantFormData, sitePhone: e.target.value })}
                        placeholder="+91-9687997386"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Branch GSTIN (if distinct)</label>
                      <input
                        type="text"
                        value={plantFormData.branchGstin}
                        onChange={(e) => setPlantFormData({ ...plantFormData, branchGstin: e.target.value })}
                        placeholder="27AAGCH6000C1Z5"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono uppercase focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[11px] text-slate-400 block mb-1">
                        Plant-Connected Email IDs (Comma-separated — auto-synced on quotation dispatch)
                      </label>
                      <input
                        type="text"
                        value={plantFormData.plantEmails || ''}
                        onChange={(e) => setPlantFormData({ ...plantFormData, plantEmails: e.target.value })}
                        placeholder="e.g. purchase.chakan@tatamotors.com, plant1.buyer@tatamotors.com"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-cyan-300 font-mono text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-300 select-none">
                      <input
                        type="checkbox"
                        checked={plantFormData.isDefault}
                        onChange={(e) => setPlantFormData({ ...plantFormData, isDefault: e.target.checked })}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0 bg-slate-800"
                      />
                      <span>Set as Default Dispatch Plant for Quotations &amp; Orders</span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleCancelPlantForm}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingPlant}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow"
                      >
                        {isSavingPlant ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{editingPlantId ? 'Update Plant Details' : 'Save Plant Location'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {(!selectedCustomerAddresses.shippingAddresses || selectedCustomerAddresses.shippingAddresses.length === 0) && !isAddingPlant && (
                <div className="p-6 rounded-xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-2">
                  <MapPin className="w-6 h-6 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400">No separate delivery works or plant sites registered yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      handleCancelPlantForm();
                      setIsAddingPlant(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Register Primary Plant Location</span>
                  </button>
                </div>
              )}

              {selectedCustomerAddresses.shippingAddresses?.map((sa: any) => (
                <div
                  key={sa.id}
                  className={`p-4 rounded-xl bg-slate-900 border space-y-2 text-xs transition-colors ${
                    editingPlantId === sa.id ? 'border-amber-500/60 ring-1 ring-amber-500/30' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                      <span className="font-bold text-white text-sm">{sa.plantName}</span>
                      {sa.isDefault ? (
                        <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-semibold text-[10px] border border-blue-500/30">
                          Default Dispatch Plant
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultShippingPlant(sa.id, sa.plantName)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-blue-600/30 hover:text-blue-300 text-slate-400 font-medium text-[10px] transition-colors"
                          title="Click to set this plant as primary dispatch site"
                        >
                          Set as Default
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartEditPlant(sa)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-600/20 hover:text-amber-300 text-slate-300 font-semibold text-[11px] flex items-center gap-1 transition-colors border border-slate-700"
                        title="Edit plant address and site in-charge details"
                      >
                        <Edit3 className="w-3 h-3 text-amber-400" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteShippingPlant(sa.id, sa.plantName)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-rose-600/20 text-slate-400 hover:text-rose-400 transition-colors border border-slate-700"
                        title="Delete this plant site"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-slate-300">
                    {sa.address}{sa.city ? `, ${sa.city}` : ''}{sa.state ? `, ${sa.state}` : ''}{sa.pincode ? ` - ${sa.pincode}` : ''}
                  </p>
                  {sa.branchGstin && (
                    <div className="text-[11px] text-slate-400">
                      Site GSTIN: <span className="font-mono text-slate-200">{sa.branchGstin}</span>
                    </div>
                  )}
                  {sa.plantEmails && (
                    <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5">
                      <span>Plant Emails:</span>
                      {String(sa.plantEmails)
                        .split(/[;,]+/)
                        .map((em: string) => em.trim())
                        .filter(Boolean)
                        .map((em: string) => (
                          <span
                            key={em}
                            className="px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 font-mono text-[10px]"
                          >
                            {em}
                          </span>
                        ))}
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-800 flex justify-between text-slate-400 font-mono text-[11px]">
                    <span>Site In-Charge: {sa.siteContactName || selectedCustomerAddresses.contactPerson || 'Not Specified'}</span>
                    <span>Contact: {sa.sitePhone || selectedCustomerAddresses.phone || 'Not Specified'}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-800">
              <button
                onClick={() => setSelectedCustomerAddresses(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE MASTER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">
                  Add New {activeTab.replace('-', ' ').toUpperCase()} Record
                </h3>
                <p className="text-xs text-slate-400">Fill standard enterprise fields to add to the ERP relational schema</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="space-y-4 text-xs">
              {/* CUSTOMER FORM */}
              {activeTab === 'customers' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Company / Entity Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.companyName || ''}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="e.g. Tata AutoComp Systems Ltd."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Primary Contact Person</label>
                    <input
                      type="text"
                      value={formData.contactPerson || ''}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      placeholder="e.g. Ramesh Shinde"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Mobile / Phone *</label>
                    <input
                      type="text"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="e.g. +91-9822301760"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Email Address</label>
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="purchase@tatacomponents.com"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 font-semibold">GSTIN Number</label>
                      <button
                        type="button"
                        onClick={() => executeGstLookup(false, 'customers')}
                        disabled={isFetchingGst || !formData.gstin || formData.gstin.length < 15}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all ${
                          formData.gstin?.length === 15
                            ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-500/30'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                        title="Auto-fill Company Name, PAN, Billing Address, City & State from GST registry"
                      >
                        {isFetchingGst ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-white" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                            <span>⚡ Auto-Fill from GST</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      value={formData.gstin || ''}
                      onChange={(e) => handleGstinInputChange(e.target.value, false, 'customers')}
                      placeholder="e.g. 27AAWCA1592J1Z2"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                    {gstLookupNotice && (
                      <p className={`text-[11px] mt-1 font-medium ${
                        gstLookupNotice.type === 'success' ? 'text-emerald-400' :
                        gstLookupNotice.type === 'error' ? 'text-rose-400' : 'text-blue-400'
                      }`}>
                        {gstLookupNotice.text}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">PAN Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={formData.pan || ''}
                      onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                      placeholder="AAWCA1592J"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Registered Billing Address *</label>
                    <input
                      type="text"
                      required
                      value={formData.billingAddress || ''}
                      onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
                      placeholder="e.g. Plot No. 12, Bhosari Industrial Area, MIDC, Pune"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">City</label>
                    <input
                      type="text"
                      value={formData.city || ''}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Pune"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">State & State Code</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={formData.state || 'Maharashtra'}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        placeholder="Maharashtra"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={formData.stateCode || 'MH'}
                        onChange={(e) => setFormData({ ...formData, stateCode: e.target.value.toUpperCase() })}
                        placeholder="MH"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Default Payment Terms</label>
                    <input
                      type="text"
                      value={formData.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI'}
                      onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* VENDOR FORM */}
              {activeTab === 'vendors' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Supplier Company Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.companyName || ''}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="e.g. Wipro Hydraulics Ltd."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={formData.contactPerson || ''}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      placeholder="e.g. Prakash Rao"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91-9845000000"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Official Email Address *</label>
                    <input
                      type="email"
                      required
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="sales.pune@supplier.com"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Supply Category</label>
                    <select
                      value={formData.category || 'HYDRAULICS'}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="STEEL">STEEL</option>
                      <option value="HYDRAULICS">HYDRAULICS</option>
                      <option value="ELECTRICAL">ELECTRICAL</option>
                      <option value="MOTORS">MOTORS</option>
                      <option value="VALVES">VALVES</option>
                      <option value="FASTENERS">FASTENERS</option>
                      <option value="SPARES">SPARES</option>
                      <option value="BEARINGS">BEARINGS</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 font-semibold">GSTIN Number</label>
                      <button
                        type="button"
                        onClick={() => executeGstLookup(false, 'vendors')}
                        disabled={isFetchingGst || !formData.gstin || formData.gstin.length < 15}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all ${
                          formData.gstin?.length === 15
                            ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-500/30'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                        title="Auto-fill Supplier Name, PAN, Factory Address, City & State from GST registry"
                      >
                        {isFetchingGst ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-white" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                            <span>⚡ Auto-Fill from GST</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      value={formData.gstin || ''}
                      onChange={(e) => handleGstinInputChange(e.target.value, false, 'vendors')}
                      placeholder="e.g. 27AAACW5842K1Z9"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">PAN Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={formData.pan || ''}
                      onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                      placeholder="AAACW5842K"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Payment Terms</label>
                    <input
                      type="text"
                      value={formData.paymentTerms || ''}
                      onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                      placeholder="30 Days Credit from MRN"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Full Works / Factory Address *</label>
                    <input
                      type="text"
                      required
                      value={formData.address || ''}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Plot No. 88, Sector 10, Bhosari MIDC, Pune - 411026"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">City</label>
                    <input
                      type="text"
                      value={formData.city || ''}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Pune"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">State</label>
                    <input
                      type="text"
                      value={formData.state || 'Maharashtra'}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="Maharashtra"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* PRODUCT FORM */}
              {activeTab === 'products' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Item / Model Code *</label>
                    <input
                      type="text"
                      required
                      value={formData.itemCode || ''}
                      onChange={(e) => setFormData({ ...formData, itemCode: e.target.value.toUpperCase() })}
                      placeholder="e.g. AG-STK-15"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Category</label>
                    <select
                      value={formData.category || 'PALLET_TRUCKS'}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="PALLET_TRUCKS">PALLET TRUCKS (HPT / BOPT)</option>
                      <option value="TOW_TRUCKS">TOW TRACTORS & TUGGERS</option>
                      <option value="SCISSOR_LIFTS">SCISSOR LIFT TABLES</option>
                      <option value="STACKERS">STACKERS (MANUAL / SEMI / FULL)</option>
                      <option value="REACH_TRUCKS">REACH TRUCKS & PANTOGRAPH</option>
                      <option value="FORKLIFTS">FORKLIFT TRUCKS</option>
                      <option value="AERIAL_WORK_PLATFORMS">AERIAL WORK PLATFORMS (AWP / MEWP)</option>
                      <option value="GOODS_LIFTS">GOODS LIFTS & VRC</option>
                      <option value="DOCK_EQUIPMENT">DOCK LEVELERS & YARD RAMPS</option>
                      <option value="DRUM_HANDLING">DRUM HANDLING EQUIPMENT</option>
                      <option value="CRANES">CRANES (EOT / JIB / GANTRY / FLOOR)</option>
                      <option value="HOISTS">ELECTRIC CHAIN & ROPE HOISTS</option>
                      <option value="AUTOMOTIVE_LIFTS">AUTOMOTIVE LIFTS & HOISTS</option>
                      <option value="MATERIAL_HANDLING">MATERIAL HANDLING (LEGACY)</option>
                      <option value="HYDRAULIC_LIFTS">HYDRAULIC LIFTS (LEGACY)</option>
                      <option value="CAR_HOISTS">CAR HOISTS (LEGACY)</option>
                      <option value="CUSTOM_EQUIPMENT">CUSTOM EQUIPMENT</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Equipment Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Electric Stacker 1.5 Ton (3.0m Duplex Mast)"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">HSN Code</label>
                    <input
                      type="text"
                      value={formData.hsnCode || '8427'}
                      onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                      placeholder="8427"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Base Price (₹) *</label>
                    <input
                      type="number"
                      required
                      value={formData.basePrice || ''}
                      onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                      placeholder="285000"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">GST Rate (%)</label>
                    <input
                      type="number"
                      value={formData.gstRate || 18.0}
                      onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Reorder Alert Stock</label>
                    <input
                      type="number"
                      value={formData.reorderLevel || 2}
                      onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* SPARES FORM */}
              {activeTab === 'spares' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Part Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Hydraulic Seal Kit 80mm Bore"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Compatible Machines</label>
                    <input
                      type="text"
                      value={formData.compatibleMachines || ''}
                      onChange={(e) => setFormData({ ...formData, compatibleMachines: e.target.value })}
                      placeholder="Electric Stacker 1.5T, Scissor Lift"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Shelf / Bin Location</label>
                    <input
                      type="text"
                      value={formData.shelfLocation || 'Rack B-04'}
                      onChange={(e) => setFormData({ ...formData, shelfLocation: e.target.value })}
                      placeholder="Rack B-04"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Unit Cost (₹) *</label>
                    <input
                      type="number"
                      required
                      value={formData.unitCost || ''}
                      onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                      placeholder="2800"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Selling Price (₹) *</label>
                    <input
                      type="number"
                      required
                      value={formData.sellingPrice || ''}
                      onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                      placeholder="4500"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* UOM FORM */}
              {activeTab === 'uoms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">UOM Code (GST) *</label>
                    <input
                      type="text"
                      required
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. SET / MTR / KGS"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Full Unit Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Sets / Meters / Kilograms"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2 flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="decimalAllowed"
                      checked={Boolean(formData.isDecimalAllowed)}
                      onChange={(e) => setFormData({ ...formData, isDecimalAllowed: e.target.checked })}
                      className="rounded bg-slate-900 border-slate-800 text-blue-600 focus:ring-0"
                    />
                    <label htmlFor="decimalAllowed" className="text-slate-300">Allow Decimal Quantities (e.g. 2.5 Mtr, 12.75 Kg)</label>
                  </div>
                </div>
              )}

              {/* PAYMENT TERMS FORM */}
              {activeTab === 'payment-terms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Term Code *</label>
                    <input
                      type="text"
                      required
                      value={formData.termCode || ''}
                      onChange={(e) => setFormData({ ...formData, termCode: e.target.value.toUpperCase() })}
                      placeholder="e.g. ADV-50-PDI-50"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Commercial Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="50% Advance with PO, 50% Against PDI"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Advance Required (%)</label>
                    <input
                      type="number"
                      value={formData.advancePercentage || 50}
                      onChange={(e) => setFormData({ ...formData, advancePercentage: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Balance Credit Days</label>
                    <input
                      type="number"
                      value={formData.balanceDays || 0}
                      onChange={(e) => setFormData({ ...formData, balanceDays: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Contractual Clause Description</label>
                    <textarea
                      rows={2}
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="50% advance payable with purchase order confirmation, remaining 50% payable prior to dispatch upon PDI approval."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* DELIVERY TERMS FORM */}
              {activeTab === 'delivery-terms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Term Code *</label>
                    <input
                      type="text"
                      required
                      value={formData.termCode || ''}
                      onChange={(e) => setFormData({ ...formData, termCode: e.target.value.toUpperCase() })}
                      placeholder="e.g. EXW-WAGHOLI / FOR-DEST"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Delivery Term Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Ex-Works Wagholi Pune"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Freight Scope</label>
                    <select
                      value={formData.freightResponsibility || 'BUYER'}
                      onChange={(e) => setFormData({ ...formData, freightResponsibility: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="BUYER">BUYER SCOPE (To-Pay)</option>
                      <option value="SELLER">SELLER SCOPE (Paid / Inclusive)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Unloading Scope</label>
                    <select
                      value={formData.unloadingScope || 'BUYER'}
                      onChange={(e) => setFormData({ ...formData, unloadingScope: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="BUYER">BUYER SCOPE (Crane/Forklift at Site)</option>
                      <option value="SELLER">SELLER SCOPE</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Contractual Description</label>
                    <input
                      type="text"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Dispatch from Aguatech Wagholi plant. Freight and transit insurance extra at actuals."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* TRANSPORTERS FORM */}
              {activeTab === 'transporters' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Transporter / Logistics Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. SafeXpress Logistics Ltd."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Transporter GSTIN</label>
                    <input
                      type="text"
                      value={formData.gstin || ''}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                      placeholder="27AAACS0000Z1ZT"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Contact Phone *</label>
                    <input
                      type="text"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91-9822000000"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Local Branch Godown Location</label>
                    <input
                      type="text"
                      value={formData.branchGodownAddress || ''}
                      onChange={(e) => setFormData({ ...formData, branchGodownAddress: e.target.value })}
                      placeholder="Wagholi Bypass Godown, Pune"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Online Tracking URL</label>
                    <input
                      type="text"
                      value={formData.trackingUrl || ''}
                      onChange={(e) => setFormData({ ...formData, trackingUrl: e.target.value })}
                      placeholder="https://www.safexpress.com/tracking"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* EMPLOYEES FORM */}
              {activeTab === 'employees' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Employee Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Sandeep Jadhav"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Department</label>
                    <select
                      value={formData.department || 'PRODUCTION'}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="SALES">SALES</option>
                      <option value="PRODUCTION">PRODUCTION</option>
                      <option value="QUALITY">QUALITY</option>
                      <option value="SERVICE">SERVICE</option>
                      <option value="ACCOUNTS">ACCOUNTS</option>
                      <option value="DESIGN">DESIGN</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Designation *</label>
                    <input
                      type="text"
                      required
                      value={formData.designation || ''}
                      onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                      placeholder="Shop Floor Lead"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91-9822301760"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="sandeep@aguatech.in"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Base Monthly Salary (₹)</label>
                    <input
                      type="number"
                      value={formData.baseSalary || 35000}
                      onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* ACCOUNTS FORM */}
              {activeTab === 'accounts' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Ledger Account Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.accountName || ''}
                      onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                      placeholder="e.g. Factory Power & Electricity Charges"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Group Type</label>
                    <select
                      value={formData.groupType || 'DIRECT_EXPENSE'}
                      onChange={(e) => setFormData({ ...formData, groupType: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="ASSETS">ASSETS</option>
                      <option value="LIABILITIES">LIABILITIES</option>
                      <option value="DIRECT_INCOME">DIRECT INCOME</option>
                      <option value="DIRECT_EXPENSE">DIRECT EXPENSE</option>
                      <option value="INDIRECT_EXPENSE">INDIRECT EXPENSE</option>
                      <option value="DUTIES_TAXES">DUTIES & TAXES</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Opening Balance (₹)</label>
                    <input
                      type="number"
                      value={formData.openingBalance || 0}
                      onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* WORKSTATIONS FORM */}
              {activeTab === 'workstations' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Machine Center / Workstation Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. 50-Ton Hydraulic Press Brake"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Department</label>
                    <select
                      value={formData.department || 'FABRICATION'}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="FABRICATION">FABRICATION</option>
                      <option value="MACHINING">MACHINING</option>
                      <option value="WELDING">WELDING</option>
                      <option value="PAINTING">PAINTING</option>
                      <option value="TESTING_QC">TESTING QC</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Daily Capacity (Units)</label>
                    <input
                      type="number"
                      value={formData.capacityPerDay || 4}
                      onChange={(e) => setFormData({ ...formData, capacityPerDay: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Station Supervisor</label>
                    <input
                      type="text"
                      value={formData.supervisor || ''}
                      onChange={(e) => setFormData({ ...formData, supervisor: e.target.value })}
                      placeholder="e.g. Rajesh Patil"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* PROJECTS FORM */}
              {activeTab === 'projects' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Project Number * (Series AEPL/26-27/XXXX)</label>
                    <input
                      type="text"
                      required
                      value={formData.projectNumber || ''}
                      onChange={(e) => setFormData({ ...formData, projectNumber: e.target.value.toUpperCase() })}
                      placeholder="e.g. AEPL/26-27/0145"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Customer / Client Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.customerName || ''}
                      onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                      placeholder="e.g. Kalyani Technoforge Ltd."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Customer PO Ref Number</label>
                    <input
                      type="text"
                      value={formData.customerPoRef || ''}
                      onChange={(e) => setFormData({ ...formData, customerPoRef: e.target.value })}
                      placeholder="PO/26-27/8842 or LOI Received"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Equipment Name & Specs *</label>
                    <input
                      type="text"
                      required
                      value={formData.equipmentName || ''}
                      onChange={(e) => setFormData({ ...formData, equipmentName: e.target.value })}
                      placeholder="e.g. Industrial Goods Lift 2000 Kg (G+2 Floors)"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Internal Part Number / Model Code</label>
                    <input
                      type="text"
                      value={formData.partNumber || ''}
                      onChange={(e) => setFormData({ ...formData, partNumber: e.target.value.toUpperCase() })}
                      placeholder="e.g. AGPL-MHE-LFT-2000"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Quantity</label>
                      <input
                        type="number"
                        value={formData.quantity || 1}
                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">PO Value (₹)</label>
                      <input
                        type="number"
                        value={formData.poAmount || ''}
                        onChange={(e) => setFormData({ ...formData, poAmount: e.target.value })}
                        placeholder="640000"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Committed Delivery Date</label>
                    <input
                      type="date"
                      value={formData.deliveryCommittedDate || ''}
                      onChange={(e) => setFormData({ ...formData, deliveryCommittedDate: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Manufacturing Source</label>
                    <select
                      value={formData.manufacturingType || 'A'}
                      onChange={(e) => setFormData({ ...formData, manufacturingType: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="A">Aguatech Wagholi Works (A - In-House)</option>
                      <option value="M">Retrofit / Custom Modification on Base Machine (M)</option>
                      <option value="Dingli">Dingli Dealership Trading Unit</option>
                      <option value="Stackon">Stackon Dealership Unit</option>
                      <option value="Trading">Imported China / Dealership Trading</option>
                      <option value="F">Fabricated Outsource (F)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Production Status</label>
                    <select
                      value={formData.status || 'UNDER_MFG'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="UNDER_MFG">UNDER MFG</option>
                      <option value="UNDER_PROCESS">UNDER PROCESS</option>
                      <option value="READY">READY FOR DISPATCH</option>
                      <option value="WAITING_FOR_PO">WAITING FOR PO / ADVANCE</option>
                      <option value="DISPATCHED">DISPATCHED</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">ABG / PBG Bank Guarantee</label>
                    <input
                      type="text"
                      value={formData.abgPbgStatus || ''}
                      onChange={(e) => setFormData({ ...formData, abgPbgStatus: e.target.value })}
                      placeholder="e.g. 10% PBG Submitted"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Remarks & Shop Floor Progress</label>
                    <input
                      type="text"
                      value={formData.generalRemarks || ''}
                      onChange={(e) => setFormData({ ...formData, generalRemarks: e.target.value })}
                      placeholder="e.g. Equipment ready at Wagholi works. Awaiting dispatch clearance."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* PROCESS ROUTINGS FORM */}
              {activeTab === 'process-routings' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Sequence Order Number *</label>
                    <input
                      type="number"
                      required
                      value={formData.sequenceOrder || (processRoutings.length + 1)}
                      onChange={(e) => setFormData({ ...formData, sequenceOrder: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Stage Code * (e.g. STG-08)</label>
                    <input
                      type="text"
                      required
                      value={formData.stageCode || ''}
                      onChange={(e) => setFormData({ ...formData, stageCode: e.target.value.toUpperCase() })}
                      placeholder="STG-08"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Manufacturing Stage Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.stageName || ''}
                      onChange={(e) => setFormData({ ...formData, stageName: e.target.value })}
                      placeholder="e.g. Electrical Control Panel Wiring & Limit Switch Assembly"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Shop Floor Department</label>
                    <select
                      value={formData.department || 'ASSEMBLY'}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="FABRICATION">FABRICATION</option>
                      <option value="MACHINING">MACHINING</option>
                      <option value="WELDING">WELDING</option>
                      <option value="PAINTING">PAINTING</option>
                      <option value="ASSEMBLY">ASSEMBLY</option>
                      <option value="QUALITY">QUALITY INSPECTION</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Designated Workstation Bay</label>
                    <input
                      type="text"
                      value={formData.workstationName || ''}
                      onChange={(e) => setFormData({ ...formData, workstationName: e.target.value })}
                      placeholder="e.g. Electrical Wiring Station / Bay 3"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Standard Cycle Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      value={formData.standardCycleHours || 4.0}
                      onChange={(e) => setFormData({ ...formData, standardCycleHours: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Mandatory QA Inspection Checkpoint</label>
                    <input
                      type="text"
                      value={formData.qcInspectionPoint || ''}
                      onChange={(e) => setFormData({ ...formData, qcInspectionPoint: e.target.value })}
                      placeholder="e.g. Insulation resistance & earth continuity test (>2M ohm)"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20"
                >
                  Save Master Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MASTER RECORD MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-indigo-400" />
                  <span>Edit {editingType.replace('-', ' ').toUpperCase()} Record</span>
                </h3>
                <p className="text-xs text-slate-400">Modify live enterprise record in database</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateRecord} className="space-y-4 text-xs">
              {/* CUSTOMER EDIT */}
              {editingType === 'customers' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Company / Entity Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.companyName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, companyName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={editFormData.contactPerson || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, contactPerson: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Mobile / Phone *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.phone || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Email</label>
                    <input
                      type="email"
                      value={editFormData.email || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 font-semibold">GSTIN</label>
                      <button
                        type="button"
                        onClick={() => executeGstLookup(true, 'customers')}
                        disabled={isFetchingGst || !editFormData.gstin || editFormData.gstin.length < 15}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all ${
                          editFormData.gstin?.length === 15
                            ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-500/30'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                        title="Auto-fill details from GST registry"
                      >
                        {isFetchingGst ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-white" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                            <span>⚡ Auto-Fill</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      value={editFormData.gstin || ''}
                      onChange={(e) => handleGstinInputChange(e.target.value, true, 'customers')}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">PAN Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={editFormData.pan || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, pan: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Billing Address</label>
                    <input
                      type="text"
                      value={editFormData.billingAddress || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, billingAddress: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">City</label>
                    <input
                      type="text"
                      value={editFormData.city || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">State & State Code</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editFormData.state || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={editFormData.stateCode || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, stateCode: e.target.value.toUpperCase() })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Payment Terms</label>
                    <input
                      type="text"
                      value={editFormData.paymentTerms || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, paymentTerms: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <div>
                        <div className="text-white font-semibold text-xs flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Delivery Works &amp; Plant Sites ({editFormData.shippingAddresses?.length || 0})</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Manage factory dispatch locations, branch GSTINs, and default delivery sites
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCustomerAddresses(editFormData)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Manage / Edit Plant Sites</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR EDIT */}
              {editingType === 'vendors' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Supplier Company Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.companyName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, companyName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={editFormData.contactPerson || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, contactPerson: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.phone || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Official Email Address *</label>
                    <input
                      type="email"
                      required
                      value={editFormData.email || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Supply Category</label>
                    <select
                      value={editFormData.category || 'HYDRAULICS'}
                      onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="STEEL">STEEL</option>
                      <option value="HYDRAULICS">HYDRAULICS</option>
                      <option value="ELECTRICAL">ELECTRICAL</option>
                      <option value="MOTORS">MOTORS</option>
                      <option value="VALVES">VALVES</option>
                      <option value="FASTENERS">FASTENERS</option>
                      <option value="SPARES">SPARES</option>
                      <option value="BEARINGS">BEARINGS</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 font-semibold">GSTIN</label>
                      <button
                        type="button"
                        onClick={() => executeGstLookup(true, 'customers')}
                        disabled={isFetchingGst || !editFormData.gstin || editFormData.gstin.length < 15}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all ${
                          editFormData.gstin?.length === 15
                            ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-500/30'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                        title="Auto-fill details from GST registry"
                      >
                        {isFetchingGst ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-white" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                            <span>⚡ Auto-Fill</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      value={editFormData.gstin || ''}
                      onChange={(e) => handleGstinInputChange(e.target.value, true, 'customers')}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">PAN Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={editFormData.pan || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, pan: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Works / Factory Address *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.address || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">City</label>
                    <input
                      type="text"
                      value={editFormData.city || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Payment Terms</label>
                    <input
                      type="text"
                      value={editFormData.paymentTerms || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, paymentTerms: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* PROJECT EDIT */}
              {editingType === 'projects' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Project Number *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.projectNumber || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, projectNumber: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Customer / Client Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.customerName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, customerName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Customer PO Ref</label>
                    <input
                      type="text"
                      value={editFormData.customerPoRef || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, customerPoRef: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Equipment Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.equipmentName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, equipmentName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Internal Part Number</label>
                    <input
                      type="text"
                      value={editFormData.partNumber || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, partNumber: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Quantity</label>
                      <input
                        type="number"
                        value={editFormData.quantity || 1}
                        onChange={(e) => setEditFormData({ ...editFormData, quantity: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">PO Amount (₹)</label>
                      <input
                        type="number"
                        value={editFormData.poAmount || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, poAmount: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Committed Delivery Date</label>
                    <input
                      type="date"
                      value={editFormData.deliveryCommittedDate ? new Date(editFormData.deliveryCommittedDate).toISOString().split('T')[0] : ''}
                      onChange={(e) => setEditFormData({ ...editFormData, deliveryCommittedDate: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Manufacturing Source</label>
                    <select
                      value={editFormData.manufacturingType || 'A'}
                      onChange={(e) => setEditFormData({ ...editFormData, manufacturingType: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="A">Aguatech Wagholi Works (A - In-House)</option>
                      <option value="M">Retrofit / Custom Modification on Base Machine (M)</option>
                      <option value="Dingli">Dingli Dealership Trading Unit</option>
                      <option value="Stackon">Stackon Dealership Unit</option>
                      <option value="Trading">Imported China / Dealership Trading</option>
                      <option value="F">Fabricated Outsource (F)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Production Status</label>
                    <select
                      value={editFormData.status || 'UNDER_MFG'}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="UNDER_MFG">UNDER MFG</option>
                      <option value="UNDER_PROCESS">UNDER PROCESS</option>
                      <option value="READY">READY FOR DISPATCH</option>
                      <option value="WAITING_FOR_PO">WAITING FOR PO / ADVANCE</option>
                      <option value="DISPATCHED">DISPATCHED</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">ABG / PBG Bank Guarantee</label>
                    <input
                      type="text"
                      value={editFormData.abgPbgStatus || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, abgPbgStatus: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Remarks & Shop Floor Progress</label>
                    <input
                      type="text"
                      value={editFormData.generalRemarks || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, generalRemarks: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* PROCESS ROUTING EDIT */}
              {editingType === 'process-routings' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Sequence Order *</label>
                    <input
                      type="number"
                      required
                      value={editFormData.sequenceOrder || 1}
                      onChange={(e) => setEditFormData({ ...editFormData, sequenceOrder: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Stage Code *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.stageCode || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, stageCode: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Stage Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.stageName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, stageName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Department</label>
                    <select
                      value={editFormData.department || 'FABRICATION'}
                      onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="FABRICATION">FABRICATION</option>
                      <option value="MACHINING">MACHINING</option>
                      <option value="WELDING">WELDING</option>
                      <option value="PAINTING">PAINTING</option>
                      <option value="ASSEMBLY">ASSEMBLY</option>
                      <option value="QUALITY">QUALITY INSPECTION</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Designated Workstation Bay</label>
                    <input
                      type="text"
                      value={editFormData.workstationName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, workstationName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Standard Cycle Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      value={editFormData.standardCycleHours || 4.0}
                      onChange={(e) => setEditFormData({ ...editFormData, standardCycleHours: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">QA Inspection Checkpoint</label>
                    <input
                      type="text"
                      value={editFormData.qcInspectionPoint || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, qcInspectionPoint: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* PRODUCTS EDIT */}
              {editingType === 'products' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Item / Model Code *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.itemCode || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, itemCode: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Equipment Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Description</label>
                    <input
                      type="text"
                      value={editFormData.description || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">HSN Code</label>
                    <input
                      type="text"
                      value={editFormData.hsnCode || '8427'}
                      onChange={(e) => setEditFormData({ ...editFormData, hsnCode: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Base Price (₹) *</label>
                    <input
                      type="number"
                      required
                      value={editFormData.basePrice || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, basePrice: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">GST Rate (%)</label>
                    <input
                      type="number"
                      value={editFormData.gstRate || 18.0}
                      onChange={(e) => setEditFormData({ ...editFormData, gstRate: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Stock Quantity</label>
                    <input
                      type="number"
                      value={editFormData.stockQuantity || 0}
                      onChange={(e) => setEditFormData({ ...editFormData, stockQuantity: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2 pt-2 border-t border-slate-800/80">
                    <label className="text-slate-400 font-semibold block mb-1 text-xs">Catalog Lifecycle Status</label>
                    <div className="flex flex-wrap items-center gap-4 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                      <label className="flex items-center gap-2 cursor-pointer text-xs">
                        <input
                          type="radio"
                          name="editIsActive"
                          checked={editFormData.isActive !== false}
                          onChange={() => setEditFormData({ ...editFormData, isActive: true })}
                          className="text-emerald-500 focus:ring-emerald-500"
                        />
                        <span className="text-emerald-400 font-bold">🟢 Active Sales Catalog</span>
                        <span className="text-[10px] text-slate-400 hidden sm:inline">(In Quotations & Auto-Dispatch)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-xs">
                        <input
                          type="radio"
                          name="editIsActive"
                          checked={editFormData.isActive === false}
                          onChange={() => setEditFormData({ ...editFormData, isActive: false })}
                          className="text-amber-500 focus:ring-amber-500"
                        />
                        <span className="text-amber-400 font-bold">📦 Deactivated / Legacy Fleet</span>
                        <span className="text-[10px] text-slate-400 hidden sm:inline">(Retained for AMC & Service)</span>
                      </label>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-amber-300 font-semibold block mb-1 text-xs flex items-center justify-between">
                      <span>Archived Previous Specification (Retained for Historical Reference)</span>
                      <span className="text-[10px] text-slate-500 font-normal">Will never fetch into new quotations</span>
                    </label>
                    <textarea
                      rows={2}
                      value={editFormData.legacyDescription || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, legacyDescription: e.target.value })}
                      placeholder="Optional legacy technical specifications or historical description..."
                      className="w-full bg-slate-900 border border-amber-500/30 rounded-xl px-3 py-2 text-amber-200 text-xs font-mono placeholder-slate-600 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              )}

              {/* SPARES EDIT */}
              {editingType === 'spares' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Part Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Compatible Machines</label>
                    <input
                      type="text"
                      value={editFormData.compatibleMachines || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, compatibleMachines: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Shelf Location</label>
                    <input
                      type="text"
                      value={editFormData.shelfLocation || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, shelfLocation: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Unit Cost (₹)</label>
                    <input
                      type="number"
                      value={editFormData.unitCost || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, unitCost: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Selling Price (₹)</label>
                    <input
                      type="number"
                      value={editFormData.sellingPrice || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, sellingPrice: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Stock Quantity</label>
                    <input
                      type="number"
                      value={editFormData.stockQuantity || 0}
                      onChange={(e) => setEditFormData({ ...editFormData, stockQuantity: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* UOM EDIT */}
              {editingType === 'uoms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">UOM Code *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.code || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, code: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Full Unit Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div className="md:col-span-2 flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="editDecimalAllowed"
                      checked={Boolean(editFormData.isDecimalAllowed)}
                      onChange={(e) => setEditFormData({ ...editFormData, isDecimalAllowed: e.target.checked })}
                      className="rounded bg-slate-900 border-slate-800 text-blue-600 focus:ring-0"
                    />
                    <label htmlFor="editDecimalAllowed" className="text-slate-300">Allow Decimal Quantities</label>
                  </div>
                </div>
              )}

              {/* PAYMENT TERMS EDIT */}
              {editingType === 'payment-terms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Term Code *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.termCode || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, termCode: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Commercial Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Advance (%)</label>
                    <input
                      type="number"
                      value={editFormData.advancePercentage || 0}
                      onChange={(e) => setEditFormData({ ...editFormData, advancePercentage: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Balance Days</label>
                    <input
                      type="number"
                      value={editFormData.balanceDays || 0}
                      onChange={(e) => setEditFormData({ ...editFormData, balanceDays: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Contractual Description</label>
                    <textarea
                      rows={2}
                      value={editFormData.description || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* DELIVERY TERMS EDIT */}
              {editingType === 'delivery-terms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Term Code *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.termCode || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, termCode: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Delivery Term Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Freight Scope</label>
                    <select
                      value={editFormData.freightResponsibility || 'BUYER'}
                      onChange={(e) => setEditFormData({ ...editFormData, freightResponsibility: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="BUYER">BUYER SCOPE</option>
                      <option value="SELLER">SELLER SCOPE</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Unloading Scope</label>
                    <select
                      value={editFormData.unloadingScope || 'BUYER'}
                      onChange={(e) => setEditFormData({ ...editFormData, unloadingScope: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="BUYER">BUYER SCOPE</option>
                      <option value="SELLER">SELLER SCOPE</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Contractual Description</label>
                    <input
                      type="text"
                      value={editFormData.description || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* TRANSPORTERS EDIT */}
              {editingType === 'transporters' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Transporter Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400 font-semibold">GSTIN</label>
                      <button
                        type="button"
                        onClick={() => executeGstLookup(true, 'customers')}
                        disabled={isFetchingGst || !editFormData.gstin || editFormData.gstin.length < 15}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all ${
                          editFormData.gstin?.length === 15
                            ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-500/30'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                        title="Auto-fill details from GST registry"
                      >
                        {isFetchingGst ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-white" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                            <span>⚡ Auto-Fill</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      value={editFormData.gstin || ''}
                      onChange={(e) => handleGstinInputChange(e.target.value, true, 'customers')}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">PAN Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={editFormData.pan || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, pan: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.phone || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Godown Location</label>
                    <input
                      type="text"
                      value={editFormData.branchGodownAddress || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, branchGodownAddress: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}

              {/* EMPLOYEES EDIT */}
              {editingType === 'employees' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Employee Full Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Department</label>
                    <select
                      value={editFormData.department || 'PRODUCTION'}
                      onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="SALES">SALES</option>
                      <option value="PRODUCTION">PRODUCTION</option>
                      <option value="QUALITY">QUALITY</option>
                      <option value="SERVICE">SERVICE</option>
                      <option value="ACCOUNTS">ACCOUNTS</option>
                      <option value="DESIGN">DESIGN</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Designation *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.designation || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.phone || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={editFormData.email || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Base Salary (₹)</label>
                    <input
                      type="number"
                      value={editFormData.baseSalary || 35000}
                      onChange={(e) => setEditFormData({ ...editFormData, baseSalary: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Status</label>
                    <select
                      value={editFormData.status || 'ACTIVE'}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="ON_LEAVE">ON LEAVE</option>
                      <option value="RESIGNED">RESIGNED</option>
                    </select>
                  </div>
                </div>
              )}

              {/* ACCOUNTS EDIT */}
              {editingType === 'accounts' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Ledger Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.accountName || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, accountName: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Group Type</label>
                    <select
                      value={editFormData.groupType || 'DIRECT_EXPENSE'}
                      onChange={(e) => setEditFormData({ ...editFormData, groupType: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="ASSETS">ASSETS</option>
                      <option value="LIABILITIES">LIABILITIES</option>
                      <option value="DIRECT_INCOME">DIRECT INCOME</option>
                      <option value="DIRECT_EXPENSE">DIRECT EXPENSE</option>
                      <option value="INDIRECT_EXPENSE">INDIRECT EXPENSE</option>
                      <option value="DUTIES_TAXES">DUTIES & TAXES</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Current Balance (₹)</label>
                    <input
                      type="number"
                      value={editFormData.currentBalance || 0}
                      onChange={(e) => setEditFormData({ ...editFormData, currentBalance: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* WORKSTATIONS EDIT */}
              {editingType === 'workstations' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 font-semibold block mb-1">Workstation Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Department</label>
                    <select
                      value={editFormData.department || 'FABRICATION'}
                      onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="FABRICATION">FABRICATION</option>
                      <option value="MACHINING">MACHINING</option>
                      <option value="WELDING">WELDING</option>
                      <option value="PAINTING">PAINTING</option>
                      <option value="TESTING_QC">TESTING QC</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Daily Capacity</label>
                    <input
                      type="number"
                      value={editFormData.capacityPerDay || 4}
                      onChange={(e) => setEditFormData({ ...editFormData, capacityPerDay: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Supervisor</label>
                    <input
                      type="text"
                      value={editFormData.supervisor || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, supervisor: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Status</label>
                    <select
                      value={editFormData.status || 'OPERATIONAL'}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="OPERATIONAL">OPERATIONAL</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 disabled:opacity-50"
                >
                  {isSavingEdit ? 'Saving Changes...' : 'Save & Update Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEEP INSPECTION SIDE DRAWER */}
      {inspectingItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setInspectingItem(null)}>
          <div
            className="w-full max-w-xl h-full bg-[#0a0f1d] border-l border-slate-800 p-6 shadow-2xl flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Drawer Top Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider font-mono">
                    {inspectingType?.toUpperCase()} MASTER INSPECTION
                  </span>
                </div>
                <button
                  onClick={() => setInspectingItem(null)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Title & Primary Identifiers */}
              <div className="space-y-2">
                <div className="text-xl font-bold text-white tracking-tight">
                  {inspectingItem.companyName || inspectingItem.name || inspectingItem.projectNumber || inspectingItem.stageName || inspectingItem.accountName || inspectingItem.code}
                </div>
                <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
                  <span>Code:</span>
                  <span className="text-cyan-400 font-bold">
                    {inspectingItem.customerCode || inspectingItem.vendorCode || inspectingItem.projectNumber || inspectingItem.itemCode || inspectingItem.partCode || inspectingItem.stageCode || inspectingItem.accountCode || inspectingItem.employeeCode || inspectingItem.stationCode || inspectingItem.termCode || inspectingItem.code}
                  </span>
                  {inspectingItem.category && (
                    <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300">
                      {inspectingItem.category}
                    </span>
                  )}
                  {inspectingItem.status && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {inspectingItem.status}
                    </span>
                  )}
                </div>
              </div>

              {/* Machinery Specification & Lifecycle Explorer */}
              {inspectingType === 'products' && (
                <div className="space-y-4">
                  {/* Status Banner */}
                  <div className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                    inspectingItem.isActive === false
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  }`}>
                    <div className="space-y-1">
                      <div className="font-bold flex items-center gap-2">
                        {inspectingItem.isActive === false ? (
                          <>
                            <Archive className="w-4 h-4 text-amber-400" />
                            <span>📦 Deactivated / Legacy Fleet</span>
                          </>
                        ) : (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            <span>🟢 Live Sales Catalog (Active)</span>
                          </>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300">
                        {inspectingItem.isActive === false
                          ? 'Excluded from new quotations and automated inquiry emails. Retained for historical Service, Breakdowns, AMC, and Invoice lookup.'
                          : 'Active in lead matching, quotation generation, and automated pricing.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleProductActive(inspectingItem)}
                      className={`px-3 py-1.5 rounded-lg border font-bold text-xs shrink-0 transition-all ${
                        inspectingItem.isActive === false
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-300'
                      }`}
                    >
                      {inspectingItem.isActive === false ? '⚡ Reactivate' : '📦 Deactivate'}
                    </button>
                  </div>

                  {/* Active 2026 Technical Specs */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <h5 className="text-xs uppercase tracking-wider font-bold text-cyan-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Active 2026 Specification (Used in Quotations)</span>
                    </h5>
                    <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
                      {inspectingItem.description || 'No detailed specifications entered.'}
                    </div>
                  </div>

                  {/* Archived Legacy Specification */}
                  {inspectingItem.legacyDescription && (
                    <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/25 space-y-2">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs uppercase tracking-wider font-bold text-amber-400 flex items-center gap-1.5">
                          <Archive className="w-3.5 h-3.5" />
                          <span>Archived Previous Specification (Retained for Service & AMC)</span>
                        </h5>
                        <span className="text-[10px] text-amber-400/80 font-mono">Will not fetch in quotations</span>
                      </div>
                      <div className="text-xs text-amber-200/90 whitespace-pre-wrap leading-relaxed font-mono bg-slate-950/60 p-3 rounded-lg border border-amber-500/20">
                        {inspectingItem.legacyDescription}
                      </div>
                      {inspectingItem.deactivatedReason && (
                        <div className="text-[11px] text-slate-400">
                          <span className="text-slate-500">Reason:</span> {inspectingItem.deactivatedReason}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Comprehensive Key-Value Field Explorer */}
              <div className="space-y-3">
                <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400">
                  Detailed Operational Specs & Ledger Data
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {Object.entries(inspectingItem)
                    .filter(([key]) => !['id', 'createdAt', 'updatedAt', 'shippingAddresses', 'quotations', 'salesOrders', 'purchaseOrders', 'goodsReceiptNotes', 'boms', 'serialNumbers', 'bills', 'items'].includes(key))
                    .map(([key, val]) => {
                      if (val === null || val === undefined || val === '') return null;
                      return (
                        <div key={key} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-1">
                          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </div>
                          <div className="font-semibold text-slate-100 break-words font-mono text-[11px]">
                            {typeof val === 'number'
                              ? key.toLowerCase().includes('amount') || key.toLowerCase().includes('price') || key.toLowerCase().includes('salary') || key.toLowerCase().includes('balance') || key.toLowerCase().includes('cost')
                                ? `₹${val.toLocaleString('en-IN')}`
                                : String(val)
                              : String(val)}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* If Customer, show registered shipping plants */}
              {inspectingType === 'customers' && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>Registered Delivery Plants &amp; Works ({inspectingItem.shippingAddresses?.length || 0})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomerAddresses(inspectingItem)}
                      className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 underline flex items-center gap-1 transition-colors"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Manage / Edit Plants</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {inspectingItem.shippingAddresses?.map((sa: any) => (
                      <div key={sa.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5 hover:border-slate-700 transition-colors">
                        <div className="font-bold text-white flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <span>{sa.plantName}</span>
                            {sa.isDefault && (
                              <span className="text-[10px] text-emerald-400 font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                                Default Site
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomerAddresses(inspectingItem);
                              handleStartEditPlant(sa);
                            }}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-600/20 text-slate-300 hover:text-amber-300 font-semibold text-[10px] flex items-center gap-1 border border-slate-700 transition-colors"
                            title="Edit this plant site"
                          >
                            <Edit3 className="w-2.5 h-2.5 text-amber-400" />
                            <span>Edit Plant</span>
                          </button>
                        </div>
                        <div className="text-slate-400">
                          {sa.address}{sa.city ? `, ${sa.city}` : ''}{sa.state ? `, ${sa.state}` : ''}{sa.pincode ? ` - ${sa.pincode}` : ''}
                        </div>
                        {sa.siteContactName && (
                          <div className="text-slate-300 font-mono text-[11px]">
                            Site In-Charge: {sa.siteContactName} {sa.sitePhone ? `(${sa.sitePhone})` : ''}
                          </div>
                        )}
                      </div>
                    ))}
                    {(!inspectingItem.shippingAddresses || inspectingItem.shippingAddresses.length === 0) && (
                      <div className="p-3 rounded-xl bg-slate-900/60 border border-dashed border-slate-800 text-center">
                        <p className="text-[11px] text-slate-500 italic">No separate factory or delivery site registered.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerAddresses(inspectingItem);
                            setIsAddingPlant(true);
                          }}
                          className="mt-1 text-[11px] text-blue-400 hover:underline font-semibold"
                        >
                          + Add Primary Plant Site
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-6 border-t border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const item = inspectingItem;
                  const type = inspectingType;
                  setInspectingItem(null);
                  if (type && item) handleOpenEditModal(type, item);
                }}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Full Master Record</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const item = inspectingItem;
                  const type = inspectingType;
                  setInspectingItem(null);
                  if (type && item) handleDeleteRecord(type, item.id, item.companyName || item.name || item.projectNumber);
                }}
                className="py-2.5 px-4 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
