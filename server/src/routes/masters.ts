import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// ==========================================
// 1. CUSTOMER MASTER & SHIPPING ADDRESSES
// ==========================================
router.get('/customers', async (_req: Request, res: Response) => {
  try {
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

// Add Shipping Address to Customer
router.post('/customers/:id/shipping-addresses', async (req: Request, res: Response) => {
  try {
    const { plantName, address, city, state, pincode, stateCode, branchGstin, siteContactName, sitePhone, isDefault } = req.body;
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
        isDefault: Boolean(isDefault)
      }
    });
    return res.status(201).json({ shippingAddress: sa });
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

// ==========================================
// 3. PRODUCT & SPARE PARTS MASTER
// ==========================================
router.get('/products', async (_req: Request, res: Response) => {
  try {
    const products = await prisma.productMaster.findMany({
      orderBy: { name: 'asc' },
      include: { boms: true, serialNumbers: true }
    });
    return res.json({ products });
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

    return res.status(201).json({ product });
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
    const partCode = `SPR-${String(count + 1).padStart(3, '0')}`;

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

export default router;
