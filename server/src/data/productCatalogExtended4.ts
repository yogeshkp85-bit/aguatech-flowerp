import { CATALOG_VERSION, MasterProductDefinition } from './catalogTypes';

export const EXTENDED_EQUIPMENT_PART_4: MasterProductDefinition[] = [
  // =========================================================================
  // 1. GOODS LIFTS, VRCs, TRUCK LOADERS & DOCK RAMPS (23 MODELS)
  // =========================================================================
  {
    itemCode: 'AGL 0.5 PM',
    name: 'AEPL Pit-Mounted Electro-Hydraulic Goods Lift 500 Kg (AGL 0.5 PM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 388750,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Pit-Mounted Single-Mast Electro-Hydraulic Industrial Goods Lift Rated 500 Kg SWL\n' +
      '• Platform Size: 1500 (W) x 1500 (D) mm (Usable 1400 x 1400 mm) | Travel: 3000 mm (G+1)\n' +
      '• Min Height: 250 mm | Max Height: 3250 mm | 3 Side Railings + Manual Hinged Landing Doors\n' +
      '• 2 HP 415V 3-Phase Hydraulic Powerpack with Hose-Burst Velocity Fuse & Floor Pendants\n' +
      '• Heavy Structural Mast Guide with Chain Anti-Drop Safety & Electro-Mechanical Interlocks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-05',
      modelNumber: 'AGL 0.5 PM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '3000 mm Travel (Max 3250 mm | G+1 Stops)',
      dimensions: '1500 x 1500 mm Platform',
      powerSupply: '415V 3-Phase AC, 2 HP Hydraulic Powerpack',
      keyHighlights: 'Pit-Mounted 500 Kg Goods Lift, G+1 Stops, Door Interlocks',
      searchAliases: 'agl 0.5 pm aepl-e-0002-05 goods lift 500kg pit mounted',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 0.5 PM (AEPL-E-0002-05)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Payload Capacity', value: '500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Size', value: '1500 x 1500 mm (Usable 1400 x 1400 mm)' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Travel & Stops', value: '3000 mm Travel (Min 250 mm / Max 3250 mm | G+1)' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Motor & Power Supply', value: '2 HP, 415V 3-Phase AC Hydraulic Powerpack' }
      ]
    }
  },
  {
    itemCode: 'AGL 1 PM',
    name: 'AEPL Pit-Mounted Electro-Hydraulic Goods Lift 1.0 Ton (AGL 1 PM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 600000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Pit-Mounted Single-Mast Electro-Hydraulic Goods Lift Rated 1000 Kg (1.0 Ton) SWL\n' +
      '• Platform Size: 1600 (W) x 1600 (D) mm (Usable 1500 x 1500 mm) | Travel: 5000 mm (G+1)\n' +
      '• Min Height: 300 mm | Max Height: 5300 mm | 3 Side Guard Railings + Hinged Safety Doors\n' +
      '• 3 HP 415V 3-Phase Hydraulic Powerpack with Inching Push-Button Floor Call Pendants\n' +
      '• Heavy-Duty Leaf Chain Suspension with Hose-Burst Check Valve & Door Limit Interlocks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-10',
      modelNumber: 'AGL 1 PM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '5000 mm Travel (Max 5300 mm | G+1 Stops)',
      dimensions: '1600 x 1600 mm Platform',
      powerSupply: '415V 3-Phase AC, 3 HP Hydraulic Powerpack',
      keyHighlights: '1 Ton Pit-Mounted Goods Lift, 5m Travel, 1600x1600mm Cabin',
      searchAliases: 'agl 1 pm aepl-e-0002-10 pit mounted goods lift 1 ton 1000kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 1 PM (AEPL-E-0002-10)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Payload Capacity', value: '1000 Kg (1.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Clear Entry', value: '1600 x 1600 mm (Clear Entry 1500 mm)' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Travel & Power', value: '5000 mm Travel (Max 5300 mm) | 3 HP 415V 3-Phase AC' }
      ]
    }
  },
  {
    itemCode: 'AGL 1',
    name: 'AEPL Pit-Mounted Standard Goods Lift 1.0 Ton - 1400x1400mm (AGL 1)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 340000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Compact Pit-Mounted Electro-Hydraulic Goods Lift Rated 1000 Kg SWL (Single Mast)\n' +
      '• Platform Size: 1400 x 1400 mm (Opposite Side Entry/Exit with 2 Side Manual Hinged Doors)\n' +
      '• Travel Height: 5000 mm (Min 300 mm to Max 5300 mm) | Lifting Speed: 3 m/min\n' +
      '• 3 HP Robust Motor Hydraulic Powerpack + Interlocked Collapsible Landing Gates (2 Nos)\n' +
      '• Optional Full-Height ACP Panel / Wire-Mesh Shaft Enclosure (7500 mm High)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002',
      modelNumber: 'AGL 1',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '5000 mm Travel (G+1)',
      dimensions: '1400 x 1400 mm Platform',
      powerSupply: '415V 3-Phase AC, 3 HP Motor',
      keyHighlights: '1T Goods Lift 1400x1400mm, 5m Travel, Collapsible Landing Gates',
      searchAliases: 'agl 1 aepl-e-0002 goods lift 1 ton 1400x1400',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 1 (AEPL-E-0002)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Platform', value: '1000 Kg | 1400 x 1400 mm (Opposite Entry)' },
        { category: 'B. DRIVE & SAFETY', parameter: 'Travel & Doors', value: '5000 mm Travel | 2 Interlocked Collapsible Landing Gates' }
      ]
    }
  },
  {
    itemCode: 'AGL 1 FM',
    name: 'AEPL Floor-Mounted Electro-Hydraulic Goods Lift 1.0 Ton (AGL 1 FM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 350000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Floor-Mounted Single-Mast Hydraulic Goods Lift 1000 Kg — No Civil Pit Excavation Needed\n' +
      '• Platform Size: 1300 (W) x 1000 (D) mm | Clear Entry: 900 mm (2 Opposite Side Entry/Exit)\n' +
      '• Travel Height: 4300 mm (Min 300 mm to Max 4600 mm | G+1 Stops)\n' +
      '• 3 HP 415V 3-Phase Powerpack with 2 Push-Button Floor Pendants & Manual Hinged Gates\n' +
      '• Heavy Structural MS Railings (900 mm Height), Hose-Burst Valve & Anti-Drop Safety',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-10FM',
      modelNumber: 'AGL 1 FM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '4300 mm Travel (Min 300 mm / Max 4600 mm)',
      dimensions: '1300 x 1000 mm Platform',
      powerSupply: '415V 3-Phase AC, 3 HP Powerpack',
      keyHighlights: 'Pitless Floor-Mounted 1T Goods Lift, 4.3m Travel, Opposite Entry',
      searchAliases: 'agl 1 fm aepl-e-0002-10fm floor mounted goods lift 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 1 FM (AEPL-E-0002-10FM)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Type & Capacity', value: 'Floor-Mounted (No Pit Required) | 1000 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Travel', value: '1300 x 1000 mm | 4300 mm Travel (G+1)' }
      ]
    }
  },
  {
    itemCode: 'AEGL 1 FM',
    name: 'AEPL Electric Winch-Hoist Goods Lift Floor Mounted 1.0 Ton (AEGL 1 FM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 695000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Floor-Mounted Electric Hoist-Driven Industrial Goods Lift Rated 1000 Kg (1.0 Ton) SWL\n' +
      '• MS Platform Cabin: 1500 x 1500 mm | Lift Height: 7000 mm (G+1 Landings)\n' +
      '• 7.5 HP 415V 3-Phase Geared Electric Hoist Drive with Fail-Safe Electromagnetic Brake\n' +
      '• Interlocked Collapsible Gates on Cabin & Landings + Dual Upper/Lower Limit Switches\n' +
      '• Self-Supporting Steel Guide Tower Structure Eliminating High Civil Overhead Beams',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0003',
      modelNumber: 'AEGL 1 FM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '7000 mm Travel (7m / G+1 Landings)',
      dimensions: '1500 x 1500 mm MS Cabin',
      powerSupply: '415V 3-Phase AC, 7.5 HP Electric Hoist Motor',
      keyHighlights: 'Electric Traction/Hoist Goods Lift, 7m Travel, Collapsible Doors',
      searchAliases: 'aegl 1 fm aepl-e-0003 electric goods lift 1 ton 7m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AEGL 1 FM (AEPL-E-0003)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Drive Type & Capacity', value: 'Electric Hoist Goods Lift | 1000 Kg' },
        { category: 'B. STRUCTURE & DOORS', parameter: 'Platform & Travel', value: '1500 x 1500 mm | 7000 mm Travel (G+1 Collapsible Doors)' }
      ]
    }
  },
  {
    itemCode: 'AGL 1.5 PM',
    name: 'AEPL Pit-Mounted G+2 Hydraulic Goods Lift 1.5 Ton (AGL 1.5 PM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 695000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Pit-Mounted Single-Mast Electro-Hydraulic Goods Lift Rated 1500 Kg (1.5 Ton) SWL\n' +
      '• Multi-Floor G+2 (3 Stops) | Travel Height: 6300 mm (Min 200 mm to Max 6500 mm)\n' +
      '• Platform Size: 1300 x 1300 mm (2 Side Entry) with Hinged Cabin Doors & Roofing Enclosure\n' +
      '• 3 HP 415V 3-Phase Powerpack with 3 Floor Call/Send Push Stations & Collapsible Gate\n' +
      '• Full-Height 2100 mm MS Enclosure Panels on Landings with Electrical Door Interlocks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-15',
      modelNumber: 'AGL 1.5 PM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '6300 mm Travel (Max 6500 mm | G+2 / 3 Stops)',
      dimensions: '1300 x 1300 mm Platform',
      powerSupply: '415V 3-Phase AC, 3 HP Hydraulic Powerpack',
      keyHighlights: '1.5T G+2 Multi-Floor Goods Lift, 6.3m Travel, 3 Floor Pendants',
      searchAliases: 'agl 1.5 pm aepl-e-0002-15 goods lift 1.5 ton g+2 6.3m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 1.5 PM (AEPL-E-0002-15)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Landings', value: '1500 Kg | G+2 (3 Stops, 6300 mm Travel)' },
        { category: 'B. CABIN & POWER', parameter: 'Platform & Motor', value: '1300 x 1300 mm | 3 HP 415V 3-Phase Hydraulic Pack' }
      ]
    }
  },
  {
    itemCode: 'AGL 2 PM',
    name: 'AEPL Twin-Mast Heavy Pit Goods Lift 2.0 Ton (AGL 2 PM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1325500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Double-Mast Pit-Mounted Electro-Hydraulic Goods Lift Rated 2000 Kg SWL\n' +
      '• Enclosed MS Wire-Mesh Cabin: 1400 (W) x 2000 (D) x 2100 (H) mm with Collapsible Doors\n' +
      '• Travel Height: 5500 mm (Min 300 mm to Max 5800 mm) | 2 Side Entry/Exit Configuration\n' +
      '• 5 HP Bharat Bijlee 415V 3-Phase Hydraulic Powerpack with Twin Guide Towers & Cylinders\n' +
      '• Full-Height 2100 mm Ground & 1st Floor Wire-Mesh Shaft Enclosure with Door Interlocks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-20',
      modelNumber: 'AGL 2 PM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '5500 mm Travel (Max 5800 mm | G+1)',
      dimensions: '1400 x 2000 x 2100 mm Enclosed Cabin',
      powerSupply: '415V 3-Phase AC, 5 HP BB Motor',
      keyHighlights: 'Double Mast Enclosed Cage 2T Goods Lift, 5 HP BB Motor',
      searchAliases: 'agl 2 pm aepl-e-0002-20 twin mast goods lift 2 ton enclosed cabin',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 2 PM (AEPL-E-0002-20)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Cabin', value: '2000 Kg | 1400 x 2000 x 2100 mm Enclosed Wire Mesh' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Mast & Motor', value: 'Twin Mast | 5 HP BB 415V 3-Phase Hydraulic Powerpack' }
      ]
    }
  },
  {
    itemCode: 'AGL 2.5 PM',
    name: 'AEPL Double-Mast Pit Goods Lift 2.5 Ton (AGL 2.5 PM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1165500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Double-Mast Heavy Pit-Mounted Electro-Hydraulic Goods Lift Rated 2500 Kg (2.5 Ton) SWL\n' +
      '• Wide Pallet Platform: 2000 (W) x 2000 (D) mm (Clear Entry 1900 mm) | Travel: 5500 mm\n' +
      '• 5 HP 415V 3-Phase Hydraulic Powerpack with Twin Balanced Cylinders & Leaf Chains\n' +
      '• Platform Guarding: 3 Side Railings + 1 Side Hinged Gate; Landings: Collapsible Doors + Mesh\n' +
      '• Heavy-Duty Safety Velocity Fuse, Mechanical Arrestors & Floor Limit Switches',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-25',
      modelNumber: 'AGL 2.5 PM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '2500 Kg (2.5 Ton)',
      liftHeight: '5500 mm Travel (Max 5800 mm | G+1)',
      dimensions: '2000 x 2000 mm Wide Platform',
      powerSupply: '415V 3-Phase AC, 5 HP Powerpack',
      keyHighlights: 'Double Mast 2.5T Wide 2000x2000mm Goods Lift, Collapsible Doors',
      searchAliases: 'agl 2.5 pm aepl-e-0002-25 double mast goods lift 2.5 ton 2500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 2.5 PM (AEPL-E-0002-25)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Platform', value: '2500 Kg | 2000 x 2000 mm (Double Mast)' },
        { category: 'B. DRIVE & SAFETY', parameter: 'Travel & Motor', value: '5500 mm Travel | 5 HP 415V 3-Phase Hydraulic Pack' }
      ]
    }
  },
  {
    itemCode: 'AGL 5 FM',
    name: 'AEPL Floor-Mounted High-Load Hydraulic Goods Lift 5.0 Ton (AGL 5 FM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 325000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Floor-Mounted Heavy-Load Hydraulic Dock/Mezzanine Goods Lift Rated 5000 Kg (5.0 Ton)\n' +
      '• Platform Size: 2000 (W) x 1200 (D) mm | Travel: 2200 mm (Min 200 mm to Max 2400 mm)\n' +
      '• Opposite Side Entry/Exit (1100 mm Clear Entry) with 3-Side Railing & Manual Hinged Doors\n' +
      '• High-Torque Hydraulic Cylinder & 2 HP / 3 HP 415V 3-Phase Hydraulic Powerpack\n' +
      '• Ideal for Dock-to-Floor & Mezzanine Heavy Pallet/Machinery Transfers Without Civil Pit',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-50',
      modelNumber: 'AGL 5 FM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '5000 Kg (5.0 Ton)',
      liftHeight: '2200 mm Travel (Min 200 mm / Max 2400 mm)',
      dimensions: '2000 x 1200 mm Platform',
      powerSupply: '415V 3-Phase AC Hydraulic Powerpack',
      keyHighlights: '5 Ton Heavy Floor-Mounted Lift, 2.2m Travel, Opposite Side Entry',
      searchAliases: 'agl 5 fm aepl-e-0002-50 goods lift 5 ton 5000kg floor mounted',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AGL 5 FM (AEPL-E-0002-50)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Travel', value: '5000 Kg | 2200 mm Travel (Max 2400 mm)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '2000 x 1200 mm (Clear Entry 1100 mm)' }
      ]
    }
  },
  {
    itemCode: 'APL 1.5 PM',
    name: 'AEPL Traction MRL Passenger-Style Industrial Goods Lift 1.5 Ton (APL 1.5 PM)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1482750,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Machine-Room-Less (MRL) V3F Traction Industrial Goods Lift Rated 1500 Kg (G+2 / 3 Stops)\n' +
      '• Car Cabin Size: 1800 x 1920 x 1700 mm MS Wire-Mesh | Well Size: 2500 x 2100 mm\n' +
      '• Smooth 8 m/min Lifting Speed via V3F Drive & 13 mm Usha Martin Traction Wire Ropes\n' +
      '• Microprocessor Down-Collective Auto Control Panel with Interlocked MS Collapsible Doors\n' +
      '• Complete Overspeed Governor, Alarm, Floor Call Indicators & Over-Travel Safety Switches',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0004',
      modelNumber: 'APL 1.5 PM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: 'G+2 (3 Stops / 3 Openings) @ 8 m/min Speed',
      dimensions: '1800 x 1920 x 1700 mm Car | 2500 x 2100 mm Well',
      powerSupply: '440V 3-Phase AC V3F Drive + 220V 1-Phase Cabin Lighting',
      keyHighlights: 'MRL V3F Traction Drive, 8 m/min, G+2 Auto Down Collective',
      searchAliases: 'apl 1.5 pm aepl-e-0004 traction goods lift v3f mrl 1.5 ton g+2',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL APL 1.5 PM (AEPL-E-0004)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Drive & Speed', value: 'MRL V3F Traction Drive | 8 m/min | G+2 (3 Stops)' },
        { category: 'B. CAR & WELL SIZING', parameter: 'Car & Well Size', value: 'Car: 1800 x 1920 x 1700 mm | Well: 2500 x 2100 mm' },
        { category: 'C. SAFETY & CONTROL', parameter: 'Control System', value: 'Microprocessor Down-Collective Auto Control + Usha Martin Ø13mm Ropes' }
      ]
    }
  },
  {
    itemCode: 'ADWL 0.5',
    name: 'AEPL Multi-Compartment Industrial Dumbwaiter Lift 500 Kg (ADWL 0.5)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1375000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Dual-Compartment Industrial Dumbwaiter / Tool & Sample Lift Rated 500 Kg UDL\n' +
      '• Twin MS Compartments (700 x 700 mm Each) Configured for G+1 / Multi-Floor Factory Runs\n' +
      '• Smooth Geared Traction Lift Operation (Approx. 3–4 sec/m) with Push-Button Call Stations\n' +
      '• Interlocked Vertical Bi-Parting Landing Shutters + Overload & Slack-Rope Safety Cutoffs\n' +
      '• Self-Supporting MS Guide Tower Eliminating Expensive RCC Elevator Shafts',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0005',
      modelNumber: 'ADWL 0.5',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '500 Kg UDL (2 Compartments)',
      liftHeight: 'G+1 / Multi-Floor Industrial Stops',
      dimensions: '700 x 700 mm Twin MS Compartments',
      powerSupply: '415V 3-Phase AC Geared Traction Drive',
      keyHighlights: '500 Kg Heavy Dumbwaiter, Dual Compartments, G+1 Interlocks',
      searchAliases: 'adwl 0.5 aepl-e-0005 dumbwaiter dumb waiter 500kg twin compartment',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADWL 0.5 (AEPL-E-0005)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Compartments', value: '500 Kg UDL | 2 Nos MS Compartments (700 x 700 mm)' },
        { category: 'B. DRIVE & DOORS', parameter: 'Travel & Safety', value: 'G+1 Stops | Interlocked Vertical Shutters & Call Stations' }
      ]
    }
  },
  {
    itemCode: 'AVRC 1',
    name: 'AEPL 2-Post Vertical Reciprocating Conveyor VRC 1.0 Ton (AVRC 1)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1575000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• 2-Post Electro-Mechanical Vertical Reciprocating Conveyor (VRC) Rated 1000 Kg SWL\n' +
      '• Heavy Platform Size: 2000 x 2000 mm (5 mm MS Chequered Plate) | Travel: 6500 mm (G+1)\n' +
      '• Full-Height Pre-Coated Sheet Shaft Enclosure + Perforated Cabin + Center-Opening Gates\n' +
      '• Nord Gear-Motor Traction Drive (6 m/min Speed) with Floor Call/Send Push Stations\n' +
      '• Integrated Digital Load Cell Readout, Anti-Drop Mechanical Locks & Door Interlocks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0008',
      modelNumber: 'AVRC 1',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '6500 mm Travel (Max 6800 mm | 2 Stops)',
      dimensions: '2000 x 2000 mm Chequered Platform',
      powerSupply: '415V 3-Phase AC, Nord Geared Drive Motor',
      keyHighlights: '2-Post VRC 6.5m Travel, Pre-Coated Shaft, Nord Gear Motor',
      searchAliases: 'avrc 1 aepl-e-0008 vrc vertical reciprocating conveyor 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AVRC 1 (AEPL-E-0008)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Structure', value: '1000 Kg | 2-Post Heavy Tower | 2000 x 2000 mm' },
        { category: 'B. DRIVE & ENCLOSURE', parameter: 'Travel & Drive', value: '6500 mm Travel @ 6 m/min | Nord Gear Motor + Pre-Coated Cladding' }
      ]
    }
  },
  {
    itemCode: 'AVRC 2.5',
    name: 'AEPL 2-Post Heavy Vertical Reciprocating Conveyor VRC 2.5 Ton (AVRC 2.5)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 2085500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty 2-Post Vertical Reciprocating Conveyor (VRC) Rated 2500 Kg (2.5 Ton) SWL\n' +
      '• Palletized Carriage: 2000 x 2000 mm (5 mm MS Chequered Floor) | Travel: 5500 mm (G+1)\n' +
      '• Powered by 7.5 kW IE2 Nord Gear Motor + Gearbox (6 m/min Travel Speed)\n' +
      '• Full-Height MS Weld-Mesh Enclosure with Bellow/Collapsible Interlocked Landing Gates\n' +
      '• Heavy-Duty Chain/Rope Guidance, Overload Sensor & Anti-Fall Mechanical Locking Pawls',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0009',
      modelNumber: 'AVRC 2.5',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '2500 Kg (2.5 Ton)',
      liftHeight: '5500 mm Travel (Max 5800 mm | G+1 Stops)',
      dimensions: '2000 x 2000 mm Platform',
      powerSupply: '415V 3-Phase AC, 7.5 kW IE2 Nord Gear Motor',
      keyHighlights: '2.5 Ton VRC, 7.5 kW Nord Drive, Weld-Mesh Shaft Enclosure',
      searchAliases: 'avrc 2.5 aepl-e-0009 vrc vertical reciprocating conveyor 2.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AVRC 2.5 (AEPL-E-0009)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Platform', value: '2500 Kg | 2000 x 2000 mm (5mm Chequered Plate)' },
        { category: 'B. DRIVE & ENCLOSURE', parameter: 'Motor & Enclosure', value: '7.5 kW Nord IE2 Gear Motor | Full-Height MS Weld-Mesh Cladding' }
      ]
    }
  },
  {
    itemCode: 'AVRC 5',
    name: 'AEPL 4-Post Extra Heavy Vertical Reciprocating Conveyor 5.0 Ton (AVRC 5)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 2940500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Extra Heavy-Duty 4-Post Vertical Reciprocating Conveyor (VRC) Rated 5000 Kg (5.0 Ton)\n' +
      '• Massive Carriage: 3500 (W) x 3000 (D) mm for Loaded Pallet Stackers / Large Tooling\n' +
      '• Multi-Floor G+2 (3 Stops) Travel: 8500 mm (Max 8800 mm) | 2 Opposite Entry Sides\n' +
      '• 18.5 kW IE2 Nord Gear Motor (6 m/min Speed) + Center-Opening Interlocked Landing Doors\n' +
      '• Full-Height Structural Weld-Mesh Enclosure with Floor Pendants & Fail-Safe Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0010',
      modelNumber: 'AVRC 5',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '5000 Kg (5.0 Ton)',
      liftHeight: '8500 mm Travel (G+2 / 3 Stops | Max 8800 mm)',
      dimensions: '3500 x 3000 mm Large Carriage Platform',
      powerSupply: '415V 3-Phase AC, 18.5 kW IE2 Nord Gear Motor',
      keyHighlights: '4-Post 5 Ton VRC, 3500x3000mm Carriage, 8.5m G+2 Travel',
      searchAliases: 'avrc 5 aepl-e-0010 4 post vrc vertical reciprocating conveyor 5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AVRC 5 (AEPL-E-0010)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Post Design & Capacity', value: '4-Post Heavy Structure | 5000 Kg SWL' },
        { category: 'B. CARRIAGE & TRAVEL', parameter: 'Platform & Landings', value: '3500 x 3000 mm | 8500 mm Travel (G+2 / 3 Stops)' },
        { category: 'C. DRIVE & SAFETY', parameter: 'Drive Motor & Doors', value: '18.5 kW Nord Gear Motor | Center-Opening Interlocked Gates' }
      ]
    }
  },
  {
    itemCode: 'ATL0.5FM',
    name: 'AEPL Fixed Hydraulic Truck Loader SS304 Platform 500 Kg (ATL0.5FM)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 285000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Floor-Mounted Fixed Hydraulic Truck Loader Rated 500 Kg with SS-304 Clean Top Deck\n' +
      '• Platform Size: 1600 x 1400 mm | Travel: 1200 mm (Min 100 mm Low Profile to 1300 mm Max)\n' +
      '• 2 HP 415V 3-Phase Hydraulic Powerpack with Inching Push-Button Control Station\n' +
      '• Fitted with 2 Side 900 mm Safety Guardrails & 1 Side Hinged Truck-Bridge Flap\n' +
      '• Ideal for Ground-to-Truck Bed Dispatch Loading in Pharma, Food & FMCG Bays',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0182',
      modelNumber: 'ATL0.5FM',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '500 Kg (0.5 Ton)',
      liftHeight: '100 mm Min to 1300 mm Max (1200 mm Travel)',
      dimensions: '1600 x 1400 mm SS-304 Top Platform',
      powerSupply: '415V 3-Phase AC, 2 HP Hydraulic Powerpack',
      keyHighlights: 'Fixed Hydraulic Truck Loader, 100mm Min Height, SS304 Top Deck',
      searchAliases: 'atl0.5fm aepl-e-0182 hydraulic truck loader 500kg ss304',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ATL0.5FM (AEPL-E-0182)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Range', value: '500 Kg | 100 mm to 1300 mm' },
        { category: 'B. PLATFORM & POWER', parameter: 'Deck & Powerpack', value: '1600 x 1400 mm SS-304 Deck + Flap | 2 HP 415V 3-Phase' }
      ]
    }
  },
  {
    itemCode: 'AMTL 1',
    name: 'AEPL Mobile Electro-Hydraulic Truck Loader 1.0 Ton (AMTL 1)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 325000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Mobile Electro-Hydraulic Truck Loading Lift Table Rated 1000 Kg (1.0 Ton) SWL\n' +
      '• Platform Size: 2000 (L) x 1650 (W) mm with Truck-Side Hinged Flap & 900 mm Side Rails\n' +
      '• Height Range: 200 mm Lowered to 1600 mm Raised (1400 mm Travel) | Twin Cylinders\n' +
      '• 3 HP 415V 3-Phase Hydraulic Powerpack + 2 Nos Floor Stabilizer Locks & Nylon Wheels\n' +
      '• Rollable Between Multiple Loading Bays to Load Vans, Pickups & Container Trucks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0183',
      modelNumber: 'AMTL 1',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '200 mm Min to 1600 mm Max (1400 mm Travel)',
      dimensions: '2000 x 1650 mm Mobile Deck + Flap',
      powerSupply: '415V 3-Phase AC, 3 HP Powerpack',
      keyHighlights: 'Mobile Truck Loader 1T, Floor Stabilizer Locks, Twin Cylinders',
      searchAliases: 'amtl 1 aepl-e-0183 mobile truck loader 1 ton 1000kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMTL 1 (AEPL-E-0183)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Range', value: '1000 Kg | 200 mm to 1600 mm' },
        { category: 'B. MOBILITY & POWER', parameter: 'Chassis & Motor', value: 'Nylon Wheels + 2 Floor Locks | 3 HP 415V 3-Phase AC' }
      ]
    }
  },
  {
    itemCode: 'ADL 6',
    name: 'AEPL Electro-Hydraulic Dock Leveler 6.0 Ton Dynamic (ADL 6)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 232000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Pit-Mounted Electro-Hydraulic Dock Leveler Rated 6,000 Kg (6.0 Ton) Dynamic Load\n' +
      '• Platform Size: 2700 x 2000 mm / 3500 x 2100 mm with 3-Piece 400 mm Hinged Lip\n' +
      '• Floating Travel Range: +500 mm Above / -500 mm Below Dock (Usable Height 500–1500 mm)\n' +
      '• 1 HP 415V 3-Phase Hydraulic Pack Driving 3 Lifting/Lip Cylinders with Velocity Fuse\n' +
      '• Supplied with 2 Molded Solid Rubber Dock Bumpers, Side Toe Guards & Service Strut',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0006-6',
      modelNumber: 'ADL 6',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '6000 Kg (6.0 Ton Dynamic)',
      liftHeight: '+500 mm Up / -500 mm Down Dock Tracking',
      dimensions: '2700 x 2000 mm / 3500 x 2100 mm + 400 mm Lip',
      powerSupply: '415V 3-Phase AC, 1 HP Hydraulic Powerpack',
      keyHighlights: '6T Electro-Hydraulic Dock Leveler, 3 Cylinders, 3-Piece Lip',
      searchAliases: 'adl 6 aepl-e-0006-6 dock leveler leveller 6 ton 6000kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADL 6 (AEPL-E-0006-6)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Dynamic Load', value: '6000 Kg (6.0 Ton)' },
        { category: 'B. PLATFORM & HYDRAULICS', parameter: 'Deck & Travel', value: '2700x2000 / 3500x2100 mm + 400mm Lip | ±500 mm Travel' }
      ]
    }
  },
  {
    itemCode: 'ADL 9',
    name: 'AEPL Electro-Hydraulic Dock Leveler 9.0 Ton Dynamic (ADL 9)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 270000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Electro-Hydraulic Dock Leveler Rated 9,000 Kg (9.0 Ton) Dynamic Capacity\n' +
      '• Platform Size: 3000 (L) x 2200 (W) mm with 2200 x 400 mm 3-Piece Hinged Lip\n' +
      '• Travel Range: +500 mm Up / -250 mm Down (Min Height 580 mm) for Variety of Truck Beds\n' +
      '• 1 HP 415V 3-Phase Hydraulic Powerpack with 3 Cylinders, Velocity Fuse & Toe Guards\n' +
      '• Optional Red/Green Dock Traffic Signal Lights, Flashing Beacon & Molded Bumpers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0006-9',
      modelNumber: 'ADL 9',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '9000 Kg (9.0 Ton Dynamic)',
      liftHeight: '+500 mm Up / -250 mm Down (Min 580 mm)',
      dimensions: '3000 x 2200 mm + 400 mm 3-Piece Lip',
      powerSupply: '415V 3-Phase AC, 1 HP Hydraulic Powerpack',
      keyHighlights: '9T Dock Leveler 3000x2200mm, 3 Cylinders, Traffic Light Ready',
      searchAliases: 'adl 9 aepl-e-0006-9 dock leveler leveller 9 ton 9000kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADL 9 (AEPL-E-0006-9)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Deck', value: '9000 Kg (9T) | 3000 x 2200 mm + 400 mm Lip' },
        { category: 'B. HYDRAULICS & SAFETY', parameter: 'Stroke & Bumpers', value: '+500/-250 mm | 3 Cylinders + Molded Rubber Bumpers' }
      ]
    }
  },
  {
    itemCode: 'ADL 30',
    name: 'AEPL Super-Heavy Industrial Dock Leveler / Pit Bridge 30 Ton (ADL 30)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1675000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Mega-Capacity Pit-Mounted Electro-Hydraulic Dock Bridge Rated 30,000 Kg (30 Ton) SWL\n' +
      '• Engineered for Loaded 10T–15T Diesel Forklifts, Reach Stackers & Heavy Axle Trailers\n' +
      '• Heavy Structural I-Beam Under-Decking with High-Tensile Chequered Top Plate & Lip\n' +
      '• Twin Heavy-Bore Hydraulic Cylinders with 5 HP 415V Powerpack & Hose-Burst Locks\n' +
      '• Complete with Heavy Industrial Bumper Blocks, Safety Toe Guards & Control Panel',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0006-30',
      modelNumber: 'ADL 30',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '30,000 Kg (30.0 Ton Super-Heavy)',
      liftHeight: '+450 mm / -300 mm Hydraulic Float Tracking',
      dimensions: '3500 x 2500 mm Heavy I-Beam Dock Deck',
      powerSupply: '415V 3-Phase AC, 5 HP Hydraulic Powerpack',
      keyHighlights: '30 Ton Heavy Container & Trailer Loading Pit Leveler',
      searchAliases: 'adl 30 aepl-e-0006-30 heavy dock leveler 30 ton pit bridge',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADL 30 (AEPL-E-0006-30)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity', value: '30,000 Kg (30.0 Ton Axle-Load Bridge)' },
        { category: 'B. STRUCTURE & POWER', parameter: 'Powerpack & Deck', value: '5 HP 415V 3-Phase Hydraulic Pack | Heavy I-Beam Structure' }
      ]
    }
  },
  {
    itemCode: 'AMHDR 06',
    name: 'AEPL Mobile Hydraulic Yard Dock Ramp 6.0 Ton (AMHDR 06)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 445000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Towable Mobile Hydraulic Container Yard Ramp Rated 6,000 Kg UDL for Forklift Loading\n' +
      '• Overall Length: 11,800 mm (8400 mm Incline + 3000 x 2100 mm Level Top Deck)\n' +
      '• Height Adjustable 1100 to 1700 mm via Dual Hydraulic Cylinders & Manual Pump\n' +
      '• 3-Piece 1800 x 400 mm Vehicle Lip + 2-Piece Floor Flap + 150 mm Side Safety Curbs\n' +
      '• Heavy Ø460 x 125 mm Solid Rubber Tyres, Safety Locking Chains & Anti-Skid Grating',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0014',
      modelNumber: 'AMHDR 06',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '6000 Kg (6.0 Ton UDL)',
      liftHeight: '1100 mm to 1700 mm Truck Bed Adjust (Fixed 1200 mm)',
      dimensions: '11800 mm Overall x 2100 mm Wide (Deck 3000 x 2100 mm)',
      powerSupply: 'Manual Dual-Cylinder Hydraulic Hand Pump',
      keyHighlights: '6T Mobile Container Yard Ramp, 11.8m Length, Ø460mm Solid Tyres',
      searchAliases: 'amhdr 06 aepl-e-0014 mobile hydraulic dock ramp 6 ton yard',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMHDR 06 (AEPL-E-0014)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Length', value: '6000 Kg UDL | 11,800 x 2100 mm (3000 mm Level Deck)' },
        { category: 'B. HYDRAULICS & TYRES', parameter: 'Adjustment & Mobility', value: '1100–1700 mm Twin Cylinders | Ø460x125 mm Solid Tyres' }
      ]
    }
  },
  {
    itemCode: 'AMHDR2-C',
    name: 'AEPL Mobile Hydraulic Dock Scissor Ramp 2.0 Ton (AMHDR2-C)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 450000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Custom Towable Mobile Hydraulic Dock Loading Ramp Rated 2,000 Kg for Pallet Trucks/Stackers\n' +
      '• Spacious Platform: 3000 x 2500 mm (Overall 10,000 x 2500 mm with 5500 mm Incline)\n' +
      '• Home Height: 950 mm with ±250 mm Hydraulic Travel (700 mm to 1200 mm Truck Match)\n' +
      '• 1 HP 415V 3-Phase Electro-Hydraulic Pack (Inching Mode) + 1000 mm Floor & 400 mm Vehicle Flaps\n' +
      '• Fitted with Heavy Solid Rubber Tyres & Towable Positioning Hitch',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0015',
      modelNumber: 'AMHDR2-C',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '950 mm Home (±250 mm Up/Down Adjustment)',
      dimensions: '10000 x 2500 mm Overall (3000 x 2500 mm Platform)',
      powerSupply: '415V 3-Phase AC, 1 HP Hydraulic Powerpack',
      keyHighlights: 'Motorized 2T Mobile Dock Ramp, 10m Overall, Solid Tyres',
      searchAliases: 'amhdr2-c aepl-e-0015 mobile hydraulic dock ramp 2 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMHDR2-C (AEPL-E-0015)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Dimensions', value: '2000 Kg | 10,000 x 2500 mm Overall (3000 x 2500 Deck)' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Powerpack & Travel', value: '1 HP 415V 3-Phase | ±250 mm around 950 mm Home Height' }
      ]
    }
  },
  {
    itemCode: 'AMHDR 30',
    name: 'AEPL Ultra-Heavy Motorized Container Yard Ramp 30 Ton (AMHDR 30)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 2588000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Ultra-Heavy Motorized Mobile Yard Dock Ramp Rated 30,000 Kg (30 Ton) for Commercial Vehicle Testing & Heavy Logistics\n' +
      '• Huge Platform: 4000 x 3500 / 3800 mm Level Deck (12,000–15,000 mm Overall Length)\n' +
      '• Motorized 415V 3-Phase Hydraulic Twin-Cylinder Lift (500–1300 mm Height Range)\n' +
      '• 3-Piece 400 mm Vehicle Lip + 2-Piece 1000 mm Floor Lip + 150 mm Fixed Side Guard Rails\n' +
      '• High-Grip Anti-Skid Serrated Steel Decking with Heavy Axle Wheels & Golden Yellow RAL 1003 Finish',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0014-30',
      modelNumber: 'AMHDR 30',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '30,000 Kg (30.0 Ton UDL)',
      liftHeight: '500 mm to 1300 mm Motorized Height Adjust',
      dimensions: '12000-15000 mm Length | 4000 x 3500/3800 mm Deck',
      powerSupply: '415V 3-Phase AC Motorized Hydraulic Pack',
      keyHighlights: '30 Ton Motorized Yard Ramp, 3.8m Extra-Wide Deck, Twin Cylinders',
      searchAliases: 'amhdr 30 aepl-e-0014-30 heavy mobile hydraulic dock ramp 30 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMHDR 30 (AEPL-E-0014-30)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Dynamic UDL', value: '30,000 Kg (30.0 Ton Heavy Duty)' },
        { category: 'B. DIMENSIONS & POWER', parameter: 'Deck & Drive', value: '4000 x 3500/3800 mm Deck | 415V 3-Phase Motorized Twin Cylinders' }
      ]
    }
  },
  {
    itemCode: 'AFR-2T',
    name: 'AEPL Heavy-Duty Fabricated Steel Container Loading Ramp 2.0 Ton (AFR-2T)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 87750,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stationary Heavy-Duty Fabricated Steel Approach Ramp Rated 2,000 Kg (2.0 Ton)\n' +
      '• Generous Dimensions: 4500 (L) x 2000 (W) x 500 (H) mm Gentle Slope for HPT & Stackers\n' +
      '• Anti-Skid Chequered Steel Plate Surface with Heavy I-Beam / Channel Cross Supports\n' +
      '• Integrated Floor Anchor Plates, Edge Curbs & Smooth Entry Transition Flap\n' +
      '• Maintenance-Free Non-Hydraulic Solution for Low Dock Bays & Forklift Sheds',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0176',
      modelNumber: 'AFR-2T',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '500 mm Static Bridge Height',
      dimensions: '4500 x 2000 x 500 mm Slope Ramp',
      powerSupply: 'Manual / Static Fabricated Steel Ramp',
      keyHighlights: 'Zero-Maintenance 2T Fabricated Steel Slope Ramp, 4500x2000mm',
      searchAliases: 'afr-2t aepl-e-0176 fabricated steel ramp 2 ton 4500x2000',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFR-2T (AEPL-E-0176)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Dimensions', value: '2000 Kg | 4500 x 2000 x 500 mm Chequered Ramp' }
      ]
    }
  },

  // =========================================================================
  // 2. DRUM HANDLING, FLOOR CRANES, JIB/EOT/GANTRY CRANES, HOISTS & TOOLS (30)
  // =========================================================================
  {
    itemCode: 'ABL1',
    name: 'AEPL Manual Drum Transportation Trolley 300 Kg (ABL1)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 45000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Ergonomic 3-Wheel / Straddle Manual Drum Transportation Trolley Rated 300 Kg SWL\n' +
      '• Designed for Safe Shop-Floor Movement of Standard 210 Litre Steel & HDPE Oil Barrels\n' +
      '• Positive Spring-Loaded Parrot-Beak Drum Grip + Safety Belt Lock During Travel\n' +
      '• Smooth Rolling Nylon / PU Industrial Wheels with Rear Swivel Castor Steering\n' +
      '• Compact Footprint for Narrow Chemical Store Aisles & Shop Floor Workstations',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0064',
      modelNumber: 'ABL1',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '300 Kg (210L Drum)',
      liftHeight: 'Ground Transportation Clearance',
      dimensions: 'For Ø570–590 mm Standard 210L Drums',
      powerSupply: 'Manual Push/Pull Operation',
      keyHighlights: '300 Kg Barrel Trolley, Quick Drum Rim Grip, Narrow Aisle',
      searchAliases: 'abl1 aepl-e-0064 drum trolley 300kg manual barrel mover',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABL1 (AEPL-E-0064)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Suitability', value: '300 Kg | Ø570–590 mm MS/HDPE Drums' }
      ]
    }
  },
  {
    itemCode: 'ABL2',
    name: 'AEPL Hydraulic Low-Lift Drum Caddy & Pallet Dolly 300 Kg (ABL2)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 43820,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Wide-Straddle Hydraulic Drum Handling Dolly / Spill-Pallet Lifter Rated 300 Kg SWL\n' +
      '• Straddle Leg Clearance: 1070 mm Inner / 1240 mm Outer for Direct Spill-Containment Pallets\n' +
      '• Hydraulic Lift Height: 280 mm (Closed Frame 840 mm) with Mechanical Safety Locking\n' +
      '• Heavy-Duty Parrot-Beak Rim Clamp Picking Up Drums From Pallet Corners\n' +
      '• Nylon Wheels (Ø200 x 50 mm Front + Ø150 x 50 mm Swivel Rear Castors)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0065',
      modelNumber: 'ABL2',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '300 Kg (210L Steel / Plastic Drums)',
      liftHeight: '280 mm Hydraulic Lift (Spill-Pallet Clearance)',
      dimensions: '1070 mm Inner / 1240 mm Outer Straddle Width',
      powerSupply: 'Manual Hydraulic Pump + Mechanical Lock',
      keyHighlights: '1070mm Wide Straddle for Containment Pallets, 280mm Lift',
      searchAliases: 'abl2 aepl-e-0065 drum handling dolly shifter 300kg spill pallet',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ABL2 (AEPL-E-0065)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '300 Kg | 280 mm Hydraulic Lift' },
        { category: 'B. CHASSIS & WHEELS', parameter: 'Straddle & Wheels', value: '1070/1240 mm Legs | Ø200/Ø150 mm Nylon Wheels' }
      ]
    }
  },
  {
    itemCode: 'ADG2',
    name: 'AEPL Forklift & Stacker Double-Beak Drum Grab Attachment 600 Kg (ADG2)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 66600,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Slip-On Fork-Mounted Mechanical Drum Grab Attachment Rated 600 Kg (Dual/Heavy Drums)\n' +
      '• Mounts Rapidly Onto Forklift Trucks or Counterbalance Stackers via Wing-Nut Locking Screws\n' +
      '• Automatic Hardened Plated Parrot-Beak Clamp Engages & Releases Drum Without Operator Leaving Seat\n' +
      '• Handles 210 Litre Drums (Ø570–590 mm, 900 mm Height) Safely Over Racks & Trucks\n' +
      '• Yellow Powder-Coated Heavy Frame with Electro-Plated Beak Assembly',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0068',
      modelNumber: 'ADG2',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '600 Kg (Double/Heavy Drum Handling)',
      liftHeight: 'Operates at Full Host Forklift Lift Height',
      dimensions: 'Slip-On Fork Pockets for 210L Drums (Ø570-590 mm)',
      powerSupply: 'Mechanical Auto-Grip Forklift Attachment',
      keyHighlights: '600 Kg Forklift Drum Grab, Auto Parrot-Beak Clamping',
      searchAliases: 'adg2 aepl-e-0068 drum grab attachment forklift 600kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADG2 (AEPL-E-0068)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Fitment', value: '600 Kg | Forklift & CB Stacker Slip-On Attachment' }
      ]
    }
  },
  {
    itemCode: 'ADSCT1.4',
    name: 'AEPL Manual Hydraulic Drum Stacker-Cum-Tilter 350 Kg - 1.4m (ADSCT1.4)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 70000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Compact Manual Hydraulic Drum Stacker & 360° Geared Pouring Tilter Rated 350 Kg\n' +
      '• Drum Center Min Height: 385 mm | Max Lift Height: 1400 mm (Drum Dia 570–590 mm)\n' +
      '• Overall Narrow Width: 890 mm — Accesses Mixers, Reactors & Narrow Chemical Aisles\n' +
      '• Foot-Pedal Hydraulic Lifting + Hand-Cranked Self-Locking Worm Gearbox Tilting\n' +
      '• Ø200 mm Front & Ø82 mm Swivel Nylon Wheels with Twin Brake Castors',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0069',
      modelNumber: 'ADSCT1.4',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '350 Kg (Std 210L Drum)',
      liftHeight: '385 mm Min to 1400 mm Max Pouring Height',
      dimensions: '890 mm Overall Width | Ø570-590 mm Drum',
      powerSupply: 'Manual Foot Hydraulic Pump + Worm Gear Tilter',
      keyHighlights: 'Compact 1.4m Drum Stacker & 360° Tilter, 890mm Wide Chassis',
      searchAliases: 'adsct1.4 aepl-e-0069 drum stacker cum tilter 1.4m 350kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSCT1.4 (AEPL-E-0069)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Range', value: '350 Kg | 385 mm to 1400 mm Lift' },
        { category: 'B. TILTING & WHEELS', parameter: 'Pouring & Mobility', value: '360° Worm-Gear Hand Crank | 890 mm Width, Nylon Wheels' }
      ]
    }
  },
  {
    itemCode: 'ADSCT-E',
    name: 'AEPL Semi-Electric Powered Lift & Powered Tilt Drum Stacker 350 Kg (ADSCT-E)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 310500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Dual-Motorized Electro-Hydraulic Drum Stacker Cum Tilter Rated 350 Kg (Zero Manual Effort)\n' +
      '• Both Vertical Lifting (400–1400 mm) AND Drum Tilting (135° / 180°) Fully Motorized\n' +
      '• Precision Push-Button Control Station for Hands-Free Dosing Into Reactor Hoppers\n' +
      '• Heavy-Duty Wrap-Around Belt Saddle + Locking Ratchet Clamp (Ø570–590 mm Drums)\n' +
      '• Smooth Nylon Wheels with Foot Parking Brakes & Overload Relief Valve',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0070',
      modelNumber: 'ADSCT-E',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '350 Kg',
      liftHeight: '400 mm to 1400 mm Motorized Lift + 135° Motorized Tilt',
      dimensions: 'Ø570–590 x 900 mm Drums',
      powerSupply: 'Electro-Hydraulic Motorized Lift & Motorized Tilt',
      keyHighlights: 'Powered Lift + Powered Drum Tilt 135°, Push-Button Dosing',
      searchAliases: 'adsct-e aepl-e-0070 semi electric drum stacker tilter motorized',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ADSCT-E (AEPL-E-0070)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Motorized Functions', value: 'Motorized Lift (1400 mm) + Motorized Tilt (135°)' }
      ]
    }
  },
  {
    itemCode: 'APDCT 0.35',
    name: 'AEPL Spark-Free Pneumatic Air-Driven Drum Lifter Cum Tilter 350 Kg (APDCT 0.35)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 110000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• 100% Spark-Free Compressed-Air Pneumatic Drum Lifter & Tilter for Solvent & Paint Zones\n' +
      '• Rated Capacity: 350 Kg | Lift Range: 385 mm to 1400 mm (890 mm Chassis Width)\n' +
      '• Pneumatic Air-Over-Oil / Air-Motor Lifting with Zero Electrical Wiring in Hazardous Zones\n' +
      '• Manual Self-Locking Worm-Gearbox Drum Pouring Control + Copper/Brass Earthing Option\n' +
      '• Heavy Nylon Wheels (Ø200 mm Front + Ø82 mm Swivel Castors with Brakes)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0071',
      modelNumber: 'APDCT 0.35',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '350 Kg',
      liftHeight: '385 mm to 1400 mm Pneumatic Lift',
      dimensions: '890 mm Width | Ø570-590 mm Drums',
      powerSupply: 'Compressed Air Pneumatic (Ex-Zone Safe, Non-Electric)',
      keyHighlights: 'Zero-Spark Pneumatic Lift for Solvent/Paint Ex Zones, 1.4m',
      searchAliases: 'apdct 0.35 aepl-e-0071 pneumatic drum lifter tilter spark free',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL APDCT 0.35 (AEPL-E-0071)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Safety & Drive', value: 'Pneumatic Compressed-Air Lift | Manual Worm-Gear Tilt' }
      ]
    }
  },
  {
    itemCode: 'ASEDS 0.35/2.8',
    name: 'AEPL Flameproof (FLP) High-Lift Drum Stacker Cum Tilter 350 Kg - 2.8m (ASEDS 0.35/2.8)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 456750,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Flameproof (Ex-d IIA/IIB) High-Lift Semi-Electric Drum Stacker & Tilter Rated 350 Kg SWL\n' +
      '• High-Reach Mast: 2800 mm Lift Height for Upper Mezzanine Reactors & Racking Bays\n' +
      '• Powered by 2 HP PESO/ATEX-Grade Flameproof 415V 3-Phase AC Hydraulic Powerpack\n' +
      '• Flameproof Push-Button Control Box, FLP Limit Switches & Manual Worm-Gear Tilter\n' +
      '• Heavy-Duty Drum Clamping Belt Cradle & Antistatic / Heavy Nylon Wheel Options',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0074',
      modelNumber: 'ASEDS 0.35/2.8',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '350 Kg',
      liftHeight: '2800 mm (2.8 Meter Flameproof Mast)',
      dimensions: 'Std 210L Steel / HDPE Drum Cradle',
      powerSupply: '415V 3-Phase AC, 2 HP Flameproof (FLP Ex-d) Powerpack',
      keyHighlights: 'FLP Ex-d Chemical Zone Rated, 2.8m High Pouring, 2 HP FLP',
      searchAliases: 'aseds 0.35/2.8 aepl-e-0074 flameproof flp drum stacker tilter 2.8m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASEDS 0.35/2.8 (AEPL-E-0074)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift & Safety Rating', value: '350 Kg | 2800 mm | FLP Ex-d IIA/IIB Enclosure' },
        { category: 'B. DRIVE & ROTATION', parameter: 'Powerpack & Tilt', value: '2 HP 415V 3-Phase FLP Pack + Manual Worm-Gear Tilting' }
      ]
    }
  },
  {
    itemCode: 'AFC 1',
    name: 'AEPL Battery Counterbalanced Shop Floor Crane 1.0 Ton (AFC 1)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 250000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Counterbalanced Electro-Hydraulic Shop Floor Crane 1000 Kg — No Front Outrigger Legs\n' +
      '• Approaches Injection Moulding / CNC Bed Flush to Pick Dies Direct Over Bed Edges\n' +
      '• 12V/24V Battery Powered Hydraulic Boom Lift (500 to 2000 mm) + 2-Stage Pin-Lock Boom\n' +
      '• Integrated Floor Locks, BDI Battery Charge Meter, Horn, Overload Valve & Form-11 Test Cert\n' +
      '• Overall Chassis: 3600 x 1000 x 1950 mm with Integrated Counterweight Ballast',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0161',
      modelNumber: 'AFC 1',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '1000 Kg (1.0 Ton Counterbalanced)',
      liftHeight: '500 mm to 2000 mm Battery-Electric Boom Lift',
      dimensions: '3600 x 1000 x 1950 mm Overall Chassis',
      powerSupply: 'DC Battery Electro-Hydraulic Lift + Manual Movement',
      keyHighlights: 'Zero Front Straddle Legs, Flush CNC/Press Approach, Battery Lift',
      searchAliases: 'afc 1 aepl-e-0161 counterbalance floor crane 1 ton battery lift',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFC 1 (AEPL-E-0161)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Reach', value: '1000 Kg Counterbalanced (No Front Legs) | 500–2000 mm Lift' },
        { category: 'B. SAFETY & CERT', parameter: 'Accessories', value: 'Floor Locks, BDI, Horn, Integrated Ballast & Form-11 Test' }
      ]
    }
  },
  {
    itemCode: 'AFC 1M',
    name: 'AEPL Manual Hydraulic Shop Floor Jib Crane 1.0 Ton (AFC 1M)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 91250,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Manual Hydraulic Mobile Workshop Jib Crane Rated 1000 Kg SWL (Zero Electricity Needed)\n' +
      '• Max Hook Lift Height: 2700 mm | Extendable Telescopic Boom: 1620 + 600 mm Extension\n' +
      '• Compact Overall Size: 1800 x 1020 mm Fits Around Machine Tools & Auto Service Bays\n' +
      '• Dual-Speed Hydraulic Hand Pump with Precision Twist Lowering & Overload Bypass\n' +
      '• Forged Swivel Hook with Safety Latch + Heavy-Duty PU/Nylon Wheels with Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0161-M',
      modelNumber: 'AFC 1M',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: 'Up to 2700 mm Hook Height',
      dimensions: '1800 x 1020 mm | Boom 1620 + 600 mm Ext',
      powerSupply: 'Manual Hand Hydraulic Pump',
      keyHighlights: '1T Manual Workshop Jib Crane, 2.7m Hook Lift, 600mm Boom Extension',
      searchAliases: 'afc 1m aepl-e-0161-m manual hydraulic floor crane 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFC 1M (AEPL-E-0161-M)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Boom', value: '1000 Kg | 1620 + 600 mm Extendable Jib | 2700 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'AFC 2',
    name: 'AEPL Heavy Manual Hydraulic Shop Floor Crane 2.0 Ton (AFC 2)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 115000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Manual Hydraulic Mobile Workshop Crane Rated 2000 Kg (2.0 Ton) SWL\n' +
      '• 4-Stage Telescopic Extendable Boom Reaching Up to 2500 mm High with Pin Indexing\n' +
      '• Double-Acting Heavy Hydraulic Ram with Precision Release Valve & Forged Swivel Hook\n' +
      '• Wide-Track Steel Outrigger Legs with Swivel Heavy-Duty PU/Iron Castors & Brakes\n' +
      '• Ideal for Engine Lifting, Die Maintenance, Pump Overhaul & Heavy Flange Alignment',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0162',
      modelNumber: 'AFC 2',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '2500 mm Hook Lift Height',
      dimensions: '4-Stage Extendable Telescopic Boom',
      powerSupply: 'Manual Double-Acting Hydraulic Pump',
      keyHighlights: '2 Ton Heavy Manual Floor Crane, 4-Stage Extendable Jib',
      searchAliases: 'afc 2 aepl-e-0162 manual hydraulic floor crane 2 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFC 2 (AEPL-E-0162)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Boom', value: '2000 Kg | 4-Stage Extendable Boom | 2500 mm Hook Height' }
      ]
    }
  },
  {
    itemCode: 'VFC-2000',
    name: 'Vanjax Foldable Hydraulic Workshop Floor Crane 2.0 Ton (VFC-2000)',
    brand: 'VANJAX',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 85000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Vanjax 2000 Kg Heavy-Duty Manual Hydraulic Engine & Workshop Crane (Compact Series)\n' +
      '• Boom Length: 930 mm + 510 mm Extension | Max Lift Height: 2000 mm\n' +
      '• Compact Footprint: 1660 (L) x 1190 (W) mm with Foldable Straddle Legs for Easy Storage\n' +
      '• Heavy-Duty Hydraulic Hand Pump Ram + Swivel Forged Alloy Hook & 6 Swivel Castors\n' +
      '• Proven Vanjax Quality for Automotive Garages, Machine Shops & Maintenance Bays',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0162-VX',
      modelNumber: 'VFC-2000',
      brand: 'VANJAX',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '2000 mm Lift Height',
      dimensions: '1660 x 1190 mm | Boom 930 + 510 mm',
      powerSupply: 'Manual Hydraulic Hand Pump',
      keyHighlights: 'Vanjax Make 2T Engine Crane, Foldable Base Legs',
      searchAliases: 'vfc-2000 vfc 2000 vanjax floor crane 2 ton aepl-e-0162-vx',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'VANJAX VFC-2000 (AEPL-E-0162-VX)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Boom', value: '2000 Kg | 930 + 510 mm Ext | 2000 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'ASFC 0.5',
    name: 'AEPL Semi-Electric Battery Floor Crane 500 Kg (ASFC 0.5)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 240000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Semi-Electric Counterbalanced Shop Floor Crane Rated 500 Kg SWL (Zero Leg Obstruction)\n' +
      '• Battery-Powered Electro-Hydraulic Lifting + Manual Push/Pull Steering Handle\n' +
      '• Extended Boom: 1620 mm + 600 mm Manual Extension | Compact Width: 840 mm (L: 2700 mm)\n' +
      '• Effortless Push-Button Hoisting for Clean CNC Chuck / Die Changing Without Cranes\n' +
      '• Integrated Counterweight Box, Built-In Charger & Heavy Locking Castors',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0163-05',
      modelNumber: 'ASFC 0.5',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '500 Kg',
      liftHeight: '2200 mm Battery-Motorized Hook Lift',
      dimensions: '2700 x 840 mm | Boom 1620 + 600 mm',
      powerSupply: '12V/24V Battery Powered Lift + Manual Push',
      keyHighlights: 'Narrow 840mm Counterbalanced Floor Crane, Battery Push-Button Lift',
      searchAliases: 'asfc 0.5 aepl-e-0163-05 semi electric floor crane 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASFC 0.5 (AEPL-E-0163-05)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Boom', value: '500 Kg | 1620 + 600 mm Boom | 840 mm Narrow Width' }
      ]
    }
  },
  {
    itemCode: 'AFC - C',
    name: 'AEPL Full-Electric Self-Propelled Counterbalance Crane 2.0 Ton (AFC - C)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 1350000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Full-Electric Counterbalanced Shop Floor Crane 2000 Kg — Motorized Drive & Boom Lift\n' +
      '• Rated 2000 Kg @ 1200 mm Standard Boom (1000 Kg @ 800 mm Hydraulic Boom Extension)\n' +
      '• Max Lift Height: 3000 mm | Compact Chassis Width: 1300 mm (Zero Front Legs)\n' +
      '• Walkie / Tiller AC Drive System with Electromagnetic Brake & Proportional Boom Controls\n' +
      '• Industrial 24V/48V Traction Battery + External Smart Charger for Heavy Die Shops',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0163',
      modelNumber: 'AFC - C',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '2000 Kg @ 1200 mm Boom (1000 Kg @ +800 mm Ext)',
      liftHeight: '3000 mm Motorized Boom Lift',
      dimensions: '1300 mm Width | 1200 + 800 mm Extendable Boom',
      powerSupply: 'Full Electric Battery AC Drive & DC Electro-Hydraulic Lift',
      keyHighlights: 'Full Electric Self-Propelled 2T Counterbalance Crane, 3m Lift',
      searchAliases: 'afc - c afc-c aepl-e-0163 full electric shop floor crane 2 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFC - C (AEPL-E-0163)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Load Chart', value: '2000 Kg @ 1200 mm Boom / 1000 Kg @ 2000 mm Ext' },
        { category: 'B. DRIVE & OPERATION', parameter: 'Drive & Lift', value: 'Full Electric Motorized Drive + Motorized Lift (3000 mm)' }
      ]
    }
  },
  {
    itemCode: 'AFECFC 1',
    name: 'AEPL Full-Electric Power-Boom & Slew Counterbalance Crane 1.0 Ton (AFECFC 1)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 910000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Full-Electric Counterbalanced Floor Crane 1000 Kg (300 Kg at Full 3100 mm Extension)\n' +
      '• All-Electric 4-Function Control: AC Traction + DC Boom Lift, Telescope & Boom Rotation\n' +
      '• Boom Length: 1250 mm + 650 mm Power Extension | Height Range: 500 mm to 3100 mm\n' +
      '• Powered by 24V / 100Ah Deep-Cycle Battery with 220V 1-Phase Automatic Charger\n' +
      '• Eliminates Manual Push Effort & Precision-Positions Loads Into Narrow Machine Enclosures',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0163-CB',
      modelNumber: 'AFECFC 1',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '1000 Kg (300 Kg @ Max Height & 650 mm Boom Extension)',
      liftHeight: '500 mm to 3100 mm Powered Lift',
      dimensions: '1250 + 650 mm Powered Rotating & Extending Boom',
      powerSupply: '24V/100Ah Battery + AC Drive & Motorized DC Boom/Rotation',
      keyHighlights: 'Powered Boom Extension + Powered Boom Rotation + AC Drive',
      searchAliases: 'afecfc 1 aepl-e-0163-cb full electric counterbalance floor crane 1 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AFECFC 1 (AEPL-E-0163-CB)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Boom Specifications', value: '1250 mm + 650 mm Motorized Telescope | Motorized Slew' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Powertrain', value: 'AC Drive + 24V/100Ah Battery + 220V Charger' }
      ]
    }
  },
  {
    itemCode: 'AJC 0.125',
    name: 'AEPL Light-Duty Pillar/Column Jib Crane 125 Kg with Kito Hoist (AJC 0.125)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84263000',
    gstRate: 18.0,
    basePrice: 264375,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Precision Workstation Pillar Jib Crane Rated 125 Kg SWL for CNC & Assembly Line Tending\n' +
      '• Arm Span / Cross-Travel Reach: 3500 mm | Clear Hook Lift Height: 2000 mm\n' +
      '• Equipped with Original KITO (Japan) Electric Chain Hoist + Manual Push Cross Trolley\n' +
      '• Smooth 90°/180°/270° Manual Slewing Arm on Precision Tapered Roller Bearings\n' +
      '• MS Fabricated Pedestal Column with Chemical Anchor / Foundation Base Plate',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0164',
      modelNumber: 'AJC 0.125',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '125 Kg SWL',
      liftHeight: '2000 mm Hook Height | 3500 mm Arm Span',
      dimensions: '3500 mm Radius Jib Arm',
      powerSupply: '415V 3-Phase KITO Electric Chain Hoist + Manual Trolley/Slew',
      keyHighlights: '125 Kg Workstation Jib Crane, Genuine KITO Hoist Included',
      searchAliases: 'ajc 0.125 aepl-e-0164 jib crane 125kg kito hoist 3.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AJC 0.125 (AEPL-E-0164)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Radius', value: '125 Kg | 3500 mm Arm Radius | 2000 mm Lift' },
        { category: 'B. HOISTING UNIT', parameter: 'Hoist & Slew', value: 'KITO Electric Chain Hoist + Manual Push Trolley & Slew' }
      ]
    }
  },
  {
    itemCode: 'AJC 0.5',
    name: 'AEPL Column Mounted Slewing Jib Crane 500 Kg - 180°/270° (AJC 0.5)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84263000',
    gstRate: 18.0,
    basePrice: 350000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Free-Standing Floor Pillar Slewing Jib Crane Rated 500 Kg SWL (IS:3177 Class II / M5)\n' +
      '• Standard Boom Reach: 4000 mm (Optional 3m–5m) | Height Under Boom: 4000 mm\n' +
      '• Smooth 180° / 270° / 360° Slewing on Double Antifriction Bearings + Cable Festoon\n' +
      '• Supplied Complete with Electric Chain Hoist, Geared Cross Trolley & Wire Pendant Control\n' +
      '• Heavy Circular Base Plate with Ribbed Gussets & Anchor Bolt Template',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0164-05',
      modelNumber: 'AJC 0.5',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '500 Kg (0.5 Ton SWL)',
      liftHeight: '4000 mm Hook Height | 4000 mm Arm Span',
      dimensions: '4000 mm Radius | 270°/360° Slew',
      powerSupply: '415V 3-Phase AC Electric Chain Hoist',
      keyHighlights: '500 Kg Workstation Pillar Jib Crane, IS:3177 M5 Duty',
      searchAliases: 'ajc 0.5 aepl-e-0164-05 pillar jib crane 500kg 0.5 ton',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AJC 0.5 (AEPL-E-0164-05)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Radius', value: '500 Kg | 4000 mm Arm Radius | 4000 mm Height' }
      ]
    }
  },
  {
    itemCode: 'AJC 2',
    name: 'AEPL Heavy Industrial Slewing Jib Crane 2.0 Ton - 6m Span (AJC 2)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 750500,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Industrial Pillar Jib Crane Rated 2000 Kg (IS:807 / IS:3177 / IS:15419 M5)\n' +
      '• Wide Arm Reach: 6000 mm Span | 6000 mm Hook Lift Height (180°/270° Slewing)\n' +
      '• 3 kW Crane-Duty 4-Pole Hoist Motor (5.4 m/min, 2/1 Fall Ø11.2 mm Load Chain) + Disc Brake\n' +
      '• Motorized Cross Travel (0.37 kW, 10 m/min Speed) Controlled via Push-Button Wire Pendant\n' +
      '• High-Tensile Pillar Mast Designed for Foundry, Dispatch Yard & Heavy Fabrication Bays',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0165',
      modelNumber: 'AJC 2',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '2000 Kg (2.0 Ton SWL)',
      liftHeight: '6000 mm Lift Height | 6000 mm Boom Span',
      dimensions: '6000 mm Jib Reach | 180°/270° Rotation',
      powerSupply: '415V 3-Phase AC (3 kW Hoist + 0.37 kW CT Motor)',
      keyHighlights: '2T Heavy Jib Crane 6m Reach x 6m Lift, Motorized Hoist & CT',
      searchAliases: 'ajc 2 aepl-e-0165 heavy jib crane 2 ton 6m span 2000kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AJC 2 (AEPL-E-0165)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Duty', value: '2000 Kg | IS:3177 / IS:15419 Class II (M5)' },
        { category: 'B. HOIST & CT DRIVES', parameter: 'Motors & Speed', value: '3 kW Hoist (5.4 m/min, Ø11.2mm Chain) + 0.37 kW CT (10 m/min)' }
      ]
    }
  },
  {
    itemCode: 'ASGEOT 5',
    name: 'AEPL Single-Girder EOT Overhead Crane 5.0 Ton - 8.5m Span (ASGEOT 5)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 895000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Single Girder Electric Overhead Travelling (EOT) Crane 5000 Kg (IS:3177 Class II / M5)\n' +
      '• Cross Travel Span: 8500 mm | Long Travel: 26,400 mm | Hook Lift Height: 6000 mm\n' +
      '• 4 kW Dual-Speed Wire Rope Hoist (0.8–4 m/min, 4-Fall Ø10 mm Usha Martin Rope, DC Disc Brake)\n' +
      '• Dual-Speed Cross Travel (5–15 m/min) + VFD-Controlled Long Travel & Festooning\n' +
      '• Complete Box/ISMB Girder, Forged Wheel End-Carriages, Shrouded DSL Busbar & Pendant',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0166-5',
      modelNumber: 'ASGEOT 5',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '5000 Kg (5.0 Ton SWL)',
      liftHeight: '6000 mm Lift | 8500 mm CT Span | 26,400 mm LT',
      dimensions: '8.5m Span x 26.4m Bay Travel',
      powerSupply: '415V 3-Phase AC (4 kW Dual-Speed Hoist + VFD LT/CT)',
      keyHighlights: 'IS:3177 M5 5T SG EOT Crane, Dual-Speed 4 kW Hoist, Ø10mm Rope',
      searchAliases: 'asgeot 5 aepl-e-0166-5 single girder eot crane 5 ton 8.5m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASGEOT 5 (AEPL-E-0166-5)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Span & Travel', value: '5000 Kg | 8500 mm CT Span | 26,400 mm LT | 6000 mm Lift' },
        { category: 'B. HOISTING & DRIVES', parameter: 'Hoist & Brakes', value: '4 kW Dual-Speed Hoist (0.8-4 m/min), 4-Fall Ø10mm Usha Martin Rope' }
      ]
    }
  },
  {
    itemCode: 'ASGEOT 10',
    name: 'AEPL Heavy Single-Girder EOT Overhead Crane 10.0 Ton - 14m Span (ASGEOT 10)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1180000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Single Girder EOT Overhead Crane Rated 10,000 Kg (10.0 Ton) per IS:3177 M5\n' +
      '• Wide Bay Span (Cross Travel): 14,000 mm | Standard Lift Height: 5000 mm\n' +
      '• Heavy Fabricated Plate Box Girder + 4 kW Hoist Motor & 0.75 kW Cross Travel Trolley\n' +
      '• Dual Fail-Safe Electromagnetic Brakes, Overload Limit Switch & Over-Hoist Cutouts\n' +
      '• Supplied with Operating Push-Button Pendant (Radio Remote & LT Rail Kit Optional)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0166-10',
      modelNumber: 'ASGEOT 10',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '10,000 Kg (10.0 Ton SWL)',
      liftHeight: '5000 mm Lift Height | 14,000 mm CT Span',
      dimensions: '14m Heavy Plate Box Girder Span',
      powerSupply: '415V 3-Phase AC (4 kW Hoist + 0.75 kW CT Drive)',
      keyHighlights: '10 Ton 14m Span Plate Box-Girder EOT Crane',
      searchAliases: 'asgeot 10 aepl-e-0166-10 eot crane girder 10 ton 14m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASGEOT 10 (AEPL-E-0166-10)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Span', value: '10,000 Kg (10T) | 14,000 mm Span | 5000 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'ASGG 1',
    name: 'AEPL Single-Girder Goliath / Gantry Crane 1.0 Ton - 4m Span (ASGG 1)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 950000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Floor-Running Single Girder Goliath / Gantry Crane Rated 1000 Kg SWL (IS:3177 M5)\n' +
      '• Cross Travel Span: 4000 mm | Long Travel Runway: 6000 mm | Hook Lift: 5000 mm\n' +
      '• Dual-Speed Chain Hoist (4/1 m/min, 2-Fall Ø5 mm Chain, 0.75/0.2 kW Brima Motor, DC Brake)\n' +
      '• Motorized Cross Travel (12 m/min, Contactor Logic) + Self-Supporting Steel Portal Legs\n' +
      '• Eliminates Factory Building Column Structural Loads — Fast Installation on Shop Floor',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0167-G1',
      modelNumber: 'ASGG 1',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (1.0 Ton SWL)',
      liftHeight: '5000 mm Lift | 4000 mm Span | 6000 mm LT Track',
      dimensions: '4.0m Portal Span x 6.0m Track Length',
      powerSupply: '415V 3-Phase AC (0.75/0.2 kW Hoist + Motorized CT)',
      keyHighlights: 'Self-Supporting Floor Gantry Crane 4x6m Bay, Zero Column Load',
      searchAliases: 'asgg 1 aepl-e-0167-g1 gantry crane goliath 1 ton 4m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL ASGG 1 (AEPL-E-0167-G1)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Bay Geometry', value: '1000 Kg | 4000 mm Span x 6000 mm LT x 5000 mm Lift' },
        { category: 'B. HOIST & TRAVEL', parameter: 'Motors & Hoist', value: '0.75/0.2 kW Dual-Speed Chain Hoist (4/1 m/min) + 12 m/min CT' }
      ]
    }
  },
  {
    itemCode: 'AXYR 0.25',
    name: 'AEPL Overhead KBK / XY Rail Workstation Crane 250 Kg (AXYR 0.25)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 678000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Modular Cold-Rolled C-Track XY Overhead Workstation Crane System Rated 250 Kg SWL\n' +
      '• Wide Bay Coverage: 5700 mm Cross Travel Span x 27,000 mm Long Travel Runway\n' +
      '• Supplied with 250 Kg Electric Chain Hoist (6000 mm Lift Height) & Smooth Push Trolley\n' +
      '• Ultra-Low Rolling Friction Profile Enables Effortless Single-Hand Ergonomic Part Positioning\n' +
      '• Complete with Suspension Brackets, End-Stops, Festooning Cable & Power Collectors',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0167-XY025',
      modelNumber: 'AXYR 0.25',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '250 Kg SWL',
      liftHeight: '6000 mm Lift | 5700 mm CT Span x 27,000 mm LT',
      dimensions: '5.7m Bridge x 27m Runway',
      powerSupply: '415V 3-Phase AC (250 Kg Electric Chain Hoist)',
      keyHighlights: 'KBK-Style XY Rail Ergonomic Crane, 27m Runway Coverage',
      searchAliases: 'axyr 0.25 aepl-e-0167-xy025 xy rail crane kbk 250kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AXYR 0.25 (AEPL-E-0167-XY025)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Bay Coverage & Hoist', value: '250 Kg | 5700 mm CT x 27,000 mm LT | 6000 mm Hoist Lift' }
      ]
    }
  },
  {
    itemCode: 'AXYR 0.5',
    name: 'AEPL Overhead KBK / XY Rail Workstation Crane 500 Kg (AXYR 0.5)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 825000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Light-Track Overhead XY Rail Workstation Crane System Rated 500 Kg (0.5 Ton) SWL\n' +
      '• Workstation Envelope: 5400 mm Cross Travel x 8000 mm Long Travel x 2300 mm Lift\n' +
      '• Supplied Complete with 500 Kg Electric Chain Hoist, Festooning & Wire Pendant Control\n' +
      '• Rigid Sway-Free Articulated Trolley Suspension for High-Precision Assembly Cells\n' +
      '• Bolt-On Roof / Portal Column Mounting Kits Requiring Zero Heavy Crane Girders',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0167-XY05',
      modelNumber: 'AXYR 0.5',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '500 Kg SWL',
      liftHeight: '2300 mm Lift | 5400 mm CT x 8000 mm LT',
      dimensions: '5.4m Bridge x 8m Runway',
      powerSupply: '415V 3-Phase AC (500 Kg Electric Chain Hoist)',
      keyHighlights: '500 Kg XY Workstation Rail Crane, Precision Assembly Cell',
      searchAliases: 'axyr 0.5 aepl-e-0167-xy05 xy rail crane kbk 500kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AXYR 0.5 (AEPL-E-0167-XY05)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Bay Geometry', value: '500 Kg | 5400 mm CT x 8000 mm LT | 2300 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'AXYR 1.0',
    name: 'AEPL Overhead KBK / XY Rail Workstation Crane 1.0 Ton (AXYR 1.0)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 1095000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy Workstation Profile XY Rail Overhead Crane System Rated 1000 Kg (1.0 Ton) SWL\n' +
      '• Workstation Span: 6000 mm Cross Travel x 10,000 mm Long Travel (2200 mm Hoist Lift)\n' +
      '• Supplied with 1000 Kg Electric Chain Hoist & Dual-Girder XY Bridge Suspension\n' +
      '• Smooth Multi-Axis X-Y Manual/Motorized Tracking Across CNC & Welding Cells\n' +
      '• Complete Power Festooning Cable System, Limit Buffers & Pendant Switch',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0167-XY10',
      modelNumber: 'AXYR 1.0',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (1.0 Ton SWL)',
      liftHeight: '2200 mm Lift | 6000 mm CT x 10,000 mm LT',
      dimensions: '6.0m Bridge x 10m Runway',
      powerSupply: '415V 3-Phase AC (1000 Kg Electric Chain Hoist)',
      keyHighlights: '1 Ton Heavy KBK/XY Rail Workstation System, 6x10m Bay',
      searchAliases: 'axyr 1.0 aepl-e-0167-xy10 xy rail crane kbk 1 ton 1000kg',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AXYR 1.0 (AEPL-E-0167-XY10)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Bay Coverage', value: '1000 Kg | 6000 mm CT x 10,000 mm LT | 2200 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'AMNR 0.5',
    name: 'AEPL Monorail Overhead Track Hoist System 500 Kg - 6m Span (AMNR 0.5)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 275000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Self-Supporting Straight Monorail I-Beam Hoist System Rated 500 Kg (0.5 Ton) SWL\n' +
      '• Cross-Travel Runway: 6000 mm (200 x 100 mm ISMB) Supported on 2 MS Portal Columns\n' +
      '• Equipped with 0.75 kW Electric Chain Hoist (3000 mm Lift) & 0.25 kW Motorized Trolley\n' +
      '• Linear Push-Button Wire Pendant Controlling Both Hoisting and Motorized Cross Travel\n' +
      '• Ideal for Loading Docks, Heat-Treatment Quench Tanks & Linear Assembly Lines',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0167',
      modelNumber: 'AMNR 0.5',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '500 Kg SWL',
      liftHeight: '3000 mm Lift | 6000 mm Monorail Run',
      dimensions: '200x100 mm I-Beam x 6000 mm on 2 Columns',
      powerSupply: '415V 3-Phase AC (0.75 kW Hoist + 0.25 kW CT Motor)',
      keyHighlights: 'Self-Supporting 2-Column 6m Monorail, Motorized Hoist & CT',
      searchAliases: 'amnr 0.5 aepl-e-0167 monorail hoist 500kg 6m span',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / ERP Code', value: 'AEPL AMNR 0.5 (AEPL-E-0167)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Beam & Columns', value: '6000 mm ISMB 200x100 on 2 MS Support Columns' },
        { category: 'B. HOIST & TROLLEY', parameter: 'Motorized Drives', value: '0.75 kW Hoist (3m Lift) + 0.25 kW Electric Trolley' }
      ]
    }
  },
  {
    itemCode: 'HC3 + 100',
    name: 'Indef Hercules Electric Chain Hoist 1.0 Ton with Hook/Trolley (HC3 + 100)',
    brand: 'INDEF',
    category: 'HOISTS',
    presetKey: 'CRANE',
    hsnCode: '84251110',
    gstRate: 18.0,
    basePrice: 240000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Bajaj Indef Hercules HC3 + 100 Heavy-Duty Electric Chain Hoist Rated 1000 Kg SWL\n' +
      '• Standard 6000 mm (6m) Lift Height with Grade-80 Surface-Hardened Alloy Steel Load Chain\n' +
      '• Fail-Safe Electro-Mechanical DC Disc Brake, Slipping Clutch Overload & Upper/Lower Limits\n' +
      '• Available in Hook Suspension, Push Trolley, Geared Trolley or Motorized CT Configurations\n' +
      '• 24V Control Transformer Low-Voltage Wire Pendant & Canvas Chain Collector Bag',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0173',
      modelNumber: 'HC3 + 100',
      brand: 'INDEF',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '6000 mm Standard Chain Lift',
      dimensions: 'Modular Compact Aluminium Body',
      powerSupply: '415V 3-Phase AC (24V Safe Pendant Control)',
      keyHighlights: 'Bajaj Indef Authorized Supply, Grade-80 Chain, Slip Clutch',
      searchAliases: 'hc3 + 100 hc3+100 indef electric chain hoist 1 ton aepl-e-0173',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'INDEF HC3 + 100 (AEPL-E-0173)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Chain', value: '1000 Kg | 6000 mm Grade-80 Alloy Load Chain' }
      ]
    }
  },
  {
    itemCode: 'HC3 + 100 NL',
    name: 'Indef Electric Chain Hoist 1.0 Ton with Radio Remote & Festoon (HC3 + 100 NL)',
    brand: 'INDEF',
    category: 'HOISTS',
    presetKey: 'CRANE',
    hsnCode: '84251110',
    gstRate: 18.0,
    basePrice: 345000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Indef HC3 + 100 NL Industrial Electric Chain Hoist Package Rated 1000 Kg SWL\n' +
      '• Standard Lift Height: 6000 mm Complete with 12 Meter C-Rail Festooning Trailing Cable\n' +
      '• Equipped with Factory-Integrated Wireless Radio Remote Control (RRC) Receiver & Handset\n' +
      '• Includes Motorized Cross Travel Trolley & All Straight-Path Monorail Track Accessories\n' +
      '• Precision Brake-Motor, Limit Switches & Overload Protection Slip-Clutch',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0173-NL',
      modelNumber: 'HC3 + 100 NL',
      brand: 'INDEF',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '6000 mm Lift + 12 m Festoon Cable Track',
      dimensions: 'Motorized Trolley Package + RRC',
      powerSupply: '415V 3-Phase AC + Wireless Radio Remote (RRC)',
      keyHighlights: 'Indef 1T Hoist + Radio Remote Control (RRC) + 12m Festooning',
      searchAliases: 'hc3 + 100 nl indef rrc hoist aepl-e-0173-nl radio remote',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'INDEF HC3 + 100 NL (AEPL-E-0173-NL)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Controls & Festoon', value: 'Wireless Radio Remote (RRC) + 12 m Festooning Cable' },
        { category: 'B. HOIST RATING', parameter: 'Capacity & Lift', value: '1000 Kg | 6000 mm Lift + Straight-Path Trolley Kit' }
      ]
    }
  },
  {
    itemCode: 'F EH II',
    name: 'Indef Flameproof (FLP) Electric Chain Hoist 1.0 Ton - 7m (F EH II)',
    brand: 'INDEF',
    category: 'HOISTS',
    presetKey: 'CRANE',
    hsnCode: '84251110',
    gstRate: 18.0,
    basePrice: 325000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Indef Certified Flameproof (Ex-d IIA/IIB Hazardous Area) Electric Chain Hoist 1000 Kg\n' +
      '• Lift Height: 7000 mm (7.0 Meter) | 2-Fall Chain Configuration | 900 mm Headroom\n' +
      '• Hook Suspension Body with 1.1 kW Flameproof Hoisting Motor (4.8 m/min Speed)\n' +
      '• Explosion-Proof Cast Aluminium Control Panel, Limits & Flameproof Push-Button Pendant\n' +
      '• Purpose-Built for Paint Shop, Chemical Reactor, API Pharma & Solvent Warehouse Zones',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0173-FLP',
      modelNumber: 'F EH II',
      brand: 'INDEF',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (1.0 Ton Flameproof)',
      liftHeight: '7000 mm (7m | 2-Fall | 900 mm Headroom)',
      dimensions: 'Hook Suspension Flameproof Body',
      powerSupply: '415V 3-Phase AC, 1.1 kW FLP Motor (Ex-d)',
      keyHighlights: 'Indef Ex-d Flameproof Hoist, 7m Lift, 4.8 m/min, Hook Suspension',
      searchAliases: 'f eh ii feh ii indef flameproof flp hoist 1 ton 7m aepl-e-0173-flp',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'INDEF F EH II Flameproof (AEPL-E-0173-FLP)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1000 Kg | 7000 mm Lift | 2-Fall | 900 mm Headroom' },
        { category: 'B. MOTOR & ENCLOSURE', parameter: 'Motor & Rating', value: '1.1 kW FLP Motor (4.8 m/min) | Hazardous Zone Ex-d' }
      ]
    }
  },
  {
    itemCode: 'M1T',
    name: 'Indef Manual Spur-Gear Chain Pulley Block 1.0 Ton - 6m (M1T)',
    brand: 'INDEF',
    category: 'HOISTS',
    presetKey: 'CRANE',
    hsnCode: '84251910',
    gstRate: 18.0,
    basePrice: 28800,
    unit: 'NOS',
    stockQuantity: 10,
    reorderLevel: 3,
    description:
      '• Bajaj Indef Heavy-Duty Manual Spur-Gear Chain Pulley Block Rated 1000 Kg (1.0 Ton)\n' +
      '• Standard 6000 mm (6.0m) Load & Hand Chain Lift Height | Smooth 2-Stage Precision Gears\n' +
      '• Grade-80 High-Tensile Alloy Steel Load Chain with Weston-Style Double Pawl Brake\n' +
      '• Top & Bottom Drop-Forged Swivel Hooks with Cast-Steel Safety Latches (Tested 150% SWL)\n' +
      '• Compatible with Push-Pull or Geared I-Beam Monorail Trolleys (M-Series)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0172',
      modelNumber: 'M1T',
      brand: 'INDEF',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (1.0 Ton Manual)',
      liftHeight: '6000 mm Chain Drop',
      dimensions: 'Compact Spur-Gear Manual Block',
      powerSupply: 'Manual Hand Chain Pulling',
      keyHighlights: 'Indef M1T Chain Pulley Block, Grade-80 Chain, Weston Brake',
      searchAliases: 'm1t indef manual chain pulley block hoist 1 ton aepl-e-0172',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'INDEF M1T Chain Pulley Block (AEPL-E-0172)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1000 Kg | 6000 mm Grade-80 Chain | Weston Double Brake' }
      ]
    }
  },
  {
    itemCode: 'VXHWP5120',
    name: 'Vanjax Hydraulic Bench Workshop Press 12 Ton (VXHWP5120)',
    brand: 'VANJAX',
    category: 'AUTOMOTIVE_LIFTS',
    presetKey: 'CUSTOM',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 23500,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Vanjax 12-Ton Manual Hydraulic H-Frame Bench & Maintenance Shop Press (VXHWP5120)\n' +
      '• Rated Pressing Force: 12,000 Kg (12 Ton) | Cylinder Stroke: 175 mm\n' +
      '• Working Bed Width: 610 mm with Adjustable Pin-Indexed Cross Arbor Bed\n' +
      '• Overall Frame Height: 1260 mm | Lightweight 43 Kg Compact Industrial Footprint\n' +
      '• Ideal for Bearing Removal, Bush Fitting, Shaft Straightening & Maintenance Workshops',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0184',
      modelNumber: 'VXHWP5120',
      brand: 'VANJAX',
      presetKey: 'CUSTOM',
      loadCapacity: '12,000 Kg (12 Ton Pressing Capacity)',
      liftHeight: '175 mm Ram Stroke | Adjustable Arbor Bed',
      dimensions: '610 mm Working Width x 1260 mm Overall Height | 43 Kg',
      powerSupply: 'Manual Hydraulic Bottle/Jack Pump',
      keyHighlights: 'Vanjax 12T H-Frame Shop Press, 610mm Working Width, 175mm Stroke',
      searchAliases: 'vxhwp5120 vanjax hydraulic press 12 ton workshop aepl-e-0184',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'VANJAX VXHWP5120 Hydraulic Press (AEPL-E-0184)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Stroke', value: '12 Ton | 175 mm Ram Stroke | 610 mm Working Width' },
        { category: 'B. DIMENSIONS', parameter: 'Height & Self Weight', value: '1260 mm Overall Height | 43 Kg' }
      ]
    }
  },
  {
    itemCode: 'PRC-1950',
    name: 'Cascade Hydraulic 360° Paper Roll Clamp Attachment 1.95 Ton (PRC-1950)',
    brand: 'AEPL',
    category: 'FORKLIFTS',
    presetKey: 'CUSTOM',
    hsnCode: '84312010',
    gstRate: 18.0,
    basePrice: 650000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Genuine Cascade Hydraulic Paper Roll Clamp Attachment Rated 1950 Kg for 3T Forklifts\n' +
      '• Wide Roll Diameter Opening Range: Ø200 mm to Ø1600 mm Kraft & Tissue Reels\n' +
      '• Integrated Hydraulic Pressure Gauge & Regulator Protecting Delicate Rolls From Crushing\n' +
      '• 360° Continuous Bi-Directional Hydraulic Rotation for Horizontal-to-Vertical Stacking\n' +
      '• FEM Class-II / III Carriage Mount with Split Short Arm & Contact Pad Profiles',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0174-PRC',
      modelNumber: 'PRC-1950',
      brand: 'AEPL',
      presetKey: 'CUSTOM',
      loadCapacity: '1950 Kg (Cascade Hydraulic PRC)',
      liftHeight: 'Forklift Carriage Mounted (360° Continuous Rotation)',
      dimensions: 'Clamp Opening: Ø200 mm to Ø1600 mm Paper Rolls',
      powerSupply: 'Forklift Auxiliary Hydraulic Valves (with Pressure Regulator)',
      keyHighlights: 'Cascade 1950 Kg Paper Roll Clamp, 200-1600mm Opening, 360° Slew',
      searchAliases: 'prc-1950 cascade paper roll clamp attachment forklift aepl-e-0174-prc',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model / Make', value: 'CASCADE PRC-1950 (AEPL-E-0174-PRC)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Roll Range', value: '1950 Kg | Ø200 to Ø1600 mm Clamp Opening' },
        { category: 'B. HYDRAULIC CONTROLS', parameter: 'Protection & Rotation', value: '360° Rotation + Hydraulic Pressure Gauge & Regulator' }
      ]
    }
  }
];

