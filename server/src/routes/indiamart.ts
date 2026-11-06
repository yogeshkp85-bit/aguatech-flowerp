import { Router, Request, Response } from 'express';
import { IndiaMartService } from '../services/indiaMartService';

const router = Router();

// GET current config & status
router.get('/config', (_req: Request, res: Response) => {
  try {
    const config = IndiaMartService.getConfig();
    res.json({
      config: {
        glusrMobile: config.glusrMobile,
        glusrMobileKeyMasked: config.glusrMobileKey ? '••••••••' + config.glusrMobileKey.slice(-4) : 'NOT_SET',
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
    const { glusrMobile, glusrMobileKey, autoOutreach, isActive } = req.body;
    const updated = IndiaMartService.updateConfig({
      ...(glusrMobile && { glusrMobile }),
      ...(glusrMobileKey && { glusrMobileKey }),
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
    const { rangePreset, startTime, endTime, triggerAutoReply } = req.body;
    const result = await IndiaMartService.fetchBuyLeads({
      rangePreset,
      startTime,
      endTime,
      triggerAutoReply
    });
    res.json(result);
  } catch (err: any) {
    console.error('IndiaMART sync error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
