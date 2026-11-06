import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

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

export default router;
