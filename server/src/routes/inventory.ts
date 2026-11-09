import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// GET all inventory items
router.get('/items', async (_req: Request, res: Response) => {
  try {
    const items = await prisma.inventoryItem.findMany({
      orderBy: { name: 'asc' }
    });
    return res.json({ items });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create new inventory item
router.post('/items', async (req: Request, res: Response) => {
  try {
    const {
      itemCode,
      name,
      type = 'RAW_MATERIAL',
      materialGrade,
      warehouseLocation = 'Wagholi Plant - Bay A',
      currentStock = 0,
      allocatedStock = 0,
      unit = 'Nos',
      unitCost = 0,
      reorderLevel = 5,
      preferredVendor
    } = req.body;

    const count = await prisma.inventoryItem.count();
    const finalCode = itemCode || `ITM-${String(count + 1).padStart(4, '0')}`;

    const item = await prisma.inventoryItem.create({
      data: {
        itemCode: finalCode,
        name,
        type,
        materialGrade,
        warehouseLocation,
        currentStock: Number(currentStock),
        allocatedStock: Number(allocatedStock),
        unit,
        unitCost: Number(unitCost),
        reorderLevel: Number(reorderLevel),
        preferredVendor
      }
    });

    return res.status(201).json({ item });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all machine serial numbers (Assets/Machines)
router.get('/serials', async (_req: Request, res: Response) => {
  try {
    const serials = await prisma.machineSerialNumber.findMany({
      orderBy: { manufactureDate: 'desc' },
      include: {
        product: true,
        warranty: true,
        amcs: true,
        tickets: true
      }
    });
    return res.json({ serials });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST register machine dispatch and link customer
router.post('/serials/:id/dispatch', async (req: Request, res: Response) => {
  try {
    const { customerName, customerPhone, customerEmail, invoiceNumber } = req.body;
    const now = new Date();
    const oneYearLater = new Date(now);
    oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);

    const serial = await prisma.machineSerialNumber.update({
      where: { id: req.params.id },
      data: {
        customerName,
        customerPhone,
        customerEmail,
        invoiceNumber,
        dispatchDate: now,
        warrantyEndDate: oneYearLater,
        status: 'UNDER_WARRANTY'
      },
      include: { product: true }
    });

    // Auto-create Warranty Record
    await prisma.warrantyRecord.create({
      data: {
        serialNumberId: serial.id,
        customerName,
        customerPhone,
        customerEmail,
        startDate: now,
        endDate: oneYearLater,
        status: 'ACTIVE',
        terms: '12 Months Comprehensive Factory Warranty'
      }
    });

    return res.json({ serial });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
