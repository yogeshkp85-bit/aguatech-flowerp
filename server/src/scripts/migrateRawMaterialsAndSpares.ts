import fs from 'fs';
import path from 'path';
import { prisma, syncDatabaseAcrossLocations } from '../db';

export interface RawMaterialSpareItem {
  itemCode: string;
  name: string;
  category: string;
  categoryLabel: string;
  type: string;
  goodsType: string;
  description: string;
  currentStock: number;
  allocatedStock: number;
  unit: string;
  salesUnit: string;
  purchaseUnit: string;
  unitCost: number;
  sellingPrice: number;
  reorderLevel: number;
  hsnCode: string;
  gstrUom: string;
  alias: string | null;
  warehouseLocation: string;
  isActive: boolean;
}

export async function migrateRawMaterialsAndSparesCatalog(): Promise<{
  success: boolean;
  totalCatalogItems: number;
  inventoryCreated: number;
  inventoryUpdated: number;
  sparesUpserted: number;
  categoryCounts: Record<string, number>;
  message: string;
}> {
  console.log('🚀 Starting 2026 ERP Engineering Material & Spares Catalog Ingestion...');

  const candidateJsonPaths = [
    path.resolve(__dirname, '../data/raw_materials_and_spares_2026.json'),
    path.resolve(__dirname, '../../src/data/raw_materials_and_spares_2026.json'),
    path.resolve(__dirname, 'data/raw_materials_and_spares_2026.json'),
    path.resolve(process.cwd(), 'server/src/data/raw_materials_and_spares_2026.json'),
    path.resolve(process.cwd(), 'src/data/raw_materials_and_spares_2026.json'),
    path.resolve(process.cwd(), 'server/dist/data/raw_materials_and_spares_2026.json'),
    path.resolve(process.cwd(), 'dist/data/raw_materials_and_spares_2026.json'),
    '/app/server/dist/data/raw_materials_and_spares_2026.json',
    '/app/dist/data/raw_materials_and_spares_2026.json',
    '/app/server/src/data/raw_materials_and_spares_2026.json'
  ];

  let rawDataJson: string | null = null;
  let resolvedPath: string | null = null;

  for (const p of candidateJsonPaths) {
    if (fs.existsSync(p)) {
      resolvedPath = p;
      rawDataJson = fs.readFileSync(p, 'utf8');
      break;
    }
  }

  if (!rawDataJson || !resolvedPath) {
    throw new Error(`raw_materials_and_spares_2026.json not found in any candidate path: ${JSON.stringify(candidateJsonPaths)}`);
  }

  console.log(`📁 Loaded data from: ${resolvedPath}`);
  const items: RawMaterialSpareItem[] = JSON.parse(rawDataJson);
  console.log(`📦 Found ${items.length} items to ingest.`);

  // Self-healing SQLite schema patch to guarantee new columns exist
  const safeColumns = [
    `ALTER TABLE "InventoryItem" ADD COLUMN "category" TEXT DEFAULT 'RAW_MATERIAL';`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "goodsType" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "description" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "salesUnit" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "purchaseUnit" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "sellingPrice" REAL DEFAULT 0;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "hsnCode" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "gstrUom" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "alias" TEXT;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "isActive" BOOLEAN DEFAULT 1;`,
    `ALTER TABLE "InventoryItem" ADD COLUMN "createdAt" DATETIME;`,
    `UPDATE "InventoryItem" SET "createdAt" = CURRENT_TIMESTAMP WHERE "createdAt" IS NULL;`
  ];
  for (const sql of safeColumns) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (e) {}
  }

  let createdCount = 0;
  let updatedCount = 0;
  let sparesUpserted = 0;
  const categoryCounts: Record<string, number> = {};

  // Batch process with transactions or sequentially for reliable SQLite commits
  const batchSize = 50;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);

    await prisma.$transaction(async (tx) => {
      for (const item of batch) {
        categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;

        const existing = await tx.inventoryItem.findUnique({
          where: { itemCode: item.itemCode }
        });

        if (existing) {
          await tx.inventoryItem.update({
            where: { itemCode: item.itemCode },
            data: {
              name: item.name,
              category: item.category,
              type: item.type,
              goodsType: item.goodsType,
              description: item.description,
              unit: item.unit,
              salesUnit: item.salesUnit,
              purchaseUnit: item.purchaseUnit,
              hsnCode: item.hsnCode || existing.hsnCode,
              gstrUom: item.gstrUom || existing.gstrUom,
              alias: item.alias || existing.alias,
              warehouseLocation: item.warehouseLocation || existing.warehouseLocation,
              // Only update currentStock if new value is > 0 and existing was 0
              currentStock: item.currentStock > 0 ? item.currentStock : existing.currentStock,
              isActive: true
            }
          });
          updatedCount++;
        } else {
          await tx.inventoryItem.create({
            data: {
              itemCode: item.itemCode,
              name: item.name,
              category: item.category,
              type: item.type,
              goodsType: item.goodsType,
              description: item.description,
              warehouseLocation: item.warehouseLocation,
              currentStock: item.currentStock,
              allocatedStock: 0,
              unit: item.unit,
              salesUnit: item.salesUnit,
              purchaseUnit: item.purchaseUnit,
              unitCost: item.unitCost,
              sellingPrice: item.sellingPrice,
              reorderLevel: item.reorderLevel,
              hsnCode: item.hsnCode,
              gstrUom: item.gstrUom,
              alias: item.alias,
              isActive: true
            }
          });
          createdCount++;
        }

        // Also upsert spare parts into SparePartMaster for quick access in Service Desk & AMC
        const isSpare = item.type === 'SPARE_PART' || item.category.endsWith('_SPARES') || item.category === 'SPARES';
        if (isSpare) {
          const existingSpare = await tx.sparePartMaster.findUnique({
            where: { partCode: item.itemCode }
          });

          if (existingSpare) {
            await tx.sparePartMaster.update({
              where: { partCode: item.itemCode },
              data: {
                name: item.name,
                compatibleMachines: item.categoryLabel,
                hsnCode: item.hsnCode || existingSpare.hsnCode || '8431',
                shelfLocation: item.warehouseLocation
              }
            });
          } else {
            await tx.sparePartMaster.create({
              data: {
                partCode: item.itemCode,
                name: item.name,
                compatibleMachines: item.categoryLabel,
                hsnCode: item.hsnCode || '8431',
                unitCost: 0,
                sellingPrice: 0,
                stockQuantity: item.currentStock > 0 ? Math.round(item.currentStock) : 5,
                reorderLevel: 3,
                shelfLocation: item.warehouseLocation
              }
            });
          }
          sparesUpserted++;
        }
      }
    });

    if ((i + batchSize) % 250 === 0 || i + batchSize >= items.length) {
      console.log(`  Processed ${Math.min(i + batchSize, items.length)} / ${items.length} items...`);
    }
  }

  // Mirror across disk locations
  syncDatabaseAcrossLocations();

  const summary = `Ingestion complete: ${items.length} items processed (${createdCount} created, ${updatedCount} updated, ${sparesUpserted} spares synced in SparePartMaster).`;
  console.log(`✅ ${summary}`);

  return {
    success: true,
    totalCatalogItems: items.length,
    inventoryCreated: createdCount,
    inventoryUpdated: updatedCount,
    sparesUpserted,
    categoryCounts,
    message: summary
  };
}

// Allow direct CLI execution: tsx server/src/scripts/migrateRawMaterialsAndSpares.ts
if (require.main === module) {
  migrateRawMaterialsAndSparesCatalog()
    .then((res) => {
      console.log('Result:', JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

