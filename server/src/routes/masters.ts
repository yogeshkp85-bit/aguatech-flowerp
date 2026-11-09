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
      // Handles Udyog / Tally Sundry Debtors
      for (const r of rows) {
        try {
          const companyName = r['Company Name'] || r['CUSTOMER'] || r['AC_NAME'] || r['Customer Name'] || r['NAME'];
          if (!companyName) continue;

          const gstin = r['GSTIN'] || r['GST_NO'] || r['Customer GST No'] || r['GST'];
          const billingAddress = r['Billing Address'] || r['ADDRESS'] || r['Address'] || 'Wagholi, Pune';
          const city = r['City'] || r['CITY'] || 'Pune';
          const state = r['State'] || r['STATE'] || 'Maharashtra';
          const contactPerson = r['Contact Person'] || r['CONTACT_PERSON'] || r['Contact'] || companyName;
          const phone = r['Phone'] || r['PHONE'] || r['Mobile'] || r['Contact Number'];
          const email = r['Email'] || r['EMAIL'] || r['Mail Id'];
          const creditDays = Number(r['Credit Days'] || r['CR_DAYS'] || 30);

          const count = await prisma.customerMaster.count();
          const customerCode = r['Customer Code'] || r['AC_CODE'] || `CUST-${String(count + 1).padStart(3, '0')}`;

          await prisma.customerMaster.upsert({
            where: { customerCode },
            update: {
              companyName,
              contactPerson,
              phone: phone ? String(phone) : undefined,
              email,
              gstin,
              billingAddress,
              city,
              state,
              creditLimitDays: creditDays
            },
            create: {
              customerCode,
              companyName,
              contactPerson,
              phone: phone ? String(phone) : undefined,
              email,
              gstin,
              billingAddress,
              city,
              state,
              creditLimitDays: creditDays
            }
          });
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

export default router;
