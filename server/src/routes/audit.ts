import { Router, Request, Response } from 'express';
import { AuditService } from '../services/auditService';

const router = Router();

// GET all deleted records
router.get('/deleted-records', async (req: Request, res: Response) => {
  try {
    const { entityType } = req.query;
    const records = await AuditService.getDeletedRecords(entityType as string);
    return res.json({ success: true, records, count: records.length });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Manual audit entry if needed
router.post('/deleted-records', async (req: Request, res: Response) => {
  try {
    const { entityType, entityId, entityNumber, partyName, amount, reasonCategory, reasonText, deletedByName, deletedByRole, details } = req.body;
    if (!entityType || !entityId || !entityNumber || !reasonText) {
      return res.status(400).json({ error: 'entityType, entityId, entityNumber, and reasonText are required.' });
    }

    await AuditService.logDeletion({
      entityType,
      entityId,
      entityNumber,
      partyName,
      amount,
      reasonCategory,
      reasonText,
      deletedByName,
      deletedByRole,
      details
    });

    return res.status(201).json({ success: true, message: 'Deletion audit log saved successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;

