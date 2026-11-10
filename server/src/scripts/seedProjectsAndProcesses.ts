import { prisma } from '../db';

export async function seedProjectsAndProcesses() {
  console.log('🏭 Seeding Aguatech Real Projects & 7-Stage Process Routings...');

  // 1. Process & Routing Master (7 Manufacturing Stages)
  const routings = [
    {
      stageCode: 'STG-01',
      stageName: '1. Raw Steel Laser Cutting & Plate Prep',
      department: 'FABRICATION',
      workstationName: 'CNC Laser Cutting Table (3kW Fiber Laser)',
      standardCycleHours: 4.0,
      qcInspectionPoint: 'Thickness & bevel tolerance check (±0.5mm), material heat number log',
      sequenceOrder: 1
    },
    {
      stageCode: 'STG-02',
      stageName: '2. CNC Bending & Precision Machining',
      department: 'MACHINING',
      workstationName: 'CNC Press Brake (200 Ton Heavy Duty)',
      standardCycleHours: 6.0,
      qcInspectionPoint: 'Bend angle ±0.5°, cylinder pin bore concentricity & tolerance check',
      sequenceOrder: 2
    },
    {
      stageCode: 'STG-03',
      stageName: '3. Structural Fabrication & CO2/MIG Welding',
      department: 'FABRICATION',
      workstationName: 'Heavy Structural Fabrication Fixture Bay',
      standardCycleHours: 12.0,
      qcInspectionPoint: '100% Visual + DP weld inspection on critical load joints, frame diagonal squareness',
      sequenceOrder: 3
    },
    {
      stageCode: 'STG-04',
      stageName: '4. Shot Blasting & Surface Chemical Pretreatment',
      department: 'SURFACE_PREP',
      workstationName: 'Shot Blasting & Degreasing Booth',
      standardCycleHours: 3.5,
      qcInspectionPoint: 'Surface profile verification to SA 2.5 standard, complete rust & grease removal',
      sequenceOrder: 4
    },
    {
      stageCode: 'STG-05',
      stageName: '5. PU Epoxy Spray Painting & Thermal Baking',
      department: 'PAINTING',
      workstationName: 'Down-Draft Temperature Controlled Paint Booth',
      standardCycleHours: 5.0,
      qcInspectionPoint: 'Dry Film Thickness (DFT) >= 85 microns, cross-hatch adhesion test clearance',
      sequenceOrder: 5
    },
    {
      stageCode: 'STG-06',
      stageName: '6. Hydraulic Powerpack, Cylinder & Electrical Assembly',
      department: 'ASSEMBLY',
      workstationName: 'Hydraulic & Electrical Assembly Bay 1 & 2',
      standardCycleHours: 8.0,
      qcInspectionPoint: 'Hydraulic pressure test (165 Bar zero-leakage), 415V Phase sequence & emergency stop trip test',
      sequenceOrder: 6
    },
    {
      stageCode: 'STG-07',
      stageName: '7. 125% Overload Proof Testing & PDI Certification',
      department: 'QUALITY_PDI',
      workstationName: 'Hydraulic Pit & Static Overload Test Rig',
      standardCycleHours: 4.5,
      qcInspectionPoint: '125% rated load static proof test, full stroke lifting speed (0.12 m/s), final Quality Certificate sign-off',
      sequenceOrder: 7
    }
  ];

  for (const r of routings) {
    await prisma.processRoutingMaster.upsert({
      where: { stageCode: r.stageCode },
      update: r,
      create: r
    });
  }

  // 2. Real Aguatech Project Master Records (From Customer_Order_Status.xlsx)
  const projects = [
    {
      projectNumber: 'AEPL/26-27/0095',
      customerName: 'Yanvior',
      customerPoRef: 'PO/26-27/0418',
      equipmentName: 'Electric Stacker (Walkie / Stand-on)',
      partNumber: 'AEPL-MHE-STK-1538',
      quantity: 1,
      poAmount: 635000,
      deliveryCommittedDate: new Date('2026-11-03'),
      manufacturingType: 'A', // Aguatech In-House
      status: 'UNDER_MFG',
      generalRemarks: 'In-house manufacturing progressing on schedule at Wagholi works'
    },
    {
      projectNumber: 'AEPL/26-27/0105',
      customerName: 'Emerson',
      customerPoRef: '100017420789',
      equipmentName: 'Heavy XY Workstation Crane',
      partNumber: 'AEPL-MHE-CRN-XY10',
      quantity: 1,
      poAmount: 1155000,
      deliveryCommittedDate: new Date('2026-10-30'),
      vendorDeliveryDate: new Date('2026-10-28'),
      manufacturingType: 'F', // Fabricated
      status: 'UNDER_MFG',
      generalRemarks: 'Gantry structural beam fabrication completed'
    },
    {
      projectNumber: 'AEPL/26-27/0109',
      customerName: 'Haldiram Snacks Pvt. Ltd.',
      customerPoRef: '5500004776',
      equipmentName: 'Vertical Mast Lift (Dingli)',
      partNumber: 'DINGLI-AMWP6-8300',
      quantity: 1,
      poAmount: 2450000,
      manufacturingType: 'Dingli', // Trading / Authorized Dealer
      status: 'UNDER_PROCESS',
      generalRemarks: 'Customs cleared, transit dispatch from port yard'
    },
    {
      projectNumber: 'AEPL/26-27/0124',
      customerName: 'ITM Group of Institutions',
      customerPoRef: 'ITM/PO/26-27/222',
      equipmentName: 'Hydraulic Scissor Lift Table (Pit Mounted)',
      partNumber: 'AEPL-MHE-SCL-2018',
      quantity: 1,
      poAmount: 295000,
      deliveryCommittedDate: new Date('2026-11-30'),
      manufacturingType: 'A',
      status: 'UNDER_PROCESS',
      generalRemarks: 'Dual scissor arm profile laser cut'
    },
    {
      projectNumber: 'AEPL/26-27/0123',
      customerName: 'Enpro Industries Pvt. Ltd.',
      customerPoRef: 'RED4526007605',
      equipmentName: 'Electric Wire Rope Hoist 0.5T',
      partNumber: 'AEPL-MHE-HST-05T',
      quantity: 1,
      poAmount: 164900,
      manufacturingType: 'F',
      status: 'UNDER_PROCESS',
      generalRemarks: 'Trolley motor assembly in progress'
    },
    {
      projectNumber: 'AEPL/26-27/0131',
      customerName: 'Guiliani Industrial Solutions',
      customerPoRef: 'GPOC26-02373',
      equipmentName: 'Pillar Mounted Jib Crane 2T',
      partNumber: 'AEPL-MHE-JIB-02T',
      quantity: 1,
      poAmount: 190000,
      deliveryCommittedDate: new Date('2026-12-10'),
      manufacturingType: 'F',
      status: 'UNDER_PROCESS',
      generalRemarks: 'Pillar base plate welding inspection cleared'
    },
    {
      projectNumber: 'AEPL/26-27/0135',
      customerName: 'M/s. NLMK India Coating Pvt. Ltd.',
      customerPoRef: '8200026921',
      equipmentName: 'Self Propelled Scissor Lift S1412AC+ (Dingli)',
      partNumber: 'AEPL-E-0120',
      quantity: 1,
      poAmount: 1839620,
      deliveryCommittedDate: new Date('2026-11-20'),
      manufacturingType: 'Dingli',
      status: 'UNDER_PROCESS',
      generalRemarks: 'Proforma Invoice PI/2627/0000046 issued. Advance received 50% Rs. 7,79,500. ICICI Bank Vimannagar.'
    },
    {
      projectNumber: 'AEPL/26-27/0140',
      customerName: 'Kalyani Technoforge Ltd.',
      customerPoRef: 'LOI Received',
      equipmentName: 'Industrial Goods Lift 2000 Kg (G+2 Floors)',
      partNumber: 'AEPL-MHE-LFT-2000',
      quantity: 1,
      poAmount: 640000,
      manufacturingType: 'A',
      status: 'READY',
      generalRemarks: 'Equipment ready at Wagholi works. Waiting for formal client PO release.'
    },
    {
      projectNumber: 'PR/26-27/0102|00001',
      customerName: 'Emerson Process Management / Yanvior',
      customerPoRef: 'PO/26-27/0418',
      equipmentName: 'Electro-Hydraulic Goods Lift 0.5T (1.2x1.2m, H: 4.2m)',
      partNumber: 'AEPL-E-0049',
      quantity: 1,
      poAmount: 485000,
      deliveryCommittedDate: new Date('2026-11-25'),
      manufacturingType: 'A',
      status: 'UNDER_MFG',
      generalRemarks: 'Sub-BOM released. Material issued from Wagholi central store under IP/2627/0193.'
    },
    {
      projectNumber: 'PR/26-27/0104|00002',
      customerName: 'Tata AutoComp Systems Ltd.',
      customerPoRef: 'PO-TA-2026-8842',
      equipmentName: 'Scissor Lift Table - Powered Capacity 350 Kg (Platform 910 x 500 mm)',
      partNumber: 'AEPL-E-0049',
      quantity: 1,
      poAmount: 265000,
      deliveryCommittedDate: new Date('2026-11-28'),
      manufacturingType: 'A',
      status: 'UNDER_MFG',
      generalRemarks: 'BOSL-0.2T_1.2x0.6_1.7_0.5 QTY - 1NOS BOM 000225 active.'
    },
    {
      projectNumber: 'PR/26-27/0100|00001',
      customerName: 'Mahindra Logistics Ltd.',
      customerPoRef: 'ML/PO/2627/1109',
      equipmentName: 'Shop Floor Mobile Floor Crane 1T (H: 2.5m, Boom Ext: 0.45m)',
      partNumber: 'AEPL-E-0163',
      quantity: 1,
      poAmount: 345000,
      deliveryCommittedDate: new Date('2026-12-05'),
      manufacturingType: 'A',
      status: 'UNDER_MFG',
      generalRemarks: 'SEFC-M-1T_2.5_0.45 - 1NOS Sub-BOM lists 000224 configured.'
    }
  ];

  for (const p of projects) {
    await prisma.projectMaster.upsert({
      where: { projectNumber: p.projectNumber },
      update: p,
      create: p
    });
  }

  // 3. Seed Aguatech Official Input to Production (IP) Voucher
  const existingIp = await prisma.productionInputVoucher.findUnique({
    where: { voucherNumber: 'IP/2627/0193' }
  });
  if (!existingIp) {
    const ipItems = [
      { srNo: 1, partCode: 'AE-0C-00006-01', description: 'ISMC C-Channel 100x50x5THK Structural Steel', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 15.0, storeStock: 85.0, issueQty: 15.0, rate: 113.0, amount: 1695.0 },
      { srNo: 2, partCode: 'AE-0C-00007', description: 'MS Flat 50x16THK Plate (Cut Length)', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 0.5, storeStock: 45.0, issueQty: 0.5, rate: 2390.0, amount: 1195.0 },
      { srNo: 3, partCode: 'AE-0C-00021', description: 'Heavy Hydraulic Pivot Pin EN-8 Ground & Hardened', category: 'MACHINING', uom: 'NOS', requiredQty: 1.0, storeStock: 12.0, issueQty: 1.0, rate: 1416.95, amount: 1416.95 },
      { srNo: 4, partCode: 'AE-0C-00027', description: 'Key Switch & Electrical Control Operator Station', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 6.0, storeStock: 24.0, issueQty: 6.0, rate: 390.0, amount: 2340.0 },
      { srNo: 5, partCode: 'AE-0C-00029', description: 'Battery Discharge Indicator 12V Dial Meter', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 4.0, storeStock: 18.0, issueQty: 4.0, rate: 295.0, amount: 1180.0 },
      { srNo: 6, partCode: 'AE-0C-00030', description: 'Conduit Pipe Dia 9mm Flexible Metal Braided', category: 'ELECTRICAL', uom: 'MTR', requiredQty: 4.0, storeStock: 95.0, issueQty: 4.0, rate: 160.0, amount: 640.0 },
      { srNo: 7, partCode: 'AE-0C-00002', description: 'High Tensile Fastener Hex Bolt M12 x 45mm Gr 8.8', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 50.0, storeStock: 250.0, issueQty: 50.0, rate: 14.0, amount: 700.0 },
      { srNo: 8, partCode: 'AE-0C-00005', description: 'Bonded Seal 3/8" BSP High Pressure Hydraulic', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 12.0, storeStock: 60.0, issueQty: 12.0, rate: 25.0, amount: 300.0 },
      { srNo: 9, partCode: 'AE-0C-00003', description: 'Hose Adaptor 1/4" BSP Male x 3/8" BSP Swivel', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 12.0, storeStock: 48.0, issueQty: 12.0, rate: 26.0, amount: 312.0 },
      { srNo: 10, partCode: 'AE-0C-00028', description: 'Emergency Disconnect Switch 125A - ED125 Red Knob', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 4.0, storeStock: 15.0, issueQty: 4.0, rate: 335.0, amount: 1340.0 }
    ];

    await prisma.productionInputVoucher.create({
      data: {
        voucherNumber: 'IP/2627/0193',
        date: new Date('2026-11-04'),
        projectNumber: 'PR/26-27/0102|00001',
        partyName: 'USE FOR PRODUCTION',
        type: 'SELF',
        processStage: 'FABRICATION & ASSEMBLY',
        itemsJson: JSON.stringify(ipItems),
        totalQuantity: 108.50,
        netAmount: 11118.95,
        remarks: 'Sub-BOM Issue for Electro-Hydraulic Goods Lift 0.5T (PR/26-27/0102|00001)',
        issuedBy: 'Wagholi Central Store (Adarsh Storekeeper)',
        receivedBy: 'Rajesh Patil (Shop Floor Lead)',
        status: 'ISSUED'
      }
    });
  }

  // 4. Seed Aguatech Official Output to Production (OP) Voucher
  const existingOp = await prisma.productionOutputVoucher.findUnique({
    where: { voucherNumber: 'OP/2627/0052' }
  });
  if (!existingOp) {
    await prisma.productionOutputVoucher.create({
      data: {
        voucherNumber: 'OP/2627/0052',
        date: new Date('2026-11-08'),
        projectNumber: 'AEPL/26-27/0140',
        partyName: 'PRODUCTION SHOP FLOOR',
        type: 'SELF',
        equipmentName: 'Industrial Goods Lift 2000 Kg (G+2 Floors)',
        partNumber: 'AEPL-MHE-LFT-2000',
        quantity: 1,
        serialNumbers: JSON.stringify(['AG-LFT-2026-0088']),
        qcStatus: 'PASSED',
        transferredCost: 485000,
        destinationBay: 'Wagholi Finished Goods & PDI Yard (Bay 3)',
        remarks: '125% Static Overload Test PASSED. Full Stroke 0.12 m/s verified. Ready for client inspection.',
        inspectedBy: 'Yogesh Patil (QA Lead)',
        supervisor: 'Rajesh Patil (Shop Floor Lead)',
        status: 'RECEIVED'
      }
    });
  }

  console.log('✅ Projects & Process Routings & Production Vouchers successfully seeded!');
}

if (require.main === module) {
  seedProjectsAndProcesses()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
