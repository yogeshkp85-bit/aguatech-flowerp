export interface TechnicalSpecsMatrix {
  // Section A: Equipment Overview
  equipmentType: string;
  capacity: string;
  liftHeight: string;
  crossTravelSpan: string;
  longTravelLength: string;
  dutyClass: string;
  operationMode: string;

  // Section B: Hoisting System
  hoistingLift: string;
  hoistingMedium: string;
  noOfFalls: string;
  hookOrFork: string;
  hoistingSpeed: string;
  hoistingMotor: string;
  hoistingBrake: string;

  // Section C: Cross Travel (CT)
  ctSpan: string;
  ctSpeed: string;
  ctMotor: string;
  ctBrake: string;
  ctWheels: string;

  // Section D: Long Travel (LT)
  ltLength: string;
  ltSpeed: string;
  ltMotor: string;
  ltBrake: string;
  ltWheels: string;

  // Section E: Structure & Fabrication
  mainGirderOrChassis: string;
  endCarriageOrMast: string;
  wheelLoad: string;
  totalWeight: string;
  paintSpec: string;

  // Section F: Electrical & Control Gear
  powerSupply: string;
  controlVoltage: string;
  motorMakes: string;
  limitSwitches: string;
  vfdOrDrive: string;

  // Section G: Site Scope & Installation Charges
  installationCharges: number;
  installationIncluded: boolean;
  siteScopeNotes: string;
}

export const STACKER_PRESET: TechnicalSpecsMatrix = {
  equipmentType: 'Fully Electric Walkie Pallet Stacker (Heavy Duty Industrial)',
  capacity: '500 Kg to 1500 Kg (Rated Safe Working Load)',
  liftHeight: '1600 mm to 3500 mm Duplex Mast',
  crossTravelSpan: 'Fork Dimensions: 1150 mm (L) x 560 mm (W) Outer Span',
  longTravelLength: 'Turning Radius: 1450 mm | Minimum Aisle Width: 2250 mm',
  dutyClass: 'Class - II / Heavy Duty Industrial Warehousing',
  operationMode: 'Ergonomic Tiller Handle with Dual Butterfly Controls & Belly Reverse Switch',
  hoistingLift: '3000 mm Lifting Height with Full Free Lift Option',
  hoistingMedium: 'High-Tensile Leaf Chain & Heavy Duty Hard Chrome Hydraulic Cylinder',
  noOfFalls: 'Twin Hydraulic Ram Cylinders with Equalizer Flow Divider',
  hookOrFork: 'Solid Forged Steel Forks 1150 mm Length (Adjustable Span)',
  hoistingSpeed: '0.12 m/s Laden / 0.15 m/s Unladen Speed Control',
  hoistingMotor: '2.2 kW DC Hydraulic Powerpack Motor, Bucher / Hydrapp',
  hoistingBrake: 'Hydraulic Hose-Burst Check Valve + Electromagnetic Hold Valve',
  ctSpan: 'Mechanical Tiller Steering with Dual Gas Strut Dampening & Return',
  ctSpeed: '4.5 km/h Laden / 5.2 km/h Unladen Smooth Traction',
  ctMotor: '1.5 kW High-Torque AC Brushless Traction Drive Motor',
  ctBrake: 'Electromagnetic Disc Brake with Regenerative Braking System',
  ctWheels: 'High-Grade Polyurethane Drive Wheel (Ø 210 x 70 mm)',
  ltLength: '2-Stage High-Visibility Clear-View Mast IS 2062 Grade Steel',
  ltSpeed: 'Infinitely Variable Speed with Turtle Creep Mode on Handle',
  ltMotor: 'Curtis Microprocessor Programmable Controller (USA)',
  ltBrake: 'Automatic Electromagnetic Parking Brake on Incline / Gradient',
  ltWheels: 'Tandem Polyurethane Load Rollers (Ø 80 x 70 mm) with Sealed Bearings',
  mainGirderOrChassis: 'Heavy Duty Robotic Welded Steel Chassis with Ultra-Low Center of Gravity',
  endCarriageOrMast: 'Heavy-Section Cold Drawn Mast Channels with Lubricated Needle Bearings',
  wheelLoad: 'Max Axle Load 680 Kg with Full Rated Load',
  totalWeight: '580 Kg (approx. including traction battery pack)',
  paintSpec: 'Shot Blasted, 7-Tank Treated + High Durability Polyurethane Enamel Yellow RAL 1003',
  powerSupply: '24V / 210Ah Industrial Traction Battery with 24V/30A External Smart Charger',
  controlVoltage: '24V DC Intrinsically Safe Control Voltage Circuit',
  motorMakes: 'Curtis Controller (USA) | Mahle/Iskra Drive Motor | Bucher Hydraulics',
  limitSwitches: 'Top Mast Cut-Off Limit Switch, Low-Battery Auto Cut-off, Emergency Stop',
  vfdOrDrive: 'Curtis 1212P MOSFET Electronic Speed Controller',
  installationCharges: 0,
  installationIncluded: true,
  siteScopeNotes: 'Ready to operate on delivery. Requires level concrete floor (within ±3mm) and 230V 15A single-phase point for smart battery charger.'
};

export const CRANE_PRESET: TechnicalSpecsMatrix = {
  equipmentType: 'Single Girder / Heavy Duty Industrial EOT Crane',
  capacity: '1000 Kg to 5000 Kg (Rated Safe Working Load)',
  liftHeight: '5000 mm / As per customized site requirement',
  crossTravelSpan: '4000 mm (Center to Center of Crane Rails)',
  longTravelLength: '6000 mm Runway Considered',
  dutyClass: 'Class – II / M5 as per IS 3177 / 807 standard',
  operationMode: 'Push Button Wire Pendant with Emergency Stop & Radio Remote',
  hoistingLift: '5000 mm Lifting Height',
  hoistingMedium: '5 mm Grade 80 Alloy Steel / Heavy Duty Wire Rope IS 2266',
  noOfFalls: '2 Fall / 4 Fall Heavy Duty Reeving',
  hookOrFork: 'Single Shank Forged Swiveling Hook as per IS 3815 Grade M',
  hoistingSpeed: '4/1 m/min, Dual Speed Contactor Logic',
  hoistingMotor: '0.75 / 0.2 kW, Crane Duty Induction Motor, Brima / Bharat Bijlee',
  hoistingBrake: 'Fail-Safe DC Disc Brake with Manual Release Lever',
  ctSpan: '4000 mm Cross Travel Span',
  ctSpeed: '12 m/min, with Smooth Contactor Logic',
  ctMotor: '0.2 kW, Induction Motor, Brima Make',
  ctBrake: 'DC Disc Brake',
  ctWheels: '100 mm x 4 No\'s Forged Steel Wheels',
  ltLength: '6000 mm Long Travel Runway Length',
  ltSpeed: '5-20 m/min, Stepless Speed Control with VFD',
  ltMotor: '0.37 kW, Sq. Cage Induction Crane Duty, SEW / NORD / Bonfiglioli Make',
  ltBrake: 'Electromagnetic Disc Brake',
  ltWheels: '130 mm x 4 No\'s Double Flanged Wheels',
  mainGirderOrChassis: 'I-SMB Type / Box Girder Designed as per IS 807 Structural Standard',
  endCarriageOrMast: 'Fabricated Box Type Made Out of MS Plates / Channels with Rubber Buffers',
  wheelLoad: '0.8 T without Impact',
  totalWeight: '0.9 T approx. Total Crane Deadweight',
  paintSpec: 'One Coat Red Oxide Primer & Two Coats Enamel Yellow Paint RAL 1003',
  powerSupply: '3 Ph., AC, 415 V ± 6%, 50Hz',
  controlVoltage: '24 V / 110 V, AC Safe Control Voltage',
  motorMakes: 'Brima / SEW / Nord / Bonfiglioli / Bharat Bijlee',
  limitSwitches: 'Gio Venzana / Brima Limit Switches | Polycab Copper Cables',
  vfdOrDrive: 'Yaskawa / Fuji / Equivalent AC Variable Frequency Drive',
  installationCharges: 60000,
  installationIncluded: false,
  siteScopeNotes: 'Hydra crane, mobile crane, gantry rails, and test weights are to be provided by buyer at site during installation.'
};

export const SCISSOR_LIFT_PRESET: TechnicalSpecsMatrix = {
  equipmentType: 'Industrial Hydraulic Scissor Lift Table (Stationary / Mobile)',
  capacity: '1000 Kg to 2000 Kg Uniformly Distributed Load',
  liftHeight: 'Platform Raised: 1800 mm | Closed Height: 350 mm',
  crossTravelSpan: 'Platform Size: 1800 mm (L) x 1200 mm (W) Chequered Top',
  longTravelLength: 'Surface Mounted / Pit Mounted as per Civil Drawing',
  dutyClass: 'Class - II Medium to Heavy Industrial Transfer',
  operationMode: 'Pedestal Control Station with Up/Down/Emergency Stop & Foot Switch',
  hoistingLift: '1800 mm Net Hydraulic Stroke',
  hoistingMedium: 'Twin Solid Honed Hydraulic Cylinders with Hard Chrome Plated Rams',
  noOfFalls: 'Direct Acting Dual Rams with Velocity Fuse Valves',
  hookOrFork: 'Heavy Duty Anti-Skid Chequered Steel Plate Platform IS 2062',
  hoistingSpeed: 'Lifting Time: 25 - 35 Seconds Smooth Cycle',
  hoistingMotor: '2.2 kW / 3.0 HP 3-Phase Induction Motor, ABB / Crompton',
  hoistingBrake: 'Pilot-Operated Check Valve + Flow Control Descent Valve (Zero Creep)',
  ctSpan: 'Base Frame: ISMC Channel Heavy Structural Fabrication',
  ctSpeed: 'Stationary / Manual Pull (Mobile Option)',
  ctMotor: 'Integral Compact Hydraulic Powerpack with Oil Level Sight Glass',
  ctBrake: 'Positive Hydraulic Lock via Solenoid Cartridge Valve',
  ctWheels: 'Self-Lubricating Bronze Bushings on All Pivot Shafts',
  ltLength: 'Scissor Arms: Solid High Tensile Steel Plate IS 2062 Grade',
  ltSpeed: 'Adjustable Lowering Speed Needle Valve',
  ltMotor: 'Yuken / Rexroth Directional Control Solenoid Valves',
  ltBrake: 'Mechanical Maintenance Safety Lock Bars (Dual Stand Struts)',
  ltWheels: 'Hardened Steel Guide Rollers with Dust Sealed Bearings',
  mainGirderOrChassis: 'Heavy Duty Base Frame Fabricated from Heavy ISMC Channels',
  endCarriageOrMast: 'Precision CNC Machined Scissor Arm Pivots with High Grade Pins',
  wheelLoad: 'Total Distributed Base Load 1.8 Ton',
  totalWeight: '650 Kg approx.',
  paintSpec: 'Shot Blasted, Epoxy Primer & Industrial Blue/Yellow RAL 5015 Finish',
  powerSupply: '3 Phase AC 415 V ± 6%, 50 Hz (Single Phase 230V Optional)',
  controlVoltage: '24 V DC Intrinsically Safe Control Circuit',
  motorMakes: 'Crompton Greaves / Bharat Bijlee | Yuken / Polyhydron Hydraulics',
  limitSwitches: 'Top Mast Proximity Limit Switch & Safety Anti-Pinch Toe Guard Frame',
  vfdOrDrive: 'Direct-On-Line / Contactor Starter with Thermal Overload Protection',
  installationCharges: 15000,
  installationIncluded: false,
  siteScopeNotes: 'Buyer site scope includes civil pit excavation as per AEPL drawing and 415V 3-phase incoming cable isolator switch.'
};

export const GOODS_LIFT_PRESET: TechnicalSpecsMatrix = {
  equipmentType: 'Industrial Heavy Duty Goods Lift / Cage Hoist (Floor-to-Floor)',
  capacity: '1000 Kg to 3000 Kg (Rated Safe Working Load)',
  liftHeight: 'Floor-to-Floor Travel: 7000 mm (G + 1 / G + 2 Floors)',
  crossTravelSpan: 'Cage Internal Size: 1800 mm (W) x 1800 mm (D) x 2000 mm (H)',
  longTravelLength: 'Vertical Guide Masts: Heavy ISMC 150 Channels',
  dutyClass: 'Class - II / M4 Industrial Goods Handling Standard',
  operationMode: 'Push Button Call/Send Stations on Each Floor with Digital Indicator',
  hoistingLift: '7000 mm Net Travel Height',
  hoistingMedium: 'Dual Wire Ropes / High-Tensile Duplex Leaf Chains (Factor of Safety 6:1)',
  noOfFalls: '2:1 Reeving Ratio with Equalizer Mechanism & Slack Rope Sensor',
  hookOrFork: 'Fully Enclosed Fabricated Steel Cabin with Perforated Mesh & Collapsible Gate',
  hoistingSpeed: '6 to 8 m/min Smooth Lifting Speed',
  hoistingMotor: '5.5 kW / 7.5 HP Electric Geared Hoist Machine, Bharat Bijlee',
  hoistingBrake: 'Fail-Safe Electromagnetic Shoe / Disc Brake with Manual Release',
  ctSpan: 'Cage Guide Shoes with Replaceable Nylon / Polyurethane Liners',
  ctSpeed: 'Vertical Travel Motion Only',
  ctMotor: 'Geared Traction Machine / Hydraulic Cylinder Powerpack',
  ctBrake: 'Over-Speed Mechanical Safety Governor & Cam Lock Arrestor',
  ctWheels: 'High Precision Mast Guide Rollers with Lubrication Points',
  ltLength: 'Guide Column Structure: Self-Supporting M.S. Structural Tower',
  ltSpeed: 'Smooth Acceleration & Deceleration via VFD Control',
  ltMotor: 'Microprocessor Control Panel with Floor Proximity Sensors',
  ltBrake: 'Electro-Mechanical Interlocks on Landing Doors (Cannot Open When Cabin Away)',
  ltWheels: 'Hardened Guide Rollers with Dual Sealed Deep Groove Bearings',
  mainGirderOrChassis: 'Heavy Duty Base Foundation Frame & Cantilever / 4-Post Mast',
  endCarriageOrMast: 'Heavy Structural Tubular Steel Columns IS 4923 Grade',
  wheelLoad: 'Total Suspended Deadweight + Live Load: 4.2 Ton on Foundation',
  totalWeight: '1800 Kg approx. Total Structural Weight',
  paintSpec: 'Red Oxide Zinc Chromate Primer + Two Coats Industrial Synthetic Enamel',
  powerSupply: '3 Phase AC 415 V ± 6%, 50 Hz',
  controlVoltage: '24 V DC Safe Control Circuit',
  motorMakes: 'Bharat Bijlee / Crompton Greaves / Bonfiglioli Geared Motors',
  limitSwitches: 'Floor Level Limits, Ultimate Over-Travel Limits, Slack Rope Switches',
  vfdOrDrive: 'VFD Smooth Jerk-Free Starting & Stopping (Schneider / Yaskawa)',
  installationCharges: 45000,
  installationIncluded: false,
  siteScopeNotes: 'Civil masonry shaft / wall enclosure, floor level civil openings, and 415V 3-phase incoming cable isolator in buyer scope.'
};

export const FLOOR_CRANE_PRESET: TechnicalSpecsMatrix = {
  equipmentType: 'Hydraulic Mobile Floor Crane (Counterbalanced / Cantilever)',
  capacity: '1000 Kg to 2000 Kg (Extendable Jib Capacity)',
  liftHeight: 'Hook Height: 2500 mm Extended | 1800 mm Retracted',
  crossTravelSpan: 'Jib Extension: 3-Position Telescopic Boom (1200 / 1500 / 1800 mm)',
  longTravelLength: 'Overall Length: 1950 mm | Wheelbase: 1400 mm',
  dutyClass: 'Light to Medium Duty Workshop Floor Maintenance',
  operationMode: 'Manual Hydraulic Hand Pump or 24V DC Electro-Hydraulic Powerpack',
  hoistingLift: '2500 mm Maximum Hook Lift Height',
  hoistingMedium: 'Heavy Duty Single-Acting Honed Hydraulic Ram Cylinder',
  noOfFalls: 'Single Acting Ram with Jib Pivot Mechanical Leverage',
  hookOrFork: 'Forged Swivel Hook with Safety Latch IS 3815',
  hoistingSpeed: 'Quick-Lift Double Acting Hand Pump / Powerpack Operation',
  hoistingMotor: '1.5 kW DC Motor (if powered) or High-Pressure Manual Hand Pump',
  hoistingBrake: 'Pressure Relief Safety Valve & Deadman Lowering Knob',
  ctSpan: 'Rear Swivel Castor Wheels with 360° Ball Bearing Rotation',
  ctSpeed: 'Manual Push-Pull or Powered Drive Wheel',
  ctMotor: 'Manual Ergonomic Pull Handle / AC Drive',
  ctBrake: 'Foot-Operated Wheel Parking Brakes on Both Castor Wheels',
  ctWheels: 'High Grade Cast Iron / PU Coated Wheels (Front Ø 150 mm, Rear Ø 125 mm)',
  ltLength: 'Adjustable Telescopic Boom with Locking Pins & Retaining Clips',
  ltSpeed: 'Manual Steering Control',
  ltMotor: 'N/A - Mobile Manual Positioning',
  ltBrake: 'Dual Mechanical Wheel Chocks',
  ltWheels: 'Heavy Duty Ball Bearing Wheels with Dirt Seals',
  mainGirderOrChassis: 'Heavy Tubular Box Section Chassis with Integrated Counterweight Box',
  endCarriageOrMast: 'Heavy Duty Pivot Pillar with Dual Needle Thrust Bearings',
  wheelLoad: 'Max Axle Load 1100 Kg with Full Working Load',
  totalWeight: '420 Kg approx. (including counterweight ballast)',
  paintSpec: 'Yellow RAL 1003 Powder Coated / Polyurethane Enamel Industrial Finish',
  powerSupply: 'Manual Hydraulic Pump or 12V/24V Battery Pack',
  controlVoltage: '12V / 24V DC Intrinsically Safe',
  motorMakes: 'AEPL Heavy Duty Hydraulic / Bucher Hydraulics',
  limitSwitches: 'Mechanical Cylinder Internal Stroke Stop',
  vfdOrDrive: 'N/A',
  installationCharges: 0,
  installationIncluded: true,
  siteScopeNotes: 'Ready to use on delivery. No civil foundation, electrical installation or rail mounting required.'
};

export const PRESET_MAP: Record<string, { label: string, icon: string, matrix: TechnicalSpecsMatrix, defaultHsn: string, defaultRate: number, defaultBullets: string }> = {
  STACKER: {
    label: 'Electric Stacker',
    icon: '⚡',
    matrix: STACKER_PRESET,
    defaultHsn: '8427',
    defaultRate: 265000,
    defaultBullets: '• Heavy-Duty Structural Fabrication & Prime Quality Mild Steel IS-2062 Grade\n• Equipped with Curtis (USA) Microprocessor Controller & AC Traction Drive\n• Ergonomic Tiller Handle with Dual Butterfly Controls & Safety Belly Button\n• High Grade Polyurethane Drive Wheel & Tandem Load Rollers\n• Built-in 24V/210Ah Industrial Battery with Automatic Smart Charger'
  },
  CRANE: {
    label: 'Single Girder EOT Crane',
    icon: '🏗️',
    matrix: CRANE_PRESET,
    defaultHsn: '8426',
    defaultRate: 385000,
    defaultBullets: '• Design & Fabrication conforming to IS: 3177 / IS: 807 Class-II / M5 Standard\n• Main Girder fabricated from High-Grade IS-2062 Structural Steel I-Beam/Box\n• Equipped with Heavy-Duty Wire Rope Electric Hoist with Dual Speed Motor\n• Fail-Safe DC Disc Brakes on Hoisting, Cross Travel and Long Travel motions\n• Complete Electrical Control Panel with Variable Frequency Drive (VFD)'
  },
  SCISSOR_LIFT: {
    label: 'Hydraulic Scissor Lift Table',
    icon: '✂️',
    matrix: SCISSOR_LIFT_PRESET,
    defaultHsn: '8428',
    defaultRate: 195000,
    defaultBullets: '• Heavy-Duty Solid Steel Scissor Arms with Central Hardened Pivot Shafts\n• Chequered Anti-Skid Mild Steel Top Platform with Structural Base Frame\n• Powered by Bucher / Hydroline Compact Hydraulic Powerpack with Overload Valve\n• Dual Solid Honed Hydraulic Cylinders with Hard Chrome Plated Rams\n• Perimeter Safety Anti-Pinch Toe Guard with Emergency Stop Push Buttons'
  },
  GOODS_LIFT: {
    label: 'Industrial Goods Lift',
    icon: '🏢',
    matrix: GOODS_LIFT_PRESET,
    defaultHsn: '8428',
    defaultRate: 450000,
    defaultBullets: '• Heavy Structural ISMC 150 Guide Mast Tower with High Strength Base Frame\n• Fully Enclosed MS Cage Cabin with Perforated Mesh & Collapsible Landing Gates\n• Dual Wire Ropes / High-Tensile Duplex Leaf Chains with 6:1 Safety Factor\n• Electro-Mechanical Door Interlocks preventing door opening while cage in motion\n• Push Button Call/Send Stations on each floor with Digital Level Indicator'
  },
  FLOOR_CRANE: {
    label: 'Hydraulic Floor Crane',
    icon: '🚜',
    matrix: FLOOR_CRANE_PRESET,
    defaultHsn: '8426',
    defaultRate: 85000,
    defaultBullets: '• Heavy-Duty Cantilever / Counterbalanced Mobile Workshop Floor Crane\n• 3-Position Adjustable Telescopic Jib with High Tensile Locking Pins\n• Forged Swiveling Shank Hook with Spring-Loaded Safety Latch IS 3815\n• High-Pressure Quick-Lift Double Acting Hydraulic Hand Pump / Powerpack\n• 360° Rear Swivel Castor Wheels with Foot-Operated Parking Brakes'
  }
};

export function detectPresetForProduct(productName: string): { presetKey: string, matrix: TechnicalSpecsMatrix, defaultHsn: string, defaultRate: number, defaultBullets: string } {
  const lower = (productName || '').toLowerCase();
  
  if (lower.includes('stacker') || lower.includes('pallet') || lower.includes('reach truck')) {
    return { presetKey: 'STACKER', ...PRESET_MAP.STACKER };
  }
  if (lower.includes('scissor') || lower.includes('lift table') || lower.includes('aerial platform')) {
    return { presetKey: 'SCISSOR_LIFT', ...PRESET_MAP.SCISSOR_LIFT };
  }
  if (lower.includes('goods lift') || lower.includes('cage hoist') || lower.includes('hydraulic lift') || lower.includes('elevator')) {
    return { presetKey: 'GOODS_LIFT', ...PRESET_MAP.GOODS_LIFT };
  }
  if (lower.includes('floor crane') || lower.includes('mobile crane') || lower.includes('workshop crane')) {
    return { presetKey: 'FLOOR_CRANE', ...PRESET_MAP.FLOOR_CRANE };
  }
  if (lower.includes('crane') || lower.includes('gantry') || lower.includes('eot') || lower.includes('hoist') || lower.includes('girder')) {
    return { presetKey: 'CRANE', ...PRESET_MAP.CRANE };
  }

  // Default to Stacker if generic MHE or Stacker mentioned
  return { presetKey: 'STACKER', ...PRESET_MAP.STACKER };
}

export function parseItemSpecs(specsJson?: string): { technicalScope?: string, uom?: string, itemDeliveryRemark?: string } {
  if (!specsJson) return {};
  try {
    const parsed = JSON.parse(specsJson);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return { technicalScope: specsJson };
  }
}
