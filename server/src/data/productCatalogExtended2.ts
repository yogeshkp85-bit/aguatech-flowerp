import { CATALOG_VERSION, MasterProductDefinition } from './catalogTypes';

export const EXTENDED_EQUIPMENT_PART_2: MasterProductDefinition[] = [
  // =========================================================================
  // 4. MANUAL, SEMI-ELECTRIC & FULL-ELECTRIC STACKERS (AEPL & STAKON)
  // =========================================================================
  {
    itemCode: 'AMS 1.0/1.6',
    name: 'AEPL Straddle-Leg Manual Hydraulic Stacker w/ Gravity Rollers 1.0T - 1.6M (AMS 1.0/1.6)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 170000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Straddle-Leg Manual Hydraulic Stacker Rated 1000 Kg (1.0 Ton) up to 1600 mm Height\n' +
      '• 1160 x 550 mm Fixed Forks Equipped with Integrated MS Gravity Rollers\n' +
      '• Wide 1000 mm Clear Straddle Leg Opening for Bottom-Boarded Closed Pallets & Dies\n' +
      '• Heavy-Duty Manual Hand Lever & Foot Pedal Hydraulic Pumping with Safety Screen\n' +
      '• Heavy-Duty Nylon Steering & Straddle Load Wheels with Mechanical Foot Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0061',
      modelNumber: 'AMS 1.0/1.6',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '1600 mm Lifting Height',
      dimensions: '1160 x 550 mm Roller Forks | 1000 mm Between Legs',
      powerSupply: 'Manual Hydraulic Pump / Push-Pull',
      keyHighlights: 'Straddle Leg (1000mm ID) + Gravity Roller Forks',
      searchAliases: 'ams 1.0/1.6 ams1.0/1.6 aepl-e-0061 manual straddle stacker gravity roller',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMS 1.0/1.6 (AEPL-E-0061)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton Straddle Type)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Forks & Straddle Span', value: '1160 x 550 mm Gravity Roller Forks, 1000 mm Leg Opening' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Lift Height & Drive', value: '1600 mm Manual Hydraulic Lift, Nylon Wheels' }
      ]
    }
  },
  {
    itemCode: 'AMS 1.5/1.6',
    name: 'AEPL Manual Stacker w/ Roller Platform 1.5T - 1.6M (AMS 1.5/1.6)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 168000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Manual Die/Tool Handling Stacker Rated 1500 Kg up to 1600 mm Height\n' +
      '• Equipped with 1030 x 640 x 100 mm Roller Top Platform (Usable Area 800 x 600 mm)\n' +
      '• Engineered for Safe Mold, Fixture & Tool Changeover at Stamping Presses\n' +
      '• Dual Foot-Pump & Hand-Lever Hydraulic Elevation with Safety Mast Mesh\n' +
      '• Heavy Nylon Wheels with Dual Locking Brakes & End-Stop Bars',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0061',
      modelNumber: 'AMS 1.5/1.6',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '1600 mm Lifting Height',
      dimensions: '1030 x 640 mm Roller Platform (Usable 800x600 mm)',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '1030x640 mm Roller Deck Stacker 1.5T',
      searchAliases: 'ams 1.5/1.6 ams1.5/1.6 aepl-e-0061 manual stacker roller platform 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMS 1.5/1.6 (AEPL-E-0061)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Roller Platform', value: '1030 x 640 x 100 mm (Usable 800 x 600 mm)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Lift Height', value: '1600 mm Manual Hydraulic' }
      ]
    }
  },
  {
    itemCode: 'AMS 1.5/3.0',
    name: 'AEPL Duplex-Mast Manual Hydraulic Stacker 1.5T - 3.0M (AMS 1.5/3.0)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 90000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Two-Stage Duplex Mast Manual Hydraulic Stacker Rated 1500 Kg (Up to 3000 mm Height)\n' +
      '• Heavy C-Channel Telescopic Mast (1500 Kg @ 1200 mm / 500 Kg @ 3000–3500 mm)\n' +
      '• Fork Length: 900–1150 mm | Over-Fork Width 550 mm | Manual Foot & Lever Lifting\n' +
      '• Safety Chain Guard Mesh, Overload Relief Bypass Valve & Precise Descent Valve\n' +
      '• Heavy-Duty Nylon Steering Wheels & Tandem Fork Rollers with Parking Brake',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0060',
      modelNumber: 'AMS 1.5/3.0',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '1500 Kg (500 Kg @ 3.0m)',
      liftHeight: '3000 mm Lifting Height',
      dimensions: '900–1150 x 550 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '3.0m Duplex Mast Manual Stacker',
      searchAliases: 'ams 1.5/3.0 ams1.5/3.0 aepl-e-0060 manual stacker 3m 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMS 1.5/3.0 (AEPL-E-0060)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (@1.2m) / 500 Kg (@3.0m)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Forks & Lift Height', value: '900–1150 mm Forks, 3000 mm Lift, Nylon Wheels' }
      ]
    }
  },
  {
    itemCode: 'AMS 2.0/1.6',
    name: 'AEPL Heavy-Duty Manual Hydraulic Stacker 2.0T - 1.6M (AMS 2.0/1.6)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 54405,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Heavy-Duty Manual Hydraulic Stacker Rated 2000 Kg (2.0 Ton) up to 1600 mm Height\n' +
      '• Heavy-Section IS-2062 Mast Channel & Dual Leaf-Chain Hoisting Assembly\n' +
      '• Fork Length: 900–1000 mm | Width Over Forks: 550 mm | Lowered 90 mm\n' +
      '• High-Flow Foot & Handle Hydraulic Pump with Chrome Plated Piston & Safety Guard\n' +
      '• Heavy-Duty Nylon / PU Steering & Load Rollers with Twin Wheel Locks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0061',
      modelNumber: 'AMS 2.0/1.6',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '1600 mm Lifting Height',
      dimensions: '900–1000 x 550 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '2 Ton Economy Manual Stacker, 1600mm Lift',
      searchAliases: 'ams 2.0/1.6 ams2.0/1.6 aepl-e-0061 manual stacker 2 ton 1600mm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMS 2.0/1.6 (AEPL-E-0061)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Dimensions & Wheels', value: '1000 x 550 mm Forks, 1600 mm Lift, Nylon Wheels' }
      ]
    }
  },
  {
    itemCode: 'ASES - 1',
    name: 'AEPL Portable Mini Semi-Electric Stacker 300 Kg - 1.3M (ASES - 1)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 63240,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Lightweight Portable Semi-Electric Lifter/Stacker Rated 300 Kg (Self-Loadable in Van)\n' +
      '• Lifting Height: 1300 mm | Closed 87 mm | Fork Width 560 mm | Self Weight 210 Kg\n' +
      '• Dual Push-Button & Wireless Remote Control Operation (~80 Lifts per Charge)\n' +
      '• Powered by Compact 48V Lithium Battery & 54.6V Charger (220V Single-Phase Charge)\n' +
      '• Overall 1470 x 930 x 1800 mm with Ø80 mm Front & Ø127 mm Rear Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0143',
      modelNumber: 'ASES - 1',
      brand: 'AEPL',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '300 Kg',
      liftHeight: '87 mm to 1300 mm',
      dimensions: '1470 x 930 x 1800 mm | Fork Width 560 mm',
      powerSupply: '48V Lithium Battery + 54.6V Charger (1-Ph 220V)',
      keyHighlights: '300 Kg Portable Semi-Electric Stacker, 48V + Wireless Remote',
      searchAliases: 'ases - 1 ases-1 aepl-e-0143 portable stacker 300kg mini lifter',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASES - 1 (AEPL-E-0143)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '300 Kg up to 1300 mm (Min 87 mm), Self Weight 210 Kg' },
        { category: 'B. BATTERY & CONTROLS', parameter: 'Power & Control', value: '48V Battery (80 Cycles/Charge), Button & Remote Control' }
      ]
    }
  },
  {
    itemCode: 'ASES 1.5/3.5 FLP',
    name: 'AEPL Flameproof (FLP Ex-d) Semi-Electric Stacker 1.5T - 3.5M (ASES 1.5/3.5 FLP)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 450000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• ATEX/PESO Zone 1 & 2 Flameproof Semi-Electric Stacker Rated 1500 Kg (3500 mm Lift)\n' +
      '• Powered by 2 HP Flameproof (Ex-d) 3-Phase 415V AC Powerpack with FLP Controls\n' +
      '• Motorized Hydraulic Elevation with Spark-Free Brass/Bronze Safety Elements\n' +
      '• Ideal for Paint, Solvent, Pharmaceutical API, Refinery & Chemical Drum Stores\n' +
      '• Anti-Static Wheels & Heavy-Duty Duplex Structural Mast with Mast Guard Screen',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0143',
      modelNumber: 'ASES 1.5/3.5 FLP',
      brand: 'AEPL',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton FLP)',
      liftHeight: '3500 mm Lifting Height',
      dimensions: 'Duplex FLP Mast | 1150 x 550 mm Forks',
      powerSupply: '2 HP Flameproof (FLP) 3-Ph AC 415V',
      keyHighlights: 'Certified Flameproof (FLP) 1.5T 3.5m Semi-Electric Stacker',
      searchAliases: 'ases 1.5/3.5 flp aepl-e-0143 flameproof stacker 1.5 ton 3.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASES 1.5/3.5 FLP (AEPL-E-0143)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (Hazardous Zone FLP)' },
        { category: 'B. ELECTRICAL (FLP)', parameter: 'Powerpack & Lift', value: '2 HP FLP Motor (3-Ph 415V AC), 3500 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'SE-0517',
    name: 'Stakon Semi-Electric Stacker 500 Kg - 1.7M (SE-0517)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 175000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon Semi-Electric Hydraulic Stacker Rated 500 Kg up to 1700 mm Lift Height\n' +
      '• Forks: 1000 x 560 mm Fixed | LC 500 mm | Overall: 1610 x 705 x 2165 mm | TR 1125 mm\n' +
      '• Motorized DC Hydraulic Lift (0.065 m/s Up / 0.11 m/s Down) with Manual Push/Pull\n' +
      '• 12V Industrial Battery Pack + Integrated Smart Charger | Self Weight 425 Kg\n' +
      '• Precision Stakon C-Section Mast with Electromagnetic Lift Valve & Safety Mesh',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0001',
      modelNumber: 'SE-0517',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '500 Kg (@ 500 mm LC)',
      liftHeight: '90 mm Min to 1700 mm Max',
      dimensions: '1000 x 560 mm Forks | Overall 1610x705x2165 mm',
      powerSupply: '12V Industrial Battery + Charger',
      keyHighlights: 'Stakon Compact 500 Kg Semi-Electric Stacker, 425 Kg',
      searchAliases: 'se-0517 se0517 stk-e-0001 stakon semi electric stacker 500kg 1.7m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon SE-0517 (STK-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '500 Kg (LC 500 mm), 90–1700 mm Lift' },
        { category: 'B. DIMENSIONS', parameter: 'Forks & Turning Radius', value: '1000 x 560 mm Forks, TR 1125 mm, Weight 425 Kg' },
        { category: 'C. ELECTRICAL', parameter: 'Speed & Battery', value: '0.065 m/s Up, 0.11 m/s Down, 12V Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'SE-0522',
    name: 'Stakon Semi-Electric Stacker 500 Kg - 2.2M (SE-0522)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 185000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon Semi-Electric Hydraulic Stacker Rated 500 Kg up to 2200 mm Lift Height\n' +
      '• Forks: 1000 x 560 mm | Closed Mast Height 1725 mm (Passes Easily Under Standard Doors)\n' +
      '• Motorized DC Hydraulic Lift with Manual Push-Pull Steering & 1125 mm Turning Radius\n' +
      '• 12V Deep-Cycle Battery with Built-In Charger & Battery Discharge Meter\n' +
      '• Heavy-Duty Polyurethane/Nylon Wheels with Foot Brake',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0002',
      modelNumber: 'SE-0522',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '500 Kg',
      liftHeight: '90 mm Min to 2200 mm Max',
      dimensions: '1000 x 560 mm Forks | Closed H 1725 mm',
      powerSupply: '12V Battery + Charger',
      keyHighlights: 'Low Closed Mast (1725mm) with 2200mm Duplex Lift',
      searchAliases: 'se-0522 se0522 stk-e-0002 stakon semi electric stacker 500kg 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon SE-0522 (STK-E-0002)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '500 Kg, 90–2200 mm Lift (Closed H 1725 mm)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery & Mobility', value: '12V Battery Motorized Lift, TR 1125 mm' }
      ]
    }
  },
  {
    itemCode: 'SE-0522-C',
    name: 'Stakon Semi-Electric Die Loader Stacker w/ PU Roller Deck 500 Kg - 2.2M (SE-0522-C)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 210000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Custom Stakon Semi-Electric Die Loader Stacker Rated 500 Kg up to 2200 mm Height\n' +
      '• Fitted with 900 x 700 mm Polyurethane Roller Platform (Min 250 mm to Max 2200 mm)\n' +
      '• 3-Side 100 mm Mold-Retaining Stoppers for Safe Tool/Die Press Bay Loading\n' +
      '• Motorized DC Hydraulic Lift (0.065 m/s) Powered by 12V Industrial Battery\n' +
      '• Precision Steerable Nylon/PU Wheels with Dual Foot Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0005',
      modelNumber: 'SE-0522-C',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '500 Kg Die Platform',
      liftHeight: '250 mm Min to 2200 mm Max',
      dimensions: '900 x 700 mm PU Roller Deck + 100 mm Stoppers',
      powerSupply: '12V Battery Motorized Lift',
      keyHighlights: 'Custom PU Roller Die-Loader Deck w/ 3-Side Stoppers',
      searchAliases: 'se-0522-c se0522c stk-e-0005 die loader stacker roller platform 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon SE-0522-C (STK-E-0005)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Height', value: '500 Kg | 250 mm Min to 2200 mm Max' },
        { category: 'B. PLATFORM', parameter: 'Roller Deck & Guards', value: '900 x 700 mm PU Rollers + 3-Side 100 mm Stoppers' }
      ]
    }
  },
  {
    itemCode: 'SE-1022-C',
    name: 'Stakon Custom Straddle Semi-Electric Stacker 1.0T - 2.2M (SE-1022-C)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 210000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Custom Wide/Straddle Stakon Semi-Electric Stacker Rated 1000 Kg up to 2200 mm\n' +
      '• Wide Straddle Frame / Custom Fork Spacing for Non-Standard Euro & Closed Pallets\n' +
      '• High-Torque 12V DC Hydraulic Lifting Unit with Overload Relief & Throttle Valve\n' +
      '• Heavy-Duty Duplex Channel Mast with Protective Mesh Guard\n' +
      '• Manual Push/Pull Steering with Heavy-Duty Polyurethane / Nylon Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0005',
      modelNumber: 'SE-1022-C',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton Custom)',
      liftHeight: '2200 mm Lifting Height',
      dimensions: 'Custom Wide / Straddle Fork Configuration',
      powerSupply: '12V / 120Ah Industrial Battery',
      keyHighlights: '1 Ton Custom Wide/Straddle Semi-Electric Stacker 2.2m',
      searchAliases: 'se-1022-c se1022c stk-e-0005 stakon custom stacker 1 ton 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon SE-1022-C (STK-E-0005)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg up to 2200 mm Lift Height' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Power Supply', value: '12V / 120Ah Battery + Onboard Charger' }
      ]
    }
  },
  {
    itemCode: 'SE-1517',
    name: 'Stakon Semi-Electric Stacker 1.5T - 1.7M (SE-1517)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 160000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Stakon Workhorse Semi-Electric Stacker Rated 1500 Kg (1.5 Ton) up to 1700 mm Lift\n' +
      '• Forks: 1000 x 560 mm (Modified Wide Fork Option Available) | LC 500 mm | Min 90 mm\n' +
      '• Overall: 1610 x 705 x 2165 mm | Lift Speed 0.065 m/s | Lower 0.11 m/s\n' +
      '• Powered by 12V / 120Ah Industrial Battery & Integrated Automatic Charger\n' +
      '• Heavy C-Channel Mast, Explosion-Proof Oil Return Valve & Dual Foot Locks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0001',
      modelNumber: 'SE-1517',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Min to 1700 mm Max',
      dimensions: '1000 x 560 mm Forks | Overall 1610 x 2165 mm',
      powerSupply: '12V / 120Ah Battery + Charger',
      keyHighlights: '1.5 Ton Economy 1.7m Semi-Electric Stacker',
      searchAliases: 'se-1517 se1517 stk-e-0001 stakon semi electric stacker 1.5 ton 1.7m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon SE-1517 (STK-E-0001)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton @ 500 mm LC)' },
        { category: 'B. DIMENSIONS', parameter: 'Forks & Lift Height', value: '1000 x 560 mm (Wide Opt.), 90–1700 mm Lift' },
        { category: 'C. ELECTRICAL', parameter: 'Battery & Speeds', value: '12V / 120Ah Battery, 0.065 m/s Up / 0.11 m/s Down' }
      ]
    }
  },
  {
    itemCode: 'SE-1522',
    name: 'Stakon Semi-Electric Stacker 1.5T - 2.2M (SE-1522)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 180250,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon Semi-Electric Duplex Stacker Rated 1500 Kg (1.5 Ton) up to 2200 mm Height\n' +
      '• Forks: 1000 x 560 mm | LC 500 mm | TR 1125 mm | Closed Overall Height 1725 mm\n' +
      '• Powered Hydraulic Elevation (0.065 m/s Up / 0.11 m/s Down) + Manual Effortless Push\n' +
      '• 12V Industrial Deep-Cycle Battery with Built-In Automatic Charger\n' +
      '• Compact 705 mm Width Ideal for Narrow Warehouse & Mezzanine Aisles',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0002',
      modelNumber: 'SE-1522',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Min to 2200 mm Max',
      dimensions: '1000 x 560 mm Forks | 1610x705x1725 mm',
      powerSupply: '12V Battery + Smart Charger',
      keyHighlights: '1.5T 2.2m Lift w/ 1725mm Compact Closed Height',
      searchAliases: 'se-1522 se1522 stk-e-0002 stakon semi electric stacker 1.5 ton 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon SE-1522 (STK-E-0002)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (@ 500 mm LC)' },
        { category: 'B. DIMENSIONS', parameter: 'Overall & Fork Size', value: '1000 x 560 mm Forks, 1610x705x1725 mm, TR 1125 mm' },
        { category: 'C. ELECTRICAL', parameter: 'Speed & Battery', value: '0.065 m/s Up / 0.11 m/s Down, 12V Battery' }
      ]
    }
  },
  {
    itemCode: 'AFES 1.5/3.5',
    name: 'AEPL Walkie Full-Electric Stacker 1.5T - 3.5M w/ Curtis (AFES 1.5/3.5)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 310000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• AEPL Walkie Full-Electric Stacker Rated 1500 Kg up to 3500 mm Lifting Height\n' +
      '• Forks: 1150 x 560 mm (Min 87 mm) | Overall: 1880 x 860 x 2350 mm | TR 1250 mm\n' +
      '• Equipped with Genuine Curtis USA Controller & Dual-Speed 0.062 / 0.095 m/s Valve\n' +
      '• Powered by 24V / 100Ah Exide Battery with Built-In Charger & Battery Indicator\n' +
      '• Belly Safety Switch, Electromagnetic Disc Brake & Polyurethane Load Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0149',
      modelNumber: 'AFES 1.5/3.5',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '87 mm Min to 3500 mm Max',
      dimensions: '1150 x 560 mm Forks | 1880x860x2350 mm',
      powerSupply: '24V / 100Ah Exide Battery + Curtis Controller',
      keyHighlights: 'Curtis Controller, 24V/100Ah Exide Battery, 3.5m Walkie',
      searchAliases: 'afes 1.5/3.5 afes1.5/3.5 aepl-e-0149 full electric walkie stacker 3.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFES 1.5/3.5 (AEPL-E-0149)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg (LC 500 mm), 87–3500 mm Lift' },
        { category: 'B. DIMENSIONS', parameter: 'Forks & Turning Radius', value: '1150 x 560 mm, 1880x860x2350 mm, TR 1250 mm' },
        { category: 'C. ELECTRICAL', parameter: 'Controller & Battery', value: 'Curtis USA Controller + 24V / 100Ah Exide Battery' }
      ]
    }
  },
  {
    itemCode: 'AFESW 1.5',
    name: 'AEPL Walkie Wide-Fork Electric Stacker 1.5T - 2.0M w/ Curtis (AFESW 1.5)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 320000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• AEPL Compact Walkie Full-Electric Stacker Rated 1500 Kg (2000 mm Lift Height)\n' +
      '• Wide Forks: 1150 x 680 mm (90–2000 mm) | Closed Height 1600 mm | TR 1250 mm\n' +
      '• Equipped with Genuine Curtis Controller (0.1 m/s Lift / 0.18 m/s Lower Speeds)\n' +
      '• 24V / 100Ah Exide Industrial Battery Pack + Integrated Smart Charger\n' +
      '• Ideal for Wide Industrial Pallets, Mezzanine Entry & Light Container Work',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0149',
      modelNumber: 'AFESW 1.5',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '90 mm Min to 2000 mm Max (1600 mm Closed)',
      dimensions: '1150 x 680 mm Wide Forks | 1880x860x1600 mm',
      powerSupply: '24V / 100Ah Exide Battery + Curtis Controller',
      keyHighlights: '680mm Wide Forks, 1600mm Low Closed Height, Curtis',
      searchAliases: 'afesw 1.5 afesw1.5 aepl-e-0149 walkie wide fork electric stacker 1.5t',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFESW 1.5 (AEPL-E-0149)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg (LC 500 mm), 90–2000 mm (Closed 1600 mm)' },
        { category: 'B. DIMENSIONS', parameter: 'Wide Forks & Overall', value: '1150 x 680 mm Forks, 1880x860x1600 mm, TR 1250 mm' },
        { category: 'C. ELECTRICAL', parameter: 'Controller & Battery', value: 'Curtis USA Controller, 24V/100Ah Exide Battery' }
      ]
    }
  },
  {
    itemCode: 'AFES 1',
    name: 'AEPL Heavy-Duty Custom Reel/Coil Electric Stacker 1.0 Ton (AFES 1)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 965000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Custom-Engineered AEPL Full-Electric Reel/Roll Handling Stacker Rated 1000 Kg\n' +
      '• Counterbalanced Straddle/Mandrel Design for Printing, Packaging & Film Reel Loading\n' +
      '• Motorized AC Travel Drive & Precision Hydraulic Elevation with Proportional Valve\n' +
      '• 24V / 250–300Ah Industrial Battery Bank with Heavy-Duty Charger & Interlocks\n' +
      '• Engineered to Customer Roll OD, Mandrel ID & Machine Centerline Heights',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0146',
      modelNumber: 'AFES 1',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton Custom)',
      liftHeight: '3500–4500 mm Custom',
      dimensions: 'Custom Reel Cradle / Mandrel Boom',
      powerSupply: '24V Industrial Traction Battery + Charger',
      keyHighlights: 'Custom Reel / Machine Feeding Full-Electric Stacker',
      searchAliases: 'afes 1 afes1 aepl-e-0146 custom electric reel stacker 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFES 1 (AEPL-E-0146)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (Custom Reel / Fixture Handler)' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powertrain', value: '24V AC Travel & Motorized Hydraulic Elevation' }
      ]
    }
  },
  {
    itemCode: 'AFESC 1',
    name: 'AEPL Full-Electric Counterbalance Stacker w/ Side-Shift 1.0T - 4.5M (AFESC 1)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 1268500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• AEPL Counterbalance Full-Electric Stacker Rated 1000 Kg w/ Integrated Side-Shift\n' +
      '• Zero Outrigger Legs — Handles Closed Pallets, Dies & Trucks Directly in Narrow Aisles\n' +
      '• Triplex 4500 mm Mast (Closed 2175 mm / Extended 5225 mm) | 1500 mm Forks | LC 500–600 mm\n' +
      '• Built-In Hydraulic Side-Shift Attachment (1000 mm Fork Adjustment) + Drive Unit\n' +
      '• 24V / 227Ah Industrial Battery + Charger, Ø250x50 Drive Wheel & Ø80x65 Load Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0150',
      modelNumber: 'AFESC 1',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1000 Kg @ 600 mm LC (150 Kg @ 1200 mm)',
      liftHeight: '90 mm Min to 4500 mm Max (Triplex Mast)',
      dimensions: '1500 mm Forks | 1000 mm Adj. | Closed 2175 / Ext 5225 mm',
      powerSupply: '24V / 227Ah Battery + Charger',
      keyHighlights: 'No Straddle Legs + Built-in Side Shifter, 4.5m Triplex',
      searchAliases: 'afesc 1 afesc1 aepl-e-0150 counterbalance stacker side shift 4.5m 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFESC 1 (AEPL-E-0150)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1000 Kg @ 600 mm LC, 4500 mm Triplex Mast' },
        { category: 'B. ATTACHMENT & FORKS', parameter: 'Forks & Side Shift', value: '1500 mm Forks (60 mm Width), 1000 mm Adj. w/ Side Shift' },
        { category: 'C. BATTERY & WHEELS', parameter: 'Battery & Running Gear', value: '24V / 227Ah + Charger, Ø250x50 Drive / Ø80x65 Front' }
      ]
    }
  },
  {
    itemCode: 'WE-1517',
    name: 'Stakon Walkie Full-Electric Straddle Stacker 1.5T - 1.7M (WE-1517)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 490000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon Walkie Full-Electric Straddle-Leg Stacker Rated 1500 Kg up to 1700 mm Lift\n' +
      '• Straddle Outriggers (1570 mm Overall Width) with 1000 mm Adjustable Forks for Closed Pallets\n' +
      '• Overall Length 1840 mm | Overall Height 2165 mm | Fast Lift Speed 0.105 m/s\n' +
      '• Motorized AC Traction Drive + Motorized Hydraulic Lift on 24V / 165Ah Battery\n' +
      '• Ergonomic Walkie Tiller with Butterfly Speed Control, Horn & Belly Safety Button',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0006',
      modelNumber: 'WE-1517',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton Straddle)',
      liftHeight: '87 mm Min to 1700 mm Max',
      dimensions: '1000 mm Adj. Forks | 1840x1570x2165 mm',
      powerSupply: '24V / 165Ah Acid Traction Battery',
      keyHighlights: 'Stakon Walkie Straddle Full-Electric Stacker 1.5T',
      searchAliases: 'we-1517 we1517 stk-e-0006 stakon walkie electric straddle stacker 1.5t',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon WE-1517 (STK-E-0006)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity & Lift', value: '1500 Kg @ 500 mm LC, 87–1700 mm Straddle Mast' },
        { category: 'B. DIMENSIONS', parameter: 'Chassis & Speeds', value: '1840 x 1570 x 2165 mm, Lift 0.105 / Lower 0.185 m/s' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 165Ah Industrial Traction Battery' }
      ]
    }
  },
  {
    itemCode: 'WE-1522',
    name: 'Stakon Walkie Full-Electric Stacker 1.5T - 2.2M (WE-1522)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 408500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Compact Stakon Walkie Full-Electric Duplex Stacker Rated 1500 Kg up to 2200 mm Lift\n' +
      '• Forks: 1000 x 560 mm | Closed Mast 1725 mm | Width 780 mm | Turning Radius 1391 mm\n' +
      '• Fast Lift 0.105 m/s & Lower 0.185 m/s with Motorized Drive & Electromagnetic Brake\n' +
      '• 24V / 165Ah Industrial Battery Pack with Charger & Battery Indicator Gauge\n' +
      '• Ideal for Narrow Store Aisles, Dock Unloading & Container Stuffing',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0007',
      modelNumber: 'WE-1522',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (@ 500 mm LC)',
      liftHeight: '87 mm Min to 2200 mm Max (1725 mm Closed)',
      dimensions: '1000 x 560 mm Forks | 1840x780x1725 mm | TR 1391',
      powerSupply: '24V / 165Ah Traction Battery',
      keyHighlights: '780mm Slim Walkie Full-Electric Stacker, 2.2m Lift',
      searchAliases: 'we-1522 we1522 stk-e-0007 stakon walkie full electric stacker 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon WE-1522 (STK-E-0007)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg @ 500 mm Load Centre' },
        { category: 'B. DIMENSIONS', parameter: 'Forks & Turning Radius', value: '1000 x 560 mm, 1840x780x1725 mm, TR 1391 mm' },
        { category: 'C. DRIVE & BATTERY', parameter: 'Speed & Power', value: '0.105 / 0.185 m/s, 24V / 165Ah Battery' }
      ]
    }
  },
  {
    itemCode: 'WE-1535',
    name: 'Stakon Walkie Full-Electric Stacker 1.5T - 3.5M (WE-1535)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 465000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon Walkie Full-Electric Duplex Stacker Rated 1500 Kg up to 3500 mm Height\n' +
      '• Slim 780 mm Chassis Width & 1391 mm Turning Radius for 3-Tier Racking Aisles\n' +
      '• Motorized AC Traction Drive (1.0 kW) + Hydraulic Lift (1.2–2.2 kW)\n' +
      '• Powered by 24V / 165Ah Traction Battery with Automatic Charger & Hour Meter\n' +
      '• Anti-Rollback Hill Hold, Belly Switch Reverse & Emergency Power Disconnect',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0008',
      modelNumber: 'WE-1535',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (Derated >2m)',
      liftHeight: '87 mm Min to 3500 mm Max',
      dimensions: '1000 x 560 mm Forks | 1840x780 mm | TR 1391 mm',
      powerSupply: '24V / 165Ah Industrial Battery',
      keyHighlights: '3.5m High-Reach Walkie Electric Stacker, 780mm Narrow',
      searchAliases: 'we-1535 we1535 stk-e-0008 stakon walkie electric stacker 3.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon WE-1535 (STK-E-0008)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg (@500mm LC), 3500 mm Max Lift' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Motor & Battery', value: '24V / 165Ah Battery, 780 mm Width, TR 1391 mm' }
      ]
    }
  },
  {
    itemCode: 'WE-1538',
    name: 'Stakon Walkie Full-Electric Stacker 1.5T - 3.8M (WE-1538)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 485000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon Walkie Full-Electric Duplex Stacker Rated 1500 Kg (1500 Kg @ 1.5m / 750 Kg @ 3.8m)\n' +
      '• Lift Height: 3800 mm (Overall Closed Height 2598 mm, Width 780 mm, TR 1391 mm)\n' +
      '• 1.0 kW Traction Drive Motor + 1.2 kW Hydraulic Lift Motor (0.105 / 0.185 m/s)\n' +
      '• Powered by 24V / 165Ah Deep-Cycle Industrial Battery + Automatic Charger\n' +
      '• Polyurethane Drive & Load Rollers with High-Visibility Safety Screen',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0009',
      modelNumber: 'WE-1538',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 1.5m / 750 Kg @ 3.8m',
      liftHeight: '87 mm Min to 3800 mm Max',
      dimensions: '1000 x 560 mm Forks | 1840x780x2598 mm',
      powerSupply: '24V / 165Ah Battery (1kW Drive + 1.2kW Hyd)',
      keyHighlights: '3.8m Reach Walkie Electric Stacker, 780mm Slim Body',
      searchAliases: 'we-1538 we1538 stk-e-0009 stakon walkie stacker 3.8m 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon WE-1538 (STK-E-0009)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1500 Kg @ 1500 mm / 750 Kg @ 3800 mm' },
        { category: 'B. DIMENSIONS', parameter: 'Chassis & Closed H', value: '1840 x 780 x 2598 mm, TR 1391 mm, 1000x560 mm Forks' },
        { category: 'C. ELECTRICAL', parameter: 'Motors & Battery', value: '1 kW Drive + 1.2 kW Hyd Motor, 24V / 165Ah Battery' }
      ]
    }
  },
  {
    itemCode: 'FE-0812',
    name: 'Stakon Rider Full-Electric Stacker 800 Kg - 1.2M Compact (FE-0812)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 665000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Stakon Stand-On Rider Full-Electric Special Stacker (800 Kg / 1200 mm)\n' +
      '• Built on Rigid Stakon Rider Chassis for Heavy Tool/Batch Line Transfer\n' +
      '• Folding Stand-On Operator Platform with Wrap-Around Cushion Side Bars\n' +
      '• 24V / 250Ah Industrial Traction Battery with Heavy-Duty AC Drive Controller\n' +
      '• Low-Height Compact Mast Profile for Cleanrooms & Assembly Cells',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0018',
      modelNumber: 'FE-0812',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '800 Kg Custom',
      liftHeight: '1200 mm Lifting Height',
      dimensions: 'Compact Rider Platform Chassis',
      powerSupply: '24V / 250Ah Industrial Battery',
      keyHighlights: 'Stakon Rider Chassis 800 Kg Low-Mast Stacker',
      searchAliases: 'fe-0812 fe0812 stk-e-0018 stakon rider stacker 800kg 1.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-0812 (STK-E-0018)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '800 Kg up to 1200 mm Height' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powertrain', value: '24V / 250Ah Traction Battery, Stand-On Rider' }
      ]
    }
  },
  {
    itemCode: 'FE-1015',
    name: 'Stakon Full-Electric Stand-On Stacker 1.0T - 1.5M (FE-1015)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 525000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon Full-Electric Stand-On Rider Stacker Rated 1000 Kg (1.0 Ton / 1500 mm)\n' +
      '• Hinged Operator Stand-On Platform & Side Protective Arms for High Shift Throughput\n' +
      '• Forks: 1160 x 560 mm (Min 90 mm) | Overall Width 920 mm | Lift 0.065 m/s\n' +
      '• Powered by 24V / 250–300Ah Traction Battery + Smart Automatic Charger\n' +
      '• Heavy PU Drive & Load Rollers with Curtis/Inmotion AC Drive Control',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0011',
      modelNumber: 'FE-1015',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '90 mm Min to 1500 mm Max',
      dimensions: '1160 x 560 mm Forks | Width 920 mm',
      powerSupply: '24V / 250Ah Traction Battery',
      keyHighlights: 'Stakon Stand-On 1.0T 1.5m Full-Electric Stacker',
      searchAliases: 'fe-1015 fe1015 stk-e-0011 stakon rider electric stacker 1 ton 1.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1015 (STK-E-0011)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg up to 1500 mm Height' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery & Mobility', value: '24V / 250Ah Battery, Fold-Down Rider Deck' }
      ]
    }
  },
  {
    itemCode: 'FE-1517',
    name: 'Stakon Full-Electric Rider Straddle Stacker 1.5T - 1.7M (FE-1517)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 540000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon Full-Electric Stand-On Stacker Rated 1500 Kg up to 1700 mm Lift Height\n' +
      '• Available in Straddle-Leg (1570 mm Overall Width, 1160 mm Adj. Forks) or Standard (920 mm)\n' +
      '• Overall Length: 2604 mm (with Rider) / 2170 mm (without) | Closed Height 2165 mm\n' +
      '• 24V / 300Ah Industrial Traction Acid Battery with Automatic Charger\n' +
      '• Lifting 0.065 m/s / Lowering 0.11 m/s with Heavy PU Wheels & Electromagnetic Brake',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0011',
      modelNumber: 'FE-1517',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (@ 600 mm LC)',
      liftHeight: '90 mm Min to 1700 mm Max',
      dimensions: '1160 mm Adj. Forks | 2604x1570x2165 mm',
      powerSupply: '24V / 300Ah Traction Battery',
      keyHighlights: 'Stakon Rider 1.5T Straddle Full-Electric Stacker',
      searchAliases: 'fe-1517 fe1517 stk-e-0011 stakon full electric stacker 1.5 ton 1.7m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1517 (STK-E-0011)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg (@600mm LC), 90–1700 mm Lift' },
        { category: 'B. DIMENSIONS', parameter: 'Length & Width', value: '1160 mm Adj. Forks, 2604/2170 x 1570 x 2165 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 300Ah Industrial Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-1517D',
    name: 'Stakon Duplex Full-Electric Stacker 1.5T - 1.7M (FE-1517D)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 550000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon Stand-On Full-Electric Duplex-Mast Stacker Rated 1500 Kg (1700 mm Lift)\n' +
      '• Low-Profile Duplex Mast Clearances for Truck Docking & Mezzanine Transfer\n' +
      '• Forks: 1160 x 560 mm | Load Centre 600 mm | Width 920 mm | TR 2150 mm\n' +
      '• Powered by 24V / 250–300Ah Industrial Battery with Smart Charger\n' +
      '• Foldable Stand-On Deck, Dual Safety Guardrails & Polyurethane Load Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0011',
      modelNumber: 'FE-1517D',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (@ 600 mm LC)',
      liftHeight: '90 mm Min to 1700 mm Max (Duplex)',
      dimensions: '1160 x 560 mm Forks | 2604x920 mm | TR 2150 mm',
      powerSupply: '24V / 250Ah Traction Battery',
      keyHighlights: 'Duplex Mast Low-Clearance 1.5T Electric Stacker',
      searchAliases: 'fe-1517d fe1517d stk-e-0011 stakon duplex stacker 1.5 ton 1.7m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1517D (STK-E-0011)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg @ 600 mm LC, 1700 mm Duplex Mast' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery & Radius', value: '24V / 250Ah Battery, TR 2150 mm' }
      ]
    }
  },
  {
    itemCode: 'FE-1522',
    name: 'Stakon Full-Electric Rider Stacker 1.5T - 2.2M (FE-1522)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 544200,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon Full-Electric Stand-On Stacker Rated 1500 Kg up to 2200 mm Lifting Height\n' +
      '• Forks: 1160 x 560 mm | Load Centre 600 mm | Turning Radius 2150 mm | Width 920 mm\n' +
      '• Overall Length 2604 mm (w/ Rider) / 2170 mm (w/o) | Closed Mast Height 2180 mm\n' +
      '• Powered by Heavy-Duty 24V / 300Ah Traction Battery + Smart Automatic Charger\n' +
      '• Load Rating: 1500 Kg @ 1500 mm / 800 Kg @ 2200 mm (Open-Bottom Pallets)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0012',
      modelNumber: 'FE-1522',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 1.5m / 800 Kg @ 2.2m',
      liftHeight: '90 mm Min to 2200 mm Max (Closed 2180 mm)',
      dimensions: '1160 x 560 mm Forks | 2604x920x2180 mm | TR 2150',
      powerSupply: '24V / 300Ah Battery + Charger',
      keyHighlights: 'Stakon Standard 1.5T 2.2m Stand-On Full-Electric Stacker',
      searchAliases: 'fe-1522 fe1522 stk-e-0012 stakon full electric stacker 1.5 ton 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1522 (STK-E-0012)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Height', value: '1500 Kg (@1.5m) / 800 Kg (@2.2m), 90–2200 mm Lift' },
        { category: 'B. DIMENSIONS', parameter: 'Chassis & Forks', value: '1160 x 560 mm Forks, 2604/2170 x 920 x 2180 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 300Ah Traction Battery + Smart Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-1522D',
    name: 'Stakon Duplex Full-Electric Stacker 1.5T - 2.2M (FE-1522D)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 565000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon Duplex-Mast Full-Electric Stand-On Stacker Rated 1500 Kg up to 2200 mm\n' +
      '• Compact Closed Mast Height for Dock Levelers & Low-Door Warehouse Aisles\n' +
      '• Forks: 1160 x 560 mm | Load Centre 600 mm | Turning Radius 2150 mm\n' +
      '• Powered by 24V / 250Ah Traction Battery with Automatic Charger\n' +
      '• Stand-On Foldable Operator Platform with Wrap-Around Safety Bars',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0012',
      modelNumber: 'FE-1522D',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 1.5m / 800 Kg @ 2.2m',
      liftHeight: '90 mm Min to 2200 mm Max (Duplex)',
      dimensions: '1160 x 560 mm Forks | TR 2150 mm',
      powerSupply: '24V / 250Ah Traction Battery',
      keyHighlights: 'Duplex Mast 1.5T 2.2m Full-Electric Stacker',
      searchAliases: 'fe-1522d fe1522d stk-e-0012 stakon duplex stacker 1.5t 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1522D (STK-E-0012)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg @ 1.5m / 800 Kg @ 2.2m, 2200 mm Duplex' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery & Radius', value: '24V / 250Ah Battery, Width 920 mm, TR 2150 mm' }
      ]
    }
  },
  {
    itemCode: 'FE-1530D',
    name: 'Stakon Duplex Wide-Straddle Full-Electric Stacker 1.5T - 3.0M (FE-1530D)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 640000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon Full-Electric Duplex Straddle Stacker Rated 1500 Kg up to 3000 mm Height\n' +
      '• Extra-Wide 1540 mm Adjustable Forks & 1560 mm Straddle Legs for Oversized/Closed Pallets\n' +
      '• Overall Length 2650 mm (Rider) / 2220 mm (Walkie) | Closed Mast Height 2450 mm\n' +
      '• Powered by 24V / 250Ah Industrial Battery (0.065 m/s Up / 0.11 m/s Down)\n' +
      '• Reinforced Duplex Mast with Safety Mesh Screen & Polyurethane Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0013',
      modelNumber: 'FE-1530D',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (Straddle 3.0M)',
      liftHeight: '90 mm Min to 3000 mm Max',
      dimensions: '1160 x 1540 mm Straddle | 2650x1560x2450 mm',
      powerSupply: '24V / 250Ah Traction Battery',
      keyHighlights: '1540mm Wide Fork Straddle Duplex Stacker 3.0m',
      searchAliases: 'fe-1530d fe1530d stk-e-0013 stakon straddle electric stacker 3m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1530D (STK-E-0013)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Height', value: '1500 Kg @ 600 mm LC, 90–3000 mm Duplex' },
        { category: 'B. DIMENSIONS', parameter: 'Straddle Width', value: '1540 mm Fork Width, 2650/2220 x 1560 x 2450 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 250Ah Battery + Smart Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-1536',
    name: 'Stakon Full-Electric Stand-On Stacker 1.5T - 3.6M (FE-1536)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 560000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon Full-Electric Stand-On Rider Stacker Rated 1500 Kg up to 3600 mm Lift\n' +
      '• Load Rating: 1500 Kg @ 2200 mm / 1000 Kg @ 3600 mm (Open-Bottom Pallets)\n' +
      '• Forks: 1160 x 560 mm | LC 600 mm | TR 2150 mm | 2604 x 920 x 2450 mm\n' +
      '• Powered by 24V / 250–300Ah Traction Battery with Automatic Charger\n' +
      '• High-Visibility Duplex Mast with Safety Mesh & Stand-On Platform',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0013',
      modelNumber: 'FE-1536',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 2.2m / 1000 Kg @ 3.6m',
      liftHeight: '90 mm Min to 3600 mm Max',
      dimensions: '1160 x 560 mm Forks | 2604x920x2450 mm',
      powerSupply: '24V / 250Ah Industrial Battery',
      keyHighlights: 'Stakon Standard 1.5T 3.6m Electric Stacker',
      searchAliases: 'fe-1536 fe1536 stk-e-0013 stakon electric stacker 3.6m 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1536 (STK-E-0013)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1500 Kg (@2.2m) / 1000 Kg (@3.6m), 90–3600 mm Lift' },
        { category: 'B. DIMENSIONS & BATTERY', parameter: 'Chassis & Battery', value: '1160x560 mm Forks, 2604x920x2450 mm, 24V / 250Ah' }
      ]
    }
  },
  {
    itemCode: 'FE-1536D',
    name: 'Stakon Duplex-Mast Stand-On Electric Stacker 1.5T - 3.6M (FE-1536D)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 580000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon Heavy-Duty Duplex Full-Electric Stacker Rated 1500 Kg up to 3600 mm Height\n' +
      '• Load Capacity: 1500 Kg @ 2200 mm / 750–1000 Kg @ 3600 mm Lift\n' +
      '• Forks: 1160 x 560 mm | LC 600 mm | TR 2150 mm | Closed Mast Height 2425–2450 mm\n' +
      '• Powered by 24V / 250–300Ah Traction Battery + Integrated Automatic Charger\n' +
      '• Dual Speed (0.065 m/s Up / 0.11 m/s Down) with Regenerative Travel Control',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0013',
      modelNumber: 'FE-1536D',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 2.2m / 750–1000 Kg @ 3.6m',
      liftHeight: '90 mm Min to 3600 mm Max',
      dimensions: '1160 x 560 mm Forks | 2604x920x2425 mm',
      powerSupply: '24V / 300Ah Industrial Battery',
      keyHighlights: 'Duplex High-Clearance 3.6m Stakon Rider Stacker',
      searchAliases: 'fe-1536d fe-1536d- fe1536d stk-e-0013 stakon duplex 3.6m stacker',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1536D (STK-E-0013)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1500 Kg (@2200 mm) / 750–1000 Kg (@3600 mm)' },
        { category: 'B. DIMENSIONS', parameter: 'Chassis & Radius', value: '1160x560 mm Forks, 2604x920x2425 mm, TR 2150 mm' },
        { category: 'C. BATTERY', parameter: 'Power Supply', value: '24V / 250–300Ah Industrial Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-1545',
    name: 'Stakon Full-Electric Triplex Stacker 1.5T - 4.5M w/ 300Ah Unik (FE-1545)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 595500,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Bestselling Stakon Full-Electric Stand-On Rider Stacker Rated 1500 Kg up to 4500 mm\n' +
      '• Three-Stage Triplex Mast (Closed Height 2180 mm) w/ Free Lift for 4-Tier Racking\n' +
      '• Load Rating: 1500 Kg @ 2200 mm / 1000 Kg @ 4500 mm | Forks 1160 x 560/660 mm\n' +
      '• Powered by 24V / 300Ah UNIK 12-Cell Industrial Battery (4–5 Hrs Fast Charge)\n' +
      '• Overall 2604 (w/ Rider) x 920 x 2180 mm | Turning Radius 2150 mm | PU Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0014',
      modelNumber: 'FE-1545',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 2.2m / 1000 Kg @ 4.5m',
      liftHeight: '90 mm Min to 4500 mm Max (2180 mm Closed)',
      dimensions: '1160 x 560/660 mm Forks | 2604x920x2180 mm',
      powerSupply: '24V / 300Ah UNIK 12-Cell Battery + Charger',
      keyHighlights: 'Bestseller 4.5M Triplex Stacker, 24V/300Ah UNIK Battery',
      searchAliases: 'fe-1545 fe1545 stk-e-0014 stakon 4.5m electric stacker 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1545 (STK-E-0014)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1500 Kg @ 2200 mm / 800–1000 Kg @ 4500 mm' },
        { category: 'B. DIMENSIONS', parameter: 'Triplex Mast & Radius', value: '1160x560 mm Forks, Closed 2180 mm, TR 2150 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 300Ah UNIK (12-Cell) + Charger (4–5 Hrs Charge)' }
      ]
    }
  },
  {
    itemCode: 'FE-1545T',
    name: 'Stakon Full-Electric Triplex Free-Lift Stacker 1.5T - 4.5M (FE-1545T)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 595000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon Triplex Full-Free-Lift Full Electric Stacker Rated 1500 Kg up to 4500 mm\n' +
      '• 1500 mm Free-Lift Cylinder Allows Container Loading Without Extending Mast Stages\n' +
      '• Closed Height 2180 mm | Forks 1160 x 560 mm | Load Centre 600 mm | TR 2150 mm\n' +
      '• Powered by 24V / 300Ah Traction Battery with Automatic Charger\n' +
      '• Stand-On Foldable Platform with Cushion Side Bars & PU Drive/Load Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0014',
      modelNumber: 'FE-1545T',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 1.5m / 1000 Kg @ 4.5m',
      liftHeight: '90–4500 mm (1500 mm Full Free Lift)',
      dimensions: '1160 x 560 mm Forks | 2604x920x2180 mm',
      powerSupply: '24V / 300Ah Traction Battery',
      keyHighlights: '1500mm Full Free-Lift Container & 4.5m Rack Stacker',
      searchAliases: 'fe-1545t fe1545t stk-e-0014 stakon triplex free lift 4.5m stacker',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1545T (STK-E-0014)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Free Lift', value: '1500 Kg (@1.5m) / 1000 Kg (@4.5m), 1500 mm Free Lift' },
        { category: 'B. BATTERY & DIMENSIONS', parameter: 'Power & Mast', value: '24V / 300Ah Battery, Closed 2180 mm, TR 2150 mm' }
      ]
    }
  },
  {
    itemCode: 'FE-1555',
    name: 'Stakon Full-Electric Triplex High-Reach Stacker 1.5T - 5.5M (FE-1555)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 662500,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• High-Bay Stakon Triplex Full-Electric Rider Stacker Rated 1500 Kg up to 5500 mm\n' +
      '• Compact 920 mm Chassis Width & 2150 mm Turning Radius for 5-Tier Selective Racking\n' +
      '• Forks: 1160 x 560 mm | Load Centre 600 mm | Lift Speed 0.065 m/s / Lower 0.11 m/s\n' +
      '• 24V / 300Ah Industrial Traction Battery with Charger & Discharge Cutout\n' +
      '• Heavy PU Drive & Tandem Load Rollers with High-Mast Overhead Guard',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0015',
      modelNumber: 'FE-1555',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg Base / 650 Kg @ 5.5m',
      liftHeight: '90 mm Min to 5500 mm Max (Triplex)',
      dimensions: '1160 x 560 mm Forks | 2604x920 mm | TR 2150 mm',
      powerSupply: '24V / 300Ah Industrial Battery + Charger',
      keyHighlights: '5.5m Triplex 5-Tier Racking Rider Stacker',
      searchAliases: 'fe-1555 fe1555 stk-e-0015 stakon electric stacker 5.5m 1.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1555 (STK-E-0015)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart & Lift', value: '1500 Kg Base / 650 Kg @ 5500 mm Height' },
        { category: 'B. BATTERY & DIMENSIONS', parameter: 'Battery & Radius', value: '24V / 300Ah Battery, Width 920 mm, TR 2150 mm' }
      ]
    }
  },
  {
    itemCode: 'FE-1561',
    name: 'Stakon Straddle-Leg Triplex Full-Electric Stacker 1.5T - 6.1M (FE-1561)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 825000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy Straddle-Leg Triplex Full-Electric Stacker Rated 1500 Kg up to 6100 mm Height\n' +
      '• 1250 mm Clear Distance Between Straddle Legs (Overall Width 1475 mm) for Closed Pallets\n' +
      '• Load Rating: 1500 Kg @ 2.2m / 1000 Kg @ 4.5m / 550 Kg @ 6.1m (Closed 2715 mm)\n' +
      '• Forks: 1160 x 560 mm | Load Centre 600 mm | Turning Radius 2150 mm\n' +
      '• Powered by 24V / 250–300Ah Traction Battery with Automatic Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0016',
      modelNumber: 'FE-1561',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg @ 2.2m / 1000 Kg @ 4.5m / 550 Kg @ 6.1m',
      liftHeight: '90 mm Min to 6100 mm Max (Closed 2715 mm)',
      dimensions: '1250 mm Straddle ID | 2604x1475x2715 mm',
      powerSupply: '24V / 250–300Ah Battery + Charger',
      keyHighlights: '6.1m Extreme Reach + 1250mm Wide Straddle Legs',
      searchAliases: 'fe-1561 fe1561 stk-e-0016 stakon straddle stacker 6.1m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1561 (STK-E-0016)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity @ Heights', value: '1500 Kg @ 2.2m / 1000 Kg @ 4.5m / 550 Kg @ 6.1m' },
        { category: 'B. DIMENSIONS', parameter: 'Straddle Legs & Mast', value: '1250 mm Leg ID, 1475 mm Overall W, 2715 mm Closed H' },
        { category: 'C. BATTERY', parameter: 'Power Supply', value: '24V / 250–300Ah Industrial Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-1563',
    name: 'Stakon Triplex Ultra-High Full-Electric Stacker 1.5T - 6.3M (FE-1563)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 700000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• High-Bay Triplex Full-Electric Rider Stacker Rated 1500 Kg up to 6300 mm Elevation\n' +
      '• Forks: 1160 x 560 mm | Overall Width 920 mm | Closed Mast Height 2780 mm\n' +
      '• Ideal for High-Ceiling Cold Storage & Automated Warehouse Mezzanine Levels\n' +
      '• Powered by 24V / 300Ah Industrial Battery + Charger (Optional MS Man-Cage)\n' +
      '• Heavy AC Drive Unit with Electromagnetic Disc Brake & Polyurethane Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0017',
      modelNumber: 'FE-1563',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg Base / 500 Kg @ 6.3m',
      liftHeight: '90 mm Min to 6300 mm Max (Closed 2780 mm)',
      dimensions: '1160 x 560 mm Forks | 2604x920x2780 mm',
      powerSupply: '24V / 300Ah Industrial Battery + Charger',
      keyHighlights: '6.3m Ultra-High Triplex Stacker, 920mm Narrow Body',
      searchAliases: 'fe-1563 fe1563 stk-e-0017 stakon 6.3m full electric stacker 1.5t',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-1563 (STK-E-0017)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg Base / 500 Kg @ 6300 mm Height' },
        { category: 'B. DIMENSIONS', parameter: 'Mast & Chassis', value: '2604/2170 x 920 x 2780 mm (Closed), TR 2150 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 300Ah Industrial Battery + Smart Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-2011',
    name: 'Stakon Custom Long-Fork Full-Electric Stacker 2.0T - 1.1M (FE-2011)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 617500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Custom Long-Fork Heavy Full-Electric Rider Stacker Rated 2000 Kg (1100 mm Lift)\n' +
      '• Extra-Long Heavy Box Forks: 1830 x 130 x 130 mm (Over-Fork Width 645 mm)\n' +
      '• Min Fork Height 430 mm | Overall 3790 (w/ Rider) x 1100 x 1900 mm\n' +
      '• Lever-Operated Motorized Lift & Electric Travel on 24V / 250Ah Traction Battery\n' +
      '• Engineered for Deep Heat-Treatment Furnaces, Press Beds & Heavy Jig Loading',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0011',
      modelNumber: 'FE-2011',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg Heavy Long-Fork',
      liftHeight: '430 mm Min to 1100 mm Max',
      dimensions: '1830 x 130 x 130 mm Forks | 3790x1100x1900 mm',
      powerSupply: '24V / 250Ah Industrial Battery + Charger',
      keyHighlights: '1830mm Heavy Long Box Forks, 2.0T Furnace/Press Charger',
      searchAliases: 'fe-2011 fe2011 stk-e-0011 custom long fork 1830mm stacker 2 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-2011 (STK-E-0011)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Range', value: '2000 Kg | 430 mm Min to 1100 ±50 mm Lift' },
        { category: 'B. DIMENSIONS', parameter: 'Heavy Box Forks', value: '1830 x 130 x 130 mm (645 mm Width Over Forks)' },
        { category: 'C. BATTERY', parameter: 'Battery & Drive', value: '24V / 250Ah Battery, Lever Motorized Lift, PU Wheels' }
      ]
    }
  },
  {
    itemCode: 'FE-2015',
    name: 'Stakon Full-Electric Heavy Rider Stacker 2.0T - 1.5M (FE-2015)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 550000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Stakon Full-Electric Stand-On Rider Stacker Rated 2000 Kg (1500 mm Lift)\n' +
      '• Standard 1160 x 560 mm Heavy Forks | LC 600 mm | Compact 920 mm Chassis Width\n' +
      '• High-Torque AC Traction Drive + 3 kW Hydraulic Lift Motor (24V / 250Ah Battery)\n' +
      '• Foldable Stand-On Deck with Protective Side Arms & Electromagnetic Brake\n' +
      '• Heavy-Duty Polyurethane Drive & Tandem Load Rollers for High-Duty Cycles',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0011',
      modelNumber: 'FE-2015',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '90 mm Min to 1500 mm Max',
      dimensions: '1160 x 560 mm Forks | 920 mm Width',
      powerSupply: '24V / 250Ah Industrial Battery',
      keyHighlights: 'Full 2.0 Ton Rated Throughout 1500 mm Lift',
      searchAliases: 'fe-2015 fe2015 stk-e-0011 stakon 2 ton electric stacker 1.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-2015 (STK-E-0011)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity & Lift', value: '2000 Kg Throughout 90–1500 mm Height' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Power Supply', value: '24V / 250Ah Battery + Smart Charger, PU Wheels' }
      ]
    }
  },
  {
    itemCode: 'FE-2017',
    name: 'Stakon Custom Forging/Die Electric Stacker 2.0T - 1.7M (FE-2017)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 610000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Customised Heavy-Duty Stakon Full-Electric Stacker Rated 2000 Kg (1700 mm Lift)\n' +
      '• Oversized Solid Forged Forks: 1600 x 100 x 100 mm (Width Over Forks 590 mm)\n' +
      '• Bottom Guide Rollers on Outrigger Legs + Closed Overall Height 2100 mm\n' +
      '• 1.5 kW AC Drive Unit + 3.0 kW Hydraulic Powerpack (24V / 250Ah + 24V/35A Charger)\n' +
      '• Heavy-Duty Polyurethane Drive & Load Wheels for Forging & Press Shops',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0011',
      modelNumber: 'FE-2017',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg (2.0 Ton Heavy Duty)',
      liftHeight: '1700 mm Total Lift Height (Closed 2100 mm)',
      dimensions: '1600 x 100 x 100 mm Forks (590 mm O/W)',
      powerSupply: '1.5kW Drive + 3kW Pack | 24V/250Ah + 35A Charger',
      keyHighlights: '1600x100x100mm Custom Forks + Bottom Guide Rollers, 3kW Pack',
      searchAliases: 'fe-2017 fe2017 stk-e-0011 custom 2 ton electric stacker 1.7m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-2017 (STK-E-0011)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Forks', value: '2000 Kg, 1600 x 100 x 100 mm Forks (590 mm O/W)' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Motors & Charger', value: '1.5 kW Drive + 3 kW Powerpack, 24V/250Ah + 35A Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-2045',
    name: 'Stakon Full-Electric Triplex Stand-On Stacker 2.0T - 4.5M (FE-2045)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 645000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Stakon Triplex Full-Electric Rider Stacker Rated 2000 Kg up to 4500 mm\n' +
      '• Residual Chart: 2000 Kg @ 1.7m / 1500 Kg @ 2.5m / 1250 Kg @ 3.5m / 1000 Kg @ 4.5m\n' +
      '• Forks: 1160 x 560 mm | Closed Mast Height 2180 mm | Turning Radius 2150 mm\n' +
      '• Powered by Heavy-Duty 24V / 250–300Ah Battery with Automatic Smart Charger\n' +
      '• Foldable Stand-On Rider Platform with Wrap-Around Safety Bars & PU Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0014',
      modelNumber: 'FE-2045',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg @ 1.7m / 1000 Kg @ 4.5m',
      liftHeight: '90 mm Min to 4500 mm Max (Closed 2180 mm)',
      dimensions: '1160 x 560 mm Forks | 2604x920x2180 mm',
      powerSupply: '24V / 300Ah Traction Battery + Charger',
      keyHighlights: 'Heavy 2.0T 4.5m Triplex Stand-On Stacker',
      searchAliases: 'fe-2045 fe2045 stk-e-0014 stakon 2 ton 4.5m electric stacker',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-2045 (STK-E-0014)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '2000 Kg @ 1.7m / 1500 Kg @ 2.5m / 1000 Kg @ 4.5m' },
        { category: 'B. DIMENSIONS', parameter: 'Chassis & Mast', value: '1160x560 mm Forks, Closed 2180 mm, TR 2150 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 250–300Ah Battery + Smart Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-2055',
    name: 'Stakon Full-Electric Triplex Stacker 2.0T - 5.5M (FE-2055)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 645000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• High-Bay Heavy Stakon Triplex Full-Electric Stacker Rated 2000 Kg up to 5500 mm\n' +
      '• Heavy Triplex Mast with Twin Lift Chains & Cushion Side Protection Bars\n' +
      '• Forks: 1160 x 560 mm | Load Centre 600 mm | Turning Radius 2150 mm | Width 920 mm\n' +
      '• 24V / 300Ah Industrial Battery Pack with Automatic Charger\n' +
      '• AC Drive Control with Electromagnetic Brake & Polyurethane Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0015',
      modelNumber: 'FE-2055',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg Base / 750 Kg @ 5.5m',
      liftHeight: '90 mm Min to 5500 mm Max',
      dimensions: '1160 x 560 mm Forks | 2604x920 mm | TR 2150',
      powerSupply: '24V / 300Ah Traction Battery + Charger',
      keyHighlights: 'Heavy 2.0T 5.5m High-Bay Stand-On Stacker',
      searchAliases: 'fe-2055 fe2055 stk-e-0015 stakon 2 ton 5.5m stacker',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-2055 (STK-E-0015)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '2000 Kg Base / 750 Kg @ 5500 mm Triplex Mast' },
        { category: 'B. BATTERY', parameter: 'Power Supply', value: '24V / 300Ah Traction Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'FE-2063',
    name: 'Stakon Ultra-High Triplex Electric Stacker 2.0T - 6.3M (FE-2063)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 765000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon Flagship 6.3-Meter Triplex Full-Electric Rider Stacker (2000 Kg Series)\n' +
      '• Verified Load Chart: 2000 Kg @ 2.3m / 1300 Kg @ 3.0m / 1000 Kg @ 4.8m / 750 Kg @ 5.5m / 500 Kg @ 6.3m\n' +
      '• Forks: 1160 x 560 mm | Overall Width 920 mm | Closed Mast Height 2780 mm\n' +
      '• Powered by Heavy 24V / 300Ah UNIK Battery + Smart Charger (Optional Man-Cage)\n' +
      '• 0.065 m/s Lift / 0.11 m/s Lower Speeds with Heavy-Duty Polyurethane Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0017',
      modelNumber: 'FE-2063',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg @ 2.3m / 1000 Kg @ 4.8m / 500 Kg @ 6.3m',
      liftHeight: '90 mm Min to 6300 mm Max (Closed 2780 mm)',
      dimensions: '1160 x 560 mm Forks | 2604x920x2780 mm',
      powerSupply: '24V / 300Ah Traction Battery + Charger',
      keyHighlights: '6.3m Extreme Triplex Stacker, Full 5-Point Residual Chart',
      searchAliases: 'fe-2063 fe2063 stk-e-0017 stakon 2 ton 6.3m electric stacker',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon FE-2063 (STK-E-0017)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Residual Load Chart', value: '2000Kg @2.3m / 1300Kg @3m / 1000Kg @4.8m / 500Kg @6.3m' },
        { category: 'B. DIMENSIONS', parameter: 'Chassis & Closed H', value: '1160x560 mm Forks, 2604x920x2780 mm, TR 2150 mm' },
        { category: 'C. BATTERY', parameter: 'Power Supply', value: '24V / 300Ah Traction Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'CB-1545',
    name: 'Stakon Stand-On Electric Counterbalance Stacker 1.5T - 4.5M w/ EPS (CB-1545)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 895000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Counterbalanced Stand-On Electric Stacker Rated 1500 Kg (Zero Forward Base Legs)\n' +
      '• Handles Closed-Bottom Euro, Plastic & Customized Pallets + Truck Bed Loading\n' +
      '• Triplex 4500 mm Lifting Mast with Forward/Backward Mast Tilt Cylinder\n' +
      '• Electronic Power Steering (EPS) for Single-Finger Maneuverability in Narrow Aisles\n' +
      '• Powered by 24V / 300Ah UNIK Traction Battery + 24V/30A SANDEO Smart Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0033',
      modelNumber: 'CB-1545',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg Counterbalanced',
      liftHeight: '4500 mm Triplex Mast',
      dimensions: '1070 x 550/660 mm Forks | Zero Front Outriggers',
      powerSupply: '24V / 300Ah UNIK + 30A Charger',
      keyHighlights: 'Zero Front Straddle Legs, EPS Power Steering, 4.5m Lift',
      searchAliases: 'cb-1545 cb1545 stk-e-0033 stakon counterbalance stacker 1.5 ton 4.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon CB-1545 (STK-E-0033)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg Counterbalanced (No Base Legs)' },
        { category: 'B. STEERING & MAST', parameter: 'Steering & Lift Height', value: 'Electronic Power Steering (EPS), 4500 mm Lift' },
        { category: 'C. BATTERY', parameter: 'Battery & Charger', value: '24V / 300Ah UNIK + 24V/30A SANDEO Charger' }
      ]
    }
  },
  {
    itemCode: 'CPD20R',
    name: 'Stakon Stand-On Electric Counterbalance Stacker 2.0T - 4.5M w/ EPS (CPD20R)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 967500,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Counterbalance Stand-On Stacker Rated 2000 Kg up to 4500 mm Lift\n' +
      '• Forks: 1070 mm Length x 550/660 mm Over Width | LC 500 mm | TR 1808 mm\n' +
      '• Overall: 2984 (w/o Rider) x 1060 x 2100 mm — Compact Forklift Alternative w/o Outriggers\n' +
      '• Equipped with Electronic Power Steering (EPS) & Tiltable Counterbalance Mast\n' +
      '• Powered by 24V / 300Ah UNIK Traction Battery + 24V/30A SANDEO Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0033',
      modelNumber: 'CPD20R',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '2000 Kg @ 500 mm LC',
      liftHeight: '4500 mm Lifting Height (Closed 2100 mm)',
      dimensions: '1070 x 550/660 mm Forks | 2984x1060x2100 mm | TR 1808',
      powerSupply: '24V / 300Ah UNIK + 24V/30A SANDEO Charger',
      keyHighlights: '2.0T Stand-On Counterbalance, EPS, Zero Outrigger Legs',
      searchAliases: 'cpd20r cpd 20r stk-e-0033 counterbalance stacker 2 ton 4.5m eps',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon CPD20R (STK-E-0033)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '2000 Kg @ 500 mm LC, 4500 mm Lift' },
        { category: 'B. DIMENSIONS', parameter: 'Dimensions & Radius', value: '2984 x 1060 x 2100 mm, TR 1808 mm, 1070 mm Forks' },
        { category: 'C. STEERING & BATTERY', parameter: 'EPS & Power', value: 'EPS Steering, 24V/300Ah UNIK + 30A SANDEO Charger' }
      ]
    }
  },

  // =========================================================================
  // 5. REACH STACKERS, REACH TRUCKS & FORKLIFTS (STAKON, AEPL, ACE, LIUGONG)
  // =========================================================================
  {
    itemCode: 'RE-1222',
    name: 'Stakon Pantograph Counterbalance Reach Stacker 1.2T - 2.2M (RE-1222)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 690000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Counterbalanced Pantograph Electric Reach Stacker (550 mm Forward Fork Reach)\n' +
      '• Rated Capacity: 1000–1200 Kg @ 600 mm LC (700 Kg @ 800 mm LC) up to 2200 mm\n' +
      '• Forks: 1200 x 80 x 25 mm (Over-Width 660 mm) | Closed Height 1640 mm | TR 2100 mm\n' +
      '• Overall: 2910 (Rider) / 2395 (w/o Rider) x 930 x 1640 mm — Ideal for Dock & Racks\n' +
      '• 24V Traction Battery with Speeds 0.065 m/s Up / 0.11 m/s Down',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0020',
      modelNumber: 'RE-1222',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1000–1200 Kg @ 1.5m / 700 Kg @ 2.2m',
      liftHeight: '2200 mm Lift + 550 mm Pantograph Reach',
      dimensions: '1200 x 660 mm Forks | 2910x930x1640 mm | TR 2100',
      powerSupply: '24V Industrial Battery + Charger',
      keyHighlights: '550mm Forward Pantograph Reach + Compact 1640mm Closed H',
      searchAliases: 're-1222 re1222 stk-e-0020 stakon reach stacker 1.2t 2.2m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1222 (STK-E-0020)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1000–1200 Kg @ 600 LC (1.5m) / 700 Kg @ 2.2m' },
        { category: 'B. REACH & FORKS', parameter: 'Pantograph Reach', value: '550 mm Forward Reach, 1200 x 80 x 25 mm Forks (660 O/W)' },
        { category: 'C. DIMENSIONS & BATTERY', parameter: 'Chassis & Battery', value: '2910/2395 x 930 x 1640 mm, TR 2100 mm, 24V Battery' }
      ]
    }
  },
  {
    itemCode: 'RE-1236',
    name: 'Stakon Pantograph Counterbalance Reach Stacker 1.2T - 3.6M (RE-1236)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 725000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Counterbalanced Pantograph Reach Stacker (550 mm Reach) up to 3600 mm Elevation\n' +
      '• Capacity: 1000–1200 Kg @ 600 mm LC (700 Kg @ 800 mm LC / 3.6m Lift)\n' +
      '• Forks: 1200 x 80 x 25 mm (Over-Width 660 mm) | Closed Height 2540 mm | Width 930 mm\n' +
      '• Overall: 2910 (Rider) / 2395 (w/o) x 930 x 2540 mm | Turning Radius 2100 mm\n' +
      '• 24V Lead-Acid Industrial Battery & Charger (0.065 m/s Up / 0.11 m/s Down)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0021',
      modelNumber: 'RE-1236',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1200 Kg @ 1.5m / 700 Kg @ 3.6m',
      liftHeight: '3600 mm Lift + 550 mm Pantograph Reach',
      dimensions: '1200 x 660 mm Forks | 2910x930x2540 mm | TR 2100',
      powerSupply: '24V Lead-Acid Battery + Charger',
      keyHighlights: '3.6m Elevation + 550mm Pantograph Reach on 930mm Chassis',
      searchAliases: 're-1236 re1236 stk-e-0021 stakon reach stacker 1.2t 3.6m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1236 (STK-E-0021)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1000–1200 Kg @ 1.5m / 700 Kg @ 3.6m' },
        { category: 'B. REACH & FORKS', parameter: 'Fork & Reach', value: '550 mm Reach, 1200 x 660 mm Forks, Closed H 2540 mm' },
        { category: 'C. BATTERY', parameter: 'Power Supply', value: '24V Lead-Acid Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'RE-1536',
    name: 'Stakon Counterbalance Electric Reach Stacker 1.5T - 3.6M (RE-1536)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 717500,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Counterbalance Reach Stacker Rated 1500 Kg up to 3600 mm Lift Height\n' +
      '• 550 mm Hydraulic Pantograph Reach & Mast Tilt Handles Any Closed/Euro Pallet\n' +
      '• Forks: 1200 x 660 mm | Load Centre 600 mm | Width 930 mm | TR 2100 mm\n' +
      '• Powered by 24V / 350Ah Deep-Cycle Industrial Battery + Automatic Charger\n' +
      '• Foldable Stand-On Rider Platform with Protective Side Guards & PU Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0021',
      modelNumber: 'RE-1536',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg Base @ 600 mm LC',
      liftHeight: '3600 mm Lift + 550 mm Forward Reach',
      dimensions: '1200 x 660 mm Forks | 2910x930 mm | TR 2100 mm',
      powerSupply: '24V / 350Ah Traction Battery + Charger',
      keyHighlights: '1.5T Counterbalanced Reach Stacker, 3.6m + 550mm Reach',
      searchAliases: 're-1536 re1536 stk-e-0021 stakon reach stacker 1.5t 3.6m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1536 (STK-E-0021)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1500 Kg @ 600 mm LC, 3600 mm Lift + 550 mm Reach' },
        { category: 'B. DIMENSIONS & BATTERY', parameter: 'Battery & Radius', value: '24V / 350Ah Battery, TR 2100 mm, Width 930 mm' }
      ]
    }
  },
  {
    itemCode: 'RE-1045',
    name: 'Stakon Custom Long-Reach Side-Shift Stacker 1.0T - 4.5M (RE-1045)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 1185000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Customised Counterbalance Reach Stacker w/ Integrated Side-Shift (1000 Kg / 4.5M)\n' +
      '• Long 1500 mm Forks x 900 mm Over-Width for Jumbo Pallets & Offset Racking\n' +
      '• 550 mm Pantograph Reach + Hydraulic Side-Shift Carriage Attachment\n' +
      '• Overall: 3210 (Rider) / 2695 (w/o) x 1100 mm | Turning Radius 2100 mm\n' +
      '• Powered by Heavy 24V / 350Ah Traction Battery + Smart Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0023',
      modelNumber: 'RE-1045',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1000 Kg @ 600 mm LC',
      liftHeight: '4500 mm Lift + 550 mm Reach + Side Shift',
      dimensions: '1500 x 900 mm Forks | 3210x1100 mm | TR 2100',
      powerSupply: '24V / 350Ah Traction Battery + Charger',
      keyHighlights: '1500x900 mm Long Forks + Integrated Hydraulic Side-Shift',
      searchAliases: 're-1045 re1045 stk-e-0023 custom reach stacker side shift 4.5m 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1045 (STK-E-0023)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1000 Kg @ 600 mm LC, 4500 mm Lift + 550 mm Reach' },
        { category: 'B. ATTACHMENT', parameter: 'Custom Forks & Side Shift', value: '1500 mm Length x 900 mm Width + Side Shift Attachment' },
        { category: 'C. BATTERY & DIMENSIONS', parameter: 'Chassis & Battery', value: '3210/2695 x 1100 mm, TR 2100 mm, 24V / 350Ah' }
      ]
    }
  },
  {
    itemCode: 'RE-1245',
    name: 'Stakon Pantograph Electric Reach Stacker 1.2T - 4.5M (RE-1245)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 898000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Triplex Counterbalance Pantograph Reach Stacker Rated 1200 Kg up to 4500 mm Lift\n' +
      '• 550 mm Forward Hydraulic Reach + Tilt Mechanism for Selective Narrow-Aisle Racks\n' +
      '• Forks: 1200 x 660 mm | Load Centre 600 mm | Width 930 mm | TR 2100 mm\n' +
      '• Powered by 24V / 350Ah Traction Battery + Charger (Side-Shift Opt.)\n' +
      '• Heavy AC Traction & Proportional Hydraulic Valve for Smooth Rack Positioning',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0022',
      modelNumber: 'RE-1245',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1200 Kg Base / 1000 Kg @ 4.5m',
      liftHeight: '4500 mm Triplex + 550 mm Reach',
      dimensions: '1200 x 660 mm Forks | 2910x930 mm | TR 2100 mm',
      powerSupply: '24V / 350Ah Battery + Charger',
      keyHighlights: '4.5m Triplex Reach Stacker on 930mm Compact Frame',
      searchAliases: 're-1245 re1245 stk-e-0022 stakon reach stacker 1.2t 4.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1245 (STK-E-0022)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart & Reach', value: '1200 Kg Base / 1000 Kg @ 4.5m, 550 mm Reach' },
        { category: 'B. BATTERY & CHASSIS', parameter: 'Battery & Radius', value: '24V / 350Ah Battery, TR 2100 mm, Width 930 mm' }
      ]
    }
  },
  {
    itemCode: 'RE-1545',
    name: 'Stakon Counterbalance Electric Reach Stacker 1.5T - 4.5M (RE-1545)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 795000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Bestselling 4.5m Stakon Counterbalance Reach Stacker Rated 1500 Kg Base Capacity\n' +
      '• 550 mm Pantograph Fork Reach & Tilting Mast — No Front Base Legs Needed\n' +
      '• Forks: 1200 x 660 mm | LC 600 mm | Overall Width 930 mm | Turning Radius 2100 mm\n' +
      '• Powered by 24V / 350Ah Heavy-Duty Traction Battery + Smart Charger\n' +
      '• Stand-On Foldable Platform, Side Protective Bars & Heavy Polyurethane Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0022',
      modelNumber: 'RE-1545',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg @ 2.0m / 1000 Kg @ 4.5m',
      liftHeight: '4500 mm Triplex + 550 mm Reach',
      dimensions: '1200 x 660 mm Forks | 2910x930 mm | TR 2100',
      powerSupply: '24V / 350Ah Battery + Charger',
      keyHighlights: '1.5T 4.5m Counterbalanced Reach Stacker, Zero Outriggers',
      searchAliases: 're-1545 re1545 stk-e-0022 stakon reach stacker 1.5t 4.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1545 (STK-E-0022)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Reach', value: '1500 Kg Base / 1000 Kg @ 4.5m, 550 mm Reach' },
        { category: 'B. BATTERY & DIMENSIONS', parameter: 'Battery & Radius', value: '24V / 350Ah Battery, TR 2100 mm, Width 930 mm' }
      ]
    }
  },
  {
    itemCode: 'RE-1255',
    name: 'Stakon Electric Reach Stacker 1.2T - 5.5M w/ Side-Shift (RE-1255)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 925000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• High-Bay Triplex Electric Reach Stacker Rated 1200 Kg up to 5500 mm Elevation\n' +
      '• Verified Load Chart: 1200 Kg @ 2.2m / 1000 Kg @ 4.5m / 600 Kg @ 5.5m\n' +
      '• Forks: 1200 x 660 mm | 550 mm Pantograph Reach + Hydraulic Side-Shift Attachment\n' +
      '• Overall: 2915 (Rider) / 2395 (w/o) x 930 x 2520 mm | Turning Radius 2100 mm\n' +
      '• 24V Industrial Battery + Charger with Proportional Control & PU Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0022',
      modelNumber: 'RE-1255',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1200 Kg @ 2.2m / 1000 Kg @ 4.5m / 600 Kg @ 5.5m',
      liftHeight: '5500 mm Triplex + 550 mm Reach',
      dimensions: '1200 x 660 mm Forks | 2915x930x2520 mm | TR 2100',
      powerSupply: '24V / 350Ah Battery + Charger',
      keyHighlights: '5.5m Triplex Reach Stacker w/ Side-Shift + 550mm Reach',
      searchAliases: 're-1255 re1255 stk-e-0022 stakon reach stacker 1.2t 5.5m side shift',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1255 (STK-E-0022)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1200 Kg @ 2.2m / 1000 Kg @ 4.5m / 600 Kg @ 5.5m' },
        { category: 'B. REACH & ATTACHMENT', parameter: 'Reach & Side Shift', value: '550 mm Forward Reach + Hydraulic Side Shift' },
        { category: 'C. DIMENSIONS', parameter: 'Chassis & Closed H', value: '2915/2395 x 930 x 2520 mm, TR 2100 mm, 24V Battery' }
      ]
    }
  },
  {
    itemCode: 'RE-1555',
    name: 'Stakon Heavy-Duty Electric Reach Stacker 1.5T - 5.5M (RE-1555)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 875000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• High-Bay Heavy Stakon Electric Reach Stacker Rated 1500 Kg up to 5500 mm Lift\n' +
      '• Verified Load Chart: 1500 Kg @ 2.0m / 1000 Kg @ 4.0m / 650 Kg @ 5.5m\n' +
      '• 550 mm Forward Pantograph Reach | 1200 x 660 mm Forks | Closed Height 2550 mm\n' +
      '• Overall: 2910 (Rider) / 2395 (w/o) x 930 x 2550 mm | Turning Radius 2100 mm\n' +
      '• Powered by Heavy 24V / 350Ah Traction Battery + Smart Automatic Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0023',
      modelNumber: 'RE-1555',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg @ 2.0m / 1000 Kg @ 4.0m / 650 Kg @ 5.5m',
      liftHeight: '5500 mm Triplex + 550 mm Reach',
      dimensions: '1200 x 660 mm Forks | 2910x930x2550 mm | TR 2100',
      powerSupply: '24V / 350Ah Traction Battery + Charger',
      keyHighlights: '1.5T 5.5m Reach Stacker, 650 Kg @ Full 5.5m Extension',
      searchAliases: 're-1555 re1555 stk-e-0023 stakon reach stacker 1.5t 5.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1555 (STK-E-0023)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '1500 Kg @ 2.0m / 1000 Kg @ 4.0m / 650 Kg @ 5.5m' },
        { category: 'B. DIMENSIONS', parameter: 'Reach & Chassis', value: '550 mm Reach, 2910/2395 x 930 x 2550 mm, TR 2100 mm' },
        { category: 'C. BATTERY', parameter: 'Battery Pack', value: '24V / 350Ah Industrial Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'RE-1556',
    name: 'Stakon Triplex Heavy Electric Reach Stacker 1.5T - 5.6M w/ Side Shift (RE-1556)',
    brand: 'STAKON',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 950000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy Triplex Counterbalance Reach Stacker Rated 1500 Kg up to 5600 mm Elevation\n' +
      '• 550 mm Hydraulic Pantograph Reach + Factory-Fitted Side Shift Carriage\n' +
      '• Forks: 1200 x 660 mm | Load Centre 600 mm | Compact 930 mm Chassis Width\n' +
      '• Powered by High-Capacity 24V / 350Ah Traction Battery + Smart Charger\n' +
      '• Stand-On Cushioned Rider Platform with Safety Bars & Polyurethane Wheels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0022',
      modelNumber: 'RE-1556',
      brand: 'STAKON',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg Base / 650 Kg @ 5.6m',
      liftHeight: '5600 mm Triplex + 550 mm Reach',
      dimensions: '1200 x 660 mm Forks | 930 mm Width | TR 2100',
      powerSupply: '24V / 350Ah Battery + Charger',
      keyHighlights: '5.6m Reach Stacker w/ Side-Shift & 24V/350Ah Battery',
      searchAliases: 're-1556 re1556 stk-e-0022 stakon reach stacker 1.5t 5.6m side shift',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'Stakon RE-1556 (STK-E-0022)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1500 Kg Base / 650 Kg @ 5600 mm + 550 mm Reach' },
        { category: 'B. ATTACHMENT & BATTERY', parameter: 'Side Shift & Battery', value: 'Integrated Side Shift, 24V / 350Ah Battery + Charger' }
      ]
    }
  },
  {
    itemCode: 'AFR 2.0-95',
    name: 'AEPL AC Electric Moving-Mast Reach Truck 2.0T - 9.5M w/ Camera (AFR 2.0-95)',
    brand: 'AEPL',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 2731000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• High-Bay Seated/Stand-On AC Electric Moving-Mast Reach Truck (2000 Kg / 9500 mm)\n' +
      '• Inmotion AC Motor Controller, Electronic Power Steering (EPS) & Magnetic Valve\n' +
      '• Equipped with Built-In Side Shifter, Height Selector System & Fork Camera + LCD Display\n' +
      '• Forks: 1150 mm | Triplex Full-Free-Lift Mast Engineered for Narrow-Aisle AS/RS Racks\n' +
      '• Powered by Industrial 48V / 500Ah Traction Battery + 48V/65A High-Freq. Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0170-95',
      modelNumber: 'AFR 2.0-95',
      brand: 'AEPL',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '9500 mm (9.5 Meter) Triplex Mast',
      dimensions: '1150 mm Forks | Narrow-Aisle Chassis',
      powerSupply: '48V / 500Ah Traction Battery + 48V/65A Charger',
      keyHighlights: 'Inmotion AC + EPS + Height Selector + Fork Camera & Display',
      searchAliases: 'afr 2.0-95 afr2.0-95 aepl-e-0170 electric reach truck 2 ton 9.5m camera',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFR 2.0-95 (AEPL-E-0170-95)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Height', value: '2000 Kg up to 9500 mm Triplex Mast, 1150 mm Forks' },
        { category: 'B. INTELLIGENT CONTROLS', parameter: 'Controller, Camera & EPS', value: 'Inmotion AC, EPS, Side Shift, Height Selection + Fork Camera LCD' },
        { category: 'C. BATTERY', parameter: 'Battery & Charger', value: '48V / 500Ah Industrial Battery + 48V / 65A Charger' }
      ]
    }
  },
  {
    itemCode: 'AFR 2.0-100',
    name: 'AEPL Lithium AC Electric Reach Truck 2.0T - 10.0M w/ Camera (AFR 2.0-100)',
    brand: 'AEPL',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 3225000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• High-Bay 10-Meter Lithium Electric Moving-Mast Reach Truck (2000 Kg Capacity)\n' +
      '• 10,000 mm Triplex Mast w/ 1070 mm Forks, Built-In Side Shifter & OPS Suspension Seat\n' +
      '• Digital Height Indicator + Fork-Level HD Camera & Cab LCD Display + LED Lights\n' +
      '• Zero-Maintenance 48V / 280Ah Lithium-Ion Battery + 48V/100A Fast External Charger\n' +
      '• Single-Load PU Wheel Standard & Full AC Regenerative Braking',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0170-100',
      modelNumber: 'AFR 2.0-100',
      brand: 'AEPL',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '10,000 mm (10 Meter) Triplex Mast',
      dimensions: '1070 mm Forks | OPS Seat + PU Wheels',
      powerSupply: '48V / 280Ah Lithium-Ion + 48V/100A Fast Charger',
      keyHighlights: '10m Lift, 48V/280Ah Li-Ion (100A Fast Charge), Camera + Height Indicator',
      searchAliases: 'afr 2.0-100 afr2.0-100 aepl-e-0170 lithium reach truck 2 ton 10m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFR 2.0-100 (AEPL-E-0170-100)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Height', value: '2000 Kg up to 10,000 mm Triplex Mast, 1070 mm Forks' },
        { category: 'B. OPERATOR & SAFETY', parameter: 'Standard Package', value: 'OPS Suspension Seat, Side Shifter, Height Indicator + Camera/LCD' },
        { category: 'C. LITHIUM BATTERY', parameter: 'Li-Ion & Charger', value: '48V / 280Ah Lithium-Ion Battery + 48V / 100A External Charger' }
      ]
    }
  },
  {
    itemCode: 'ATBH 1.0',
    name: 'AEPL Truck Body Handling High-Reach Truck 1.0T - 8.0M w/ Camera (ATBH 1.0)',
    brand: 'AEPL',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 4885000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Special-Purpose Automotive BIW / Truck-Body Handling Electric High-Reach Truck\n' +
      '• Full 1000 Kg Constant Capacity Throughout 8000 mm Lift at Extended 1250 mm Load Center\n' +
      '• Long Forged Forks: 2000 x 150 x 45 mm | Overall Width 2000 mm | Ground Clearance 75 mm\n' +
      '• Closed Mast 3975 mm / Extended Mast 9300 mm — Dual Stabilization Architecture\n' +
      '• Equipped with Fork-Mounted HD Camera & Operator Display for Precision Bay Docking',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0192',
      modelNumber: 'ATBH 1.0',
      brand: 'AEPL',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1000 Kg Throughout @ 1250 mm Load Centre',
      liftHeight: '8000 mm Lift (Closed 3975 / Extended 9300 mm)',
      dimensions: '2000 x 150 x 45 mm Forks | Overall Width 2000 mm',
      powerSupply: '48V Heavy Industrial Battery + Charger',
      keyHighlights: '1000 Kg Throughout 8.0m @ 1250 mm LC + Fork Camera',
      searchAliases: 'atbh 1.0 aepl-e-0192 truck body handling truck 8m 1 ton biw',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ATBH 1.0 (AEPL-E-0192)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity & LC', value: '1000 Kg Throughout up to 8000 mm @ 1250 mm Load Center' },
        { category: 'B. DIMENSIONS', parameter: 'Mast & Forks', value: '2000 x 150 x 45 mm Forks, Closed 3975 / Ext. 9300 mm, Width 2000 mm' },
        { category: 'C. OPTICS', parameter: 'Guidance System', value: 'Fork-Mounted Camera & Cab Monitor Display (75 mm GC)' }
      ]
    }
  },
  {
    itemCode: 'AF 30E',
    name: 'ACE Electric Counterbalance Forklift 3.0 Ton - 4.5M Triplex (AF 30E)',
    brand: 'ACE',
    category: 'FORKLIFTS',
    presetKey: 'ELECTRIC_FORKLIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1850000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• ACE AF 30E 4-Wheel Electric Counterbalance Forklift Rated 3000 Kg (3.0 Ton)\n' +
      '• 4500 mm Triplex Clear-View Mast with Industrial Lead-Acid Battery & External Charger\n' +
      '• Compatible with CASCADE Hydraulic Paper Roll Clamp (PRC 1500–1600 mm Opening) or Forks\n' +
      '• AC Traction & Pump Motors with Regen Braking, Hydrostatic Power Steering & OPS Seat\n' +
      '• Zero Tailpipe Emissions for Enclosed Paper Mills, Food, Auto & Logistics Plants',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0174',
      modelNumber: 'AF 30E',
      brand: 'ACE',
      presetKey: 'ELECTRIC_FORKLIFT',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '4500 mm Triplex Mast',
      dimensions: '4-Wheel Counterbalance w/ PRC/Fork Option',
      powerSupply: '80V Industrial Battery + Charger',
      keyHighlights: 'ACE 3.0T Electric Forklift, Compatible w/ Paper Roll Clamp',
      searchAliases: 'af 30e af30e ace electric forklift 3 ton aepl-e-0174 prc',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'ACE AF 30E (AEPL-E-0174)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton) Counterbalanced' },
        { category: 'B. MAST & ATTACHMENT', parameter: 'Mast & Compatibility', value: '4500 mm Triplex Mast, Optional 1500 mm Paper Roll Clamp' },
        { category: 'C. BATTERY', parameter: 'Powerpack', value: 'Industrial Traction Battery + Charger Included' }
      ]
    }
  },
  {
    itemCode: 'AF 30D',
    name: 'ACE Diesel Counterbalance Forklift 3.0 Ton (AF 30D)',
    brand: 'ACE',
    category: 'FORKLIFTS',
    presetKey: 'ELECTRIC_FORKLIFT',
    hsnCode: '84272000',
    gstRate: 18.0,
    basePrice: 1144300,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Rugged ACE AF 30D Diesel Counterbalance Forklift Rated 3000 Kg (3.0 Ton @ 500 mm LC)\n' +
      '• Heavy-Duty 4-Cylinder Industrial Diesel Engine with Torque Converter Transmission\n' +
      '• 3000 mm / 4500 mm Clear-View Mast, Hydrostatic Power Steering & Overhead Guard\n' +
      '• Heavy-Duty Pneumatic / Solid Cushion Tyres for Outdoor Yard & Loading Ramp Duty\n' +
      '• Dual Front Headlights, Reverse Alarm, Amber Strobe & Suspension Operator Seat',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0175',
      modelNumber: 'AF 30D',
      brand: 'ACE',
      presetKey: 'ELECTRIC_FORKLIFT',
      loadCapacity: '3000 Kg (3.0 Ton Diesel)',
      liftHeight: '3000 mm / 4500 mm Mast Option',
      dimensions: '1070 mm Forks | Pneumatic Outdoor Tyres',
      powerSupply: 'Industrial 4-Cylinder Diesel Engine',
      keyHighlights: 'ACE 3.0T Diesel Forklift for Heavy Yard & Unpaved Surfaces',
      searchAliases: 'af 30d af30d ace diesel forklift 3 ton aepl-e-0175',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'ACE AF 30D (AEPL-E-0175)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton @ 500 mm LC)' },
        { category: 'B. POWERTRAIN', parameter: 'Engine & Drive', value: 'Diesel Engine w/ Automatic Powershift Transmission' },
        { category: 'C. SAFETY', parameter: 'Safety Package', value: 'ROPS Overhead Guard, Lights, Horn & Reverse Buzzer' }
      ]
    }
  },
  {
    itemCode: 'CPD20-Li',
    name: 'LiuGong Lithium Electric Counterbalance Forklift 2.0 Ton (CPD20-Li)',
    brand: 'LIUGONG',
    category: 'FORKLIFTS',
    presetKey: 'ELECTRIC_FORKLIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1595000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Next-Generation LiuGong CPD20-Li Lithium-Ion Electric Forklift Rated 2000 Kg (2.0 Ton)\n' +
      '• 4500 mm Triplex Clear-View Mast with Opportunity Charging in 2–3 Hrs (7–8 Hrs Run)\n' +
      '• Zero Battery Acid Maintenance, Zero Watering & Regenerative AC Braking\n' +
      '• High-Clearance Chassis Suitable for Container Ramps, Dock Levelers & Multi-Shift Lines\n' +
      '• LED Headlamps, Blue Pedestrian Safety Spotlight & Ergonomic Full-Suspension Seat',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0174-LG2',
      modelNumber: 'CPD20-Li',
      brand: 'LIUGONG',
      presetKey: 'ELECTRIC_FORKLIFT',
      loadCapacity: '2000 Kg (2.0 Ton Lithium)',
      liftHeight: '4500 mm Triplex Mast',
      dimensions: 'Compact 4-Wheel Lithium Counterbalance',
      powerSupply: '80V Lithium-Ion Battery + Quick Charger',
      keyHighlights: 'LiuGong 2.0T Lithium Forklift, 2–3 Hr Fast Opportunity Charge',
      searchAliases: 'cpd20-li cpd20 liugong lithium electric forklift 2 ton aepl-e-0174',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'LiuGong CPD20-Li (AEPL-E-0174-LG2)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Mast', value: '2000 Kg (2.0 Ton), 4500 mm Triplex Clear-View Mast' },
        { category: 'B. LITHIUM SYSTEM', parameter: 'Battery & Quick Charge', value: 'Lithium-Ion Battery (7–8 Hr Runtime, 2–3 Hr Quick Charge)' }
      ]
    }
  },
  {
    itemCode: 'CPD30-Li',
    name: 'LiuGong Lithium Electric Counterbalance Forklift 3.0 Ton (CPD30-Li)',
    brand: 'LIUGONG',
    category: 'FORKLIFTS',
    presetKey: 'ELECTRIC_FORKLIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 2055000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• High-Power LiuGong CPD30-Li Lithium-Ion Electric Forklift Rated 3000 Kg (3.0 Ton)\n' +
      '• Equipped with 4500 mm Triplex Mast & High-Voltage 80V / 280Ah Lithium Battery Pack\n' +
      '• 7–8 Hours Heavy-Shift Operation with Ultra-Fast 2–3 Hour Opportunity Charging\n' +
      '• Dual-Motor AC Drive & Hydraulic Powerpack with Wet-Disc / Regenerative Braking\n' +
      '• IP67 Sealed Battery/Controller Enclosure for Outdoor Monsoon & Heavy Yard Use',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0174-LG3',
      modelNumber: 'CPD30-Li',
      brand: 'LIUGONG',
      presetKey: 'ELECTRIC_FORKLIFT',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '4500 mm Triplex Mast',
      dimensions: 'Heavy 4-Wheel Lithium Counterbalance',
      powerSupply: '80V / 280Ah Lithium Battery + Quick Charger',
      keyHighlights: 'LiuGong 3.0T 80V/280Ah Li-Ion Forklift, 2–3 Hr Quick Charge',
      searchAliases: 'cpd30-li cpd30 liugong lithium electric forklift 3 ton aepl-e-0174',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'LiuGong CPD30-Li (AEPL-E-0174-LG3)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton), 4500 mm Triplex Mast' },
        { category: 'B. LITHIUM SYSTEM', parameter: 'Battery & Quick Charge', value: '80V / 280Ah Li-Ion (7–8 Hr Shift, 2–3 Hr Quick Charge)' },
        { category: 'C. SAFETY', parameter: 'Operator Environment', value: 'OPS Suspension Seat, LED Lights, Blue Spotlight' }
      ]
    }
  }
];

