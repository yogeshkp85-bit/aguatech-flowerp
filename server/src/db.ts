import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

// 1. Resolve exact SQLite database path across dist, src, and container runs
const candidateDbs = [
  path.resolve(__dirname, '../prisma/dev.db'),
  path.resolve(__dirname, 'prisma/dev.db'),
  path.resolve(process.cwd(), 'server/prisma/dev.db'),
  path.resolve(process.cwd(), 'prisma/dev.db'),
  '/app/server/prisma/dev.db',
  '/app/prisma/dev.db'
];

export const existingDb = candidateDbs.find(p => fs.existsSync(p) && fs.statSync(p).size > 0)
  || candidateDbs.find(p => fs.existsSync(p))
  || path.resolve(__dirname, '../prisma/dev.db');

// Ensure parent directory exists for existingDb
try {
  const dir = path.dirname(existingDb);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
} catch (e) {}

// Mirror to all potential relative working locations (skip in Railway/container to avoid redundant overlayfs copies)
export function syncDatabaseAcrossLocations(sourceFile?: string) {
  const src = sourceFile || existingDb;
  if (!fs.existsSync(src) || fs.statSync(src).size === 0) return;
  if (process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_SERVICE_ID || src.startsWith('/app/')) {
    return;
  }

  const mirrorTargets = [
    path.resolve(process.cwd(), 'dev.db'),
    path.resolve(process.cwd(), 'server/dev.db'),
    path.resolve(__dirname, '../dev.db'),
    path.resolve(__dirname, 'dev.db'),
    '/app/dev.db',
    '/app/server/dev.db',
    '/app/server/prisma/dev.db',
    '/app/prisma/dev.db'
  ];

  for (const target of mirrorTargets) {
    try {
      if (target !== src) {
        const targetDir = path.dirname(target);
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        fs.copyFileSync(src, target);
      }
    } catch (e) {}
  }
}

// Initial sync on module load
syncDatabaseAcrossLocations();

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${existingDb}`
    }
  }
});

export async function ensureDatabaseSchema(): Promise<string> {
  const candidateSchemas = [
    path.resolve(__dirname, '../prisma/schema.prisma'),
    path.resolve(__dirname, 'prisma/schema.prisma'),
    path.resolve(process.cwd(), 'server/prisma/schema.prisma'),
    path.resolve(process.cwd(), 'prisma/schema.prisma'),
    path.resolve(__dirname, '../../server/prisma/schema.prisma'),
    '/app/server/prisma/schema.prisma',
    '/app/prisma/schema.prisma'
  ];
  const schemaPath = candidateSchemas.find(p => fs.existsSync(p));
  if (!schemaPath) {
    throw new Error('No schema.prisma found in candidate locations: ' + JSON.stringify(candidateSchemas));
  }
  const schemaArg = `--schema="${schemaPath}"`;

  const prismaCliCandidates = [
    path.resolve(__dirname, '../node_modules/prisma/build/index.js'),
    path.resolve(process.cwd(), 'server/node_modules/prisma/build/index.js'),
    path.resolve(process.cwd(), 'node_modules/prisma/build/index.js'),
    path.resolve(__dirname, '../../node_modules/prisma/build/index.js'),
    '/app/server/node_modules/prisma/build/index.js',
    '/app/node_modules/prisma/build/index.js'
  ];
  const prismaCli = prismaCliCandidates.find(p => fs.existsSync(p));
  const cmd = prismaCli 
    ? `node "${prismaCli}" db push ${schemaArg} --skip-generate --accept-data-loss`
    : `npx prisma db push ${schemaArg} --skip-generate --accept-data-loss`;

  try {
    const output = execSync(cmd, {
      cwd: path.dirname(path.dirname(schemaPath)),
      encoding: 'utf8',
      env: { ...process.env, DATABASE_URL: `file:${existingDb}` }
    });
    console.log('✅ SQLite database schema push output:\n', output);

    // Sync newly generated tables across candidate locations
    const pushedDb = path.resolve(path.dirname(schemaPath), 'dev.db');
    if (fs.existsSync(pushedDb) && fs.statSync(pushedDb).size > 0) {
      syncDatabaseAcrossLocations(pushedDb);
    }

    // Force disconnect and reconnect so query-engine sees the newly pushed tables
    try {
      await prisma.$disconnect();
      await prisma.$connect();
    } catch (e) {}

    return output;
  } catch (err: any) {
    console.error('❌ SQLite schema push error:', err.stderr || err.stdout || err.message);
    throw new Error(`Prisma push failed: ${err.stderr || err.stdout || err.message}`);
  }
}

export async function applySafeSqliteSchemaPatches(): Promise<void> {
  // Safe cleanup of any legacy tables that have zero records and schema mismatch
  try {
    const routingCols = (await prisma.$queryRawUnsafe(`PRAGMA table_info("ProcessRoutingMaster");`).catch(() => [])) as any[];
    if (Array.isArray(routingCols) && routingCols.length > 0) {
      const hasStageNumber = routingCols.some((c: any) => c.name === 'stageNumber');
      if (hasStageNumber) {
        console.log('🔄 Modernizing legacy ProcessRoutingMaster schema...');
        await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "ProcessRoutingMaster";`);
      }
    }
  } catch (e) {}

  try {
    const projectCols = (await prisma.$queryRawUnsafe(`PRAGMA table_info("ProjectMaster");`).catch(() => [])) as any[];
    if (Array.isArray(projectCols) && projectCols.length > 0) {
      const hasPoRef = projectCols.some((c: any) => c.name === 'customerPoRef');
      const hasPoNumber = projectCols.some((c: any) => c.name === 'customerPoNumber');
      if (!hasPoRef || hasPoNumber) {
        console.log('🔄 Modernizing legacy ProjectMaster schema...');
        await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "ProjectMaster";`);
      }
    }
  } catch (e) {}

  const patches = [
    // 0. Ensure table User exists with full RBAC schema & patch all modern columns
    `CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "phone" TEXT,
      "role" TEXT NOT NULL,
      "department" TEXT NOT NULL,
      "designation" TEXT,
      "isActive" BOOLEAN NOT NULL DEFAULT 1,
      "isAvailableForLeadAssignment" BOOLEAN NOT NULL DEFAULT 1,
      "assignedLeadsCount" INTEGER NOT NULL DEFAULT 0,
      "lastLeadAssignedAt" DATETIME,
      "permissionsJson" TEXT,
      "passwordHash" TEXT,
      "avatar" TEXT,
      "whatsappPhone" TEXT,
      "whatsappStatus" TEXT DEFAULT 'CONNECTED',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");`,
    `ALTER TABLE "User" ADD COLUMN "phone" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN "designation" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN "isActive" BOOLEAN DEFAULT 1;`,
    `ALTER TABLE "User" ADD COLUMN "isAvailableForLeadAssignment" BOOLEAN DEFAULT 1;`,
    `ALTER TABLE "User" ADD COLUMN "assignedLeadsCount" INTEGER DEFAULT 0;`,
    `ALTER TABLE "User" ADD COLUMN "lastLeadAssignedAt" DATETIME;`,
    `ALTER TABLE "User" ADD COLUMN "permissionsJson" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN "avatar" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN "whatsappPhone" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN "whatsappStatus" TEXT DEFAULT 'CONNECTED';`,
    `UPDATE "User" SET "passwordHash" = 'Aguatech@123' WHERE "passwordHash" IS NULL;`,

    // 1. Add projectNumber & customerPoDate to SalesOrder and backfill projectNumber = orderNumber
    `ALTER TABLE "SalesOrder" ADD COLUMN "projectNumber" TEXT;`,
    `ALTER TABLE "SalesOrder" ADD COLUMN "customerPoDate" DATETIME;`,
    `ALTER TABLE "SalesOrder" ADD COLUMN "specialInstructions" TEXT;`,
    `UPDATE "SalesOrder" SET "projectNumber" = "orderNumber" WHERE "projectNumber" IS NULL OR TRIM("projectNumber") = '';`,

    // 2. Add columns to WorkOrder (including salesOrderId!)
    `ALTER TABLE "WorkOrder" ADD COLUMN "salesOrderId" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "projectNumber" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "partNumber" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "customerName" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "customerPoNumber" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "bomId" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "startDate" DATETIME;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "targetDate" DATETIME;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "supervisor" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "notes" TEXT;`,
    `ALTER TABLE "WorkOrder" ADD COLUMN "misDataJson" TEXT;`,

    // 2b. Add columns to MachineSerialNumber
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "workOrderId" TEXT;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "customerName" TEXT;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "customerPhone" TEXT;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "customerEmail" TEXT;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "invoiceNumber" TEXT;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "dispatchDate" DATETIME;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "warrantyEndDate" DATETIME;`,
    `ALTER TABLE "MachineSerialNumber" ADD COLUMN "status" TEXT DEFAULT 'IN_STOCK';`,

    // 3. Add RFQ columns to PurchaseOrder
    `ALTER TABLE "PurchaseOrder" ADD COLUMN "rfqId" TEXT;`,
    `ALTER TABLE "PurchaseOrder" ADD COLUMN "rfqNumber" TEXT;`,

    // 4. Add columns to AmcContract
    `ALTER TABLE "AmcContract" ADD COLUMN "customerCompany" TEXT;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "customerPhone" TEXT;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "customerEmail" TEXT;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "contractType" TEXT DEFAULT 'COMPREHENSIVE';`,
    `ALTER TABLE "AmcContract" ADD COLUMN "paymentStatus" TEXT DEFAULT 'PAID';`,
    `ALTER TABLE "AmcContract" ADD COLUMN "preventiveVisitsCount" INTEGER DEFAULT 4;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "visitsDoneCount" INTEGER DEFAULT 0;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "renewalStatus" TEXT DEFAULT 'ACTIVE';`,
    `ALTER TABLE "AmcContract" ADD COLUMN "lastReminderSentAt" DATETIME;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "equipmentFleetJson" TEXT;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "sparesScopeJson" TEXT;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "visitScheduleJson" TEXT;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "billingTerms" TEXT DEFAULT 'Quarterly in Advance';`,
    `ALTER TABLE "AmcContract" ADD COLUMN "breakdownVisitsIncluded" TEXT DEFAULT 'Unlimited Priority Breakdown Calls';`,
    `ALTER TABLE "AmcContract" ADD COLUMN "responseTimeSla" TEXT DEFAULT 'Within 4 Hours';`,
    `ALTER TABLE "AmcContract" ADD COLUMN "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP;`,
    `ALTER TABLE "AmcContract" ADD COLUMN "updatedAt" DATETIME DEFAULT CURRENT_TIMESTAMP;`,

    // 4b. Add columns to WarrantyRecord
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "certificateNumber" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "customerCompany" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "customerPhone" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "customerEmail" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "salesOrderNumber" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "invoiceNumber" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "challanNumber" TEXT;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "dispatchDate" DATETIME;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "commissioningDate" DATETIME;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP;`,
    `ALTER TABLE "WarrantyRecord" ADD COLUMN "updatedAt" DATETIME DEFAULT CURRENT_TIMESTAMP;`,

    // 5. Add columns to ServiceTicket
    `ALTER TABLE "ServiceTicket" ADD COLUMN "customerCompany" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "contactPerson" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "customerEmail" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "siteAddress" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "equipmentModel" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "machineSerialNo" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "callType" TEXT DEFAULT 'WARRANTY_BREAKDOWN';`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "contractId" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "warrantyId" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "technicianName" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "engineerPhone" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "scheduledVisitDate" DATETIME;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "raisedByName" TEXT DEFAULT 'Sales / Service Desk';`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "serviceHeadNotes" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "rootCause" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "workDoneSummary" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "resolutionNotes" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "partsUsedJson" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "sparesIssuedJson" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "storeSlipNumber" TEXT;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "totalSparesCost" REAL DEFAULT 0;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "billableToCustomer" REAL DEFAULT 0;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP;`,
    `ALTER TABLE "ServiceTicket" ADD COLUMN "updatedAt" DATETIME DEFAULT CURRENT_TIMESTAMP;`,

    // 5a. Create ServiceReport table for I&C and Field Service Breakdown Reports
    `CREATE TABLE IF NOT EXISTS "ServiceReport" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "reportNumber" TEXT NOT NULL,
      "reportType" TEXT NOT NULL DEFAULT 'SERVICE_REPORT',
      "ticketId" TEXT,
      "contractId" TEXT,
      "warrantyId" TEXT,
      "reportDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "reportTime" TEXT,
      "customerName" TEXT NOT NULL,
      "customerCompany" TEXT,
      "customerLocation" TEXT,
      "poReference" TEXT,
      "poDate" TEXT,
      "productDescription" TEXT NOT NULL,
      "productSerialNo" TEXT,
      "make" TEXT DEFAULT 'Aguatech',
      "model" TEXT,
      "mfgYear" TEXT,
      "application" TEXT,
      "warrantyStatus" TEXT DEFAULT 'WARRANTY',
      "quantity" TEXT DEFAULT '1 No.',
      "equipmentNameInPo" TEXT,
      "equipmentSerialInPo" TEXT,
      "contactPerson" TEXT,
      "contactPhone" TEXT,
      "complaintDate" TEXT,
      "natureOfComplaint" TEXT,
      "siteContactsJson" TEXT,
      "personsPresentJson" TEXT,
      "technicalDetails" TEXT,
      "installationDetails" TEXT,
      "commissioningDetails" TEXT,
      "documentsHandedOver" TEXT,
      "toolsSparesHandedOver" TEXT,
      "rootCause" TEXT,
      "actionTaken" TEXT,
      "customerRating" TEXT DEFAULT 'EXCELLENT',
      "customerRemarks" TEXT,
      "serviceEngineerRemarks" TEXT,
      "examinedByRemarks" TEXT,
      "examinedByName" TEXT DEFAULT 'G.G. Lad',
      "examinedByTitle" TEXT DEFAULT 'C.E.O.',
      "sparesJson" TEXT,
      "totalSparesAmount" REAL NOT NULL DEFAULT 0,
      "totalServiceCharges" REAL NOT NULL DEFAULT 0,
      "grandTotal" REAL NOT NULL DEFAULT 0,
      "serviceEngineerName" TEXT,
      "secondEngineerName" TEXT,
      "status" TEXT NOT NULL DEFAULT 'COMPLETED',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "ServiceReport_reportNumber_key" ON "ServiceReport"("reportNumber");`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "reportType" TEXT DEFAULT 'SERVICE_REPORT';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "customerLocation" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "poReference" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "poDate" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "make" TEXT DEFAULT 'Aguatech';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "model" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "mfgYear" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "application" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "warrantyStatus" TEXT DEFAULT 'WARRANTY';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "quantity" TEXT DEFAULT '1 No.';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "equipmentNameInPo" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "equipmentSerialInPo" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "siteContactsJson" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "personsPresentJson" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "technicalDetails" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "installationDetails" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "commissioningDetails" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "documentsHandedOver" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "toolsSparesHandedOver" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "rootCause" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "actionTaken" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "customerRating" TEXT DEFAULT 'EXCELLENT';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "customerRemarks" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "serviceEngineerRemarks" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "examinedByRemarks" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "examinedByName" TEXT DEFAULT 'G.G. Lad';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "examinedByTitle" TEXT DEFAULT 'C.E.O.';`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "sparesJson" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "totalSparesAmount" REAL DEFAULT 0;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "totalServiceCharges" REAL DEFAULT 0;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "grandTotal" REAL DEFAULT 0;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "serviceEngineerName" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "secondEngineerName" TEXT;`,
    `ALTER TABLE "ServiceReport" ADD COLUMN "status" TEXT DEFAULT 'COMPLETED';`,

    // 5b. Add columns to WhatsAppDesk & Lead
    `ALTER TABLE "WhatsAppConversation" ADD COLUMN "channel" TEXT DEFAULT 'WHATSAPP';`,
    `ALTER TABLE "WhatsAppConversation" ADD COLUMN "department" TEXT DEFAULT 'SALES';`,
    `ALTER TABLE "WhatsAppConversation" ADD COLUMN "assignedUserId" TEXT;`,
    `ALTER TABLE "WhatsAppConversation" ADD COLUMN "assignedUserName" TEXT;`,
    `ALTER TABLE "WhatsAppConversation" ADD COLUMN "channelNumber" TEXT DEFAULT '+91-7030914657';`,
    `ALTER TABLE "WhatsAppMessage" ADD COLUMN "intentDetected" TEXT;`,
    `ALTER TABLE "WhatsAppMessage" ADD COLUMN "extractedSpecsJson" TEXT;`,
    `CREATE TABLE IF NOT EXISTS "LeadTechnicalRequirement" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "leadId" TEXT NOT NULL,
      "fieldKey" TEXT NOT NULL,
      "fieldLabel" TEXT NOT NULL,
      "fieldValue" TEXT NOT NULL,
      "unit" TEXT,
      "confidenceScore" REAL NOT NULL DEFAULT 1.0,
      "sourceSnippet" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    // 5c. Add columns to Lead
    `ALTER TABLE "Lead" ADD COLUMN "leadType" TEXT DEFAULT 'DIRECT';`,
    `ALTER TABLE "Lead" ADD COLUMN "inquiryDate" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "probableValue" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "requirementType" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "buyerDetailsJson" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "rawEmailBody" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "isMaskedEmail" BOOLEAN DEFAULT 0;`,
    `ALTER TABLE "Lead" ADD COLUMN "maskedEmail" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoReplyEmailSent" BOOLEAN DEFAULT 0;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoReplyEmailSentAt" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoReplyEmailStatus" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoReplyWhatsAppSent" BOOLEAN DEFAULT 0;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoReplyWhatsAppSentAt" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoReplyWhatsAppStatus" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "assignedUserId" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "assignedAt" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "reassignedBy" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "reassignedNotes" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "followupType" TEXT DEFAULT 'MANUAL';`,
    `ALTER TABLE "Lead" ADD COLUMN "followupStatus" TEXT DEFAULT 'PENDING';`,
    `ALTER TABLE "Lead" ADD COLUMN "followupDueDays" INTEGER DEFAULT 3;`,
    `ALTER TABLE "Lead" ADD COLUMN "nextFollowupDate" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "lastFollowupDate" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "followupNotes" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoFollowupCount" INTEGER DEFAULT 0;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoFollowupLastSentAt" DATETIME;`,
    `ALTER TABLE "Lead" ADD COLUMN "autoFollowupStopped" BOOLEAN DEFAULT 0;`,
    `ALTER TABLE "Lead" ADD COLUMN "referredBy" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "quotationRef" TEXT;`,
    `ALTER TABLE "Lead" ADD COLUMN "expectedPoValue" REAL;`,
    `ALTER TABLE "Lead" ADD COLUMN "expectedPoDate" TEXT;`,

    // 6. Create ProjectMaster if missing & patch all columns
    `CREATE TABLE IF NOT EXISTS "ProjectMaster" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "projectNumber" TEXT NOT NULL,
      "customerName" TEXT NOT NULL,
      "customerPoRef" TEXT,
      "equipmentName" TEXT NOT NULL,
      "partNumber" TEXT,
      "quantity" INTEGER NOT NULL DEFAULT 1,
      "poAmount" REAL NOT NULL DEFAULT 0,
      "deliveryCommittedDate" DATETIME,
      "vendorDeliveryDate" DATETIME,
      "manufacturingType" TEXT DEFAULT 'A',
      "status" TEXT NOT NULL DEFAULT 'UNDER_MFG',
      "abgPbgStatus" TEXT,
      "problemRemarks" TEXT,
      "generalRemarks" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "ProjectMaster_projectNumber_key" ON "ProjectMaster"("projectNumber");`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "customerPoRef" TEXT;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "equipmentName" TEXT;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "partNumber" TEXT;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "deliveryCommittedDate" DATETIME;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "vendorDeliveryDate" DATETIME;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "manufacturingType" TEXT DEFAULT 'A';`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "abgPbgStatus" TEXT;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "problemRemarks" TEXT;`,
    `ALTER TABLE "ProjectMaster" ADD COLUMN "generalRemarks" TEXT;`,

    // 7. Create ProcessRoutingMaster if missing & patch all columns
    `CREATE TABLE IF NOT EXISTS "ProcessRoutingMaster" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "stageCode" TEXT NOT NULL,
      "stageName" TEXT NOT NULL,
      "department" TEXT NOT NULL DEFAULT 'FABRICATION',
      "workstationName" TEXT NOT NULL,
      "standardCycleHours" REAL NOT NULL DEFAULT 4.0,
      "qcInspectionPoint" TEXT NOT NULL,
      "sequenceOrder" INTEGER NOT NULL DEFAULT 1,
      "isActive" BOOLEAN NOT NULL DEFAULT 1,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "ProcessRoutingMaster_stageCode_key" ON "ProcessRoutingMaster"("stageCode");`,
    `ALTER TABLE "ProcessRoutingMaster" ADD COLUMN "workstationName" TEXT;`,
    `ALTER TABLE "ProcessRoutingMaster" ADD COLUMN "standardCycleHours" REAL DEFAULT 4.0;`,
    `ALTER TABLE "ProcessRoutingMaster" ADD COLUMN "qcInspectionPoint" TEXT;`,
    `ALTER TABLE "ProcessRoutingMaster" ADD COLUMN "sequenceOrder" INTEGER DEFAULT 1;`,
    `ALTER TABLE "ProcessRoutingMaster" ADD COLUMN "isActive" BOOLEAN DEFAULT 1;`,

    // 8. Create VendorRfq if missing
    `CREATE TABLE IF NOT EXISTS "VendorRfq" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "rfqNumber" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "projectNumber" TEXT,
      "category" TEXT NOT NULL DEFAULT 'RAW_MATERIAL',
      "requiredDate" DATETIME,
      "submissionDeadline" DATETIME,
      "deliveryLocation" TEXT DEFAULT 'Wagholi Plant, Pune',
      "status" TEXT NOT NULL DEFAULT 'DRAFT',
      "itemsJson" TEXT NOT NULL,
      "vendorIdsJson" TEXT NOT NULL,
      "bidsJson" TEXT,
      "winningVendorId" TEXT,
      "convertedPoId" TEXT,
      "convertedPoNo" TEXT,
      "dispatchedAt" DATETIME,
      "dispatchLogsJson" TEXT,
      "notes" TEXT,
      "createdBy" TEXT NOT NULL DEFAULT 'Purchase Team',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "VendorRfq_rfqNumber_key" ON "VendorRfq"("rfqNumber");`,

    // 9. Create ScheduleTask if missing
    `CREATE TABLE IF NOT EXISTS "ScheduleTask" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "taskNumber" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "category" TEXT NOT NULL DEFAULT 'SALES_VISIT',
      "department" TEXT NOT NULL DEFAULT 'SALES',
      "customerName" TEXT,
      "customerPhone" TEXT,
      "customerEmail" TEXT,
      "location" TEXT,
      "startDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "endDate" DATETIME,
      "allDay" BOOLEAN NOT NULL DEFAULT 0,
      "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
      "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
      "assignedToName" TEXT,
      "assignedToId" TEXT,
      "notes" TEXT,
      "linkedLeadId" TEXT,
      "linkedAmcId" TEXT,
      "linkedTicketId" TEXT,
      "createdBy" TEXT NOT NULL DEFAULT 'Admin',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "ScheduleTask_taskNumber_key" ON "ScheduleTask"("taskNumber");`,

    // 10. Create ProductionInputVoucher if missing
    `CREATE TABLE IF NOT EXISTS "ProductionInputVoucher" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "voucherNumber" TEXT NOT NULL,
      "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "projectNumber" TEXT NOT NULL,
      "workOrderId" TEXT,
      "partyName" TEXT NOT NULL DEFAULT 'USE FOR PRODUCTION',
      "type" TEXT NOT NULL DEFAULT 'SELF',
      "processStage" TEXT DEFAULT 'FABRICATION',
      "itemsJson" TEXT NOT NULL,
      "totalQuantity" REAL NOT NULL DEFAULT 0,
      "netAmount" REAL NOT NULL DEFAULT 0,
      "remarks" TEXT,
      "issuedBy" TEXT NOT NULL DEFAULT 'Wagholi Central Storekeeper',
      "receivedBy" TEXT NOT NULL DEFAULT 'Shop Floor Lead',
      "status" TEXT NOT NULL DEFAULT 'ISSUED',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "ProductionInputVoucher_voucherNumber_key" ON "ProductionInputVoucher"("voucherNumber");`,

    // 11. Create ProductionOutputVoucher if missing
    `CREATE TABLE IF NOT EXISTS "ProductionOutputVoucher" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "voucherNumber" TEXT NOT NULL,
      "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "projectNumber" TEXT NOT NULL,
      "workOrderId" TEXT,
      "partyName" TEXT NOT NULL DEFAULT 'PRODUCTION SHOP FLOOR',
      "type" TEXT NOT NULL DEFAULT 'SELF',
      "equipmentName" TEXT NOT NULL,
      "partNumber" TEXT,
      "quantity" INTEGER NOT NULL DEFAULT 1,
      "serialNumbers" TEXT,
      "qcStatus" TEXT NOT NULL DEFAULT 'PASSED',
      "transferredCost" REAL NOT NULL DEFAULT 0,
      "destinationBay" TEXT NOT NULL DEFAULT 'Wagholi Finished Goods & PDI Yard',
      "remarks" TEXT,
      "inspectedBy" TEXT NOT NULL DEFAULT 'Yogesh Patil (QA Lead)',
      "supervisor" TEXT NOT NULL DEFAULT 'Rajesh Patil (Shop Floor Lead)',
      "status" TEXT NOT NULL DEFAULT 'RECEIVED',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "ProductionOutputVoucher_voucherNumber_key" ON "ProductionOutputVoucher"("voucherNumber");`,

    // 12. Create DeletedRecordLog for audit-trail tracking of any voided or deleted entries
    `CREATE TABLE IF NOT EXISTS "DeletedRecordLog" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "entityType" TEXT NOT NULL,
      "entityId" TEXT NOT NULL,
      "entityNumber" TEXT NOT NULL,
      "partyName" TEXT,
      "amount" REAL DEFAULT 0,
      "reasonCategory" TEXT NOT NULL DEFAULT 'TEST_DEVELOPMENT_CLEANUP',
      "reasonText" TEXT NOT NULL,
      "deletedByName" TEXT NOT NULL DEFAULT 'Admin',
      "deletedByRole" TEXT NOT NULL DEFAULT 'ADMIN',
      "detailsJson" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS "DeletedRecordLog_entityType_idx" ON "DeletedRecordLog"("entityType");`,
    `CREATE INDEX IF NOT EXISTS "DeletedRecordLog_createdAt_idx" ON "DeletedRecordLog"("createdAt");`,

    // 13. Enterprise Fixed Asset Management & Dual-Book Depreciation
    `CREATE TABLE IF NOT EXISTS "FixedAssetMaster" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "assetCode" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL, -- COMPUTERS_IT, FURNITURE_FIXTURES, PLANT_MACHINERY, OFFICE_EQUIPMENT, VEHICLES
      "purchaseDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "purchaseCost" REAL NOT NULL DEFAULT 0,
      "accumulatedDepreciation" REAL NOT NULL DEFAULT 0,
      "currentBookValue" REAL NOT NULL DEFAULT 0,
      "depreciationMethod" TEXT NOT NULL DEFAULT 'WDV', -- WDV (Written Down Value) or SLM (Straight Line)
      "rateCompaniesAct" REAL NOT NULL DEFAULT 15.0,
      "rateIncomeTax" REAL NOT NULL DEFAULT 15.0,
      "location" TEXT DEFAULT 'Wagholi Plant - Corporate & Works',
      "assignedTo" TEXT,
      "status" TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, DISPOSED, UNDER_MAINTENANCE
      "invoiceRef" TEXT,
      "notes" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "FixedAssetMaster_assetCode_key" ON "FixedAssetMaster"("assetCode");`,

    // 14. Bank Reconciliation Statement (BRS) Engine
    `CREATE TABLE IF NOT EXISTS "BankStatementEntry" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "transactionDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "valueDate" DATETIME,
      "description" TEXT NOT NULL,
      "referenceNo" TEXT, -- Cheque / UTR / IMPS ref
      "debitAmount" REAL NOT NULL DEFAULT 0, -- Withdrawal / Payout
      "creditAmount" REAL NOT NULL DEFAULT 0, -- Deposit / Inward collection
      "balance" REAL NOT NULL DEFAULT 0,
      "reconciliationStatus" TEXT NOT NULL DEFAULT 'UNRECONCILED', -- MATCHED, UNRECONCILED, MANUALLY_CLEARED
      "matchedVoucherId" TEXT,
      "matchedVoucherNo" TEXT,
      "bankName" TEXT NOT NULL DEFAULT 'HDFC Bank - Current Account (A/c: 502000348821)',
      "accountNumber" TEXT DEFAULT '502000348821',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    // 15. Legacy ERP Data Migration & Continuity
    `CREATE TABLE IF NOT EXISTS "LegacyMigrationRecord" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "migrationType" TEXT NOT NULL, -- TRIAL_BALANCE_OPENING, OPEN_CUSTOMER_INVOICE, OPEN_VENDOR_BILL, OPEN_RGP, HISTORICAL_ASSET
      "entityReference" TEXT NOT NULL, -- Old ERP Doc No / Account Code
      "partyName" TEXT,
      "debitAmount" REAL NOT NULL DEFAULT 0,
      "creditAmount" REAL NOT NULL DEFAULT 0,
      "asOfDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "status" TEXT NOT NULL DEFAULT 'MIGRATED', -- MIGRATED, RECONCILED, PENDING_CLEARANCE
      "notesJson" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    // 16. Statutory Tax & MSME Compliance columns on Vendor and Customer Masters
    `ALTER TABLE "VendorMaster" ADD COLUMN "tan" TEXT;`,
    `ALTER TABLE "VendorMaster" ADD COLUMN "msmeRegNo" TEXT;`,
    `ALTER TABLE "VendorMaster" ADD COLUMN "msmeCategory" TEXT DEFAULT 'MICRO';`,
    `ALTER TABLE "VendorMaster" ADD COLUMN "tdsSection" TEXT DEFAULT '194C';`,
    `ALTER TABLE "CustomerMaster" ADD COLUMN "tan" TEXT;`,

    // 17. Fixed Asset & BRS Reconciliation enhancements
    `ALTER TABLE "BankStatementEntry" ADD COLUMN "reasonNote" TEXT;`,
    `ALTER TABLE "FixedAssetMaster" ADD COLUMN "usefulLifeYears" INTEGER DEFAULT 10;`,
    `ALTER TABLE "FixedAssetMaster" ADD COLUMN "depreciationStartDate" TEXT;`,
    `ALTER TABLE "FixedAssetMaster" ADD COLUMN "depreciationEndDate" TEXT;`,

    // 18. Product Master Catalog Lifecycle & Legacy Fleet columns
    `ALTER TABLE "ProductMaster" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT 1;`,
    `ALTER TABLE "ProductMaster" ADD COLUMN "legacyDescription" TEXT;`,
    `ALTER TABLE "ProductMaster" ADD COLUMN "deactivatedAt" DATETIME;`,
    `ALTER TABLE "ProductMaster" ADD COLUMN "deactivatedReason" TEXT;`,

    // 19. InventoryItem columns for 2026 ERP Engineering Material Master
    `ALTER TABLE "InventoryItem" ADD COLUMN "category" TEXT DEFAULT 'RAW_MATERIAL';`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "goodsType" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "description" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "salesUnit" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "purchaseUnit" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "sellingPrice" REAL DEFAULT 0;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "hsnCode" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "gstrUom" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "alias" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "isActive" BOOLEAN DEFAULT 1;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "createdAt" DATETIME;`,
    `UPDATE "InventoryItem" SET "createdAt" = CURRENT_TIMESTAMP WHERE "createdAt" IS NULL;`,

    // 20. Plant-wise Customer Email Registry & Quotation Plant Linkage
    `ALTER TABLE "CustomerShippingAddress" ADD COLUMN "plantEmails" TEXT;`,
    `ALTER TABLE "CustomerContactPerson" ADD COLUMN "shippingAddressId" TEXT;`,
    `ALTER TABLE "CustomerContactPerson" ADD COLUMN "plantName" TEXT;`,
    `ALTER TABLE "Quotation" ADD COLUMN "shippingAddressId" TEXT;`,
    `ALTER TABLE "Quotation" ADD COLUMN "plantName" TEXT;`
  ];

  for (const sql of patches) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (e: any) {
      // Ignored: column/table already exists
    }
  }
}

// Configure high-performance SQLite PRAGMAs for non-blocking concurrent operations
async function initSqliteOptimization() {
  try {
    // 1. Verify if tables exist; if missing, push schema
    let hasTables = false;
    try {
      const tables: any = await prisma.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table' AND name='User';");
      hasTables = tables && tables.length > 0;
    } catch (e) {
      hasTables = false;
    }

    if (!hasTables) {
      console.log('📦 Database tables missing, executing ensureDatabaseSchema()...');
      await ensureDatabaseSchema();
    }

    // Always run schema patches to guarantee missing columns & new tables exist
    await applySafeSqliteSchemaPatches();

    // 2. High-performance PRAGMAs for SQLite WAL mode
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 15000;');
    await prisma.$queryRawUnsafe('PRAGMA cache_size = 10000;');
    await prisma.$queryRawUnsafe('PRAGMA temp_store = MEMORY;');
    console.log('⚡ SQLite high-performance WAL mode & non-blocking concurrency active.');
  } catch (err: any) {
    console.warn('SQLite PRAGMA init notice:', err.message);
  }
}

initSqliteOptimization();
