export type UserRole = 'ADMIN' | 'MANAGER' | 'SALES' | 'ACCOUNTS' | 'DESIGN' | 'SERVICE' | 'PRODUCTION';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  department: string;
  designation?: string | null;
  isActive: boolean;
  isAvailableForLeadAssignment: boolean;
  assignedLeadsCount?: number;
  lastLeadAssignedAt?: string | null;
  permissionsJson?: string | null;
  passwordHash?: string | null;
  hasPassword?: boolean;
  isDefaultPassword?: boolean;
  whatsappPhone?: string | null;
  avatar?: string | null;
  createdAt?: string;
  mailboxStatus?: {
    hasGmailAppPassword: boolean;
    sendEmailsFromPersonal: boolean;
    gmailSyncStatus: 'NOT_CONFIGURED' | 'SAVED' | 'CONNECTED' | 'ERROR';
    gmailVerifiedAt?: string | null;
    gmailLastError?: string | null;
  };
  _count?: {
    assignedLeads: number;
  };
}

export interface Lead {
  id: string;
  source: 'INDIAMART' | 'TRADEINDIA' | 'WEBSITE' | 'WHATSAPP' | 'MANUAL' | 'REFERENCE' | 'DIRECT_NETWORKING' | 'EXISTING_CLIENT' | 'EXHIBITION' | string;
  leadType?: 'DIRECT' | 'BUY_LEAD';
  inquiryDate?: string;
  buyerName: string;
  companyName?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  country?: string;
  productName: string;
  quantity?: string;
  probableValue?: string;
  expectedPoValue?: number | null;
  expectedPoDate?: string | null;
  quotationRef?: string | null;
  referredBy?: string | null;
  requirementType?: string;
  buyerDetailsJson?: string;
  rawEmailBody?: string;
  isMaskedEmail: boolean;
  maskedEmail?: string;
  autoReplyEmailSent: boolean;
  autoReplyEmailSentAt?: string;
  autoReplyEmailStatus?: string;
  autoReplyWhatsAppSent: boolean;
  autoReplyWhatsAppSentAt?: string;
  autoReplyWhatsAppStatus?: string;
  pipelineStage: 'NEW' | 'EMAIL_SENT' | 'CONTACTED' | 'QUALIFIED' | 'QUOTATION_DRAFT' | 'PENDING_MGR_APPROVAL' | 'PENDING_MGMT_APPROVAL' | 'QUOTATION_APPROVED' | 'QUOTATION_SENT' | 'NEGOTIATING' | 'WON' | 'LOST' | string;
  assignedTo?: string;
  assignedUserId?: string | null;
  assignedUser?: User | null;
  assignedAt?: string | null;
  reassignedBy?: string | null;
  reassignedNotes?: string | null;
  followupType?: 'AUTO' | 'MANUAL' | 'NONE';
  followupStatus?: 'PENDING' | 'OVERDUE' | 'DUE_TODAY' | 'COMPLETED' | 'CANCELLED';
  followupDueDays?: number;
  nextFollowupDate?: string | null;
  lastFollowupDate?: string | null;
  followupNotes?: string | null;
  autoFollowupCount?: number;
  autoFollowupLastSentAt?: string | null;
  autoFollowupStopped?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  activities?: LeadActivity[];
  quotations?: Quotation[];
}

export interface LeadActivity {
  id: string;
  leadId: string;
  type: string;
  summary: string;
  content?: string;
  metadataJson?: string;
  createdAt: string;
}

export interface CustomerMaster {
  id: string;
  customerCode: string;
  companyName: string;
  contactPerson: string;
  email?: string;
  phone: string;
  gstin?: string;
  pan?: string;
  billingAddress: string;
  shippingAddress?: string;
  shippingAddresses?: Array<{
    id: string;
    customerId: string;
    plantName: string;
    address: string;
    city: string;
    state: string;
    pincode?: string;
    stateCode?: string;
    branchGstin?: string;
    siteContactName?: string;
    sitePhone?: string;
    plantEmails?: string;
    isDefault?: boolean;
  }>;
  contactPersons?: Array<{
    id: string;
    customerId: string;
    shippingAddressId?: string | null;
    plantName?: string | null;
    name: string;
    designation: string;
    department: string;
    phone: string;
    email?: string | null;
    isPrimary?: boolean;
  }>;
  city: string;
  state: string;
  pincode?: string;
  stateCode: string;
  paymentTerms?: string;
  creditLimitDays: number;
  quotations?: Quotation[];
  salesOrders?: SalesOrder[];
}

export interface VendorMaster {
  id: string;
  vendorCode: string;
  companyName: string;
  contactPerson: string;
  email?: string;
  phone: string;
  gstin?: string;
  pan?: string;
  category: string;
  address: string;
  city: string;
  state: string;
  bankAccount?: string;
  bankIfsc?: string;
  paymentTerms?: string;
}

export interface SparePartMaster {
  id: string;
  partCode: string;
  name: string;
  compatibleMachines: string;
  hsnCode: string;
  unitCost: number;
  sellingPrice: number;
  stockQuantity: number;
  reorderLevel: number;
  shelfLocation: string;
}

export interface InventoryItem {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  type: string;
  goodsType?: string;
  description?: string;
  materialGrade?: string;
  warehouseLocation: string;
  currentStock: number;
  allocatedStock: number;
  unit: string;
  salesUnit?: string;
  purchaseUnit?: string;
  unitCost: number;
  sellingPrice: number;
  reorderLevel: number;
  hsnCode?: string;
  gstrUom?: string;
  alias?: string;
  preferredVendor?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryCategorySummary {
  code: string;
  label: string;
  prefix: string;
  type: string;
  itemCount: number;
  totalStock: number;
}

export interface EmployeeMaster {
  id: string;
  employeeCode: string;
  name: string;
  department: string;
  designation: string;
  phone: string;
  email: string;
  joiningDate: string;
  baseSalary: number;
  status: string;
}

export interface ChartOfAccounts {
  id: string;
  accountCode: string;
  accountName: string;
  groupType: string;
  openingBalance: number;
  currentBalance: number;
}

export interface WorkstationMaster {
  id: string;
  stationCode: string;
  name: string;
  department: string;
  capacityPerDay: number;
  supervisor?: string;
  status: string;
}

export interface Product {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  description?: string;
  hsnCode?: string;
  gstRate: number;
  basePrice: number;
  unit: string;
  stockQuantity: number;
  reorderLevel: number;
  specsJson?: string;
  isActive?: boolean;
  legacyDescription?: string;
  deactivatedAt?: string;
  deactivatedReason?: string;
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  leadId?: string;
  customerId?: string;
  shippingAddressId?: string | null;
  plantName?: string | null;
  customerName: string;
  customerCompany?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerGst?: string;
  stateCode?: string;
  subTotal: number;
  discountAmount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  paymentTerms?: string;
  deliveryTerms?: string;
  validityDays: number;
  warrantyTerms?: string;
  freightTerms?: string;
  customerScope?: string;
  inspectionTerms?: string;
  specificationsNotes?: string;
  status: 'DRAFT' | 'PENDING_SALES_MANAGER' | 'PENDING_MANAGEMENT' | 'APPROVED' | 'SENT' | 'ACCEPTED' | 'INVOICED' | 'PAID_CLOSED' | 'REJECTED' | string;
  createdAt: string;
  updatedAt?: string;
  sentAt?: string;
  items?: QuotationItem[];
  customer?: CustomerMaster;
  salesOrder?: SalesOrder;
}

export interface QuotationItem {
  id: string;
  quotationId: string;
  productId?: string;
  product?: Product;
  description: string;
  hsnCode?: string;
  quantity: number;
  unitRate: number;
  taxableRate: number;
  gstPercent: number;
  totalAmount: number;
  itemSpecsJson?: string;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  projectNumber?: string;
  quotationId?: string;
  customerId?: string;
  customerName: string;
  customerCompany?: string;
  customerPhone?: string;
  customerPoNumber?: string;
  customerPoDate?: string;
  totalAmount: number;
  advanceReceived: number;
  balanceAmount: number;
  paymentTerms?: string;
  deliveryTerms?: string;
  status: 'CONFIRMED' | 'IN_PRODUCTION' | 'READY_FOR_DISPATCH' | 'DISPATCHED' | 'COMPLETED' | 'EXTERNAL_ERP_HANDLED' | string;
  orderDate: string;
  deliveryPromiseDate?: string;
  specialInstructions?: string;
  quotation?: Quotation;
  customer?: CustomerMaster;
  invoices?: SalesInvoice[];
  challans?: DeliveryChallan[];
}

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  salesOrderId: string;
  invoiceDate: string;
  dueDate?: string;
  customerGst?: string;
  billingAddress?: string;
  shippingAddress?: string;
  eWayBillNumber?: string;
  transporterName?: string;
  vehicleNumber?: string;
  lrNumber?: string;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  notes?: string;
  salesOrder?: SalesOrder;
}

export interface DeliveryChallan {
  id: string;
  challanNumber: string;
  salesOrderId: string;
  challanDate: string;
  transporterName?: string;
  vehicleNumber?: string;
  driverPhone?: string;
  eWayBillNumber?: string;
  dispatchAddress?: string;
  itemsSummary?: string;
  status: 'DISPATCHED' | 'DELIVERED';
  salesOrder?: SalesOrder;
}

export interface WorkOrder {
  id: string;
  workOrderNumber: string;
  salesOrderId?: string;
  projectNumber?: string;
  partNumber?: string;
  customerName?: string;
  customerPoNumber?: string;
  productId: string;
  quantity: number;
  status: string;
  currentStage: string;
  targetDate?: string;
  supervisor?: string;
  notes?: string;
  misDataJson?: string;
  createdAt: string;
  product?: Product;
  bom?: any;
  salesOrder?: SalesOrder;
  serialNumbers?: MachineSerialNumber[];
}

export interface MachineSerialNumber {
  id: string;
  serialNumber: string;
  productId: string;
  workOrderId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  invoiceNumber?: string;
  manufactureDate: string;
  dispatchDate?: string;
  warrantyEndDate?: string;
  status: 'IN_STOCK' | 'DISPATCHED' | 'UNDER_WARRANTY' | 'OUT_OF_WARRANTY';
  product?: Product;
}

export interface WarrantyRecord {
  id: string;
  serialNumberId: string;
  certificateNumber?: string;
  customerName: string;
  customerCompany?: string;
  customerPhone?: string;
  customerEmail?: string;
  salesOrderNumber?: string;
  invoiceNumber?: string;
  challanNumber?: string;
  dispatchDate?: string;
  commissioningDate?: string;
  startDate: string;
  endDate: string;
  terms?: string;
  status: 'ACTIVE' | 'EXPIRED' | 'EXTENDED';
  machineSerial?: {
    serialNumber: string;
    product: Product;
  };
}

export interface AmcContract {
  id: string;
  contractNumber: string;
  customerName: string;
  customerCompany?: string;
  customerPhone?: string;
  customerEmail?: string;
  serialNumberId?: string;
  contractType?: string;
  startDate: string;
  endDate: string;
  contractValue: number;
  paymentStatus: string;
  preventiveVisitsCount: number;
  visitsDoneCount: number;
  breakdownVisitsIncluded?: string;
  responseTimeSla?: string;
  renewalStatus: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'RENEWED';
  lastReminderSentAt?: string;
  equipmentFleetJson?: string;
  sparesScopeJson?: string;
  visitScheduleJson?: string;
  billingTerms?: string;
  createdAt?: string;
  machineSerial?: {
    serialNumber: string;
    product: Product;
  };
}

export interface ServiceTicket {
  id: string;
  ticketNumber: string;
  customerName: string;
  customerCompany?: string;
  contactPerson?: string;
  customerPhone: string;
  customerEmail?: string;
  siteAddress?: string;
  equipmentModel?: string;
  machineSerialNo?: string;
  serialNumberId?: string;
  issueDescription: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'ASSIGNED' | 'SPARES_ISSUED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  callType?: 'WARRANTY_BREAKDOWN' | 'AMC_BREAKDOWN' | 'AMC_PREVENTIVE' | 'PAID_BREAKDOWN' | 'INSTALLATION_COMMISSIONING';
  contractId?: string;
  warrantyId?: string;
  technicianName?: string;
  engineerPhone?: string;
  scheduledVisitDate?: string;
  raisedByName?: string;
  serviceHeadNotes?: string;
  rootCause?: string;
  workDoneSummary?: string;
  resolutionNotes?: string;
  partsUsedJson?: string;
  sparesIssuedJson?: string;
  storeSlipNumber?: string;
  totalSparesCost?: number;
  billableToCustomer?: number;
  createdAt: string;
  machineSerial?: {
    serialNumber: string;
    product: Product;
  };
}

export interface ServiceReportSpareItem {
  srNo: number;
  description: string;
  qty: number;
  unitRate: number;
  amount: number;
  serviceCharges: number;
  total: number;
  coverageType?: 'WARRANTY' | 'NON_WARRANTY' | 'RECOMMENDED';
}

export interface ServiceReportSiteContact {
  srNo: number;
  name: string;
  designation: string;
  phone: string;
}

export interface ServiceReportPersonPresent {
  srNo: number;
  name: string;
  designation: string;
  signature?: string;
}

export interface ServiceReport {
  id: string;
  reportNumber: string; // e.g. AEPL/SV/015 or AEPL/I&C/011
  reportType: 'SERVICE_REPORT' | 'INSTALLATION_COMMISSIONING';
  ticketId?: string;
  contractId?: string;
  warrantyId?: string;
  reportDate: string;
  reportTime?: string;
  customerName: string;
  customerCompany?: string;
  customerLocation?: string;
  poReference?: string;
  poDate?: string;
  productDescription: string;
  productSerialNo?: string;
  make?: string;
  model?: string;
  mfgYear?: string;
  application?: string;
  warrantyStatus?: 'WARRANTY' | 'NON_WARRANTY' | 'AMC' | 'PAID';
  quantity?: string;
  equipmentNameInPo?: string;
  equipmentSerialInPo?: string;
  contactPerson?: string;
  contactPhone?: string;
  complaintDate?: string;
  natureOfComplaint?: string;
  siteContactsJson?: string;
  personsPresentJson?: string;
  technicalDetails?: string;
  installationDetails?: string;
  commissioningDetails?: string;
  documentsHandedOver?: string;
  toolsSparesHandedOver?: string;
  rootCause?: string;
  actionTaken?: string;
  customerRating?: 'EXCELLENT' | 'V_GOOD' | 'GOOD' | 'AVERAGE' | 'POOR';
  customerRemarks?: string;
  serviceEngineerRemarks?: string;
  examinedByRemarks?: string;
  examinedByName?: string;
  examinedByTitle?: string;
  sparesJson?: string;
  totalSparesAmount?: number;
  totalServiceCharges?: number;
  grandTotal?: number;
  serviceEngineerName?: string;
  secondEngineerName?: string;
  status?: 'DRAFT' | 'COMPLETED';
  createdAt?: string;
  updatedAt?: string;
}

export interface ScheduleTask {
  id: string;
  taskNumber: string;
  title: string;
  category: 'SALES_VISIT' | 'AMC_SERVICE_VISIT' | 'BREAKDOWN_SERVICE' | 'CLIENT_MEETING' | 'FOLLOWUP_CALL' | 'INTERNAL_REVIEW';
  department: 'SALES' | 'SERVICE' | 'MANAGEMENT' | 'PRODUCTION';
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  location?: string;
  startDate: string;
  endDate?: string;
  allDay: boolean;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  assignedToName?: string;
  assignedToId?: string;
  notes?: string;
  linkedLeadId?: string;
  linkedAmcId?: string;
  linkedTicketId?: string;
  isSystemGenerated?: boolean;
  createdAt?: string;
}

export interface RfqItem {
  itemCode: string;
  description: string;
  specs?: string;
  quantity: number;
  unit: string;
  targetRate?: number;
  preferredMake?: string;
}

export interface VendorBid {
  vendorId: string;
  vendorName: string;
  vendorEmail?: string;
  vendorPhone?: string;
  unitRate: number;
  totalAmount: number;
  leadTimeDays: number;
  paymentTerms: string;
  deliveryTerms?: string;
  remarks?: string;
  isWinning?: boolean;
  quotedAt?: string;
}

export interface RfqDispatchLog {
  vendorId: string;
  vendorName: string;
  emailSent: boolean;
  emailRecipient?: string;
  whatsAppSent: boolean;
  whatsAppRecipient?: string;
  timestamp: string;
}

export interface VendorRfq {
  id: string;
  rfqNumber: string;
  title: string;
  projectNumber?: string;
  category: 'RAW_MATERIAL' | 'HYDRAULICS' | 'ELECTRICAL' | 'SPARES' | 'FASTENERS' | 'JOBWORK';
  requiredDate?: string;
  submissionDeadline?: string;
  deliveryLocation?: string;
  status: 'DRAFT' | 'DISPATCHED' | 'BIDS_RECEIVED' | 'PO_CONVERTED' | 'CANCELLED';
  itemsJson: string;
  vendorIdsJson: string;
  bidsJson?: string;
  winningVendorId?: string;
  convertedPoId?: string;
  convertedPoNo?: string;
  dispatchedAt?: string;
  dispatchLogsJson?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  parsedItems?: RfqItem[];
  invitedVendors?: VendorMaster[];
  parsedBids?: VendorBid[];
  dispatchLogs?: RfqDispatchLog[];
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorId: string;
  poDate: string;
  deliveryExpectedDate?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  subTotal: number;
  taxAmount: number;
  grandTotal: number;
  status: 'DRAFT' | 'ISSUED' | 'PARTIALLY_RECEIVED' | 'COMPLETED' | 'CANCELLED';
  specialNotes?: string;
  rfqId?: string;
  rfqNumber?: string;
  vendor: VendorMaster;
  items: PurchaseOrderItem[];
}

export interface PurchaseOrderItem {
  id: string;
  purchaseOrderId: string;
  itemCode: string;
  description: string;
  hsnCode?: string;
  quantity: number;
  unit: string;
  unitRate: number;
  taxPercent: number;
  totalAmount: number;
}

export interface GoodsReceiptNote {
  id: string;
  grnNumber: string;
  purchaseOrderId: string;
  vendorId: string;
  receiptDate: string;
  vendorDcNumber?: string;
  vendorInvoiceRef?: string;
  vehicleNumber?: string;
  inspectedBy: string;
  inspectionStatus: 'ACCEPTED' | 'REJECTED' | 'PARTIALLY_ACCEPTED';
  itemsReceived: string;
  remarks?: string;
  purchaseOrder?: PurchaseOrder;
  vendor?: VendorMaster;
}

export interface VendorBill {
  id: string;
  billNumber: string;
  purchaseOrderId?: string;
  vendorId: string;
  vendorBillRef: string;
  billDate: string;
  dueDate?: string;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  matchStatus: string;
  purchaseOrder?: PurchaseOrder;
  vendor?: VendorMaster;
}

export interface QualityInspection {
  id: string;
  certificateNumber: string;
  serialNumberId: string;
  inspectorName: string;
  inspectionDate: string;
  ratedCapacityKg: number;
  proofTestLoadKg: number;
  testLoadPassed: boolean;
  hydraulicPressureBar: number;
  pressureReliefPassed: boolean;
  liftingSpeedMps: number;
  loweringSpeedMps: number;
  emergencyStopPassed: boolean;
  limitSwitchPassed: boolean;
  paintThicknessMicron: number;
  visualFinishPassed: boolean;
  batteryDischargeVolt: number;
  chargerCutoffPassed: boolean;
  overallStatus: string;
  customerPdiCleared: boolean;
  customerWitnessName?: string;
  remarks?: string;
  machineSerial?: {
    serialNumber: string;
    product: Product;
  };
}

export interface FinancialVoucher {
  id: string;
  voucherNumber: string;
  voucherType: 'PAYMENT' | 'RECEIPT' | 'JOURNAL' | 'CONTRA';
  entryDate: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  referenceNumber?: string;
  narration: string;
  createdBy: string;
}

export interface GatePass {
  id: string;
  gatePassNo: string;
  type: 'RETURNABLE' | 'NON_RETURNABLE';
  issueDate: string;
  recipient: string;
  address: string;
  vehicleNo: string;
  driverName: string;
  driverPhone?: string;
  itemsSummary: string;
  purpose: string;
  status: 'ISSUED' | 'RETURNED' | 'CLOSED';
  securitySign?: string;
}

export interface WhatsAppMessage {
  id: string;
  conversationId: string;
  direction: 'INBOUND' | 'OUTBOUND';
  senderType: 'CUSTOMER' | 'AI_BOT' | 'SALES_ENGINEER' | 'SERVICE_ENGINEER' | 'ACCOUNTS_OFFICER' | string;
  body: string;
  aiGenerated: boolean;
  intentDetected?: string;
  extractedSpecsJson?: string;
  createdAt: string;
}

export interface LeadTechnicalRequirement {
  id: string;
  leadId: string;
  fieldKey: string;
  fieldLabel: string;
  fieldValue: string;
  unit?: string;
  confirmationStatus: string;
  isCustomEngineering: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppConversation {
  id: string;
  leadId?: string;
  customerPhone: string;
  customerName?: string;
  channel: string;
  department?: string;
  assignedUserId?: string;
  assignedUserName?: string;
  channelNumber?: string;
  status: 'ACTIVE' | 'HUMAN_TAKEOVER' | 'RESOLVED';
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
  lead?: Lead & {
    requirements?: LeadTechnicalRequirement[];
    quotations?: Quotation[];
  };
  messages?: WhatsAppMessage[];
}

export interface WhatsAppChannel {
  id: string;
  name: string;
  email?: string;
  role: string;
  department: string;
  designation?: string;
  phone?: string;
  whatsappPhone?: string;
  whatsappStatus: string;
  avatar?: string;
  assignedLeadsCount?: number;
  conversationsCount: number;
  isCentral?: boolean;
  signature?: string;
  description?: string;
}

export interface ProjectMaster {
  id: string;
  projectNumber: string;
  customerName: string;
  customerPoRef?: string;
  equipmentName: string;
  partNumber?: string;
  quantity: number;
  poAmount: number;
  deliveryCommittedDate?: string;
  vendorDeliveryDate?: string;
  manufacturingType?: string;
  status: string;
  abgPbgStatus?: string;
  problemRemarks?: string;
  generalRemarks?: string;
  createdAt: string;
}

export interface ProcessRoutingMaster {
  id: string;
  stageCode: string;
  stageName: string;
  department: string;
  workstationName: string;
  standardCycleHours: number;
  qcInspectionPoint: string;
  sequenceOrder: number;
  isActive: boolean;
}

export interface BackupStatus {
  status: string;
  databaseEngine: string;
  databasePath: string;
  databaseSizeMb: string;
  scheduledInterval: string;
  autoSyncRetentionDays: number;
  totalBackupsAvailable: number;
  lastBackupTimestamp: string;
  backupFiles: Array<{ filename: string; sizeKb: number; createdAt: string }>;
  tableCounts: Record<string, number>;
}


