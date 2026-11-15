import { Router, Request, Response } from 'express';
import { DispatchQueueService } from '../services/dispatchQueueService';

const router = Router();

// GET all pending items waiting for external office dispatch relay
router.get('/pending', async (_req: Request, res: Response) => {
  try {
    const items = await DispatchQueueService.getPendingItems();
    return res.json({ ok: true, count: items.length, items });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// POST report delivery result from external office dispatcher
router.post('/report', async (req: Request, res: Response) => {
  try {
    const { queueId, success, messageId, error, type, refId } = req.body;
    if (!queueId) {
      return res.status(400).json({ ok: false, error: 'queueId is required' });
    }
    const result = await DispatchQueueService.reportResult({
      queueId,
      success: Boolean(success),
      messageId,
      error,
      type,
      refId
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
