import { Router, Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { prisma } from '../db';
import { syncMasterProductCatalog } from '../data/productCatalog';
import { syncSparePartsCatalog } from '../data/sparePartsCatalog';
import { EquipmentMatcherService } from '../services/equipmentMatcherService';
import { runMigration } from '../scripts/migrateFreshProductCatalog';
import { GstinService } from '../services/gstinService';
import { OldSystemSpecService, OldSystemSpecRecord } from '../services/oldSystemSpecService';

const router = Router();

function normalizePlantEmails(raw?: string | null): string | null {
  if (!raw) return null;
  const parts = String(raw)
    .split(/[;,\s]+/)
    .map((e) => e.trim())
    .filter((e) => e.length > 3 && e.includes('@'));
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const em of parts) {
    const lower = em.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(em);
    }
  }
  return unique.length > 0 ? unique.join(', ') : null;
}

// ==========================================
// 0. GSTIN VERIFICATION & AUTO-FILL REGISTRY
// ==========================================
router.get('/gst-lookup/:gstin', async (req: Request, res: Response) => {
  try {
    const { gstin } = req.params;
    const result = await GstinService.lookup(gstin);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 1. CUSTOMER MASTER & SHIPPING ADDRESSES
// ==========================================
export async function syncQuotationCustomersToMaster() {
  try {
    // Only link existing master accounts to quotations that haven't been linked yet.
    // Unconverted prospect inquiries are NOT auto-added to CustomerMaster.
    const quotes = await prisma.quotation.findMany({
      where: {
        customerCompany: { not: '' },
        customerId: null
      },
      select: {
        id: true,
        customerCompany: true
      }
    });

    if (!quotes || quotes.length === 0) return;

    const existingCusts = await prisma.customerMaster.findMany({
      select: { id: true, companyName: true }
    });

    const existingCompMap = new Map<string, string>();
    for (const c of existingCusts) {
      if (c.companyName) {
        existingCompMap.set(c.companyName.trim().toLowerCase(), c.id);
      }
    }

    for (const q of quotes) {
      const comp = (q.customerCompany || '').trim();
      if (!comp) continue;
      const key = comp.toLowerCase();

      const existingId = existingCompMap.get(key);
      if (existingId) {
        await prisma.quotation.update({
          where: { id: q.id },
          data: { customerId: existingId }
        }).catch(() => {});
      }
    }
  } catch (err: any) {
    console.error('⚠️ syncQuotationCustomersToMaster error:', err.message);
  }
}

router.get('/customers', async (_req: Request, res: Response) => {
  try {
    await syncQuotationCustomersToMaster();
    const customers = await prisma.customerMaster.findMany({
      orderBy: { companyName: 'asc' },
      include: {
        shippingAddresses: true,
        contactPersons: true,
        quotations: true,
        salesOrders: true
      }
    });
    return res.json({ customers });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/customers/sync-from-quotations', async (_req: Request, res: Response) => {
  try {
    await syncQuotationCustomersToMaster();
    const count = await prisma.customerMaster.count();
    return res.json({ success: true, totalCustomers: count });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/customers', async (req: Request, res: Response) => {
  try {
    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstin,
      pan,
      billingAddress,
      city,
      state,
      pincode,
      stateCode = 'MH',
      paymentTerms,
      creditLimitDays = 30,
      shippingAddresses // Optional array of { plantName, address, city, state, pincode, stateCode, branchGstin, siteContactName, sitePhone }
    } = req.body;

    const count = await prisma.customerMaster.count();
    const customerCode = `CUST-${String(count + 1).padStart(3, '0')}`;

    const customer = await prisma.customerMaster.create({
      data: {
        customerCode,
        companyName,
        contactPerson: contactPerson || companyName,
        email,
        phone,
        gstin,
        pan,
        billingAddress: billingAddress || `${city}, ${state}`,
        city: city || 'Pune',
        state: state || 'Maharashtra',
        pincode,
        stateCode,
        paymentTerms: paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI',
        creditLimitDays: Number(creditLimitDays),
        shippingAddresses: shippingAddresses && shippingAddresses.length > 0 ? {
          create: shippingAddresses.map((sa: any) => ({
            plantName: sa.plantName || 'Main Plant Delivery',
            address: sa.address || billingAddress,
            city: sa.city || city,
            state: sa.state || state,
            pincode: sa.pincode || pincode,
            stateCode: sa.stateCode || stateCode,
            branchGstin: sa.branchGstin || gstin,
            siteContactName: sa.siteContactName,
            sitePhone: sa.sitePhone,
            plantEmails: normalizePlantEmails(sa.plantEmails),
            isDefault: Boolean(sa.isDefault)
          }))
        } : {
          create: [
            {
              plantName: 'Primary Works / Plant Site',
              address: billingAddress || `${city}, ${state}`,
              city: city || 'Pune',
              state: state || 'Maharashtra',
              pincode,
              stateCode,
              branchGstin: gstin,
              siteContactName: contactPerson,
              sitePhone: phone,
              isDefault: true
            }
          ]
        }
      },
      include: { shippingAddresses: true, contactPersons: true }
    });

    return res.status(201).json({ customer });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Customer Master
router.put('/customers/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstin,
      pan,
      billingAddress,
      city,
      state,
      pincode,
      stateCode,
      paymentTerms,
      creditLimitDays
    } = req.body;

    const customer = await prisma.customerMaster.update({
      where: { id },
      data: {
        companyName,
        contactPerson,
        email,
        phone,
        gstin,
        pan,
        billingAddress,
        city,
        state,
        pincode,
        stateCode,
        paymentTerms,
        creditLimitDays: creditLimitDays !== undefined ? Number(creditLimitDays) : undefined
      },
      include: { shippingAddresses: true, contactPersons: true }
    });

    return res.json({ success: true, customer });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Customer Master
router.delete('/customers/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.customerMaster.findUnique({
      where: { id },
      include: { quotations: true, salesOrders: true }
    });
    if (!existing) return res.status(404).json({ error: 'Customer not found' });
    if (existing.quotations.length > 0 || existing.salesOrders.length > 0) {
      return res.status(400).json({ 
        error: `Cannot delete customer ${existing.companyName} because ${existing.quotations.length} Quotation(s) and ${existing.salesOrders.length} Sales Order(s) are linked to it.` 
      });
    }

    await prisma.customerMaster.delete({ where: { id } });
    return res.json({ success: true, message: `Customer ${existing.companyName} deleted successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Add Shipping Address to Customer
router.post('/customers/:id/shipping-addresses', async (req: Request, res: Response) => {
  try {
    const { plantName, address, city, state, pincode, stateCode, branchGstin, siteContactName, sitePhone, plantEmails, isDefault } = req.body;
    
    if (isDefault) {
      await prisma.customerShippingAddress.updateMany({
        where: { customerId: req.params.id },
        data: { isDefault: false }
      });
    }

    const sa = await prisma.customerShippingAddress.create({
      data: {
        customerId: req.params.id,
        plantName: plantName || 'Delivery Site',
        address,
        city: city || 'Pune',
        state: state || 'Maharashtra',
        pincode,
        stateCode: stateCode || 'MH',
        branchGstin,
        siteContactName,
        sitePhone,
        plantEmails: normalizePlantEmails(plantEmails),
        isDefault: Boolean(isDefault)
      }
    });
    return res.status(201).json({ shippingAddress: sa });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Shipping Address of Customer (Edit Plant Location)
router.put('/customers/:id/shipping-addresses/:addressId', async (req: Request, res: Response) => {
  try {
    const { id, addressId } = req.params;
    const { plantName, address, city, state, pincode, stateCode, branchGstin, siteContactName, sitePhone, plantEmails, isDefault } = req.body;

    const existing = await prisma.customerShippingAddress.findUnique({
      where: { id: addressId }
    });
    if (!existing || existing.customerId !== id) {
      return res.status(404).json({ error: 'Shipping address / plant site not found for this customer' });
    }

    if (isDefault) {
      await prisma.customerShippingAddress.updateMany({
        where: { customerId: id, id: { not: addressId } },
        data: { isDefault: false }
      });
    }

    const updated = await prisma.customerShippingAddress.update({
      where: { id: addressId },
      data: {
        plantName: plantName !== undefined ? plantName : existing.plantName,
        address: address !== undefined ? address : existing.address,
        city: city !== undefined ? city : existing.city,
        state: state !== undefined ? state : existing.state,
        pincode: pincode !== undefined ? pincode : existing.pincode,
        stateCode: stateCode !== undefined ? stateCode : existing.stateCode,
        branchGstin: branchGstin !== undefined ? branchGstin : existing.branchGstin,
        siteContactName: siteContactName !== undefined ? siteContactName : existing.siteContactName,
        sitePhone: sitePhone !== undefined ? sitePhone : existing.sitePhone,
        plantEmails: plantEmails !== undefined ? normalizePlantEmails(plantEmails) : existing.plantEmails,
        isDefault: isDefault !== undefined ? Boolean(isDefault) : existing.isDefault
      }
    });

    return res.json({ success: true, shippingAddress: updated, message: `Plant site ${updated.plantName} updated successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Shipping Address of Customer
router.delete('/customers/:id/shipping-addresses/:addressId', async (req: Request, res: Response) => {
  try {
    const { id, addressId } = req.params;
    const existing = await prisma.customerShippingAddress.findUnique({
      where: { id: addressId }
    });
    if (!existing || existing.customerId !== id) {
      return res.status(404).json({ error: 'Shipping address / plant site not found for this customer' });
    }

    await prisma.customerShippingAddress.delete({
      where: { id: addressId }
    });

    return res.json({ success: true, message: `Plant site ${existing.plantName} deleted successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Set Shipping Address as Default Dispatch Plant
router.post('/customers/:id/shipping-addresses/:addressId/default', async (req: Request, res: Response) => {
  try {
    const { id, addressId } = req.params;
    const existing = await prisma.customerShippingAddress.findUnique({
      where: { id: addressId }
    });
    if (!existing || existing.customerId !== id) {
      return res.status(404).json({ error: 'Shipping address / plant site not found for this customer' });
    }

    await prisma.customerShippingAddress.updateMany({
      where: { customerId: id },
      data: { isDefault: false }
    });

    const updated = await prisma.customerShippingAddress.update({
      where: { id: addressId },
      data: { isDefault: true }
    });

    return res.json({ success: true, shippingAddress: updated, message: `Plant site ${updated.plantName} set as Default Dispatch Plant` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. VENDOR MASTER
// ==========================================
router.get('/vendors', async (_req: Request, res: Response) => {
  try {
    const vendors = await prisma.vendorMaster.findMany({
      orderBy: { companyName: 'asc' }
    });
    return res.json({ vendors });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/vendors', async (req: Request, res: Response) => {
  try {
    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstin,
      pan,
      category,
      address,
      city,
      state,
      bankAccount,
      bankIfsc,
      paymentTerms
    } = req.body;

    const count = await prisma.vendorMaster.count();
    const vendorCode = `VEND-${String(count + 1).padStart(3, '0')}`;

    const vendor = await prisma.vendorMaster.create({
      data: {
        vendorCode,
        companyName,
        contactPerson: contactPerson || companyName,
        email,
        phone,
        gstin,
        pan,
        category: category || 'STEEL',
        address: address || `${city}, ${state}`,
        city: city || 'Pune',
        state: state || 'Maharashtra',
        bankAccount,
        bankIfsc,
        paymentTerms: paymentTerms || '30 Days Credit from MRN'
      }
    });

    return res.status(201).json({ vendor });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Vendor Master
router.put('/vendors/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstin,
      pan,
      category,
      address,
      city,
      state,
      bankAccount,
      bankIfsc,
      paymentTerms
    } = req.body;

    const vendor = await prisma.vendorMaster.update({
      where: { id },
      data: {
        companyName,
        contactPerson,
        email,
        phone,
        gstin,
        pan,
        category,
        address,
        city,
        state,
        bankAccount,
        bankIfsc,
        paymentTerms
      }
    });

    return res.json({ success: true, vendor });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Vendor Master
router.delete('/vendors/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.vendorMaster.findUnique({
      where: { id },
      include: { purchaseOrders: true, goodsReceiptNotes: true }
    });
    if (!existing) return res.status(404).json({ error: 'Vendor not found' });
    if (existing.purchaseOrders.length > 0 || existing.goodsReceiptNotes.length > 0) {
      return res.status(400).json({
        error: `Cannot delete vendor ${existing.companyName} because ${existing.purchaseOrders.length} Purchase Order(s) and ${existing.goodsReceiptNotes.length} GRN(s) are linked to it.`
      });
    }

    await prisma.vendorMaster.delete({ where: { id } });
    return res.json({ success: true, message: `Vendor ${existing.companyName} deleted successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. PRODUCT & SPARE PARTS MASTER
// ==========================================
router.get('/products', async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || 'all').toLowerCase(); // 'all' | 'active' | 'deactivated'

    const whereClause: any = {};
    if (status === 'active') {
      whereClause.isActive = true;
    } else if (status === 'deactivated') {
      whereClause.isActive = false;
    }

    let allProducts: any[] = [];
    try {
      allProducts = await prisma.productMaster.findMany({
        where: whereClause,
        orderBy: [{ isActive: 'desc' }, { category: 'asc' }, { itemCode: 'asc' }],
        include: { boms: true, serialNumbers: true }
      });
    } catch (dbErr: any) {
      // Self-healing schema: if column isActive doesn't exist yet on cold cloud boot, add it and retry
      if (String(dbErr.message || '').includes('isActive')) {
        try {
          await prisma.$executeRawUnsafe(`ALTER TABLE "ProductMaster" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT 1;`);
          await prisma.$executeRawUnsafe(`ALTER TABLE "ProductMaster" ADD COLUMN "legacyDescription" TEXT;`);
          await prisma.$executeRawUnsafe(`ALTER TABLE "ProductMaster" ADD COLUMN "deactivatedAt" DATETIME;`);
          await prisma.$executeRawUnsafe(`ALTER TABLE "ProductMaster" ADD COLUMN "deactivatedReason" TEXT;`);
        } catch (e) {}
        allProducts = await prisma.productMaster.findMany({
          orderBy: [{ category: 'asc' }, { itemCode: 'asc' }],
          include: { boms: true, serialNumbers: true }
        }).catch(() => []);
      } else {
        throw dbErr;
      }
    }
    if (!q) {
      return res.json({ products: allProducts });
    }
    const filtered = allProducts.filter((p) => {
      const hay = `${p.itemCode} ${p.name} ${p.category} ${p.hsnCode || ''} ${p.description || ''} ${p.legacyDescription || ''} ${p.specsJson || ''}`.toLowerCase();
      return hay.includes(q);
    });
    return res.json({ products: filtered });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Old System Equipment Descriptions & Technical Specifications Library (for Quotation selection & matching)
router.get('/old-system-specs', async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const baseSpecs = OldSystemSpecService.getAllSpecs();

    // Also include any custom oldSystemDescription stored on ProductMaster records via Excel import
    const customList: OldSystemSpecRecord[] = [];
    const seenCodes = new Set(baseSpecs.map((s) => s.oldCode.trim().toUpperCase()));
    try {
      const products = await prisma.productMaster.findMany({
        select: { itemCode: true, name: true, unit: true, specsJson: true }
      });
      for (const p of products) {
        if (!p.specsJson) continue;
        try {
          const meta = JSON.parse(p.specsJson);
          const customOld = String(meta?.oldSystemDescription || '').trim();
          const codeKey = String(meta?.erpCode || p.itemCode || '').trim().toUpperCase();
          if (customOld && codeKey && !seenCodes.has(codeKey)) {
            seenCodes.add(codeKey);
            customList.push({
              oldCode: codeKey,
              oldItemName: String(meta?.oldItemName || p.name || codeKey).trim(),
              rawDescription: customOld,
              formattedDescription: customOld,
              specRows: [],
              capacity: String(meta?.oldCapacity || meta?.loadCapacity || '').trim(),
              liftHeight: String(meta?.oldLiftHeight || meta?.liftHeight || '').trim(),
              make: String(meta?.oldMake || meta?.brand || '').trim(),
              equipmentFamily: 'GENERAL_MHE',
              unit: p.unit || 'NOS',
              type: 'Finished',
              hasRealSpecs: customOld.split(/\r?\n/).filter(Boolean).length >= 2,
              source: 'PRODUCT_META'
            });
          }
        } catch {}
      }
    } catch {}

    const allSpecs = [...baseSpecs, ...customList];
    const filtered = q
      ? allSpecs.filter((s) =>
          `${s.oldCode} ${s.oldItemName} ${s.rawDescription} ${s.capacity} ${s.liftHeight} ${s.make} ${s.equipmentFamily}`
            .toLowerCase()
            .includes(q)
        )
      : allSpecs;

    return res.json({
      success: true,
      total: filtered.length,
      completeCount: filtered.filter((s) => s.hasRealSpecs).length,
      specs: filtered
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Run 2026 Fresh Machinery Catalog Migration on demand
router.post('/products/migrate-fresh-catalog', async (_req: Request, res: Response) => {
  try {
    const stats = await runMigration(false);
    await EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    return res.json({ success: true, stats });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Toggle Active / Deactivated status for a product
router.post('/products/:id/toggle-active', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason = 'Manual status toggle by user' } = req.body;
    const existing = await prisma.productMaster.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    const newActiveState = !existing.isActive;
    const updated = await prisma.productMaster.update({
      where: { id },
      data: {
        isActive: newActiveState,
        deactivatedAt: newActiveState ? null : new Date(),
        deactivatedReason: newActiveState ? null : reason
      }
    });

    await EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    return res.json({
      success: true,
      product: updated,
      message: newActiveState
        ? `Product ${updated.itemCode} reactivated to Live Sales Catalog.`
        : `Product ${updated.itemCode} moved to Deactivated / Legacy Fleet.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/products/sync-catalog', async (_req: Request, res: Response) => {
  try {
    const result = await syncMasterProductCatalog();
    const spareResult = await syncSparePartsCatalog();
    await EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    const products = await prisma.productMaster.findMany({
      orderBy: [{ category: 'asc' }, { itemCode: 'asc' }],
      include: { boms: true, serialNumbers: true }
    });
    return res.json({
      success: true,
      ...result,
      sparesCreated: spareResult.created,
      sparesTotal: spareResult.total,
      products
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/products', async (req: Request, res: Response) => {
  try {
    const {
      itemCode,
      name,
      category,
      description,
      hsnCode = '8427',
      gstRate = 18.0,
      basePrice,
      unit = 'Unit',
      specsJson,
      reorderLevel = 2
    } = req.body;

    const product = await prisma.productMaster.create({
      data: {
        itemCode,
        name,
        category: category || 'MATERIAL_HANDLING',
        description,
        hsnCode,
        gstRate: Number(gstRate),
        basePrice: Number(basePrice),
        unit,
        specsJson: typeof specsJson === 'string' ? specsJson : JSON.stringify(specsJson || {}),
        reorderLevel: Number(reorderLevel)
      }
    });

    EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    return res.status(201).json({ product });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Product Master
router.put('/products/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      itemCode,
      name,
      category,
      description,
      hsnCode,
      gstRate,
      basePrice,
      unit,
      specsJson,
      reorderLevel,
      stockQuantity,
      isActive,
      legacyDescription,
      deactivatedReason
    } = req.body;

    const dataToUpdate: any = {
      itemCode,
      name,
      category,
      description,
      hsnCode,
      gstRate: gstRate !== undefined ? Number(gstRate) : undefined,
      basePrice: basePrice !== undefined ? Number(basePrice) : undefined,
      unit,
      specsJson: specsJson ? (typeof specsJson === 'string' ? specsJson : JSON.stringify(specsJson)) : undefined,
      reorderLevel: reorderLevel !== undefined ? Number(reorderLevel) : undefined,
      stockQuantity: stockQuantity !== undefined ? Number(stockQuantity) : undefined
    };

    if (isActive !== undefined) {
      const boolActive = Boolean(isActive);
      dataToUpdate.isActive = boolActive;
      if (boolActive) {
        dataToUpdate.deactivatedAt = null;
        dataToUpdate.deactivatedReason = null;
      } else {
        dataToUpdate.deactivatedAt = new Date();
        dataToUpdate.deactivatedReason = deactivatedReason || 'Deactivated via Product Master Edit';
      }
    }

    if (legacyDescription !== undefined) {
      dataToUpdate.legacyDescription = legacyDescription;
    }

    const product = await prisma.productMaster.update({
      where: { id },
      data: dataToUpdate
    });

    EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    return res.json({ success: true, product });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Product Master
router.delete('/products/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.productMaster.findUnique({
      where: { id },
      include: { quotationItems: true, workOrders: true, serialNumbers: true }
    });
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    if (existing.quotationItems.length > 0 || existing.workOrders.length > 0 || existing.serialNumbers.length > 0) {
      return res.status(400).json({
        error: `Cannot delete product "${existing.itemCode} - ${existing.name}" because it is linked to historical quotations, work orders, or serial numbers. Please use 'Deactivate' instead to retain full legacy traceability for AMC and service.`
      });
    }

    await prisma.productMaster.delete({ where: { id } });
    EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    return res.json({ success: true, message: `Product ${existing.name} deleted successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/spares', async (_req: Request, res: Response) => {
  try {
    const spares = await prisma.sparePartMaster.findMany({
      orderBy: { name: 'asc' }
    });
    return res.json({ spares });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/spares/sync-catalog', async (_req: Request, res: Response) => {
  try {
    const spareResult = await syncSparePartsCatalog();
    const spares = await prisma.sparePartMaster.findMany({
      orderBy: { name: 'asc' }
    });
    return res.json({ success: true, ...spareResult, spares });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/spares', async (req: Request, res: Response) => {
  try {
    const {
      name,
      compatibleMachines,
      hsnCode = '8431',
      unitCost,
      sellingPrice,
      stockQuantity = 10,
      shelfLocation = 'Rack B-02'
    } = req.body;

    const count = await prisma.sparePartMaster.count();
    const partCode = req.body.partCode || `SPR-${String(count + 1).padStart(3, '0')}`;

    const spare = await prisma.sparePartMaster.create({
      data: {
        partCode,
        name,
        compatibleMachines: compatibleMachines || 'All Hydraulic Equipment',
        hsnCode,
        unitCost: Number(unitCost),
        sellingPrice: Number(sellingPrice),
        stockQuantity: Number(stockQuantity),
        shelfLocation
      }
    });

    return res.status(201).json({ spare });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Spare Part Master
router.put('/spares/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      name,
      compatibleMachines,
      hsnCode,
      unitCost,
      sellingPrice,
      stockQuantity,
      shelfLocation
    } = req.body;

    const spare = await prisma.sparePartMaster.update({
      where: { id },
      data: {
        name,
        compatibleMachines,
        hsnCode,
        unitCost: unitCost !== undefined ? Number(unitCost) : undefined,
        sellingPrice: sellingPrice !== undefined ? Number(sellingPrice) : undefined,
        stockQuantity: stockQuantity !== undefined ? Number(stockQuantity) : undefined,
        shelfLocation
      }
    });

    return res.json({ success: true, spare });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Spare Part Master
router.delete('/spares/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.sparePartMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Spare part deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. UNITS OF MEASUREMENT (UOM) MASTER
// ==========================================
router.get('/uoms', async (_req: Request, res: Response) => {
  try {
    const uoms = await prisma.uomMaster.findMany({
      orderBy: { code: 'asc' }
    });
    return res.json({ uoms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/uoms', async (req: Request, res: Response) => {
  try {
    const { code, name, isDecimalAllowed = false } = req.body;
    const uom = await prisma.uomMaster.create({
      data: { code: code.toUpperCase(), name, isDecimalAllowed: Boolean(isDecimalAllowed) }
    });
    return res.status(201).json({ uom });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update UOM Master
router.put('/uoms/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { code, name, isDecimalAllowed } = req.body;
    const uom = await prisma.uomMaster.update({
      where: { id },
      data: { 
        code: code ? code.toUpperCase() : undefined, 
        name, 
        isDecimalAllowed: isDecimalAllowed !== undefined ? Boolean(isDecimalAllowed) : undefined 
      }
    });
    return res.json({ success: true, uom });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete UOM Master
router.delete('/uoms/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.uomMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'UOM deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. PAYMENT TERMS MASTER
// ==========================================
router.get('/payment-terms', async (_req: Request, res: Response) => {
  try {
    const paymentTerms = await prisma.paymentTermMaster.findMany({
      orderBy: { termCode: 'asc' }
    });
    return res.json({ paymentTerms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/payment-terms', async (req: Request, res: Response) => {
  try {
    const { termCode, name, advancePercentage = 50, balanceDays = 0, description } = req.body;
    const pt = await prisma.paymentTermMaster.create({
      data: {
        termCode,
        name,
        advancePercentage: Number(advancePercentage),
        balanceDays: Number(balanceDays),
        description
      }
    });
    return res.status(201).json({ paymentTerm: pt });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Payment Term
router.put('/payment-terms/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { termCode, name, advancePercentage, balanceDays, description } = req.body;
    const paymentTerm = await prisma.paymentTermMaster.update({
      where: { id },
      data: {
        termCode,
        name,
        advancePercentage: advancePercentage !== undefined ? Number(advancePercentage) : undefined,
        balanceDays: balanceDays !== undefined ? Number(balanceDays) : undefined,
        description
      }
    });
    return res.json({ success: true, paymentTerm });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Payment Term
router.delete('/payment-terms/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.paymentTermMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Payment term deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. DELIVERY TERMS / INCOTERMS MASTER
// ==========================================
router.get('/delivery-terms', async (_req: Request, res: Response) => {
  try {
    const deliveryTerms = await prisma.deliveryTermMaster.findMany({
      orderBy: { termCode: 'asc' }
    });
    return res.json({ deliveryTerms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/delivery-terms', async (req: Request, res: Response) => {
  try {
    const { termCode, name, incoterm = 'ExW', freightResponsibility = 'BUYER', unloadingScope = 'BUYER', description } = req.body;
    const dt = await prisma.deliveryTermMaster.create({
      data: {
        termCode,
        name,
        incoterm,
        freightResponsibility,
        unloadingScope,
        description
      }
    });
    return res.status(201).json({ deliveryTerm: dt });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Delivery Term
router.put('/delivery-terms/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { termCode, name, incoterm, freightResponsibility, unloadingScope, description } = req.body;
    const deliveryTerm = await prisma.deliveryTermMaster.update({
      where: { id },
      data: {
        termCode,
        name,
        incoterm,
        freightResponsibility,
        unloadingScope,
        description
      }
    });
    return res.json({ success: true, deliveryTerm });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Delivery Term
router.delete('/delivery-terms/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.deliveryTermMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Delivery term deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. TRANSPORTER MASTER
// ==========================================
router.get('/transporters', async (_req: Request, res: Response) => {
  try {
    const transporters = await prisma.transporterMaster.findMany({
      orderBy: { name: 'asc' }
    });
    return res.json({ transporters });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/transporters', async (req: Request, res: Response) => {
  try {
    const { name, gstin, contactPerson, phone, email, branchGodownAddress, trackingUrl } = req.body;
    const count = await prisma.transporterMaster.count();
    const transporterCode = `TRN-${String(count + 1).padStart(3, '0')}`;

    const tr = await prisma.transporterMaster.create({
      data: {
        transporterCode,
        name,
        gstin,
        contactPerson,
        phone,
        email,
        branchGodownAddress: branchGodownAddress || 'Wagholi Godown, Pune',
        trackingUrl
      }
    });
    return res.status(201).json({ transporter: tr });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Transporter
router.put('/transporters/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, gstin, contactPerson, phone, email, branchGodownAddress, trackingUrl } = req.body;
    const transporter = await prisma.transporterMaster.update({
      where: { id },
      data: { name, gstin, contactPerson, phone, email, branchGodownAddress, trackingUrl }
    });
    return res.json({ success: true, transporter });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Transporter
router.delete('/transporters/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.transporterMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Transporter deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 8. EMPLOYEES, ACCOUNTS & WORKSTATIONS
// ==========================================
router.get('/employees', async (_req: Request, res: Response) => {
  try {
    const employees = await prisma.employeeMaster.findMany({ orderBy: { name: 'asc' } });
    return res.json({ employees });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/employees', async (req: Request, res: Response) => {
  try {
    const { name, department = 'PRODUCTION', designation, phone, email, baseSalary = 35000, status = 'ACTIVE' } = req.body;
    const count = await prisma.employeeMaster.count();
    const employeeCode = `EMP-${String(count + 1).padStart(3, '0')}`;
    const employee = await prisma.employeeMaster.create({
      data: {
        employeeCode,
        name,
        department,
        designation: designation || department,
        phone,
        email,
        baseSalary: Number(baseSalary),
        status
      }
    });
    return res.status(201).json({ employee });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Employee
router.put('/employees/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, department, designation, phone, email, baseSalary, status } = req.body;
    const employee = await prisma.employeeMaster.update({
      where: { id },
      data: {
        name,
        department,
        designation,
        phone,
        email,
        baseSalary: baseSalary !== undefined ? Number(baseSalary) : undefined,
        status
      }
    });
    return res.json({ success: true, employee });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Employee
router.delete('/employees/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.employeeMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Employee deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/accounts', async (_req: Request, res: Response) => {
  try {
    const accounts = await prisma.chartOfAccounts.findMany({ orderBy: { accountCode: 'asc' } });
    return res.json({ accounts });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/accounts', async (req: Request, res: Response) => {
  try {
    const { accountName, groupType = 'DIRECT_EXPENSE', openingBalance = 0 } = req.body;
    const count = await prisma.chartOfAccounts.count();
    const accountCode = `ACC-${String(1000 + count + 1)}`;
    const account = await prisma.chartOfAccounts.create({
      data: {
        accountCode,
        accountName,
        groupType,
        openingBalance: Number(openingBalance),
        currentBalance: Number(openingBalance)
      }
    });
    return res.status(201).json({ account });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Account
router.put('/accounts/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { accountName, groupType, openingBalance, currentBalance } = req.body;
    const account = await prisma.chartOfAccounts.update({
      where: { id },
      data: {
        accountName,
        groupType,
        openingBalance: openingBalance !== undefined ? Number(openingBalance) : undefined,
        currentBalance: currentBalance !== undefined ? Number(currentBalance) : undefined
      }
    });
    return res.json({ success: true, account });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Account
router.delete('/accounts/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.chartOfAccounts.delete({ where: { id } });
    return res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/workstations', async (_req: Request, res: Response) => {
  try {
    const workstations = await prisma.workstationMaster.findMany({ orderBy: { stationCode: 'asc' } });
    return res.json({ workstations });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/workstations', async (req: Request, res: Response) => {
  try {
    const { name, department = 'FABRICATION', capacityPerDay = 4, supervisor, status = 'OPERATIONAL' } = req.body;
    const count = await prisma.workstationMaster.count();
    const stationCode = `WS-${String(count + 1).padStart(2, '0')}`;
    const workstation = await prisma.workstationMaster.create({
      data: {
        stationCode,
        name,
        department,
        capacityPerDay: Number(capacityPerDay),
        supervisor,
        status
      }
    });
    return res.status(201).json({ workstation });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Workstation
router.put('/workstations/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, department, capacityPerDay, supervisor, status } = req.body;
    const workstation = await prisma.workstationMaster.update({
      where: { id },
      data: {
        name,
        department,
        capacityPerDay: capacityPerDay !== undefined ? Number(capacityPerDay) : undefined,
        supervisor,
        status
      }
    });
    return res.json({ success: true, workstation });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Workstation
router.delete('/workstations/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.workstationMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Workstation deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 9. PROJECT MASTER (CAPITAL MACHINERY CONTRACTS)
// ==========================================
router.get('/projects', async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.projectMaster.findMany({
      orderBy: { projectNumber: 'desc' }
    });
    return res.json({ projects });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/projects', async (req: Request, res: Response) => {
  try {
    const {
      projectNumber,
      customerName,
      customerPoRef,
      equipmentName,
      partNumber,
      quantity = 1,
      poAmount = 0,
      deliveryCommittedDate,
      vendorDeliveryDate,
      manufacturingType = 'A',
      status = 'UNDER_MFG',
      abgPbgStatus,
      problemRemarks,
      generalRemarks
    } = req.body;

    const project = await prisma.projectMaster.upsert({
      where: { projectNumber },
      update: {
        customerName,
        customerPoRef,
        equipmentName,
        partNumber,
        quantity: Number(quantity),
        poAmount: Number(poAmount),
        deliveryCommittedDate: deliveryCommittedDate ? new Date(deliveryCommittedDate) : undefined,
        vendorDeliveryDate: vendorDeliveryDate ? new Date(vendorDeliveryDate) : undefined,
        manufacturingType,
        status,
        abgPbgStatus,
        problemRemarks,
        generalRemarks
      },
      create: {
        projectNumber,
        customerName,
        customerPoRef,
        equipmentName,
        partNumber,
        quantity: Number(quantity),
        poAmount: Number(poAmount),
        deliveryCommittedDate: deliveryCommittedDate ? new Date(deliveryCommittedDate) : undefined,
        vendorDeliveryDate: vendorDeliveryDate ? new Date(vendorDeliveryDate) : undefined,
        manufacturingType,
        status,
        abgPbgStatus,
        problemRemarks,
        generalRemarks
      }
    });

    return res.status(201).json({ project });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Project Master
router.put('/projects/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      projectNumber,
      customerName,
      customerPoRef,
      equipmentName,
      partNumber,
      quantity,
      poAmount,
      deliveryCommittedDate,
      vendorDeliveryDate,
      manufacturingType,
      status,
      abgPbgStatus,
      problemRemarks,
      generalRemarks
    } = req.body;

    const project = await prisma.projectMaster.update({
      where: { id },
      data: {
        projectNumber,
        customerName,
        customerPoRef,
        equipmentName,
        partNumber,
        quantity: quantity !== undefined ? Number(quantity) : undefined,
        poAmount: poAmount !== undefined ? Number(poAmount) : undefined,
        deliveryCommittedDate: deliveryCommittedDate ? new Date(deliveryCommittedDate) : undefined,
        vendorDeliveryDate: vendorDeliveryDate ? new Date(vendorDeliveryDate) : undefined,
        manufacturingType,
        status,
        abgPbgStatus,
        problemRemarks,
        generalRemarks
      }
    });

    return res.json({ success: true, project });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Project Master
router.delete('/projects/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.projectMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Project deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 10. PROCESS & ROUTING MASTER (7 FACTORY STAGES)
// ==========================================
router.get('/process-routings', async (_req: Request, res: Response) => {
  try {
    const routings = await prisma.processRoutingMaster.findMany({
      orderBy: { sequenceOrder: 'asc' }
    });
    return res.json({ routings });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/process-routings', async (req: Request, res: Response) => {
  try {
    const {
      stageCode,
      stageName,
      department = 'FABRICATION',
      workstationName,
      standardCycleHours = 4.0,
      qcInspectionPoint,
      sequenceOrder = 1
    } = req.body;

    const routing = await prisma.processRoutingMaster.upsert({
      where: { stageCode },
      update: {
        stageName,
        department,
        workstationName,
        standardCycleHours: Number(standardCycleHours),
        qcInspectionPoint,
        sequenceOrder: Number(sequenceOrder)
      },
      create: {
        stageCode,
        stageName,
        department,
        workstationName,
        standardCycleHours: Number(standardCycleHours),
        qcInspectionPoint,
        sequenceOrder: Number(sequenceOrder)
      }
    });

    return res.status(201).json({ routing });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Process Routing
router.put('/process-routings/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      stageCode,
      stageName,
      department,
      workstationName,
      standardCycleHours,
      qcInspectionPoint,
      sequenceOrder,
      isActive
    } = req.body;

    const routing = await prisma.processRoutingMaster.update({
      where: { id },
      data: {
        stageCode,
        stageName,
        department,
        workstationName,
        standardCycleHours: standardCycleHours !== undefined ? Number(standardCycleHours) : undefined,
        qcInspectionPoint,
        sequenceOrder: sequenceOrder !== undefined ? Number(sequenceOrder) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined
      }
    });

    return res.json({ success: true, routing });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Process Routing
router.delete('/process-routings/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.processRoutingMaster.delete({ where: { id } });
    return res.json({ success: true, message: 'Process routing deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 11. UDYOG ERP & TALLY DATA EXCHANGE HUB
// ==========================================

// Import data from Udyog ERP / Tally Excel or CSV
router.post('/import-udyog', async (req: Request, res: Response) => {
  try {
    const { entityType, rows } = req.body;
    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Rows array is required' });
    }

    let importedCount = 0;
    const errors: string[] = [];

    if (entityType === 'CUSTOMERS') {
      // Handles Udyog / Tally Sundry Debtors with multi-plant shipping sites and strict de-duplication
      const allExisting = await prisma.customerMaster.findMany({
        include: { shippingAddresses: true }
      });

      const existingByGstin = new Map<string, typeof allExisting[0]>();
      const existingByPan = new Map<string, typeof allExisting[0]>();
      const existingByNorm = new Map<string, typeof allExisting[0]>();

      const normalizeComp = (s: string) => s.replace(/^\s*M\/s\.?\s*/i, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

      allExisting.forEach(c => {
        if (c.gstin && c.gstin.trim().length >= 15 && !['NULL', 'UNREGISTERED'].includes(c.gstin.trim().toUpperCase())) {
          existingByGstin.set(c.gstin.trim().toUpperCase(), c);
        }
        if (c.pan && c.pan.trim().length === 10) {
          existingByPan.set(c.pan.trim().toUpperCase(), c);
        } else if (c.gstin && c.gstin.trim().length === 15) {
          const p = c.gstin.trim().substring(2, 12).toUpperCase();
          existingByPan.set(p, c);
        }
        const n = normalizeComp(c.companyName);
        if (n) existingByNorm.set(n, c);
      });

      // Find highest existing CUST-XXX number
      let maxCustNum = 0;
      allExisting.forEach(c => {
        const m = c.customerCode.match(/CUST-?0*([0-9]+)$/i);
        if (m) {
          const num = parseInt(m[1], 10);
          if (num > maxCustNum) maxCustNum = num;
        }
      });

      for (const r of rows) {
        try {
          const rawName = r['Company Name'] || r['CUSTOMER'] || r['AC_NAME'] || r['ac_name'] || r['Customer Name'] || r['NAME'];
          if (!rawName) continue;
          const cleanName = String(rawName).replace(/^\s*M\/s\.?\s*/i, '').replace(/\s+/g, ' ').trim();
          if (!cleanName) continue;

          const rawGst = r['GSTIN'] || r['GST_NO'] || r['gstin'] || r['Customer GST No'] || r['GST'];
          const gstin = rawGst && !['NULL', 'UNREGISTERED'].includes(String(rawGst).trim().toUpperCase())
            ? String(rawGst).trim().toUpperCase()
            : null;
          const pan = gstin && gstin.length === 15 ? gstin.substring(2, 12) : (r['PAN'] || null);

          const buyerAddress = r['Billing Address'] || r['Buyer Address'] || r['ADDRESS'] || r['Address'] || '';
          const shipAddress = r['Ship To Address'] || r['Shipping Address'] || r['SHIP_TO_ADDRESS'] || '';
          const rawShipGst = r['Ship GSTIN'] || r['ship_gstin'] || r['Ship To GSTIN'] || r['gstin'];
          const shipGstin = rawShipGst && !['NULL', 'UNREGISTERED'].includes(String(rawShipGst).trim().toUpperCase())
            ? String(rawShipGst).trim().toUpperCase()
            : gstin;

          // Deduce city, state, stateCode, pincode
          let state = 'Maharashtra';
          let stateCode = 'MH';
          if (gstin && gstin.length >= 2) {
            const prefix = gstin.substring(0, 2);
            if (prefix === '24') { state = 'Gujarat'; stateCode = 'GJ'; }
            else if (prefix === '29') { state = 'Karnataka'; stateCode = 'KA'; }
            else if (prefix === '33') { state = 'Tamil Nadu'; stateCode = 'TN'; }
            else if (prefix === '36') { state = 'Telangana'; stateCode = 'TS'; }
            else if (prefix === '09') { state = 'Uttar Pradesh'; stateCode = 'UP'; }
            else if (prefix === '21') { state = 'Odisha'; stateCode = 'OD'; }
            else if (prefix === '06') { state = 'Haryana'; stateCode = 'HR'; }
            else if (prefix === '23') { state = 'Madhya Pradesh'; stateCode = 'MP'; }
            else if (prefix === '03') { state = 'Punjab'; stateCode = 'PB'; }
            else if (prefix === '30') { state = 'Goa'; stateCode = 'GA'; }
            else if (prefix === '08') { state = 'Rajasthan'; stateCode = 'RJ'; }
            else if (prefix === '07') { state = 'Delhi'; stateCode = 'DL'; }
            else if (prefix === '20') { state = 'Jharkhand'; stateCode = 'JH'; }
            else if (prefix === '26') { state = 'Dadra & Nagar Haveli and Daman & Diu'; stateCode = 'DD'; }
            else if (prefix === '37') { state = 'Andhra Pradesh'; stateCode = 'AP'; }
          } else if (r['State'] || r['STATE']) {
            state = r['State'] || r['STATE'];
          }

          let city = r['City'] || r['CITY'] || 'Pune';
          const pinMatch = (buyerAddress || '').match(/\b([1-9][0-9]{5})\b/);
          const pincode = pinMatch ? pinMatch[1] : undefined;

          // Check if customer already exists in DB
          let matchedCust = null;
          if (gstin && existingByGstin.has(gstin)) {
            matchedCust = existingByGstin.get(gstin);
          } else if (pan && existingByPan.has(pan)) {
            matchedCust = existingByPan.get(pan);
          } else {
            const norm = normalizeComp(cleanName);
            if (existingByNorm.has(norm)) {
              matchedCust = existingByNorm.get(norm);
            } else {
              for (const [exNorm, exCust] of existingByNorm.entries()) {
                if (norm.length >= 6 && (norm.startsWith(exNorm) || exNorm.startsWith(norm))) {
                  matchedCust = exCust;
                  break;
                }
              }
            }
          }

          let targetCustId = '';

          if (matchedCust) {
            // Update and enrich existing customer
            targetCustId = matchedCust.id;
            await prisma.customerMaster.update({
              where: { id: matchedCust.id },
              data: {
                companyName: cleanName,
                gstin: gstin || matchedCust.gstin,
                pan: pan || matchedCust.pan,
                billingAddress: buyerAddress && buyerAddress.length > 10 ? buyerAddress : matchedCust.billingAddress,
                city: city !== 'Pune' ? city : matchedCust.city,
                state: state !== 'Maharashtra' ? state : matchedCust.state,
                stateCode: stateCode !== 'MH' ? stateCode : matchedCust.stateCode,
                pincode: pincode || matchedCust.pincode
              }
            });
          } else {
            // Create new customer with guaranteed sequential CUST-XXX
            maxCustNum += 1;
            const newCode = `CUST-${String(maxCustNum).padStart(3, '0')}`;
            const created = await prisma.customerMaster.create({
              data: {
                customerCode: newCode,
                companyName: cleanName,
                contactPerson: r['Contact Person'] || r['CONTACT_PERSON'] || 'Commercial / Purchase In-Charge',
                phone: String(r['Phone'] || r['PHONE'] || '9822000000'),
                email: r['Email'] || r['EMAIL'] || undefined,
                gstin: gstin || undefined,
                pan: pan || undefined,
                billingAddress: buyerAddress || `${city}, ${state}`,
                city,
                state,
                stateCode,
                pincode,
                paymentTerms: '50% Advance with PO, 50% Before Dispatch Against PDI',
                creditLimitDays: 30
              }
            });

            targetCustId = created.id;
            const norm = normalizeComp(cleanName);
            existingByNorm.set(norm, created as any);
            if (gstin) existingByGstin.set(gstin, created as any);
            if (pan) existingByPan.set(pan, created as any);
          }

          // Handle Shipping Address / Delivery Plant if provided
          const targetShip = shipAddress && shipAddress.toUpperCase() !== 'NULL' ? shipAddress : buyerAddress;
          if (targetShip && targetCustId) {
            const normTargetShip = normalizeComp(targetShip);
            const currentShips = await prisma.customerShippingAddress.findMany({
              where: { customerId: targetCustId }
            });

            const alreadyHasShip = currentShips.some(s => normalizeComp(s.address) === normTargetShip);
            if (!alreadyHasShip) {
              const plantParts = targetShip.split(',').map((p: string) => p.trim()).filter(Boolean);
              const plantName = plantParts[0]?.substring(0, 40) || 'Primary Works / Plant Site';
              const isFirst = currentShips.length === 0;

              await prisma.customerShippingAddress.create({
                data: {
                  customerId: targetCustId,
                  plantName,
                  address: targetShip,
                  city,
                  state,
                  stateCode,
                  pincode,
                  branchGstin: shipGstin || undefined,
                  isDefault: isFirst
                }
              });
            }
          }

          importedCount++;
        } catch (e: any) {
          errors.push(e.message);
        }
      }
    } else if (entityType === 'PROJECTS') {
      // Handles Aguatech Customer Order Status format
      for (const r of rows) {
        try {
          const projectNumber = r['Project Number'] || r['Project No'] || r['PRJ_NO'] || r['SR. NR.'] ? `AEPL/26-27/${String(r['SR. NR.'] || importedCount + 1).padStart(4, '0')}` : undefined;
          const customerName = r['CUSTOMER'] || r['Customer'] || r['Client'];
          if (!customerName) continue;

          const prjNum = r['Project Number'] || `AEPL/26-27/${String(100 + importedCount).padStart(4, '0')}`;

          await prisma.projectMaster.upsert({
            where: { projectNumber: prjNum },
            update: {
              customerName,
              customerPoRef: r['P.O. REF.'] || r['PO_REF'],
              equipmentName: r['EQUIPMENT'] || r['Equipment'] || 'Material Handling Equipment',
              poAmount: Number(r['PO Amt'] || r['PO_AMT'] || 0),
              quantity: Number(r['Qty'] || 1),
              manufacturingType: r['MFG'] || 'A',
              status: (r['STATUS'] || 'UNDER_MFG').toUpperCase().replace(/\s+/g, '_'),
              problemRemarks: r['PROBLEM IF ANY'],
              generalRemarks: r['REMARKS']
            },
            create: {
              projectNumber: prjNum,
              customerName,
              customerPoRef: r['P.O. REF.'] || r['PO_REF'],
              equipmentName: r['EQUIPMENT'] || r['Equipment'] || 'Material Handling Equipment',
              poAmount: Number(r['PO Amt'] || r['PO_AMT'] || 0),
              quantity: Number(r['Qty'] || 1),
              manufacturingType: r['MFG'] || 'A',
              status: (r['STATUS'] || 'UNDER_MFG').toUpperCase().replace(/\s+/g, '_'),
              problemRemarks: r['PROBLEM IF ANY'],
              generalRemarks: r['REMARKS']
            }
          });
          importedCount++;
        } catch (e: any) {
          errors.push(e.message);
        }
      }
    }

    return res.json({
      success: true,
      entityType,
      importedCount,
      errorsCount: errors.length,
      errors: errors.slice(0, 5)
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Export data formatted for Udyog ERP & Tally Prime
router.get('/export-udyog/:type', async (req: Request, res: Response) => {
  try {
    const { type } = req.params;

    if (type === 'orders') {
      // Export Confirmed Sales Orders matching Udyog SOMAST schema
      const orders = await prisma.salesOrder.findMany({
        include: { customer: true, quotation: { include: { items: true } } }
      });

      const exportRows = orders.map(so => ({
        SO_NO: so.orderNumber,
        SO_DATE: so.orderDate.toISOString().slice(0, 10),
        PROJECT_NO: so.projectNumber || 'N/A',
        CUST_CODE: so.customer?.customerCode || 'CUST-001',
        CUST_NAME: so.customerName,
        CUSTOMER_PO: so.customerPoNumber || 'N/A',
        TOTAL_AMOUNT: so.totalAmount,
        ADVANCE_RECEIVED: so.advanceReceived,
        BALANCE_AMOUNT: so.balanceAmount,
        STATUS: so.status,
        PAYMENT_TERMS: so.paymentTerms || '',
        DELIVERY_TERMS: so.deliveryTerms || ''
      }));

      res.setHeader('Content-Disposition', 'attachment; filename="udyog-sales-orders-export.json"');
      res.setHeader('Content-Type', 'application/json');
      return res.json(exportRows);
    } else if (type === 'projects') {
      // Export Projects in Aguatech Customer Order Status CSV format
      const projects = await prisma.projectMaster.findMany({
        orderBy: { projectNumber: 'asc' }
      });

      const exportRows = projects.map((p, idx) => ({
        'SR. NR.': idx + 1,
        'CUSTOMER': p.customerName,
        'P.O. REF.': p.customerPoRef || '',
        'Project Number': p.projectNumber,
        'PO Amt': p.poAmount,
        'Qty': p.quantity,
        'EQUIPMENT': p.equipmentName,
        'DELY BY AGUA TO CUST': p.deliveryCommittedDate ? p.deliveryCommittedDate.toISOString().slice(0, 10) : '',
        'MFG': p.manufacturingType || 'A',
        'DELIVERY COMMITTED BY VENDOR': p.vendorDeliveryDate ? p.vendorDeliveryDate.toISOString().slice(0, 10) : '',
        'STATUS': p.status,
        'PROBLEM IF ANY': p.problemRemarks || '',
        'ABG / PBG': p.abgPbgStatus || '',
        'REMARKS': p.generalRemarks || ''
      }));

      res.setHeader('Content-Disposition', 'attachment; filename="Customer_Order_Status_AEPL.json"');
      res.setHeader('Content-Type', 'application/json');
      return res.json(exportRows);
    } else {
      // Export Customers (Sundry Debtors)
      const customers = await prisma.customerMaster.findMany();
      const exportRows = customers.map(c => ({
        AC_CODE: c.customerCode,
        AC_NAME: c.companyName,
        AC_GROUP: 'SUNDRY DEBTORS',
        GST_NO: c.gstin || '',
        PAN_NO: c.pan || '',
        ADDRESS: c.billingAddress,
        CITY: c.city,
        STATE: c.state,
        CR_DAYS: c.creditLimitDays,
        CONTACT: c.contactPerson,
        PHONE: c.phone || '',
        EMAIL: c.email || ''
      }));

      res.setHeader('Content-Disposition', 'attachment; filename="tally-sundry-debtors.json"');
      res.setHeader('Content-Type', 'application/json');
      return res.json(exportRows);
    }
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 11. STRUCTURED EXCEL (.xlsx) ROUND-TRIP EXPORT & RE-IMPORT
// (Product Catalog Master + Customer & Multi-Plant Master)
// ==========================================
function normalizeExcelKey(k: string): string {
  return String(k || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[*:#]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function pickExcelCol(row: Record<string, any>, aliases: string[]): string | undefined {
  const normalizedEntries = Object.entries(row).map(([k, v]) => ({ norm: normalizeExcelKey(k), val: v }));
  for (const alias of aliases) {
    const target = normalizeExcelKey(alias);
    const match = normalizedEntries.find((e) => e.norm === target);
    if (match && match.val !== undefined && match.val !== null && String(match.val).trim() !== '') {
      return String(match.val).trim();
    }
  }
  return undefined;
}

function parseExcelBool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined) return fallback;
  const s = val.trim().toLowerCase();
  if (['yes', 'y', 'true', '1', 'active', 'live'].includes(s)) return true;
  if (['no', 'n', 'false', '0', 'inactive', 'deactivated'].includes(s)) return false;
  return fallback;
}

function buildXlsxBuffer(sheets: Array<{ name: string; rows: Record<string, any>[]; widths?: number[] }>): Buffer {
  const wb = XLSX.utils.book_new();
  for (const sh of sheets) {
    const ws = XLSX.utils.json_to_sheet(sh.rows.length > 0 ? sh.rows : [{}]);
    if (sh.widths && sh.widths.length > 0) {
      ws['!cols'] = sh.widths.map((wch) => ({ wch }));
    } else if (sh.rows.length > 0) {
      const keys = Object.keys(sh.rows[0]);
      ws['!cols'] = keys.map((k) => {
        const maxVal = sh.rows.reduce((m, r) => Math.max(m, String(r[k] ?? '').slice(0, 50).length), k.length);
        return { wch: Math.min(48, Math.max(12, maxVal + 3)) };
      });
    }
    if (sh.rows.length > 0) {
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
      ws['!autofilter'] = { ref: XLSX.utils.encode_range(range) };
    }
    XLSX.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

function parseUploadedWorkbook(fileBase64: string): XLSX.WorkBook {
  const cleanB64 = String(fileBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
  const buf = Buffer.from(cleanB64, 'base64');
  return XLSX.read(buf, { type: 'buffer' });
}

// Export Product Catalog Master (.xlsx)
router.get('/products/export-excel', async (req: Request, res: Response) => {
  try {
    const status = String(req.query.status || 'all').toLowerCase();
    const whereClause: any = {};
    if (status === 'active') whereClause.isActive = true;
    else if (status === 'deactivated') whereClause.isActive = false;

    const products = await prisma.productMaster.findMany({
      where: whereClause,
      orderBy: [{ isActive: 'desc' }, { category: 'asc' }, { itemCode: 'asc' }]
    });

    const rows = products.map((p) => {
      let meta: Record<string, any> = {};
      if (p.specsJson) {
        try { meta = JSON.parse(p.specsJson); } catch { meta = { technicalScope: p.specsJson }; }
      }
      return {
        'Record ID (Do Not Edit)': p.id,
        'Item Code *': p.itemCode,
        'Equipment Model Name *': p.name,
        'Category *': p.category,
        'HSN Code': p.hsnCode || '',
        'Base Rate (INR)': Number(p.basePrice || 0),
        'GST Rate (%)': Number(p.gstRate || 18),
        'Unit': p.unit || 'Unit',
        'Factory Stock': Number(p.stockQuantity || 0),
        'Reorder Level': Number(p.reorderLevel || 2),
        'Active (YES/NO)': p.isActive ? 'YES' : 'NO',
        'Brand': meta.brand || '',
        'Model Number': meta.modelNumber || '',
        'ERP Code': meta.erpCode || '',
        'Load Capacity': meta.loadCapacity || '',
        'Lift / Travel Height': meta.liftHeight || '',
        'Dimensions / Footprint': meta.dimensions || '',
        'Power Supply / Drive': meta.powerSupply || '',
        'Technical Description': p.description || '',
        'Key Highlights': meta.keyHighlights || '',
        'Legacy / Prev Description': p.legacyDescription || '',
        'Deactivated Reason': p.deactivatedReason || ''
      };
    });

    const instructions = [
      { Step: 1, Rule: 'Keep "Record ID (Do Not Edit)" unchanged when updating existing products so no quotes or BOM links break.' },
      { Step: 2, Rule: 'To add a NEW product, leave "Record ID (Do Not Edit)" blank and enter a unique "Item Code *" and "Equipment Model Name *".' },
      { Step: 3, Rule: 'Use "YES" or "NO" in "Active (YES/NO)" to move products between Live Sales Catalog and Deactivated / Legacy Fleet.' },
      { Step: 4, Rule: 'Save this file as .xlsx (or .csv) and upload it using "Upload / Re-Import Excel" in Master Data Hub -> Products.' }
    ];

    const buf = buildXlsxBuffer([
      { name: 'Products Master', rows },
      { name: 'Instructions', rows: instructions, widths: [8, 105] }
    ]);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Aguatech_Product_Master_${status}.xlsx"`);
    return res.send(buf);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Re-Import / Bulk Update Product Catalog Master (.xlsx / .xls / .csv)
router.post('/products/import-excel', async (req: Request, res: Response) => {
  try {
    const { fileBase64 } = req.body || {};
    if (!fileBase64) {
      return res.status(400).json({ error: 'Please select a valid .xlsx, .xls, or .csv file.' });
    }
    const wb = parseUploadedWorkbook(fileBase64);
    const dataSheetName =
      wb.SheetNames.find((n) => n.toLowerCase().includes('product')) ||
      wb.SheetNames.find((n) => !n.toLowerCase().includes('instruction')) ||
      wb.SheetNames[0];
    const ws = wb.Sheets[dataSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });

    let updated = 0;
    let created = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        const recordId = pickExcelCol(r, ['Record ID', 'ID']);
        const itemCode = pickExcelCol(r, ['Item Code', 'ItemCode', 'Code']);
        const name = pickExcelCol(r, ['Equipment Model Name', 'Equipment Model', 'Name', 'Product Name']);

        if (!itemCode && !recordId) {
          skipped++;
          continue;
        }

        let existing: any = null;
        if (recordId) {
          existing = await prisma.productMaster.findUnique({ where: { id: recordId } }).catch(() => null);
        }
        if (!existing && itemCode) {
          existing = await prisma.productMaster.findUnique({ where: { itemCode } }).catch(() => null);
        }

        const category = pickExcelCol(r, ['Category']);
        const hsnCode = pickExcelCol(r, ['HSN Code', 'HSN']);
        const baseRateRaw = pickExcelCol(r, ['Base Rate', 'Base Price', 'Rate', 'Price']);
        const gstRaw = pickExcelCol(r, ['GST Rate', 'GST']);
        const unit = pickExcelCol(r, ['Unit', 'UOM']);
        const stockRaw = pickExcelCol(r, ['Factory Stock', 'Stock Quantity', 'Stock']);
        const reorderRaw = pickExcelCol(r, ['Reorder Level']);
        const activeStr = pickExcelCol(r, ['Active']);
        const brand = pickExcelCol(r, ['Brand']);
        const modelNumber = pickExcelCol(r, ['Model Number', 'Model']);
        const erpCode = pickExcelCol(r, ['ERP Code']);
        const loadCapacity = pickExcelCol(r, ['Load Capacity', 'Capacity']);
        const liftHeight = pickExcelCol(r, ['Lift / Travel Height', 'Lift Height', 'Travel Height']);
        const dimensions = pickExcelCol(r, ['Dimensions / Footprint', 'Dimensions']);
        const powerSupply = pickExcelCol(r, ['Power Supply / Drive', 'Power Supply']);
        const description = pickExcelCol(r, ['Technical Description', 'Description']);
        const keyHighlights = pickExcelCol(r, ['Key Highlights', 'Highlights']);
        const legacyDescription = pickExcelCol(r, ['Legacy / Prev Description', 'Legacy Description']);
        const deactivatedReason = pickExcelCol(r, ['Deactivated Reason']);
        const oldItemName = pickExcelCol(r, ['Old Item Name']);
        const oldSystemDescription = pickExcelCol(r, ['Old System Description (Specs)', 'Old System Description', 'Old Specs']);
        const oldCapacity = pickExcelCol(r, ['Old Capacity']);
        const oldMake = pickExcelCol(r, ['Old Make']);

        let prevMeta: Record<string, any> = {};
        if (existing?.specsJson) {
          try { prevMeta = JSON.parse(existing.specsJson); } catch { prevMeta = { technicalScope: existing.specsJson }; }
        }
        const nextMeta: Record<string, any> = {
          ...prevMeta,
          ...(brand !== undefined ? { brand } : {}),
          ...(modelNumber !== undefined ? { modelNumber } : {}),
          ...(erpCode !== undefined ? { erpCode } : {}),
          ...(loadCapacity !== undefined ? { loadCapacity } : {}),
          ...(liftHeight !== undefined ? { liftHeight } : {}),
          ...(dimensions !== undefined ? { dimensions } : {}),
          ...(powerSupply !== undefined ? { powerSupply } : {}),
          ...(keyHighlights !== undefined ? { keyHighlights } : {}),
          ...(oldItemName ? { oldItemName } : {}),
          ...(oldSystemDescription ? { oldSystemDescription } : {}),
          ...(oldCapacity ? { oldCapacity } : {}),
          ...(oldMake ? { oldMake } : {})
        };

        if (existing) {
          const nextActive = parseExcelBool(activeStr, existing.isActive);
          await prisma.productMaster.update({
            where: { id: existing.id },
            data: {
              ...(itemCode ? { itemCode } : {}),
              ...(name ? { name } : {}),
              ...(category ? { category } : {}),
              ...(hsnCode !== undefined ? { hsnCode } : {}),
              ...(baseRateRaw !== undefined && !isNaN(Number(baseRateRaw)) ? { basePrice: Number(baseRateRaw) } : {}),
              ...(gstRaw !== undefined && !isNaN(Number(gstRaw)) ? { gstRate: Number(gstRaw) } : {}),
              ...(unit ? { unit } : {}),
              ...(stockRaw !== undefined && !isNaN(Number(stockRaw)) ? { stockQuantity: Math.max(0, Math.round(Number(stockRaw))) } : {}),
              ...(reorderRaw !== undefined && !isNaN(Number(reorderRaw)) ? { reorderLevel: Math.max(0, Math.round(Number(reorderRaw))) } : {}),
              ...(description !== undefined ? { description } : {}),
              ...(legacyDescription !== undefined ? { legacyDescription } : {}),
              isActive: nextActive,
              deactivatedAt: nextActive ? null : (existing.deactivatedAt || new Date()),
              deactivatedReason: nextActive ? null : (deactivatedReason || existing.deactivatedReason || 'Deactivated via Excel Master Import'),
              specsJson: JSON.stringify(nextMeta)
            }
          });
          updated++;
        } else {
          if (!itemCode || !name) {
            skipped++;
            errors.push(`Row ${i + 2}: Both "Item Code" and "Equipment Model Name" are required to create a new product.`);
            continue;
          }
          const nextActive = parseExcelBool(activeStr, true);
          await prisma.productMaster.create({
            data: {
              itemCode,
              name,
              category: category || 'MATERIAL_HANDLING',
              hsnCode: hsnCode || '8427',
              basePrice: baseRateRaw !== undefined && !isNaN(Number(baseRateRaw)) ? Number(baseRateRaw) : 0,
              gstRate: gstRaw !== undefined && !isNaN(Number(gstRaw)) ? Number(gstRaw) : 18,
              unit: unit || 'Unit',
              stockQuantity: stockRaw !== undefined && !isNaN(Number(stockRaw)) ? Math.max(0, Math.round(Number(stockRaw))) : 0,
              reorderLevel: reorderRaw !== undefined && !isNaN(Number(reorderRaw)) ? Math.max(0, Math.round(Number(reorderRaw))) : 2,
              description: description || name,
              legacyDescription: legacyDescription || null,
              isActive: nextActive,
              deactivatedAt: nextActive ? null : new Date(),
              deactivatedReason: nextActive ? null : (deactivatedReason || 'Imported as inactive'),
              specsJson: JSON.stringify(nextMeta)
            }
          });
          created++;
        }
      } catch (rowErr: any) {
        errors.push(`Row ${i + 2}: ${rowErr.message}`);
      }
    }

    EquipmentMatcherService.refreshFromDatabase().catch(() => {});
    return res.json({
      success: true,
      totalRows: rows.length,
      updated,
      created,
      skipped,
      errors
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Export Customer Master & Multi-Plant Delivery Sites (.xlsx)
router.get('/customers/export-excel', async (_req: Request, res: Response) => {
  try {
    const customers = await prisma.customerMaster.findMany({
      orderBy: { companyName: 'asc' },
      include: { shippingAddresses: { orderBy: [{ isDefault: 'desc' }, { plantName: 'asc' }] } }
    });

    const customerRows = customers.map((c) => ({
      'Customer ID (Do Not Edit)': c.id,
      'Customer Code': c.customerCode,
      'Company Name *': c.companyName,
      'Primary Contact': c.contactPerson,
      'Email': c.email || '',
      'Phone *': c.phone,
      'GSTIN': c.gstin || '',
      'PAN': c.pan || '',
      'Billing Address *': c.billingAddress,
      'City *': c.city,
      'State *': c.state,
      'Pincode': c.pincode || '',
      'State Code': c.stateCode || 'MH',
      'Payment Terms': c.paymentTerms || '',
      'Credit Limit Days': Number(c.creditLimitDays || 30),
      'TAN': c.tan || ''
    }));

    const plantRows: Record<string, any>[] = [];
    for (const c of customers) {
      for (const sa of c.shippingAddresses || []) {
        plantRows.push({
          'Plant ID (Do Not Edit)': sa.id,
          'Customer Code': c.customerCode,
          'Company Name *': c.companyName,
          'Plant / Site Name *': sa.plantName,
          'Site Address *': sa.address,
          'City': sa.city,
          'State': sa.state,
          'Pincode': sa.pincode || '',
          'State Code': sa.stateCode || 'MH',
          'Branch GSTIN': sa.branchGstin || '',
          'Site Contact Name': sa.siteContactName || '',
          'Site Phone': sa.sitePhone || '',
          'Plant Emails (Comma Separated)': sa.plantEmails || '',
          'Default (YES/NO)': sa.isDefault ? 'YES' : 'NO'
        });
      }
    }

    const instructions = [
      { Step: 1, Rule: 'Sheet "Customers": Keep "Customer ID (Do Not Edit)" intact when correcting existing accounts. Leave ID blank to add a new customer.' },
      { Step: 2, Rule: 'Sheet "Plants & Sites": Keep "Plant ID (Do Not Edit)" intact when updating plant addresses, contacts, GSTIN, or Plant Emails.' },
      { Step: 3, Rule: 'To add a new Plant for an existing Company, leave "Plant ID" blank and enter matching "Customer Code" or exact "Company Name *".' },
      { Step: 4, Rule: 'Upload the saved .xlsx file back via "Upload / Re-Import Excel" in Master Data Hub -> Customers & Sites.' }
    ];

    const buf = buildXlsxBuffer([
      { name: 'Customers', rows: customerRows },
      { name: 'Plants & Sites', rows: plantRows },
      { name: 'Instructions', rows: instructions, widths: [8, 110] }
    ]);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Aguatech_Customer_And_Plants_Master.xlsx"');
    return res.send(buf);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Re-Import / Bulk Update Customer Master & Multi-Plant Delivery Sites (.xlsx / .xls / .csv)
router.post('/customers/import-excel', async (req: Request, res: Response) => {
  try {
    const { fileBase64 } = req.body || {};
    if (!fileBase64) {
      return res.status(400).json({ error: 'Please select a valid .xlsx, .xls, or .csv file.' });
    }
    const wb = parseUploadedWorkbook(fileBase64);
    const custSheetName =
      wb.SheetNames.find((n) => n.toLowerCase().includes('customer')) ||
      wb.SheetNames.find((n) => !n.toLowerCase().includes('plant') && !n.toLowerCase().includes('instruction')) ||
      wb.SheetNames[0];
    const plantSheetName = wb.SheetNames.find((n) => n.toLowerCase().includes('plant'));

    const custRows = custSheetName ? XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[custSheetName], { defval: '' }) : [];
    const plantRows = plantSheetName ? XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[plantSheetName], { defval: '' }) : [];

    let customersUpdated = 0;
    let customersCreated = 0;
    let plantsUpdated = 0;
    let plantsCreated = 0;
    const errors: string[] = [];

    for (let i = 0; i < custRows.length; i++) {
      const r = custRows[i];
      try {
        const custId = pickExcelCol(r, ['Customer ID', 'ID']);
        const customerCode = pickExcelCol(r, ['Customer Code', 'Code']);
        const companyName = pickExcelCol(r, ['Company Name', 'Company', 'Account Name']);
        if (!companyName && !custId && !customerCode) continue;

        let existing: any = null;
        if (custId) existing = await prisma.customerMaster.findUnique({ where: { id: custId } }).catch(() => null);
        if (!existing && customerCode) existing = await prisma.customerMaster.findUnique({ where: { customerCode } }).catch(() => null);
        if (!existing && companyName) {
          existing = await prisma.customerMaster.findFirst({ where: { companyName } }).catch(() => null);
        }

        const contactPerson = pickExcelCol(r, ['Primary Contact', 'Contact Person', 'Contact']);
        const email = pickExcelCol(r, ['Email', 'Primary Email']);
        const phone = pickExcelCol(r, ['Phone', 'Mobile']);
        const gstin = pickExcelCol(r, ['GSTIN', 'GST No', 'GST']);
        const pan = pickExcelCol(r, ['PAN', 'PAN No']);
        const billingAddress = pickExcelCol(r, ['Billing Address', 'Address']);
        const city = pickExcelCol(r, ['City']);
        const state = pickExcelCol(r, ['State']);
        const pincode = pickExcelCol(r, ['Pincode', 'Pin']);
        const stateCode = pickExcelCol(r, ['State Code']);
        const paymentTerms = pickExcelCol(r, ['Payment Terms']);
        const creditRaw = pickExcelCol(r, ['Credit Limit Days', 'Credit Days']);
        const tan = pickExcelCol(r, ['TAN']);

        if (existing) {
          await prisma.customerMaster.update({
            where: { id: existing.id },
            data: {
              ...(companyName ? { companyName } : {}),
              ...(contactPerson ? { contactPerson } : {}),
              ...(email !== undefined ? { email: email || null } : {}),
              ...(phone ? { phone } : {}),
              ...(gstin !== undefined ? { gstin: gstin || null } : {}),
              ...(pan !== undefined ? { pan: pan || null } : {}),
              ...(billingAddress ? { billingAddress } : {}),
              ...(city ? { city } : {}),
              ...(state ? { state } : {}),
              ...(pincode !== undefined ? { pincode: pincode || null } : {}),
              ...(stateCode ? { stateCode } : {}),
              ...(paymentTerms !== undefined ? { paymentTerms: paymentTerms || null } : {}),
              ...(creditRaw !== undefined && !isNaN(Number(creditRaw)) ? { creditLimitDays: Math.max(0, Math.round(Number(creditRaw))) } : {}),
              ...(tan !== undefined ? { tan: tan || null } : {})
            }
          });
          customersUpdated++;
        } else {
          if (!companyName) {
            errors.push(`Customers Row ${i + 2}: Company Name is required to create a customer.`);
            continue;
          }
          const count = await prisma.customerMaster.count();
          const generatedCode = customerCode || `CUST-${String(count + 1).padStart(3, '0')}`;
          await prisma.customerMaster.create({
            data: {
              customerCode: generatedCode,
              companyName,
              contactPerson: contactPerson || companyName,
              email: email || null,
              phone: phone || '9822000000',
              gstin: gstin || null,
              pan: pan || (gstin && gstin.length >= 12 ? gstin.slice(2, 12) : null),
              billingAddress: billingAddress || `${city || 'Pune'}, ${state || 'Maharashtra'}`,
              city: city || 'Pune',
              state: state || 'Maharashtra',
              pincode: pincode || null,
              stateCode: stateCode || 'MH',
              paymentTerms: paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI',
              creditLimitDays: creditRaw !== undefined && !isNaN(Number(creditRaw)) ? Math.max(0, Math.round(Number(creditRaw))) : 30,
              tan: tan || null
            }
          });
          customersCreated++;
        }
      } catch (rowErr: any) {
        errors.push(`Customers Row ${i + 2}: ${rowErr.message}`);
      }
    }

    for (let i = 0; i < plantRows.length; i++) {
      const r = plantRows[i];
      try {
        const plantId = pickExcelCol(r, ['Plant ID', 'Site ID', 'ID']);
        const customerCode = pickExcelCol(r, ['Customer Code', 'Code']);
        const companyName = pickExcelCol(r, ['Company Name', 'Company']);
        const plantName = pickExcelCol(r, ['Plant / Site Name', 'Plant Name', 'Site Name']);
        const address = pickExcelCol(r, ['Site Address', 'Address']);
        if (!plantId && !plantName) continue;

        let existingPlant: any = null;
        if (plantId) {
          existingPlant = await prisma.customerShippingAddress.findUnique({ where: { id: plantId } }).catch(() => null);
        }

        let parentCust: any = null;
        if (!existingPlant) {
          if (customerCode) parentCust = await prisma.customerMaster.findUnique({ where: { customerCode } }).catch(() => null);
          if (!parentCust && companyName) parentCust = await prisma.customerMaster.findFirst({ where: { companyName } }).catch(() => null);
          if (!parentCust) {
            errors.push(`Plants Row ${i + 2}: Could not find parent customer "${companyName || customerCode || ''}".`);
            continue;
          }
          if (plantName) {
            existingPlant = await prisma.customerShippingAddress.findFirst({
              where: { customerId: parentCust.id, plantName }
            }).catch(() => null);
          }
        }

        const city = pickExcelCol(r, ['City']);
        const state = pickExcelCol(r, ['State']);
        const pincode = pickExcelCol(r, ['Pincode', 'Pin']);
        const stateCode = pickExcelCol(r, ['State Code']);
        const branchGstin = pickExcelCol(r, ['Branch GSTIN', 'GSTIN']);
        const siteContactName = pickExcelCol(r, ['Site Contact Name', 'Contact']);
        const sitePhone = pickExcelCol(r, ['Site Phone', 'Phone']);
        const plantEmailsRaw = pickExcelCol(r, ['Plant Emails', 'Emails', 'Email']);
        const defaultRaw = pickExcelCol(r, ['Default']);

        if (existingPlant) {
          await prisma.customerShippingAddress.update({
            where: { id: existingPlant.id },
            data: {
              ...(plantName ? { plantName } : {}),
              ...(address ? { address } : {}),
              ...(city ? { city } : {}),
              ...(state ? { state } : {}),
              ...(pincode !== undefined ? { pincode: pincode || null } : {}),
              ...(stateCode ? { stateCode } : {}),
              ...(branchGstin !== undefined ? { branchGstin: branchGstin || null } : {}),
              ...(siteContactName !== undefined ? { siteContactName: siteContactName || null } : {}),
              ...(sitePhone !== undefined ? { sitePhone: sitePhone || null } : {}),
              ...(plantEmailsRaw !== undefined ? { plantEmails: normalizePlantEmails(plantEmailsRaw) } : {}),
              ...(defaultRaw !== undefined ? { isDefault: parseExcelBool(defaultRaw, existingPlant.isDefault) } : {})
            }
          });
          plantsUpdated++;
        } else if (parentCust) {
          await prisma.customerShippingAddress.create({
            data: {
              customerId: parentCust.id,
              plantName: plantName || 'Plant Site',
              address: address || parentCust.billingAddress,
              city: city || parentCust.city || 'Pune',
              state: state || parentCust.state || 'Maharashtra',
              pincode: pincode || null,
              stateCode: stateCode || parentCust.stateCode || 'MH',
              branchGstin: branchGstin || parentCust.gstin || null,
              siteContactName: siteContactName || null,
              sitePhone: sitePhone || null,
              plantEmails: normalizePlantEmails(plantEmailsRaw),
              isDefault: parseExcelBool(defaultRaw, false)
            }
          });
          plantsCreated++;
        }
      } catch (rowErr: any) {
        errors.push(`Plants Row ${i + 2}: ${rowErr.message}`);
      }
    }

    return res.json({
      success: true,
      customersUpdated,
      customersCreated,
      plantsUpdated,
      plantsCreated,
      errors
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
