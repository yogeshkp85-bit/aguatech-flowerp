export interface SpecRow {
  id: string;
  category: string;
  parameter: string;
  value: string;
}

export interface GeneralTermsAndConditions {
  priceBasis: string;
  taxTerms: string;
  packingTerms: string;
  freightInsurance: string;
  validityDays: number;
  deliveryPeriod: string;
  paymentTerms: string;
  installationCommissioning: string;
  unloadingStorage: string;
  civilElectricalWorks: string;
  warrantyTerms: string;
  importantNote: string;
}

export const DEFAULT_GENERAL_TERMS: GeneralTermsAndConditions = {
  priceBasis: 'Ex Works (Aguatech Wagholi, Pune)',
  taxTerms: 'GST 18% Extra as applicable',
  packingTerms: '3% Extra',
  freightInsurance: 'Extra at actual - To Customer Scope',
  validityDays: 30,
  deliveryPeriod: 'Ex-Works Wagholi Pune. Dispatch within 2-3 Weeks from Confirmed PO & Advance',
  paymentTerms: '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
  installationCommissioning: 'Included by Aguatech technical team',
  unloadingStorage: 'Your Scope (Client scope at erection site)',
  civilElectricalWorks: 'Not Included (In your scope - power isolator & foundation)',
  warrantyTerms: '12 Months Comprehensive Factory Warranty against manufacturing defects',
  importantNote: 'Hydra crane, mobile crane and test weights are to be provided by buyer at site during installation.'
};

export interface FlexibleTechnicalSpecs {
  formatPreference: 'STANDARD' | 'TECHNO_COMMERCIAL';
  templateKey: string;
  productCategoryTitle: string;
  standardCode?: string;
  rows: SpecRow[];
  installationCharges: number;
  installationIncluded: boolean;
  siteScopeNotes: string;
  clientScopeList?: string[];
  generalTerms?: GeneralTermsAndConditions;
  lastDispatch?: {
    dispatchedAt: string;
    formatLabel: string;
    fromEmail: string;
    toEmail: string;
    ccEmail?: string;
    dispatchedBy?: string;
  };
  verifiedInGmail?: {
    verifiedAt: string;
    status: string;
    uid: number;
    date: string;
    formattedDate: string;
    from: string;
    to: string;
    cc?: string;
    subject: string;
    messageId?: string;
    channel?: string;
    isSentFromAguatech?: boolean;
    isDeliveredToCustomer?: boolean;
    summaryNote?: string;
    mailboxSearched?: string;
    totalMatches?: number;
  };
}

// Backward-compatibility interface for legacy code
export interface TechnicalSpecsMatrix {
  equipmentType?: string;
  capacity?: string;
  liftHeight?: string;
  crossTravelSpan?: string;
  longTravelLength?: string;
  dutyClass?: string;
  operationMode?: string;
  hoistingLift?: string;
  hoistingMedium?: string;
  noOfFalls?: string;
  hookOrFork?: string;
  hoistingSpeed?: string;
  hoistingMotor?: string;
  hoistingBrake?: string;
  ctSpan?: string;
  ctSpeed?: string;
  ctMotor?: string;
  ctBrake?: string;
  ctWheels?: string;
  ltLength?: string;
  ltSpeed?: string;
  ltMotor?: string;
  ltBrake?: string;
  ltWheels?: string;
  mainGirderOrChassis?: string;
  endCarriageOrMast?: string;
  wheelLoad?: string;
  totalWeight?: string;
  paintSpec?: string;
  powerSupply?: string;
  controlVoltage?: string;
  motorMakes?: string;
  limitSwitches?: string;
  vfdOrDrive?: string;
  installationCharges?: number;
  installationIncluded?: boolean;
  siteScopeNotes?: string;
}

export interface ProductPreset {
  key: string;
  label: string;
  icon: string;
  categoryTitle: string;
  standardCode: string;
  defaultFormat: 'STANDARD' | 'TECHNO_COMMERCIAL';
  defaultHsn: string;
  defaultRate: number;
  defaultBullets: string;
  installationCharges: number;
  installationIncluded: boolean;
  siteScopeNotes: string;
  rows: SpecRow[];
}

export const PRESET_MAP: Record<string, ProductPreset> = {
  HAND_PALLET_TRUCK: {
    key: 'HAND_PALLET_TRUCK',
    label: 'Hand Pallet Truck (AHPT)',
    icon: '🛒',
    categoryTitle: 'HAND PALLET TRUCK SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757-2',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 18500,
    defaultBullets:
      '• Heavy-Duty Reinforced Structural Channel Steel Frame (IS-2062 Grade Steel)\n' +
      '• Single-Piece Integrated Leak-Proof Cast Iron Hydraulic Pump with Chrome Plated Ram\n' +
      '• 3-Position Ergonomic Hand Lever Control (Raise, Neutral, Lower) with Foot Release\n' +
      '• Dual Ø180 mm Polyurethane Steering Wheels & Tandem Ø80 mm Load Rollers\n' +
      '• Lead-in Entry/Exit Tip Rollers for Smooth Uninterrupted Pallet Entry',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready for immediate manual operation on delivery. Operates on level industrial floor.',
    rows: [
      { id: 'hpt-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Manual Hydraulic Hand Pallet Truck (Heavy Duty)' },
      { id: 'hpt-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2500 Kg (2.5 Ton)' },
      { id: 'hpt-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 mm (Length) x 550 mm (Overall Width)' },
      { id: 'hpt-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Individual Fork Width', value: '160 mm Width x 55 mm Thickness' },
      { id: 'hpt-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lowered Fork Height', value: '85 mm (Minimum Ground Clearance)' },
      { id: 'hpt-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Raised Fork Height', value: '200 mm (Maximum Lift Height)' },
      { id: 'hpt-7', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Turning Radius', value: '1250 mm (Compact Warehousing Maneuverability)' },
      { id: 'hpt-8', category: 'B. HYDRAULIC SYSTEM', parameter: 'Hydraulic Pump', value: 'Single-Piece Integrated Leak-Proof Cast Iron Pump' },
      { id: 'hpt-9', category: 'B. HYDRAULIC SYSTEM', parameter: 'Ram Cylinder', value: 'Hard Chrome Plated High-Pressure Hydraulic Piston Ram' },
      { id: 'hpt-10', category: 'B. HYDRAULIC SYSTEM', parameter: 'Lowering Control', value: '3-Position Hand Control Lever (Raise, Neutral, Lower) with Foot Release' },
      { id: 'hpt-11', category: 'B. HYDRAULIC SYSTEM', parameter: 'Overload Protection', value: 'Built-in Pressure Relief Bypass Valve' },
      { id: 'hpt-12', category: 'C. WHEELS & CHASSIS', parameter: 'Steering Wheels', value: 'Twin Ø 180 x 50 mm High-Grade Polyurethane Wheels with Sealed Bearings' },
      { id: 'hpt-13', category: 'C. WHEELS & CHASSIS', parameter: 'Load Rollers', value: 'Tandem Ø 80 x 70 mm Polyurethane Rollers on Articulating Axle' },
      { id: 'hpt-14', category: 'C. WHEELS & CHASSIS', parameter: 'Total Self Weight', value: '78 Kg approx.' },
      { id: 'hpt-15', category: 'D. SURFACE TREATMENT', parameter: 'Surface Finish', value: 'Shot Blasted, 7-Tank Pre-treatment & High-Gloss Epoxy Powder Coat' }
    ]
  },

  ELECTRIC_PALLET_TRUCK: {
    key: 'ELECTRIC_PALLET_TRUCK',
    label: 'Electric Pallet Truck / BOPT',
    icon: '🔋',
    categoryTitle: 'ELECTRIC PALLET TRUCK (BOPT) SPECIFICATIONS',
    standardCode: 'AS PER EN 1175 / ISO 3691',
    defaultFormat: 'STANDARD',
    defaultHsn: '84271000',
    defaultRate: 135000,
    defaultBullets:
      '• Battery Operated Walkie Electric Pallet Truck (BOPT) — Motorized Traction & Lift\n' +
      '• High-Efficiency AC / Brushless Drive Motor with Programmable Speed Controller\n' +
      '• Quick-Interchangeable Lithium-Ion / Industrial Traction Battery + Smart Auto Charger\n' +
      '• Ergonomic Tiller Head with Dual Butterfly Throttles, Crawl Mode & Safety Belly Switch\n' +
      '• Regenerative Electromagnetic Fail-Safe Brake with Polyurethane Drive & Tandem Rollers',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Requires 230V 15A single-phase domestic charging point and level factory floor.',
    rows: [
      { id: 'ept-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Battery Operated Walkie Electric Pallet Truck (BOPT)' },
      { id: 'ept-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg / 2000 Kg (2.0 Ton)' },
      { id: 'ept-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 mm (Length) x 560 / 685 mm (Width)' },
      { id: 'ept-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lowered / Raised Height', value: '85 mm Lowered to 200 mm Electric Lift Height' },
      { id: 'ept-5', category: 'B. DRIVE & HYDRAULICS', parameter: 'Traction Drive Motor', value: '1.0 kW Brushless / AC Traction Motor with Turtle Crawl Mode' },
      { id: 'ept-6', category: 'B. DRIVE & HYDRAULICS', parameter: 'Hydraulic Lift Unit', value: '0.8 kW Compact Electro-Hydraulic Pump with Overload Valve' },
      { id: 'ept-7', category: 'B. DRIVE & HYDRAULICS', parameter: 'Service & Parking Brake', value: 'Electromagnetic Disc Brake with Regenerative Braking' },
      { id: 'ept-8', category: 'C. BATTERY & CONTROLS', parameter: 'Battery & Charger', value: '48V/20Ah Li-Ion (or 24V/210Ah) + Automatic External Smart Charger' },
      { id: 'ept-9', category: 'C. BATTERY & CONTROLS', parameter: 'Operator Safety', value: 'Emergency Anti-Crush Belly Switch, Horn, BDI Gauge & Key Switch' }
    ]
  },

  MANUAL_STACKER: {
    key: 'MANUAL_STACKER',
    label: 'Manual Stacker (AMS)',
    icon: '📦',
    categoryTitle: 'MANUAL HYDRAULIC STACKER SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757-1',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 44500,
    defaultBullets:
      '• Heavy-Duty Structural C-Channel Mast Fabricated from IS-2062 Grade Steel\n' +
      '• Dual Lifting Operation: Ergonomic Pumping Tiller Handle + Quick Foot Pedal Pump\n' +
      '• Adjustable Solid Forged Steel Forks for Open-Bottom Indian Standard Pallets\n' +
      '• Hard Chrome Plated Hydraulic Ram Cylinder with Burst Check Valve & Controlled Descent\n' +
      '• High-Grade Polyurethane Castor Wheels with Integrated Foot Parking Brakes',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready to use on delivery. Operates on level industrial concrete floor.',
    rows: [
      { id: 'ms-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Manual Hydraulic Pallet Stacker (Pedestrian)' },
      { id: 'ms-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 1500 Kg' },
      { id: 'ms-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Maximum Lift Height', value: '1600 mm (Single Mast) / 2500–3000 mm (Duplex)' },
      { id: 'ms-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lowered Fork Height', value: '90 mm' },
      { id: 'ms-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 mm (L) x 100 mm (W) Adjustable Span 320–740 mm' },
      { id: 'ms-6', category: 'B. HYDRAULIC SYSTEM', parameter: 'Pump Operation', value: 'Dual Operation (Ergonomic Tiller Handle Pump + Foot Pedal Pump)' },
      { id: 'ms-7', category: 'B. HYDRAULIC SYSTEM', parameter: 'Hydraulic Cylinder', value: 'Heavy Duty Solid Honed Ram with Hard Chrome Finish & Relief Valve' },
      { id: 'ms-8', category: 'C. CHASSIS & WHEELS', parameter: 'Wheels & Safety', value: 'Ø 180 mm PU Castors with Foot Parking Brakes + Wire Mesh Screen' }
    ]
  },

  SEMI_ELECTRIC_STACKER: {
    key: 'SEMI_ELECTRIC_STACKER',
    label: 'Semi-Electric Stacker (ASES)',
    icon: '🔌',
    categoryTitle: 'SEMI-ELECTRIC HYDRAULIC STACKER SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757-1',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 148000,
    defaultBullets:
      '• Semi-Electric Operation: Battery-Powered Hydraulic Lifting + Manual Push/Pull Travel\n' +
      '• 1.6 kW DC Electro-Hydraulic Powerpack with Up/Down Control Lever & Throttle Descent\n' +
      '• Built-In 12V / 120–150Ah Deep-Cycle Industrial Battery with Integrated Auto Charger\n' +
      '• Cold-Formed C-Channel Mast IS-2062 with Dual Lifting Leaf Chains & Mesh Guard\n' +
      '• Adjustable Forged Forks & Polyurethane Steering Wheels with Mechanical Foot Brake',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Requires 230V 15A single-phase point for onboard battery charger and level shop floor.',
    rows: [
      { id: 'ses-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Semi-Electric Hydraulic Stacker (Electric Lift / Manual Push)' },
      { id: 'ses-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg / 1500 Kg / 2000 Kg at 500 mm Load Center' },
      { id: 'ses-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height Options', value: '1600 mm / 2500 mm / 3000 mm / 3500 mm Duplex Mast' },
      { id: 'ses-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 mm (L) Adjustable Span 330 to 740 mm (Min Height 90 mm)' },
      { id: 'ses-5', category: 'B. HYDRAULIC LIFT SYSTEM', parameter: 'Hydraulic Powerpack', value: '1.6 kW 12V DC Electric Gear Pump Motor with Check Valve' },
      { id: 'ses-6', category: 'B. HYDRAULIC LIFT SYSTEM', parameter: 'Battery & Charger', value: '12V / 150Ah Industrial Battery with Built-In 230V Smart Charger' },
      { id: 'ses-7', category: 'C. MOVEMENT & SAFETY', parameter: 'Horizontal Travel', value: 'Ergonomic Push/Pull Handles with Heavy PU Wheels & Foot Brake' },
      { id: 'ses-8', category: 'C. MOVEMENT & SAFETY', parameter: 'Safety Features', value: 'Key Switch, Emergency Power Cut-Off, Chain Screen & Overload Valve' }
    ]
  },

  ELECTRIC_STACKER: {
    key: 'ELECTRIC_STACKER',
    label: 'Full Electric Stacker (AEFE)',
    icon: '⚡',
    categoryTitle: 'FULLY ELECTRIC STACKER SPECIFICATIONS MATRIX',
    standardCode: 'AS PER IS 3177 / EN 1726-1',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84271000',
    defaultRate: 265000,
    defaultBullets:
      '• Fully Electric Walkie/Platform Stacker: 100% Motorized Traction Drive & Electric Lift\n' +
      '• Equipped with Curtis (USA) Microprocessor Controller & High-Torque AC Traction Drive\n' +
      '• Ergonomic Tiller Handle with Dual Butterfly Controls, Crawl Speed & Safety Belly Button\n' +
      '• High Grade Ø210 mm Polyurethane Drive Wheel & Tandem Ø80 mm PU Load Rollers\n' +
      '• Built-In 24V / 210Ah Industrial Traction Battery with Automatic External Smart Charger',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Requires level concrete floor (within ±3mm) and 230V 15A single-phase point for smart battery charger.',
    rows: [
      { id: 'es-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Fully Electric Walkie / Platform Stacker (AC Drive)' },
      { id: 'es-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1200 Kg to 2000 Kg' },
      { id: 'es-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height', value: '3000 mm to 6300 mm Duplex / Triplex Mast' },
      { id: 'es-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 mm (L) x 570 / 685 mm (W) Outer Span' },
      { id: 'es-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Turning Radius', value: '1450 mm | Minimum Aisle Width: 2250 mm' },
      { id: 'es-6', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'Lifting Medium', value: 'High-Tensile Leaf Chain & Hard Chrome Hydraulic Cylinder' },
      { id: 'es-7', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'Hydraulic Motor', value: '2.2 kW DC Hydraulic Powerpack Motor, Bucher / Hydrapp' },
      { id: 'es-8', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Drive Motor', value: '1.5 kW High-Torque AC Brushless Traction Drive Motor' },
      { id: 'es-9', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Traction Brake', value: 'Electromagnetic Disc Brake with Regenerative Braking System' },
      { id: 'es-10', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Controller', value: 'Curtis / ZAPI Microprocessor Programmable AC Controller' },
      { id: 'es-11', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Traction Battery', value: '24V / 210Ah Industrial Traction Battery Pack + Smart Charger' }
    ]
  },

  REACH_TRUCK: {
    key: 'REACH_TRUCK',
    label: 'Reach Stacker / Truck (AFR)',
    icon: '🏬',
    categoryTitle: 'ELECTRIC REACH STACKER / REACH TRUCK SPECIFICATIONS',
    standardCode: 'AS PER EN 1726-1 / ISO 3691',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84271000',
    defaultRate: 685000,
    defaultBullets:
      '• Heavy-Duty Narrow Aisle Reach Stacker / Moving-Mast Reach Truck for High-Bay Racking\n' +
      '• 550 mm Scissor Pantograph / Mast Forward Reach with Fork Tilt for Closed & Open Pallets\n' +
      '• Equipped with Dual Curtis / ZAPI AC Drive & Electronic Power Steering (EPS) Motors\n' +
      '• Ergonomic Operator Platform / Seated Cabin with Proportional Valve Finger-Tip Controls\n' +
      '• High-Capacity 24V/320Ah or 48V/420Ah Side-Extraction Battery + Automatic Corner Slowdown',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Requires level warehouse floor and 3-phase / 1-phase charger point as per battery voltage.',
    rows: [
      { id: 'rt-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Electric Reach Stacker / Narrow-Aisle Reach Truck' },
      { id: 'rt-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity', value: '1500 Kg to 2000 Kg' },
      { id: 'rt-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Max Lift Height & Reach', value: '5500 mm to 11500 mm | 550 mm Forward Reach + Fork Tilt' },
      { id: 'rt-4', category: 'B. DRIVE & STEERING', parameter: 'Drive & Steering', value: 'AC Brushless Traction + Electronic Power Steering (EPS)' },
      { id: 'rt-5', category: 'C. BATTERY & SAFETY', parameter: 'Battery & Interlocks', value: '48V/420Ah Side-Extraction + Auto Corner Speed Reduction + Overhead Guard' }
    ]
  },

  ELECTRIC_FORKLIFT: {
    key: 'ELECTRIC_FORKLIFT',
    label: 'Electric Forklift (AFB)',
    icon: '🚜',
    categoryTitle: '4-WHEEL COUNTERBALANCE ELECTRIC FORKLIFT SPECIFICATIONS',
    standardCode: 'AS PER ISO 3691 / IS 6765',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84271000',
    defaultRate: 1180000,
    defaultBullets:
      '• 4-Wheel Sit-Down Counterbalanced Electric Forklift (2.0T to 5.0T Zero-Emission AC Drive)\n' +
      '• Wide-View 2-Stage / 3-Stage Container Entry Mast (3.0m to 6.0m Lift) with Tilt Cylinders\n' +
      '• 48V / 600Ah Lead-Acid or 80V Lithium-Ion Battery Pack with Curtis / ZAPI Full AC System\n' +
      '• Operator Presence System (OPS), Hydrostatic Power Steering & Oil-Cooled Wet Disc Brakes\n' +
      '• Complete Yard Safety Kit: LED Work Lamps, Reverse Buzzer, Blue Spot & Heavy Pneumatic/Solid Tires',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Buyer to provide 3-phase 415V charger connection in designated charging bay.',
    rows: [
      { id: 'fk-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: '4-Wheel Sit-Down Counterbalanced AC Electric Forklift' },
      { id: 'fk-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg / 2500 Kg / 3000 Kg at 500 mm Load Center' },
      { id: 'fk-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Standard / Optional Mast', value: '3000 mm Duplex Std (Up to 6000 mm Triplex Container Entry)' },
      { id: 'fk-4', category: 'B. DRIVE & BATTERY', parameter: 'Controller & Battery', value: 'Full AC Curtis/ZAPI + 48V/600Ah or 80V Lithium-Ion Fast Charge' }
    ]
  },

  MOBILE_SCISSOR_LIFT: {
    key: 'MOBILE_SCISSOR_LIFT',
    label: 'Mobile Scissor Table (ASP)',
    icon: '🛞',
    categoryTitle: 'MOBILE HYDRAULIC SCISSOR LIFT TABLE SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1570',
    defaultFormat: 'STANDARD',
    defaultHsn: '84289090',
    defaultRate: 58000,
    defaultBullets:
      '• Mobile Hydraulic Scissor Lift Table Trolley with Heavy IS-2062 Steel Scissor Arms\n' +
      '• Foot-Operated Leak-Proof Hydraulic Pump (or 12V DC Powerpack) with Handle Release Trigger\n' +
      '• Heavy Solid Steel / Anti-Skid Platform Deck with Ergonomic Foldable Push Handle Bar\n' +
      '• 4 High-Grade Polyurethane Wheels (2 Rigid Front + 2 Swivel Rear with Total Foot Brakes)\n' +
      '• Integrated Overload Pressure Relief Valve, Anti-Pinch Safety Gap & Chrome Piston Ram',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready for immediate mobile operation on delivery across level workshop/assembly floors.',
    rows: [
      { id: 'msl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Mobile Hydraulic Scissor Lift Table / Die Loader Trolley' },
      { id: 'msl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load Capacity', value: '500 Kg / 1000 Kg / 1500 Kg' },
      { id: 'msl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Deck Size', value: '1000 x 500 mm / 1220 x 610 mm Heavy Steel Plate' },
      { id: 'msl-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Min / Max Lift Height', value: '380 mm Lowered to 1000 / 1500 mm Raised Height' },
      { id: 'msl-5', category: 'B. HYDRAULIC PUMP & CYLINDER', parameter: 'Lifting Mechanism', value: 'Heavy-Duty Foot-Operated Hydraulic Pump (or 12V DC Electro-Hydraulic)' },
      { id: 'msl-6', category: 'B. HYDRAULIC PUMP & CYLINDER', parameter: 'Lowering Control', value: 'Stepless Handle-Mounted Lowering Trigger + Overload Relief Valve' },
      { id: 'msl-7', category: 'C. WHEELS & MOBILITY', parameter: 'Wheels & Brakes', value: '2 Front Rigid + 2 Rear Swivel Ø150 mm PU Castors with Foot Brakes' }
    ]
  },

  LOW_PROFILE_SCISSOR: {
    key: 'LOW_PROFILE_SCISSOR',
    label: 'Low-Profile Scissor (ALPSL)',
    icon: '📐',
    categoryTitle: 'LOW-PROFILE PITLESS SCISSOR LIFT SPECIFICATIONS',
    standardCode: 'AS PER EN 1570 / IS 2062',
    defaultFormat: 'STANDARD',
    defaultHsn: '84289090',
    defaultRate: 235000,
    defaultBullets:
      '• Zero-Pit Low-Profile Electric Hydraulic Scissor Lift (Closed Height Just 85–105 mm)\n' +
      '• Designed for Direct Pallet Truck Loading from Floor Level with Integrated Approach Ramp\n' +
      '• External 415V 3-Phase Compact Hydraulic Powerpack with 24V Hand / Pedestal Push-Buttons\n' +
      '• Perimeter Aluminum Anti-Pinch Safety Trip Frame Under Full Platform Underside\n' +
      '• Hose-Burst Velocity Safety Check Valve & Mechanical Service Maintenance Prop Bars',
    installationCharges: 10000,
    installationIncluded: false,
    siteScopeNotes: 'Zero civil pit required. Buyer provides 415V 3-phase power socket on level concrete bay.',
    rows: [
      { id: 'lps-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Pit-Free Ultra-Low Profile Stationary Hydraulic Scissor Lift' },
      { id: 'lps-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 2000 Kg' },
      { id: 'lps-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Closed / Raised Height', value: '85–105 mm Closed to 860 mm Raised' },
      { id: 'lps-4', category: 'B. POWERPACK & SAFETY', parameter: 'Drive & Safety', value: '415V 3-Ph External Powerpack + Perimeter Safety Trip Toe Guard' }
    ]
  },

  SCISSOR_LIFT: {
    key: 'SCISSOR_LIFT',
    label: 'Stationary Scissor Lift',
    icon: '✂️',
    categoryTitle: 'INDUSTRIAL STATIONARY SCISSOR LIFT TABLE SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1570',
    defaultFormat: 'STANDARD',
    defaultHsn: '84289090',
    defaultRate: 195000,
    defaultBullets:
      '• Heavy-Duty Solid Steel Scissor Arms with Central Hardened Pivot Shafts & Bronze Bushings\n' +
      '• Chequered Anti-Skid Mild Steel Top Platform with Reinforced ISMC Channel Base Frame\n' +
      '• Powered by 415V 3-Phase Bucher / Yukon Electro-Hydraulic Powerpack with Overload Valve\n' +
      '• Dual Solid Honed Hydraulic Cylinders with Hard Chrome Plated Rams & Hose-Burst Valve\n' +
      '• Perimeter Safety Anti-Pinch Toe Guard Frame with 24V Up/Down/Emergency Pedestal Control',
    installationCharges: 15000,
    installationIncluded: false,
    siteScopeNotes: 'Buyer site scope includes civil pit excavation as per AEPL drawing and 415V 3-phase incoming cable isolator switch.',
    rows: [
      { id: 'sl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Industrial Heavy-Duty Stationary Hydraulic Scissor Lift Table' },
      { id: 'sl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 5000 Kg Uniformly Distributed Load' },
      { id: 'sl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Raised Height', value: '1800 mm Net Lift (Custom up to 4000 mm)' },
      { id: 'sl-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Closed Height', value: '350 mm' },
      { id: 'sl-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Size (L x W)', value: '1800 mm (L) x 1200 mm (W) Anti-Skid Chequered Top' },
      { id: 'sl-6', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Hydraulic Powerpack', value: '2.2 kW / 3.0 HP 415V 3-Phase Motor + Pilot Check & Flow Control Valves' },
      { id: 'sl-7', category: 'C. SAFETY & STRUCTURE', parameter: 'Safety Features', value: 'Anti-Pinch Toe Guard + Maintenance Lock Struts + Top Limit Switch' }
    ]
  },

  AERIAL_WORK_PLATFORM: {
    key: 'AERIAL_WORK_PLATFORM',
    label: 'Aerial Platform (Dingli AWP)',
    icon: '🪜',
    categoryTitle: 'AERIAL WORK PLATFORM (AWP / MEWP) SPECIFICATIONS MATRIX',
    standardCode: 'AS PER EN 280 / ANSI A92',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84289090',
    defaultRate: 650000,
    defaultBullets:
      '• High-Altitude Aerial Work Platform (Self-Propelled Scissor / Mast / Boom Man-Lift)\n' +
      '• Drivable at Full Elevated Height via Proportional Platform Cage Joystick with Steer Switch\n' +
      '• Roll-Out Platform Extension Deck (0.9m) with Collapsible Safety Guardrails & Kick Plates\n' +
      '• Integrated Automated Pothole Protection Bars, Tilt Sensor Alarm & Overload Load Cell\n' +
      '• Non-Marking Polyurethane Tyres & Deep Cycle 24V/48V Battery Bank with Diagnostic Charger',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Includes operator handover & safety orientation at site. Operates on firm level concrete floor.',
    rows: [
      { id: 'awp-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Dingli / AEPL Aerial Work Platform (Self-Propelled / Mast / Boom)' },
      { id: 'awp-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Safe Working Load (SWL)', value: '227 Kg to 320 Kg (2 Operators + Hand Tools)' },
      { id: 'awp-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '7.8 m to 16.3 m Working Height (Extension Deck 0.9 m)' },
      { id: 'awp-4', category: 'B. CONTROLS & DRIVE', parameter: 'Operator Control', value: 'Dual Proportional Cage Joystick + Base Emergency Ground Control' },
      { id: 'awp-5', category: 'C. SAFETY & INTERLOCKS', parameter: 'Safety Protection', value: 'Auto Pothole Guards, Tilt Cut-off, Load-Sensing & Manual Descent Valve' }
    ]
  },

  CRANE: {
    key: 'CRANE',
    label: 'Jib / EOT Overhead Crane',
    icon: '🏗️',
    categoryTitle: 'EOT / JIB CRANE SPECIFICATIONS MATRIX',
    standardCode: 'AS PER IS 3177 / 807',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84261100',
    defaultRate: 385000,
    defaultBullets:
      '• Design & Fabrication Conforming to IS:3177 / IS:807 Class-II / M5 Duty Standard\n' +
      '• Main Girder / Boom Fabricated from High-Grade IS-2062 Structural Steel I-Beam/Box\n' +
      '• Equipped with Heavy-Duty Electric Wire Rope / Chain Hoist with Dual Speed Motor\n' +
      '• Fail-Safe DC Electromagnetic Disc Brakes on Hoisting, Cross Travel & Long Travel/Slew\n' +
      '• Complete 415V 3-Phase Electrical Control Panel with Variable Frequency Drive (VFD)',
    installationCharges: 60000,
    installationIncluded: false,
    siteScopeNotes: 'Hydra crane, mobile crane, gantry rails/column foundation & test weights are to be provided by buyer at site during installation.',
    rows: [
      { id: 'cr-1', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Type', value: 'Single Girder EOT Crane / Pillar Mounted Jib Crane' },
      { id: 'cr-2', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Capacity', value: '1000 Kg to 10,000 Kg (Rated Safe Working Load)' },
      { id: 'cr-3', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Lift Height', value: '5000 mm / As per customized site requirement' },
      { id: 'cr-4', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Cross Travel (Span)', value: '4000 mm to 15000 mm' },
      { id: 'cr-5', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Class of Duty', value: 'Class – II / M5 as per IS 3177 / 807 standard' },
      { id: 'cr-6', category: 'B. HOISTING SYSTEM', parameter: 'Hoist Drive & Hook', value: 'Dual Speed Motor with Fail-Safe DC Disc Brake & IS-3815 Forged Hook' },
      { id: 'cr-7', category: 'C. ELECTRICAL & CONTROL GEAR', parameter: 'Power & VFD', value: '3 Ph 415V 50Hz | Yaskawa/Schneider VFD + Gio Venzana Limit Switches' }
    ]
  },

  GOODS_LIFT: {
    key: 'GOODS_LIFT',
    label: 'Industrial Goods Lift / VRC',
    icon: '🏢',
    categoryTitle: 'INDUSTRIAL GOODS LIFT SPECIFICATIONS MATRIX',
    standardCode: 'AS PER IS 14665 / IS 2062',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84281019',
    defaultRate: 385000,
    defaultBullets:
      '• Heavy Structural ISMC-150 Guide Mast Tower with Self-Supporting Base Frame\n' +
      '• Fully Enclosed MS Mesh Cage Cabin with Heavy Collapsible / Swing Landing Gates\n' +
      '• Dual Wire Ropes / High-Tensile Leaf Chains (6:1 Safety) with Anti-Drop Safety Arrestor\n' +
      '• Electro-Mechanical Landing Door Interlocks Preventing Lift Travel While Gate Open\n' +
      '• Floor-Level Call/Send Push Button Stations with Emergency Manual Descent Bypass',
    installationCharges: 45000,
    installationIncluded: false,
    siteScopeNotes: 'Civil masonry/steel shaft enclosure, floor slab openings and 415V 3-phase incoming isolator in buyer scope.',
    rows: [
      { id: 'gl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Electro-Hydraulic Industrial Goods Lift / VRC (Floor-to-Floor)' },
      { id: 'gl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '500 Kg to 3000 Kg' },
      { id: 'gl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Floor-to-Floor Travel', value: '4500 mm to 12000 mm (G+1 / G+2 / G+3 Floors)' },
      { id: 'gl-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Cage Internal Size (W x D x H)', value: '1500 mm x 1500 mm x 2000 mm' },
      { id: 'gl-5', category: 'B. HYDRAULIC / TRACTION DRIVE', parameter: 'Powerpack & Medium', value: '415V 3-Phase Hydraulic Pack + Dual Leaf Chains / Wire Ropes' },
      { id: 'gl-6', category: 'C. SAFETY & INTERLOCKS', parameter: 'Safety Features', value: 'Door Interlocks, Anti-Drop Arrestor, Velocity Fuse & Limit Switches' }
    ]
  },

  FLOOR_CRANE: {
    key: 'FLOOR_CRANE',
    label: 'Hydraulic Floor Crane (AFCR)',
    icon: '🏗️',
    categoryTitle: 'HYDRAULIC MOBILE FLOOR CRANE SPECIFICATIONS',
    standardCode: 'AS PER IS 3815 / IS 2062',
    defaultFormat: 'STANDARD',
    defaultHsn: '84261900',
    defaultRate: 85000,
    defaultBullets:
      '• Heavy-Duty Counterbalanced Mobile Hydraulic Workshop Floor Crane (No Front Legs)\n' +
      '• 3/4-Position Extendable Telescopic Boom Jib with High-Tensile Locking Pins\n' +
      '• Forged Swivel Shank Alloy Hook IS-3815 with Spring-Loaded Safety Latch\n' +
      '• Double-Acting Quick-Lift Hydraulic Hand Pump (Optional 24V DC Electric Lift)\n' +
      '• 360° Rear Swivel Polyurethane Castors with Foot Brakes & Counterweight Ballast Box',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready to use on delivery. No civil foundation, electrical installation or rail mounting required.',
    rows: [
      { id: 'fc-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Hydraulic Mobile Counterbalanced Floor Crane' },
      { id: 'fc-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 2000 Kg' },
      { id: 'fc-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Max Hook Height & Reach', value: 'Up to 2500 mm Height | 4-Stage Telescopic Jib' },
      { id: 'fc-4', category: 'B. HYDRAULICS & WHEELS', parameter: 'Pump & Mobility', value: 'Double-Acting Quick-Lift Hydraulic Pump + PU Swivel Braking Wheels' }
    ]
  },

  DOCK_LEVELER: {
    key: 'DOCK_LEVELER',
    label: 'Hydraulic Dock Leveler (ADL)',
    icon: '🚪',
    categoryTitle: 'HYDRAULIC DOCK LEVELER SPECIFICATIONS',
    standardCode: 'AS PER EN 1398 / IS 2062',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84289090',
    defaultRate: 245000,
    defaultBullets:
      '• Heavy-Duty Pit-Mounted Electro-Hydraulic Dock Leveler with 400 mm Hinged Lip\n' +
      '• High-Tensile Anti-Skid Chequered Top Deck Plate (IS-2062) with L-Beam Underframe\n' +
      '• Single Push-Button Control Panel with Floating Auto-Level Tracking During Loading\n' +
      '• Emergency Hydraulic Velocity Fuse Stopping Platform Instantly Upon Truck Departure\n' +
      '• Sliding Full-Range Yellow Toe Guards & Pair of Heavy Molded Rubber Dock Bumpers',
    installationCharges: 25000,
    installationIncluded: false,
    siteScopeNotes: 'Civil dock pit excavation as per AEPL drawing and 415V 3-phase power point in buyer scope.',
    rows: [
      { id: 'dl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Electro-Hydraulic Pit-Mounted Dock Leveler with Hinged Lip' },
      { id: 'dl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Dynamic Capacity', value: '10,000 Kg (10 Ton Dynamic / 15 Ton Static)' },
      { id: 'dl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions', value: '2500 x 2000 mm / 2700 x 2100 mm + 400 mm Steel Lip' },
      { id: 'dl-4', category: 'B. SAFETY & HYDRAULICS', parameter: 'Safety & Power', value: '1.5 kW 415V Powerpack + Velocity Fuse + Side Toe Guards + Bumpers' }
    ]
  },

  DRUM_HANDLER: {
    key: 'DRUM_HANDLER',
    label: 'Drum Lifter & Tilter (ADSCT)',
    icon: '🛢️',
    categoryTitle: 'HYDRAULIC DRUM LIFTER & 360° TILTER SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 82000,
    defaultBullets:
      '• Multi-Functional Hydraulic Drum Clamping, Lifting & 360° Controlled Tilting/Pouring\n' +
      '• Compatible with Standard 210 Litre MS Steel, HDPE Plastic & Fiber Drums\n' +
      '• Heavy-Duty Self-Locking Worm Gearbox with Hand Wheel / Chain for Safe Pouring\n' +
      '• Foot-Operated / Hand-Lever Hydraulic Pump with Quick Clamp Eagle-Beak/Belt Lock\n' +
      '• Polyurethane Wheels with Dual Foot Parking Locks & Chemical-Resistant Epoxy Finish',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready to operate on delivery. Operates on level industrial floor.',
    rows: [
      { id: 'dh-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Hydraulic Mobile Drum Stacker, Clamper & 360° Tilter' },
      { id: 'dh-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '350 Kg (Standard 210L Drum)' },
      { id: 'dh-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift & Pouring Mechanism', value: '1600–2200 mm Lift Height | 360° Worm-Gear Hand Wheel Tilt' }
    ]
  },

  CUSTOM: {
    key: 'CUSTOM',
    label: 'Custom Machine / SPM',
    icon: '🛠️',
    categoryTitle: 'CUSTOM ENGINEERING SPECIFICATIONS MATRIX',
    standardCode: 'CUSTOM ENGINEERING SPECIFICATION',
    defaultFormat: 'STANDARD',
    defaultHsn: '84289090',
    defaultRate: 150000,
    defaultBullets:
      '• Custom-Engineered Solution Fabricated to Client Application & Site Requirements\n' +
      '• Heavy-Duty IS-2062 Structural Steel Construction with Industrial Epoxy Coat\n' +
      '• Equipped with Standard Hydraulic / Electrical Safety Interlocks & Overload Valves\n' +
      '• 125% Proof Load Tested & Inspected at Aguatech Wagholi Plant Prior to Dispatch',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Site scope and utilities as per approved general arrangement drawing.',
    rows: [
      { id: 'c-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Name / Model', value: 'Custom Engineered Material Handling System' },
      { id: 'c-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: 'As per Customer Specification' },
      { id: 'c-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Structural & Safety', value: 'IS-2062 Mild Steel | Overload Valve & Emergency Stop' }
    ]
  }
};

// Aliases for legacy code
export const STACKER_PRESET = PRESET_MAP.ELECTRIC_STACKER;
export const CRANE_PRESET = PRESET_MAP.CRANE;
export const SCISSOR_LIFT_PRESET = PRESET_MAP.SCISSOR_LIFT;
export const GOODS_LIFT_PRESET = PRESET_MAP.GOODS_LIFT;
export const FLOOR_CRANE_PRESET = PRESET_MAP.FLOOR_CRANE;

function clonePreset(preset: ProductPreset): ProductPreset {
  return {
    ...preset,
    rows: preset.rows.map(r => ({ ...r }))
  };
}

/**
 * Accurately detects the exact product category & specifications from description + optional model code.
 * Resolves common misspellings ("siccor"), partner series (Stakon ASEP/SE/FE, Dingli S1212AC+/JCPT/AMWP/BA16CE),
 * and strictly distinguishes Electric BOPT vs Manual HPT and Semi-Electric vs Full-Electric Stacker!
 */
export function detectPresetForProduct(productName: string, itemCode?: string): ProductPreset {
  const code = (itemCode || '').toLowerCase().trim();
  const normalizedName = (productName || '')
    .toLowerCase()
    .replace(/\bsiccor\b/g, 'scissor')
    .replace(/\bscicor\b/g, 'scissor')
    .replace(/\bleveller\b/g, 'leveler')
    .replace(/\belectrical\b/g, 'electric')
    .trim();
  const text = `${code} ${normalizedName}`.trim();

  // ------------------------------------------------------------------
  // STEP 1: CANONICAL MODEL CODE PREFIX / EXACT DETECTION
  // ------------------------------------------------------------------
  if (/\b(adl[-\s]*\d+|adrm[-\s]*\d+|ag-dck|amhdr[\w-]*|afr-?2t)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.DOCK_LEVELER);
  }

  if (
    /(?:^|[^a-z0-9])(jcpt[\d.\-a-z]*|amwp[\d.\-a-z]*|s0808|s1012|s1212ac\+?|s1412ac\+?|ba16ce|ba20ert|alt[-\s\d./a-z]*|aepl-ahl-\d+|ag-sclft-12|asl\s*0\.5\s*m\b|alx\b|aspsl\b|atawp[\w-]*|gtwy[\d.]*|asop\b|zdyt[\w.-]*|fsep[\w.-]*|nl0\d+|ws0\d+|(125|200|250|300)\/(8000|10000|12000|14000|16000)-(ac|dc))(?:$|[^a-z0-9])/i.test(
      text
    )
  ) {
    return clonePreset(PRESET_MAP.AERIAL_WORK_PLATFORM);
  }

  if (/\b(asep|acep|fept|ept[-\s]*\d+\w*|acse|aept-tow|aept-\d+\w*|bopt|ag-bopt|tt-\d[\d.]*|att\s*-?\s*\d[\d\w-]*|abopt|afpt|abpt)\b/i.test(text)) {
    const preset = clonePreset(PRESET_MAP.ELECTRIC_PALLET_TRUCK);
    if (text.includes('1.5') || text.includes('1500') || text.includes('acse')) {
      preset.defaultRate = text.includes('acse') ? 88000 : 118000;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '1500 Kg (1.5 Ton)' } : r);
    } else if (text.includes('3.0') || text.includes('3000')) {
      preset.defaultRate = 465000;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '3000 Kg (3.0 Ton)' } : r);
    }
    return preset;
  }

  if (/\b(ahpt|arpt|ahl\s*[\d.]|stakon\s*hpt|hpt\s*3000|ag-hpt|awhpt|arthpt|aprt|abohl|aft-1\.5|aapt)\b/i.test(text)) {
    const preset = clonePreset(PRESET_MAP.HAND_PALLET_TRUCK);
    if (text.includes('5.0') || text.includes('5 ton') || text.includes('5000')) {
      preset.defaultRate = 56000;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '5000 Kg (5.0 Ton Heavy Duty)' } : r);
    } else if (text.includes('3.0') || text.includes('3 ton') || text.includes('3000')) {
      preset.defaultRate = 22500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '3000 Kg (3.0 Ton)' } : r);
    } else if (text.includes('2.5') || text.includes('2500')) {
      preset.defaultRate = 18500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '2500 Kg (2.5 Ton)' } : r);
    } else if (text.includes('2.0') || text.includes('2000') || text.includes('2 ton')) {
      preset.defaultRate = 16500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '2000 Kg (2.0 Ton)' } : r);
    }
    return preset;
  }

  if (/\b(ases\b|se-\d[\d\w-]*|se\d{4}|ag-smstk)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.SEMI_ELECTRIC_STACKER);
  }

  if (/\b(ams\s*[\d.]|ag-mnstk)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.MANUAL_STACKER);
  }

  if (/\b(aers|afr(?:\s|\d)[\d.-]*|ag-rch|re-\d+|cb-\d+|cpd20r|atbh)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.REACH_TRUCK);
  }

  if (/\b(afb[\s\d.]|af\s*30[ed]?|cpd\d[\w-]*)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.ELECTRIC_FORKLIFT);
  }

  if (/\b(aefe|afes\w*|fe-\d[\d\w]*|fe\d{4}|we-\d+|ag-elstk)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.ELECTRIC_STACKER);
  }

  if (/\b(alpsl[\d.\s\w]*|etl1002)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.LOW_PROFILE_SCISSOR);
  }

  if (/\b(adsct[\w.-]*|abl\d+|adg2|apdct|aseds)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.DRUM_HANDLER);
  }

  if (/\b(asps\d[\w-]*|asp[-\s]*\d+|adsp\w*|adsps\d*|adg00\d+|asf-\d+|abodl)\b/i.test(text)) {
    const preset = clonePreset(PRESET_MAP.MOBILE_SCISSOR_LIFT);
    if (text.includes('1500')) preset.defaultRate = 74000;
    else if (text.includes('1000')) preset.defaultRate = 49500;
    else if (text.includes('800')) preset.defaultRate = 54500;
    else if (text.includes('500')) preset.defaultRate = 42000;
    else if (text.includes('350')) preset.defaultRate = 64000;
    else if (text.includes('150')) preset.defaultRate = 28500;
    return preset;
  }

  if (/\b(ag-sclft-2t|ag-hcwl-\d+|amsl\b|asl\b|ahsl-\d+)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.SCISSOR_LIFT);
  }

  if (/\b(aglsm|agldm|aglsl|agldw|ag-gdlft|agl\b|aegl\b|apl\b|avrc\b|adwl\b|atl\s*0\.5\s*fm|amtl\b)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.GOODS_LIFT);
  }

  if (/\b(afcr[\w-]*|afc\b|vfc-\d+|asfc\b|afecfc)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.FLOOR_CRANE);
  }

  if (/\b(ajc[-\s]*[\d.]+|aeot-\d+|asgeot|asgg|axyr|amnr|hc3\s*\+|f\s*eh\s*ii|m1t)\b/i.test(text)) {
    return clonePreset(PRESET_MAP.CRANE);
  }

  // ------------------------------------------------------------------
  // STEP 2: STRICT SPECIFICITY PHRASE MATCHING
  // ------------------------------------------------------------------
  // 2A. Electric / Battery Pallet Truck (MUST run before Manual Hand Pallet Truck!)
  if (
    text.includes('electric pallet') ||
    text.includes('battery pallet') ||
    text.includes('battery operated pallet') ||
    text.includes('bopt') ||
    text.includes('semi electric pallet') ||
    text.includes('semi-electric pallet') ||
    text.includes('powered pallet truck') ||
    text.includes('tow truck') ||
    text.includes('tugger')
  ) {
    return clonePreset(PRESET_MAP.ELECTRIC_PALLET_TRUCK);
  }

  // 2B. Hand Pallet Truck / Manual Pallet Truck
  if (
    text.includes('hand pallet') ||
    text.includes('manual pallet') ||
    text.includes('pallet truck') ||
    text.includes('reel carrier') ||
    text.includes('hpt') ||
    (text.includes('pallet') && !text.includes('stacker') && !text.includes('scissor'))
  ) {
    const preset = clonePreset(PRESET_MAP.HAND_PALLET_TRUCK);
    if (text.includes('2 ton') || text.includes('2000 kg') || text.includes('2.0 ton') || text.includes('2t')) {
      preset.defaultRate = 16500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '2000 Kg (2.0 Ton)' } : r);
    } else if (text.includes('2.5 ton') || text.includes('2500 kg') || text.includes('2.5t')) {
      preset.defaultRate = 18500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '2500 Kg (2.5 Ton)' } : r);
    } else if (text.includes('3 ton') || text.includes('3000 kg') || text.includes('3.0 ton')) {
      preset.defaultRate = 22500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '3000 Kg (3.0 Ton)' } : r);
    } else if (text.includes('5 ton') || text.includes('5000 kg') || text.includes('5.0 ton')) {
      preset.defaultRate = 56000;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '5000 Kg (5.0 Ton Heavy Duty)' } : r);
    }
    return preset;
  }

  // 2C. Stackers & Reach Trucks & Forklifts (Semi-Electric -> Manual -> Reach -> Forklift -> Full Electric)
  if (
    text.includes('semi electric stacker') ||
    text.includes('semi-electric stacker') ||
    text.includes('semi stacker')
  ) {
    return clonePreset(PRESET_MAP.SEMI_ELECTRIC_STACKER);
  }

  if (
    text.includes('manual stacker') ||
    text.includes('hand stacker') ||
    (text.includes('hydraulic stacker') && !text.includes('electric') && !text.includes('semi'))
  ) {
    return clonePreset(PRESET_MAP.MANUAL_STACKER);
  }

  if (text.includes('reach truck') || text.includes('reach stacker') || text.includes('pantograph')) {
    return clonePreset(PRESET_MAP.REACH_TRUCK);
  }

  if (text.includes('forklift')) {
    return clonePreset(PRESET_MAP.ELECTRIC_FORKLIFT);
  }

  if (
    text.includes('electric stacker') ||
    text.includes('battery stacker') ||
    text.includes('walkie stacker') ||
    text.includes('stacker')
  ) {
    const preset = clonePreset(PRESET_MAP.ELECTRIC_STACKER);
    if (text.includes('500 kg') || text.includes('500kg')) {
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '500 Kg (Rated Safe Working Load)' } : r);
    }
    return preset;
  }

  // 2D. Drum Handler
  if (text.includes('drum') || text.includes('barrel')) {
    return clonePreset(PRESET_MAP.DRUM_HANDLER);
  }

  // 2E. Dock Leveler / Container Yard Ramp
  if (text.includes('dock leveler') || text.includes('dock ramp') || text.includes('yard ramp') || text.includes('dock')) {
    return clonePreset(PRESET_MAP.DOCK_LEVELER);
  }

  // 2F. Goods Lift / VRC / Dumbwaiter (before generic lift)
  if (text.includes('goods lift') || text.includes('cage hoist') || text.includes('dumbwaiter') || text.includes('dumb waiter') || text.includes('vrc') || text.includes('mezzanine lift')) {
    return clonePreset(PRESET_MAP.GOODS_LIFT);
  }

  // 2G. Aerial Work Platform (Dingli Self-Propelled / Boom / Vertical Mast / Telescopic Ladder)
  if (
    text.includes('aerial') ||
    text.includes('awp') ||
    text.includes('mewp') ||
    text.includes('boom lift') ||
    text.includes('mast lift') ||
    text.includes('manlift') ||
    text.includes('man lift') ||
    text.includes('self propelled') ||
    text.includes('self-propelled') ||
    text.includes('dingli') ||
    text.includes('telescopic ladder') ||
    /\b(8m|10m|12m|14m|16m|18m)\b/.test(text)
  ) {
    return clonePreset(PRESET_MAP.AERIAL_WORK_PLATFORM);
  }

  // 2H. Scissor Lift Tables (Low-Profile vs Mobile Trolley vs Stationary Pit)
  if (text.includes('low profile') || text.includes('low-profile') || text.includes('pitless') || text.includes('pit-free')) {
    return clonePreset(PRESET_MAP.LOW_PROFILE_SCISSOR);
  }

  if (
    (text.includes('scissor') || text.includes('lift table') || text.includes('table lift') || text.includes('die loader')) &&
    (text.includes('mobile') || text.includes('trolley') || text.includes('foot') || text.includes('150') || text.includes('350') || text.includes('500') || text.includes('800')) &&
    !text.includes('pit') &&
    !text.includes('stationary')
  ) {
    return clonePreset(PRESET_MAP.MOBILE_SCISSOR_LIFT);
  }

  if (text.includes('scissor') || text.includes('lift table') || text.includes('car wash') || text.includes('washing lift')) {
    return clonePreset(PRESET_MAP.SCISSOR_LIFT);
  }

  // 2I. Mobile Floor Crane vs EOT / Jib Crane
  if (text.includes('floor crane') || text.includes('mobile crane') || text.includes('workshop crane') || text.includes('cantilever crane')) {
    return clonePreset(PRESET_MAP.FLOOR_CRANE);
  }

  if (text.includes('crane') || text.includes('gantry') || text.includes('eot') || text.includes('jib') || text.includes('hoist') || text.includes('girder')) {
    return clonePreset(PRESET_MAP.CRANE);
  }

  if (text.includes('pallet')) {
    return clonePreset(PRESET_MAP.HAND_PALLET_TRUCK);
  }

  return clonePreset(PRESET_MAP.CUSTOM);
}

/**
 * Normalizes any saved specifications JSON into a clean FlexibleTechnicalSpecs object.
 * Handles both the new dynamic format and legacy crane-matrix formats.
 */
export function normalizeFlexibleSpecs(specificationsNotes?: string, productName?: string, itemCode?: string): FlexibleTechnicalSpecs {
  const fallbackPreset = detectPresetForProduct(productName || '', itemCode);

  const sanitizePacking = (val?: string) => {
    if (!val || val.includes('Nil') || val.includes('Included')) return '3% Extra';
    return val;
  };

  const resolveGeneralTerms = (rawTerms?: any): GeneralTermsAndConditions => {
    return {
      priceBasis: rawTerms?.priceBasis || DEFAULT_GENERAL_TERMS.priceBasis,
      taxTerms: rawTerms?.taxTerms || DEFAULT_GENERAL_TERMS.taxTerms,
      packingTerms: sanitizePacking(rawTerms?.packingTerms),
      freightInsurance: rawTerms?.freightInsurance || DEFAULT_GENERAL_TERMS.freightInsurance,
      validityDays: Number(rawTerms?.validityDays) || DEFAULT_GENERAL_TERMS.validityDays,
      deliveryPeriod: rawTerms?.deliveryPeriod || DEFAULT_GENERAL_TERMS.deliveryPeriod,
      paymentTerms: rawTerms?.paymentTerms || DEFAULT_GENERAL_TERMS.paymentTerms,
      installationCommissioning: rawTerms?.installationCommissioning || DEFAULT_GENERAL_TERMS.installationCommissioning,
      unloadingStorage: rawTerms?.unloadingStorage || DEFAULT_GENERAL_TERMS.unloadingStorage,
      civilElectricalWorks: rawTerms?.civilElectricalWorks || DEFAULT_GENERAL_TERMS.civilElectricalWorks,
      warrantyTerms: rawTerms?.warrantyTerms || DEFAULT_GENERAL_TERMS.warrantyTerms,
      importantNote: rawTerms?.importantNote || DEFAULT_GENERAL_TERMS.importantNote
    };
  };

  if (!specificationsNotes || specificationsNotes.trim() === '') {
    return {
      formatPreference: fallbackPreset.defaultFormat,
      templateKey: fallbackPreset.key,
      productCategoryTitle: fallbackPreset.categoryTitle,
      standardCode: fallbackPreset.standardCode,
      rows: fallbackPreset.rows,
      installationCharges: fallbackPreset.installationCharges,
      installationIncluded: fallbackPreset.installationIncluded,
      siteScopeNotes: fallbackPreset.siteScopeNotes,
      generalTerms: { ...DEFAULT_GENERAL_TERMS }
    };
  }

  try {
    const parsed = JSON.parse(specificationsNotes);

    if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
      return {
        formatPreference: parsed.formatPreference || fallbackPreset.defaultFormat,
        templateKey: parsed.templateKey || fallbackPreset.key,
        productCategoryTitle: parsed.productCategoryTitle || fallbackPreset.categoryTitle,
        standardCode: parsed.standardCode || fallbackPreset.standardCode,
        rows: parsed.rows,
        installationCharges: parsed.installationCharges ?? fallbackPreset.installationCharges,
        installationIncluded: parsed.installationIncluded ?? fallbackPreset.installationIncluded,
        siteScopeNotes: parsed.siteScopeNotes || fallbackPreset.siteScopeNotes,
        clientScopeList: parsed.clientScopeList,
        generalTerms: resolveGeneralTerms(parsed.generalTerms),
        lastDispatch: parsed.lastDispatch,
        verifiedInGmail: parsed.verifiedInGmail
      };
    }

    if (parsed && typeof parsed === 'object') {
      const rows: SpecRow[] = [];
      const addRow = (cat: string, param: string, val?: any) => {
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          rows.push({
            id: `legacy-${rows.length + 1}`,
            category: cat,
            parameter: param,
            value: String(val)
          });
        }
      };

      addRow('A. EQUIPMENT OVERVIEW', 'Type', parsed.equipmentType);
      addRow('A. EQUIPMENT OVERVIEW', 'Capacity', parsed.capacity);
      addRow('A. EQUIPMENT OVERVIEW', 'Lift Height', parsed.liftHeight);
      addRow('A. EQUIPMENT OVERVIEW', 'Cross Travel (Span)', parsed.crossTravelSpan);
      addRow('A. EQUIPMENT OVERVIEW', 'Long Travel', parsed.longTravelLength);
      addRow('A. EQUIPMENT OVERVIEW', 'Class of Duty', parsed.dutyClass);
      addRow('A. EQUIPMENT OVERVIEW', 'Operation', parsed.operationMode);
      addRow('B. HOISTING SYSTEM', 'Lift height', parsed.hoistingLift);
      addRow('B. HOISTING SYSTEM', 'Chain / Wire Dia', parsed.hoistingMedium);
      addRow('B. HOISTING SYSTEM', 'No of Fall', parsed.noOfFalls);
      addRow('B. HOISTING SYSTEM', 'Hook', parsed.hookOrFork);
      addRow('B. HOISTING SYSTEM', 'Lifting Speed', parsed.hoistingSpeed);
      addRow('B. HOISTING SYSTEM', 'Motor Rating', parsed.hoistingMotor);
      addRow('B. HOISTING SYSTEM', 'Brake Type', parsed.hoistingBrake);
      addRow('C. CROSS TRAVEL (CT)', 'Cross Travel Span', parsed.ctSpan);
      addRow('C. CROSS TRAVEL (CT)', 'Cross Travel Speed', parsed.ctSpeed);
      addRow('C. CROSS TRAVEL (CT)', 'Motor Rating', parsed.ctMotor);
      addRow('C. CROSS TRAVEL (CT)', 'Brake Type', parsed.ctBrake);
      addRow('C. CROSS TRAVEL (CT)', 'Wheels Dia', parsed.ctWheels);
      addRow('D. LONG TRAVEL (LT)', 'Long Travel Length', parsed.ltLength);
      addRow('D. LONG TRAVEL (LT)', 'Long Travel Speed', parsed.ltSpeed);
      addRow('D. LONG TRAVEL (LT)', 'Motor Rating', parsed.ltMotor);
      addRow('D. LONG TRAVEL (LT)', 'Brake Type', parsed.ltBrake);
      addRow('D. LONG TRAVEL (LT)', 'Wheel Dia', parsed.ltWheels);
      addRow('E. STRUCTURE & FABRICATION', 'Main Girder', parsed.mainGirderOrChassis);
      addRow('E. STRUCTURE & FABRICATION', 'End Carriage', parsed.endCarriageOrMast);
      addRow('E. STRUCTURE & FABRICATION', 'Wheel Load', parsed.wheelLoad);
      addRow('E. STRUCTURE & FABRICATION', 'Total Crane Weight', parsed.totalWeight);
      addRow('E. STRUCTURE & FABRICATION', 'Paint Specification', parsed.paintSpec);
      addRow('F. ELECTRICAL & CONTROL GEAR', 'Power Supply', parsed.powerSupply);
      addRow('F. ELECTRICAL & CONTROL GEAR', 'Control Voltage', parsed.controlVoltage);
      addRow('F. ELECTRICAL & CONTROL GEAR', 'Motor Makes', parsed.motorMakes);
      addRow('F. ELECTRICAL & CONTROL GEAR', 'Limit Switches & Cables', parsed.limitSwitches);
      addRow('F. ELECTRICAL & CONTROL GEAR', 'VFD Drive', parsed.vfdOrDrive);

      return {
        formatPreference: parsed.formatPreference || 'TECHNO_COMMERCIAL',
        templateKey: 'CRANE',
        productCategoryTitle: 'TECHNO-COMMERCIAL SPECIFICATIONS MATRIX',
        standardCode: 'AS PER IS 3177 / 807',
        rows: rows.length > 0 ? rows : fallbackPreset.rows,
        installationCharges: parsed.installationCharges ?? 0,
        installationIncluded: parsed.installationIncluded ?? true,
        siteScopeNotes: parsed.siteScopeNotes || fallbackPreset.siteScopeNotes,
        generalTerms: resolveGeneralTerms(parsed.generalTerms)
      };
    }
  } catch {
    return {
      formatPreference: fallbackPreset.defaultFormat,
      templateKey: fallbackPreset.key,
      productCategoryTitle: fallbackPreset.categoryTitle,
      standardCode: fallbackPreset.standardCode,
      rows: fallbackPreset.rows,
      installationCharges: fallbackPreset.installationCharges,
      installationIncluded: fallbackPreset.installationIncluded,
      siteScopeNotes: specificationsNotes,
      generalTerms: { ...DEFAULT_GENERAL_TERMS }
    };
  }

  return {
    formatPreference: fallbackPreset.defaultFormat,
    templateKey: fallbackPreset.key,
    productCategoryTitle: fallbackPreset.categoryTitle,
    standardCode: fallbackPreset.standardCode,
    rows: fallbackPreset.rows,
    installationCharges: fallbackPreset.installationCharges,
    installationIncluded: fallbackPreset.installationIncluded,
    siteScopeNotes: fallbackPreset.siteScopeNotes,
    generalTerms: { ...DEFAULT_GENERAL_TERMS }
  };
}

/**
 * Automatically creates 3 to 5 crisp, professional bullet points for Format 1
 * from the top parameters in the specifications table!
 */
export function generateBulletsFromRows(rows: SpecRow[]): string {
  if (!rows || rows.length === 0) return '';
  const keyParams = rows.slice(0, 5).map(r => `• ${r.parameter}: ${r.value}`);
  return keyParams.join('\n');
}

export function parseItemSpecs(specsJson?: string): {
  technicalScope?: string;
  uom?: string;
  itemDeliveryRemark?: string;
  modelCode?: string;
} {
  if (!specsJson) return {};
  try {
    const parsed = JSON.parse(specsJson);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return { technicalScope: specsJson };
  }
}

export interface ParsedProductCatalogMeta {
  catalogVersion?: number;
  erpCode?: string;
  modelNumber?: string;
  brand?: string;
  presetKey?: string;
  loadCapacity?: string;
  liftHeight?: string;
  dimensions?: string;
  powerSupply?: string;
  keyHighlights?: string;
  searchAliases?: string;
  specRows?: Array<{ category: string; parameter: string; value: string }>;
}

export function parseProductCatalogMeta(specsJson?: string): ParsedProductCatalogMeta {
  if (!specsJson) return {};
  try {
    const parsed = JSON.parse(specsJson);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
