import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { INITIAL_KEYLINE_QUOTATIONS, INITIAL_CUSTOMER_ORDERS, KeylineQuotation, CustomerOrderStatus } from '../data/keylineData';
import fs from 'fs';
import path from 'path';

const router = Router();

// In-memory / dynamic cache initialized with the Keyline Quotations & Historic Customer Orders
let keylineQuotationsList: KeylineQuotation[] = [...INITIAL_KEYLINE_QUOTATIONS];
let customerOrdersList: CustomerOrderStatus[] = [...INITIAL_CUSTOMER_ORDERS];
let excludedQuotations = new Set<string>();

// Dynamic persistent file store to survive restarts and prevent test entries leaking
function getKeylineStorePath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'prisma/keyline_store.json'),
    path.resolve(process.cwd(), 'server/prisma/keyline_store.json'),
    path.resolve(__dirname, '../../prisma/keyline_store.json'),
    path.resolve(__dirname, '../../../prisma/keyline_store.json')
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  const prismaDir = [
    path.resolve(process.cwd(), 'server/prisma'),
    path.resolve(process.cwd(), 'prisma'),
    path.resolve(__dirname, '../../prisma')
  ].find(d => fs.existsSync(d));
  return prismaDir ? path.join(prismaDir, 'keyline_store.json') : candidates[0];
}

const KEYLINE_STORE_FILE = getKeylineStorePath();

function loadKeylineStore() {
  try {
    if (fs.existsSync(KEYLINE_STORE_FILE)) {
      const raw = fs.readFileSync(KEYLINE_STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed.quotations && Array.isArray(parsed.quotations) && parsed.quotations.length > 0) {
        keylineQuotationsList = parsed.quotations;
      }
      if (parsed.orders && Array.isArray(parsed.orders) && parsed.orders.length > 0) {
        customerOrdersList = parsed.orders;
      }
      if (parsed.excludedQuotations && Array.isArray(parsed.excludedQuotations)) {
        excludedQuotations = new Set(parsed.excludedQuotations.map((k: string) => k.toUpperCase().trim()));
      }
    }
  } catch (e) {
    console.error('[Keyline Store] Error reading persistent store:', e);
  }
}

function saveKeylineStore() {
  try {
    const dir = path.dirname(KEYLINE_STORE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      KEYLINE_STORE_FILE,
      JSON.stringify(
        {
          quotations: keylineQuotationsList,
          orders: customerOrdersList,
          excludedQuotations: Array.from(excludedQuotations)
        },
        null,
        2
      ),
      'utf-8'
    );
  } catch (e) {
    console.error('[Keyline Store] Error saving persistent store:', e);
  }
}

// Initialize store from disk if present
loadKeylineStore();

// Strict helper to detect and filter out test/demo entries without blocking legitimate test facilities (e.g. ARAI)
function isTestEntry(data: {
  customerCompany?: string | null;
  customerName?: string | null;
  quotationNumber?: string | null;
  specificationsNotes?: string | null;
  notes?: string | null;
  email?: string | null;
  lead?: any;
}): boolean {
  const testPattern = /\b(test|dummy|demo|sample|fake)\b/i;
  const isRealTestFacility = (str: string) => /test(ing)?\s+(center|bench|facility|station|lab)/i.test(str);

  const isTestStr = (val?: string | null) => {
    if (!val) return false;
    if (isRealTestFacility(val)) return false;
    return testPattern.test(val);
  };

  if (isTestStr(data.customerCompany)) return true;
  if (isTestStr(data.customerName)) return true;
  if (data.quotationNumber && testPattern.test(data.quotationNumber)) return true;
  if (data.email && /test@|@test\./i.test(data.email)) return true;
  if (data.specificationsNotes && /\[TEST\]/i.test(data.specificationsNotes)) return true;

  if (data.lead) {
    if (data.lead.source === 'TEST') return true;
    if (isTestStr(data.lead.companyName)) return true;
    if (isTestStr(data.lead.buyerName)) return true;
    if (data.lead.email && /test@|@test\./i.test(data.lead.email)) return true;
  }

  return false;
}

// GET Executive MIS Sales & Lead Funnel
router.get('/sales-funnel', async (_req: Request, res: Response) => {
  try {
    const leads = await prisma.lead.findMany();
    const quotations = await prisma.quotation.findMany();
    const orders = await prisma.salesOrder.findMany();

    const indiamartCount = leads.filter(l => l.source === 'INDIAMART').length;
    const tradeindiaCount = leads.filter(l => l.source === 'TRADEINDIA').length;
    const directCount = leads.filter(l => l.source !== 'INDIAMART' && l.source !== 'TRADEINDIA').length;

    const totalQuotesValue = quotations.reduce((acc, q) => acc + q.grandTotal, 0);
    const acceptedQuotes = quotations.filter(q => q.status === 'ACCEPTED');
    const acceptedQuotesValue = acceptedQuotes.reduce((acc, q) => acc + q.grandTotal, 0);

    const winRate = quotations.length > 0 ? Math.round((acceptedQuotes.length / quotations.length) * 100) : 0;

    return res.json({
      totalLeads: leads.length,
      indiamartCount,
      tradeindiaCount,
      directCount,
      totalQuotes: quotations.length,
      totalQuotesValue,
      acceptedQuotesCount: acceptedQuotes.length,
      acceptedQuotesValue,
      winRate,
      confirmedOrdersCount: orders.length,
      confirmedOrdersValue: orders.reduce((acc, o) => acc + o.totalAmount, 0)
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Accounts Receivable (Debtors Aging Report)
router.get('/receivables', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.salesOrder.findMany({
      where: { balanceAmount: { gt: 0 } },
      include: { customer: true }
    });

    const now = Date.now();
    let bucket0_30 = 0;
    let bucket31_60 = 0;
    let bucket61_90 = 0;
    let bucketOver90 = 0;

    const debtorsList = orders.map((o) => {
      const daysOld = Math.floor((now - new Date(o.orderDate).getTime()) / (1000 * 86400));
      const bal = o.balanceAmount;

      if (daysOld <= 30) bucket0_30 += bal;
      else if (daysOld <= 60) bucket31_60 += bal;
      else if (daysOld <= 90) bucket61_90 += bal;
      else bucketOver90 += bal;

      return {
        orderNumber: o.orderNumber,
        customerName: o.customerCompany || o.customerName,
        phone: o.customerPhone,
        totalAmount: o.totalAmount,
        advanceReceived: o.advanceReceived,
        balanceAmount: o.balanceAmount,
        daysOld,
        orderDate: o.orderDate
      };
    });

    const totalOutstanding = bucket0_30 + bucket31_60 + bucket61_90 + bucketOver90;

    return res.json({
      totalOutstanding,
      bucket0_30,
      bucket31_60,
      bucket61_90,
      bucketOver90,
      debtorsList
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET AMC & Warranty Renewal Projections
router.get('/amc-forecast', async (_req: Request, res: Response) => {
  try {
    const amcs = await prisma.amcContract.findMany({
      include: { machineSerial: { include: { product: true } } }
    });

    const warranties = await prisma.warrantyRecord.findMany({
      include: { machineSerial: { include: { product: true } } }
    });

    const now = Date.now();
    const day30 = now + 30 * 86400000;
    const day60 = now + 60 * 86400000;
    const day90 = now + 90 * 86400000;

    const amcsDue30 = amcs.filter(a => new Date(a.endDate).getTime() <= day30);
    const amcsDue60 = amcs.filter(a => new Date(a.endDate).getTime() <= day60);
    const amcsDue90 = amcs.filter(a => new Date(a.endDate).getTime() <= day90);

    const projectedCashflow = amcsDue90.reduce((acc, a) => acc + a.contractValue, 0);

    return res.json({
      totalActiveWarranties: warranties.filter(w => w.status === 'ACTIVE').length,
      totalAmcContracts: amcs.length,
      amcsDueIn30Days: amcsDue30.length,
      amcsDueIn60Days: amcsDue60.length,
      amcsDueIn90Days: amcsDue90.length,
      projectedCashflow90Days: projectedCashflow,
      renewalList: amcsDue60.map(a => ({
        contractNumber: a.contractNumber,
        customerName: a.customerName,
        phone: a.customerPhone,
        equipment: a.machineSerial.product.name,
        serialNumber: a.machineSerial.serialNumber,
        expiryDate: a.endDate,
        contractValue: a.contractValue,
        status: a.renewalStatus
      }))
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Product Demand & Regional Customer Portfolio Analytics
router.get('/demand-analytics', async (_req: Request, res: Response) => {
  try {
    const leads = await prisma.lead.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const totalLeads = leads.length;

    // 1. Product Demand Breakdown
    const productCounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {
      'Cranes & Jib Cranes': 0,
      'Scissor Lifts & Work Platforms': 0,
      'Stackers & Pallet Trucks': 0,
      'Goods Lifts & Dock Levelers': 0,
      'Other Material Handling': 0
    };

    // 2. Geographic / Area-wise Demand
    const stateCounts: Record<string, number> = {};
    const cityCounts: Record<string, number> = {};

    // 3. Monthly Demand Timeline
    const monthlyTrend: Record<string, number> = {};

    // 4. Source & Requirement Type
    const sourceCounts: Record<string, number> = {};
    const requirementTypeCounts: Record<string, number> = {};

    for (const lead of leads) {
      // Product
      const prod = lead.productName ? lead.productName.replace(/^["']+|["']+$/g, '').trim() : 'Unspecified Equipment';
      productCounts[prod] = (productCounts[prod] || 0) + 1;

      const lowerProd = prod.toLowerCase();
      if (lowerProd.includes('crane')) {
        categoryCounts['Cranes & Jib Cranes']++;
      } else if (lowerProd.includes('lift') || lowerProd.includes('platform') || lowerProd.includes('scissor')) {
        categoryCounts['Scissor Lifts & Work Platforms']++;
      } else if (lowerProd.includes('stacker') || lowerProd.includes('pallet') || lowerProd.includes('bopt') || lowerProd.includes('forklift')) {
        categoryCounts['Stackers & Pallet Trucks']++;
      } else if (lowerProd.includes('dock') || lowerProd.includes('leveler') || lowerProd.includes('goods lift')) {
        categoryCounts['Goods Lifts & Dock Levelers']++;
      } else {
        categoryCounts['Other Material Handling']++;
      }

      // State & City
      const state = lead.state ? lead.state.trim() : 'Other / Unassigned';
      stateCounts[state] = (stateCounts[state] || 0) + 1;

      const city = lead.city ? lead.city.trim() : 'Other Locations';
      cityCounts[city] = (cityCounts[city] || 0) + 1;

      // Month
      const date = new Date(lead.createdAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyTrend[monthKey] = (monthlyTrend[monthKey] || 0) + 1;

      // Source
      const src = lead.source || 'DIRECT';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;

      // Requirement Type
      const reqType = lead.requirementType || 'Business Use';
      requirementTypeCounts[reqType] = (requirementTypeCounts[reqType] || 0) + 1;
    }

    // Top Products
    const topProducts = Object.entries(productCounts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Top States
    const topStates = Object.entries(stateCounts)
      .map(([state, count]) => ({
        state,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Top Industrial Cities / Clusters
    const topCities = Object.entries(cityCounts)
      .map(([city, count]) => ({
        city,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return res.json({
      totalLeads,
      topProducts,
      categoryCounts,
      topStates,
      topCities,
      monthlyTrend,
      sourceCounts,
      requirementTypeCounts
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Drilldown details for any analytics card/slice
router.get('/drilldown', async (req: Request, res: Response) => {
  try {
    const { type, value, search, stage, source, state: filterState, limit = 200 } = req.query;

    const allLeads = await prisma.lead.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        assignedUser: {
          select: { id: true, name: true, phone: true, email: true, designation: true }
        }
      }
    });

    let filtered = allLeads;

    // Filter by Type
    if (type === 'category' && value) {
      const cat = String(value);
      filtered = filtered.filter((lead) => {
        const lowerProd = (lead.productName || '').toLowerCase();
        if (cat === 'Cranes & Jib Cranes') {
          return lowerProd.includes('crane');
        } else if (cat === 'Scissor Lifts & Work Platforms') {
          return lowerProd.includes('lift') || lowerProd.includes('platform') || lowerProd.includes('scissor');
        } else if (cat === 'Stackers & Pallet Trucks') {
          return lowerProd.includes('stacker') || lowerProd.includes('pallet') || lowerProd.includes('bopt') || lowerProd.includes('forklift');
        } else if (cat === 'Goods Lifts & Dock Levelers') {
          return lowerProd.includes('dock') || lowerProd.includes('leveler') || lowerProd.includes('goods lift');
        } else if (cat === 'Other Material Handling') {
          return !lowerProd.includes('crane') &&
            !lowerProd.includes('lift') &&
            !lowerProd.includes('platform') &&
            !lowerProd.includes('scissor') &&
            !lowerProd.includes('stacker') &&
            !lowerProd.includes('pallet') &&
            !lowerProd.includes('bopt') &&
            !lowerProd.includes('forklift') &&
            !lowerProd.includes('dock') &&
            !lowerProd.includes('leveler') &&
            !lowerProd.includes('goods lift');
        }
        return true;
      });
    } else if (type === 'state' && value) {
      const st = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => {
        const leadState = (l.state || 'Other / Unassigned').trim().toLowerCase();
        if (st.includes('other') || st.includes('unassigned')) {
          return !l.state || leadState.includes('other') || leadState.includes('unassigned');
        }
        return leadState.includes(st);
      });
    } else if (type === 'city' && value) {
      const ct = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => {
        const leadCity = (l.city || 'Other Locations').trim().toLowerCase();
        return leadCity.includes(ct);
      });
    } else if (type === 'product' && value) {
      const prodQ = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => (l.productName || '').toLowerCase().includes(prodQ));
    } else if (type === 'source' && value) {
      const srcQ = String(value).trim().toUpperCase();
      if (srcQ === 'DIRECT') {
        filtered = filtered.filter((l) => l.source !== 'INDIAMART' && l.source !== 'TRADEINDIA');
      } else {
        filtered = filtered.filter((l) => (l.source || '').toUpperCase() === srcQ);
      }
    } else if (type === 'requirement' && value) {
      const reqQ = String(value).trim().toLowerCase();
      filtered = filtered.filter((l) => (l.requirementType || 'Business Use').toLowerCase().includes(reqQ));
    }

    // Additional sub-filters
    if (stage && stage !== 'ALL') {
      filtered = filtered.filter((l) => l.pipelineStage === String(stage));
    }
    if (source && source !== 'ALL') {
      const s = String(source).toUpperCase();
      if (s === 'DIRECT') {
        filtered = filtered.filter((l) => l.source !== 'INDIAMART' && l.source !== 'TRADEINDIA');
      } else {
        filtered = filtered.filter((l) => (l.source || '').toUpperCase() === s);
      }
    }
    if (filterState && filterState !== 'ALL') {
      const st = String(filterState).toLowerCase();
      filtered = filtered.filter((l) => (l.state || '').toLowerCase().includes(st));
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      filtered = filtered.filter((l) =>
        (l.buyerName || '').toLowerCase().includes(q) ||
        (l.companyName || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.productName || '').toLowerCase().includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.state || '').toLowerCase().includes(q)
      );
    }

    const totalCount = filtered.length;

    // Stage counts
    const stageCounts: Record<string, number> = {};
    const sourceCounts: Record<string, number> = {};
    const stateCounts: Record<string, number> = {};

    for (const l of filtered) {
      const stg = l.pipelineStage || 'NEW';
      stageCounts[stg] = (stageCounts[stg] || 0) + 1;

      const src = l.source || 'DIRECT';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;

      const st = l.state || 'Unassigned';
      stateCounts[st] = (stateCounts[st] || 0) + 1;
    }

    const records = filtered.slice(0, Number(limit) || 200);

    return res.json({
      type,
      value,
      totalCount,
      displayedCount: records.length,
      stageCounts,
      sourceCounts,
      stateCounts,
      records
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Keyline Pipeline & Management Review Data (Friday Review Report)
// Automatically merges live database quotations (prisma.quotation) and orders (prisma.salesOrder)
// with imported / baseline Udyog ERP historical proposals while strictly filtering out test/demo entries.
router.get('/keyline', async (_req: Request, res: Response) => {
  try {
    // 1. Fetch live quotations and orders from SQLite database
    const dbQuotations = await prisma.quotation.findMany({
      include: {
        items: true,
        customer: true,
        lead: true
      },
      orderBy: { createdAt: 'desc' }
    });

    const dbOrders = await prisma.salesOrder.findMany({
      include: {
        customer: true,
        quotation: {
          include: { items: true }
        }
      },
      orderBy: { orderDate: 'desc' }
    });

    // 2. Build live merged quotations list
    // Create map of existing keyline quotes by quotNo (normalized)
    const keylineMap = new Map<string, any>();
    keylineQuotationsList.forEach((q, idx) => {
      const key = (q.quotNo || `TEMP-${idx}`).trim().toUpperCase();
      if (excludedQuotations.has(key)) return;
      if (isTestEntry({ customerCompany: q.customerName, quotationNumber: q.quotNo, specificationsNotes: q.remarks })) return;
      keylineMap.set(key, { ...q, source: (q as any).source || 'UDYOG_ERP' });
    });

    // Overlay / integrate live DB quotations (strictly excluding test/demo quotes)
    dbQuotations.forEach((dbQ) => {
      const key = (dbQ.quotationNumber || '').trim().toUpperCase();
      if (!key || excludedQuotations.has(key)) return;
      if (isTestEntry(dbQ)) return;

      // Extract Sales Rep and other notes from specificationsNotes if present
      let salesRep = 'Sales Team';
      let expectedPo = dbQ.subTotal || dbQ.grandTotal;
      let poExpectedBy = 'November End';
      let statusCurrent = dbQ.status === 'APPROVED'
        ? 'Final Price Submitted'
        : (dbQ.status === 'ACCEPTED' ? 'Order Confirmed' : 'Under Discussion');
      let remarks = '';

      if (dbQ.specificationsNotes) {
        try {
          const parsed = JSON.parse(dbQ.specificationsNotes);
          if (parsed && typeof parsed === 'object') {
            if (parsed.salesPerson) salesRep = parsed.salesPerson;
            if (parsed.expectedPoValue) expectedPo = Number(parsed.expectedPoValue) || expectedPo;
            if (parsed.poExpectedBy) poExpectedBy = parsed.poExpectedBy;
            if (parsed.statusCurrent) statusCurrent = parsed.statusCurrent;
            if (parsed.remarks) remarks = parsed.remarks;
          }
        } catch (_) {
          const repMatch = dbQ.specificationsNotes.match(/\[Sales Rep:\s*([^\]]+)\]/i);
          if (repMatch) salesRep = repMatch[1].trim();

          const poMatch = dbQ.specificationsNotes.match(/\[Expected PO:\s*₹?([0-9,]+)\]/i);
          if (poMatch) {
            const parsed = Number(poMatch[1].replace(/,/g, ''));
            if (parsed > 0) expectedPo = parsed;
          }

          const byMatch = dbQ.specificationsNotes.match(/\[PO Expected By:\s*([^\]]+)\]/i);
          if (byMatch) poExpectedBy = byMatch[1].trim();

          const statMatch = dbQ.specificationsNotes.match(/\[Status:\s*([^\]]+)\]/i);
          if (statMatch) statusCurrent = statMatch[1].trim();

          remarks = dbQ.specificationsNotes.replace(/\[[^\]]+\]/g, '').trim();
        }
      }

      if (dbQ.lead?.assignedTo) {
        salesRep = dbQ.lead.assignedTo.replace('Sales Engineering Team', 'AVP').trim();
      }

      const product = dbQ.items && dbQ.items.length > 0
        ? dbQ.items[0].description.split('(')[0].trim()
        : 'Industrial Equipment';
      const qty = dbQ.items && dbQ.items.length > 0
        ? dbQ.items.reduce((s, it) => s + (it.quantity || 1), 0)
        : 1;

      const location = dbQ.customerAddress
        ? dbQ.customerAddress.split(',')[0].trim()
        : (dbQ.customer?.city || 'Pune');
      const state = dbQ.stateCode === 'KA'
        ? 'Karnataka'
        : (dbQ.stateCode === 'GJ' ? 'Gujarat' : 'Maharashtra');

      const liveEntry: any = {
        srNo: 0,
        dbId: dbQ.id,
        salesPerson: salesRep,
        customerName: dbQ.customerCompany || dbQ.customerName,
        location,
        state,
        quotNo: dbQ.quotationNumber,
        quotDate: dbQ.createdAt.toISOString().slice(0, 10),
        product,
        qty,
        rate: dbQ.subTotal / (qty || 1),
        value: dbQ.subTotal,
        expectedPoValue: expectedPo,
        contactPerson: dbQ.customerName,
        contactNo: dbQ.customerPhone || '',
        mailId: dbQ.customerEmail || '',
        statusPrev: 'Prior Review',
        statusCurrent,
        poExpectedBy,
        remarks: remarks || `CPQ Quote created in FlowERP (Grand Total: ₹${dbQ.grandTotal.toLocaleString('en-IN')})`,
        meetingDate: '',
        source: 'LIVE_CPQ',
        liveStatus: dbQ.status
      };

      if (keylineMap.has(key)) {
        const existing = keylineMap.get(key);
        keylineMap.set(key, { ...liveEntry, ...existing, source: 'LIVE_CPQ', dbId: dbQ.id });
      } else {
        keylineMap.set(key, liveEntry);
      }
    });

    // Re-index all quotations
    const mergedQuotations = Array.from(keylineMap.values()).map((q, index) => ({
      ...q,
      srNo: index + 1
    }));

    // 3. Build live merged orders list
    const orderMap = new Map<string, any>();
    customerOrdersList.forEach((o, idx) => {
      const key = (o.poRef || o.projectNo || `ORD-${idx}`).trim().toUpperCase();
      orderMap.set(key, { ...o, source: 'UDYOG_ERP' });
    });

    dbOrders.forEach((dbO: any) => {
      const key = (dbO.orderNumber || dbO.projectNumber || '').trim().toUpperCase();
      if (!key) return;
      if (isTestEntry({ customerCompany: dbO.customerCompany, customerName: dbO.customerName, quotationNumber: dbO.orderNumber })) return;

      const orderItems = dbO.quotation?.items || [];
      const product = orderItems.length > 0
        ? orderItems[0].description.split('(')[0].trim()
        : 'Industrial Equipment';
      const qty = orderItems.length > 0
        ? orderItems.reduce((s: number, it: any) => s + (it.quantity || 1), 0)
        : 1;

      const liveOrder: any = {
        srNo: 0,
        dbId: dbO.id,
        customer: dbO.customerCompany || dbO.customerName,
        poRef: dbO.customerPoRef || dbO.orderNumber,
        projectNo: dbO.projectNumber || undefined,
        poAmount: dbO.totalAmount,
        qty,
        equipment: product,
        deliveryDate: dbO.deliveryTerms || 'As Per Schedule',
        mfg: 'A',
        status: dbO.status === 'COMPLETED' ? 'Completed' : (dbO.status === 'CONFIRMED' ? 'Under MFG' : 'Under Process'),
        remarks: `Live Sales Order in FlowERP. Balance: ₹${dbO.balanceAmount.toLocaleString('en-IN')}`,
        source: 'LIVE_CPQ'
      };

      if (orderMap.has(key)) {
        orderMap.set(key, { ...orderMap.get(key), ...liveOrder, source: 'LIVE_CPQ' });
      } else {
        orderMap.set(key, liveOrder);
      }
    });

    const mergedOrders = Array.from(orderMap.values()).map((o, index) => ({
      ...o,
      srNo: index + 1
    }));

    const totalQuotationsValue = mergedQuotations.reduce((acc, q) => acc + (Number(q.value) || 0), 0);
    const expectedPoValue = mergedQuotations.reduce((acc, q) => acc + (Number(q.expectedPoValue) || 0), 0);
    const totalOrdersValue = mergedOrders.reduce((acc, o) => acc + (Number(o.poAmount) || 0), 0);

    return res.json({
      success: true,
      summary: {
        totalQuotationsValue,
        expectedPoValue,
        totalOrdersValue,
        quotationsCount: mergedQuotations.length,
        ordersCount: mergedOrders.length,
        asOnDate: '06-11-2026',
        liveDbQuotationsCount: mergedQuotations.filter(q => q.source === 'LIVE_CPQ').length,
        liveDbOrdersCount: mergedOrders.filter(o => o.source === 'LIVE_CPQ').length
      },
      quotations: mergedQuotations,
      orders: mergedOrders
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Add New Keyline Opportunity (Quick add or link from Live FlowERP CPQ)
router.post('/keyline/opportunity', async (req: Request, res: Response) => {
  try {
    const {
      salesPerson,
      customerName,
      location,
      state,
      product,
      qty,
      rate,
      value,
      expectedPoValue,
      contactPerson,
      contactNo,
      mailId,
      statusCurrent,
      poExpectedBy,
      remarks,
      quotationNumber
    } = req.body;

    if (!customerName || !product) {
      return res.status(400).json({ error: 'Customer Name and Product are required.' });
    }

    const calculatedValue = Number(value) || (Number(qty || 1) * Number(rate || 0));
    const targetExpectedPo = Number(expectedPoValue) || calculatedValue;
    const quotNo = quotationNumber?.trim() || `Q-AEPL-26-${String(keylineQuotationsList.length + 101).padStart(3, '0')}`;

    // If matching DB quotation exists, synchronize specificationsNotes back into prisma.quotation (match both slash and hyphen)
    const altQuotNo = quotNo.includes('/') ? quotNo.replace(/\//g, '-') : quotNo.replace(/-/g, '/');
    const dbQ = await prisma.quotation.findFirst({
      where: {
        OR: [
          { quotationNumber: { equals: quotNo } },
          { quotationNumber: { equals: altQuotNo } }
        ]
      }
    });

    if (dbQ) {
      const rep = salesPerson || 'AVP';
      const poDate = poExpectedBy || 'November End';
      const stat = statusCurrent || 'Under Discussion';
      const cleanRem = remarks || '';

      const newSpecNotes = `[Sales Rep: ${rep}] [Expected PO: ₹${Number(targetExpectedPo).toLocaleString('en-IN')}] [PO Expected By: ${poDate}] [Status: ${stat}] ${cleanRem}`;

      await prisma.quotation.update({
        where: { id: dbQ.id },
        data: { specificationsNotes: newSpecNotes }
      });
    }

    const newOpportunity: KeylineQuotation = {
      srNo: keylineQuotationsList.length + 1,
      salesPerson: salesPerson || 'AVP',
      customerName,
      location: location || 'Pune',
      state: state || 'Maharashtra',
      quotNo,
      quotDate: new Date().toISOString().slice(0, 10),
      product,
      qty: Number(qty) || 1,
      rate: Number(rate) || (calculatedValue / (Number(qty) || 1)),
      value: calculatedValue,
      expectedPoValue: targetExpectedPo,
      contactPerson: contactPerson || customerName,
      contactNo: contactNo || '',
      mailId: mailId || '',
      statusPrev: 'New Opportunity',
      statusCurrent: statusCurrent || 'Under Discussion',
      poExpectedBy: poExpectedBy || 'November End',
      remarks: remarks || 'Added to Executive Keyline Review',
      meetingDate: ''
    };

    // Remove from excluded list if re-added
    excludedQuotations.delete(quotNo.trim().toUpperCase());

    const existingIdx = keylineQuotationsList.findIndex(
      q => q.quotNo.trim().toUpperCase() === quotNo.trim().toUpperCase()
    );
    if (existingIdx >= 0) {
      keylineQuotationsList[existingIdx] = newOpportunity;
    } else {
      keylineQuotationsList.unshift(newOpportunity);
    }

    saveKeylineStore();

    return res.status(201).json({
      success: true,
      message: 'New Opportunity added successfully to Friday Review pipeline.',
      opportunity: newOpportunity
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT Update Keyline Opportunity (Live Friday Meeting status, dates, rep & expected PO updates)
router.put('/keyline/opportunity/:quotNo', async (req: Request, res: Response) => {
  try {
    const quotNoParam = decodeURIComponent(req.params.quotNo).trim().toUpperCase();
    const altQuotNoParam = quotNoParam.includes('/') ? quotNoParam.replace(/\//g, '-') : quotNoParam.replace(/-/g, '/');
    const { statusCurrent, poExpectedBy, remarks, expectedPoValue, salesPerson } = req.body;

    let item = keylineQuotationsList.find(q => {
      const qUpper = q.quotNo.trim().toUpperCase();
      return qUpper === quotNoParam || qUpper === altQuotNoParam;
    });

    const dbQ = await prisma.quotation.findFirst({
      where: {
        OR: [
          { quotationNumber: { equals: req.params.quotNo } },
          { quotationNumber: { equals: quotNoParam } },
          { quotationNumber: { equals: altQuotNoParam } }
        ]
      },
      include: { items: true, customer: true, lead: true }
    });

    if (!item && !dbQ) {
      return res.status(404).json({ error: `Quotation ${req.params.quotNo} not found.` });
    }

    if (item) {
      if (statusCurrent !== undefined) {
        item.statusPrev = item.statusCurrent;
        item.statusCurrent = statusCurrent;
      }
      if (poExpectedBy !== undefined) item.poExpectedBy = poExpectedBy;
      if (remarks !== undefined) item.remarks = remarks;
      if (expectedPoValue !== undefined) item.expectedPoValue = Number(expectedPoValue);
      if (salesPerson !== undefined) item.salesPerson = salesPerson;
    }

    // Persist changes directly back into prisma.quotation if live quote
    if (dbQ) {
      const rep = salesPerson || (item ? item.salesPerson : 'Sales Team');
      const poVal = expectedPoValue !== undefined ? Number(expectedPoValue) : (item ? item.expectedPoValue : dbQ.subTotal);
      const poDate = poExpectedBy || (item ? item.poExpectedBy : 'November End');
      const stat = statusCurrent || (item ? item.statusCurrent : 'Under Discussion');
      const cleanRem = remarks !== undefined ? remarks : (item ? item.remarks : '');

      const newSpecNotes = `[Sales Rep: ${rep}] [Expected PO: ₹${Number(poVal).toLocaleString('en-IN')}] [PO Expected By: ${poDate}] [Status: ${stat}] ${cleanRem}`;

      await prisma.quotation.update({
        where: { id: dbQ.id },
        data: { specificationsNotes: newSpecNotes }
      });

      if (!item) {
        item = {
          srNo: keylineQuotationsList.length + 1,
          salesPerson: rep,
          customerName: dbQ.customerCompany || dbQ.customerName,
          location: dbQ.customerAddress?.split(',')[0].trim() || 'Pune',
          state: 'Maharashtra',
          quotNo: dbQ.quotationNumber,
          quotDate: dbQ.createdAt.toISOString().slice(0, 10),
          product: dbQ.items?.[0]?.description?.split('(')[0]?.trim() || 'Industrial Equipment',
          qty: dbQ.items?.reduce((s, it) => s + (it.quantity || 1), 0) || 1,
          rate: dbQ.subTotal / (dbQ.items?.reduce((s, it) => s + (it.quantity || 1), 0) || 1),
          value: dbQ.subTotal,
          expectedPoValue: Number(poVal),
          contactPerson: dbQ.customerName,
          contactNo: dbQ.customerPhone || '',
          mailId: dbQ.customerEmail || '',
          statusPrev: stat,
          statusCurrent: stat,
          poExpectedBy: poDate,
          remarks: cleanRem,
          meetingDate: ''
        };
        keylineQuotationsList.push(item);
      }
    }

    saveKeylineStore();

    return res.json({
      success: true,
      message: 'Opportunity updated successfully and saved permanently.',
      opportunity: item
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Exclude/Remove Opportunity from Friday Review Keyline List
router.delete('/keyline/opportunity/:quotNo', async (req: Request, res: Response) => {
  try {
    const quotNoParam = decodeURIComponent(req.params.quotNo).trim().toUpperCase();

    // Mark as excluded permanently so it never reappears
    excludedQuotations.add(quotNoParam);

    // Remove from in-memory list
    keylineQuotationsList = keylineQuotationsList.filter(
      q => q.quotNo.trim().toUpperCase() !== quotNoParam
    );

    saveKeylineStore();

    return res.json({
      success: true,
      message: `Quotation ${req.params.quotNo} safely excluded from Keyline review list.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Reset Keyline Pipeline to Official Udyog ERP Baseline
router.post('/keyline/reset-baseline', async (_req: Request, res: Response) => {
  try {
    keylineQuotationsList = [...INITIAL_KEYLINE_QUOTATIONS];
    customerOrdersList = [...INITIAL_CUSTOMER_ORDERS];
    excludedQuotations.clear();
    saveKeylineStore();
    return res.json({
      success: true,
      message: 'Pipeline reset to authentic Udyog ERP baseline (40 Key Proposals, 15 Active Orders).',
      quotationsCount: keylineQuotationsList.length,
      ordersCount: customerOrdersList.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper to parse CSV lines handling quotes and commas
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' || char === "'") {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

// POST Import or Update Keyline CSV Data (Direct Excel Upload & Sync)
router.post('/keyline/import-csv', async (req: Request, res: Response) => {
  try {
    const { csvText, type } = req.body; // type: 'QUOTATIONS' | 'ORDERS'
    if (!csvText) {
      return res.status(400).json({ error: 'CSV text content is required' });
    }

    const lines = csvText.split('\n').map((l: string) => l.trim()).filter(Boolean);
    let importedCount = 0;

    if (type === 'ORDERS') {
      let headerIdx = 0;
      for (let i = 0; i < Math.min(8, lines.length); i++) {
        const l = lines[i].toLowerCase();
        if (l.includes('customer') || l.includes('p.o.') || l.includes('equipment')) {
          headerIdx = i;
          break;
        }
      }

      const newOrders: CustomerOrderStatus[] = [];
      for (let i = headerIdx + 1; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes('total') || lines[i].startsWith(',,,,,,')) continue;
        const parts = parseCsvLine(lines[i]);
        if (parts.length >= 4 && (parts[1] || parts[0])) {
          const cust = parts[1] || parts[0];
          newOrders.push({
            srNo: newOrders.length + 1,
            customer: cust,
            poRef: parts[2] || 'PO-VERBAL',
            projectNo: parts[3] || undefined,
            poAmount: Number(parts[4]?.replace(/[^0-9.]/g, '')) || 0,
            qty: Number(parts[5]?.replace(/[^0-9.]/g, '')) || 1,
            equipment: parts[6] || 'MHE Equipment',
            deliveryDate: parts[7] || undefined,
            mfg: parts[8] || 'A',
            status: parts[11] || parts[9] || 'Under Process',
            remarks: parts[13] || parts[10] || ''
          });
          importedCount++;
        }
      }
      if (newOrders.length > 0) {
        customerOrdersList = newOrders;
      }
    } else {
      // Find header row dynamically
      let headerIdx = 0;
      for (let i = 0; i < Math.min(8, lines.length); i++) {
        const l = lines[i].toLowerCase();
        if (l.includes('customer name') || l.includes('sales person') || l.includes('quot. no')) {
          headerIdx = i;
          break;
        }
      }

      const newQuotes: KeylineQuotation[] = [];
      let lastSalesPerson = 'AVP';
      let lastCustomer = '';
      let lastLoc = 'Pune';
      let lastState = 'Maharashtra';

      for (let i = headerIdx + 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.toLowerCase().includes('total') || line.startsWith(',,,,,,')) continue;

        const parts = parseCsvLine(line);
        // Find if line has content
        if (parts.length < 5) continue;

        const rawSales = parts[1]?.trim() || '';
        const rawCust = parts[2]?.trim() || '';
        const rawProd = parts[7]?.trim() || parts[6]?.trim() || '';

        if (!rawCust && !rawProd) continue;

        const salesPerson = rawSales || lastSalesPerson;
        const customerName = rawCust || lastCustomer;
        const location = parts[3]?.trim() || lastLoc;
        const state = parts[4]?.trim() || lastState;

        if (rawSales) lastSalesPerson = rawSales;
        if (rawCust) lastCustomer = rawCust;
        if (parts[3]?.trim()) lastLoc = parts[3].trim();
        if (parts[4]?.trim()) lastState = parts[4].trim();

        const quotNo = parts[5]?.trim() || `Q-AEPL-26-${newQuotes.length + 101}`;
        const quotDate = parts[6]?.trim() || new Date().toISOString().slice(0, 10);
        const product = rawProd || 'Industrial Machinery';
        const qty = Number(parts[8]?.replace(/[^0-9.]/g, '')) || 1;
        const rate = Number(parts[9]?.replace(/[^0-9.]/g, '')) || 0;
        const value = Number(parts[10]?.replace(/[^0-9.]/g, '')) || (qty * rate);
        const expectedPoValue = Number(parts[11]?.replace(/[^0-9.]/g, '')) || value;
        const contactPerson = parts[12]?.trim() || customerName;
        const contactNo = parts[13]?.trim() || '';
        const mailId = parts[14]?.trim() || '';
        const statusPrev = parts[15]?.trim() || '';
        const statusCurrent = parts[16]?.trim() || parts[15]?.trim() || 'Under Discussion';
        const poExpectedBy = parts[17]?.trim() || 'November End';
        const remarks = parts[18]?.trim() || '';
        const meetingDate = parts[19]?.trim() || '';

        newQuotes.push({
          srNo: newQuotes.length + 1,
          salesPerson,
          customerName,
          location,
          state,
          quotNo,
          quotDate,
          product,
          qty,
          rate: rate > 0 ? rate : (value / qty),
          value,
          expectedPoValue,
          contactPerson,
          contactNo,
          mailId,
          statusPrev,
          statusCurrent,
          poExpectedBy,
          remarks,
          meetingDate
        });
        importedCount++;
      }
      if (newQuotes.length > 0) {
        keylineQuotationsList = newQuotes;
      }
    }

    saveKeylineStore();

    return res.json({
      success: true,
      importedCount,
      type: type || 'QUOTATIONS',
      totalActive: type === 'ORDERS' ? customerOrdersList.length : keylineQuotationsList.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
