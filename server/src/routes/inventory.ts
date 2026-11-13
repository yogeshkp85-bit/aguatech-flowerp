import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';
import { migrateRawMaterialsAndSparesCatalog } from '../scripts/migrateRawMaterialsAndSpares';

const router = Router();

// Category mapping helper
export const CATEGORY_DEFINITIONS: Record<string, { label: string; prefix: string; type: string }> = {
  RAW_MATERIAL: { label: 'Raw Material (Steel / Sheets / Channels)', prefix: 'AE-0R', type: 'RAW_MATERIAL' },
  HYDRAULICS: { label: 'Hydraulics (Powerpacks / Cylinders / Valves / Hoses)', prefix: 'AE-0H', type: 'RAW_MATERIAL' },
  LASER_PROFILE: { label: 'Laser & Profile Parts (Plates / Mountings)', prefix: 'AE-0L', type: 'SUB_ASSEMBLY' },
  ELECTRICAL: { label: 'Electrical (Panels / Motors / Switches / SMPS)', prefix: 'AE-0E', type: 'RAW_MATERIAL' },
  MACHINING: { label: 'Machined Components (Pins / Bushes / Rollers)', prefix: 'AE-0M', type: 'SUB_ASSEMBLY' },
  STANDARD_PARTS: { label: 'Standard Hardware & Bearings (Bolts / Chains / Circlips)', prefix: 'AE-0S', type: 'RAW_MATERIAL' },
  CONSUMABLES: { label: 'Consumables & Paints (Welding Wire / PU Paint / Wheels)', prefix: 'AE-0C', type: 'CONSUMABLE' },
  WHEELS: { label: 'Wheels & Castors (PU / Nylon / CI / Rubber)', prefix: 'AE-0W', type: 'RAW_MATERIAL' },
  AWP_SPARES: { label: 'AWP Spares (Aerial Work Platform)', prefix: 'AE-S-AWP', type: 'SPARE_PART' },
  STACKER_SPARES: { label: 'Electric Stacker Spares', prefix: 'AE-S-STK', type: 'SPARE_PART' },
  HPT_SPARES: { label: 'Hand Pallet Truck Spares', prefix: 'AE-S-HPT', type: 'SPARE_PART' },
  FORKLIFT_SPARES: { label: 'Forklift Spares', prefix: 'AE-S-FL', type: 'SPARE_PART' },
  SPARES: { label: 'General Equipment Spares', prefix: 'AE-S', type: 'SPARE_PART' },
  SUB_ASSEMBLY: { label: 'Sub-Assemblies & Mast Modules', prefix: 'AE-SUB', type: 'SUB_ASSEMBLY' },
  ASSETS: { label: 'Fixed Assets & Workshop Machinery', prefix: 'AE-FA', type: 'ASSET' }
};

// GET categories with item counts
router.get('/categories', async (_req: Request, res: Response) => {
  try {
    const counts = await prisma.inventoryItem.groupBy({
      by: ['category'],
      _count: { id: true },
      _sum: { currentStock: true }
    });

    const categorySummary = Object.entries(CATEGORY_DEFINITIONS).map(([code, meta]) => {
      const match = counts.find((c: any) => c.category === code);
      return {
        code,
        label: meta.label,
        prefix: meta.prefix,
        type: meta.type,
        itemCount: match ? match._count.id : 0,
        totalStock: match ? (match._sum.currentStock || 0) : 0
      };
    });

    return res.json({ categories: categorySummary });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Run / Re-run ERP Material & Spares Catalog Migration
router.post('/migrate-materials-catalog', async (_req: Request, res: Response) => {
  try {
    const result = await migrateRawMaterialsAndSparesCatalog();
    return res.json(result);
  } catch (err: any) {
    console.error('Catalog migration endpoint error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// GET all inventory items (supports category, search, and limit)
router.get('/items', async (req: Request, res: Response) => {
  try {
    const { category, search, limit } = req.query;
    const where: any = { isActive: true };

    if (category && category !== 'ALL') {
      where.category = String(category);
    }

    if (search) {
      const q = String(search).trim();
      where.OR = [
        { itemCode: { contains: q } },
        { name: { contains: q } },
        { description: { contains: q } },
        { hsnCode: { contains: q } },
        { goodsType: { contains: q } }
      ];
    }

    const items = await prisma.inventoryItem.findMany({
      where,
      orderBy: { itemCode: 'asc' },
      take: limit ? Number(limit) : undefined
    });

    return res.json({ items, total: items.length });
  } catch (err: any) {
    // Self-healing schema fallback
    try {
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "category" TEXT DEFAULT 'RAW_MATERIAL';`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "goodsType" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "description" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "salesUnit" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "purchaseUnit" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "sellingPrice" REAL DEFAULT 0;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "hsnCode" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "gstrUom" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "alias" TEXT;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "isActive" BOOLEAN DEFAULT 1;`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "InventoryItem" ADD COLUMN "createdAt" DATETIME;`);
      await prisma.$executeRawUnsafe(`UPDATE "InventoryItem" SET "createdAt" = CURRENT_TIMESTAMP WHERE "createdAt" IS NULL;`);
      const fallback = await prisma.inventoryItem.findMany({ orderBy: { itemCode: 'asc' } });
      return res.json({ items: fallback, total: fallback.length });
    } catch (e2: any) {
      return res.status(500).json({ error: err.message });
    }
  }
});

// POST create new inventory item
router.post('/items', async (req: Request, res: Response) => {
  try {
    const {
      itemCode,
      name,
      category = 'RAW_MATERIAL',
      type = 'RAW_MATERIAL',
      goodsType,
      description,
      materialGrade,
      warehouseLocation = 'Wagholi Central Stores',
      currentStock = 0,
      allocatedStock = 0,
      unit = 'NOS',
      salesUnit,
      purchaseUnit,
      unitCost = 0,
      sellingPrice = 0,
      reorderLevel = 5,
      hsnCode,
      gstrUom,
      alias,
      preferredVendor
    } = req.body;

    const count = await prisma.inventoryItem.count();
    const finalCode = itemCode || `ITM-${String(count + 1).padStart(4, '0')}`;

    const item = await prisma.inventoryItem.create({
      data: {
        itemCode: finalCode,
        name,
        category,
        type,
        goodsType: goodsType || category,
        description,
        materialGrade,
        warehouseLocation,
        currentStock: Number(currentStock),
        allocatedStock: Number(allocatedStock),
        unit,
        salesUnit: salesUnit || unit,
        purchaseUnit: purchaseUnit || unit,
        unitCost: Number(unitCost),
        sellingPrice: Number(sellingPrice),
        reorderLevel: Number(reorderLevel),
        hsnCode,
        gstrUom: gstrUom || unit,
        alias,
        preferredVendor,
        isActive: true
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
    const {
      name,
      category,
      type,
      goodsType,
      description,
      materialGrade,
      warehouseLocation,
      currentStock,
      allocatedStock,
      unit,
      salesUnit,
      purchaseUnit,
      unitCost,
      sellingPrice,
      reorderLevel,
      hsnCode,
      gstrUom,
      alias,
      preferredVendor,
      isActive
    } = req.body;
    const existing = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Item not found' });

    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: {
        name: name || existing.name,
        category: category || existing.category,
        type: type || existing.type,
        goodsType: goodsType !== undefined ? goodsType : existing.goodsType,
        description: description !== undefined ? description : existing.description,
        materialGrade: materialGrade !== undefined ? materialGrade : existing.materialGrade,
        warehouseLocation: warehouseLocation || existing.warehouseLocation,
        currentStock: currentStock !== undefined ? Number(currentStock) : existing.currentStock,
        allocatedStock: allocatedStock !== undefined ? Number(allocatedStock) : existing.allocatedStock,
        unit: unit || existing.unit,
        salesUnit: salesUnit !== undefined ? salesUnit : existing.salesUnit,
        purchaseUnit: purchaseUnit !== undefined ? purchaseUnit : existing.purchaseUnit,
        unitCost: unitCost !== undefined ? Number(unitCost) : existing.unitCost,
        sellingPrice: sellingPrice !== undefined ? Number(sellingPrice) : existing.sellingPrice,
        reorderLevel: reorderLevel !== undefined ? Number(reorderLevel) : existing.reorderLevel,
        hsnCode: hsnCode !== undefined ? hsnCode : existing.hsnCode,
        gstrUom: gstrUom !== undefined ? gstrUom : existing.gstrUom,
        alias: alias !== undefined ? alias : existing.alias,
        preferredVendor: preferredVendor !== undefined ? preferredVendor : existing.preferredVendor,
        isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive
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
