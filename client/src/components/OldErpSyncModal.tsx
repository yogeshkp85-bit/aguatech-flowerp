import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  X,
  Upload,
  RefreshCw,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Trash2,
  ExternalLink,
  Link2,
  Sparkles,
  FileCheck,
  Receipt
} from 'lucide-react';

export type OldErpDocType = 'ORDER_ACCEPTANCE' | 'PROFORMA_INVOICE' | 'TAX_INVOICE';

export interface OldErpLineItem {
  itemCode?: string;
  description: string;
  hsnCode?: string;
  qty: number;
  unitRate: number;
  totalValue: number;
}

export interface OldErpParsedDocument {
  docType: OldErpDocType;
  docNumber: string;
  docDate: string;
  poNumber: string;
  poDate: string;
  customerCompany: string;
  customerGst: string;
  customerPan: string;
  contactPerson: string;
  contactPhone: string;
  billingAddress: string;
  shippingAddress: string;
  subTotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  advanceReceived: number;
  balanceAmount: number;
  paymentTerms: string;
  deliveryTerms: string;
  irnNumber: string;
  ackNumber: string;
  ackDate: string;
  eWayBillNumber: string;
  transporterName: string;
  vehicleNumber: string;
  lrNumber: string;
  lineItems: OldErpLineItem[];
  isScannedPdf: boolean;
  rawTextPreview: string;
}

export interface OldErpSyncQueueItem {
  id: string;
  status: 'PENDING_REVIEW' | 'APPLIED' | 'DISMISSED';
  sourceType: 'MANUAL_UPLOAD' | 'EMAIL_WATCHER';
  sourceMailbox?: string;
  emailSubject?: string;
  emailMessageId?: string;
  emailFrom?: string;
  emailTo?: string[];
  emailDate?: string;
  fileName: string;
  fileSize: number;
  hasPdfStored: boolean;
  autoApplied?: boolean;
  parsed: OldErpParsedDocument;
  match: {
    suggestedCustomerId?: string;
    suggestedQuotationId?: string;
    suggestedQuotationNumber?: string;
    suggestedSalesOrderId?: string;
    suggestedOrderNumber?: string;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    reason: string;
  };
  appliedResult?: {
    appliedAt: string;
    salesOrderId?: string;
    orderNumber?: string;
    invoiceId?: string;
    invoiceNumber?: string;
    quotationId?: string;
    summary: string;
  };
  createdAt: string;
  updatedAt?: string;
}

interface OldErpSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  queue: OldErpSyncQueueItem[];
  watchedMailboxes: Array<{ email: string; userName?: string; role?: string }>;
  quotations: any[];
  orders: any[];
  customers: any[];
  onQueueUpdated: (queue: OldErpSyncQueueItem[]) => void;
  onAppliedSuccess: () => void;
}

const DOC_TYPE_META: Record<OldErpDocType, { label: string; short: string; cls: string }> = {
  ORDER_ACCEPTANCE: {
    label: 'Order Acceptance (PR)',
    short: 'OA / PR',
    cls: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
  },
  PROFORMA_INVOICE: {
    label: 'Proforma Invoice (PI)',
    short: 'PI',
    cls: 'bg-blue-500/20 text-blue-300 border-blue-500/40'
  },
  TAX_INVOICE: {
    label: 'Tax Invoice (S-Series)',
    short: 'TAX INV',
    cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
  }
};

const formatInr = (val: number | undefined | null) =>
  `₹${Math.round(Number(val || 0)).toLocaleString('en-IN')}`;

export const OldErpSyncModal: React.FC<OldErpSyncModalProps> = ({
  isOpen,
  onClose,
  queue,
  watchedMailboxes,
  quotations,
  orders,
  customers,
  onQueueUpdated,
  onAppliedSuccess
}) => {
  const [listFilter, setListFilter] = useState<'PENDING' | 'HISTORY'>('PENDING');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [applying, setApplying] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Editable form state for the selected queue item
  const [form, setForm] = useState<OldErpParsedDocument | null>(null);
  const [linkedCustomerId, setLinkedCustomerId] = useState<string>('');
  const [linkedQuotationId, setLinkedQuotationId] = useState<string>('');
  const [linkedSalesOrderId, setLinkedSalesOrderId] = useState<string>('');
  const [isPartialDispatch, setIsPartialDispatch] = useState<boolean>(false);
  const [dispatchedQty, setDispatchedQty] = useState<number>(1);
  const [paymentStatus, setPaymentStatus] = useState<'UNPAID' | 'PARTIAL' | 'PAID'>('UNPAID');
  const [showRawText, setShowRawText] = useState(false);

  const pendingItems = useMemo(() => queue.filter(q => q.status === 'PENDING_REVIEW'), [queue]);
  const historyItems = useMemo(() => queue.filter(q => q.status !== 'PENDING_REVIEW'), [queue]);
  const visibleItems = listFilter === 'PENDING' ? pendingItems : historyItems;

  const selectedItem = useMemo(
    () => queue.find(q => q.id === selectedId) || visibleItems[0] || null,
    [queue, selectedId, visibleItems]
  );

  // Initialize form whenever selection changes
  useEffect(() => {
    if (!selectedItem) {
      setForm(null);
      return;
    }
    setSelectedId(selectedItem.id);
    setForm({ ...selectedItem.parsed });
    setLinkedCustomerId(selectedItem.match?.suggestedCustomerId || '');
    setLinkedQuotationId(selectedItem.match?.suggestedQuotationId || '');
    setLinkedSalesOrderId(selectedItem.match?.suggestedSalesOrderId || '');
    setIsPartialDispatch(false);
    const totalQty = (selectedItem.parsed.lineItems || []).reduce((s, li) => s + Number(li.qty || 0), 0);
    setDispatchedQty(Math.max(1, totalQty || 1));
    setPaymentStatus(
      selectedItem.parsed.advanceReceived > 0 && selectedItem.parsed.balanceAmount <= 0
        ? 'PAID'
        : selectedItem.parsed.advanceReceived > 0
          ? 'PARTIAL'
          : 'UNPAID'
    );
    setShowRawText(false);
  }, [selectedItem?.id]);

  if (!isOpen) return null;

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.pdf$/i.test(file.name)) {
      setStatusBanner({ type: 'err', text: 'Please select a valid PDF document (.pdf).' });
      return;
    }

    setUploading(true);
    setStatusBanner(null);
    try {
      const base64: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await axios.post('/api/orders/old-erp-sync/parse-pdf', {
        fileName: file.name,
        fileBase64: base64
      });

      if (Array.isArray(res.data?.queue)) {
        onQueueUpdated(res.data.queue);
      }
      if (res.data?.item?.id) {
        setListFilter(res.data.item.status === 'PENDING_REVIEW' ? 'PENDING' : 'HISTORY');
        setSelectedId(res.data.item.id);
      }
      if (res.data?.autoApplied) {
        onAppliedSuccess();
      }
      setStatusBanner({
        type: 'ok',
        text: res.data?.duplicate
          ? `Document "${file.name}" matched an existing queue entry (${res.data.item?.parsed?.docNumber || 'Loaded'}).`
          : res.data?.autoApplied
            ? `Auto-synced "${file.name}" directly to Sales Orders & Keyline MIS (${res.data.item?.appliedResult?.summary || 'HIGH match'})!`
            : `Parsed "${file.name}" successfully. Review matched Quote/Order and click Confirm & Update FlowERP.`
      });
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.response?.data?.error || err.message });
    } finally {
      setUploading(false);
    }
  };

  const handleScanMailboxes = async () => {
    setScanning(true);
    setStatusBanner(null);
    try {
      const res = await axios.post('/api/orders/old-erp-sync/scan-emails');
      if (Array.isArray(res.data?.queue)) {
        onQueueUpdated(res.data.queue);
      }
      const checked = Array.isArray(res.data?.mailboxesChecked) ? res.data.mailboxesChecked : [];
      const qNew = Number(res.data?.queuedNew || 0);
      const autoApp = Number(res.data?.autoApplied || 0);
      const pendingNew = Math.max(0, qNew - autoApp);
      const scanned = Number(res.data?.scannedPdfs || 0);
      if (autoApp > 0) {
        onAppliedSuccess();
      }
      setListFilter(pendingNew > 0 || Number(res.data?.pendingCount || 0) > 0 ? 'PENDING' : 'HISTORY');
      setStatusBanner({
        type: 'ok',
        text: `Scanned ${checked.length} synchronized mailbox(es) (${checked.join(', ') || 'none'}). Found ${scanned} Old ERP PDF(s): ${autoApp} auto-synced (HIGH PR/PI match), ${pendingNew} queued for review.`
      });
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.response?.data?.error || err.message });
    } finally {
      setScanning(false);
    }
  };

  const handleApplySelected = async () => {
    if (!selectedItem || !form) return;
    if (!form.docNumber?.trim()) {
      setStatusBanner({ type: 'err', text: 'Document Number (PR / PI / Tax Invoice No.) cannot be blank.' });
      return;
    }

    const needsCreateConfirm =
      !linkedSalesOrderId &&
      (form.isScannedPdf || form.docType === 'TAX_INVOICE' || Number(form.grandTotal || 0) <= 0);

    let confirmCreateSalesOrder = false;
    if (needsCreateConfirm) {
      const selectedQuote = quotations.find(q => q.id === linkedQuotationId);
      const warningParts = [
        `No existing Sales Order is selected for "${form.docNumber}" (${form.docType.replace(/_/g, ' ')}).`,
        '',
        `Proceeding will CREATE A NEW Sales Order${selectedQuote ? ` and mark Quotation ${selectedQuote.quotationNumber} (${formatInr(selectedQuote.grandTotal)}) as ACCEPTED` : ''}.`
      ];
      if (form.isScannedPdf) warningParts.push('Note: This is a Scanned PDF — verify PO No., Amount, and Customer first.');
      if (Number(form.grandTotal || 0) <= 0) warningParts.push('Note: Grand Total is currently ₹0.');
      warningParts.push('', 'Are you sure you want to create a new Sales Order?');
      if (!window.confirm(warningParts.join('\n'))) {
        return;
      }
      confirmCreateSalesOrder = true;
    }

    setApplying(true);
    setStatusBanner(null);
    try {
      const res = await axios.post(`/api/orders/old-erp-sync/${selectedItem.id}/apply`, {
        ...form,
        customerId: linkedCustomerId || undefined,
        quotationId: linkedQuotationId || undefined,
        salesOrderId: linkedSalesOrderId || undefined,
        confirmCreateSalesOrder,
        isPartialDispatch: form.docType === 'TAX_INVOICE' ? isPartialDispatch : false,
        dispatchedQty: form.docType === 'TAX_INVOICE' ? dispatchedQty : undefined,
        paymentStatus: form.docType === 'TAX_INVOICE' ? paymentStatus : undefined
      });
      if (Array.isArray(res.data?.queue)) {
        onQueueUpdated(res.data.queue);
      }
      onAppliedSuccess();
      setStatusBanner({
        type: 'ok',
        text: res.data?.message || `Updated FlowERP cycle from ${form.docNumber}!`
      });
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.response?.data?.error || err.message });
    } finally {
      setApplying(false);
    }
  };

  const handleDismissSelected = async () => {
    if (!selectedItem) return;
    setDismissing(true);
    setStatusBanner(null);
    try {
      const res = await axios.delete(`/api/orders/old-erp-sync/${selectedItem.id}`);
      if (Array.isArray(res.data?.queue)) {
        onQueueUpdated(res.data.queue);
      }
      setStatusBanner({ type: 'ok', text: `Dismissed ${selectedItem.parsed.docNumber || selectedItem.fileName}.` });
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.response?.data?.error || err.message });
    } finally {
      setDismissing(false);
    }
  };

  const updateNumField = (key: keyof OldErpParsedDocument, val: string) => {
    if (!form) return;
    const num = Number(val) || 0;
    const next = { ...form, [key]: num };
    if (key === 'subTotal' || key === 'cgstAmount' || key === 'sgstAmount' || key === 'igstAmount') {
      next.grandTotal = Math.round((next.subTotal + next.cgstAmount + next.sgstAmount + next.igstAmount) * 100) / 100;
      next.balanceAmount = Math.max(0, next.grandTotal - next.advanceReceived);
    } else if (key === 'grandTotal' || key === 'advanceReceived') {
      next.balanceAmount = Math.max(0, next.grandTotal - next.advanceReceived);
    }
    setForm(next);
  };

  const pdfPreviewUrl = selectedItem?.hasPdfStored ? `/api/orders/old-erp-sync/${selectedItem.id}/pdf` : '';

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#0b1322] border border-slate-700/80 rounded-2xl w-full max-w-7xl h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-900/70">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Old ERP Document Sync & Email Auto-Watcher
                </h2>
                <p className="text-xs text-slate-400">
                  Sync Order Acceptance (PR), Proforma Invoice (PI), & Tax Invoices from Old ERP PDFs or connected team emails
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/20">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Parsing PDF...' : 'Upload Old ERP PDF'}</span>
              <input
                type="file"
                accept="application/pdf"
                disabled={uploading}
                onChange={handleUploadPdf}
                className="hidden"
              />
            </label>

            <button
              type="button"
              disabled={scanning}
              onClick={handleScanMailboxes}
              className="px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? 'Scanning Mailboxes...' : 'Scan Connected Emails'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Watched Mailbox Strip & Feedback Banner */}
        <div className="px-5 py-2.5 border-b border-slate-800/80 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 font-semibold flex items-center gap-1 mr-1">
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              Auto-Watching (Inbox + Sent):
            </span>
            {watchedMailboxes.length > 0 ? (
              watchedMailboxes.map(mb => (
                <span
                  key={mb.email}
                  className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-medium"
                >
                  {mb.email}
                </span>
              ))
            ) : (
              <span className="text-amber-300">Central info@aguatech.in + personal synchronized mailboxes</span>
            )}
            <span className="text-[11px] text-slate-500 ml-1">(accounts@ excluded for now)</span>
          </div>
          <div className="text-slate-400">
            <strong className="text-amber-300">{pendingItems.length}</strong> pending review •{' '}
            <strong className="text-emerald-400">{historyItems.filter(h => h.status === 'APPLIED').length}</strong> synced
          </div>
        </div>

        {statusBanner && (
          <div
            className={`mx-5 mt-3 px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between ${
              statusBanner.type === 'ok'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusBanner.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            <button onClick={() => setStatusBanner(null)} className="text-slate-400 hover:text-white ml-2">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Split-Pane Content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
          {/* LEFT PANE: Queue List */}
          <div className="lg:col-span-4 border-r border-slate-800 flex flex-col min-h-0 bg-slate-950/40">
            <div className="p-3 border-b border-slate-800 flex gap-2">
              <button
                type="button"
                onClick={() => setListFilter('PENDING')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                  listFilter === 'PENDING'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                Pending Review ({pendingItems.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('HISTORY')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                  listFilter === 'HISTORY'
                    ? 'bg-slate-800 text-white border border-slate-600'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                Synced / History ({historyItems.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {visibleItems.length === 0 ? (
                <div className="text-center py-12 px-4 text-slate-500 text-xs space-y-2">
                  <FileText className="w-8 h-8 mx-auto opacity-40" />
                  <p className="font-semibold text-slate-400">
                    {listFilter === 'PENDING'
                      ? 'No Old ERP documents waiting for review'
                      : 'No processed Old ERP documents yet'}
                  </p>
                  <p>
                    Click <strong>Upload Old ERP PDF</strong> for PR / PI / S-Series PDFs, or click{' '}
                    <strong>Scan Connected Emails</strong> to pull PDFs emailed via marketing@, yogiraj@, or pratiksha@.
                  </p>
                </div>
              ) : (
                visibleItems.map(item => {
                  const meta = DOC_TYPE_META[item.parsed.docType] || DOC_TYPE_META.ORDER_ACCEPTANCE;
                  const active = selectedItem?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1.5 ${
                        active
                          ? 'bg-indigo-950/50 border-indigo-400/70 shadow-lg shadow-indigo-950/40'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${meta.cls}`}>
                          {meta.short}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-300">
                          {formatInr(item.parsed.grandTotal)}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-white truncate">
                        {item.parsed.docNumber || item.fileName}
                      </div>
                      <div className="text-[11px] text-slate-300 truncate">
                        {item.parsed.customerCompany || 'Unidentified Customer'}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1 text-[10px] text-slate-400">
                        <span className="truncate">
                          {item.sourceType === 'EMAIL_WATCHER'
                            ? `✉ ${item.sourceMailbox || 'Email'}`
                            : '⬆ Manual Upload'}
                        </span>
                        <div className="flex items-center gap-1">
                          {item.parsed.isScannedPdf && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                              SCANNED
                            </span>
                          )}
                          {item.status === 'APPLIED' && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                              {item.autoApplied ? 'AUTO-SYNCED' : 'SYNCED'}
                            </span>
                          )}
                          {item.status === 'DISMISSED' && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                              DISMISSED
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT PANE: Detailed Review & Edit Form */}
          <div className="lg:col-span-8 flex flex-col min-h-0 overflow-hidden bg-slate-900/20">
            {!selectedItem || !form ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm p-8 text-center">
                <Sparkles className="w-10 h-10 mb-3 text-indigo-400/50" />
                <p className="text-slate-300 font-semibold">Select or upload an Old ERP document to inspect & sync</p>
                <p className="text-xs text-slate-500 max-w-md mt-1">
                  PR (Order Acceptance), PI (Proforma Invoice), and Tax Invoice PDFs automatically match existing
                  Quotes, Sales Orders, Customers, MIS Keyline Reports & Debtors Aging.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                  {/* Top Summary & PDF Link */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            DOC_TYPE_META[form.docType]?.cls
                          }`}
                        >
                          {DOC_TYPE_META[form.docType]?.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            selectedItem.match.confidence === 'HIGH'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : selectedItem.match.confidence === 'MEDIUM'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-slate-700/60 text-slate-300 border-slate-600'
                          }`}
                        >
                          Match: {selectedItem.match.confidence}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white">{selectedItem.fileName}</h3>
                      <p className="text-xs text-slate-400">{selectedItem.match.reason}</p>
                      {selectedItem.emailSubject && (
                        <p className="text-[11px] text-indigo-300">
                          Email Subject: "{selectedItem.emailSubject}" ({selectedItem.sourceMailbox})
                        </p>
                      )}
                    </div>

                    {pdfPreviewUrl && (
                      <a
                        href={pdfPreviewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Source PDF</span>
                      </a>
                    )}
                  </div>

                  {/* Scanned PDF Warning Banner */}
                  {form.isScannedPdf && (
                    <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong>Scanned / Stamp-Image PDF Detected:</strong> This PDF (such as signed Tax Invoices) does not
                        contain selectable text, so number/customer hints were read from the filename/email. Open Source PDF
                        to verify Sub-Total, GST, & PO before confirming.
                      </div>
                    </div>
                  )}

                  {/* Missing Sales Order Safety Warning */}
                  {!linkedSalesOrderId && linkedQuotationId && (form.isScannedPdf || form.docType === 'TAX_INVOICE' || Number(form.grandTotal || 0) <= 0) && (
                    <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <strong>Warning — Will Convert Quotation to New Sales Order:</strong> No existing Sales Order is selected.
                        Confirming will create a NEW Sales Order and mark the selected Quotation as <strong>ACCEPTED</strong>.
                        Verify this matches the PDF or clear Quotation Reference / pick the existing Sales Order first.
                      </div>
                    </div>
                  )}

                  {/* Already Applied Notice */}
                  {selectedItem.status === 'APPLIED' && selectedItem.appliedResult && (
                    <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <strong>Already Synced to FlowERP:</strong> {selectedItem.appliedResult.summary}
                      </div>
                    </div>
                  )}

                  {/* Entity Linking Panel */}
                  <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                    <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Link to FlowERP Records (Quote → Order → Invoice)</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Customer Account
                        </label>
                        <select
                          value={linkedCustomerId}
                          onChange={e => setLinkedCustomerId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value="">Auto-Match / Create Customer Master</option>
                          {customers.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.companyName} {c.gstin ? `(${c.gstin})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Quotation Reference
                        </label>
                        <select
                          value={linkedQuotationId}
                          onChange={e => setLinkedQuotationId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value="">-- Direct Order (No Quote Link) --</option>
                          {quotations.slice(0, 150).map(q => (
                            <option key={q.id} value={q.id}>
                              {q.quotationNumber} • {q.customerCompany || q.customerName} ({formatInr(q.grandTotal)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Sales Order / OA Target
                        </label>
                        <select
                          value={linkedSalesOrderId}
                          onChange={e => setLinkedSalesOrderId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value="">-- Auto-Find or Create Sales Order --</option>
                          {orders.slice(0, 150).map(o => (
                            <option key={o.id} value={o.id}>
                              {o.orderNumber} • {o.customerCompany || o.customerName} ({formatInr(o.totalAmount)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Document & PO Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Document Type</label>
                      <select
                        value={form.docType}
                        onChange={e => setForm({ ...form, docType: e.target.value as OldErpDocType })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="ORDER_ACCEPTANCE">Order Acceptance (PR)</option>
                        <option value="PROFORMA_INVOICE">Proforma Invoice (PI)</option>
                        <option value="TAX_INVOICE">Tax Invoice (S-Series)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Old ERP Document Number *
                      </label>
                      <input
                        type="text"
                        value={form.docNumber}
                        onChange={e => setForm({ ...form, docNumber: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-semibold"
                        placeholder="e.g. PR/26-27/0124 or AEPL/2627/S0177"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Document Date</label>
                      <input
                        type="date"
                        value={form.docDate || ''}
                        onChange={e => setForm({ ...form, docDate: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Customer PO Number</label>
                      <input
                        type="text"
                        value={form.poNumber || ''}
                        onChange={e => setForm({ ...form, poNumber: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Customer PO Date</label>
                      <input
                        type="date"
                        value={form.poDate || ''}
                        onChange={e => setForm({ ...form, poDate: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Customer GSTIN</label>
                      <input
                        type="text"
                        value={form.customerGst || ''}
                        onChange={e => setForm({ ...form, customerGst: e.target.value.toUpperCase() })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Customer Company Name
                      </label>
                      <input
                        type="text"
                        value={form.customerCompany || ''}
                        onChange={e => setForm({ ...form, customerCompany: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Contact Phone</label>
                      <input
                        type="text"
                        value={form.contactPhone || ''}
                        onChange={e => setForm({ ...form, contactPhone: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Commercial Totals */}
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 grid grid-cols-2 sm:grid-cols-6 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">Taxable Sub-Total</label>
                      <input
                        type="number"
                        value={form.subTotal}
                        onChange={e => updateNumField('subTotal', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">CGST (₹)</label>
                      <input
                        type="number"
                        value={form.cgstAmount}
                        onChange={e => updateNumField('cgstAmount', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">SGST (₹)</label>
                      <input
                        type="number"
                        value={form.sgstAmount}
                        onChange={e => updateNumField('sgstAmount', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">IGST (₹)</label>
                      <input
                        type="number"
                        value={form.igstAmount}
                        onChange={e => updateNumField('igstAmount', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-emerald-400 mb-1">Grand Total (₹)</label>
                      <input
                        type="number"
                        value={form.grandTotal}
                        onChange={e => updateNumField('grandTotal', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-xs text-emerald-300 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-amber-400 mb-1">Advance / Paid (₹)</label>
                      <input
                        type="number"
                        value={form.advanceReceived}
                        onChange={e => updateNumField('advanceReceived', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 text-xs text-amber-300 font-bold"
                      />
                    </div>
                  </div>

                  {/* Tax Invoice Dispatch & Logistics Fields */}
                  {form.docType === 'TAX_INVOICE' && (
                    <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                      <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Dispatch, Logistics & Debtors AR Update</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Payment Status (Debtors AR)</label>
                          <select
                            value={paymentStatus}
                            onChange={e => setPaymentStatus(e.target.value as any)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            <option value="UNPAID">Unpaid / Credit Pending</option>
                            <option value="PARTIAL">Partially Paid</option>
                            <option value="PAID">Fully Paid / Settled</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Vehicle / LR Number</label>
                          <input
                            type="text"
                            value={form.vehicleNumber || ''}
                            onChange={e => setForm({ ...form, vehicleNumber: e.target.value })}
                            placeholder="MH12..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Transporter</label>
                          <input
                            type="text"
                            value={form.transporterName || ''}
                            onChange={e => setForm({ ...form, transporterName: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">E-Way Bill / IRN</label>
                          <input
                            type="text"
                            value={form.eWayBillNumber || form.irnNumber || ''}
                            onChange={e => setForm({ ...form, eWayBillNumber: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                        <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isPartialDispatch}
                            onChange={e => setIsPartialDispatch(e.target.checked)}
                            className="rounded border-slate-600 bg-slate-900 text-emerald-500"
                          />
                          <span>Partly Dispatched Order (mark SO as PARTLY_DISPATCHED)</span>
                        </label>
                        {isPartialDispatch && (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400">Dispatched Qty:</span>
                            <input
                              type="number"
                              min={1}
                              value={dispatchedQty}
                              onChange={e => setDispatchedQty(Math.max(1, Number(e.target.value) || 1))}
                              className="w-20 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Line Items Table */}
                  <div className="rounded-xl border border-slate-800 overflow-hidden">
                    <div className="bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span>Extracted Equipment / Line Items ({form.lineItems?.length || 0})</span>
                      <button
                        type="button"
                        onClick={() => setShowRawText(v => !v)}
                        className="text-[11px] text-indigo-300 hover:underline font-normal"
                      >
                        {showRawText ? 'Hide Raw PDF Text' : 'Inspect Raw PDF Text'}
                      </button>
                    </div>
                    {form.lineItems && form.lineItems.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-950 text-slate-400 text-[11px]">
                            <tr>
                              <th className="px-3 py-2">Item / Description</th>
                              <th className="px-3 py-2">HSN</th>
                              <th className="px-3 py-2 text-right">Qty</th>
                              <th className="px-3 py-2 text-right">Unit Rate</th>
                              <th className="px-3 py-2 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {form.lineItems.map((li, i) => (
                              <tr key={i} className="bg-slate-950/30">
                                <td className="px-3 py-2 text-white">
                                  {li.itemCode ? (
                                    <span className="text-[10px] font-mono text-indigo-300 mr-1.5">[{li.itemCode}]</span>
                                  ) : null}
                                  {li.description}
                                </td>
                                <td className="px-3 py-2 text-slate-400 font-mono">{li.hsnCode || '8427'}</td>
                                <td className="px-3 py-2 text-right text-slate-200">{li.qty}</td>
                                <td className="px-3 py-2 text-right text-slate-200">{formatInr(li.unitRate)}</td>
                                <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                                  {formatInr(li.totalValue)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-3 text-xs text-slate-500">
                        No structured line-item rows extracted (typical for scanned image PDFs; verify from Open Source PDF).
                      </div>
                    )}
                    {showRawText && (
                      <pre className="p-3 bg-slate-950 text-[11px] text-slate-400 max-h-48 overflow-y-auto whitespace-pre-wrap border-t border-slate-800">
                        {form.rawTextPreview || '(empty raw text)'}
                      </pre>
                    )}
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={dismissing || applying || selectedItem.status === 'DISMISSED'}
                    onClick={handleDismissSelected}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/70 hover:text-rose-300 border border-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{dismissing ? 'Dismissing...' : 'Dismiss Item'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      disabled={applying}
                      onClick={handleApplySelected}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {applying
                          ? 'Updating FlowERP Cycle...'
                          : selectedItem.status === 'APPLIED'
                            ? 'Re-Apply & Sync Updates'
                            : 'Confirm & Update FlowERP Cycle'}
                      </span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

