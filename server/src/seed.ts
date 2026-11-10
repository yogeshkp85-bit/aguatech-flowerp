import { prisma } from './db';
import { seedProjectsAndProcesses } from './scripts/seedProjectsAndProcesses';

export async function seed() {
  console.log('🌱 Seeding Aguatech Enterprise Master Data, CRM & ERP...');

  // 1. Seed Units of Measurement (UOM)
  const uoms = [
    { code: 'NOS', name: 'Numbers / Pieces', isDecimalAllowed: false },
    { code: 'SET', name: 'Complete Sets', isDecimalAllowed: false },
    { code: 'MTR', name: 'Running Meters', isDecimalAllowed: true },
    { code: 'KG', name: 'Kilograms', isDecimalAllowed: true },
    { code: 'LTR', name: 'Liters (Hydraulic Oil)', isDecimalAllowed: true },
    { code: 'PAIR', name: 'Pairs (Forks/Rollers)', isDecimalAllowed: false },
    { code: 'MT', name: 'Metric Tons (Raw Steel)', isDecimalAllowed: true }
  ];

  for (const u of uoms) {
    await prisma.uomMaster.upsert({
      where: { code: u.code },
      update: u,
      create: u
    });
  }

  // 2. Seed Payment Terms Master
  const paymentTerms = [
    {
      termCode: 'ADV-100',
      name: '100% Advance Payment',
      advancePercentage: 100,
      balanceDays: 0,
      description: '100% payment against Proforma Invoice prior to manufacturing / dispatch'
    },
    {
      termCode: 'ADV-50-PDI-50',
      name: '50% Advance with PO, 50% Against PDI',
      advancePercentage: 50,
      balanceDays: 0,
      description: '50% mobilization advance with Purchase Order, 50% balance against Pre-Dispatch Inspection (PDI) before factory dispatch'
    },
    {
      termCode: 'ADV-30-PDI-60-10',
      name: '30% Advance, 60% PDI, 10% Post Commissioning',
      advancePercentage: 30,
      balanceDays: 30,
      description: '30% Advance with PO, 60% Against PDI, 10% Retention payable within 30 days of site Erection & Commissioning'
    },
    {
      termCode: 'NET-30',
      name: '30 Days Net Credit from Delivery',
      advancePercentage: 0,
      balanceDays: 30,
      description: '30 days clean credit from date of material receipt at customer works'
    },
    {
      termCode: 'LC-SIGHT',
      name: '100% Irrevocable Letter of Credit (LC)',
      advancePercentage: 0,
      balanceDays: 0,
      description: '100% Irrevocable LC at sight from a Nationalized / Scheduled Commercial Bank'
    }
  ];

  for (const pt of paymentTerms) {
    await prisma.paymentTermMaster.upsert({
      where: { termCode: pt.termCode },
      update: pt,
      create: pt
    });
  }

  // 3. Seed Delivery Terms / Incoterms Master
  const deliveryTerms = [
    {
      termCode: 'EXW',
      name: 'Ex-Works Wagholi Pune',
      incoterm: 'ExW',
      freightResponsibility: 'BUYER',
      unloadingScope: 'BUYER',
      description: 'Machinery delivered at Aguatech Wagholi works. Loading arranged by seller; freight, transit insurance, and destination unloading are in buyer scope.'
    },
    {
      termCode: 'FOR-DEST',
      name: 'Free on Road (FOR) Destination',
      incoterm: 'DAP',
      freightResponsibility: 'SELLER',
      unloadingScope: 'BUYER',
      description: 'Freight and transit insurance paid by Aguatech up to client site gate. Unloading and shifting into plant are in buyer scope.'
    },
    {
      termCode: 'DOOR-DELIV-TO-PAY',
      name: 'Door Delivery - Freight To Pay (LR Basis)',
      incoterm: 'FCA',
      freightResponsibility: 'BUYER',
      unloadingScope: 'BUYER',
      description: 'Dispatched through approved transporter. Actual freight charges paid directly by buyer to transporter at time of delivery against LR.'
    },
    {
      termCode: 'DOOR-DELIV-PAID',
      name: 'Door Delivery - Freight Prepaid & Charged in Invoice',
      incoterm: 'CPT',
      freightResponsibility: 'SELLER',
      unloadingScope: 'BUYER',
      description: 'Freight prepaid by seller and included as a taxable freight line item on GST Tax Invoice.'
    }
  ];

  for (const dt of deliveryTerms) {
    await prisma.deliveryTermMaster.upsert({
      where: { termCode: dt.termCode },
      update: dt,
      create: dt
    });
  }

  // 4. Seed Transporter Master
  const transporters = [
    {
      transporterCode: 'TRN-001',
      name: 'VRL Logistics Ltd.',
      gstin: '29AAACV2234P1Z4',
      contactPerson: 'Kailash Patil (Branch Manager)',
      phone: '+91-9822123456',
      email: 'pune.wagholi@vrllogistics.com',
      branchGodownAddress: 'Survey No. 45, Pune-Nagar Road, Wagholi, Pune - 412207',
      trackingUrl: 'https://www.vrlgroup.in/track.aspx'
    },
    {
      transporterCode: 'TRN-002',
      name: 'SafeXpress India Pvt. Ltd.',
      gstin: '27AAACS4321Q1Z9',
      contactPerson: 'Deepak Deshmukh',
      phone: '+91-9850234567',
      email: 'pune.hub@safexpress.com',
      branchGodownAddress: 'Logistics Park, Chakan MIDC Phase 2, Pune - 410501',
      trackingUrl: 'https://www.safexpress.com/track'
    },
    {
      transporterCode: 'TRN-003',
      name: 'TCI Freight (Transport Corporation of India)',
      gstin: '27AAACT0022M1ZM',
      contactPerson: 'Sanjay Shinde',
      phone: '+91-9890345678',
      email: 'pune@tcifreight.in',
      branchGodownAddress: 'Plot 12, Transport Nagar, Nigdi, Pune - 411044',
      trackingUrl: 'https://tcifreight.in/tracking'
    }
  ];

  for (const tr of transporters) {
    await prisma.transporterMaster.upsert({
      where: { transporterCode: tr.transporterCode },
      update: tr,
      create: tr
    });
  }

  // 5. Seed Customer Master with Multi-Shipping Addresses & Contact Persons
  const customers = [
    {
      customerCode: 'CUST-001',
      companyName: 'Tata AutoComp Systems Ltd.',
      contactPerson: 'Sanjay Deshmukh',
      email: 'sanjay.deshmukh@tataautocomp.com',
      phone: '+91-9881023456',
      gstin: '27AAACT2727Q1ZT',
      pan: 'AAACT2727Q',
      billingAddress: 'Plot No. 28, Hinjawadi Phase 2, Pune - 411057',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411057',
      stateCode: 'MH',
      paymentTerms: '50% Advance with PO, 50% Before Dispatch Against PDI',
      creditLimitDays: 45,
      shippingAddresses: [
        {
          plantName: 'Chakan Plant 4 (Assembly & Logistics Unit)',
          address: 'Plot A-12, Chakan Industrial Area Phase 1, Pune - 410501',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '410501',
          stateCode: 'MH',
          siteContactName: 'Mahendra Shinde (Store Head)',
          sitePhone: '+91-9881023457',
          isDefault: true
        },
        {
          plantName: 'Talegaon Stamping & Tooling Plant',
          address: 'Gat No. 402, Talegaon MIDC, Floriculture SEZ Road, Pune - 410507',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '410507',
          stateCode: 'MH',
          siteContactName: 'Prashant Patil',
          sitePhone: '+91-9881023458',
          isDefault: false
        }
      ],
      contactPersons: [
        {
          name: 'Sanjay Deshmukh',
          designation: 'General Manager - Capital Equipment Procurement',
          department: 'PROCUREMENT',
          phone: '+91-9881023456',
          email: 'sanjay.deshmukh@tataautocomp.com',
          isPrimary: true
        },
        {
          name: 'Nitin Kulkarni',
          designation: 'Assistant Manager - Plant Maintenance',
          department: 'MAINTENANCE',
          phone: '+91-9881023459',
          email: 'nitin.k@tataautocomp.com',
          isPrimary: false
        }
      ]
    },
    {
      customerCode: 'CUST-002',
      companyName: 'Mahindra Logistics Ltd.',
      contactPerson: 'Amitabh Verma',
      email: 'verma.amitabh@mahindralogistics.com',
      phone: '+91-9822301760',
      gstin: '27AABCM8282P1ZB',
      pan: 'AABCM8282P',
      billingAddress: 'Logistics Park, Chakan Talegaon Road, Mahalunge, Pune - 410501',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '410501',
      stateCode: 'MH',
      paymentTerms: '50% Advance with PO, 50% Against Delivery',
      creditLimitDays: 30,
      shippingAddresses: [
        {
          plantName: 'Bay 6 Regional Fulfillment Center',
          address: 'Logistics Bay 6, Talegaon Industrial Corridor, Pune - 410507',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '410507',
          stateCode: 'MH',
          siteContactName: 'Rahul Joshi',
          sitePhone: '+91-9822301761',
          isDefault: true
        }
      ],
      contactPersons: [
        {
          name: 'Amitabh Verma',
          designation: 'Vice President - Warehouse Automation & Ops',
          department: 'MANAGEMENT',
          phone: '+91-9822301760',
          email: 'verma.amitabh@mahindralogistics.com',
          isPrimary: true
        }
      ]
    },
    {
      customerCode: 'CUST-003',
      companyName: 'Praneeja Engineering Private Limited',
      contactPerson: 'Kishore Patil',
      email: 'praneeja@rediffmail.com',
      phone: '+91-9822301760',
      gstin: '27AABCP9404M1ZN',
      pan: 'AABCP9404M',
      billingAddress: 'Arihant Bungalow, D.P Road, Kothrud, Pune - 411038',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411038',
      stateCode: 'MH',
      paymentTerms: '100% Against Proforma Prior to Dispatch',
      creditLimitDays: 15,
      shippingAddresses: [
        {
          plantName: 'Bhosari Manufacturing Works',
          address: 'Plot 14, S-Block MIDC Bhosari, Pune - 411026',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411026',
          stateCode: 'MH',
          siteContactName: 'Kishore Patil',
          sitePhone: '+91-9822301760',
          isDefault: true
        }
      ],
      contactPersons: [
        {
          name: 'Kishore Patil',
          designation: 'Managing Director',
          department: 'MANAGEMENT',
          phone: '+91-9822301760',
          email: 'praneeja@rediffmail.com',
          isPrimary: true
        }
      ]
    }
  ];

  for (const c of customers) {
    const { shippingAddresses, contactPersons, ...customerData } = c;
    const createdCust = await prisma.customerMaster.upsert({
      where: { customerCode: customerData.customerCode },
      update: customerData,
      create: customerData
    });

    if (shippingAddresses) {
      for (const sa of shippingAddresses) {
        await prisma.customerShippingAddress.create({
          data: {
            customerId: createdCust.id,
            ...sa
          }
        });
      }
    }

    if (contactPersons) {
      for (const cp of contactPersons) {
        await prisma.customerContactPerson.create({
          data: {
            customerId: createdCust.id,
            ...cp
          }
        });
      }
    }
  }

  // 6. Seed Vendor Master
  const vendors = [
    {
      vendorCode: 'VEND-001',
      companyName: 'Jindal Steel & Power Ltd.',
      contactPerson: 'Ramesh Kulkarni',
      email: 'sales.pune@jindalsteel.com',
      phone: '+91-9890123456',
      gstin: '27AAACJ1234F1Z1',
      category: 'STEEL',
      address: 'Plot 18, Marketyard Industrial Zone, Pune - 411037',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '45 Days Credit from MRN'
    },
    {
      vendorCode: 'VEND-002',
      companyName: 'Wipro Infrastructure Engineering Ltd. (Hydraulics)',
      contactPerson: 'Suresh Menon',
      email: 'hydraulics@wipro.com',
      phone: '+91-9845012345',
      gstin: '29AAACW1234P1Z2',
      category: 'HYDRAULICS',
      address: 'Peenya Industrial Area Phase 2, Bengaluru - 560058',
      city: 'Bengaluru',
      state: 'Karnataka',
      paymentTerms: '30 Days Credit from MRN'
    },
    {
      vendorCode: 'VEND-003',
      companyName: 'Curtis Instruments India Pvt. Ltd.',
      contactPerson: 'Nitin Joshi',
      email: 'sales@curtisinst.in',
      phone: '+91-9823055443',
      gstin: '27AAACC4321R1Z8',
      category: 'ELECTRICAL',
      address: 'Gat No. 345, Kharabwadi, Chakan, Pune - 410501',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '30 Days Credit'
    }
  ];

  for (const v of vendors) {
    await prisma.vendorMaster.upsert({
      where: { vendorCode: v.vendorCode },
      update: v,
      create: v
    });
  }

  // 7. Seed Spare Parts Master
  const spares = [
    {
      partCode: 'SPR-001',
      name: 'Hydraulic Cylinder Seal Kit (PU + NBR 80mm Bore)',
      compatibleMachines: 'Electric Stacker 1.5T, Scissor Lift 12m',
      hsnCode: '8484',
      unitCost: 1850,
      sellingPrice: 3800,
      stockQuantity: 25,
      shelfLocation: 'Rack A-01'
    },
    {
      partCode: 'SPR-002',
      name: 'Heavy Duty Polyurethane Drive Wheel (250 x 80mm)',
      compatibleMachines: 'Material Handling Electric Stacker',
      hsnCode: '8431',
      unitCost: 5200,
      sellingPrice: 8900,
      stockQuantity: 12,
      shelfLocation: 'Rack B-03'
    },
    {
      partCode: 'SPR-003',
      name: 'Curtis Throttle Butterfly Handle Assembly',
      compatibleMachines: 'Electric Stacker, Battery Pallet Truck',
      hsnCode: '8537',
      unitCost: 6500,
      sellingPrice: 11200,
      stockQuantity: 8,
      shelfLocation: 'Rack C-02'
    },
    {
      partCode: 'SPR-004',
      name: 'Hydraulic Solenoid Lowering Valve 24V DC',
      compatibleMachines: 'Hydraulic Power Pack (Stackers & Scissor Lifts)',
      hsnCode: '8481',
      unitCost: 3200,
      sellingPrice: 5800,
      stockQuantity: 18,
      shelfLocation: 'Rack D-01'
    }
  ];

  for (const sp of spares) {
    await prisma.sparePartMaster.upsert({
      where: { partCode: sp.partCode },
      update: sp,
      create: sp
    });
  }

  // 8. Seed Employee Master
  const employees = [
    { employeeCode: 'EMP-001', name: 'Vijay Kumar Patil', department: 'SALES', designation: 'General Manager - Commercial', phone: '+91-9822301760', email: 'vijay@aguatech.in', baseSalary: 85000 },
    { employeeCode: 'EMP-002', name: 'Rajesh Shinde', department: 'PRODUCTION', designation: 'Shop Floor Plant Supervisor', phone: '+91-9850123456', email: 'production@aguatech.in', baseSalary: 55000 },
    { employeeCode: 'EMP-003', name: 'Mahesh Gaikwad', department: 'QUALITY', designation: 'Senior Quality & Testing Engineer', phone: '+91-9890987654', email: 'qc@aguatech.in', baseSalary: 48000 },
    { employeeCode: 'EMP-004', name: 'Sandip Kadam', department: 'SERVICE', designation: 'Lead Field Service & Commissioning Tech', phone: '+91-9765432109', email: 'service@aguatech.in', baseSalary: 42000 },
    { employeeCode: 'EMP-005', name: 'Pooja Kulkarni', department: 'ACCOUNTS', designation: 'Senior Finance & GST Officer', phone: '+91-9822998877', email: 'accounts@aguatech.in', baseSalary: 45000 }
  ];

  for (const emp of employees) {
    await prisma.employeeMaster.upsert({
      where: { employeeCode: emp.employeeCode },
      update: emp,
      create: emp
    });
  }

  // 9. Seed Chart of Accounts
  const accounts = [
    { accountCode: 'ACC-1001', accountName: 'HDFC Bank Operative A/C - 50200012345678', groupType: 'ASSETS', openingBalance: 1850000, currentBalance: 2420000 },
    { accountCode: 'ACC-1002', accountName: 'Accounts Receivable (Trade Debtors)', groupType: 'ASSETS', openingBalance: 850000, currentBalance: 1240000 },
    { accountCode: 'ACC-2001', accountName: 'Accounts Payable (Trade Creditors)', groupType: 'LIABILITIES', openingBalance: 420000, currentBalance: 580000 },
    { accountCode: 'ACC-2002', accountName: 'Output CGST Payable (9%)', groupType: 'DUTIES_TAXES', openingBalance: 75000, currentBalance: 145000 },
    { accountCode: 'ACC-2003', accountName: 'Output SGST Payable (9%)', groupType: 'DUTIES_TAXES', openingBalance: 75000, currentBalance: 145000 },
    { accountCode: 'ACC-3001', accountName: 'Sales of Capital Machinery (Domestic)', groupType: 'DIRECT_INCOME', openingBalance: 0, currentBalance: 4850000 },
    { accountCode: 'ACC-4001', accountName: 'Raw Materials & Components Purchase', groupType: 'DIRECT_EXPENSE', openingBalance: 0, currentBalance: 2150000 }
  ];

  for (const acc of accounts) {
    await prisma.chartOfAccounts.upsert({
      where: { accountCode: acc.accountCode },
      update: acc,
      create: acc
    });
  }

  // 10. Seed Workstations
  const workstations = [
    { stationCode: 'WS-01', name: 'CNC Plasma & Laser Profile Cutting Bed', department: 'FABRICATION', capacityPerDay: 8, supervisor: 'Rajesh Shinde' },
    { stationCode: 'WS-02', name: 'Heavy Duty MIG Welding & Mast Fixture Bay', department: 'WELDING', capacityPerDay: 5, supervisor: 'Tukaram More' },
    { stationCode: 'WS-03', name: 'Hydraulic Power Pack Assembly & Pressure Test Station', department: 'ASSEMBLY', capacityPerDay: 6, supervisor: 'Anil Jadhav' },
    { stationCode: 'WS-04', name: 'Electrostatic Epoxy Powder Coating & Baking Oven', department: 'PAINTING', capacityPerDay: 6, supervisor: 'Ganesh Mane' },
    { stationCode: 'WS-05', name: 'Dynamic 150% Overload Test Bed & QC Calibration', department: 'TESTING', capacityPerDay: 10, supervisor: 'Mahesh Gaikwad' }
  ];

  for (const ws of workstations) {
    await prisma.workstationMaster.upsert({
      where: { stationCode: ws.stationCode },
      update: ws,
      create: ws
    });
  }

  // 11. Seed Products
  const products = [
    {
      itemCode: 'AG-ELSTK-15',
      name: 'Material Handling Electric Stacker 1.5 Ton',
      category: 'MATERIAL_HANDLING',
      description: 'Heavy duty battery operated electric stacker with 3.0m duplex mast and emergency reverse belly button.',
      hsnCode: '8427',
      gstRate: 18.0,
      basePrice: 285000,
      stockQuantity: 3,
      reorderLevel: 2,
      specsJson: JSON.stringify({
        loadCapacity: '1.5 Ton (1500 kg)',
        liftHeight: '3.0 Meter (3000 mm)',
        loweredForkHeight: '90 mm',
        forkLength: '1150 mm',
        forkWidthOverall: '570 / 685 mm',
        battery: '24V / 210Ah Industrial Traction Tubular Battery',
        motorController: 'Curtis USA AC Programmable Controller',
        hydraulicPumpMotor: '2.2 kW DC Heavy Duty',
        turningRadius: '1450 mm',
        steeringType: 'Ergonomic Center Tiller Handle with Crawl Speed Mode'
      })
    },
    {
      itemCode: 'AG-MNSTK-10',
      name: 'Manual Hydraulic Pallet Stacker 1 Ton',
      category: 'MATERIAL_HANDLING',
      description: 'Hand operated manual hydraulic stacker with hard-chromed piston and nylon steering rollers.',
      hsnCode: '8427',
      gstRate: 18.0,
      basePrice: 42000,
      stockQuantity: 8,
      reorderLevel: 3,
      specsJson: JSON.stringify({
        loadCapacity: '1.0 Ton (1000 kg)',
        liftHeight: '1.6 Meter (1600 mm)',
        forkLength: '1150 mm',
        mastSteel: 'Rolled C-Channel High Tensile Steel',
        pumpMechanism: 'Dual Hand & Foot Operated Hydraulic Piston'
      })
    },
    {
      itemCode: 'AG-SCLFT-12',
      name: 'Hydraulic Mobile Scissor Lift 12m',
      category: 'HYDRAULIC_LIFTS',
      description: 'Self-propelled high-altitude scissor platform with non-marking tires and overload safety sensor.',
      hsnCode: '8428',
      gstRate: 18.0,
      basePrice: 650000,
      stockQuantity: 2,
      reorderLevel: 1,
      specsJson: JSON.stringify({
        platformHeight: '12 Meter',
        workingHeight: '14 Meter',
        safeWorkingLoad: '320 kg',
        platformSize: '2280 x 1150 mm',
        powerSource: '24V DC Deep Cycle Battery Pack'
      })
    },
    {
      itemCode: 'AG-HCWL-04',
      name: 'Heavy Duty Hydraulic Car Washing Lift 4 Ton',
      category: 'HYDRAULIC_LIFTS',
      description: 'Single-post underground hydraulic car wash hoist with high-grade hard-chrome plated plunger.',
      hsnCode: '8425',
      gstRate: 18.0,
      basePrice: 195000,
      stockQuantity: 4,
      reorderLevel: 2,
      specsJson: JSON.stringify({
        liftingCapacity: '4 Ton',
        plungerDiameter: '270 mm Hard Chrome Plated',
        airOperatingPressure: '9 to 12 kg/cm2',
        platformLength: '4500 mm Heavy Steel Fabrication'
      })
    }
  ];

  for (const p of products) {
    await prisma.productMaster.upsert({
      where: { itemCode: p.itemCode },
      update: p,
      create: p
    });
  }

  // 12. Seed Confirmed Sales Order, Tax Invoice & Delivery Challan
  const custTata = await prisma.customerMaster.findUnique({ where: { customerCode: 'CUST-001' } });
  const stackerProd = await prisma.productMaster.findUnique({ where: { itemCode: 'AG-ELSTK-15' } });

  if (custTata && stackerProd) {
    // Quotation
    const quote = await prisma.quotation.upsert({
      where: { quotationNumber: 'AG/QT/2026-27/001' },
      update: {},
      create: {
        quotationNumber: 'AG/QT/2026-27/001',
        customerId: custTata.id,
        customerName: custTata.contactPerson,
        customerCompany: custTata.companyName,
        customerEmail: custTata.email,
        customerPhone: custTata.phone,
        customerAddress: custTata.billingAddress,
        customerGst: custTata.gstin,
        stateCode: 'MH',
        subTotal: 285000,
        discountAmount: 15000,
        taxableAmount: 270000,
        cgstAmount: 24300,
        sgstAmount: 24300,
        igstAmount: 0,
        grandTotal: 318600,
        status: 'ACCEPTED',
        paymentTerms: '50% Advance with PO, 50% Before Dispatch Against PDI',
        deliveryTerms: 'Ex-Works Wagholi Pune. Dispatch within 2 Weeks',
        warrantyTerms: '12 Months Comprehensive Factory Warranty on Chassis & Power Pack',
        freightTerms: 'Transit Insurance & Freight extra at actuals through VRL Logistics',
        customerScope: 'Unloading at site, 415V 3-Phase power point, civil floor levelness',
        inspectionTerms: 'Client PDI welcomed at Aguatech Wagholi plant prior to dispatch',
        items: {
          create: [
            {
              description: 'Material Handling Electric Stacker 1.5 Ton (3.0m Duplex Mast, Curtis AC Controller)',
              hsnCode: '8427',
              quantity: 1,
              unitRate: 285000,
              taxableRate: 270000,
              gstPercent: 18.0,
              totalAmount: 318600
            }
          ]
        }
      }
    });

    // Sales Order
    const so = await prisma.salesOrder.upsert({
      where: { orderNumber: 'AG/SO/2026-27/001' },
      update: {},
      create: {
        orderNumber: 'AG/SO/2026-27/001',
        quotationId: quote.id,
        customerId: custTata.id,
        customerName: custTata.contactPerson,
        customerCompany: custTata.companyName,
        customerPhone: custTata.phone,
        customerPoNumber: 'PO-TA-2026-8842',
        customerPoDate: new Date(Date.now() - 10 * 86400000),
        totalAmount: 318600,
        advanceReceived: 159300,
        balanceAmount: 159300,
        paymentTerms: '50% Advance Received, 50% Against PDI Prior to Dispatch',
        deliveryTerms: 'Ex-Works Wagholi Pune',
        status: 'READY_FOR_DISPATCH',
        deliveryPromiseDate: new Date(Date.now() + 5 * 86400000),
        specialInstructions: 'Customer requested yellow & black safety hazard stripes on chassis'
      }
    });

    // Tax Invoice
    await prisma.salesInvoice.upsert({
      where: { invoiceNumber: 'AG/INV/2026-27/001' },
      update: {},
      create: {
        invoiceNumber: 'AG/INV/2026-27/001',
        salesOrderId: so.id,
        invoiceDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 86400000),
        customerGst: custTata.gstin,
        billingAddress: custTata.billingAddress,
        shippingAddress: 'Plot A-12, Chakan Industrial Area Phase 1, Pune - 410501',
        eWayBillNumber: '281098451290',
        transporterName: 'VRL Logistics Ltd.',
        vehicleNumber: 'MH-12-RN-5842',
        lrNumber: 'LR-998822',
        taxableAmount: 270000,
        cgstAmount: 24300,
        sgstAmount: 24300,
        igstAmount: 0,
        grandTotal: 318600,
        paymentStatus: 'PARTIAL',
        notes: '50% Advance Received. Balance Rs. 1,59,300 payable against PDI inspection.'
      }
    });

    // Delivery Challan
    await prisma.deliveryChallan.upsert({
      where: { challanNumber: 'AG/DC/2026-27/001' },
      update: {},
      create: {
        challanNumber: 'AG/DC/2026-27/001',
        salesOrderId: so.id,
        challanDate: new Date(),
        transporterName: 'VRL Logistics Ltd.',
        vehicleNumber: 'MH-12-RN-5842',
        driverPhone: '+91-9822301760',
        eWayBillNumber: '281098451290',
        dispatchAddress: 'Aguatech Engineers, Gat No 124, Wagholi Industrial Area, Pune - 412207',
        itemsSummary: 'Material Handling Electric Stacker 1.5T (S/N: AG-STK-2026-0038) + 24V Traction Charger',
        status: 'DISPATCHED'
      }
    });

    // 16. Seed Purchase Orders & P2P (Procure-to-Pay)
    const jindalVendor = await prisma.vendorMaster.findUnique({ where: { vendorCode: 'VEND-001' } });
    const wiproVendor = await prisma.vendorMaster.findUnique({ where: { vendorCode: 'VEND-002' } });

    if (jindalVendor) {
      const po1 = await prisma.purchaseOrder.upsert({
        where: { poNumber: 'AG/PO/2026-27/001' },
        update: {},
        create: {
          poNumber: 'AG/PO/2026-27/001',
          vendorId: jindalVendor.id,
          deliveryExpectedDate: new Date(Date.now() + 10 * 86400000),
          paymentTerms: '45 Days Credit from MRN',
          deliveryTerms: 'Door Delivery Wagholi Plant',
          subTotal: 340000,
          taxAmount: 61200,
          grandTotal: 401200,
          status: 'COMPLETED',
          specialNotes: 'Heavy structural IS 2062 Grade E250 plates with mill test certificates mandatory.',
          items: {
            create: [
              {
                itemCode: 'RAW-MS-PLT-12',
                description: 'IS 2062 Grade E250 Mild Steel Plates (12mm x 2500 x 6000)',
                hsnCode: '7208',
                quantity: 4.5,
                unit: 'MT',
                unitRate: 58000,
                taxPercent: 18.0,
                totalAmount: 307980
              },
              {
                itemCode: 'RAW-MS-CHN-100',
                description: 'Heavy Mast Channel Section 100x50mm',
                hsnCode: '7216',
                quantity: 12,
                unit: 'Nos',
                unitRate: 6500,
                taxPercent: 18.0,
                totalAmount: 92040
              }
            ]
          }
        }
      });

      // Goods Receipt Note (GRN)
      await prisma.goodsReceiptNote.upsert({
        where: { grnNumber: 'AG/GRN/2026-27/001' },
        update: {},
        create: {
          grnNumber: 'AG/GRN/2026-27/001',
          purchaseOrderId: po1.id,
          vendorId: jindalVendor.id,
          vendorDcNumber: 'JINDAL/DC/8842',
          vendorInvoiceRef: 'JINDAL/INV/9921',
          vehicleNumber: 'MH-14-EA-7711',
          inspectedBy: 'Santosh Shinde (Store QA)',
          inspectionStatus: 'ACCEPTED',
          itemsReceived: '4.5 MT MS Plates (12mm) + 12 Nos Mast Channels. Thickness verified with ultrasonic gauge. Mill TC verified.',
          remarks: 'Received in sound condition at Wagholi Bay A.'
        }
      });

      // Vendor Bill
      await prisma.vendorBill.upsert({
        where: { billNumber: 'AG/VBILL/2026-27/001' },
        update: {},
        create: {
          billNumber: 'AG/VBILL/2026-27/001',
          purchaseOrderId: po1.id,
          vendorId: jindalVendor.id,
          vendorBillRef: 'JINDAL/INV/9921',
          dueDate: new Date(Date.now() + 30 * 86400000),
          taxableAmount: 340000,
          cgstAmount: 30600,
          sgstAmount: 30600,
          igstAmount: 0,
          grandTotal: 401200,
          paymentStatus: 'UNPAID',
          matchStatus: '3WAY_MATCHED'
        }
      });
    }

    if (wiproVendor) {
      await prisma.purchaseOrder.upsert({
        where: { poNumber: 'AG/PO/2026-27/002' },
        update: {},
        create: {
          poNumber: 'AG/PO/2026-27/002',
          vendorId: wiproVendor.id,
          deliveryExpectedDate: new Date(Date.now() + 14 * 86400000),
          paymentTerms: '30 Days Credit from MRN',
          deliveryTerms: 'Door Delivery Wagholi Plant',
          subTotal: 185000,
          taxAmount: 33300,
          grandTotal: 218300,
          status: 'ISSUED',
          specialNotes: 'Hydraulic DC Power Pack 24V 2.2kW with pressure relief valve factory set at 165 bar.',
          items: {
            create: [
              {
                itemCode: 'HYD-PP-24V',
                description: 'Complete 24V DC Hydraulic Power Pack Unit with Integrated Tank & Lowering Valve',
                hsnCode: '8413',
                quantity: 5,
                unit: 'Sets',
                unitRate: 37000,
                taxPercent: 18.0,
                totalAmount: 218300
              }
            ]
          }
        }
      });
    }

    // 17. Seed Quality Inspection & PDI Factory Test Certificate (QM)
    const machine1 = await prisma.machineSerialNumber.findUnique({
      where: { serialNumber: 'AG-STK-2026-0038' }
    });

    if (machine1) {
      await prisma.qualityInspection.upsert({
        where: { certificateNumber: 'AG/TC/2026-27/001' },
        update: {},
        create: {
          certificateNumber: 'AG/TC/2026-27/001',
          serialNumberId: machine1.id,
          inspectorName: 'Sunil Deshmukh (Lead QA Engineer)',
          inspectionDate: new Date(),
          ratedCapacityKg: 1500,
          proofTestLoadKg: 1875,
          testLoadPassed: true,
          hydraulicPressureBar: 165,
          pressureReliefPassed: true,
          liftingSpeedMps: 0.12,
          loweringSpeedMps: 0.15,
          emergencyStopPassed: true,
          limitSwitchPassed: true,
          paintThicknessMicron: 85,
          visualFinishPassed: true,
          batteryDischargeVolt: 24.2,
          chargerCutoffPassed: true,
          overallStatus: 'PDI_PASSED',
          customerPdiCleared: true,
          customerWitnessName: 'Sanjay More (Tata AutoComp Quality Lead)',
          remarks: 'Successfully passed 125% static proof load test (1875 Kg). Hydraulic relief valve opens at 165 bar. Full compliance with IS 2062 and EN safety norms.'
        }
      });
    }

    // 18. Seed Financial Vouchers (FICO Double Entry)
    const vouchers = [
      {
        voucherNumber: 'VCH-REC-2026-001',
        voucherType: 'RECEIPT',
        debitAccount: 'HDFC Bank Current A/c - 50200012345678',
        creditAccount: 'Tata AutoComp Systems Ltd. (Sundry Debtors)',
        amount: 159300,
        referenceNumber: 'NEFT-TATACMP-994821',
        narration: '50% Advance received against Confirmed PO-TA-2026-8842 for Electric Stacker 1.5T',
        createdBy: 'Pooja Kulkarni (Senior Accountant)'
      },
      {
        voucherNumber: 'VCH-PAY-2026-001',
        voucherType: 'PAYMENT',
        debitAccount: 'Jindal Steel & Power Ltd. (Sundry Creditors)',
        creditAccount: 'HDFC Bank Current A/c - 50200012345678',
        amount: 200000,
        referenceNumber: 'RTGS-JINDAL-883311',
        narration: 'Part payment against Inward Bill AG/VBILL/2026-27/001 (MS Plates)',
        createdBy: 'Pooja Kulkarni (Senior Accountant)'
      },
      {
        voucherNumber: 'VCH-JRN-2026-001',
        voucherType: 'JOURNAL',
        debitAccount: 'Depreciation on Plant Machinery (Indirect Expense)',
        creditAccount: 'Accumulated Depreciation - CNC Machine Center',
        amount: 18500,
        referenceNumber: 'DEP-OCT-2026',
        narration: 'Monthly straight-line depreciation provision for shop floor machinery',
        createdBy: 'Pooja Kulkarni (Senior Accountant)'
      },
      {
        voucherNumber: 'VCH-CTR-2026-001',
        voucherType: 'CONTRA',
        debitAccount: 'Petty Cash In Hand - Factory Store',
        creditAccount: 'HDFC Bank Current A/c - 50200012345678',
        amount: 25000,
        referenceNumber: 'CHQ-882190',
        narration: 'Cash withdrawal for shop floor daily consumables and welder overtime wages',
        createdBy: 'Santosh Patil (Store Admin)'
      }
    ];

    for (const v of vouchers) {
      await prisma.financialVoucher.upsert({
        where: { voucherNumber: v.voucherNumber },
        update: {},
        create: v
      });
    }

    // 19. Seed Gate Passes (Logistics Execution)
    const gatePasses = [
      {
        gatePassNo: 'AG/GP/26-27/001',
        type: 'RETURNABLE',
        recipient: 'Apex Heat Treaters Pvt. Ltd., Bhosari',
        address: 'Plot W-48, MIDC Bhosari, Pune',
        vehicleNo: 'MH-12-PQ-3312',
        driverName: 'Maruti Jadhav',
        driverPhone: '+91-9890001122',
        itemsSummary: '4 Nos Fabricated Mast Guide Rails for Induction Hardening & Stress Relieving',
        purpose: 'HEAT_TREATMENT',
        status: 'ISSUED',
        securitySign: 'Security Guard Gate 1'
      },
      {
        gatePassNo: 'AG/GP/26-27/002',
        type: 'NON_RETURNABLE',
        recipient: 'Tata AutoComp Systems Ltd. (Plant 2)',
        address: 'Plot No. C-14, Chakan Industrial Area Phase II, Pune',
        vehicleNo: 'MH-12-RN-5842',
        driverName: 'Raju Shinde',
        driverPhone: '+91-9822301760',
        itemsSummary: '1 Unit Material Handling Electric Stacker 1.5T (S/N: AG-STK-2026-0038) + 24V Charger',
        purpose: 'DISPATCH',
        status: 'CLOSED',
        securitySign: 'Security Officer In-Charge'
      }
    ];

    for (const gp of gatePasses) {
      await prisma.gatePass.upsert({
        where: { gatePassNo: gp.gatePassNo },
        update: {},
        create: gp
      });
    }
  }

  // ==========================================
  // 10. SEED WHATSAPP BUSINESS AI CONVERSATIONS
  // ==========================================
  console.log('📱 Seeding WhatsApp Business AI Conversations & Technical Qualification Matrix...');
  
  // Find lead for Mahindra Logistics or create one
  let lead = await prisma.lead.findFirst({
    where: { phone: { contains: '9820123456' } }
  });

  if (!lead) {
    lead = await prisma.lead.create({
      data: {
        source: 'WHATSAPP',
        buyerName: 'Vikram Desai',
        companyName: 'Mahindra Logistics Multi-Client Warehouse',
        phone: '+91 98201 23456',
        email: 'v.desai@mahindralogistics.com',
        city: 'Chakan, Pune',
        state: 'Maharashtra',
        productName: 'Electric Stacker 1.5T / 3.8m Lift',
        quantity: '2 Units',
        pipelineStage: 'QUALIFIED',
        autoReplyWhatsAppSent: true,
        autoReplyWhatsAppSentAt: new Date()
      }
    });
  }

  // Create technical requirements
  const reqs = [
    { fieldKey: 'capacity', fieldLabel: 'Rated Load Capacity', fieldValue: '1500 Kg (1.5 Ton)', unit: 'Kg', confirmationStatus: 'CUSTOMER_STATED' },
    { fieldKey: 'liftHeight', fieldLabel: 'Maximum Lift Height', fieldValue: '3800 mm (3.8 Meters)', unit: 'mm', confirmationStatus: 'CUSTOMER_STATED' },
    { fieldKey: 'palletType', fieldLabel: 'Pallet Type & Bottom Deck', fieldValue: 'Closed bottom cross-plank (Requires Straddle Leg Frame)', confirmationStatus: 'CUSTOMER_STATED', isCustomEngineering: true },
    { fieldKey: 'aisleWidth', fieldLabel: 'Operating Aisle Width', fieldValue: '2350 mm', unit: 'mm', confirmationStatus: 'CUSTOMER_STATED' },
    { fieldKey: 'batteryType', fieldLabel: 'Battery Preference', fieldValue: 'Lithium-ion Fast Charge 24V / 200Ah', confirmationStatus: 'CUSTOMER_STATED' },
    { fieldKey: 'gstin', fieldLabel: 'Buyer GSTIN', fieldValue: '27AABCM2819P1Z8', confirmationStatus: 'CUSTOMER_STATED' }
  ];

  for (const r of reqs) {
    const existingReq = await prisma.leadTechnicalRequirement.findFirst({
      where: { leadId: lead.id, fieldKey: r.fieldKey }
    });
    if (!existingReq) {
      await prisma.leadTechnicalRequirement.create({
        data: {
          leadId: lead.id,
          ...r
        }
      });
    }
  }

  // Create WhatsApp Conversation
  let conv1 = await prisma.whatsAppConversation.findFirst({
    where: { customerPhone: '+91 98201 23456' }
  });

  if (!conv1) {
    conv1 = await prisma.whatsAppConversation.create({
      data: {
        leadId: lead.id,
        customerPhone: '+91 98201 23456',
        customerName: 'Vikram Desai (Mahindra Logistics)',
        status: 'ACTIVE',
        messages: {
          create: [
            {
              direction: 'INBOUND',
              senderType: 'CUSTOMER',
              body: 'Hello Aguatech team. We need an electric stacker for our Chakan warehouse. Capacity 1.5 ton, lift height 3.8 meters.'
            },
            {
              direction: 'OUTBOUND',
              senderType: 'AI_BOT',
              aiGenerated: true,
              intentDetected: 'PRODUCT_ENQUIRY',
              body: `👋 *Thank you for connecting with Aguatech Engineers Pvt. Ltd. (AEPL)*\n\nWe received your enquiry for *Electric Stackers / Reach Trucks*.\n\n✅ *Extracted Technical Specifications:*\n• CAPACITY: 1.5 Ton (1500 Kg)\n• LIFTHEIGHT: 3.8 Meters (3800 mm)\n\nTo ensure our application engineering team recommends the optimal model without mast derating:\n\n1. *Pallet Type & Bottom Boards* (e.g. Open bottom (wrap-over) OR Closed bottom (needs straddle legs))\n2. *Clear Operating Aisle Width (mm)* (e.g. 2400 mm)\n3. *Battery Preference & Shift Duty* (e.g. Lead-acid industrial traction OR Lithium-ion fast charge)\n\n📄 *Approved Standard Range*: AG-STK-1025 (1.0T / 2.5m), AG-STK-1530 (1.5T / 3.0m)\n🔗 *Official Technical Catalogue*: https://aguatech.in/catalogue/mhe-electric-stackers.pdf`
            },
            {
              direction: 'INBOUND',
              senderType: 'CUSTOMER',
              body: 'Our pallets have bottom cross boards (closed bottom), aisle width is 2350mm, and we prefer Lithium-ion battery. Company: Mahindra Logistics Ltd, GSTIN: 27AABCM2819P1Z8. Please send formal quote.'
            },
            {
              direction: 'OUTBOUND',
              senderType: 'AI_BOT',
              aiGenerated: true,
              intentDetected: 'SPEC_CONFIRMATION',
              body: `✅ *Engineering Specifications Qualified!*\n\n• Pallet: Closed Bottom (Straddle Leg configuration flagged)\n• Aisle Width: 2350 mm (Compatible with compact chassis)\n• Battery: 24V Lithium-ion Fast Charging\n• GSTIN Registered: 27AABCM2819P1Z8\n\nOur Chief Application Engineer is generating your Commercial Offer with drawing. Our sales engineer will review and send the official PDF shortly!`
            }
          ]
        }
      }
    });
  }

  // Conversation 2: Order status inquiry
  let conv2 = await prisma.whatsAppConversation.findFirst({
    where: { customerPhone: '+91 98223 01760' }
  });

  if (!conv2) {
    await prisma.whatsAppConversation.create({
      data: {
        customerPhone: '+91 98223 01760',
        customerName: 'Kailas Patil (Tata AutoComp Dispatch)',
        status: 'RESOLVED',
        messages: {
          create: [
            {
              direction: 'INBOUND',
              senderType: 'CUSTOMER',
              body: 'Hi Aguatech, what is the dispatch status of our 1.5T stacker ordered last week?'
            },
            {
              direction: 'OUTBOUND',
              senderType: 'AI_BOT',
              aiGenerated: true,
              intentDetected: 'ORDER_STATUS',
              body: `📦 *Aguatech FlowERP Dispatch Desk*\n\nHello! We checked our live factory ERP database for registered contact *+91 98223 01760*.\n\n• *Active Dispatch*: Sales Order SO-2026-001 (Tata AutoComp Systems Ltd)\n• *Machinery S/N*: AG-STK-2026-0038 (1.5T Electric Stacker)\n• *PDI Load Test*: PASSED (1,875 Kg / 165 Bar static proof verified)\n• *Security Gate Pass*: AG/GP/26-27/002 (Issued - Vehicle MH-12-RN-5842)\n\nYour shipment is cleared for road transit. Driver Contact: Raju Shinde (+91-9822301760).\nFor instant GST invoice & e-Way bill copies, reply with *'GET INVOICE'*!`
            }
          ]
        }
      }
    });
  }

  // 12. Seed Projects & Process Routings
  await seedProjectsAndProcesses();

  console.log('✅ Aguatech Enterprise Seeding with Master Data, P2P, QM, FICO & WhatsApp AI Completed!');
}

if (typeof require !== 'undefined' && require.main === module) {
  seed()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
