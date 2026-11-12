import { CATALOG_VERSION, MasterProductDefinition } from './catalogTypes';

export const EXTENDED_EQUIPMENT_PART_1: MasterProductDefinition[] = [
  // =========================================================================
  // 1. MANUAL & SPECIALTY HAND PALLET TRUCKS (EXTENDED)
  // =========================================================================
  {
    itemCode: 'AHPT 1.5',
    name: 'AEPL Manual Hydraulic Hand Pallet Truck 1.5 Ton (AHPT 1.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 19500,
    unit: 'NOS',
    stockQuantity: 10,
    reorderLevel: 3,
    description:
      '• Rated Safe Working Load: 1500 Kg (1.5 Ton) with Cold-Formed Channel Steel IS-2062 Forks\n' +
      '• Integrated Leak-Proof Cast Iron Hydraulic Pump with Hard Chrome Plated Ram Piston\n' +
      '• 3-Position Ergonomic Hand Lever Control (Raise, Neutral, Lower) with Overload Relief\n' +
      '• Fork Dimensions: 1150 x 550 mm (Narrow) / 1220 x 685 mm (Wide) | 90–190 mm Lift\n' +
      '• Heavy-Duty Nylon / Polyurethane Steering Wheels & Tandem Load Rollers with Entry Guides',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0017',
      modelNumber: 'AHPT 1.5',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Lowered to 190 mm Raised',
      dimensions: '1150 x 550 mm / 1220 x 685 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '1.5T Compact HPT, Leak-Proof Cast Iron Pump',
      searchAliases: 'ahpt 1.5 aepl-e-0017 hand pallet truck 1.5 ton 1500kg manual trolley',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AHPT 1.5 (AEPL-E-0017)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 x 550 mm / 1220 x 685 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Lift Range (Min / Max)', value: '90 mm Lowered to 190 mm Raised' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels & Rollers', value: 'Heavy-Duty Nylon / PU Steering & Tandem Rollers' }
      ]
    }
  },
  {
    itemCode: 'AHPT 1.5 LF',
    name: 'AEPL Long-Fork Manual Hand Pallet Truck 1.5 Ton - 1500 mm (AHPT 1.5 LF)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 38000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Rated Safe Working Load: 1500 Kg (1.5 Ton) Extended Long-Fork Hand Pallet Truck\n' +
      '• Extended 1500 mm Reinforced C-Section Forks for Oversized Machines & Dual Pallets\n' +
      '• Single-Piece Cast Iron Leak-Proof Hydraulic Pump with Overload Protection Valve\n' +
      '• Fork Dimensions: 1500 x 550 / 685 mm | Height: 90 mm Lowered to 190 mm Raised\n' +
      '• Heavy-Duty Nylon / PU Steering & Tandem Load Rollers with Entry Tip Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0026',
      modelNumber: 'AHPT 1.5 LF',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Lowered to 190 mm Raised',
      dimensions: '1500 x 550 / 685 mm Extra Long Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '1500 mm Extended Long Fork HPT',
      searchAliases: 'ahpt 1.5 lf aepl-e-0026 long fork pallet truck 1500mm 1.5t',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AHPT 1.5 LF (AEPL-E-0026)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Extended Fork Length', value: '1500 mm (Width Over Forks 550 / 685 mm)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Height Range', value: '90 mm Min to 190 mm Max Raised' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels & Drive', value: 'Nylon / PU Wheels, Manual Hydraulic & Push-Pull' }
      ]
    }
  },
  {
    itemCode: 'AHPT 3 - LF',
    name: 'AEPL Long-Fork Manual Hand Pallet Truck 3.0 Ton - 2000 mm (AHPT 3 - LF)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 49950,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Rated Safe Working Load: 3000 Kg (3.0 Ton) Extra-Long 2000 mm Fork Pallet Truck\n' +
      '• Heavy Box-Section Reinforced IS-2062 Forks Engineered Against Deflection at Full Length\n' +
      '• Single-Piece Heavy-Duty Hydraulic Pump with Hard Chrome Piston & Bypass Relief\n' +
      '• Fork Dimensions: 2000 x 550 / 685 mm | Lowered 90 mm to Raised 190 mm\n' +
      '• Heavy-Duty Nylon / PU Twin Steer Wheels & Tandem Load Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0026',
      modelNumber: 'AHPT 3 - LF',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '90 mm Lowered to 190 mm Raised',
      dimensions: '2000 x 550 / 685 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '3 Ton 2000 mm Extra Long Fork HPT',
      searchAliases: 'ahpt 3 lf ahpt 3.0 lf 2000mm long fork pallet truck 3 ton aepl-e-0026',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AHPT 3 - LF (AEPL-E-0026)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '2000 x 550 / 685 mm Extra-Long Reinforced' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Lift Range (Min / Max)', value: '90 mm to 190 mm' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheel Material', value: 'Heavy-Duty Nylon (PU Optional)' }
      ]
    }
  },
  {
    itemCode: 'AWHPT 2.0',
    name: 'AEPL Hand Pallet Truck with Digital Weighing Scale 2.0 Ton (AWHPT 2.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 61750,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Rated Capacity: 2000 Kg (2.0 Ton) with Integrated 4-Load-Cell Digital Weighing Scale\n' +
      '• High-Visibility LCD/LED Weight Indicator with Tare, Gross/Net & Accumulation Modes\n' +
      '• Fork Dimensions: 1150 x 550 mm | Lowered 90 mm to Raised 190 mm\n' +
      '• Accuracy within ±0.1% of Full Scale with Rechargeable Display Battery Pack\n' +
      '• Heavy-Duty Nylon / PU Wheels with Integrated Leak-Proof Hydraulic Pump',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0179',
      modelNumber: 'AWHPT 2.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '90 mm Lowered to 190 mm Raised',
      dimensions: '1150 x 550 mm Scale Forks',
      powerSupply: 'Manual Lift / Rechargeable Scale Indicator',
      keyHighlights: '4-Load-Cell Weighing HPT, 0.1% Accuracy',
      searchAliases: 'awhpt 2.0 aepl-e-0179 weighing scale pallet truck weigh scale hpt 2 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AWHPT 2.0 (AEPL-E-0179)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Weighing & Load Capacity', value: '2000 Kg (±0.1% Full Scale Accuracy)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 550 mm (Without Printer / Optional Printer)' },
        { category: 'B. HYDRAULIC & DISPLAY', parameter: 'Lift Range', value: '90 mm Min to 190 mm Max' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels', value: 'Heavy-Duty Nylon / PU Tandem Rollers' }
      ]
    }
  },
  {
    itemCode: 'ARTHPT 2',
    name: 'AEPL Rough Terrain Hand Pallet Truck 2.0 Ton (ARTHPT 2)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 87500,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty All-Terrain Straddle Hand Pallet Truck Rated 2000 Kg (2.0 Ton)\n' +
      '• Oversized Ø400 x 100 mm Front Pneumatic/Solid Tyres & Ø250 x 50 mm Rear Wheels\n' +
      '• Engineered for Unpaved Construction Sites, Gravel Yards, Brick/Tile & Garden Pallets\n' +
      '• Adjustable Fork Width (250–680 mm) x 1100 mm Fork Length | Lift Height 65–240 mm\n' +
      '• High Straddle Frame (1250 mm Wheel Track) for Open & Closed Bottom Pallets',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0186',
      modelNumber: 'ARTHPT 2',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '65 mm Min to 240 mm Max Fork Height',
      dimensions: 'Fork 1100 mm | Adjustable Width 250–680 mm | Overall 1220x570x1000 mm',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: 'Rough Terrain Ø400mm Front Tyres, Adjustable Forks',
      searchAliases: 'arthpt 2 aepl-e-0186 rough terrain hand pallet truck outdoor 2 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ARTHPT 2 (AEPL-E-0186)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (Load Center 600 mm)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Specs', value: '1100 x 120 mm, Adjustable Width 250–680 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Lift Range', value: '65 mm Min to 240 mm Max' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels & Self Weight', value: 'Front Ø400x100 mm / Rear Ø250x50 mm, ~260 Kg' }
      ]
    }
  },
  {
    itemCode: 'APRT 1.0',
    name: 'AEPL V-Channel Paper Reel Carrier Pallet Truck 1.0 Ton (APRT 1.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 52500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Specialized V-Channel Triangular Fork Truck Rated 1000 Kg for Horizontal Paper/Film Reels\n' +
      '• Handles Cylindrical Reel Diameters from Ø700 mm to Ø1200 mm Without Core Crushing\n' +
      '• Fork Length: 1150 mm | Overall Width Across V-Forks: 965 mm | Handleless Height: 431.5 mm\n' +
      '• Integrated Leak-Proof Hydraulic Pump with Hard Chrome Piston & Overload Bypass Valve\n' +
      '• Heavy-Duty Ø200 mm Steering Wheels & Ø80 mm Nylon/PU Load Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0027',
      modelNumber: 'APRT 1.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: 'Ground-Level V-Fork Cradle Lift',
      dimensions: 'Fork Length 1150 mm | Reel Dia Ø700–1200 mm | Overall Width 965 mm',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: 'Reel Carrier 700–1200 mm Dia, V-Channel Forks',
      searchAliases: 'aprt 1.0 aepl-e-0027 reel carrier truck paper reel roll pallet truck 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL APRT 1.0 (AEPL-E-0027)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Applicable Reel Diameter', value: 'Ø700 mm to Ø1200 mm' },
        { category: 'B. DIMENSIONS', parameter: 'Fork Length & Width', value: '1150 mm Length, 965 mm Overall Width' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels', value: 'Ø200 mm Steering Wheel & Ø80 mm Nylon Fork Rollers' }
      ]
    }
  },
  {
    itemCode: 'APRT 2.0',
    name: 'AEPL Heavy-Duty V-Channel Paper Reel Carrier Truck 2.0 Ton (APRT 2.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 62500,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Cylindrical Reel & Jumbo Roll Carrier Truck Rated 2000 Kg (2.0 Ton)\n' +
      '• Wide Reinforced V-Cradle Forks for Paper, Steel Coil, Packaging & Textile Reels\n' +
      '• Handles Reel Diameters Ø700 mm to Ø1200 mm | Fork Length 1150 mm | Lift 115 mm\n' +
      '• Integrated Heavy-Duty Cast Iron Pump with Overload Protection Valve\n' +
      '• High-Capacity Nylon / PU Steering & Load Wheels for Factory Floor Transport',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0027',
      modelNumber: 'APRT 2.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '115 mm Max Cradle Lift Height',
      dimensions: 'Fork Length 1150 mm | Reel Dia Ø700–1200 mm',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '2 Ton Paper/Coil Reel Carrier Truck',
      searchAliases: 'aprt 2.0 aepl-e-0027 reel carrier truck 2 ton 2000kg paper roll',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL APRT 2.0 (AEPL-E-0027)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Reel Diameter Range', value: 'Ø700 mm to Ø1200 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Fork Length & Lift', value: '1150 mm Forks, 115 mm Max Lift Height' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheel & Drive', value: 'Nylon / PU Wheels, Manual Hydraulic' }
      ]
    }
  },
  {
    itemCode: 'AHL 1.5',
    name: 'AEPL Manual Hydraulic High-Lift Scissor Pallet Truck 1.5 Ton (AHL 1.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 54500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Heavy-Duty Manual Scissor High-Lift Pallet Truck Rated 1500 Kg (1.5 Ton)\n' +
      '• Ergonomic Height Elevation from 90 mm Lowered to 800 mm Working Workbench Height\n' +
      '• Automatic Side-Stabilizer Legs Deploy Above 400 mm Lift to Prevent Frame Roll\n' +
      '• Fork Dimensions: 1150 x 550 mm with Heavy Box-Section Telescopic Hydraulic Ram\n' +
      '• Ideal for CNC Machine Feeding, Assembly Benches & Press Die Transfer',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0032',
      modelNumber: 'AHL 1.5',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Lowered to 800 mm Raised',
      dimensions: '1150 x 550 mm Forks',
      powerSupply: 'Manual Telescopic Hydraulic Pump',
      keyHighlights: '1.5T 800mm High-Lift Scissor HPT + Auto Stabilizers',
      searchAliases: 'ahl 1.5 aepl-e-0032 high lift pallet truck scissor pallet 1.5 ton 800mm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AHL 1.5 (AEPL-E-0032)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 550 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Elevation Range', value: '90 mm Min to 800 mm Max Height' },
        { category: 'C. SAFETY', parameter: 'Stability Feature', value: 'Automatic Floor Stabilizer Outriggers >400 mm' }
      ]
    }
  },
  {
    itemCode: 'ABOHL 1.0',
    name: 'AEPL Battery-Operated High-Lift Scissor Pallet Truck 1.0 Ton (ABOHL 1.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 225000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Battery-Operated Powered Lift High-Lift Scissor Pallet Truck Rated 1000 Kg (1.0 Ton)\n' +
      '• Push-Button Motorized Lifting from 90 mm to 800 mm Workbench Elevation\n' +
      '• Fork Dimensions: 1150 x 550 mm (685 mm Wide Option) with Manual Push/Pull Steering\n' +
      '• Built-in 12V / 100Ah Maintenance-Free Industrial Battery with Automatic Smart Charger\n' +
      '• Automatic Mechanical Stabilizer Brackets & PU/Nylon Wheels for Shop-Floor Safety',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0030',
      modelNumber: 'ABOHL 1.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '90 mm Lowered to 800 mm Raised',
      dimensions: '1150 x 550 mm Forks',
      powerSupply: '12V / 100Ah Battery Motorized Lift',
      keyHighlights: 'Electric-Lift Scissor HPT 1.0T, 800mm Lift, 12V/100Ah',
      searchAliases: 'abohl 1.0 aepl-e-0030 battery high lift pallet truck 1 ton 800mm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABOHL 1.0 (AEPL-E-0030)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 550 mm (685 mm Wide Optional)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Lifting / Movement', value: 'Motorized Battery Lift (12V/100Ah) / Manual Move' },
        { category: 'C. HYDRAULIC SYSTEM', parameter: 'Lift Range', value: '90 mm Min to 800 mm Max' }
      ]
    }
  },
  {
    itemCode: 'ABOHL 1.5',
    name: 'AEPL Semi-Electric High-Lift Scissor Pallet Truck 1.5 Ton (ABOHL 1.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 155000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Semi-Electric Battery-Powered High-Lift Scissor Pallet Truck Rated 1500 Kg (1.5 Ton)\n' +
      '• Push-Button Motorized Lifting (1.5 kW / 12V Motor) with Manual Push/Pull Steering\n' +
      '• Fork Dimensions: 1150 x 540 mm | Lowered 90 mm to Raised 800 mm (690 mm Stroke)\n' +
      '• Compact 12V / 60Ah Lead-Acid Battery Pack with Integrated Charging Unit\n' +
      '• Heavy-Duty Twin Steer Wheels & Automatic Scissor Stabilizer Brackets',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0030',
      modelNumber: 'ABOHL 1.5',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Lowered to 800 mm Raised',
      dimensions: '1150 x 540 mm Forks',
      powerSupply: '1.5 kW / 12V DC Motor, 12V / 60Ah Battery',
      keyHighlights: '1.5T Semi-Electric High-Lift HPT, 800mm Elevation',
      searchAliases: 'abohl 1.5 aepl-e-0030 semi electric high lift pallet truck 1.5 ton 800mm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABOHL 1.5 (AEPL-E-0030)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 540 mm, 90–800 mm Lift Height' },
        { category: 'B. ELECTRICAL SYSTEM', parameter: 'Lifting Motor & Battery', value: '1.5 kW / 12V DC, 12V / 60Ah Lead-Acid Battery' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Movement & Support', value: 'Manual Push/Pull + Auto Stabilizers' }
      ]
    }
  },

  // =========================================================================
  // 2. ELECTRIC BOPT, TOW TRUCKS & PLATFORM TROLLEYS
  // =========================================================================
  {
    itemCode: 'AEPT-2',
    name: 'AEPL Economic Lithium Walkie Battery Pallet Truck 2.0 Ton (AEPT-2)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 150000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Economic Compact Walkie Battery Operated Pallet Truck Rated 2000 Kg (2.0 Ton)\n' +
      '• Quick-Swap 48V / 20Ah Li-Ion Lithium Battery Pack (3–4 Hr Fast Charge & Runtime)\n' +
      '• Motorized Electric Travel & Motorized Lift/Down with Thumb Butterfly & Belly Reverse Switch\n' +
      '• Fork Dimensions: 1150 x 550 / 560 mm | Load Centre 600 mm | Height 85–200 mm\n' +
      '• Maintenance-Free Brushless DC Drive with Heavy-Duty Polyurethane Drive & Tandem Load Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0157',
      modelNumber: 'AEPT-2',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '85 mm Lowered to 200 mm Raised',
      dimensions: '1150 x 550 / 560 mm Forks | LC 600 mm',
      powerSupply: '48V / 20Ah Lithium-Ion Battery + Charger',
      keyHighlights: '48V/20Ah Li-Ion Walkie BOPT, Ultra-Compact Turning',
      searchAliases: 'aept-2 aept 2 aepl-e-0157 economic bopt 2 ton lithium electric pallet truck',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AEPT-2 (AEPL-E-0157)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (600 mm Load Centre)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 550 / 560 mm (85–200 mm Lift)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery Pack', value: '48V / 20Ah Li-Ion (3–4 Hrs Backup, 3–4 Hrs Charge)' },
        { category: 'C. WHEELS & CONTROLS', parameter: 'Drive & Wheels', value: 'Motorized Travel & Lift, PU Wheels' }
      ]
    }
  },
  {
    itemCode: 'AEPT-2S',
    name: 'AEPL Stand-On Platform Battery Operated Pallet Truck 2.0 Ton (AEPT-2S)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 425000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Rider / Stand-On Platform Electric Pallet Truck Rated 2000 Kg (2.0 Ton)\n' +
      '• Foldable Shock-Damped Operator Platform with Wrap-Around Safety Side Guards\n' +
      '• High-Capacity 24V / 300Ah Lead-Acid Traction Battery (7–8 Hrs Continuous Shift Operation)\n' +
      '• Fork Dimensions: 1150 x 560 / 685 mm | Load Centre 600 mm | Height 85–200 mm\n' +
      '• AC Drive Control with Electromagnetic Regenerative Braking & PU Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0157',
      modelNumber: 'AEPT-2S',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '85 mm Lowered to 200 mm Raised',
      dimensions: '1150 x 560 / 685 mm Forks',
      powerSupply: '24V / 300Ah Industrial Traction Battery',
      keyHighlights: 'Stand-On Ride-On BOPT 2.0T, 24V/300Ah Long Shift',
      searchAliases: 'aept-2s aept 2s aepl-e-0157 stand on platform bopt 2 ton electric pallet truck',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AEPT-2S (AEPL-E-0157)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (Stand-On Platform BOPT)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 560 / 685 mm (600 mm LC)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery & Runtime', value: '24V / 300Ah Lead-Acid (7–8 Hrs Shift, 5–6 Hrs Charge)' },
        { category: 'C. WHEELS & CONTROLS', parameter: 'Drive & Safety', value: 'AC Traction, Foldable Stand-On Deck, PU Wheels' }
      ]
    }
  },
  {
    itemCode: 'EPT2000',
    name: 'Stakon Battery Operated Pallet Truck 2.0 Ton (EPT2000)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 425000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Stakon Battery Operated Pallet Truck (BOPT) Rated 2000 Kg (2.0 Ton)\n' +
      '• Motorized AC Travel Drive & Motorized Hydraulic Lift/Down with Ergonomic Control Tiller\n' +
      '• Fork Dimensions: 1160 x 560 mm | Fork Width 170 mm | Height 90–200 mm\n' +
      '• Industrial 24V Traction Battery & Charger (7–8 Hrs Shift Backup, 5–6 Hrs Recharge)\n' +
      '• Heavy-Duty Polyurethane Drive & Tandem Load Rollers with Belly Safety Switch',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0024',
      modelNumber: 'EPT2000',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '90 mm Lowered to 200 mm Raised',
      dimensions: '1160 x 560 mm Forks (170 mm Ind. Width)',
      powerSupply: '24V Industrial Battery + Charger (7–8 Hrs Shift)',
      keyHighlights: 'Stakon Heavy-Duty 2.0T BOPT, PU Wheels',
      searchAliases: 'ept2000 ept 2000 stk-e-0024 stakon bopt 2 ton electric pallet truck',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon EPT2000 (STK-E-0024)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (600 mm Load Centre)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1160 x 560 mm (90–200 mm Lift)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Power & Backup', value: '24V Battery + Charger (7–8 Hrs Shift / 5–6 Hrs Charge)' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels', value: 'Heavy-Duty Polyurethane (PU)' }
      ]
    }
  },
  {
    itemCode: 'EPT2500',
    name: 'Stakon Battery Operated Pallet Truck 2.5 Ton (EPT2500)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 435250,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Stakon Battery Operated Pallet Truck (BOPT) Rated 2500 Kg (2.5 Ton)\n' +
      '• AC Drive System with Regenerative Braking & Heavy-Duty Gear Transmission\n' +
      '• Fork Dimensions: 1160 x 560 mm | Fork Width 170 mm | Height 90–200 mm\n' +
      '• Industrial 24V Traction Battery + Auto Charger (7–8 Hrs Shift Backup)\n' +
      '• Solid Polyurethane Drive & Tandem Load Rollers for Zero Floor Marking',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0025',
      modelNumber: 'EPT2500',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2500 Kg (2.5 Ton)',
      liftHeight: '90 mm Lowered to 200 mm Raised',
      dimensions: '1160 x 560 mm Forks (LC 600 mm)',
      powerSupply: '24V Industrial Battery (7–8 Hrs Backup)',
      keyHighlights: 'Stakon 2.5T Heavy-Duty BOPT, AC Traction',
      searchAliases: 'ept2500 ept 2500 stk-e-0025 stakon bopt 2.5 ton electric pallet truck',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon EPT2500 (STK-E-0025)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2500 Kg (2.5 Ton @ 600 mm LC)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1160 x 560 mm (90–200 mm Lift)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Operation & Backup', value: 'Battery Travel & Lift, 7–8 Hrs Backup / 5–6 Hrs Charge' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels', value: 'Heavy-Duty Polyurethane (PU)' }
      ]
    }
  },
  {
    itemCode: 'EPT3000-C',
    name: 'Stakon Custom Long-Fork Battery Pallet Truck 3.0 Ton - 2100 mm (EPT3000-C)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 585000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Customised Long-Fork Stakon Battery Pallet Truck Rated 3000 Kg (3.0 Ton)\n' +
      '• Extended 2100 mm Heavy-Duty Forks x 550 mm Width (170 mm Individual Fork Width)\n' +
      '• Handles Dual Pallets or Long Solar/Machinery Crates in Single Trip (90–200 mm Lift)\n' +
      '• Heavy-Duty Lever/Butterfly Motorized Lift & Electric Travel (8 Hr Battery Backup)\n' +
      '• Polyurethane Drive & High-Load Tandem Rollers for Smooth Heavy Haulage',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0028',
      modelNumber: 'EPT3000-C',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '90 mm Lowered to 200 mm Raised',
      dimensions: '2100 x 550 mm Custom Long Forks',
      powerSupply: '24V Industrial Battery (8 Hrs Backup / 6 Hrs Charge)',
      keyHighlights: '3 Ton 2100mm Double-Pallet Long-Fork BOPT',
      searchAliases: 'ept3000-c ept 3000 c stk-e-0028 custom 2100mm bopt 3 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon EPT3000-C (STK-E-0028)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Custom Long Forks', value: '2100 mm Length x 550 mm Width Over Forks' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Operation & Backup', value: 'Motorized Travel & Lever Lift, 8 Hrs Backup' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheel Material', value: 'Heavy-Duty Polyurethane (PU)' }
      ]
    }
  },
  {
    itemCode: 'TT-1.0',
    name: 'Stakon Battery Operated Industrial Tow Truck 1.0 Ton (TT-1.0)',
    brand: 'STAKON',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 475000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Compact Stakon Electric Tow Tractor / Milk-Run Tugger Rated 1000 Kg Towing Capacity\n' +
      '• Overall Dimensions: 1620 x 1150 x 1250 mm | Turning Radius: 1400 mm | Clearance: 80 mm\n' +
      '• Standard Towing Hitch Height: 330 mm for Factory Trolley Trains & Kanban Carts\n' +
      '• Powered by 30V / 300Ah Lead-Acid Battery with Smart Charger & Electromagnetic Brake\n' +
      '• Heavy-Duty Solid Rubber / PU Drive Tyres & Ergonomic Standing Deck',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0031',
      modelNumber: 'TT-1.0',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '1000 Kg Towing Capacity',
      liftHeight: '330 mm Towing Hitch Height',
      dimensions: '1620 x 1150 x 1250 mm | TR 1400 mm',
      powerSupply: '30V / 300Ah Lead-Acid Battery',
      keyHighlights: '1 Ton Milk-Run Tow Tractor, 1400mm Turning Radius',
      searchAliases: 'tt-1.0 tt 1.0 stk-e-0031 tow truck tugger 1 ton stakon',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon TT-1.0 (STK-E-0031)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Towing Capacity', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Overall Size & Radius', value: '1620 x 1150 x 1250 mm, TR 1400 mm, GC 80 mm' },
        { category: 'B. HITCH & BATTERY', parameter: 'Towing Hitch & Battery', value: '330 mm Hitch Height, 30V / 300Ah Lead-Acid' },
        { category: 'C. SAFETY & DRIVE', parameter: 'Braking & Travel', value: 'AC Drive w/ Electromagnetic Regenerative Brake' }
      ]
    }
  },
  {
    itemCode: 'TT-3.0',
    name: 'Stakon Battery Operated Industrial Tow Truck 3.0 Ton (TT-3.0)',
    brand: 'STAKON',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 545000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Medium-Heavy Stakon Electric Tow Tractor Rated 3000 Kg (3.0 Ton) Pull Capacity\n' +
      '• Engineered for Multi-Trolley Line Feeding & Inter-Bay Component Haulage\n' +
      '• High-Torque 48V AC Drive Unit with Progressive Speed Control & Hill-Hold Brake\n' +
      '• Heavy-Duty Pin-Type Tow Hitch (330 mm Height) with Tight Aisle Turning Radius\n' +
      '• Stand-On Cushioned Operator Compartment with Warning Beacon & Horn',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0031',
      modelNumber: 'TT-3.0',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '3000 Kg Towing Capacity',
      liftHeight: '330 mm Towing Hitch Height',
      dimensions: '1700 x 1050 x 1450 mm | TR 1550 mm',
      powerSupply: '48V Industrial Traction Battery',
      keyHighlights: '3 Ton Electric Tugger, 48V AC High Torque Drive',
      searchAliases: 'tt-3.0 tt 3.0 stk-e-0031 tow truck tugger 3 ton stakon',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon TT-3.0 (STK-E-0031)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Towing Capacity', value: '3000 Kg (3.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Chassis Dimensions', value: '1700 x 1050 x 1450 mm | Turning Radius ~1550 mm' },
        { category: 'B. HITCH & BATTERY', parameter: 'Battery & Hitch', value: '48V Industrial Battery, 330 mm Pin Hitch' },
        { category: 'C. SAFETY', parameter: 'Braking & Warning', value: 'Electromagnetic Brake, Amber Beacon, Reverse Buzzer' }
      ]
    }
  },
  {
    itemCode: 'TT-5.0',
    name: 'Stakon Battery Operated Heavy Tow Truck 5.0 Ton (TT-5.0)',
    brand: 'STAKON',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 575000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty AEPL / Stakon Battery Operated Tow Tractor Rated 5000 Kg (5.0 Ton)\n' +
      '• Overall Dimensions: 1750 x 1050 x 1500 mm | Ground Clearance: 125 mm | TR: 1600 mm\n' +
      '• Heavy-Duty 330 mm Towing Hitch for Trailer Convoys & Shop-Floor Logistics\n' +
      '• Powered by 48V / 240Ah Industrial Traction Battery with Automatic Charger\n' +
      '• AC Controller, Solid Industrial Drive Tyres, Deadman Pedal & Emergency Cut-Off',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0031',
      modelNumber: 'TT-5.0',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '5000 Kg (5.0 Ton Towing)',
      liftHeight: '330 mm Towing Height | 125 mm GC',
      dimensions: '1750 x 1050 x 1500 mm | TR 1600 mm',
      powerSupply: '48V / 240Ah Industrial Battery + Charger',
      keyHighlights: '5 Ton Tow Tractor, 48V/240Ah Battery, 125mm GC',
      searchAliases: 'tt-5.0 tt- 5.0 tt 5.0 stk-e-0031 tow truck 5 ton tugger stakon',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon TT-5.0 (STK-E-0031)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Towing Capacity', value: '5000 Kg (5.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Chassis Dimensions', value: '1750 x 1050 x 1500 mm | TR 1600 mm | GC 125 mm' },
        { category: 'B. HITCH & BATTERY', parameter: 'Towing Height & Battery', value: '330 mm Hitch, 48V / 240Ah Industrial Battery' },
        { category: 'C. SAFETY', parameter: 'Operator Controls', value: 'Deadman Switch, Disc/Regen Brake, Horn & Beacon' }
      ]
    }
  },
  {
    itemCode: 'ATT - 3',
    name: 'AEPL Heavy-Duty Sit-On Electric Tow Tractor 3.0 Ton (ATT - 3)',
    brand: 'AEPL',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 875000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty AEPL Seated Electric Tow Tractor Rated 3000 Kg (3.0 Ton) Drawbar Pull\n' +
      '• Ergonomic Automotive-Style Suspension Seat, Steering Column & Headlight Assembly\n' +
      '• Heavy-Duty Multi-Height Pintle Tow Hitch for Factory Trailers & Intra-Plant Transfer\n' +
      '• 48V AC Traction Drive with Microprocessor Controller & Regenerative Braking\n' +
      '• Pneumatic / Solid Cushion Industrial Tyres for Indoor & Semi-Outdoor Asphalt Paths',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0160',
      modelNumber: 'ATT - 3',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '3000 Kg (3.0 Ton Towing)',
      liftHeight: '330–450 mm Multi-Position Hitch',
      dimensions: '2050 x 1100 x 1650 mm (Seated Tractor)',
      powerSupply: '48V Industrial Traction Battery',
      keyHighlights: 'AEPL Seated 3T Tow Tractor, AC Traction Drive',
      searchAliases: 'att - 3 att-3 att 3 aepl-e-0160 aepl tow truck seated tractor 3 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ATT - 3 (AEPL-E-0160)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Towing Capacity', value: '3000 Kg (3.0 Ton Continuous Tow)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operator Type', value: 'Seated Tractor with Steering Wheel & Pedal Drive' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powertrain', value: '48V AC Drive Motor + Traction Battery & Charger' },
        { category: 'C. SAFETY', parameter: 'Lighting & Brakes', value: 'LED Headlights, Indicators, Hydraulic + Regen Brake' }
      ]
    }
  },
  {
    itemCode: 'ATT 20- C',
    name: 'AEPL Heavy-Duty 20 Ton Custom Electric Tow Tractor (ATT 20- C)',
    brand: 'AEPL',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 2685000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Ultra-Heavy-Duty Industrial Electric Tow Tractor Rated 20 Ton (20,000 Kg) Trailer Load\n' +
      '• Overall Dimensions: 2600 x 1500 x 2200 mm | Ground Clearance: 150 mm | TR: 3200 mm\n' +
      '• Dual-Position Heavy Pintle Towing Hitch at 500 mm / 700 mm Height\n' +
      '• Powered by Massive 72V / 450Ah Lead-Acid Industrial Battery Bank with Heavy Charger\n' +
      '• Full Cabin/ROPS Canopy, Hydraulic Power Steering, Air/Disc Brakes & Safety Strobe',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0160',
      modelNumber: 'ATT 20- C',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '20,000 Kg (20 Ton Towing)',
      liftHeight: '500 / 700 mm Heavy Pintle Hitch',
      dimensions: '2600 x 1500 x 2200 mm | TR 3200 mm | GC 150 mm',
      powerSupply: '72V / 450Ah Heavy Lead-Acid Battery Bank',
      keyHighlights: '20 Ton Heavy Tow Tractor, 72V/450Ah Battery, 500/700mm Hitch',
      searchAliases: 'att 20-c att 20- c att20 aepl-e-0160 20 ton heavy tow tractor',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ATT 20- C (AEPL-E-0160)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Towing Capacity', value: '20 Ton (20,000 Kg)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Dimensions & Radius', value: '2600 x 1500 x 2200 mm | TR 3200 mm | GC 150 mm' },
        { category: 'B. HITCH & BATTERY', parameter: 'Towing Height & Battery', value: '500 / 700 mm Hitch, 72V / 450Ah Lead-Acid Battery' },
        { category: 'C. SAFETY', parameter: 'Control & Braking', value: 'Power Steering, Dual-Circuit Braking, Horn & Strobe' }
      ]
    }
  },
  {
    itemCode: 'ABOPT 9.5',
    name: 'AEPL Battery Operated 9.5 Ton Die Platform Truck w/ EPS & Biometric (ABOPT 9.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1325500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Battery Operated Die Handling Platform Truck Rated 9500 Kg (9.5 Ton)\n' +
      '• Platform Size: 1600 x 1600 x 350 mm Non-Lifting Deck with 90 mm 4-Side Skirting\n' +
      '• Overall Size: 2350 x 1600 x 1500 mm | Ground Clearance: 30 mm | Heavy PU Drive & Load Wheels\n' +
      '• Electronic Power Steering (EPS) & Biometric Access Interlock for Authorized Die Transport\n' +
      '• 24V Drive Architecture with High-Density 7.92 kWh Traction Battery Bank',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0191',
      modelNumber: 'ABOPT 9.5',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '9500 Kg (9.5 Ton)',
      liftHeight: '350 mm Fixed Non-Lifting Deck | 30 mm GC',
      dimensions: 'Platform 1600x1600 mm | Overall 2350x1600x1500 mm',
      powerSupply: '24V Drive / 7.92 kWh Traction Battery',
      keyHighlights: '9.5T Die Platform Truck, EPS, Biometric Provision',
      searchAliases: 'abopt 9.5 aepl-e-0191 die handling trolley 9.5 ton platform truck',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABOPT 9.5 (AEPL-E-0191)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Payload Capacity', value: '9500 Kg (Heavy Die Transport Deck)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Skirting', value: '1600 x 1600 x 350 mm, 90 mm Side Skirting (4 Sides)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powertrain & Steering', value: '24V Drive, 7.92 kWh Battery, Electronic Power Steering (EPS)' },
        { category: 'C. WHEELS & ACCESS', parameter: 'Wheels & Security', value: 'Heavy-Duty PU Drive & Load Wheels + Biometric Provision' }
      ]
    }
  },
  {
    itemCode: 'AFPT 1.0',
    name: 'AEPL Full Electric PMSM Platform Trolley 1.0 Ton (AFPT 1.0)',
    brand: 'AEPL',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 235000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Agile Full-Electric Walk-Along / Ride Platform Trolley Rated 1000 Kg (1.0 Ton)\n' +
      '• Platform Size: 1400 x 1000 mm at 380 mm Ergonomic Deck Height\n' +
      '• High-Efficiency 1250W PMSM Differential Drive Motor (Travel Speed 8–10 Km/h)\n' +
      '• 2.2 kW DC Battery Architecture with 4-Hour Fast Recharge & Key Switch\n' +
      '• Heavy-Duty Chequered / Non-Slip Deck with Removable Mesh Side Rails Optional',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0180',
      modelNumber: 'AFPT 1.0',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '380 mm Platform Deck Height',
      dimensions: '1400 x 1000 mm Platform',
      powerSupply: '1250W PMSM Motor, 2.2 kW Battery (4 Hr Charge)',
      keyHighlights: '1250W PMSM Differential Drive, 8–10 km/h',
      searchAliases: 'afpt 1.0 aepl-e-0180 electric platform trolley 1 ton pmsm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFPT 1.0 (AEPL-E-0180)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Payload', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '1400 x 1000 mm (Height 380 mm)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Motor & Differential', value: '1250W PMSM Differential Drive, 8–10 Km/h' },
        { category: 'C. ELECTRICAL', parameter: 'Battery & Charge Time', value: '2.2 kW DC Battery Pack, 4 Hours Fast Charging' }
      ]
    }
  },
  {
    itemCode: 'ABPT 3.0',
    name: 'AEPL Battery Operated 3.0T + 1.0T Extension Platform Trolley (ABPT 3.0)',
    brand: 'AEPL',
    category: 'TOW_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1250000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Dual-Zone Heavy-Duty Battery Operated Platform Trolley (3000 Kg Main + 1000 Kg Ext.)\n' +
      '• Main Deck Size: 2000 x 1200 mm + Integrated Extension Platform 1000 x 1200 mm\n' +
      '• Engineered for Heavy Transformer, Generator, Aerospace & Defense Sub-Assembly Hauling\n' +
      '• 12/24V DC Motorized Drive System with Precision Variable Speed Throttle & Safety Brake\n' +
      '• Heavy Structural I-Beam Chassis with Polyurethane Load Wheels & Side Bumper Guards',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0191',
      modelNumber: 'ABPT 3.0',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '3000 Kg Main + 1000 Kg Extension',
      liftHeight: 'Heavy Low-Deck Transfer Cart',
      dimensions: 'Main 2000x1200 mm + Ext. 1000x1200 mm',
      powerSupply: '12 / 24V DC Battery Operated Drive',
      keyHighlights: 'Dual-Deck 3T+1T Electric Platform Transporter',
      searchAliases: 'abpt 3.0 aepl-e-0191 battery platform trolley 3 ton extension',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABPT 3.0 (AEPL-E-0191)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Main Platform Load / Size', value: '3000 Kg on 2000 x 1200 mm Main Deck' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Extension Platform Load / Size', value: '1000 Kg on 1000 x 1200 mm Extension Deck' },
        { category: 'B. DRIVE & ELECTRICAL', parameter: 'Power Supply', value: '12 / 24V DC Battery Operated Drive System' },
        { category: 'C. CHASSIS', parameter: 'Construction', value: 'Heavy Structural Steel Frame w/ PU Load Wheels' }
      ]
    }
  },
  {
    itemCode: 'AFT-1.5',
    name: 'AEPL Heavy Fabricated Chequered-Plate Tow Trolley 1.5 Ton (AFT-1.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 125000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Fabricated Towable Industrial Platform Trolley Rated 1500 Kg (1.5 Ton)\n' +
      '• Platform Size: 2500 x 1300 mm Top Deck Clad with 3 mm Anti-Skid MS Chequered Plate\n' +
      '• Fitted with Detachable Towable Handle Hitch for Milk-Run Tugger Train Operation\n' +
      '• 4 Heavy-Duty Industrial Swivel & Fixed Castor Wheels Rated for Shop-Floor Loads\n' +
      '• Shot-Blasted & Golden Yellow Enamel / Powder Coated Finish',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0180',
      modelNumber: 'AFT-1.5',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: 'Fixed Towable Trailer Deck',
      dimensions: '2500 x 1300 mm (3 mm Chequered Plate)',
      powerSupply: 'Manual / Detachable Towbar Hitch',
      keyHighlights: '2500x1300 mm Towable Platform Trailer, 1.5T',
      searchAliases: 'aft-1.5 aft 1.5 aepl-e-0180 fabricated trolley trailer 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFT-1.5 (AEPL-E-0180)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Decking', value: '2500 x 1300 mm with 3 mm MS Chequered Plate' },
        { category: 'B. WHEELS & HITCH', parameter: 'Running Gear', value: '4 Heavy-Duty Wheels + Detachable Tow Handle' }
      ]
    }
  },
  {
    itemCode: 'AAPT 1.4',
    name: 'AEPL Aluminum Cleanroom Extrusion Platform Trolley 1400x1400 (AAPT 1.4)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 46000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Corrosion-Free Modular 40x40 Aluminum Extrusion Industrial Platform Trolley (1400 x 1400 mm)\n' +
      '• 5 mm Thick Non-Sparking Aluminum Chequered Top Plate with Bolted Modular Joints\n' +
      '• Fitted with 9 Supo Heavy-Duty Castors (600 Kg/Wheel): 3 Braked Swivel + 6 Fixed\n' +
      '• 5 mm Plated MS Backing Plates at Castor Mounts for Long-Term Fatigue Strength\n' +
      '• Ideal for Cleanrooms, Electronics, Battery Pack & Semiconductor Lines',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0180',
      modelNumber: 'AAPT 1.4',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2400+ Kg Structural Rating (9x 600Kg Supo Castors)',
      liftHeight: 'Fixed Ergonomic Transfer Height',
      dimensions: '1400 x 1400 mm | 40x40 Al Extrusion Frame',
      powerSupply: 'Manual Push/Pull with 3 Total-Lock Brakes',
      keyHighlights: '40x40 Aluminum Extrusion Frame, 5mm Al Chequered Deck',
      searchAliases: 'aapt 1.4 aepl-e-0180 aluminum platform trolley 1400x1400 cleanroom',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AAPT 1.4 (AEPL-E-0180)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Size & Frame', value: '1400 x 1400 mm, 40x40 Aluminum Extrusion Bolted Frame' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Top Deck Plate', value: '5 mm Thick Aluminum Chequered Plate' },
        { category: 'B. WHEELS & MOUNTING', parameter: 'Supo Castor Array', value: '9 Nos x 600 Kg Supo Castors (3 Braked + 6 Fixed) on 5 mm Plated Plates' }
      ]
    }
  },

  // =========================================================================
  // 3. MOBILE, POWERED, LOW-PROFILE & PIT/FLOOR SCISSOR LIFTS
  // =========================================================================
  {
    itemCode: 'ASP150',
    name: 'AEPL Manual Roller-Top Scissor Lift Table 150 Kg (ASP150)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 45000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Mobile Manual Hydraulic Scissor Lift Table Rated 150 Kg with Integrated Roller Deck\n' +
      '• Platform Size: 740 x 450 mm | Lowered 225 mm to Raised 740 mm Elevation\n' +
      '• Smooth Foot-Pedal Hydraulic Pumping & Finger-Tip Hand Release Valve\n' +
      '• Gravity Conveyor Rollers Enable Effortless Side/Front Tool & Carton Slide Transfer\n' +
      '• Non-Marking Polyurethane Swivel Castors with Foot Parking Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0037',
      modelNumber: 'ASP150',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '150 Kg',
      liftHeight: '225 mm Min to 740 mm Max Height',
      dimensions: '740 x 450 mm Roller Deck',
      powerSupply: 'Manual Foot-Operated Hydraulic Pump',
      keyHighlights: '150 Kg Roller-Top Table, 225–740 mm Lift',
      searchAliases: 'asp150 asp 150 aepl-e-0037 roller scissor lift table 150kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASP150 (AEPL-E-0037)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '150 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Deck Type', value: '740 x 450 mm with Integrated Gravity Rollers' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Height Range', value: '225 mm Min to 740 mm Max (Foot Pump)' },
        { category: 'C. WHEELS', parameter: 'Castors', value: 'Polyurethane (PU) Swivel Castors with Brake' }
      ]
    }
  },
  {
    itemCode: 'ASP500',
    name: 'AEPL Manual Hydraulic Scissor Lift Table 500 Kg - Single Scissor (ASP500)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 35000,
    unit: 'NOS',
    stockQuantity: 10,
    reorderLevel: 3,
    description:
      '• Economy Single-Scissor Mobile Hydraulic Lift Table Rated 500 Kg (Single Scissor)\n' +
      '• Platform Size: 815 x 500 mm (Optional Gravity Roller Deck) | Lift 280–900 mm\n' +
      '• Effortless Foot-Operated Hydraulic Lift Pedal with Precision Lowering Control Lever\n' +
      '• Anti-Pinch Scissor Linkage with Overload Relief Valve & Hard Chrome Plated Ram\n' +
      '• Heavy-Duty Polyurethane Swivel Castors with Wheel Locks & Toe Guards',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0040',
      modelNumber: 'ASP500',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '280 mm Min to 900 mm Max Height',
      dimensions: '815 x 500 mm Platform',
      powerSupply: 'Manual Foot-Operated Hydraulic Pump',
      keyHighlights: '500 Kg Single-Scissor Table, 280–900 mm Lift',
      searchAliases: 'asp500 asp 500 aepl-e-0040 single scissor lift table 500kg 900mm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASP500 (AEPL-E-0040)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '815 x 500 mm (Plain or Optional Roller Deck)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Elevation Range', value: '280 mm Lowered to 900 mm Raised' },
        { category: 'C. WHEELS', parameter: 'Wheels & Safety', value: 'PU Wheels with Brake + Overload Relief Valve' }
      ]
    }
  },
  {
    itemCode: 'ASPS500-R',
    name: 'AEPL High-Lift Roller-Top Mobile Scissor Table 500 Kg - 1700 mm (ASPS500-R)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 110000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Double-Scissor Heavy-Duty Mobile Lift Table Rated 500 Kg with MS Idler Roller Deck\n' +
      '• Extended Work Platform: 1200 x 600 mm | Height Range: 600 mm to 1700 mm\n' +
      '• Fitted with Close-Pitch MS Gravity Rollers & Detachable Length-Side Safety Railings\n' +
      '• Dual-Speed Foot Hydraulic Pump with Pressure Overload Valve & Hand Release\n' +
      '• Reinforced Chassis with Large Polyurethane Castors & Total-Lock Parking Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0046',
      modelNumber: 'ASPS500-R',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '600 mm Min to 1700 mm Max Height',
      dimensions: '1200 x 600 mm MS Idler Roller Platform',
      powerSupply: 'Manual Foot Hydraulic Pump',
      keyHighlights: '1200x600 mm Roller Deck, 1700 mm Double-Scissor Reach',
      searchAliases: 'asps500-r asps-500 aepl-e-0046 roller deck scissor table 500kg 1700mm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASPS500-R (AEPL-E-0046)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Roller Spec', value: '1200 x 600 mm with MS Idler Rollers & Railings' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Lift Range', value: '600 mm Min to 1700 mm Max Height' },
        { category: 'C. WHEELS', parameter: 'Castors & Safety', value: 'Heavy-Duty PU Wheels with Brakes + Stopper' }
      ]
    }
  },
  {
    itemCode: 'ADSP200',
    name: 'AEPL Battery-Powered Electric Scissor Lift Table 200 Kg (ADSP200)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 148000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Motorized Battery-Operated Mobile Scissor Lift Table Rated 200 Kg\n' +
      '• Platform Size: 815 x 500 mm | Motorized Elevation: 280 mm to 900 mm\n' +
      '• Push-Button Up/Down Control with 12V / 120Ah Industrial Battery & Auto Charger\n' +
      '• Precision Speed-Controlled Solenoid Lowering Valve & Emergency Stop Button\n' +
      '• Manual Push/Pull Steering with Non-Marking Polyurethane Swivel Castors & Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0050',
      modelNumber: 'ADSP200',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '200 Kg',
      liftHeight: '280 mm Min to 900 mm Max Height',
      dimensions: '815 x 500 mm Platform',
      powerSupply: '12V / 120Ah Battery + Motorized Powerpack',
      keyHighlights: 'Battery Motorized Lift Table 200 Kg, 12V/120Ah',
      searchAliases: 'adsp200 adsp 200 aepl-e-0050 powered scissor lift table 200kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSP200 (AEPL-E-0050)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '200 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '815 x 500 mm (280–900 mm Lift Range)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Lifting & Power Source', value: 'Motorized Hydraulic Lift, 12V / 120Ah Battery + Charger' },
        { category: 'C. WHEELS', parameter: 'Mobility', value: 'Manual Push/Pull on Polyurethane (PU) Castors' }
      ]
    }
  },
  {
    itemCode: 'ADSP250',
    name: 'AEPL Powered Ball-Transfer Scissor Table 250 Kg w/ Bellows (ADSP250)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 175000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Battery-Operated Ergonomic Tooling & Press Feeding Table Rated 250 Kg\n' +
      '• Extra-Wide Platform (1500 x 1000 mm) Equipped with Heavy-Duty Ball Transfer Units\n' +
      '• Lift Range: 600 mm Lowered to 1100 mm Raised via 0.8 kW DC Hydraulic Powerpack\n' +
      '• Powered by 12V / 130Ah Lead-Acid Battery with 4-Side PVC Fabric Safety Bellows\n' +
      '• Ideal for Zero-Effort Omni-Directional Tool & Mold Positioning',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0050',
      modelNumber: 'ADSP250',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '250 Kg',
      liftHeight: '600 mm Min to 1100 mm Max Height',
      dimensions: '1500 x 1000 mm Ball Transfer Top + Bellows',
      powerSupply: '0.8 kW DC Powerpack, 12V / 130Ah Battery',
      keyHighlights: '1500x1000 mm Ball Transfer Deck + 4-Side Safety Bellows',
      searchAliases: 'adsp250 adsp 250 aepl-e-0050 ball transfer table 250kg bellow',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSP250 (AEPL-E-0050)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '250 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Deck Type', value: '1500 x 1000 mm with Ball Transfer Units' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powerpack & Battery', value: '0.8 kW Motorized Pack, 12V / 130Ah Battery' },
        { category: 'C. SAFETY', parameter: 'Guard & Wheels', value: '4-Side PVC Fabric Safety Bellow, PU Wheels' }
      ]
    }
  },
  {
    itemCode: 'ADSPS350',
    name: 'AEPL Battery-Powered Double Scissor Lift Table 350 Kg (ADSPS350)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 160000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Powered Double-Scissor Mobile Lift Table Rated 350 Kg with 1300–1500 mm Reach\n' +
      '• Platform Size: 910 x 500 mm (Configurable with 32 Ball Transfer Units or Gravity Rollers)\n' +
      '• Motorized Hydraulic Elevation (400–1300 mm Standard / 360–1500 mm Option)\n' +
      '• Built-in 12V / 120Ah Deep-Cycle Battery with Integral Charger & Battery Gauge\n' +
      '• Heavy-Duty Polyurethane Wheels with Dual Foot Brakes & Emergency Stop',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0049',
      modelNumber: 'ADSPS350',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '350 Kg',
      liftHeight: '400 mm Min to 1300 mm Max (1500 mm Opt.)',
      dimensions: '910 x 500 mm (32 Ball Transfer / Gravity Roller Option)',
      powerSupply: '12V / 120Ah Battery Motorized Lift',
      keyHighlights: '350 Kg Battery Double-Scissor w/ Ball/Roller Deck',
      searchAliases: 'adsps350 adsps 350 aepl-e-0049 powered scissor table 350kg ball transfer',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSPS350 (AEPL-E-0049)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '350 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Options', value: '910 x 500 mm w/ 32 Ball Transfer or Gravity Rollers' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Power Supply & Lift', value: 'Motorized 12V / 120Ah Battery, 400–1300 mm Lift' },
        { category: 'C. WHEELS', parameter: 'Castors', value: 'Polyurethane (PU) Swivel Castors w/ Brakes' }
      ]
    }
  },
  {
    itemCode: 'ASPS1700-D',
    name: 'AEPL Powered High-Reach Ball Transfer Scissor Table 1700 mm (ASPS1700-D)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 175000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• High-Elevation Powered Double Scissor Lift Table Rated 200 Kg up to 1700 mm Height\n' +
      '• Platform Size: 1200 x 610 mm with 32 Flush Ball Transfer Units & 3-Side Toe Guards\n' +
      '• Lift Range: 500 mm Lowered to 1700 mm Raised for High Rack & EV Battery Pack Work\n' +
      '• Powered by 12V / 120Ah Amaron Industrial Battery with Onboard Auto Charger\n' +
      '• Smooth Electric Push-Button Lift Control & Heavy Polyurethane Locking Castors',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0049',
      modelNumber: 'ASPS1700-D',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '200 Kg',
      liftHeight: '500 mm Min to 1700 mm Max Height',
      dimensions: '1200 x 610 mm (32 Ball Transfer + 3-Side Guard)',
      powerSupply: '12V / 120Ah Amaron Battery + Charger',
      keyHighlights: '1700 mm High Reach Powered Table + 32 Ball Units',
      searchAliases: 'asps1700-d asps1700d aepl-e-0049 powered scissor 1700mm ball transfer',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASPS1700-D (AEPL-E-0049)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '200 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Guards', value: '1200 x 610 mm, 32 Ball Transfer Units + 3-Side Toe Guard' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Elevation & Battery', value: '500–1700 mm, 12V / 120Ah Amaron Battery' },
        { category: 'C. WHEELS', parameter: 'Wheels', value: 'Heavy-Duty Polyurethane (PU) Castors w/ Locks' }
      ]
    }
  },
  {
    itemCode: 'ADSP500',
    name: 'AEPL Battery-Powered Scissor Lift Table 500 Kg (ADSP500)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 135000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Motorized Battery-Operated Mobile Scissor Lift Table Rated 500 Kg\n' +
      '• Platform Size: 1000 x 520 mm (Standard 815 x 500 mm Option) | 340–900 mm Lift\n' +
      '• High-Efficiency 12V DC Hydraulic Powerpack eliminating Operator Foot Fatigue\n' +
      '• Built-in 12V / 120Ah Deep-Cycle Battery with Charge Indicator & Smart Charger\n' +
      '• Heavy-Duty Polyurethane Swivel Castors with Brake Locks & Anti-Pinch Frame',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0055',
      modelNumber: 'ADSP500',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '340 mm Min to 900 mm Max Height',
      dimensions: '1000 x 520 mm Top Deck',
      powerSupply: '12V / 120Ah Battery Motorized Lift',
      keyHighlights: '500 Kg Battery Scissor Lift Table, Push-Button Lift',
      searchAliases: 'adsp500 adsp 500 aepl-e-0055 battery powered scissor lift table 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSP500 (AEPL-E-0055)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '1000 x 520 mm (340–900 mm Lift)' },
        { category: 'B. ELECTRICAL', parameter: 'Powerpack & Battery', value: '12V DC Motorized Pump + 12V/120Ah Battery' },
        { category: 'C. WHEELS', parameter: 'Castors', value: 'PU Swivel & Rigid Castors with Brakes' }
      ]
    }
  },
  {
    itemCode: 'ADSP500-C',
    name: 'AEPL Custom Powered Scissor Lift Table 500 Kg w/ Rollers & Bellows (ADSP500-C)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 220000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Customised Battery-Powered Scissor Lift Table Rated 500 Kg for OEM Line Integration\n' +
      '• Custom Deck (1200 x 650 mm) w/ Ball Transfer / Heavy Roller Top & PVC Safety Bellows\n' +
      '• Motorized DC Powerpack & 12V / 130Ah Battery with Dual Push-Button Pendant Control\n' +
      '• Mechanical Safety Detents, End-Stop Guards & Integrated Overload Relief Valve\n' +
      '• Precision Machined Scissor Pivot Bushings with Lubrication Nipples',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0056',
      modelNumber: 'ADSP500-C',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '420 mm Min to 1100 mm Max (Customizable)',
      dimensions: '1200 x 650 mm Custom Roller/Ball Deck + Bellows',
      powerSupply: '12V / 130Ah Battery Motorized Powerpack',
      keyHighlights: 'Custom 500 Kg Powered Table w/ Bellows & Rollers',
      searchAliases: 'adsp500-c adsp500c aepl-e-0056 customized powered scissor table 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSP500-C (AEPL-E-0056)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Custom Top Deck', value: '1200 x 650 mm Roller / Ball Transfer + Safety Bellows' },
        { category: 'B. ELECTRICAL', parameter: 'Battery & Control', value: '12V / 130Ah Battery + Dual Pendant Control' },
        { category: 'C. WHEELS', parameter: 'Running Gear', value: 'Heavy-Duty PU Locking Castors' }
      ]
    }
  },
  {
    itemCode: 'ABODL 1.0',
    name: 'AEPL Battery-Operated Die Loader 1.0 Ton w/ Powered Push-Pull & Biometric (ABODL 1.0)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 895000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Battery-Operated Walk-Behind / Stand-On Die Loader Rated 1000 Kg (1.0 Ton)\n' +
      '• Platform Size: 850 x 850 mm | Lifting Height: 1750 mm | Overall Width: 950 mm\n' +
      '• Integrated Battery-Operated Hydraulic Push-Pull Die Transfer Arm for Injection Presses\n' +
      '• 100 mm Fixed 3-Side Toe Guard & Front Detachable Toe Guard + Operator Standing Deck\n' +
      '• Biometric Access Interlock Ensuring Only Certified Die Setters Operate Equipment',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0190',
      modelNumber: 'ABODL 1.0',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton Die Payload)',
      liftHeight: '1750 mm Max Press Bed Elevation',
      dimensions: '850 x 850 mm Deck | Overall Width 950 mm',
      powerSupply: '24V Battery Operated Drive, Lift & Push-Pull',
      keyHighlights: 'Biometric Access, Motorized Hydraulic Push-Pull Arm',
      searchAliases: 'abodl 1.0 aepl-e-0190 die loader 1 ton biometric push pull arm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABODL 1.0 (AEPL-E-0190)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Die Load & Platform', value: '1000 Kg on 850 x 850 mm Deck (950 mm Width)' },
        { category: 'B. HYDRAULIC MECHANISM', parameter: 'Die Transfer Arm', value: 'Battery-Operated Hydraulic Push-Pull Arm + 1750 mm Lift' },
        { category: 'C. SAFETY & SECURITY', parameter: 'Interlocks & Guards', value: 'Biometric Provision + 100 mm Toe Guards (Front Detachable)' }
      ]
    }
  },
  {
    itemCode: 'ALPSL0.2',
    name: 'AEPL Pitless Low-Profile Electro-Hydraulic Scissor Table 200 Kg (ALPSL0.2)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'LOW_PROFILE_SCISSOR',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 340000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stationary Floor-Mounted Pitless Low-Profile Hydraulic Scissor Lift Table (200 Kg)\n' +
      '• Closed Height ~85–105 mm Allowing Direct Floor Placement Without Civil Pit Excavation\n' +
      '• Smooth 3-Phase Electro-Hydraulic Powerpack with Heavy-Duty Foot/Pendant Control\n' +
      '• Anti-Pinch Perimeter Aluminum Safety Trip Bar & Hose-Burst Safety Check Valve\n' +
      '• Ideal for Ergonomic Workstation Positioning & End-of-Line Palletizing',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ALPSL0.2',
      brand: 'AEPL',
      presetKey: 'LOW_PROFILE_SCISSOR',
      loadCapacity: '200 Kg',
      liftHeight: '85–105 mm Closed to 850 mm Raised',
      dimensions: '1300 x 800 mm Platform',
      powerSupply: '3 Ph AC 415V 50Hz External Powerpack',
      keyHighlights: 'Zero-Pit Installation, Anti-Pinch Perimeter Trip Bar',
      searchAliases: 'alpsl0.2 alpsl 0.2 aepl-e-0001 low profile scissor lift 200kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ALPSL0.2 (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '200 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Mounting & Height', value: 'Floor Mounted Pitless, ~95 mm Closed to 850 mm Max' },
        { category: 'B. ELECTRICAL', parameter: 'Power Supply', value: '3 Phase 415V AC External Hydraulic Pack' }
      ]
    }
  },
  {
    itemCode: 'ALPSL 0.8 R',
    name: 'AEPL Low-Profile Roller-Top Scissor Lift 800 Kg - 2000x1000 mm (ALPSL 0.8 R)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'LOW_PROFILE_SCISSOR',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 350000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Low-Profile Stationary Scissor Lift Rated 800 Kg with Integrated MS Gravity Roller Top\n' +
      '• Platform Size: 2000 x 1000 mm Fitted with 20–21 Nos Heavy-Duty MS Gravity Rollers\n' +
      '• Scissor Closed Height 180 mm (+90 mm Roller Height) | Travel 530 mm | Max Height 800 mm\n' +
      '• Driven by 3 HP External Hydraulic Powerpack (415V AC) with Solenoid Control\n' +
      '• Seamless Conveyor Line In-Feed / Out-Feed Transfer for Packaging & Assembly',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0076',
      modelNumber: 'ALPSL 0.8 R',
      brand: 'AEPL',
      presetKey: 'LOW_PROFILE_SCISSOR',
      loadCapacity: '800 Kg',
      liftHeight: '180/270 mm Closed to 800 mm Max (530 mm Stroke)',
      dimensions: '2000 x 1000 mm (20–21 MS Gravity Rollers)',
      powerSupply: '3 HP 3-Ph 415V External Powerpack',
      keyHighlights: '20–21 MS Gravity Rollers, 2000x1000 mm Deck, 800 Kg',
      searchAliases: 'alpsl 0.8 r alpsl0.8r aepl-e-0076 low profile roller scissor lift 800kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ALPSL 0.8 R (AEPL-E-0076)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '800 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Roller Top Specification', value: '2000 x 1000 mm w/ 20–21 Nos MS Gravity Rollers (90 mm H)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Height & Stroke', value: '180 mm Scissor Closed, 530 mm Travel, 800 mm Max' },
        { category: 'C. POWERPACK', parameter: 'Drive Unit', value: '3 HP 3-Phase 415V Hydraulic Powerpack' }
      ]
    }
  },
  {
    itemCode: 'ETL1002',
    name: 'AEPL Low-Profile Pitless Scissor Lift Table 1000 Kg w/ Ramp (ETL1002)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'LOW_PROFILE_SCISSOR',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 269250,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Low-Profile Floor-Mounted Scissor Lift Table Rated 1000 Kg (1.0 Ton) No-Pit Design\n' +
      '• Platform Size: 1600 x 1000 mm | Lowest Height: 105 mm to Max Height: 850 mm\n' +
      '• Supplied with Heavy-Duty MS Approach Ramp for Direct Hand Pallet Truck Entry\n' +
      '• Equipped with 3-Side Fixed Wheel Stoppers + 1-Side Manual Hinged Wheel Stopper\n' +
      '• External 3-Phase 415V Electro-Hydraulic Powerpack with Push-Button Station',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0076',
      modelNumber: 'ETL1002',
      brand: 'AEPL',
      presetKey: 'LOW_PROFILE_SCISSOR',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '105 mm Lowest to 850 mm Max Height',
      dimensions: '1600 x 1000 mm + MS Entry Ramp',
      powerSupply: '3-Phase AC 415V External Powerpack',
      keyHighlights: '105mm Closed Profile + MS Entry Ramp + 4-Side Stoppers',
      searchAliases: 'etl1002 etl 1002 aepl-e-0076 low profile scissor lift 1000kg ramp',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ETL1002 (AEPL-E-0076)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Ramp', value: '1600 x 1000 mm + MS Ramp & 3 Fixed/1 Hinged Stopper' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Elevation Range', value: '105 mm Closed to 850 mm Raised' },
        { category: 'C. ELECTRICAL', parameter: 'Power Supply', value: '3-Phase AC 415V External Pack' }
      ]
    }
  },
  {
    itemCode: 'ALPSL 1.5F',
    name: 'AEPL Flat-Top Low-Profile Scissor Lift Table 1500 Kg (ALPSL 1.5F)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'LOW_PROFILE_SCISSOR',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 245000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Flat-Top Ultra-Low Profile Scissor Lift Table Rated 1500 Kg (1.5 Ton)\n' +
      '• Platform Size: 1600 x 1200 mm | Closed Height: 105 mm to Max Height: 870 mm\n' +
      '• Hands-Free Industrial Foot-Switch (or Push-Button) Up/Down Control Pedestal\n' +
      '• 380–440V / 3-Phase / 50Hz External Hydraulic Powerpack with Anti-Pinch Toe Guard\n' +
      '• High-Tensile Solid Scissor Arms with Self-Lubricating Bronze Bushes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0076',
      modelNumber: 'ALPSL 1.5F',
      brand: 'AEPL',
      presetKey: 'LOW_PROFILE_SCISSOR',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '105 mm Lowest to 870 mm Max Height',
      dimensions: '1600 x 1200 mm Solid Flat Platform',
      powerSupply: '380–440V / 3 Ph / 50Hz External Powerpack',
      keyHighlights: '1.5T Flat-Top 105mm Profile, Foot Switch Control',
      searchAliases: 'alpsl 1.5f alpsl1.5f aepl-e-0076 low profile flat scissor table 1500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ALPSL 1.5F (AEPL-E-0076)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '1600 x 1200 mm Flat Plate' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Height Range', value: '105 mm Lowest to 870 mm Max' },
        { category: 'C. ELECTRICAL', parameter: 'Power & Control', value: '380–440V 3-Ph 50Hz + Foot Switch Up/Down' }
      ]
    }
  },
  {
    itemCode: 'ALPSL 1.5U',
    name: 'AEPL U-Type Low-Profile Pallet Scissor Table 1500 Kg (ALPSL 1.5U)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'LOW_PROFILE_SCISSOR',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 230000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Pitless U-Shape Open-Center Low-Profile Scissor Table Rated 1500 Kg (1.5 Ton)\n' +
      '• Outer Size: 1600 x 1160 mm with U-Cutout (1030 x 560 mm) for Direct Pallet Truck Drop\n' +
      '• Closed Height: 105 mm to Max Height: 860 mm — Eliminates Need for Approach Ramp\n' +
      '• 380–440V / 3-Phase / 50Hz External Hydraulic Powerpack with Anti-Pinch Trip Frame\n' +
      '• Ideal for High-Speed Pallet Unstacking & Stretch-Wrapping Stations',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0076',
      modelNumber: 'ALPSL 1.5U',
      brand: 'AEPL',
      presetKey: 'LOW_PROFILE_SCISSOR',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '105 mm Lowest to 860 mm Max Height',
      dimensions: '1600 x 1160 mm (U-Slot 1030 x 560 mm)',
      powerSupply: '380–440V / 3 Ph / 50Hz External Powerpack',
      keyHighlights: 'U-Shape Direct HPT Entry Without Ramp, 1500 Kg',
      searchAliases: 'alpsl 1.5u alpsl1.5u u-type low profile scissor table 1500kg aepl-e-0076',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ALPSL 1.5U (AEPL-E-0076)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & U-Cutout', value: '1600 x 1160 mm Outer | 1030 x 560 mm U-Inner Slot' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Height Range', value: '105 mm Lowest to 860 mm Max' },
        { category: 'C. ELECTRICAL', parameter: 'Power Supply', value: '380–440V / 3 Ph / 50Hz External Powerpack' }
      ]
    }
  },
  {
    itemCode: 'AMSL 0.5-5.5',
    name: 'AEPL Full-Electric Self-Propelled Mobile Scissor Lift 500 Kg - 5.5M (AMSL 0.5-5.5)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1275750,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Full-Electric Battery-Operated Self-Propelled Mobile Scissor Lift Rated 500 Kg\n' +
      '• Main Platform: 2000 x 1200 mm + 1200 mm Hydraulic Extension Deck (Full 500 Kg Rated)\n' +
      '• Max Platform Height: 5500 mm (Working Height ~7500 mm) | Lift Speed 1.5–2 m/min\n' +
      '• Motorized Drive Handle Travel + Interlocked Dual Platform Doors, Floor Locks & Extension\n' +
      '• Heavy-Duty Deep-Cycle Battery System for Zero-Emission Cleanroom/Factory Work',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0090',
      modelNumber: 'AMSL 0.5-5.5',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '500 Kg (Incl. 1200mm Extension)',
      liftHeight: '5500 mm Max Platform Height',
      dimensions: '2000 x 1200 mm + 1200 mm Hydraulic Ext.',
      powerSupply: 'Battery Operated Motorized Lift & Drive',
      keyHighlights: 'Full Electric 500 Kg Mobile Scissor w/ Hydraulic Extension & Full Interlocks',
      searchAliases: 'amsl 0.5-5.5 amsl0.5-5.5 aepl-e-0090 full electric mobile scissor 5.5m 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMSL 0.5-5.5 (AEPL-E-0090)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Height', value: '500 Kg up to 5500 mm Platform Height' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Extension', value: '2000 x 1200 mm + 1200 mm Hydraulic Ext. (500 Kg)' },
        { category: 'B. DRIVE & OPERATION', parameter: 'Travel & Lift', value: 'Full Battery Motorized Drive Handle & Lift (1.5–2 m/min)' },
        { category: 'C. SAFETY INTERLOCKS', parameter: 'Interlocking', value: '2 Doors + Floor Locks + Extension Interlocked' }
      ]
    }
  },
  {
    itemCode: 'ASL 0.2 FM',
    name: 'AEPL Floor-Mounted Electro-Hydraulic Scissor Lift 200 Kg (ASL 0.2 FM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 330000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Precision Floor-Mounted Electro-Hydraulic Scissor Lift Rated 200 Kg\n' +
      '• Heavy-Duty Fabricated Scissor Linkage with Chrome Plated Hydraulic Cylinders\n' +
      '• Push-Button Inching Control with Limit Switches & Emergency Stop\n' +
      '• Available with Custom Platform Barricades, Flaps & 4-Side Safety Bellows\n' +
      '• 3-Phase 415V Hydraulic Powerpack with Flow Control & Hose-Burst Lock Valve',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 0.2 FM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '200 Kg',
      liftHeight: 'Customizable 1000–2500 mm Travel',
      dimensions: '1500 x 1000 mm Platform (Custom)',
      powerSupply: '3 Ph AC 415V 50Hz',
      keyHighlights: 'Floor-Mounted 200 Kg Industrial Scissor Lift',
      searchAliases: 'asl 0.2 fm asl0.2fm aepl-e-0001 floor mounted scissor lift 200kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 0.2 FM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '200 Kg (Floor Mounted)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Control & Safety', value: 'Inching Mode Push Button, Hose-Burst Valve, Limit Switches' },
        { category: 'C. ELECTRICAL', parameter: 'Power Supply', value: '3 Ph AC 415V 50Hz' }
      ]
    }
  },
  {
    itemCode: 'ASL 0.5 FM',
    name: 'AEPL Long-Platform Floor-Mounted Scissor Lift 500 Kg - 5200x800 (ASL 0.5 FM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 410000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Long-Span Floor-Mounted Electro-Hydraulic Scissor Lift Rated 500 Kg (5200 x 800 mm)\n' +
      '• Closed Height 400 mm | Travel 1000 mm | Raised Height 1400 mm | 1 Pair Scissor\n' +
      '• 3 HP Hydraulic Powerpack Driving Dual Synchronous Hydraulic Cylinders (2–3 m/min)\n' +
      '• 900 mm 2-Side Safety Railings & 2-Side Doors + Wireless Remote Inching Operation\n' +
      '• 4-Side Safety Bellows Option for Clean Machine-Side Assembly Lines',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 0.5 FM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '400 mm Min to 1400 mm Max (1000 mm Travel)',
      dimensions: '5200 x 800 mm (Usable 5100 x 700 mm)',
      powerSupply: '3 HP 3-Ph 415V + Wireless Remote',
      keyHighlights: '5.2m Long Platform, Wireless Remote + 900mm Railings',
      searchAliases: 'asl 0.5 fm asl 05 fm asl0.5fm aepl-e-0001 floor mounted scissor lift 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 0.5 FM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity & Platform', value: '500 Kg | 5200 x 800 mm (Usable 5100 x 700 mm)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Height & Cylinders', value: '400–1400 mm (1000 mm Travel), 2 Cylinders, 3 HP' },
        { category: 'C. SAFETY & CONTROLS', parameter: 'Control & Guarding', value: 'Wireless Remote Inching Mode + 900 mm Railing & Doors' }
      ]
    }
  },
  {
    itemCode: 'ASL 0.5 SDC',
    name: 'AEPL Semi-DC Hydraulic Scissor Lift 500 Kg w/ Extension (ASL 0.5 SDC)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 310000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Battery-Operated Semi-DC Mobile Hydraulic Scissor Lift Rated 500 Kg Main + 100 Kg Ext.\n' +
      '• Main Platform: 1400 x 700 mm + 500 x 550 mm Slide-Out Extension Platform\n' +
      '• Lift Range: 1000 mm Closed to 2500 mm Max Elevation with 4-Side Safety Bellow\n' +
      '• 1 HP Battery-Operated Powerpack Powered by 12V Exide Battery & Automatic Charger\n' +
      '• Manual Push/Pull Heavy Castors for Maintenance & Bay Access Without Trailing Cables',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 0.5 SDC',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '500 Kg Main + 100 Kg Extension',
      liftHeight: '1000 mm Closed to 2500 mm Max Height',
      dimensions: '1400 x 700 mm + 500 x 550 mm Ext. + Bellows',
      powerSupply: '1 HP 12V DC Exide Battery + Charger',
      keyHighlights: 'Semi-DC 12V Battery Lift w/ Extension Deck & Safety Bellow',
      searchAliases: 'asl 0.5 sdc asl0.5sdc aepl-e-0001 semi dc scissor lift 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 0.5 SDC (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Capacity', value: '500 Kg Main Platform / 100 Kg Extension Deck' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Extension', value: '1400 x 700 mm + 500 x 550 mm + Safety Bellow' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powerpack & Battery', value: '1 HP Lift Motor, 12V Exide Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'ASL 1',
    name: 'AEPL Electro-Hydraulic Scissor Lift 1000 Kg (ASL 1)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 287625,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Standard Industrial Electro-Hydraulic Scissor Lift Rated 1000 Kg (1.0 Ton)\n' +
      '• Heavy-Duty Fabricated MS Platform (2300 x 600 / 2200 x 2000 mm Customizable)\n' +
      '• Smooth 3 HP / 3-Phase 415V Hydraulic Powerpack with Inching Mode Push-Button Control\n' +
      '• Equipped with Hose-Burst Safety Check Valve, Overload Relief & Limit Switches\n' +
      '• Configurable for Shallow Pit or Direct Floor Installation with Manual Transfer Flap',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '300 mm Closed to 1000–1800 mm Raised',
      dimensions: '2300 x 600 / 2200 x 2000 mm Custom Platform',
      powerSupply: '3 HP 3 Ph AC 415V 50Hz',
      keyHighlights: '1 Ton Standard Electro-Hydraulic Scissor Table',
      searchAliases: 'asl 1 asl-1 aepl-e-0001 1 ton scissor lift electro hydraulic',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1 (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity', value: '1000 Kg (1.0 Ton)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Motor & Operation', value: '3 HP 415V 3-Ph, Inching Control + Safety Valves' }
      ]
    }
  },
  {
    itemCode: 'ASL 1 PM',
    name: 'AEPL Pit-Mounted Electro-Hydraulic Scissor Lift 1.0 Ton (ASL 1 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 275000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• AEPL Bestselling Pit-Mounted Electro-Hydraulic Scissor Lift Rated 1000 Kg (1.0 Ton)\n' +
      '• Platform Size: 2500 x 2000 mm (Pit 2650 x 2100 mm) | Closed 500 mm | Travel 1600 mm\n' +
      '• Flush Floor-Level Docking at Lowered Position with 1-Side Manual Hinged Flap\n' +
      '• 3 HP CG / ABB / Siemens Powerpack (3-Ph 415V AC) at 3 m/min Lifting Speed\n' +
      '• 2-Side 900 mm MS Safety Railings, Inching Mode Panel & Mechanical Maintenance Props',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '500 mm Pit to 2100 mm Raised (1600 mm Travel)',
      dimensions: '2500 x 2000 mm Deck | Pit 2650 x 2100 mm',
      powerSupply: '3 HP CG Motor, 3-Ph 415V AC',
      keyHighlights: 'Flush-Floor Pit Mounted 1.0T Dock Scissor, 900mm Railings',
      searchAliases: 'asl 1 pm asl1pm pit mounted asl 1 pm aepl-e-0001 scissor lift 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (Pit Mounted Flush Floor)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Pit Size', value: '2500 x 2000 mm (Usable 2500 x 1900 mm) | Pit 2650 x 2100 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Stroke & Motor', value: '1600 mm Travel (Min 500 / Max 2100 mm), 3 HP CG Motor, 3 m/min' },
        { category: 'C. SAFETY', parameter: 'Railings & Flap', value: '2-Side 900 mm Safety Railing + 1-Side Manual Flap, Golden Yellow' }
      ]
    }
  },
  {
    itemCode: 'ASL 1 PM - FLP',
    name: 'AEPL Flameproof (FLP Ex-d) Pit Scissor Lift 1.0 Ton - 6.5M (ASL 1 PM - FLP)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 583500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• ATEX/PESO Zone-1/2 Flameproof (FLP) Pit-Mounted Scissor Lift Rated 1000 Kg\n' +
      '• High Elevation: 1000 mm Closed to 6500 mm Max (5500 mm Stroke) with 2 Stability Guides\n' +
      '• Platform Size: 2000 x 1500 mm w/ 900 mm 2-Side Railings & 2-Side Manual Doors\n' +
      '• Powered by 5 HP Crompton Flameproof Motor & FLP Push-Button Inching Station\n' +
      '• Engineered for Paint Booths, Solvent Sheds, Chemical & Pharma Hazardous Zones',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1 PM - FLP',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton FLP)',
      liftHeight: '1000 mm Closed to 6500 mm Max (5500 mm Travel)',
      dimensions: '2000 x 1500 mm + Dual Vertical Guides',
      powerSupply: '5 HP Crompton Flameproof (FLP) 3-Ph 415V',
      keyHighlights: 'Certified Flameproof (FLP) 5 HP Motor, 5.5m Stroke + 2 Guides',
      searchAliases: 'asl 1 pm flp asl 1 pm - flp flameproof scissor lift aepl-e-0001 1 ton flp',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1 PM - FLP (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (Hazardous Area FLP Rated)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Guides', value: '2000 x 1500 mm + 2 Vertical Stability Guides + Doors' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Elevation Range', value: '1000 mm Pit to 6500 mm Max (5500 mm Travel)' },
        { category: 'C. ELECTRICAL (FLP)', parameter: 'Powerpack Motor', value: '5 HP Crompton Flameproof (Ex-d) Motor & FLP Controls' }
      ]
    }
  },
  {
    itemCode: 'ASL 1 FM',
    name: 'AEPL Double-Scissor Floor-Mounted High-Lift 1.0 Ton (ASL 1 FM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 495500,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Floor-Mounted Double-Scissor Electro-Hydraulic Lift Rated 1000 Kg (1.0 Ton)\n' +
      '• Extra-Wide Platform: 3000 x 2600 mm (Usable 2900 x 2500 mm) | 2 Scissor Pairs\n' +
      '• High Elevation: 800 mm Closed to 4400 mm Max Height (3600 mm Stroke)\n' +
      '• 3 HP Powerpack with Dual Hydraulic Cylinders, Auto + Inching Mode Control\n' +
      '• 900 mm 2-Side Railings & 2-Side Platform Doors for Inter-Mezzanine Material Transfer',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1 FM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '800 mm Min to 4400 mm Max (3600 mm Travel)',
      dimensions: '3000 x 2600 mm Deck (Usable 2900 x 2500 mm)',
      powerSupply: '3 HP 3-Ph 415V Auto + Inching Panel',
      keyHighlights: '3000x2600mm Large Floor-Mounted 3.6m Travel Double Scissor',
      searchAliases: 'asl 1 fm fm asl 1 fm aepl-e-0001 floor mounted scissor 1 ton 4.4m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1 FM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Scissors', value: '3000 x 2600 mm, 2 Pairs Scissor Arms, 2 Hyd. Cylinders' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Stroke & Drive', value: '800–4400 mm (3600 mm Stroke), 3 HP, Auto + Inching' },
        { category: 'C. SAFETY', parameter: 'Enclosure', value: '2-Side 900 mm Railing & 2-Side Access Doors' }
      ]
    }
  },
  {
    itemCode: 'ASL 1 M',
    name: 'AEPL AC-Powered Mobile Electro-Hydraulic Scissor Lift 1.0 Ton (ASL 1 M)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 360000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Mobile AC-Powered Electro-Hydraulic Scissor Lift Rated 1000 Kg (1.0 Ton)\n' +
      '• Roll-to-Workstation Flexibility with 4-Point Mechanical Floor Lock Jacks & PU Wheels\n' +
      '• 3-Phase 415V (or Single-Phase Option) Powerpack with Push-Button Up/Down Pendant\n' +
      '• Heavy Chequered Deck with Removable Guardrail / Roller Attachment Provision\n' +
      '• Ideal for Shared Machine Maintenance, Mold Changeover & Truck Bay Flexibility',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1 M',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '450 mm Closed to 1800–2500 mm Raised',
      dimensions: '2000 x 1200 mm Mobile Platform',
      powerSupply: '3 Ph 415V AC Plug-In Hydraulic Pack',
      keyHighlights: 'Mobile 1T Scissor w/ Floor Lock Jacks & PU Castors',
      searchAliases: 'asl 1 m asl1m aepl-e-0001 mobile ac scissor lift 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1 M (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg Mobile' },
        { category: 'B. MOBILITY & LOCKS', parameter: 'Castors & Floor Locks', value: 'Heavy-Duty PU/Nylon Wheels + Mechanical Floor Locks' },
        { category: 'C. ELECTRICAL', parameter: 'Power Supply', value: '415V 3-Phase AC Plug-In Powerpack' }
      ]
    }
  },
  {
    itemCode: 'ASL 1 MDC',
    name: 'AEPL Full-Electric Battery Self-Propelled Mobile Dock Scissor Lift 1.0 Ton (ASL 1 MDC)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1225000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Self-Propelled Battery-Operated Mobile Dock Scissor Lift Rated 1000 Kg (1.0 Ton)\n' +
      '• Cord-Free Motorized Travel & Motorized Hydraulic Elevation for Multi-Bay Dock Operation\n' +
      '• Interlocked Safety Guardrails, Fold-Down Loading Bridge Flap & Outrigger Locks\n' +
      '• Industrial 24V Deep-Cycle / Li-Ion Battery Pack with Onboard Automatic Charger\n' +
      '• Eliminates Civil Dock Pits Across Multi-Gate Warehouses',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1 MDC',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '350 mm Closed to 1800–2500 mm Max',
      dimensions: '2200 x 1500 mm Mobile Dock Deck',
      powerSupply: '24V Industrial Battery Full-Electric Drive & Lift',
      keyHighlights: 'Self-Propelled Battery 1T Mobile Dock Scissor',
      searchAliases: 'asl 1 mdc asl1mdc aepl-e-0001 full electric mobile scissor lift 1 ton dc',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1 MDC (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg Self-Propelled' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powertrain', value: '24V Battery Motorized Travel & Hydraulic Lift' },
        { category: 'C. SAFETY', parameter: 'Dock Interlocks', value: 'Flap + Guardrails + Floor Locks + Emergency Stop' }
      ]
    }
  },
  {
    itemCode: 'ASL 1.5 PM',
    name: 'AEPL Pit-Mounted Double-Scissor Lift 1.5 Ton - 2700 mm (ASL 1.5 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 300000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Pit-Mounted Double-Scissor Electro-Hydraulic Lift Rated 1500 Kg (1.5 Ton)\n' +
      '• Compact Pit Footprint: 1600 x 1200 mm Platform (Usable 1500 x 1100 mm, Pit 1700 x 1300 mm)\n' +
      '• Extended 2000 mm Stroke: 700 mm Pit Depth to 2700 mm Raised Height (2 Scissor Pairs)\n' +
      '• 3 HP CG / Siemens Motor Powerpack (415V AC) at 2–3 m/min Inching Operation\n' +
      '• Includes 2-Side 900 mm Safety Railings & Golden Yellow Industrial Enamel Coating',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1.5 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '700 mm Pit to 2700 mm Raised (2000 mm Travel)',
      dimensions: '1600 x 1200 mm Deck | Pit 1700 x 1300 mm',
      powerSupply: '3 HP CG / Siemens, 3-Ph 415V AC',
      keyHighlights: '1.5T Double Scissor 2000mm Stroke in Compact Pit',
      searchAliases: 'asl 1.5 pm pit mounted asl 1.5 pm asl1.5pm aepl-e-0001 scissor lift 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1.5 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Pit Size', value: '1600 x 1200 mm (Usable 1500 x 1100 mm) | Pit 1700 x 1300 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Travel & Powerpack', value: '2000 mm Stroke (700–2700 mm), 2 Pairs Scissor, 3 HP CG/Siemens' },
        { category: 'C. SAFETY', parameter: 'Guarding', value: '2-Side 900 mm MS Safety Railings, Inching Mode' }
      ]
    }
  },
  {
    itemCode: 'ASL 1.5 FM',
    name: 'AEPL Heavy-Duty Custom Floor-Mounted Scissor Lift 1.5 Ton (ASL 1.5 FM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1645000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Custom Floor-Mounted Multi-Scissor Industrial Lift System (1500 Kg)\n' +
      '• Engineered for High-Elevation Line Feeding, Large Auto Body/Component Jigs & Mez. Docking\n' +
      '• Full Height Guarding Enclosure with Interlocked Gates & Synchronized Cylinders\n' +
      '• Heavy-Duty 415V Powerpack with Auto-Leveling Push-Button Floor Calling Panels\n' +
      '• Custom Structural Safety Stops & Heavy Anchor Mounting Footings',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 1.5 FM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: 'Custom High-Elevation Floor Mounted',
      dimensions: 'Custom Multi-Scissor Wide Platform',
      powerSupply: '5 HP 3-Ph 415V Auto + Inching System',
      keyHighlights: 'Heavy-Duty Custom 1.5T Multi-Scissor Floor Lift',
      searchAliases: 'asl 1.5 fm asl1.5fm aepl-e-0001 floor mounted scissor 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 1.5 FM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (Custom Multi-Scissor)' },
        { category: 'B. HYDRAULIC & SAFETY', parameter: 'Control System', value: '3-Ph 415V Powerpack w/ Interlocked Doors & Guards' }
      ]
    }
  },
  {
    itemCode: 'ASL 2 PM',
    name: 'AEPL Pit-Mounted Electro-Hydraulic Scissor Lift 2.0 Ton (ASL 2 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 325000,
    unit: 'NOS',
    stockQuantity: 5,
    reorderLevel: 2,
    description:
      '• Industrial Pit-Mounted Electro-Hydraulic Dock Scissor Lift Rated 2000 Kg (2.0 Ton)\n' +
      '• Platform Size: 2500 x 2000 mm (Usable 2500 x 1900 mm) | Pit Size 2650 x 2100 mm\n' +
      '• Travel 1600 mm (500 mm Closed to 2100 mm Max) with Single Heavy Scissor Arm Pair\n' +
      '• 3 HP CG / BB Hydraulic Powerpack (3-Ph 415V) with Dual Lifting Cylinders (3 m/min)\n' +
      '• 2-Side 900 mm Safety Railings, 1-Side Manual Dock Flap & Optional 4-Side Safety Bellow',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 2 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '500 mm Pit to 2100 mm Max (1600 mm Travel)',
      dimensions: '2500 x 2000 mm | Pit 2650 x 2100 mm',
      powerSupply: '3 HP CG Motor, 3-Ph 415V AC',
      keyHighlights: 'AEPL Standard 2.0T Pit Dock Scissor, Dual Cylinders',
      searchAliases: 'asl 2 pm pit mounted asl 2 pm asl2pm aepl-e-0001 2 ton scissor lift',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 2 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Pit Size', value: '2500 x 2000 mm (Usable 2500 x 1900 mm) | Pit 2650 x 2100 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Travel & Powerpack', value: '1600 mm Travel (500–2100 mm), Dual Cylinders, 3 HP CG, 3 m/min' },
        { category: 'C. SAFETY', parameter: 'Railings & Dock Flap', value: '2-Side 900 mm Railing + 1-Side Manual Flap' }
      ]
    }
  },
  {
    itemCode: 'ASL 2 FM',
    name: 'AEPL Floor-Mounted Wide-Deck Scissor Lift 2.0 Ton - 3000x3000 mm (ASL 2 FM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 370000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Floor-Mounted Wide-Platform Electro-Hydraulic Scissor Lift Rated 2000 Kg (2.0 Ton)\n' +
      '• Jumbo Platform Size: 3000 x 3000 mm | Closed 600 mm | Travel 1200 mm | Max 1800 mm\n' +
      '• Dual Hydraulic Cylinders Driven by 3 HP Powerpack (3-Ph 415V) at 2–3 m/min\n' +
      '• 90° 2-Side Safety Railings (900 mm H) + 2000 x 400 mm Manual Truck Dock Flap\n' +
      '• Heavy-Duty Inching Mode Control Panel Without Civil Pit Construction',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 2 FM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '600 mm Min to 1800 mm Max (1200 mm Travel)',
      dimensions: '3000 x 3000 mm Jumbo Platform + 2000x400 mm Flap',
      powerSupply: '3 HP 3-Ph 415V AC',
      keyHighlights: '3000x3000 mm Wide Floor-Mounted Deck, No Pit Needed',
      searchAliases: 'asl 2 fm fm asl 2 fm asl2fm aepl-e-0001 2 ton floor scissor lift 3000x3000',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 2 FM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (Floor Mounted)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Dock Flap', value: '3000 x 3000 mm Deck + 2000 x 400 mm Manual Flap' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Stroke & Drive', value: '600–1800 mm (1200 mm Travel), 2 Cylinders, 3 HP 415V' },
        { category: 'C. SAFETY', parameter: 'Railing & Finish', value: '90° 2-Side 900 mm Safety Railing, Enamel Golden Yellow' }
      ]
    }
  },
  {
    itemCode: 'ASL 2 M DC',
    name: 'AEPL Full-Electric Lithium Mobile Scissor Lift 2.0 Ton (ASL 2 M DC)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 925000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Full-Electric Lithium-Battery Mobile Scissor Lift Rated 2000 Kg (Walkable Traction)\n' +
      '• Plain Structural Platform: 2000 x 1000 mm | Closed 700 mm | Travel 800 mm | Max 1500 mm\n' +
      '• 2.2 kW DC Hydraulic Powerpack + Battery Motorized Walkie Traction Drive\n' +
      '• Powered by Long-Life 24V / 200Ah Lithium-Ion Battery with Single-Ph AC Charger\n' +
      '• Zero Emissions, No Trailing Cables — Built for Heavy Battery/Tooling Movement',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 2 M DC',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '700 mm Min to 1500 mm Max (800 mm Travel)',
      dimensions: '2000 x 1000 mm Plain Platform',
      powerSupply: '24V / 200Ah Lithium Battery + 2.2 kW DC Pack',
      keyHighlights: '24V/200Ah Li-Ion Battery 2T Mobile Self-Propelled Lift',
      searchAliases: 'asl 2 m dc asl 2 mdc asl2mdc aepl-e-0001 lithium 2 ton mobile scissor lift',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 2 M DC (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton Mobile)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Stroke', value: '2000 x 1000 mm Plain Deck, 700–1500 mm (800 mm Stroke)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery & Motor', value: '24V / 200Ah Lithium Battery + 2.2 kW DC Pack (1-Ph Charge)' },
        { category: 'C. OPERATION', parameter: 'Control', value: 'Full Battery Walkie Traction & Motorized Lift' }
      ]
    }
  },
  {
    itemCode: 'ASL 2.5 PM',
    name: 'AEPL Triple-Scissor High-Elevation Pit Lift 2.5 Ton - 6.2M (ASL 2.5 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 995500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Pit-Mounted Triple-Scissor Freight Lift Rated 2500 Kg (2.5 Ton)\n' +
      '• Platform Size: 3000 x 2000 mm (Usable 2900 x 1900 mm) | 3 Pairs Scissor Arms\n' +
      '• High Elevation: 1200 mm Closed to 6200 mm Max Height (5000 mm Travel)\n' +
      '• Heavy 5 HP Hydraulic Powerpack & Dual Cylinders with Auto + Inching Mode Control\n' +
      '• 900 mm 2-Side Railings & 2-Side Platform Doors for G+1 Floor Material Handling',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 2.5 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '2500 Kg (2.5 Ton)',
      liftHeight: '1200 mm Pit to 6200 mm Max (5000 mm Travel)',
      dimensions: '3000 x 2000 mm (Usable 2900 x 1900 mm)',
      powerSupply: '5 HP 3-Ph 415V AC Auto + Inching Panel',
      keyHighlights: '2.5 Ton Triple-Scissor 5m Travel, Auto + Inching',
      searchAliases: 'asl 2.5 pm pm asl 2.5 pm asl2.5pm aepl-e-0001 2.5 ton scissor lift 6.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 2.5 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity & Scissors', value: '2500 Kg (2.5 Ton), 3 Pairs Heavy Scissor Arms' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Usable Area', value: '3000 x 2000 mm (Usable 2900 x 1900 mm)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Travel & Motor', value: '5000 mm Travel (1200–6200 mm), Dual Cylinders, 5 HP 415V' },
        { category: 'C. SAFETY', parameter: 'Doors & Control', value: '2-Side 900 mm Railing & Doors, Auto + Inching Mode' }
      ]
    }
  },
  {
    itemCode: 'ASL 3 PM',
    name: 'AEPL Heavy-Duty Jumbo Pit Scissor Lift 3.0 Ton - 4.5M (ASL 3 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 895000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Double-Scissor Pit-Mounted Freight Lift Rated 3000 Kg (3.0 Ton)\n' +
      '• Extra-Large Platform: 4000 x 3500 mm | Closed 900 mm | Travel 3600 mm | Max 4500 mm\n' +
      '• Built for Bulk Palletized Industrial Cargo, Forklift-Loaded Pallets & Mezzanine Bays\n' +
      '• Heavy-Duty 5–7.5 HP Hydraulic Powerpack System with Dual Multi-Stage Cylinders\n' +
      '• 2-Side 900 mm Safety Railings, Inching Push-Button Stations & Hose-Burst Locks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 3 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '900 mm Pit to 4500 mm Max (3600 mm Travel)',
      dimensions: '4000 x 3500 mm Jumbo Platform (2 Scissor Pairs)',
      powerSupply: '5 HP 3-Ph 415V AC External Pack',
      keyHighlights: '4000x3500 mm Heavy Double-Scissor 3.0T Pit Lift',
      searchAliases: 'asl 3 pm asl3pm aepl-e-0001 3 ton pit scissor lift 4000x3500',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 3 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Scissors', value: '4000 x 3500 mm Jumbo Deck, 2 Pairs Scissor Arms' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Stroke & Operation', value: '900–4500 mm (3600 mm Travel), Inching Mode' },
        { category: 'C. SAFETY', parameter: 'Railings', value: '2-Side 900 mm MS Safety Railings' }
      ]
    }
  },
  {
    itemCode: 'ASL 3 PM FLP',
    name: 'AEPL Flameproof (FLP) Pit-Mounted Scissor Lift 3.0 Ton (ASL 3 PM FLP)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 505000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Hazardous-Area Flameproof (FLP) Pit-Mounted Scissor Lift Rated 3000 Kg (3.0 Ton)\n' +
      '• Platform Size: 2000 x 2000 mm | Closed 550 mm | Travel 1600 mm | Max 2150 mm\n' +
      '• Powered by 3 HP Crompton Flameproof Motor (Ex-d) & FLP Solenoid Control Panel\n' +
      '• 2 Pairs Scissor Arms with 2-Side 900 mm Railings & Dual 1800 x 400 mm Manual Flaps\n' +
      '• Lifting Speed 1.5–2 m/min Inching Mode for Explosive Solvents & Chemical Plants',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 3 PM FLP',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '3000 Kg (3.0 Ton FLP)',
      liftHeight: '550 mm Pit to 2150 mm Max (1600 mm Travel)',
      dimensions: '2000 x 2000 mm + Dual 1800x400 mm Flaps',
      powerSupply: '3 HP Crompton FLP Motor, 3-Ph 415V',
      keyHighlights: '3 Ton Flameproof (Ex-d) Dock/Drum Bay Scissor',
      searchAliases: 'asl 3 pm flp asl3pmflp flameproof 3 ton scissor lift aepl-e-0001',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 3 PM FLP (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (Hazardous Zone FLP)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Flaps', value: '2000 x 2000 mm + 2 Manual Flaps (1800 x 400 mm)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Travel & Speed', value: '550–2150 mm (1600 mm), 2 Scissor Pairs, 1.5–2 m/min' },
        { category: 'C. ELECTRICAL (FLP)', parameter: 'Motor', value: '3 HP Crompton Flameproof (Ex-d) Motor & FLP Controls' }
      ]
    }
  },
  {
    itemCode: 'ASL 4 PM',
    name: 'AEPL Pit-Mounted Heavy Scissor Lift 4.0 Ton (ASL 4 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 475000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Pit-Mounted Hydraulic Scissor Lift Rated 4000 Kg (4.0 Ton)\n' +
      '• Platform Size: 2500 x 2000 mm | Closed 700 mm | Travel 1500 mm | Max 2200 mm\n' +
      '• 5 HP High-Pressure Hydraulic Powerpack Driving Dual Heavy Bore Cylinders\n' +
      '• 2-Side 900 mm Safety Railings & 1-Side 2000 x 400 mm Manual Truck Bridge Flap\n' +
      '• Engineered for Heavy Coil, Mold, Forklift & Loaded Dock Transfer',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 4 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '4000 Kg (4.0 Ton)',
      liftHeight: '700 mm Pit to 2200 mm Max (1500 mm Travel)',
      dimensions: '2500 x 2000 mm + 2000 x 400 mm Flap',
      powerSupply: '5 HP 3-Ph 415V AC Powerpack',
      keyHighlights: '4 Ton Heavy Pit Scissor w/ 5 HP Powerpack',
      searchAliases: 'asl 4 pm asl4pm aepl-e-0001 4 ton pit scissor lift 2500x2000',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 4 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '4000 Kg (4.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Flap', value: '2500 x 2000 mm + 1-Side 2000 x 400 mm Manual Flap' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Stroke & Motor', value: '700–2200 mm (1500 mm Travel), 5 HP Motor, Inching Mode' },
        { category: 'C. SAFETY', parameter: 'Barricading', value: '2-Side 900 mm Safety Railings + Hose-Burst Valve' }
      ]
    }
  },
  {
    itemCode: 'ASL 5 PM',
    name: 'AEPL Super Jumbo Pit Scissor Lift 5.0 Ton - 5100x3600 mm (ASL 5 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1595000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Super-Heavy Wide-Span Double Scissor Pit Lift Rated 5000 Kg (5.0 Ton)\n' +
      '• Mammoth Platform: 5100 x 3600 mm | Closed 1000 mm | Travel 4300 mm | Max 5300 mm\n' +
      '• Heavy 7.5 HP Hydraulic Powerpack Driving Dual High-Capacity Cylinders (2–3 m/min)\n' +
      '• 2-Length-Side 900 mm Safety Railings with Inching Push-Button Floor Stations\n' +
      '• Designed for Commercial Vehicles, Oversized Machinery & High-Bay Mezzanine Transfer',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 5 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '5000 Kg (5.0 Ton)',
      liftHeight: '1000 mm Pit to 5300 mm Max (4300 mm Travel)',
      dimensions: '5100 x 3600 mm Mammoth Platform',
      powerSupply: '7.5 HP 3-Ph 415V AC Powerpack',
      keyHighlights: '5100x3600mm Platform, 5 Ton, 4.3m Vertical Travel',
      searchAliases: 'asl 5 pm pm asl 5 pm asl5pm aepl-e-0001 5 ton scissor lift',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 5 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '5000 Kg (5.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Scissors', value: '5100 x 3600 mm Deck, 2 Scissor Pairs, 2 Cylinders' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Travel & Powerpack', value: '1000–5300 mm (4300 mm Travel), 7.5 HP, 2–3 m/min' },
        { category: 'C. SAFETY', parameter: 'Guardrails', value: '2-Length-Side 900 mm Safety Railings' }
      ]
    }
  },
  {
    itemCode: 'ASL 25 PM',
    name: 'AEPL Ultra-Heavy 25 Ton Pit Scissor Lift - 6000x3000 mm (ASL 25 PM)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 3225250,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Mega-Capacity Pit-Mounted Hydraulic Scissor Lift Rated 25,000 Kg (25 Ton UDL)\n' +
      '• Platform Size: 6000 x 3000 mm Reinforced IS-2062 Box Structure\n' +
      '• Pit Depth: 1500 mm | Stroke: 1500 mm for Heavy Stone Blocks, Trucks & Steel Coils\n' +
      '• Driven by Industrial 20 HP Hydraulic Powerpack with Multiple High-Bore Cylinders\n' +
      '• Heavy-Duty Mechanical Over-Travel Stops, Dual Check Valves & Safety Control Console',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'ASL 25 PM',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '25,000 Kg (25 Ton)',
      liftHeight: '1500 mm Stroke from Pit Bed',
      dimensions: '6000 x 3000 mm Mega Structural Deck',
      powerSupply: '20 HP 3-Ph 415V AC Heavy Powerpack',
      keyHighlights: '25 Ton Ultra-Heavy Capacity, 6m x 3m Platform, 20 HP Pack',
      searchAliases: 'asl 25 pm asl25pm aepl-e-0001 25 ton heavy scissor lift marble truck',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASL 25 PM (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '25,000 Kg (25 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Stroke', value: '6000 x 3000 mm Deck, 1500 mm Closed Pit, 1500 mm Travel' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Powerpack', value: '20 HP Heavy-Duty Hydraulic Powerpack + Inching Mode' }
      ]
    }
  },
  {
    itemCode: 'AHSL-20',
    name: 'AEPL Horizontal Telescopic Scissor Push-Pull System 2.0 Ton (AHSL-20)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 495000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Specialized Horizontal Hydraulic Scissor Extension Mechanism Rated 2000 Kg (2.0 Ton)\n' +
      '• Carriage Platform: 1750 x 750 mm | Closed 700 mm to Full Horizontal Extension 3000 mm\n' +
      '• Precision Linear Twin-Scissor Kinematics Driven by 3 HP Hydraulic Powerpack\n' +
      '• Inching Mode Control for Accurate Furnace Charging, Die Insertion & Oven Loading\n' +
      '• Heavy MS Fabricated Linear Frame in Golden Yellow Industrial Enamel Finish',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'AHSL-20',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: 'Horizontal Stroke 700 mm Closed to 3000 mm Open',
      dimensions: '1750 x 750 mm Usable Carriage',
      powerSupply: '3 HP 3-Ph 415V Hydraulic Powerpack',
      keyHighlights: 'Horizontal Twin-Scissor Actuator, 3000 mm Reach',
      searchAliases: 'ahsl-20 ahsl 20 horizontal scissor lift 2 ton aepl-e-0001',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AHSL-20 (AEPL-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Horizontal Stroke', value: '700 mm Closed to 3000 mm Open (3000 mm Travel)' },
        { category: 'B. STRUCTURE & DRIVE', parameter: 'Carriage & Powerpack', value: '1750 x 750 mm, 2 Scissors, 3 HP Inching Mode' }
      ]
    }
  }
];

