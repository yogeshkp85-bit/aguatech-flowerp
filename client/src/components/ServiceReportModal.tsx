import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Printer, 
  Share2, 
  Edit3, 
  Eye, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Star, 
  ShieldCheck, 
  Wrench, 
  X, 
  Clock, 
  MapPin, 
  PhoneCall, 
  Building2, 
  UserCheck, 
  Package, 
  FileText, 
  Check,
  Calendar,
  AlertCircle,
  ClipboardList
} from 'lucide-react';
import { ServiceReport, ServiceReportSpareItem, ServiceReportSiteContact, ServiceReportPersonPresent, SparePartMaster, EmployeeMaster } from '../types';
import { printIsolatedElement } from '../utils/printUtils';

interface ServiceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: Partial<ServiceReport>;
  initialMode?: 'edit' | 'print';
  onSaved: (savedReport: ServiceReport) => void;
  sparesList?: SparePartMaster[];
  employeesList?: EmployeeMaster[];
}

export const ServiceReportModal: React.FC<ServiceReportModalProps> = ({
  isOpen,
  onClose,
  reportData,
  initialMode = 'print',
  onSaved,
  sparesList = [],
  employeesList = []
}) => {
  const [mode, setMode] = useState<'edit' | 'print'>(initialMode);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<any>({
    id: '',
    reportNumber: '',
    reportType: 'SERVICE_REPORT' as 'SERVICE_REPORT' | 'INSTALLATION_COMMISSIONING',
    ticketId: '',
    contractId: '',
    warrantyId: '',
    reportDate: new Date().toISOString().slice(0, 10),
    reportTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    customerName: '',
    customerCompany: '',
    customerLocation: '',
    poReference: '',
    poDate: '',
    productDescription: 'Aerial Work Platform',
    productSerialNo: '',
    make: 'Aguatech',
    model: '',
    mfgYear: `${new Date().getFullYear()}`,
    application: 'Maintenance Purpose',
    warrantyStatus: 'WARRANTY',
    quantity: '1 No.',
    equipmentNameInPo: '',
    equipmentSerialInPo: '',
    contactPerson: '',
    contactPhone: '',
    complaintDate: '',
    natureOfComplaint: '',
    siteContacts: [
      { srNo: 1, name: '', designation: '', phone: '' }
    ],
    personsPresent: [
      { srNo: 1, name: '', designation: '', signature: '' }
    ],
    technicalDetails: '',
    installationDetails: '',
    commissioningDetails: '',
    documentsHandedOver: 'Operation Manual, Electrical Wiring Diagram, Test Certificate, Warranty Card',
    toolsSparesHandedOver: 'Tool kit, Seal kit, Grease gun',
    rootCause: '',
    actionTaken: '',
    customerRating: 'EXCELLENT',
    customerRemarks: '',
    serviceEngineerRemarks: '',
    examinedByRemarks: '',
    examinedByName: 'G.G. Lad',
    examinedByTitle: 'C.E.O.',
    spares: [] as ServiceReportSpareItem[],
    totalSparesAmount: 0,
    totalServiceCharges: 0,
    grandTotal: 0,
    serviceEngineerName: 'Ganesh Shinde',
    secondEngineerName: '',
    status: 'COMPLETED'
  });

  // Populate from reportData when opened
  useEffect(() => {
    if (!isOpen) return;

    let parsedContacts: ServiceReportSiteContact[] = [
      { srNo: 1, name: '', designation: '', phone: '' }
    ];
    let parsedPersons: ServiceReportPersonPresent[] = [
      { srNo: 1, name: '', designation: '', signature: '' }
    ];
    let parsedSpares: ServiceReportSpareItem[] = [];

    try {
      if (reportData.siteContactsJson) {
        parsedContacts = JSON.parse(reportData.siteContactsJson);
      }
    } catch (e) {}

    try {
      if (reportData.personsPresentJson) {
        parsedPersons = JSON.parse(reportData.personsPresentJson);
      }
    } catch (e) {}

    try {
      if (reportData.sparesJson) {
        parsedSpares = JSON.parse(reportData.sparesJson);
      } else if ((reportData as any).spares) {
        parsedSpares = (reportData as any).spares;
      }
    } catch (e) {}

    const initialDate = reportData.reportDate
      ? (typeof reportData.reportDate === 'string' && reportData.reportDate.includes('T')
          ? reportData.reportDate.slice(0, 10)
          : reportData.reportDate)
      : new Date().toISOString().slice(0, 10);

    setFormData({
      id: reportData.id || '',
      reportNumber: reportData.reportNumber || '',
      reportType: reportData.reportType || 'SERVICE_REPORT',
      ticketId: reportData.ticketId || '',
      contractId: reportData.contractId || '',
      warrantyId: reportData.warrantyId || '',
      reportDate: initialDate,
      reportTime: reportData.reportTime || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      customerName: reportData.customerName || reportData.customerCompany || '',
      customerCompany: reportData.customerCompany || reportData.customerName || '',
      customerLocation: reportData.customerLocation || '',
      poReference: reportData.poReference || '',
      poDate: reportData.poDate || '',
      productDescription: reportData.productDescription || 'Aerial Work Platform',
      productSerialNo: reportData.productSerialNo || '',
      make: reportData.make || 'Aguatech',
      model: reportData.model || '',
      mfgYear: reportData.mfgYear || `${new Date().getFullYear()}`,
      application: reportData.application || 'Maintenance Purpose',
      warrantyStatus: reportData.warrantyStatus || 'WARRANTY',
      quantity: reportData.quantity || '1 No.',
      equipmentNameInPo: reportData.equipmentNameInPo || reportData.productDescription || '',
      equipmentSerialInPo: reportData.equipmentSerialInPo || reportData.productSerialNo || '',
      contactPerson: reportData.contactPerson || '',
      contactPhone: reportData.contactPhone || '',
      complaintDate: reportData.complaintDate || '',
      natureOfComplaint: reportData.natureOfComplaint || '',
      siteContacts: parsedContacts.length > 0 ? parsedContacts : [{ srNo: 1, name: '', designation: '', phone: '' }],
      personsPresent: parsedPersons.length > 0 ? parsedPersons : [{ srNo: 1, name: '', designation: '', signature: '' }],
      technicalDetails: reportData.technicalDetails || 'Mechanical mast erection, 3-Phase power cabling, Hydraulic oil ISO VG 68 filling.',
      installationDetails: reportData.installationDetails || 'Base frame positioned on reinforced concrete floor, guide rails aligned, anchor fasteners torqued.',
      commissioningDetails: reportData.commissioningDetails || 'Limit switches calibrated, full stroke elevation test at rated payload verified.',
      documentsHandedOver: reportData.documentsHandedOver || 'Operation Manual, Electrical Wiring Diagram, Test Certificate, Warranty Card',
      toolsSparesHandedOver: reportData.toolsSparesHandedOver || 'Tool kit, Hydraulic seal kit, Grease gun',
      rootCause: reportData.rootCause || '',
      actionTaken: reportData.actionTaken || '',
      customerRating: reportData.customerRating || 'EXCELLENT',
      customerRemarks: reportData.customerRemarks || '',
      serviceEngineerRemarks: reportData.serviceEngineerRemarks || '',
      examinedByRemarks: reportData.examinedByRemarks || 'Satisfactory trial completed. Warranty active.',
      examinedByName: reportData.examinedByName || 'G.G. Lad',
      examinedByTitle: reportData.examinedByTitle || 'C.E.O.',
      spares: parsedSpares,
      totalSparesAmount: reportData.totalSparesAmount || 0,
      totalServiceCharges: reportData.totalServiceCharges || 0,
      grandTotal: reportData.grandTotal || 0,
      serviceEngineerName: reportData.serviceEngineerName || 'Ganesh Shinde',
      secondEngineerName: reportData.secondEngineerName || '',
      status: reportData.status || 'COMPLETED'
    });

    setMode(initialMode);
  }, [isOpen, reportData, initialMode]);

  if (!isOpen) return null;

  // Spares recalculation helper
  const updateSparesAndTotals = (newSpares: ServiceReportSpareItem[], serviceCharges = formData.totalServiceCharges) => {
    const sparesSum = newSpares.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const charges = Number(serviceCharges) || 0;
    setFormData((prev: any) => ({
      ...prev,
      spares: newSpares,
      totalSparesAmount: sparesSum,
      totalServiceCharges: charges,
      grandTotal: sparesSum + charges
    }));
  };

  const handleAddSpareRow = () => {
    const nextSr = (formData.spares?.length || 0) + 1;
    const newRow: ServiceReportSpareItem = {
      srNo: nextSr,
      description: '',
      qty: 1,
      unitRate: 0,
      amount: 0,
      serviceCharges: 0,
      total: 0,
      coverageType: formData.warrantyStatus === 'WARRANTY' ? 'WARRANTY' : 'NON_WARRANTY'
    };
    updateSparesAndTotals([...(formData.spares || []), newRow]);
  };

  const handleUpdateSpareRow = (index: number, patch: Partial<ServiceReportSpareItem>) => {
    const updated = [...(formData.spares || [])];
    const current = { ...updated[index], ...patch };
    const qty = Number(current.qty) || 1;
    const rate = Number(current.unitRate) || 0;
    current.amount = qty * rate;
    current.total = current.amount + (Number(current.serviceCharges) || 0);
    updated[index] = current;
    updateSparesAndTotals(updated);
  };

  const handleRemoveSpareRow = (index: number) => {
    const updated = (formData.spares || []).filter((_: any, i: number) => i !== index);
    const renumbered = updated.map((item: any, i: number) => ({ ...item, srNo: i + 1 }));
    updateSparesAndTotals(renumbered);
  };

  // Site Contacts table for I&C
  const handleAddContactRow = () => {
    const nextSr = (formData.siteContacts?.length || 0) + 1;
    setFormData((prev: any) => ({
      ...prev,
      siteContacts: [...prev.siteContacts, { srNo: nextSr, name: '', designation: '', phone: '' }]
    }));
  };

  const handleUpdateContactRow = (index: number, patch: Partial<ServiceReportSiteContact>) => {
    const updated = [...formData.siteContacts];
    updated[index] = { ...updated[index], ...patch };
    setFormData((prev: any) => ({ ...prev, siteContacts: updated }));
  };

  const handleRemoveContactRow = (index: number) => {
    const updated = formData.siteContacts.filter((_: any, i: number) => i !== index);
    setFormData((prev: any) => ({
      ...prev,
      siteContacts: updated.map((item: any, i: number) => ({ ...item, srNo: i + 1 }))
    }));
  };

  // Persons Present table for I&C
  const handleAddPersonRow = () => {
    const nextSr = (formData.personsPresent?.length || 0) + 1;
    setFormData((prev: any) => ({
      ...prev,
      personsPresent: [...prev.personsPresent, { srNo: nextSr, name: '', designation: '', signature: '' }]
    }));
  };

  const handleUpdatePersonRow = (index: number, patch: Partial<ServiceReportPersonPresent>) => {
    const updated = [...formData.personsPresent];
    updated[index] = { ...updated[index], ...patch };
    setFormData((prev: any) => ({ ...prev, personsPresent: updated }));
  };

  const handleRemovePersonRow = (index: number) => {
    const updated = formData.personsPresent.filter((_: any, i: number) => i !== index);
    setFormData((prev: any) => ({
      ...prev,
      personsPresent: updated.map((item: any, i: number) => ({ ...item, srNo: i + 1 }))
    }));
  };

  // Save report to server
  const handleSaveReport = async () => {
    try {
      setSaving(true);
      const payload = {
        ...formData,
        siteContactsJson: JSON.stringify(formData.siteContacts),
        personsPresentJson: JSON.stringify(formData.personsPresent),
        sparesJson: JSON.stringify(formData.spares)
      };

      let res;
      if (formData.id) {
        res = await axios.put(`/api/warranty/service-reports/${formData.id}`, payload);
      } else {
        res = await axios.post('/api/warranty/service-reports', payload);
      }

      if (res.data.success && res.data.report) {
        setFormData((prev: any) => ({ ...prev, ...res.data.report }));
        onSaved(res.data.report);
        setSaveSuccessNotice(`✅ Report ${res.data.report.reportNumber} saved successfully.`);
        setTimeout(() => setSaveSuccessNotice(null), 4000);
        setMode('print');
      }
    } catch (err: any) {
      alert(`Failed to save service report: ${err.response?.data?.error || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Print Report Handler
  const handlePrint = () => {
    const title = `${formData.reportNumber || 'AEPL-Report'}_${formData.customerCompany || formData.customerName}`;
    printIsolatedElement('aepl-service-report-printable-area', title);
  };

  // WhatsApp Share Handler
  const handleShareWhatsApp = () => {
    const cleanPhone = (formData.contactPhone || '').replace(/[^0-9]/g, '');
    const text = `*AGUATECH ENGINEERS PVT LTD - SERVICE REPORT*
Report No.: *${formData.reportNumber || 'AEPL/SV'}*
Date: *${formData.reportDate}*
Customer: *${formData.customerCompany || formData.customerName}*
Equipment: *${formData.productDescription}* (Sr No: *${formData.productSerialNo || 'N/A'}*)
Service Engineer: *${formData.serviceEngineerName}*

*Action Taken / Work Done:*
${formData.actionTaken || 'Service inspection and testing completed satisfactorily.'}

*Customer Feedback Rating:* ${formData.customerRating}
Customer Comments: ${formData.customerRemarks || 'Satisfactory'}

For any further assistance, feel free to contact us at projects@aguatech.in / +91-7030914657.`;

    const url = `https://web.whatsapp.com/send?phone=${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 animate-fade-in font-sans">
      <div className="w-full max-w-5xl bg-[#0c1322] border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col max-h-[96vh] overflow-hidden text-white">
        
        {/* Modal Top Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-900/95 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-500/20">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>
                  {formData.reportType === 'INSTALLATION_COMMISSIONING' 
                    ? 'Installation & Commissioning Report (I&C)' 
                    : 'System Generated Field Service & Breakdown Report'}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {formData.reportNumber || 'New Draft'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Official corporate sign-off document with live editable fields & authentic letterhead printout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Mode Switcher */}
            <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  mode === 'edit'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Fields</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('print')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  mode === 'print'
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Official Print Preview</span>
              </button>
            </div>

            {/* Quick Actions */}
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center gap-1.5 transition active:scale-95 shadow-sm"
              title="Print official clean A4 report sheet"
            >
              <Printer className="w-3.5 h-3.5 text-cyan-400" />
              <span>Print A4</span>
            </button>

            {formData.contactPhone && (
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 font-semibold text-xs border border-emerald-500/40 flex items-center gap-1.5 transition shadow-sm"
                title="Send Service Report confirmation on WhatsApp"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveReport}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/25 transition disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Report'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Save Notice Notification */}
        {saveSuccessNotice && (
          <div className="bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300 text-xs px-5 py-2 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveSuccessNotice}</span>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/60">

          {/* ============================================================== */}
          {/* TAB 1: INTERACTIVE DATA ENTRY / EDITING MODE                  */}
          {/* ============================================================== */}
          {mode === 'edit' && (
            <div className="space-y-6 text-xs max-w-4xl mx-auto">
              {/* Report Format Switcher */}
              <div className="p-3.5 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-white text-sm block">Select Report Format & Type:</span>
                  <span className="text-slate-400 text-[11px]">
                    Choose between standard Field Service / Breakdown Report or Erection, Installation & Commissioning (I&C) Report.
                  </span>
                </div>
                <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev: any) => ({
                        ...prev,
                        reportType: 'SERVICE_REPORT',
                        reportNumber: prev.reportNumber.startsWith('AEPL/I&C') ? prev.reportNumber.replace('AEPL/I&C', 'AEPL/SV') : prev.reportNumber
                      }));
                    }}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                      formData.reportType === 'SERVICE_REPORT'
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🔧 Field Service Report (AEPL/SV)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev: any) => ({
                        ...prev,
                        reportType: 'INSTALLATION_COMMISSIONING',
                        reportNumber: prev.reportNumber.startsWith('AEPL/SV') ? prev.reportNumber.replace('AEPL/SV', 'AEPL/I&C') : prev.reportNumber
                      }));
                    }}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                      formData.reportType === 'INSTALLATION_COMMISSIONING'
                        ? 'bg-cyan-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🏗️ Installation & Commissioning (AEPL/I&C)
                  </button>
                </div>
              </div>

              {/* Section 1: Customer & Machine Identifiers */}
              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3.5">
                <div className="font-bold text-white text-xs uppercase tracking-wider text-cyan-400 flex items-center gap-1.5 pb-2 border-b border-slate-800">
                  <Building2 className="w-4 h-4" />
                  <span>1. Customer & Equipment Identification (Pre-filled & Editable)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Report Number</label>
                    <input
                      type="text"
                      value={formData.reportNumber}
                      onChange={(e) => setFormData({ ...formData, reportNumber: e.target.value })}
                      placeholder="e.g. AEPL/SV/015"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono font-bold text-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Report Date</label>
                    <input
                      type="date"
                      value={formData.reportDate}
                      onChange={(e) => setFormData({ ...formData, reportDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Visit Time</label>
                    <input
                      type="text"
                      value={formData.reportTime}
                      onChange={(e) => setFormData({ ...formData, reportTime: e.target.value })}
                      placeholder="e.g. 11:30 AM"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Warranty Status</label>
                    <select
                      value={formData.warrantyStatus}
                      onChange={(e) => setFormData({ ...formData, warrantyStatus: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-semibold text-emerald-400"
                    >
                      <option value="WARRANTY">Under Warranty (FOC)</option>
                      <option value="NON_WARRANTY">Non-Warranty (Chargeable)</option>
                      <option value="AMC">Under AMC Fleet Contract</option>
                      <option value="PAID">Paid Site Call</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 block mb-1">Customer / Client Name & Company</label>
                    <input
                      type="text"
                      value={formData.customerCompany || formData.customerName}
                      onChange={(e) => setFormData({ ...formData, customerCompany: e.target.value, customerName: e.target.value })}
                      placeholder="e.g. Shree Alok Dham Ashram"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-semibold text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Location / Site Address</label>
                    <input
                      type="text"
                      value={formData.customerLocation}
                      onChange={(e) => setFormData({ ...formData, customerLocation: e.target.value })}
                      placeholder="e.g. Savedi, Ahmednagar - 414003"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-slate-400 block mb-1">Product Description / Equipment Name</label>
                    <input
                      type="text"
                      value={formData.productDescription}
                      onChange={(e) => setFormData({ ...formData, productDescription: e.target.value })}
                      placeholder="e.g. Aerial Work Platform"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-semibold text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Product Serial Number</label>
                    <input
                      type="text"
                      value={formData.productSerialNo}
                      onChange={(e) => setFormData({ ...formData, productSerialNo: e.target.value })}
                      placeholder="e.g. 230511"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Quantity</label>
                    <input
                      type="text"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      placeholder="1 No."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Make</label>
                    <input
                      type="text"
                      value={formData.make}
                      onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                      placeholder="e.g. Aguatech / Vanjax"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Model Number</label>
                    <input
                      type="text"
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      placeholder="e.g. VXAWP DM 200/14000"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Mfg. Year</label>
                    <input
                      type="text"
                      value={formData.mfgYear}
                      onChange={(e) => setFormData({ ...formData, mfgYear: e.target.value })}
                      placeholder="e.g. April 2025"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Application</label>
                    <input
                      type="text"
                      value={formData.application}
                      onChange={(e) => setFormData({ ...formData, application: e.target.value })}
                      placeholder="e.g. Maintenance Purpose"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Customer PO Reference</label>
                    <input
                      type="text"
                      value={formData.poReference}
                      onChange={(e) => setFormData({ ...formData, poReference: e.target.value })}
                      placeholder="e.g. SPI/AE/23-24/29"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">PO Date</label>
                    <input
                      type="date"
                      value={formData.poDate}
                      onChange={(e) => setFormData({ ...formData, poDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Site Contact Person</label>
                    <input
                      type="text"
                      value={formData.contactPerson}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      placeholder="e.g. Mr. Dinesh Chabriya"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Contact Mobile Number</label>
                    <input
                      type="text"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="e.g. 9890948999"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Failure Root Cause, Action Done & Technical Observations (User's specific highlight) */}
              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3.5">
                <div className="font-bold text-white text-xs uppercase tracking-wider text-amber-400 flex items-center gap-1.5 pb-2 border-b border-slate-800">
                  <Wrench className="w-4 h-4" />
                  <span>2. Failure Root Cause, Action Done & Site Work (Manual Entry / Editable)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Nature of Complaint / Call Origin:</label>
                    <input
                      type="text"
                      value={formData.natureOfComplaint}
                      onChange={(e) => setFormData({ ...formData, natureOfComplaint: e.target.value })}
                      placeholder="e.g. New Equipment I&C. / Hydraulic seal weeping on secondary cylinder"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Complaint / Call Received Date:</label>
                    <input
                      type="date"
                      value={formData.complaintDate}
                      onChange={(e) => setFormData({ ...formData, complaintDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                    />
                  </div>
                </div>

                {/* Root Cause Found */}
                <div>
                  <label className="text-amber-300 font-bold block mb-1">Root Cause of Failure Found (Manual Editable):</label>
                  <textarea
                    rows={2}
                    value={formData.rootCause}
                    onChange={(e) => setFormData({ ...formData, rootCause: e.target.value })}
                    placeholder="Describe exact root cause found during inspection (e.g. Wear and tear on gland seal; voltage surge damaged coil; scheduled commissioning check)."
                    className="w-full bg-slate-950 border border-amber-500/30 rounded-xl p-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Action Taken */}
                <div>
                  <label className="text-emerald-300 font-bold block mb-1">Action Taken / Work Done (Manual Editable):</label>
                  <textarea
                    rows={3}
                    value={formData.actionTaken}
                    onChange={(e) => setFormData({ ...formData, actionTaken: e.target.value })}
                    placeholder="Detail the exact action executed (e.g. Commissioning of new Aerial Work Platform and trail taken found okay. Cylinder dismantled, new hydraulic seal fitted, load tested at 125% payload)."
                    className="w-full bg-slate-950 border border-emerald-500/30 rounded-xl p-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>

                {/* Extra I&C Fields if Installation Commissioning */}
                {formData.reportType === 'INSTALLATION_COMMISSIONING' && (
                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-400 block mb-1">Technical details (Mechanical / Electrical / Hydraulic aspects):</label>
                        <textarea
                          rows={2}
                          value={formData.technicalDetails}
                          onChange={(e) => setFormData({ ...formData, technicalDetails: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">Installation Details:</label>
                        <textarea
                          rows={2}
                          value={formData.installationDetails}
                          onChange={(e) => setFormData({ ...formData, installationDetails: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-400 block mb-1">Commissioning Details:</label>
                        <textarea
                          rows={2}
                          value={formData.commissioningDetails}
                          onChange={(e) => setFormData({ ...formData, commissioningDetails: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">Documents Handed Over:</label>
                        <textarea
                          rows={2}
                          value={formData.documentsHandedOver}
                          onChange={(e) => setFormData({ ...formData, documentsHandedOver: e.target.value })}
                          placeholder="e.g. Operation Manual, Electrical Diagram, Warranty Card"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 3: Spares Used & Charges Table */}
              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="font-bold text-white text-xs uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                    <Package className="w-4 h-4" />
                    <span>3. Spares Used & Recommended (Under / Out of Warranty)</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSpareRow}
                    className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Spare Item</span>
                  </button>
                </div>

                {formData.spares.length === 0 ? (
                  <div className="py-4 text-center text-slate-500 bg-slate-950 rounded-xl border border-slate-800">
                    No spare parts listed for this service visit. Click "Add Spare Item" if spares were consumed or recommended.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-800 text-[11px] uppercase">
                          <th className="py-2 px-2 w-10">Sr.</th>
                          <th className="py-2 px-2">Description & Part Code</th>
                          <th className="py-2 px-2 w-20 text-center">Qty</th>
                          <th className="py-2 px-2 w-24 text-right">Unit Rate (₹)</th>
                          <th className="py-2 px-2 w-24 text-right">Amount (₹)</th>
                          <th className="py-2 px-2 w-24 text-right">Service Charges</th>
                          <th className="py-2 px-2 w-24 text-right">Total (₹)</th>
                          <th className="py-2 px-2 w-10 text-center"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {formData.spares.map((sp: ServiceReportSpareItem, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-850/40">
                            <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={sp.description}
                                onChange={(e) => handleUpdateSpareRow(idx, { description: e.target.value })}
                                placeholder="Part name / code / seal kit"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-xs"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="1"
                                value={sp.qty}
                                onChange={(e) => handleUpdateSpareRow(idx, { qty: Number(e.target.value) })}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-center font-mono text-xs"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="0"
                                value={sp.unitRate}
                                onChange={(e) => handleUpdateSpareRow(idx, { unitRate: Number(e.target.value) })}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-right font-mono text-xs"
                              />
                            </td>
                            <td className="py-2 px-2 text-right font-mono text-slate-300">
                              ₹{sp.amount?.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="0"
                                value={sp.serviceCharges}
                                onChange={(e) => handleUpdateSpareRow(idx, { serviceCharges: Number(e.target.value) })}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-right font-mono text-xs"
                              />
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-bold text-purple-400">
                              ₹{sp.total?.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveSpareRow(idx)}
                                className="text-slate-500 hover:text-rose-400 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Financial Totals */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4 pt-3 border-t border-slate-800 text-xs font-mono">
                  <div className="text-slate-400">
                    Spares Total: <strong className="text-white font-bold">₹{Number(formData.totalSparesAmount || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="text-slate-400">
                    Service Charges: <strong className="text-white font-bold">₹{Number(formData.totalServiceCharges || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="text-sm text-cyan-300 font-bold bg-cyan-950/60 border border-cyan-500/30 px-3 py-1.5 rounded-lg">
                    Grand Total: ₹{Number(formData.grandTotal || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Section 4: Customer Feedback, Ratings & Signatures (User's specific highlight) */}
              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3.5">
                <div className="font-bold text-white text-xs uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 pb-2 border-b border-slate-800">
                  <Star className="w-4 h-4" />
                  <span>4. Customer Side Comments, Rating & Sign-off (Manual Editable)</span>
                </div>

                {/* Customer Rating Radio Pills */}
                <div>
                  <label className="text-slate-300 font-bold block mb-2">Customer Rating of Service:</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { id: 'EXCELLENT', label: '⭐ Excellent' },
                      { id: 'V_GOOD', label: '⭐ V. Good' },
                      { id: 'GOOD', label: '⭐ Good' },
                      { id: 'AVERAGE', label: 'Average' },
                      { id: 'POOR', label: 'Poor' }
                    ].map((rt) => (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, customerRating: rt.id })}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                          formData.customerRating === rt.id
                            ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/30'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <span>{rt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Customer Remarks */}
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Customer's Remarks / Feedback (Manual Editable):</label>
                  <textarea
                    rows={2}
                    value={formData.customerRemarks}
                    onChange={(e) => setFormData({ ...formData, customerRemarks: e.target.value })}
                    placeholder="Enter customer side comments, satisfaction notes, or punch points..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Service Engineer Remarks */}
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Service Engineer's Remarks / Recommended Follow-up:</label>
                  <textarea
                    rows={2}
                    value={formData.serviceEngineerRemarks}
                    onChange={(e) => setFormData({ ...formData, serviceEngineerRemarks: e.target.value })}
                    placeholder="Enter service engineer notes (e.g. Advised client to check battery water levels weekly)..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Signatories */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="text-slate-400 block mb-1">Primary AEPL Service Engineer</label>
                    <input
                      type="text"
                      value={formData.serviceEngineerName}
                      onChange={(e) => setFormData({ ...formData, serviceEngineerName: e.target.value })}
                      placeholder="e.g. Ganesh Shinde"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Second Engineer (if any)</label>
                    <input
                      type="text"
                      value={formData.secondEngineerName}
                      onChange={(e) => setFormData({ ...formData, secondEngineerName: e.target.value })}
                      placeholder="e.g. Prashant Patil"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Report Examined By (Signatory)</label>
                    <input
                      type="text"
                      value={formData.examinedByName}
                      onChange={(e) => setFormData({ ...formData, examinedByName: e.target.value })}
                      placeholder="e.g. G.G. Lad (C.E.O.)"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: OFFICIAL PRINT PREVIEW / CLEAN A4 CORPORATE DOCUMENT    */}
          {/* ============================================================== */}
          {mode === 'print' && (
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>Displaying authentic printable corporate layout matching Aguatech standard paper format.</span>
                <span className="text-cyan-400 font-semibold flex items-center gap-1">
                  <Printer className="w-3.5 h-3.5" />
                  <span>A4 Ready · High Resolution Print</span>
                </span>
              </div>

              {/* Printable Wrapper */}
              <div 
                id="aepl-service-report-printable-area" 
                className="bg-white text-black p-6 sm:p-8 rounded-lg shadow-xl font-sans text-xs border border-slate-300 print:p-0 print:border-0 print:shadow-none"
                style={{ minHeight: '270mm' }}
              >
                {/* 1. AGUATECH HEADER */}
                <div className="text-center pb-3 border-b-2 border-black">
                  <h1 className="text-xl font-extrabold tracking-wide uppercase text-black">
                    AGUATECH ENGINEERS PVT LTD
                  </h1>
                  <p className="text-xs font-semibold text-gray-700">
                    "Wagholi, Pune 412207"
                  </p>
                  <div className="mt-2 py-1 px-4 bg-gray-100 border border-black inline-block font-extrabold text-sm uppercase tracking-wider text-black">
                    {formData.reportType === 'INSTALLATION_COMMISSIONING' 
                      ? 'INSTALLATION & COMMISSIONING REPORT' 
                      : 'SERVICE REPORT'}
                  </div>
                </div>

                {/* 2. REPORT NO & DATE BAR */}
                <div className="flex justify-between items-center py-2 px-1 border-b border-black font-semibold text-xs mt-1">
                  <div>
                    <span>Report No.: </span>
                    <strong className="font-mono text-sm underline">{formData.reportNumber || 'AEPL/SV/015'}</strong>
                  </div>
                  <div>
                    <span>Date: </span>
                    <strong className="underline">{formData.reportDate}</strong>
                    {formData.reportTime && (
                      <span className="ml-3">Time: <strong className="underline">{formData.reportTime}</strong></span>
                    )}
                  </div>
                </div>

                {/* ========================================================================= */}
                {/* TEMPLATE A: SERVICE REPORT (AEPL/SV)                                      */}
                {/* ========================================================================= */}
                {formData.reportType === 'SERVICE_REPORT' && (
                  <div className="mt-2 space-y-2 text-xs">
                    {/* Customer & Location */}
                    <div className="border border-black p-2">
                      <div className="flex flex-col sm:flex-row justify-between gap-1">
                        <div>
                          <span className="font-bold">Customer & Location: </span>
                          <span className="font-semibold text-gray-900">{formData.customerCompany || formData.customerName}</span>
                          {formData.customerLocation && <span>, {formData.customerLocation}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Product, Serial, Warranty, PO */}
                    <div className="border border-black p-2 space-y-1.5">
                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-8">
                          <span className="font-bold">Product Description: </span>
                          <span>{formData.productDescription} {formData.model ? `(${formData.model})` : ''}</span>
                        </div>
                        <div className="col-span-4">
                          <span className="font-bold">Product Sr. Nr.: </span>
                          <span className="font-mono font-bold">{formData.productSerialNo || '—'}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2 pt-1 border-t border-gray-300">
                        <div className="col-span-8 flex items-center gap-4">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block w-4 h-4 border border-black text-center leading-3 font-bold text-xs">
                              {formData.warrantyStatus === 'WARRANTY' ? '✔' : ''}
                            </span>
                            <span className="font-bold">Warranty</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block w-4 h-4 border border-black text-center leading-3 font-bold text-xs">
                              {formData.warrantyStatus === 'NON_WARRANTY' || formData.warrantyStatus === 'PAID' ? '✔' : ''}
                            </span>
                            <span className="font-bold">Non Warranty</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block w-4 h-4 border border-black text-center leading-3 font-bold text-xs">
                              {formData.warrantyStatus === 'AMC' ? '✔' : ''}
                            </span>
                            <span className="font-bold">AMC</span>
                          </div>
                        </div>
                        <div className="col-span-4">
                          <span className="font-bold">Quantity: </span>
                          <span>{formData.quantity || '1 No.'}</span>
                        </div>
                      </div>

                      <div className="pt-1 border-t border-gray-300 flex justify-between">
                        <div>
                          <span className="font-bold">P.O. Reference: </span>
                          <span className="font-mono">{formData.poReference || '—'}</span>
                          {formData.poDate && <span className="ml-2">Dated: {formData.poDate}</span>}
                        </div>
                        <div>
                          <span className="font-bold">Complaint Date: </span>
                          <span>{formData.complaintDate || formData.reportDate}</span>
                        </div>
                      </div>

                      <div className="pt-1 border-t border-gray-300 flex justify-between">
                        <div>
                          <span className="font-bold">Nature of complaint: </span>
                          <span>{formData.natureOfComplaint || 'Regular Service & Maintenance'}</span>
                        </div>
                      </div>

                      <div className="pt-1 border-t border-gray-300 grid grid-cols-12 gap-2">
                        <div className="col-span-7">
                          <span className="font-bold">Person / Persons contacted/met: </span>
                          <span>{formData.contactPerson || 'Site Representative'}</span>
                        </div>
                        <div className="col-span-5">
                          <span className="font-bold">Mobile numbers: </span>
                          <span className="font-mono">{formData.contactPhone || '—'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Root Cause Found */}
                    <div className="border border-black p-2 min-h-[55px]">
                      <span className="font-bold block">Root cause of failure found:</span>
                      <p className="mt-1 text-gray-800 whitespace-pre-wrap">{formData.rootCause || 'Normal wear / Operational service requirement.'}</p>
                    </div>

                    {/* Action Taken */}
                    <div className="border border-black p-2 min-h-[70px]">
                      <span className="font-bold block">Action Taken:</span>
                      <p className="mt-1 text-gray-900 font-medium whitespace-pre-wrap">{formData.actionTaken || 'Commissioning and trial taken found okay.'}</p>
                    </div>

                    {/* Customer Rating */}
                    <div className="border border-black p-2 flex items-center justify-between">
                      <span className="font-bold">Customer rating of Service:</span>
                      <div className="flex items-center gap-4">
                        {[
                          { id: 'EXCELLENT', label: 'Excellent' },
                          { id: 'V_GOOD', label: 'V. Good' },
                          { id: 'GOOD', label: 'Good' },
                          { id: 'AVERAGE', label: 'Average' },
                          { id: 'POOR', label: 'Poor' }
                        ].map((rt) => (
                          <div key={rt.id} className="flex items-center gap-1.5">
                            <span className="inline-block w-4 h-4 border border-black text-center leading-3 font-bold text-xs">
                              {formData.customerRating === rt.id ? '✔' : ''}
                            </span>
                            <span className={formData.customerRating === rt.id ? 'font-bold' : ''}>{rt.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Customer Remarks */}
                    <div className="border border-black p-2 min-h-[45px]">
                      <span className="font-bold block">Customer's remarks (If any):</span>
                      <p className="mt-1 text-gray-800 italic">{formData.customerRemarks || 'None. Service satisfactory.'}</p>
                    </div>

                    {/* Service Engineer Remarks */}
                    <div className="border border-black p-2 min-h-[45px]">
                      <span className="font-bold block">Service Engineer's remarks:</span>
                      <p className="mt-1 text-gray-800">{formData.serviceEngineerRemarks || 'Equipment operational and handed over in safe working condition.'}</p>
                    </div>

                    {/* Spares Table */}
                    <div className="border border-black">
                      <div className="bg-gray-100 p-1 font-bold text-center border-b border-black text-[11px]">
                        SPARES Used (Under Warranty/Out of Warranty ) &nbsp;&nbsp;&nbsp;&nbsp; SPARES Recommended & Offer to be sent *
                      </div>
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-black text-[10px] uppercase font-bold text-center bg-gray-50">
                            <th className="border-r border-black p-1 w-8">Sr.</th>
                            <th className="border-r border-black p-1 text-left">Description</th>
                            <th className="border-r border-black p-1 w-12">QTY</th>
                            <th className="border-r border-black p-1 w-20">UNIT RATE</th>
                            <th className="border-r border-black p-1 w-20">AMOUNT</th>
                            <th className="border-r border-black p-1 w-24">SERVICE CHARGES</th>
                            <th className="p-1 w-20">TOTAL</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.spares.length > 0 ? (
                            formData.spares.map((sp: ServiceReportSpareItem, idx: number) => (
                              <tr key={idx} className="border-b border-gray-300">
                                <td className="border-r border-black p-1 text-center font-mono">{idx + 1}</td>
                                <td className="border-r border-black p-1">{sp.description}</td>
                                <td className="border-r border-black p-1 text-center font-mono">{sp.qty}</td>
                                <td className="border-r border-black p-1 text-right font-mono">₹{sp.unitRate?.toLocaleString('en-IN')}</td>
                                <td className="border-r border-black p-1 text-right font-mono">₹{sp.amount?.toLocaleString('en-IN')}</td>
                                <td className="border-r border-black p-1 text-right font-mono">₹{sp.serviceCharges?.toLocaleString('en-IN')}</td>
                                <td className="p-1 text-right font-mono font-bold">₹{sp.total?.toLocaleString('en-IN')}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className="p-2 text-center text-gray-500 italic">
                                No spares replaced / All existing parts inspected and tested okay.
                              </td>
                            </tr>
                          )}
                        </tbody>
                        {formData.spares.length > 0 && (
                          <tfoot>
                            <tr className="border-t border-black font-bold bg-gray-50">
                              <td colSpan={4} className="border-r border-black p-1 text-right">Totals:</td>
                              <td className="border-r border-black p-1 text-right font-mono">₹{Number(formData.totalSparesAmount || 0).toLocaleString('en-IN')}</td>
                              <td className="border-r border-black p-1 text-right font-mono">₹{Number(formData.totalServiceCharges || 0).toLocaleString('en-IN')}</td>
                              <td className="p-1 text-right font-mono">₹{Number(formData.grandTotal || 0).toLocaleString('en-IN')}</td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>

                    {/* Dual Signatures */}
                    <div className="pt-8 pb-3 grid grid-cols-2 gap-4">
                      <div>
                        <div className="border-t border-black pt-1">
                          <span className="font-bold block">Customer Signature:</span>
                          <span className="text-[10px] text-gray-600 block mt-1">Name: {formData.contactPerson || 'Authorized Client Rep'}</span>
                          <span className="text-[10px] text-gray-600 block">Date: {formData.reportDate}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="border-t border-black pt-1 inline-block text-right w-full">
                          <strong className="block">For Aguatech Engineers Pvt. Ltd.</strong>
                          <span className="text-[10px] text-gray-600 block mt-1">(Authorized Signatory / Service Engineer)</span>
                          <span className="text-xs font-bold block mt-1">{formData.serviceEngineerName || 'Ganesh Shinde'}</span>
                        </div>
                      </div>
                    </div>

                    {/* CEO / Management Review Box */}
                    <div className="border-t-2 border-black pt-2 flex justify-between items-end text-xs">
                      <div>
                        <span className="font-bold">Report examined by with remarks if any: </span>
                        <span className="italic">{formData.examinedByRemarks || 'Satisfactory. Sign-off recorded.'}</span>
                        <div className="mt-3 font-bold">
                          <div>{formData.examinedByName || 'G.G. Lad'}</div>
                          <div className="text-[10px] text-gray-600">({formData.examinedByTitle || 'C.E.O.'})</div>
                        </div>
                      </div>
                      <div>
                        <span>Date: <strong>{formData.reportDate}</strong></span>
                      </div>
                    </div>

                    <div className="text-[9px] text-gray-500 pt-1">
                      * Strike off whichever not applicable. Use additional sheet if required.
                    </div>
                  </div>
                )}

                {/* ========================================================================= */}
                {/* TEMPLATE B: INSTALLATION & COMMISSIONING REPORT (AEPL/I&C)                */}
                {/* ========================================================================= */}
                {formData.reportType === 'INSTALLATION_COMMISSIONING' && (
                  <div className="mt-2 space-y-2 text-xs">
                    {/* Customer & Location & PO */}
                    <div className="border border-black p-2 space-y-1">
                      <div className="flex justify-between">
                        <div>
                          <span className="font-bold">Customer: </span>
                          <span className="font-bold">{formData.customerCompany || formData.customerName}</span>
                        </div>
                        <div>
                          <span className="font-bold">Location: </span>
                          <span>{formData.customerLocation || 'Site'}</span>
                        </div>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-gray-300">
                        <div>
                          <span className="font-bold">Purchase Order No. : </span>
                          <span className="font-mono">{formData.poReference || '—'}</span>
                        </div>
                        <div>
                          <span className="font-bold">PO Date: </span>
                          <span>{formData.poDate || formData.reportDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* Equipment Details */}
                    <div className="border border-black p-2 space-y-1">
                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-4">
                          <span className="font-bold">Serial No. : </span>
                          <span className="font-mono font-bold underline">{formData.productSerialNo || '—'}</span>
                        </div>
                        <div className="col-span-3">
                          <span className="font-bold">Make: </span>
                          <span>{formData.make || 'Aguatech'}</span>
                        </div>
                        <div className="col-span-3">
                          <span className="font-bold">Model: </span>
                          <span className="font-semibold">{formData.model || '—'}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="font-bold">Mfg. Year: </span>
                          <span>{formData.mfgYear || '2025'}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-12 gap-2 pt-1 border-t border-gray-300">
                        <div className="col-span-7">
                          <span className="font-bold">Equipment Name : </span>
                          <span>{formData.productDescription}</span>
                        </div>
                        <div className="col-span-5">
                          <span className="font-bold">Application: </span>
                          <span>{formData.application || 'Maintenance Purpose'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Contact Persons at Site Table */}
                    <div className="border border-black">
                      <div className="bg-gray-100 p-1 font-bold text-xs border-b border-black">
                        Contact person(s) at site:
                      </div>
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-black text-[10px] uppercase font-bold bg-gray-50">
                            <th className="border-r border-black p-1 w-8 text-center">Sr. Nr.</th>
                            <th className="border-r border-black p-1">Name</th>
                            <th className="border-r border-black p-1">Designation</th>
                            <th className="p-1">Phone Number</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.siteContacts && formData.siteContacts.length > 0 ? (
                            formData.siteContacts.map((c: ServiceReportSiteContact, idx: number) => (
                              <tr key={idx} className="border-b border-gray-200">
                                <td className="border-r border-black p-1 text-center font-mono">{idx + 1}</td>
                                <td className="border-r border-black p-1">{c.name || formData.contactPerson || 'Site Rep'}</td>
                                <td className="border-r border-black p-1">{c.designation || 'In-charge'}</td>
                                <td className="p-1 font-mono">{c.phone || formData.contactPhone || '—'}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td className="border-r border-black p-1 text-center font-mono">1</td>
                              <td className="border-r border-black p-1">{formData.contactPerson || 'Site Rep'}</td>
                              <td className="border-r border-black p-1">Facility Manager</td>
                              <td className="p-1 font-mono">{formData.contactPhone || '—'}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* PO Names and Specs */}
                    <div className="border border-black p-2 flex justify-between">
                      <div>
                        <span className="font-bold">Equipment Name as in P.O. - </span>
                        <span>{formData.equipmentNameInPo || formData.productDescription}</span>
                      </div>
                      <div>
                        <span className="font-bold">Equipment Sr. No./Code as in P.O.: </span>
                        <span className="font-mono underline">{formData.equipmentSerialInPo || formData.productSerialNo || '—'}</span>
                      </div>
                    </div>

                    {/* Technical & Additional Site Work */}
                    <div className="border border-black p-2 min-h-[50px]">
                      <span className="font-bold block">Technical details / Additional site work: Mechanical/Electrical/Hydraulic aspects:</span>
                      <p className="mt-1 text-gray-800">{formData.technicalDetails || 'Erection completed. Tested with required hydraulic fluid and 3-Phase power connections.'}</p>
                    </div>

                    {/* Installation & Commissioning Details */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="border border-black p-2 min-h-[55px]">
                        <span className="font-bold block">Installation details:</span>
                        <p className="mt-1 text-gray-800">{formData.installationDetails || 'Base anchoring, guide rails alignment and structural leveling verified.'}</p>
                      </div>
                      <div className="border border-black p-2 min-h-[55px]">
                        <span className="font-bold block">Commissioning details:</span>
                        <p className="mt-1 text-gray-800">{formData.commissioningDetails || 'Travel limit switches, emergency stop, hydraulic relief valves tested under load.'}</p>
                      </div>
                    </div>

                    {/* Documents & Spares Handed Over */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="border border-black p-2">
                        <span className="font-bold block">Documents handed over:</span>
                        <p className="mt-0.5 text-gray-800">{formData.documentsHandedOver || 'Operation Manual, Electrical Wiring Diagram, Test Certificate, Warranty Card'}</p>
                      </div>
                      <div className="border border-black p-2">
                        <span className="font-bold block">Tools & Spares handed over:</span>
                        <p className="mt-0.5 text-gray-800">{formData.toolsSparesHandedOver || 'Standard toolkit, Hydraulic seal kit, Grease gun'}</p>
                      </div>
                    </div>

                    {/* Details of persons present during I & C Table */}
                    <div className="border border-black">
                      <div className="bg-gray-100 p-1 font-bold text-xs border-b border-black">
                        Details of persons present during I & C:
                      </div>
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-black text-[10px] uppercase font-bold bg-gray-50">
                            <th className="border-r border-black p-1 w-8 text-center">Sr. Nr.</th>
                            <th className="border-r border-black p-1">Name</th>
                            <th className="border-r border-black p-1">Designation</th>
                            <th className="p-1">Signature</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[1, 2, 3].map((num) => (
                            <tr key={num} className="border-b border-gray-200">
                              <td className="border-r border-black p-1 text-center font-mono">{num}</td>
                              <td className="border-r border-black p-1 text-gray-400">{num === 1 ? (formData.contactPerson || '') : ''}</td>
                              <td className="border-r border-black p-1 text-gray-400"></td>
                              <td className="p-1 text-gray-400"></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Customer comments */}
                    <div className="border border-black p-2 min-h-[50px]">
                      <span className="font-bold block">Customer comments:</span>
                      <p className="mt-1 text-gray-800 italic">{formData.customerRemarks || 'Machine erected and commissioned on schedule. Operating smoothly.'}</p>
                    </div>

                    {/* Department Head Signatures */}
                    <div className="border border-black p-2">
                      <span className="font-bold block mb-4">Name & Signature:</span>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="border-t border-black pt-1">
                          <span className="font-bold block">User Dept Head:</span>
                        </div>
                        <div className="border-t border-black pt-1">
                          <span className="font-bold block">Maintenance Dept Head:</span>
                        </div>
                        <div className="border-t border-black pt-1">
                          <span className="font-bold block">Main Operator:</span>
                        </div>
                      </div>
                    </div>

                    {/* I & C by AEPL persons */}
                    <div className="border border-black p-2 flex justify-between items-center">
                      <div>
                        <span className="font-bold block">I & C by (name & signature of AEPL persons):</span>
                        <div className="mt-2 flex gap-6 text-xs font-semibold">
                          <div>1) {formData.serviceEngineerName || 'Ganesh Shinde'} ____________________</div>
                          <div>2) {formData.secondEngineerName || 'Prashant Patil'} ____________________</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">For Aguatech Engineers Pvt Ltd</div>
                        <div className="text-[10px] text-gray-600 mt-2">({formData.examinedByName || 'G.G. Lad'}, {formData.examinedByTitle || 'C.E.O.'})</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Action Bar */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-900/95 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="font-bold text-white">Status:</span>
            <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {formData.status || 'COMPLETED'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-700 flex items-center gap-1.5 transition active:scale-95 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5 text-cyan-400" />
              <span>Print Official A4</span>
            </button>

            <button
              type="button"
              onClick={handleSaveReport}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-600/30 transition disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save & Confirm Sign-off'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

