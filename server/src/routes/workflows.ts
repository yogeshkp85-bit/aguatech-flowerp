import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// GET all workflows
router.get('/', async (_req: Request, res: Response) => {
  try {
    const workflows = await prisma.workflowRule.findMany({
      orderBy: { updatedAt: 'desc' }
    });
    return res.json({ workflows });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST save / update workflow
router.post('/', async (req: Request, res: Response) => {
  try {
    const { id, name, triggerType, isActive = true, nodes, edges, config } = req.body;

    let workflow;
    if (id) {
      workflow = await prisma.workflowRule.update({
        where: { id },
        data: {
          name,
          triggerType,
          isActive,
          nodesJson: JSON.stringify(nodes || []),
          edgesJson: JSON.stringify(edges || []),
          configJson: JSON.stringify(config || {})
        }
      });
    } else {
      workflow = await prisma.workflowRule.create({
        data: {
          name: name || 'IndiaMART Instant Auto-Reply Pipeline',
          triggerType: triggerType || 'NEW_EMAIL_INDIAMART',
          isActive,
          nodesJson: JSON.stringify(nodes || []),
          edgesJson: JSON.stringify(edges || []),
          configJson: JSON.stringify(config || {})
        }
      });
    }

    return res.status(201).json({ workflow });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
