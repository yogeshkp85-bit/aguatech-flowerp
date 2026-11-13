import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';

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

// PUT /items/:id
router.put('/items/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, type, materialGrade, warehouseLocation, currentStock, allocatedStock, unit, unitCost, reorderLevel, preferredVendor } = req.body;
    const existing = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Item not found' });

    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: {
        name: name || existing.name,
        type: type || existing.type,
        materialGrade: materialGrade !== undefined ? materialGrade : existing.materialGrade,
        warehouseLocation: warehouseLocation || existing.warehouseLocation,
        currentStock: currentStock !== undefined ? Number(currentStock) : existing.currentStock,
        allocatedStock: allocatedStock !== undefined ? Number(allocatedStock) : existing.allocatedStock,
        unit: unit || existing.unit,
        unitCost: unitCost !== undefined ? Number(unitCost) : existing.unitCost,
        reorderLevel: reorderLevel !== undefined ? Number(reorderLevel) : existing.reorderLevel,
        preferredVendor: preferredVendor !== undefined ? preferredVendor : existing.preferredVendor
      }
    });
    return res.json({ success: true, item: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /items/:id
router.delete('/items/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Store Manager' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const item = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!item) return res.status(404).json({ error: 'Item not found' });

    await AuditService.logDeletion({
      entityType: 'INVENTORY_ITEM',
      entityId: id,
      entityNumber: item.itemCode,
      partyName: item.name,
      amount: item.unitCost * item.currentStock,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'INVENTORY',
      details: item
    });

    await prisma.inventoryItem.delete({ where: { id } });
    return res.json({ success: true, message: `Inventory Item ${item.itemCode} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /serials/:id
router.put('/serials/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { serialNumber, customerName, customerPhone, customerEmail, invoiceNumber, status } = req.body;
    const existing = await prisma.machineSerialNumber.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Serial not found' });

    const updated = await prisma.machineSerialNumber.update({
      where: { id },
      data: {
        serialNumber: serialNumber || existing.serialNumber,
        customerName: customerName !== undefined ? customerName : existing.customerName,
        customerPhone: customerPhone !== undefined ? customerPhone : existing.customerPhone,
        customerEmail: customerEmail !== undefined ? customerEmail : existing.customerEmail,
        invoiceNumber: invoiceNumber !== undefined ? invoiceNumber : existing.invoiceNumber,
        status: status || existing.status
      }
    });
    return res.json({ success: true, serial: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /serials/:id
router.delete('/serials/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Store Manager' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const serial = await prisma.machineSerialNumber.findUnique({ where: { id } });
    if (!serial) return res.status(404).json({ error: 'Serial not found' });

    // Delete linked warranty record if any
    await prisma.warrantyRecord.deleteMany({ where: { serialNumberId: id } }).catch(() => {});

    await AuditService.logDeletion({
      entityType: 'MACHINE_SERIAL',
      entityId: id,
      entityNumber: serial.serialNumber,
      partyName: serial.customerName || 'Stock',
      amount: 0,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'INVENTORY',
      details: serial
    });

    await prisma.machineSerialNumber.delete({ where: { id } });
    return res.json({ success: true, message: `Serial ${serial.serialNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
