import { Router, Request, Response } from 'express';
import { DingliSyncService } from '../services/dingliSyncService';
import { DingliFollowupService } from '../services/dingliFollowupService';
import { generateDingliReportPdf } from '../services/dingliPdfService';
import { DingliStatusCategory } from '../data/dingliData';

const router = Router();

// GET Dingli AWP Pipeline (summary, quotations, mailbox connection status)
router.get('/pipeline', async (_req: Request, res: Response) => {
  try {
    const payload = await DingliSyncService.getPipelinePayload();
    return res.json(payload);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Verify & Save aguatechengg@gmail.com App Password and trigger initial fetch
router.post('/mailbox/config', async (req: Request, res: Response) => {
  try {
    const { email, appPassword, sinceDate, enabled } = req.body || {};
    const result = await DingliSyncService.verifyAndSaveMailbox({
      email,
      appPassword,
      sinceDate,
      enabled
    });
    return res.json({
      success: true,
      message: `Connected ${result.mailbox.email} cleanly over IMAP!`,
      ...result
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// POST Trigger manual sync (and optional PDF re-scan) of aguatechengg@gmail.com since cutoff date
router.post('/mailbox/sync', async (req: Request, res: Response) => {
  try {
    const sinceDate = req.body?.sinceDate ? String(req.body.sinceDate).trim() : undefined;
    const forceRescan = Boolean(req.body?.forceRescan);
    const syncResult = await DingliSyncService.syncDingliMailbox({ sinceDate, forceRescan });
    const payload = await DingliSyncService.getPipelinePayload();
    return res.json({
      success: true,
      syncResult,
      ...payload
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT Update a Dingli Opportunity (manual rep assignment, status/category, expected PO, remarks)
router.put('/opportunity', async (req: Request, res: Response) => {
  try {
    const updated = await DingliSyncService.updateOpportunity(req.body || {});
    return res.json({
      success: true,
      opportunity: updated,
      message: `Updated Dingli quote ${updated.quotNo}.`
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// POST Add manual Dingli Quotation
router.post('/opportunity', async (req: Request, res: Response) => {
  try {
    const created = await DingliSyncService.addOpportunity(req.body || {});
    return res.status(201).json({
      success: true,
      opportunity: created
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// GET Formatted Dingli Report PDF filtered by tab/category and salesperson
router.get('/pdf', async (req: Request, res: Response) => {
  try {
    const data = await DingliSyncService.getPipelinePayload();
    const rawCat = String(req.query.category || 'ACTIVE').toUpperCase();
    const category: DingliStatusCategory =
      rawCat === 'HOLD' ? 'HOLD' : rawCat === 'CLOSED' ? 'CLOSED' : rawCat === 'ORDER' ? 'ORDER' : 'ACTIVE';
    const salesRep = String(req.query.salesRep || 'ALL').trim();
    const search = String(req.query.search || '').trim();
    const onlyUnassigned = String(req.query.onlyUnassigned || '').toLowerCase() === 'true';

    const items = (data.quotations || []).filter(q => {
      if (q.statusCategory !== category) return false;
      if (onlyUnassigned && (q.salesPerson || '').trim().toLowerCase() !== 'unassigned') return false;
      if (salesRep && salesRep !== 'ALL' && !(q.salesPerson || '').toLowerCase().includes(salesRep.toLowerCase())) {
        return false;
      }
      if (search) {
        const s = search.toLowerCase();
        const hay = [
          q.customerName,
          q.quotNo,
          q.modelNumber,
          q.product,
          q.contactPerson,
          q.place,
          q.remarks,
          ...(q.lineItems || []).map(it => `${it.product} ${it.modelNumber}`)
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });

    const d = new Date();
    const todayStr = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    const pdfBuffer = await generateDingliReportPdf({
      category,
      salesRep,
      search,
      onlyUnassigned,
      items,
      updatedDateLabel: todayStr
    });

    const repSlug = (onlyUnassigned ? 'Unassigned' : salesRep === 'ALL' ? 'All_Reps' : salesRep.replace(/[^a-zA-Z0-9]+/g, '_')).replace(/^_+|_+$/g, '');
    const filename = `Aguatech_Dingli_${category}_${repSlug}_${todayStr}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// DINGLI MARKETING FOLLOW-UP ENGINE (marketing@aguatech.in)
// ==========================================
router.get('/followup/config', async (_req: Request, res: Response) => {
  try {
    const data = await DingliFollowupService.getEligibleStats();
    return res.json({ success: true, ...data });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.put('/followup/config', async (req: Request, res: Response) => {
  try {
    const config = await DingliFollowupService.saveConfig(req.body || {});
    return res.json({ success: true, config });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.post('/followup/preview', async (req: Request, res: Response) => {
  try {
    const { id, quotNo, templateType, customSubject, customNote } = req.body || {};
    const config = await DingliFollowupService.getConfig();
    const pipeline = await DingliSyncService.loadPipeline();
    const quote = pipeline.find(r => (id && r.id === id) || (quotNo && r.quotNo === quotNo)) || pipeline[0];
    if (!quote) {
      return res.status(404).json({ error: 'No Dingli quotation found to preview.' });
    }
    const rendered = DingliFollowupService.renderEmail(quote, { templateType, customSubject, customNote });
    const threadLoop = DingliFollowupService.resolveThreadAndLoop(quote, {
      configCc: config.ccAddress,
      includeOriginalLoop: config.includeOriginalLoop !== false
    });
    return res.json({
      success: true,
      quotNo: quote.quotNo,
      customerName: quote.customerName,
      recommendedTo: threadLoop.toAddress,
      recommendedCc: threadLoop.ccHeader,
      loopCcList: threadLoop.ccList,
      hasThreadLink: threadLoop.hasThreadLink,
      inReplyTo: threadLoop.inReplyTo || null,
      ...rendered
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.post('/followup/send-one', async (req: Request, res: Response) => {
  try {
    const result = await DingliFollowupService.sendSingleFollowup(req.body || {});
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.post('/followup/run-batch', async (req: Request, res: Response) => {
  try {
    const { maxCount, templateType } = req.body || {};
    const result = await DingliFollowupService.runBatchFollowup({
      maxCount: maxCount ? Number(maxCount) : undefined,
      templateType,
      triggerSource: 'MANUAL'
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;

