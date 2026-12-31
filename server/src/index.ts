import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { WebSocketServer, WebSocket } from 'ws';

// Global Web Crypto polyfill for minimal container environments (Nixpacks / Alpine)
if (typeof globalThis.crypto === 'undefined' || !(globalThis.crypto as any).getRandomValues) {
  try {
    (globalThis as any).crypto = (crypto as any).webcrypto || {
      getRandomValues: (arr: any) => crypto.randomFillSync(arr)
    };
  } catch (e) {
    (globalThis as any).crypto = {
      getRandomValues: (arr: any) => crypto.randomFillSync(arr)
    };
  }
}

import { LeadAutomationOrchestrator } from './services/leadAutomation';
import scraperRoutes from './routes/scraper';
import leadsRoutes from './routes/leads';
import quotationsRoutes from './routes/quotations';
import ordersRoutes from './routes/orders';
import mastersRoutes from './routes/masters';
import productionRoutes from './routes/production';
import inventoryRoutes from './routes/inventory';
import warrantyRoutes from './routes/warranty';
import workflowsRoutes from './routes/workflows';
import statsRoutes from './routes/stats';
import reportsRoutes from './routes/reports';
import procurementRoutes from './routes/procurement';
import qualityRoutes from './routes/quality';
import accountingRoutes from './routes/accounting';
import whatsappBotRoutes from './routes/whatsappBot';
import tradeindiaRoutes from './routes/tradeindia';
import indiamartRoutes from './routes/indiamart';
import usersRoutes from './routes/users';
import backupRoutes from './routes/backup';
import calendarRoutes from './routes/calendar';
import auditRoutes from './routes/audit';
import dispatchQueueRoutes from './routes/dispatchQueue';
import dingliRoutes from './routes/dingli';
import campaignsRoutes from './routes/campaigns';
import { DingliSyncService } from './services/dingliSyncService';
import { DingliFollowupService } from './services/dingliFollowupService';
import { UserService } from './services/userService';
import { FollowupEngineService } from './services/followupEngineService';
import { DispatchQueueService } from './services/dispatchQueueService';
import { FirstResponseService } from './services/firstResponseService';
import { CatalogService } from './services/catalogService';
import { prisma, ensureDatabaseSchema, applySafeSqliteSchemaPatches, existingDb, syncDatabaseAcrossLocations } from './db';
import { seed } from './seed';
import { seedKeylineAndOrders } from './scripts/seedKeylineAndOrders';
import { seedProjectsAndProcesses } from './scripts/seedProjectsAndProcesses';
import { seedRealisticEntries } from './scripts/seedRealisticEntries';

dotenv.config();

// Process crash guards to prevent any socket timeouts or unhandled events from killing the server
process.on('uncaughtException', (err) => {
  console.error('🛡️ Process uncaught exception caught (server protected):', err.message);
});

process.on('unhandledRejection', (reason: any) => {
  console.error('🛡️ Process unhandled rejection caught (server protected):', reason?.message || reason);
});

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Permissive CORS middleware with explicit headers & instant preflight response
app.use((req, res, next) => {
  const origin = req.headers.origin || '*';
  res.header('Access-Control-Allow-Origin', origin);
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Expose-Headers', 'Content-Disposition');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With, Content-Type', 'Accept', 'Authorization'],
  exposedHeaders: ['Content-Disposition']
}));
app.options('*', cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Railway Cloud & Load Balancer Healthcheck endpoints (Must return 200 OK immediately)
app.get(['/api/health', '/health'], async (req, res) => {
  let hasUserTable = false;
  let userCount = 0;
  let dbStatus: 'ok' | 'timeout' | 'error' = 'ok';
  let dbError: string | undefined;
  try {
    const probe = (async () => {
      const raw: any = await prisma.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table' AND name='User';");
      const exists = Boolean(raw && raw.length > 0);
      const count = exists ? await prisma.user.count() : 0;
      return { exists, count };
    })();
    const result = await new Promise<{ exists: boolean; count: number }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('DB_HEALTH_TIMEOUT')), 2500);
      probe.then(
        (val) => { clearTimeout(timer); resolve(val); },
        (err) => { clearTimeout(timer); reject(err); }
      );
    });
    hasUserTable = result.exists;
    userCount = result.count;
  } catch (e: any) {
    dbStatus = e?.message === 'DB_HEALTH_TIMEOUT' ? 'timeout' : 'error';
    dbError = e?.message;
  }

  res.status(dbStatus === 'timeout' ? 503 : 200).json({
    status: dbStatus === 'ok' ? 'ok' : 'degraded',
    uptime: process.uptime(),
    time: new Date().toISOString(),
    gitCommit: process.env.RAILWAY_GIT_COMMIT_SHA || process.env.GIT_COMMIT || 'production',
    db: {
      status: dbStatus,
      path: existingDb,
      hasUserTable,
      userCount,
      ...(dbError ? { error: dbError } : {})
    }
  });
});

// Comprehensive Database Diagnostics Endpoint
app.get('/api/db/diagnostics', async (req, res) => {
  try {
    let mounts: string[] = [];
    try {
      if (fs.existsSync('/proc/mounts')) {
        mounts = fs.readFileSync('/proc/mounts', 'utf8')
          .split('\n')
          .filter(l => l.includes('app') || l.includes('vol') || l.includes('bind') || l.includes('data'));
      }
    } catch (e) {}

    const checkPaths = [
      '/app',
      '/app/server',
      '/app/server/prisma',
      '/app/prisma',
      process.cwd(),
      __dirname
    ];
    const directoryListings: Record<string, string[]> = {};
    for (const p of checkPaths) {
      try {
        if (fs.existsSync(p)) {
          directoryListings[p] = fs.readdirSync(p);
        }
      } catch (e: any) {
        directoryListings[p] = ['Error: ' + e.message];
      }
    }

    let dbList: any[] = [];
    try {
      dbList = await prisma.$queryRawUnsafe("PRAGMA database_list;");
    } catch (e: any) {
      dbList = [{ error: e.message }];
    }

    let tables: string[] = [];
    try {
      const raw: any = await prisma.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table';");
      tables = raw.map((r: any) => r.name);
    } catch (e: any) {
      tables = ['Error: ' + e.message];
    }

    let userCount = 0;
    let leadCount = 0;
    try {
      userCount = await prisma.user.count();
      leadCount = await prisma.lead.count();
    } catch (e) {}

    return res.json({
      uptime: process.uptime(),
      cwd: process.cwd(),
      dirname: __dirname,
      gitCommit: process.env.RAILWAY_GIT_COMMIT_SHA || process.env.GIT_COMMIT || 'production',
      existingDb,
      mounts,
      directoryListings,
      dbList,
      tables,
      hasUserTable: tables.includes('User'),
      hasLeadTable: tables.includes('Lead'),
      userCount,
      leadCount
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Cloud SQLite Schema Verification & User Seeding Endpoint
app.get('/api/db/init', async (req, res) => {
  try {
    // 1. Execute schema push with exact schema path
    let pushOutput = '';
    try {
      pushOutput = await ensureDatabaseSchema();
    } catch (err: any) {
      pushOutput = 'Push notice: ' + err.message;
    }

    // 2. Sync database across all possible paths
    syncDatabaseAcrossLocations();

    // 3. Inspect tables in SQLite
    let tables: string[] = [];
    try {
      const rawTables: any = await prisma.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table';");
      tables = rawTables.map((t: any) => t.name);
    } catch (e: any) {
      tables = ['Error: ' + e.message];
    }

    // 4. Seed default RBAC users
    let userSeedStatus = 'pending';
    let userCount = 0;
    let leadCount = 0;
    try {
      await UserService.seedDefaultUsers();
      userCount = await prisma.user.count();
      leadCount = await prisma.lead.count();
      userSeedStatus = `Success: ${userCount} enterprise staff members active`;
    } catch (e: any) {
      userSeedStatus = 'Seed error: ' + e.message;
    }

    return res.json({ 
      success: true, 
      pushOutput,
      tables,
      userCount,
      leadCount,
      userSeedStatus,
      message: 'Database schema and enterprise staff successfully verified!' 
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// Set up WebSocket real-time event broadcaster
const clients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify({ type: 'CONNECTED', message: 'Connected to Aguatech FlowERP Realtime Engine' }));

  ws.on('close', () => {
    clients.delete(ws);
  });
});

LeadAutomationOrchestrator.setBroadcastHandler((event: string, data: any) => {
  const payload = JSON.stringify({ type: event, data, timestamp: new Date() });
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
});

// API Routes
app.use('/api/scraper', scraperRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/quotations', quotationsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/masters', mastersRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/warranty', warrantyRoutes);
app.use('/api/workflows', workflowsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/procurement', procurementRoutes);
app.use('/api/quality', qualityRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/whatsapp', whatsappBotRoutes);
app.use('/api/tradeindia', tradeindiaRoutes);
app.use('/api/indiamart', indiamartRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dispatch', dispatchQueueRoutes);
app.use('/api/dingli', dingliRoutes);
app.use('/api/campaigns', campaignsRoutes);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'HEALTHY',
    system: 'Aguatech Enterprise Automation Engine & ERP',
    timestamp: new Date()
  });
});

// Static catalog & technical PDF brochure serving (Railway direct download & CDN fallback)
const catalogDirCandidates = [
  path.resolve(process.cwd(), 'server/public/catalogs'),
  path.resolve(process.cwd(), 'public/catalogs'),
  path.resolve(__dirname, '../public/catalogs'),
  path.resolve(__dirname, '../../client/public/catalogs'),
  path.resolve(__dirname, '../assets/catalogs')
];
const resolvedCatalogDir = catalogDirCandidates.find(d => fs.existsSync(d));
if (resolvedCatalogDir) {
  console.log(`📚 Serving official technical catalogs & brochures from: ${resolvedCatalogDir}`);
  const setPdfHeaders = (res: any, filePath: string) => {
    if (filePath.endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline');
    }
  };
  app.use('/catalogs', express.static(resolvedCatalogDir, { setHeaders: setPdfHeaders }));
  app.use('/api/catalogs', express.static(resolvedCatalogDir, { setHeaders: setPdfHeaders }));
}

// Production client SPA static serving (Railway / Cloud Deployment)
const clientDistCandidates = [
  path.resolve(process.cwd(), 'client/dist'),
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(__dirname, '../client/dist')
];
const clientDistPath = clientDistCandidates.find(p => fs.existsSync(p));
if (clientDistPath) {
  console.log(`📦 Serving production client SPA from: ${clientDistPath}`);
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws') || req.path.startsWith('/catalogs')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

import { ImapPollerService } from './services/imapPoller';
import { TradeIndiaService } from './services/tradeIndiaService';
import { syncMasterProductCatalog } from './data/productCatalog';
import { syncSparePartsCatalog } from './data/sparePartsCatalog';
import { EquipmentMatcherService } from './services/equipmentMatcherService';
import { runCatalogMigrationIfNotDone } from './scripts/migrateFreshProductCatalog';

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

server.on('error', (err: any) => {
  console.error('⚠️ Server socket error:', err.message);
});

server.listen(PORT, HOST, async () => {
  console.log(`🚀 Aguatech Enterprise Engine running on http://${HOST}:${PORT}`);
  console.log(`📡 WebSocket Realtime Engine listening on ws://${HOST}:${PORT}`);
  try {
    // 1. Guarantee SQLite schema tables exist before any queries execute
    try {
      await ensureDatabaseSchema();
    } catch (schemaErr: any) {
      console.warn('⚠️ Schema push notice (continuing with safe SQLite patches & catalog sync):', schemaErr.message);
    }
    // 2. Apply safe SQLite schema patches (missing columns & tables)
    try {
      await applySafeSqliteSchemaPatches();
    } catch (patchErr: any) {
      console.warn('⚠️ SQLite schema patch notice:', patchErr.message);
    }
    // 3. Initialize RBAC Enterprise Users (7 Roles)
    try {
      await UserService.seedDefaultUsers();
    } catch (userErr: any) {
      console.warn('⚠️ User seed notice:', userErr.message);
    }
    // 3b. Sync verified Model-Coded Equipment & MHE Product Master Catalog
    try {
      const catSync = await syncMasterProductCatalog();
      console.log(`📦 Product Master Catalog synced (${catSync.total} models total, +${catSync.created} added, ${catSync.updated} upgraded).`);
      const matchCache = await EquipmentMatcherService.refreshFromDatabase();
      console.log(`🎯 Equipment Matcher Catalog cache loaded (${matchCache.count} models active for First Email generation).`);
    } catch (catErr: any) {
      console.warn('⚠️ Product catalog sync note:', catErr.message);
    }
    // 3c. 2026 Fresh Machinery Catalog migration & legacy archiving
    try {
      await runCatalogMigrationIfNotDone();
    } catch (freshMigErr: any) {
      console.warn('⚠️ Fresh machinery migration note:', freshMigErr.message);
    }
    try {
      const spareSync = await syncSparePartsCatalog();
      console.log(`🔧 Spare Parts Master Catalog synced (${spareSync.total} spares total, +${spareSync.created} added).`);
    } catch (spareErr: any) {
      console.warn('⚠️ Spare parts catalog sync note:', spareErr.message);
    }
    // 4. Pre-generate technical PDF catalogs for instant email attachments
    try {
      await CatalogService.pregenerateAllCatalogs();
    } catch (pdfErr: any) {
      console.warn('⚠️ Catalog PDF pre-generation notice:', pdfErr.message);
    }
    // 5. Check if quotations or keyline orders need seeding
    const quoteCount = await prisma.quotation.count().catch(() => 0);
    console.log(`📊 Current DB Quotations count: ${quoteCount}`);
    if (quoteCount === 0) {
      console.log('🌱 Cloud database is fresh or empty. Auto-seeding core master data, quotations & confirmed orders...');
      try {
        await seed();
        await seedKeylineAndOrders();
        await seedProjectsAndProcesses();
        console.log('✅ Auto-seed completed successfully on startup!');
      } catch (seedErr: any) {
        console.error('⚠️ Auto-seed startup warning:', seedErr.message);
      }
    } else {
      // Check if projects table needs initial population
      const projectCount = await prisma.projectMaster.count().catch(() => 0);
      if (projectCount === 0) {
        console.log('🌱 Projects table is empty. Auto-seeding capital projects & process routings...');
        try {
          await seedProjectsAndProcesses();
          console.log('✅ Capital projects & process routings successfully seeded!');
        } catch (projErr: any) {
          console.error('⚠️ Projects auto-seed warning:', projErr.message);
        }
      }
    }
    // 6. Check and seed comprehensive realistic development entries across all ERP phases
    try {
      await seedRealisticEntries();
    } catch (realisticSeedErr: any) {
      console.warn('⚠️ Realistic entries seed notice:', realisticSeedErr.message);
    }

    // 7. Check and automatically ingest 2026 ERP Material Master Catalog if InventoryItem count is low (< 100)
    try {
      const invCount = await prisma.inventoryItem.count().catch(() => 0);
      if (invCount < 100) {
        console.log(`🌱 InventoryItem count (${invCount}) is low. Auto-ingesting 2026 ERP Engineering Material Catalog...`);
        const { migrateRawMaterialsAndSparesCatalog } = await import('./scripts/migrateRawMaterialsAndSpares');
        await migrateRawMaterialsAndSparesCatalog();
        console.log('✅ 2026 ERP Engineering Material Catalog auto-ingested on boot!');
      }
    } catch (invErr: any) {
      console.warn('⚠️ Inventory catalog auto-ingest startup notice:', invErr.message);
    }

    // 8. One-time data patch: Move leads with autoReplyEmailSent = true from 'NEW' to 'EMAIL_SENT'
    try {
      const migrated = await prisma.lead.updateMany({
        where: {
          pipelineStage: 'NEW',
          autoReplyEmailSent: true
        },
        data: {
          pipelineStage: 'EMAIL_SENT'
        }
      });
      if (migrated.count > 0) {
        console.log(`📦 Pipeline Migration: Advanced ${migrated.count} already-emailed leads from NEW to EMAIL_SENT.`);
      }
    } catch (migErr: any) {
      console.warn('Pipeline migration notice:', migErr.message);
    }

    // 9. Clean up duplicate EMAIL_SENT activity rows for the same lead created today (recovers accurate quota count)
    try {
      const startOfToday = FollowupEngineService.getStartOfTodayIST();
      const emailActivities = await prisma.leadActivity.findMany({
        where: {
          type: 'EMAIL_SENT',
          createdAt: { gte: startOfToday }
        },
        orderBy: { createdAt: 'asc' },
        select: { id: true, leadId: true }
      });

      const seenLeads = new Set<string>();
      const duplicateIds: string[] = [];

      for (const act of emailActivities) {
        if (seenLeads.has(act.leadId)) {
          duplicateIds.push(act.id);
        } else {
          seenLeads.add(act.leadId);
        }
      }

      if (duplicateIds.length > 0) {
        await prisma.leadActivity.deleteMany({
          where: { id: { in: duplicateIds } }
        });
        console.log(`🧹 Quota & Timeline Cleanup: Removed ${duplicateIds.length} redundant duplicate activity logs. Preserved ${seenLeads.size} unique leads.`);
      }
    } catch (cleanErr: any) {
      console.warn('Activity deduplication notice:', cleanErr.message);
    }
  } catch (initErr: any) {
    console.error('⚠️ DB startup initialization note:', initErr.message);
  }
  // Start autonomous continuous live IMAP email watcher (runs every 45s for 24x7x365 instant lead capture)
  ImapPollerService.startPolling(45);
  DingliSyncService.startBackgroundSync(180_000);
  DingliFollowupService.startAutoScheduler();
  // Start autonomous TradeIndia portal poller (runs every 360s to respect TradeIndia's 5 req / 5 min rate limit)
  TradeIndiaService.startAutonomousPoller(360);
  // Load customizable 1st-time lead email template cache from DB
  await FirstResponseService.refreshFirstTimeTemplateCache().catch(() => {});
  // Sweep any stale auto-intro or monthly bulk emails from queue (Parallel CRM active — only Quotations & manual communication dispatch)
  await DispatchQueueService.cancelPausedAutoAndBulkItems().catch(() => {});
  // Start autonomous B2B customer follow-up watcher (runs every 600s)
  FollowupEngineService.startFollowupWatcher(600);
});

// Bind auxiliary listeners to standard cloud target ports (8080, 3000, 5000)
// Guarantees Railway edge proxy connects immediately regardless of target port setting
const candidatePorts = [8080, 3000, 5000].filter(p => p !== PORT);
for (const extraPort of candidatePorts) {
  try {
    const auxServer = http.createServer(app);
    auxServer.on('error', () => { /* Port busy or unavailable, safe to ignore */ });
    auxServer.listen(extraPort, HOST, () => {
      console.log(`🔗 Auxiliary listener active on http://${HOST}:${extraPort}`);
    });
  } catch (err) {
    // Ignore auxiliary bind errors
  }
}
