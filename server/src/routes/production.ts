import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// Stages of manufacturing for industrial equipment
const PRODUCTION_STAGES = [
  'FABRICATION',
  'MACHINING',
  'WELDING',
  'ASSEMBLY',
  'ELECTRICAL',
  'PAINTING',
  'TESTING_QC',
  'COMPLETED'
];

// GET all BOMs
router.get('/boms', async (_req: Request, res: Response) => {
  try {
    const boms = await prisma.billOfMaterials.findMany({
      include: {
        product: true,
        items: true
      }
    });
    return res.json({ boms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all Work Orders
router.get('/work-orders', async (_req: Request, res: Response) => {
  try {
    const workOrders = await prisma.workOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        product: true,
        bom: { include: { items: true } },
        serialNumbers: true
      }
    });
    return res.json({ workOrders, stages: PRODUCTION_STAGES });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create Work Order
router.post('/work-orders', async (req: Request, res: Response) => {
  try {
    const { productId, bomId, quantity = 1, targetDate, supervisor, notes } = req.body;

    const count = await prisma.workOrder.count();
    const workOrderNumber = `WO-2026-${String(count + 1).padStart(3, '0')}`;

    const workOrder = await prisma.workOrder.create({
      data: {
        workOrderNumber,
        productId,
        bomId: bomId || undefined,
        quantity: Number(quantity),
        status: 'IN_PROGRESS',
        currentStage: 'FABRICATION',
        targetDate: targetDate ? new Date(targetDate) : undefined,
        supervisor: supervisor || 'Shop Floor Engineer',
        notes
      },
      include: { product: true, bom: true }
    });

    return res.status(201).json({ workOrder });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST advance manufacturing stage & auto-generate Serial Number on QC pass
router.post('/work-orders/:id/advance-stage', async (req: Request, res: Response) => {
  try {
    const workOrder = await prisma.workOrder.findUnique({
      where: { id: req.params.id },
      include: { product: true }
    });

    if (!workOrder) return res.status(404).json({ error: 'Work Order not found' });

    const currentIndex = PRODUCTION_STAGES.indexOf(workOrder.currentStage);
    const nextIndex = Math.min(currentIndex + 1, PRODUCTION_STAGES.length - 1);
    const nextStage = PRODUCTION_STAGES[nextIndex];

    const isComplete = nextStage === 'COMPLETED';
    const status = isComplete ? 'COMPLETED' : 'IN_PROGRESS';

    const updated = await prisma.workOrder.update({
      where: { id: workOrder.id },
      data: {
        currentStage: nextStage,
        status
      }
    });

    // If reaching TESTING_QC or COMPLETED, generate a unique Machine Serial Number if not already done!
    if ((nextStage === 'TESTING_QC' || nextStage === 'COMPLETED') && workOrder.product) {
      const existingSerial = await prisma.machineSerialNumber.findFirst({
        where: { workOrderId: workOrder.id }
      });

      if (!existingSerial) {
        const serialCount = await prisma.machineSerialNumber.count();
        const prefix = workOrder.product.itemCode.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'MACH';
        const serialNumber = `AG-${prefix}-${new Date().getFullYear()}-${String(serialCount + 1).padStart(4, '0')}`;

        await prisma.machineSerialNumber.create({
          data: {
            serialNumber,
            productId: workOrder.productId,
            workOrderId: workOrder.id,
            status: 'IN_STOCK'
          }
        });
      }
    }

    return res.json({ workOrder: updated, stage: nextStage });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
