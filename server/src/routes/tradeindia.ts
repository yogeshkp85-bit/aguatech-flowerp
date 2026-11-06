import { Router, Request, Response } from 'express';
import { TradeIndiaService } from '../services/tradeIndiaService';

const router = Router();

// GET current config & status
router.get('/config', (_req: Request, res: Response) => {
  try {
    const config = TradeIndiaService.getConfig();
    res.json({
      config: {
        userId: config.userId,
        profileId: config.profileId,
        apiKeyMasked: config.apiKey ? '••••••••' + config.apiKey.slice(-4) : 'NOT_SET',
        autoOutreach: config.autoOutreach,
        isActive: config.isActive
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST update config
router.post('/config', (req: Request, res: Response) => {
  try {
    const { userId, profileId, apiKey, autoOutreach, isActive } = req.body;
    const updated = TradeIndiaService.updateConfig({
      ...(userId && { userId }),
      ...(profileId && { profileId }),
      ...(apiKey && { apiKey }),
      ...(autoOutreach !== undefined && { autoOutreach }),
      ...(isActive !== undefined && { isActive })
    });
    res.json({ success: true, config: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST trigger live / backdated sync
router.post('/sync', async (req: Request, res: Response) => {
  try {
    const { rangePreset, fromDate, toDate, triggerAutoReply } = req.body;
    const result = await TradeIndiaService.fetchBuyLeads({
      rangePreset,
      fromDate,
      toDate,
      triggerAutoReply
    });
    res.json(result);
  } catch (err: any) {
    console.error('TradeIndia sync error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST CSV bulk import
router.post('/import-csv', async (req: Request, res: Response) => {
  try {
    const { csvContent, triggerAutoReply } = req.body;
    if (!csvContent) {
      return res.status(400).json({ error: 'csvContent is required' });
    }
    const result = await TradeIndiaService.importCsv(csvContent, triggerAutoReply);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
