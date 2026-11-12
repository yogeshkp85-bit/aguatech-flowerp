import { prisma } from '../db';

export interface SparePartDefinition {
  partCode: string;
  name: string;
  compatibleMachines: string;
  hsnCode: string;
  unitCost: number;
  sellingPrice: number;
  stockQuantity: number;
  shelfLocation: string;
}

export const STANDARD_SPARE_PARTS_CATALOG: SparePartDefinition[] = [
  // Core SPR-001..004 defaults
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
  },

  // Authentic AEPL Spare Parts Verified from Historical Service Quotations
  {
    partCode: 'AE-0H-00008',
    name: 'Hydraulic Oil - ISO VG Grade 68 (Per Litre / 80L Pack)',
    compatibleMachines: 'Electro-Hydraulic Scissor Lifts, Stackers, Goods Lifts & Dock Levelers',
    hsnCode: '27101990',
    unitCost: 145,
    sellingPrice: 180,
    stockQuantity: 160,
    shelfLocation: 'Bay O-01'
  },
  {
    partCode: 'AE-0H-00001',
    name: 'High-Pressure Hydraulic Hose Pipe (1/4" BSP, 2 Mtr, Str x 90° with Fittings)',
    compatibleMachines: 'Dock Levelers (ADL Series), Goods Lifts, Scissor Lifts & Stackers',
    hsnCode: '40092200',
    unitCost: 2200,
    sellingPrice: 3000,
    stockQuantity: 20,
    shelfLocation: 'Rack H-01'
  },
  {
    partCode: 'AE-0H-00002',
    name: 'High-Pressure Hydraulic Hose Pipe Assembly (22 Mtr Heavy Span)',
    compatibleMachines: 'Long-Span Pit Scissor Lifts & Multi-Floor Goods Lifts',
    hsnCode: '40092200',
    unitCost: 18500,
    sellingPrice: 25480,
    stockQuantity: 4,
    shelfLocation: 'Rack H-02'
  },
  {
    partCode: 'AE-0H-00003',
    name: 'Hydraulic Hand Pump Unit - Dowty Make (5 Ltr Reservoir Tank)',
    compatibleMachines: 'Mobile Hydraulic Dock Ramps (AMHDR), Manual Heavy Lifts',
    hsnCode: '84818090',
    unitCost: 7400,
    sellingPrice: 10200,
    stockQuantity: 6,
    shelfLocation: 'Rack H-04'
  },
  {
    partCode: 'AE-0H-00018',
    name: 'Hard Chrome Plated Piston Shaft / Rod (Dock Flap Cylinder)',
    compatibleMachines: 'AEPL Electro-Hydraulic Dock Leveler (ADL 6 / ADL 9 / ADL 10)',
    hsnCode: '84312010',
    unitCost: 2100,
    sellingPrice: 3000,
    stockQuantity: 10,
    shelfLocation: 'Rack H-05'
  },
  {
    partCode: 'AE-0H-00058',
    name: 'Dock Ramp Cylinder Oil Seal Set (2 Main + 1 Flap Cylinder Kit)',
    compatibleMachines: 'AEPL Hydraulic Dock Leveler & Mobile Dock Ramps',
    hsnCode: '84122910',
    unitCost: 4200,
    sellingPrice: 6000,
    stockQuantity: 15,
    shelfLocation: 'Rack S-01'
  },
  {
    partCode: 'AE-0H-00147',
    name: 'Throttle Cum Check Valve - 1/4" BSP',
    compatibleMachines: 'AEPL Hydraulic Power Packs, Stackers & Lift Tables',
    hsnCode: '84818030',
    unitCost: 1250,
    sellingPrice: 1800,
    stockQuantity: 14,
    shelfLocation: 'Rack V-01'
  },
  {
    partCode: 'AE-0H-00152',
    name: 'Hydraulic Needle Flow Control Valve - 3/8" BSP',
    compatibleMachines: 'AEPL Goods Lifts, Scissor Lifts & Dock Levelers',
    hsnCode: '84818030',
    unitCost: 980,
    sellingPrice: 1400,
    stockQuantity: 16,
    shelfLocation: 'Rack V-02'
  },
  {
    partCode: 'AE-0H-00166',
    name: 'Hydraulic Cylinder Seal Set for Semi-Electric Stacker',
    compatibleMachines: 'AEPL ASES & Stakon SE Series Semi-Electric Stackers',
    hsnCode: '40169330',
    unitCost: 2200,
    sellingPrice: 3150,
    stockQuantity: 20,
    shelfLocation: 'Rack S-02'
  },
  {
    partCode: 'AE-0H-00171',
    name: 'Hydraulic System Pressure Gauge (Glycerin Filled)',
    compatibleMachines: 'Hydraulic Power Packs, Dock Ramps & Press Units',
    hsnCode: '90262000',
    unitCost: 2450,
    sellingPrice: 3500,
    stockQuantity: 10,
    shelfLocation: 'Rack V-04'
  },
  {
    partCode: 'AE-SUB-00024',
    name: 'Hydraulic Piston Seal Kit for Drum Stacker Cum Tilter',
    compatibleMachines: 'ADSCT1.4, ADSCT1.6 & Drum Handling Equipment',
    hsnCode: '40169330',
    unitCost: 3150,
    sellingPrice: 4500,
    stockQuantity: 12,
    shelfLocation: 'Rack S-03'
  },
  {
    partCode: 'AE-S-HPT-00031',
    name: 'HPT Hydraulic Pump Complete Seal Kit Set',
    compatibleMachines: 'AHPT 2.0, AHPT 2.5, AHPT 3.0 & Stakon HPT 3000',
    hsnCode: '84312010',
    unitCost: 1250,
    sellingPrice: 1800,
    stockQuantity: 30,
    shelfLocation: 'Rack P-01'
  },
  {
    partCode: 'AE-S-HPT-00023',
    name: 'HPT Hydraulic Pump Pedal Pin (Hardened Alloy Steel)',
    compatibleMachines: 'AHPT 2.0 / AHPT 2.5 / AHPT 3.0 Hand Pallet Trucks',
    hsnCode: '84312010',
    unitCost: 350,
    sellingPrice: 500,
    stockQuantity: 25,
    shelfLocation: 'Rack P-02'
  },
  {
    partCode: 'AE-S-HPT-00041',
    name: 'HPT Heavy Spring Pin 5 x 28 mm (Hardened & Zinc Plated)',
    compatibleMachines: 'Hand Pallet Trucks (AHPT Series)',
    hsnCode: '84312010',
    unitCost: 7,
    sellingPrice: 10,
    stockQuantity: 200,
    shelfLocation: 'Bin P-03'
  },
  {
    partCode: 'AE-S-HPT-00047',
    name: 'Scissor Lift Manual Release Cable Wire with Lever Assembly',
    compatibleMachines: 'ASPS150, ASPS350, ASPS500, ASPS800 & ASP1000',
    hsnCode: '84312010',
    unitCost: 520,
    sellingPrice: 750,
    stockQuantity: 20,
    shelfLocation: 'Rack P-04'
  },
  {
    partCode: 'AE-S-HPT-00056',
    name: 'HPT Heavy Fork Wheel Bracket Frame (C-Bracket)',
    compatibleMachines: 'AHPT 2.5 / AHPT 3.0 Hand Pallet Trucks',
    hsnCode: '84312010',
    unitCost: 620,
    sellingPrice: 900,
    stockQuantity: 24,
    shelfLocation: 'Rack P-05'
  },
  {
    partCode: 'AE-S-HPT-00069',
    name: 'HPT Heavy Linking Plate (Fork Linkage Nog)',
    compatibleMachines: 'AHPT Series Hand Pallet Trucks',
    hsnCode: '84312010',
    unitCost: 175,
    sellingPrice: 250,
    stockQuantity: 40,
    shelfLocation: 'Bin P-06'
  },
  {
    partCode: 'AE-S-HPT-00083',
    name: 'HPT Fork Load Wheel 80 x 70 mm Nylon (Taper, 6204 Bearing Ready)',
    compatibleMachines: 'AHPT 2.0 / 2.5 / 3.0 & High Lift Pallet Trucks',
    hsnCode: '84312010',
    unitCost: 420,
    sellingPrice: 600,
    stockQuantity: 50,
    shelfLocation: 'Rack W-01'
  },
  {
    partCode: 'AE-S-HPT-00186',
    name: 'HPT Wheel Bracket Axle Pin 16 x 95 mm',
    compatibleMachines: 'AHPT Hand Pallet Trucks',
    hsnCode: '84312010',
    unitCost: 175,
    sellingPrice: 250,
    stockQuantity: 40,
    shelfLocation: 'Bin P-07'
  },
  {
    partCode: 'AE-S-HPT-00187',
    name: 'HPT Wheel Bracket Main Pin 20 x 155 mm',
    compatibleMachines: 'AHPT Hand Pallet Trucks',
    hsnCode: '84312010',
    unitCost: 210,
    sellingPrice: 300,
    stockQuantity: 35,
    shelfLocation: 'Bin P-08'
  },
  {
    partCode: 'AE-0S-00008-03',
    name: 'Precision Sealed Ball Bearing 6204-ZZ (For HPT & Trolleys)',
    compatibleMachines: 'HPT Steering/Load Wheels, Pallet Trucks & Rollers',
    hsnCode: '84821090',
    unitCost: 150,
    sellingPrice: 220,
    stockQuantity: 100,
    shelfLocation: 'Bin B-01'
  },
  {
    partCode: 'AE-0W-00001',
    name: 'Nylon Steering Wheel Dia 180 x 50 mm (6204 Bearing Bore)',
    compatibleMachines: 'AHPT 2.0 / 2.5 / 3.0 Hand Pallet Trucks',
    hsnCode: '83024900',
    unitCost: 900,
    sellingPrice: 1300,
    stockQuantity: 32,
    shelfLocation: 'Rack W-02'
  },
  {
    partCode: 'AE-0W-00004',
    name: 'Nylon Swivel Wheel with Bracket Dia 75 x 50 mm',
    compatibleMachines: 'Scissor Lift Tables & Light MHE Trolleys',
    hsnCode: '83024900',
    unitCost: 1350,
    sellingPrice: 1950,
    stockQuantity: 16,
    shelfLocation: 'Rack W-03'
  },
  {
    partCode: 'AE-0W-00014',
    name: 'Forklift Wheel Brake Assembly - Right Side (EP CPD508 / Part 3850-422000-00)',
    compatibleMachines: 'Counterbalance Electric Forklift CPD508 / AFB Series',
    hsnCode: '83024900',
    unitCost: 41000,
    sellingPrice: 56700,
    stockQuantity: 2,
    shelfLocation: 'Rack F-01'
  },
  {
    partCode: 'AE-0W-00015',
    name: 'Forklift Wheel Brake Assembly - Left Side (EP CPD508 / Part 3850-421000-00)',
    compatibleMachines: 'Counterbalance Electric Forklift CPD508 / AFB Series',
    hsnCode: '83024900',
    unitCost: 41000,
    sellingPrice: 56700,
    stockQuantity: 2,
    shelfLocation: 'Rack F-02'
  },
  {
    partCode: 'AE-0W-00021',
    name: 'PU-CI Heavy Load Wheel Dia 150 x 60 mm (PU on Cast Iron)',
    compatibleMachines: 'Mobile Scissor Lifts, Stackers & Trolleys',
    hsnCode: '83024900',
    unitCost: 1100,
    sellingPrice: 1550,
    stockQuantity: 20,
    shelfLocation: 'Rack W-04'
  },
  {
    partCode: 'AE-0W-00028',
    name: 'PU-CI Tandem Load Roller Dia 70 x 80 mm',
    compatibleMachines: 'Electric Stackers & BOPT Pallet Trucks',
    hsnCode: '83024900',
    unitCost: 665,
    sellingPrice: 950,
    stockQuantity: 24,
    shelfLocation: 'Rack W-05'
  },
  {
    partCode: 'AE-0W-00031-01',
    name: 'Heavy Traction Drive Wheel (PU on Cast Iron Core)',
    compatibleMachines: 'Stakon FE Series, WE Series, EPT & AEPL BOPT',
    hsnCode: '83024900',
    unitCost: 8900,
    sellingPrice: 12500,
    stockQuantity: 6,
    shelfLocation: 'Rack W-06'
  },
  {
    partCode: 'AE-0W-D200N',
    name: 'Nylon Heavy Swivel Wheel Dia 200 x 50 mm',
    compatibleMachines: 'Drum Stacker Cum Tilter (ADSCT1.4 / ADSCT1.6)',
    hsnCode: '83024900',
    unitCost: 1150,
    sellingPrice: 1650,
    stockQuantity: 16,
    shelfLocation: 'Rack W-07'
  },
  {
    partCode: 'AE-S-STK-00001',
    name: 'Curtis AC Programmable Controller 1232SE-6371 (48/80V, 250A)',
    compatibleMachines: 'Full Electric Stackers, Reach Stackers & Tow Trucks',
    hsnCode: '84312010',
    unitCost: 58000,
    sellingPrice: 77500,
    stockQuantity: 3,
    shelfLocation: 'Rack E-01'
  },
  {
    partCode: 'AE-S-STK-00002',
    name: 'Curtis AC Programmable Controller 1234SE-6371 (48/80V, 350A)',
    compatibleMachines: 'Heavy Electric Stackers, Forklifts & Reach Trucks',
    hsnCode: '84312010',
    unitCost: 72000,
    sellingPrice: 96000,
    stockQuantity: 2,
    shelfLocation: 'Rack E-02'
  },
  {
    partCode: 'AE-S-STK-00003',
    name: 'Curtis AC Programmable Controller 1236SE-6521 (48/80V, 450A)',
    compatibleMachines: '20T Electric Tow Trucks (ATT 20-C), Forklifts & Heavy Reach Trucks',
    hsnCode: '84312010',
    unitCost: 90000,
    sellingPrice: 120000,
    stockQuantity: 2,
    shelfLocation: 'Rack E-03'
  },
  {
    partCode: 'AE-0E-00022-01',
    name: 'Emergency Disconnect Power Switch 125A (ED-125)',
    compatibleMachines: 'BOPT, Electric Stackers, Reach Trucks & AWPs',
    hsnCode: '85371000',
    unitCost: 3200,
    sellingPrice: 4500,
    stockQuantity: 12,
    shelfLocation: 'Rack E-04'
  },
  {
    partCode: 'AE-0E-00024',
    name: 'Heavy-Duty DC Contactor Coil / Solenoid (24V / 150A)',
    compatibleMachines: 'Electric Stackers, BOPT, Self-Propelled Scissor Lifts',
    hsnCode: '85364900',
    unitCost: 3500,
    sellingPrice: 5000,
    stockQuantity: 14,
    shelfLocation: 'Rack E-05'
  },
  {
    partCode: 'AE-0E-00025',
    name: 'Electromagnetic Fail-Safe Brake Unit (24V DC)',
    compatibleMachines: 'Stakon FE/WE Electric Stackers, Reach Stackers & BOPT',
    hsnCode: '85052000',
    unitCost: 9800,
    sellingPrice: 14000,
    stockQuantity: 5,
    shelfLocation: 'Rack E-06'
  },
  {
    partCode: 'AE-0E-00077',
    name: 'Traction Industrial Battery 24V / 165Ah @C5 (Unik Weld-On)',
    compatibleMachines: 'Stakon WE-1517 / WE-1522 / WE-1538 Walkie Stackers',
    hsnCode: '85072000',
    unitCost: 56000,
    sellingPrice: 75000,
    stockQuantity: 3,
    shelfLocation: 'Bay B-01'
  },
  {
    partCode: 'AE-0E-00081',
    name: 'Traction Industrial Battery 24V / 300Ah @C5 (Unik, 624x212x625mm)',
    compatibleMachines: 'Stakon FE-1536D / FE-1545 / FE-2063 & AEPT-2S',
    hsnCode: '85072000',
    unitCost: 58000,
    sellingPrice: 77500,
    stockQuantity: 4,
    shelfLocation: 'Bay B-02'
  },
  {
    partCode: 'AE-0E-00085',
    name: 'Amaron BL130 Deep-Cycle Battery 12V / 130Ah (505x182x257mm)',
    compatibleMachines: 'Semi-Electric Stackers (ASES / SE Series) & Powered Scissor Tables',
    hsnCode: '85072000',
    unitCost: 12000,
    sellingPrice: 16500,
    stockQuantity: 8,
    shelfLocation: 'Bay B-03'
  },
  {
    partCode: 'AE-S-00001',
    name: 'MS Fabricated Detachable Wire Mesh Man-Cage (1200x1000mm, 300 Kg)',
    compatibleMachines: 'Electric Stackers & Counterbalanced Forklifts',
    hsnCode: '84312010',
    unitCost: 32000,
    sellingPrice: 45000,
    stockQuantity: 2,
    shelfLocation: 'Bay M-01'
  },
  {
    partCode: 'AE-S-00002',
    name: 'Solid Forged Steel Fork Pair (1200 x 100 x 40 mm with Round Bar Provision)',
    compatibleMachines: 'Electric Counterbalance Stackers & Forklifts',
    hsnCode: '84312010',
    unitCost: 22500,
    sellingPrice: 31500,
    stockQuantity: 4,
    shelfLocation: 'Bay M-02'
  },
  {
    partCode: 'AE-S-00006',
    name: 'Manual Stacker Complete Hydraulic Pump Assembly',
    compatibleMachines: 'AMS 1.0 / AMS 1.5 / AMS 2.0 Manual Hydraulic Stackers',
    hsnCode: '84312010',
    unitCost: 13000,
    sellingPrice: 18500,
    stockQuantity: 5,
    shelfLocation: 'Rack M-03'
  },
  {
    partCode: 'AE-S-00007',
    name: 'Drum Stacker Cum Tilter Ratchet Securing Safety Belt',
    compatibleMachines: 'ADSCT1.4, ADSCT1.6 & Drum Handling Equipment',
    hsnCode: '84312010',
    unitCost: 3400,
    sellingPrice: 4850,
    stockQuantity: 10,
    shelfLocation: 'Rack M-04'
  },
  {
    partCode: 'AE-S-00009',
    name: 'Hydraulic Powerpack Gear Pump Unit (SGP-12)',
    compatibleMachines: 'AEPL Electro-Hydraulic Power Packs, Dock Levelers & Lifts',
    hsnCode: '84312010',
    unitCost: 5400,
    sellingPrice: 7750,
    stockQuantity: 8,
    shelfLocation: 'Rack H-06'
  },
  {
    partCode: 'AE-S-00010',
    name: 'Worm Gear Box Assembly for Drum Stacker Cum Tilter (360° Tilt Drive)',
    compatibleMachines: 'ADSCT1.4 & ADSCT1.6 Drum Stacker Cum Tilter',
    hsnCode: '84312010',
    unitCost: 8500,
    sellingPrice: 12000,
    stockQuantity: 6,
    shelfLocation: 'Rack M-05'
  },
  {
    partCode: 'AE-S-AWP-00004',
    name: 'AWP Outrigger Locking Bolt Knob Assembly',
    compatibleMachines: 'ATAWP-SM & ATAWP-DM Vertical Mast Aerial Work Platforms',
    hsnCode: '84312010',
    unitCost: 580,
    sellingPrice: 825,
    stockQuantity: 16,
    shelfLocation: 'Rack AWP-01'
  },
  {
    partCode: 'AE-S-AWP-00007',
    name: 'AWP Outrigger Stabilizer Screw Foot Pad',
    compatibleMachines: 'ATAWP-SM & ATAWP-DM Aerial Work Platforms',
    hsnCode: '84312010',
    unitCost: 800,
    sellingPrice: 1150,
    stockQuantity: 16,
    shelfLocation: 'Rack AWP-02'
  },
  {
    partCode: 'AE-S-AWP-00013',
    name: 'AWP Outrigger Interlock Safety Limit Switch',
    compatibleMachines: 'ATAWP-SM, ATAWP-DM & Vanjax Vertical Mast Lifts',
    hsnCode: '84312010',
    unitCost: 850,
    sellingPrice: 1200,
    stockQuantity: 20,
    shelfLocation: 'Rack AWP-03'
  }
];

/**
 * Safely seeds missing verified spare parts into SparePartMaster
 * without overwriting customized prices or stock quantities.
 */
export async function syncSparePartsCatalog(): Promise<{ created: number; total: number }> {
  let created = 0;

  for (const sp of STANDARD_SPARE_PARTS_CATALOG) {
    const existing = await prisma.sparePartMaster.findUnique({
      where: { partCode: sp.partCode }
    });
    if (!existing) {
      await prisma.sparePartMaster.create({ data: sp });
      created++;
    }
  }

  const total = await prisma.sparePartMaster.count();
  return { created, total };
}

