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
    }
  ];

  for (const p of projects) {
    await prisma.projectMaster.upsert({
      where: { projectNumber: p.projectNumber },
      update: p,
      create: p
    });
  }

  console.log('✅ Projects & Process Routings successfully seeded!');
}

if (require.main === module) {
  seedProjectsAndProcesses()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
