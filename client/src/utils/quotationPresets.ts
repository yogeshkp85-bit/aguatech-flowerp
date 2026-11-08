export interface SpecRow {
  id: string;
  category: string;
  parameter: string;
  value: string;
}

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
    label: 'Hand Pallet Truck',
    icon: '🛒',
    categoryTitle: 'HAND PALLET TRUCK SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757-2',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 24500,
    defaultBullets: '• Heavy-Duty Reinforced Structural Steel Frame with IS-2062 Grade Steel\n• Integrated Leak-Proof Cast Iron Hydraulic Pump with Hard Chrome Ram Cylinder\n• 3-Position Ergonomic Hand Lever Control (Raise, Neutral, Lower)\n• Dual Ø180mm Polyurethane Steering Wheels & Tandem Ø80mm Load Rollers\n• Lead-in Entry/Exit Rollers at Fork Tips for Effortless Pallet Entry',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready for immediate manual operation on delivery. Operates on level industrial floor.',
    rows: [
      { id: 'hpt-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Manual Hydraulic Hand Pallet Truck (Heavy Duty)' },
      { id: 'hpt-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton)' },
      { id: 'hpt-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 mm (Length) x 550 mm (Overall Width)' },
      { id: 'hpt-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Individual Fork Width', value: '160 mm Width x 55 mm Thickness' },
      { id: 'hpt-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lowered Fork Height', value: '85 mm (Minimum Ground Clearance)' },
      { id: 'hpt-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Raised Fork Height', value: '200 mm (Maximum Lift Height)' },
      { id: 'hpt-7', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Turning Radius', value: '1250 mm (Compact Warehousing Maneuverability)' },
      { id: 'hpt-8', category: 'B. HYDRAULIC SYSTEM', parameter: 'Hydraulic Pump', value: 'Single-Piece Integrated Leak-Proof Cast Iron Pump' },
      { id: 'hpt-9', category: 'B. HYDRAULIC SYSTEM', parameter: 'Ram Cylinder', value: 'Hard Chrome Plated High-Pressure Hydraulic Piston Ram' },
      { id: 'hpt-10', category: 'B. HYDRAULIC SYSTEM', parameter: 'Lowering Control', value: '3-Position Hand Control Lever (Raise, Neutral, Lower) with Foot Release' },
      { id: 'hpt-11', category: 'B. HYDRAULIC SYSTEM', parameter: 'Pumping Effort', value: '12-14 Full Strokes to Maximum Lift Height' },
      { id: 'hpt-12', category: 'B. HYDRAULIC SYSTEM', parameter: 'Overload Protection', value: 'Built-in Pressure Relief Bypass Valve' },
      { id: 'hpt-13', category: 'C. WHEELS & CHASSIS', parameter: 'Steering Wheels', value: 'Twin Ø 180 x 50 mm High-Grade Polyurethane Wheels with Dual Sealed Bearings' },
      { id: 'hpt-14', category: 'C. WHEELS & CHASSIS', parameter: 'Load Rollers', value: 'Tandem Ø 80 x 70 mm Polyurethane Rollers on Articulating Axle' },
      { id: 'hpt-15', category: 'C. WHEELS & CHASSIS', parameter: 'Pallet Entry Rollers', value: 'Dual Nylon Lead-in Rollers at Fork Tips' },
      { id: 'hpt-16', category: 'C. WHEELS & CHASSIS', parameter: 'Chassis Fabrication', value: 'Cold Formed Channel Steel IS-2062 with Full-Length Torsion Rods' },
      { id: 'hpt-17', category: 'C. WHEELS & CHASSIS', parameter: 'Total Self Weight', value: '78 Kg approx.' },
      { id: 'hpt-18', category: 'D. SURFACE TREATMENT', parameter: 'Surface Finish', value: 'Shot Blasted, 7-Tank Pre-treatment & High-Gloss Epoxy Powder Coat (Yellow RAL 1003)' }
    ]
  },
  MANUAL_STACKER: {
    key: 'MANUAL_STACKER',
    label: 'Manual Hydraulic Stacker',
    icon: '📦',
    categoryTitle: 'MANUAL HYDRAULIC STACKER SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757-1',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 58000,
    defaultBullets: '• Heavy-Duty Structural C-Channel Mast IS-2062 Grade Steel\n• Dual Operation: Ergonomic Pumping Handle & Foot Pedal Lift\n• Solid Forged Steel Adjustable Forks for Indian Standard Pallets\n• Hard Chrome Plated Hydraulic Ram Cylinder with Burst Check Valve\n• High-Grade Polyurethane Castor Wheels with Foot Parking Brakes',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready to use on delivery. Operates on level industrial concrete floor.',
    rows: [
      { id: 'ms-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Manual Hydraulic Pallet Stacker (Pedestrian)' },
      { id: 'ms-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton)' },
      { id: 'ms-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Maximum Lift Height', value: '1600 mm (Single Mast) / 2500 mm (Duplex Mast)' },
      { id: 'ms-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lowered Fork Height', value: '90 mm' },
      { id: 'ms-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 mm (L) x 100 mm (W) Adjustable Span 320 to 740 mm' },
      { id: 'ms-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Turning Radius', value: '1350 mm' },
      { id: 'ms-7', category: 'B. HYDRAULIC SYSTEM', parameter: 'Pump Operation', value: 'Dual Operation (Ergonomic Tiller Handle Pump + Foot Pedal Pump)' },
      { id: 'ms-8', category: 'B. HYDRAULIC SYSTEM', parameter: 'Hydraulic Cylinder', value: 'Heavy Duty Solid Honed Ram with Hard Chrome Finish' },
      { id: 'ms-9', category: 'B. HYDRAULIC SYSTEM', parameter: 'Lifting Medium', value: 'High-Tensile Multi-Leaf Chain with 6:1 Safety Factor' },
      { id: 'ms-10', category: 'B. HYDRAULIC SYSTEM', parameter: 'Lowering Valve', value: 'Precision Twist-Knob Controlled Descent with Deadman Release' },
      { id: 'ms-11', category: 'C. CHASSIS & WHEELS', parameter: 'Mast Structure', value: 'Cold Formed C-Channel Steel with Sealed Mast Needle Bearings' },
      { id: 'ms-12', category: 'C. CHASSIS & WHEELS', parameter: 'Steering Wheels', value: 'Ø 180 x 50 mm Polyurethane Wheels with Dual Foot Parking Brakes' },
      { id: 'ms-13', category: 'C. CHASSIS & WHEELS', parameter: 'Load Rollers', value: 'Ø 80 x 70 mm Polyurethane Front Load Rollers' },
      { id: 'ms-14', category: 'C. CHASSIS & WHEELS', parameter: 'Safety Guard', value: 'Wire Mesh Safety Screen Protecting Operator from Lifting Chain' },
      { id: 'ms-15', category: 'C. CHASSIS & WHEELS', parameter: 'Total Self Weight', value: '210 Kg approx.' },
      { id: 'ms-16', category: 'D. SURFACE TREATMENT', parameter: 'Paint Specification', value: 'Shot Blasted, Epoxy Primer & Industrial Polyurethane Enamel (Yellow RAL 1003)' }
    ]
  },
  ELECTRIC_STACKER: {
    key: 'ELECTRIC_STACKER',
    label: 'Electric Stacker / BOPT',
    icon: '⚡',
    categoryTitle: 'FULLY ELECTRIC STACKER SPECIFICATIONS MATRIX',
    standardCode: 'AS PER IS 3177 / EN 1726-1',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84271000',
    defaultRate: 265000,
    defaultBullets: '• Heavy-Duty Structural Fabrication & Prime Quality Mild Steel IS-2062 Grade\n• Equipped with Curtis (USA) Microprocessor Controller & AC Traction Drive\n• Ergonomic Tiller Handle with Dual Butterfly Controls & Safety Belly Button\n• High Grade Polyurethane Drive Wheel & Tandem Load Rollers\n• Built-in 24V/210Ah Industrial Battery with Automatic Smart Charger',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Requires level concrete floor (within ±3mm) and 230V 15A single-phase point for smart battery charger.',
    rows: [
      { id: 'es-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Fully Electric Walkie Pallet Stacker (Heavy Duty Industrial)' },
      { id: 'es-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 1500 Kg' },
      { id: 'es-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height', value: '1600 mm to 3500 mm Duplex Mast' },
      { id: 'es-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 mm (L) x 560 mm (W) Outer Span' },
      { id: 'es-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Turning Radius', value: '1450 mm | Minimum Aisle Width: 2250 mm' },
      { id: 'es-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Class of Duty', value: 'Class - II / Heavy Duty Industrial Warehousing' },
      { id: 'es-7', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operation Mode', value: 'Ergonomic Tiller Handle with Dual Butterfly Controls & Belly Reverse Switch' },
      { id: 'es-8', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'Lifting Medium', value: 'High-Tensile Leaf Chain & Heavy Duty Hard Chrome Hydraulic Cylinder' },
      { id: 'es-9', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'No. of Cylinders', value: 'Twin Hydraulic Ram Cylinders with Equalizer Flow Divider' },
      { id: 'es-10', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'Lifting Speed', value: '0.12 m/s Laden / 0.15 m/s Unladen Speed Control' },
      { id: 'es-11', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'Hydraulic Motor', value: '2.2 kW DC Hydraulic Powerpack Motor, Bucher / Hydrapp' },
      { id: 'es-12', category: 'B. HYDRAULIC & LIFTING SYSTEM', parameter: 'Safety Brake', value: 'Hydraulic Hose-Burst Check Valve + Electromagnetic Hold Valve' },
      { id: 'es-13', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Drive Motor', value: '1.5 kW High-Torque AC Brushless Traction Drive Motor' },
      { id: 'es-14', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Travel Speed', value: '4.5 km/h Laden / 5.2 km/h Unladen Smooth Traction' },
      { id: 'es-15', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Traction Brake', value: 'Electromagnetic Disc Brake with Regenerative Braking System' },
      { id: 'es-16', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Drive Wheel', value: 'High-Grade Polyurethane Drive Wheel (Ø 210 x 70 mm)' },
      { id: 'es-17', category: 'C. TRACTION & DRIVE SYSTEM', parameter: 'Load Rollers', value: 'Tandem Polyurethane Load Rollers (Ø 80 x 70 mm) with Sealed Bearings' },
      { id: 'es-18', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Controller', value: 'Curtis Microprocessor Programmable MOSFET Speed Controller (USA)' },
      { id: 'es-19', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Traction Battery', value: '24V / 210Ah Industrial Traction Battery Pack' },
      { id: 'es-20', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Battery Charger', value: '24V / 30A External Automatic Microprocessor Smart Charger' },
      { id: 'es-21', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Control Voltage', value: '24V DC Safe Low Voltage System' },
      { id: 'es-22', category: 'D. ELECTRICAL & CONTROLS', parameter: 'Safety Interlocks', value: 'Top Mast Limit Switch, Low-Battery Auto Cut-off, Emergency Stop' },
      { id: 'es-23', category: 'E. CHASSIS & FINISH', parameter: 'Chassis Construction', value: 'Robotic Welded Heavy Steel Chassis with Ultra-Low Center of Gravity' },
      { id: 'es-24', category: 'E. CHASSIS & FINISH', parameter: 'Mast Structure', value: '2-Stage High-Visibility Clear-View Mast IS 2062 Grade Steel' },
      { id: 'es-25', category: 'E. CHASSIS & FINISH', parameter: 'Total Self Weight', value: '580 Kg approx. (including battery pack)' },
      { id: 'es-26', category: 'E. CHASSIS & FINISH', parameter: 'Paint Spec', value: 'Shot Blasted, 7-Tank Treated + High Durability Polyurethane Enamel Yellow RAL 1003' }
    ]
  },
  CRANE: {
    key: 'CRANE',
    label: 'Single Girder EOT Crane',
    icon: '🏗️',
    categoryTitle: 'EOT CRANE SPECIFICATIONS MATRIX',
    standardCode: 'AS PER IS 3177 / 807',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84261100',
    defaultRate: 385000,
    defaultBullets: '• Design & Fabrication conforming to IS: 3177 / IS: 807 Class-II / M5 Standard\n• Main Girder fabricated from High-Grade IS-2062 Structural Steel I-Beam/Box\n• Equipped with Heavy-Duty Wire Rope Electric Hoist with Dual Speed Motor\n• Fail-Safe DC Disc Brakes on Hoisting, Cross Travel and Long Travel motions\n• Complete Electrical Control Panel with Variable Frequency Drive (VFD)',
    installationCharges: 60000,
    installationIncluded: false,
    siteScopeNotes: 'Hydra crane, mobile crane, gantry rails, and test weights are to be provided by buyer at site during installation.',
    rows: [
      { id: 'cr-1', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Type', value: 'Single Girder / Heavy Duty Industrial MHE' },
      { id: 'cr-2', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Capacity', value: '1000 Kg to 5000 Kg (Rated Safe Working Load)' },
      { id: 'cr-3', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Lift Height', value: '5000 mm / As per customized site requirement' },
      { id: 'cr-4', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Cross Travel (Span)', value: '4000 mm' },
      { id: 'cr-5', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Long Travel', value: '6000 mm' },
      { id: 'cr-6', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Class of Duty', value: 'Class – II / M5 as per IS 3177 / 807 standard' },
      { id: 'cr-7', category: 'A. EQUIPMENT & CRANE OVERVIEW', parameter: 'Operation', value: 'Push Button Wire Pendant with Emergency Stop' },
      { id: 'cr-8', category: 'B. HOISTING SYSTEM', parameter: 'Lift height', value: '5000 mm' },
      { id: 'cr-9', category: 'B. HOISTING SYSTEM', parameter: 'Chain / Wire Dia', value: '5 mm Grade 80 Alloy Steel / Heavy Duty' },
      { id: 'cr-10', category: 'B. HOISTING SYSTEM', parameter: 'No of Fall', value: '2 Fall' },
      { id: 'cr-11', category: 'B. HOISTING SYSTEM', parameter: 'Hook', value: 'Single Shank Forged Swiveling Hook as per IS 3815' },
      { id: 'cr-12', category: 'B. HOISTING SYSTEM', parameter: 'Lifting Speed', value: '4/1 m/min, dual speed contactor logic' },
      { id: 'cr-13', category: 'B. HOISTING SYSTEM', parameter: 'Motor Rating', value: '0.75 / 0.2 kW, Crane Duty Induction Motor, Brima / Equivalent' },
      { id: 'cr-14', category: 'B. HOISTING SYSTEM', parameter: 'Brake Type', value: 'Fail-Safe DC Disc Brake with manual release' },
      { id: 'cr-15', category: 'C. CROSS TRAVEL (CT)', parameter: 'Cross Travel Span', value: '4000 mm' },
      { id: 'cr-16', category: 'C. CROSS TRAVEL (CT)', parameter: 'Cross Travel Speed', value: '12 m/min, with smooth contactor logic' },
      { id: 'cr-17', category: 'C. CROSS TRAVEL (CT)', parameter: 'Motor Rating', value: '0.2 kW, Induction motor, Brima make' },
      { id: 'cr-18', category: 'C. CROSS TRAVEL (CT)', parameter: 'Brake Type', value: 'DC Disc Brake' },
      { id: 'cr-19', category: 'C. CROSS TRAVEL (CT)', parameter: 'Wheels Dia', value: '100 mm x 4 No\'s forged steel wheels' },
      { id: 'cr-20', category: 'D. LONG TRAVEL (LT)', parameter: 'Long Travel Length', value: '6000 mm considered' },
      { id: 'cr-21', category: 'D. LONG TRAVEL (LT)', parameter: 'Long Travel Speed', value: '5-20 m/min, stepless speed control with VFD' },
      { id: 'cr-22', category: 'D. LONG TRAVEL (LT)', parameter: 'Motor Rating', value: '0.37 kW, Sq. Cage Induction Crane Duty, SEW / NORD / Bonfiglioli make' },
      { id: 'cr-23', category: 'D. LONG TRAVEL (LT)', parameter: 'Brake Type', value: 'Electromagnetic Disc Brake' },
      { id: 'cr-24', category: 'D. LONG TRAVEL (LT)', parameter: 'Wheel Dia', value: '130 mm x 4 No\'s double flanged wheels' },
      { id: 'cr-25', category: 'E. STRUCTURE & FABRICATION', parameter: 'Main Girder', value: 'I-SMB Type designed as per IS 807 structural standard' },
      { id: 'cr-26', category: 'E. STRUCTURE & FABRICATION', parameter: 'End Carriage', value: 'Fabricated Box Type made out of MS plates / Channels' },
      { id: 'cr-27', category: 'E. STRUCTURE & FABRICATION', parameter: 'Wheel Load', value: '0.8 T without impact' },
      { id: 'cr-28', category: 'E. STRUCTURE & FABRICATION', parameter: 'Total Crane Weight', value: '0.9 T approx.' },
      { id: 'cr-29', category: 'E. STRUCTURE & FABRICATION', parameter: 'Paint Specification', value: 'One coat red oxide primer & two coats enamel yellow paint RAL 1003' },
      { id: 'cr-30', category: 'F. ELECTRICAL & CONTROL GEAR', parameter: 'Power Supply', value: '3 Ph., AC, 415 V ± 6%, 50Hz' },
      { id: 'cr-31', category: 'F. ELECTRICAL & CONTROL GEAR', parameter: 'Control Voltage', value: '24 V / 110 V, AC safe control voltage' },
      { id: 'cr-32', category: 'F. ELECTRICAL & CONTROL GEAR', parameter: 'Motor Makes', value: 'Brima / SEW / Nord / Bonfiglioli' },
      { id: 'cr-33', category: 'F. ELECTRICAL & CONTROL GEAR', parameter: 'Limit Switches & Cables', value: 'Gio Venzana / Brima limit switches | Polycab copper cables' },
      { id: 'cr-34', category: 'F. ELECTRICAL & CONTROL GEAR', parameter: 'VFD Drive', value: 'Yaskawa / Fuji / Equivalent AC variable frequency drive' }
    ]
  },
  SCISSOR_LIFT: {
    key: 'SCISSOR_LIFT',
    label: 'Hydraulic Scissor Lift Table',
    icon: '✂️',
    categoryTitle: 'SCISSOR LIFT TABLE SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1570',
    defaultFormat: 'STANDARD',
    defaultHsn: '84289090',
    defaultRate: 195000,
    defaultBullets: '• Heavy-Duty Solid Steel Scissor Arms with Central Hardened Pivot Shafts\n• Chequered Anti-Skid Mild Steel Top Platform with Structural Base Frame\n• Powered by Bucher / Hydroline Compact Hydraulic Powerpack with Overload Valve\n• Dual Solid Honed Hydraulic Cylinders with Hard Chrome Plated Rams\n• Perimeter Safety Anti-Pinch Toe Guard with Emergency Stop Push Buttons',
    installationCharges: 15000,
    installationIncluded: false,
    siteScopeNotes: 'Buyer site scope includes civil pit excavation as per AEPL drawing and 415V 3-phase incoming cable isolator switch.',
    rows: [
      { id: 'sl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Industrial Hydraulic Scissor Lift Table (Stationary / Mobile)' },
      { id: 'sl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 2000 Kg Uniformly Distributed Load' },
      { id: 'sl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Raised Height', value: '1800 mm Net Lift' },
      { id: 'sl-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Closed Height', value: '350 mm' },
      { id: 'sl-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Size (L x W)', value: '1800 mm (L) x 1200 mm (W) Anti-Skid Chequered Top' },
      { id: 'sl-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Mounting Style', value: 'Surface Mounted / In-Pit Installation' },
      { id: 'sl-7', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operation Station', value: 'Pedestal Control Station with Up/Down/Emergency Stop & Foot Switch' },
      { id: 'sl-8', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Hydraulic Cylinders', value: 'Twin Solid Honed Hydraulic Cylinders with Hard Chrome Plated Rams' },
      { id: 'sl-9', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Lifting Time', value: '25 - 35 Seconds Smooth Cycle' },
      { id: 'sl-10', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Electric Motor', value: '2.2 kW / 3.0 HP 3-Phase Induction Motor, ABB / Crompton' },
      { id: 'sl-11', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Hydraulic Valves', value: 'Pilot-Operated Check Valve + Flow Control Descent Valve (Zero Creep)' },
      { id: 'sl-12', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Powerpack Location', value: 'Integral Compact Under-Platform or External Enclosure' },
      { id: 'sl-13', category: 'C. SCISSOR MECHANISM & STRUCTURE', parameter: 'Scissor Arms', value: 'Solid High Tensile Steel Plate IS 2062 Grade with Central Pivot Pins' },
      { id: 'sl-14', category: 'C. SCISSOR MECHANISM & STRUCTURE', parameter: 'Base Frame', value: 'Heavy Duty Structural ISMC Channel Fabricated Base' },
      { id: 'sl-15', category: 'C. SCISSOR MECHANISM & STRUCTURE', parameter: 'Pivot Bushings', value: 'Self-Lubricating Bronze Bushings on All Pivot Shafts' },
      { id: 'sl-16', category: 'C. SCISSOR MECHANISM & STRUCTURE', parameter: 'Safety Maintenance Bars', value: 'Mechanical Maintenance Safety Lock Bars (Dual Stand Struts)' },
      { id: 'sl-17', category: 'C. SCISSOR MECHANISM & STRUCTURE', parameter: 'Total Self Weight', value: '650 Kg approx.' },
      { id: 'sl-18', category: 'D. ELECTRICALS & SAFETY', parameter: 'Power Supply', value: '3 Phase AC 415 V ± 6%, 50 Hz (Single Phase 230V Optional)' },
      { id: 'sl-19', category: 'D. ELECTRICALS & SAFETY', parameter: 'Control Voltage', value: '24 V DC Safe Control Circuit' },
      { id: 'sl-20', category: 'D. ELECTRICALS & SAFETY', parameter: 'Safety Perimeter', value: 'Top Proximity Limit Switch & Safety Anti-Pinch Toe Guard Frame' },
      { id: 'sl-21', category: 'D. ELECTRICALS & SAFETY', parameter: 'Surface Finish', value: 'Shot Blasted, Epoxy Primer & Industrial Blue/Yellow RAL 5015 Finish' }
    ]
  },
  GOODS_LIFT: {
    key: 'GOODS_LIFT',
    label: 'Industrial Goods Lift',
    icon: '🏢',
    categoryTitle: 'INDUSTRIAL GOODS LIFT SPECIFICATIONS MATRIX',
    standardCode: 'AS PER IS 14665 / IS 2062',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84281019',
    defaultRate: 450000,
    defaultBullets: '• Heavy Structural ISMC 150 Guide Mast Tower with High Strength Base Frame\n• Fully Enclosed MS Cage Cabin with Perforated Mesh & Collapsible Landing Gates\n• Dual Wire Ropes / High-Tensile Duplex Leaf Chains with 6:1 Safety Factor\n• Electro-Mechanical Door Interlocks preventing door opening while cage in motion\n• Push Button Call/Send Stations on each floor with Digital Level Indicator',
    installationCharges: 45000,
    installationIncluded: false,
    siteScopeNotes: 'Civil masonry shaft / wall enclosure, floor level civil openings, and 415V 3-phase incoming cable isolator in buyer scope.',
    rows: [
      { id: 'gl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Industrial Heavy Duty Goods Lift / Cage Hoist (Floor-to-Floor)' },
      { id: 'gl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 3000 Kg' },
      { id: 'gl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Floor-to-Floor Travel', value: '7000 mm (G + 1 / G + 2 Floors)' },
      { id: 'gl-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Cage Internal Size (W x D x H)', value: '1800 mm (W) x 1800 mm (D) x 2000 mm (H)' },
      { id: 'gl-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Number of Landings / Stops', value: '2 Stops / 3 Stops' },
      { id: 'gl-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Class of Duty', value: 'Class - II / M4 Industrial Goods Handling Standard' },
      { id: 'gl-7', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Floor Operation', value: 'Push Button Call/Send Stations on Each Floor with Digital Indicator' },
      { id: 'gl-8', category: 'B. HOISTING & TRACTION MACHINE', parameter: 'Hoist Machine Rating', value: '5.5 kW / 7.5 HP Electric Geared Hoist Machine, Bharat Bijlee' },
      { id: 'gl-9', category: 'B. HOISTING & TRACTION MACHINE', parameter: 'Lifting Medium', value: 'Dual Wire Ropes / High-Tensile Duplex Leaf Chains (6:1 Safety Factor)' },
      { id: 'gl-10', category: 'B. HOISTING & TRACTION MACHINE', parameter: 'Lifting Speed', value: '6 to 8 m/min Smooth Lifting Speed' },
      { id: 'gl-11', category: 'B. HOISTING & TRACTION MACHINE', parameter: 'Brake Type', value: 'Fail-Safe Electromagnetic Shoe / Disc Brake with Manual Release' },
      { id: 'gl-12', category: 'C. CABIN & GUIDE STRUCTURE', parameter: 'Cage Cabin Fabrication', value: 'Fully Enclosed Fabricated Steel Cabin with Perforated Mesh & Collapsible Gate' },
      { id: 'gl-13', category: 'C. CABIN & GUIDE STRUCTURE', parameter: 'Vertical Guide Masts', value: 'Heavy Structural ISMC 150 Channels with Machined Guide Tracks' },
      { id: 'gl-14', category: 'C. CABIN & GUIDE STRUCTURE', parameter: 'Guide Shoes / Rollers', value: 'High Precision Mast Guide Rollers with Replaceable Nylon Liners' },
      { id: 'gl-15', category: 'C. CABIN & GUIDE STRUCTURE', parameter: 'Total Deadweight', value: '1800 Kg approx.' },
      { id: 'gl-16', category: 'D. SAFETY & CONTROLS', parameter: 'Landing Door Interlocks', value: 'Electro-Mechanical Interlocks preventing door opening while cage in motion' },
      { id: 'gl-17', category: 'D. SAFETY & CONTROLS', parameter: 'Over-Speed Arrestor', value: 'Mechanical Safety Governor & Cam Lock Arrestor' },
      { id: 'gl-18', category: 'D. SAFETY & CONTROLS', parameter: 'Limit Switches', value: 'Floor Level Limits, Ultimate Over-Travel Limits, Slack Rope Switches' },
      { id: 'gl-19', category: 'D. SAFETY & CONTROLS', parameter: 'VFD Speed Control', value: 'VFD Smooth Jerk-Free Starting & Stopping (Schneider / Yaskawa)' },
      { id: 'gl-20', category: 'D. SAFETY & CONTROLS', parameter: 'Power Supply', value: '3 Phase AC 415 V ± 6%, 50 Hz | Control Voltage: 24 V DC' }
    ]
  },
  FLOOR_CRANE: {
    key: 'FLOOR_CRANE',
    label: 'Hydraulic Floor Crane',
    icon: '🚜',
    categoryTitle: 'HYDRAULIC MOBILE FLOOR CRANE SPECIFICATIONS',
    standardCode: 'AS PER IS 3815 / IS 2062',
    defaultFormat: 'STANDARD',
    defaultHsn: '84261900',
    defaultRate: 85000,
    defaultBullets: '• Heavy-Duty Cantilever / Counterbalanced Mobile Workshop Floor Crane\n• 3-Position Adjustable Telescopic Jib with High Tensile Locking Pins\n• Forged Swiveling Shank Hook with Spring-Loaded Safety Latch IS 3815\n• High-Pressure Quick-Lift Double Acting Hydraulic Hand Pump / Powerpack\n• 360° Rear Swivel Castor Wheels with Foot-Operated Parking Brakes',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready to use on delivery. No civil foundation, electrical installation or rail mounting required.',
    rows: [
      { id: 'fc-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Hydraulic Mobile Floor Crane (Counterbalanced / Cantilever)' },
      { id: 'fc-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg to 2000 Kg (Extendable Jib Capacity)' },
      { id: 'fc-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Hook Height', value: '2500 mm Extended | 1800 mm Retracted' },
      { id: 'fc-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Telescopic Jib Extension', value: '3-Position Telescopic Boom (1200 / 1500 / 1800 mm Reach)' },
      { id: 'fc-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Overall Dimensions', value: 'Overall Length: 1950 mm | Wheelbase: 1400 mm' },
      { id: 'fc-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Class of Duty', value: 'Light to Medium Duty Workshop Floor Maintenance' },
      { id: 'fc-7', category: 'B. HYDRAULIC LIFTING SYSTEM', parameter: 'Lifting Cylinder', value: 'Heavy Duty Single-Acting Honed Hydraulic Ram Cylinder' },
      { id: 'fc-8', category: 'B. HYDRAULIC LIFTING SYSTEM', parameter: 'Hydraulic Pump', value: 'Quick-Lift Double Acting Hand Pump (or 24V DC Electro-Hydraulic Powerpack)' },
      { id: 'fc-9', category: 'B. HYDRAULIC LIFTING SYSTEM', parameter: 'Swivel Hook', value: 'Forged Swivel Hook with Safety Latch IS 3815' },
      { id: 'fc-10', category: 'B. HYDRAULIC LIFTING SYSTEM', parameter: 'Safety Valve', value: 'Pressure Relief Safety Valve & Deadman Lowering Control' },
      { id: 'fc-11', category: 'C. CHASSIS & WHEELS', parameter: 'Chassis Frame', value: 'Heavy Tubular Box Section Chassis with Integrated Counterweight Box' },
      { id: 'fc-12', category: 'C. CHASSIS & WHEELS', parameter: 'Pivot Pillar', value: 'Heavy Duty Pivot Pillar with Dual Needle Thrust Bearings' },
      { id: 'fc-13', category: 'C. CHASSIS & WHEELS', parameter: 'Front Wheels', value: 'High Grade PU Coated Fixed Wheels (Ø 150 mm)' },
      { id: 'fc-14', category: 'C. CHASSIS & WHEELS', parameter: 'Rear Wheels', value: '360° Rear Swivel Castor Wheels (Ø 125 mm) with Foot Parking Brakes' },
      { id: 'fc-15', category: 'C. CHASSIS & WHEELS', parameter: 'Total Self Weight', value: '420 Kg approx. (including counterweight ballast)' },
      { id: 'fc-16', category: 'D. SURFACE TREATMENT', parameter: 'Paint Specification', value: 'Yellow RAL 1003 Powder Coated / Polyurethane Enamel Industrial Finish' }
    ]
  },
  DOCK_LEVELER: {
    key: 'DOCK_LEVELER',
    label: 'Hydraulic Dock Leveler',
    icon: '🚪',
    categoryTitle: 'HYDRAULIC DOCK LEVELER SPECIFICATIONS',
    standardCode: 'AS PER EN 1398 / IS 2062',
    defaultFormat: 'TECHNO_COMMERCIAL',
    defaultHsn: '84289090',
    defaultRate: 285000,
    defaultBullets: '• Heavy-Duty Electro-Hydraulic Dock Leveler with Telescopic / Hinged Lip\n• High-Tensile Chequered Anti-Skid Top Deck IS-2062 Grade Steel\n• Single Push Button Control Station with Automatic Return to Cross-Traffic Position\n• Emergency Hydraulic Velocity Fuse Stopping Platform Instantly upon Truck Departure\n• Molded Heavy-Duty Rubber Dock Bumpers Protecting Loading Dock Wall',
    installationCharges: 25000,
    installationIncluded: false,
    siteScopeNotes: 'Civil dock pit excavation as per AEPL drawing and 415V 3-phase power point in buyer scope.',
    rows: [
      { id: 'dl-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Electro-Hydraulic Pit-Mounted Dock Leveler with Hinged Lip' },
      { id: 'dl-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Capacity', value: '6.0 Ton / 9.0 Ton Axle Load Dynamic Capacity' },
      { id: 'dl-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Dimensions (L x W)', value: '2500 mm (Length) x 2000 mm (Width)' },
      { id: 'dl-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lip Extension Length', value: '400 mm High-Tensile Forged Steel Lip' },
      { id: 'dl-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operating Range', value: '+300 mm Above Dock / -250 mm Below Dock' },
      { id: 'dl-6', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Control Operation', value: 'Single Push Button Control Box with Automatic Auto-Return' },
      { id: 'dl-7', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Hydraulic Cylinders', value: 'Main Deck Cylinder + Secondary Lip Operating Cylinder' },
      { id: 'dl-8', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Powerpack Motor', value: '1.5 kW 3-Phase Induction Motor, Bucher / Hydrapp' },
      { id: 'dl-9', category: 'B. HYDRAULIC POWER SYSTEM', parameter: 'Emergency Safety Valve', value: 'Hydraulic Velocity Fuse Lock Stopping Deck Instantly' },
      { id: 'dl-10', category: 'C. DECK STRUCTURE & SAFETY', parameter: 'Top Deck Plate', value: '6 mm High-Tensile Anti-Skid Chequered Steel Plate IS-2062' },
      { id: 'dl-11', category: 'C. DECK STRUCTURE & SAFETY', parameter: 'Longitudinal Beams', value: 'L-Beam Reinforced Substructure with Lateral Flexibility (Tilt 100mm)' },
      { id: 'dl-12', category: 'C. DECK STRUCTURE & SAFETY', parameter: 'Toe Guards', value: 'Full Operating Range Sliding Yellow Toe Guards' },
      { id: 'dl-13', category: 'C. DECK STRUCTURE & SAFETY', parameter: 'Dock Bumpers', value: 'Pair of Heavy Duty Molded Polyurethane / Rubber Bumpers' },
      { id: 'dl-14', category: 'C. DECK STRUCTURE & SAFETY', parameter: 'Power Supply', value: '3 Phase AC 415 V ± 6%, 50 Hz | Control Circuit: 24 V DC' }
    ]
  },
  DRUM_HANDLER: {
    key: 'DRUM_HANDLER',
    label: 'Drum Lifter & Tilter',
    icon: '🛢️',
    categoryTitle: 'HYDRAULIC DRUM LIFTER & ROTATOR SPECIFICATIONS',
    standardCode: 'AS PER IS 2062 / EN 1757',
    defaultFormat: 'STANDARD',
    defaultHsn: '84279000',
    defaultRate: 115000,
    defaultBullets: '• Multi-Functional Hydraulic Drum Clamping, Lifting & 360° Tilting / Rotating\n• Compatible with 210 Litre Standard Steel, Plastic & Fiber Drums\n• Heavy-Duty Geared Rotation Drive with Hand Wheel / Chain for Precise Pouring\n• High-Pressure Hydraulic Clamping Jaws with Oil-Resistant Rubber Pads\n• Polyurethane Wheels with Dual Floor Locks for Safe Pouring Operation',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Ready to operate on delivery. Operates on level industrial floor.',
    rows: [
      { id: 'dh-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Type', value: 'Hydraulic Mobile Drum Lifter, Clamper & 360° Tilter' },
      { id: 'dh-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '350 Kg / 500 Kg' },
      { id: 'dh-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height (Drum Bottom)', value: '1600 mm / 2500 mm (For Pouring into Reactors & Vats)' },
      { id: 'dh-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Compatible Drum Sizes', value: 'Standard 210 Litre (55 Gallon) Steel, Plastic HDPE & Fiber Drums' },
      { id: 'dh-5', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rotation Angle', value: '360° Continuous Rotation with Self-Locking Worm Gearbox' },
      { id: 'dh-6', category: 'B. HYDRAULIC & ROTATION SYSTEM', parameter: 'Drum Clamping Action', value: 'Hydraulic / Screw Clamp with Anti-Slip Molded Rubber Pads' },
      { id: 'dh-7', category: 'B. HYDRAULIC & ROTATION SYSTEM', parameter: 'Hydraulic Lift', value: 'Heavy Duty Foot Pedal / Tiller Handle Hydraulic Ram' },
      { id: 'dh-8', category: 'B. HYDRAULIC & ROTATION SYSTEM', parameter: 'Rotation Drive', value: 'Hand Wheel / Chain Driven Heavy Duty Worm Reduction Gear' },
      { id: 'dh-9', category: 'C. CHASSIS & WHEELS', parameter: 'Straddle Leg Width', value: 'Wide Straddle Base Accommodating Drum from Pallet Corner' },
      { id: 'dh-10', category: 'C. CHASSIS & WHEELS', parameter: 'Wheels & Brakes', value: 'Polyurethane Steering Wheels with Dual Foot Parking Brakes' },
      { id: 'dh-11', category: 'C. CHASSIS & WHEELS', parameter: 'Total Self Weight', value: '175 Kg approx.' },
      { id: 'dh-12', category: 'C. CHASSIS & WHEELS', parameter: 'Surface Finish', value: 'Chemical Resistant Epoxy Primer & Polyurethane Yellow RAL 1003' }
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
    defaultBullets: '• Customized Engineering Design as per Client Technical Requirements\n• Fabricated from Prime Quality Mild Steel IS-2062 / High-Tensile Structural Steel\n• Equipped with Industrial Hydraulic / Electrical Control Automation\n• Fully Tested & Calibrated at Aguatech Wagholi Plant Prior to Dispatch',
    installationCharges: 0,
    installationIncluded: true,
    siteScopeNotes: 'Site scope and utilities as per approved general arrangement drawing.',
    rows: [
      { id: 'c-1', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Equipment Name / Model', value: 'Custom Engineered Material Handling System' },
      { id: 'c-2', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: 'As per Customer Specification' },
      { id: 'c-3', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Major Dimensions', value: 'Customized as per site GA drawing' },
      { id: 'c-4', category: 'A. EQUIPMENT OVERVIEW', parameter: 'Mode of Operation', value: 'Semi-Automatic / Contactor Logic / Push Button' },
      { id: 'c-5', category: 'B. TECHNICAL SPECIFICATIONS', parameter: 'Power Unit / Drive', value: 'Hydraulic Powerpack / Geared Motor' },
      { id: 'c-6', category: 'B. TECHNICAL SPECIFICATIONS', parameter: 'Structural Material', value: 'Mild Steel IS-2062 Grade / Structural Channels' },
      { id: 'c-7', category: 'B. TECHNICAL SPECIFICATIONS', parameter: 'Safety Features', value: 'Overload Protection, Safety Limit Switches, Emergency Stop' },
      { id: 'c-8', category: 'B. TECHNICAL SPECIFICATIONS', parameter: 'Surface Finish', value: 'Epoxy Primer & Synthetic Enamel Finish' }
    ]
  }
};

// Aliases for legacy code
export const STACKER_PRESET = PRESET_MAP.ELECTRIC_STACKER;
export const CRANE_PRESET = PRESET_MAP.CRANE;
export const SCISSOR_LIFT_PRESET = PRESET_MAP.SCISSOR_LIFT;
export const GOODS_LIFT_PRESET = PRESET_MAP.GOODS_LIFT;
export const FLOOR_CRANE_PRESET = PRESET_MAP.FLOOR_CRANE;

/**
 * Accurately detects the exact product type and loads the relevant specifications.
 * Ensures a "Hand Pallet Truck" is never mistaken for an "Electric Stacker"!
 */
export function detectPresetForProduct(productName: string): ProductPreset {
  const lower = (productName || '').toLowerCase().trim();

  // 1. Hand Pallet Truck / Manual Pallet Truck (High Priority Check!)
  if (
    lower.includes('hand pallet') || 
    lower.includes('manual pallet') || 
    lower.includes('pallet truck') || 
    lower.includes('hpt') ||
    lower.includes('hydraulic pallet truck') ||
    (lower.includes('pallet') && !lower.includes('stacker'))
  ) {
    const preset = { ...PRESET_MAP.HAND_PALLET_TRUCK };
    preset.rows = preset.rows.map(r => ({ ...r }));
    
    // Check if 2 Ton or 2.5 Ton or 3 Ton or 5 Ton
    if (lower.includes('2 ton') || lower.includes('2000 kg') || lower.includes('2t')) {
      preset.defaultRate = 27500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '2000 Kg (2.0 Ton)' } : r);
    } else if (lower.includes('2.5 ton') || lower.includes('2500 kg') || lower.includes('2.5t') || lower.includes('3 ton') || lower.includes('3000 kg')) {
      preset.defaultRate = 32500;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '2500 Kg to 3000 Kg' } : r);
    } else if (lower.includes('5 ton') || lower.includes('5000 kg')) {
      preset.defaultRate = 58000;
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '5000 Kg (5.0 Ton Heavy Duty)' } : r);
    }
    return preset;
  }

  // 2. Manual Stacker (Pedestrian)
  if (lower.includes('manual stacker') || lower.includes('hydraulic stacker') || lower.includes('hand stacker')) {
    const preset = { ...PRESET_MAP.MANUAL_STACKER };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // 3. Electric Stacker / BOPT / Walkie Stacker
  if (
    lower.includes('electric stacker') || 
    lower.includes('bopt') || 
    lower.includes('battery stacker') || 
    lower.includes('walkie stacker') || 
    lower.includes('reach truck') ||
    lower.includes('stacker')
  ) {
    const preset = { ...PRESET_MAP.ELECTRIC_STACKER };
    preset.rows = preset.rows.map(r => ({ ...r }));
    if (lower.includes('500 kg') || lower.includes('500kg')) {
      preset.rows = preset.rows.map(r => r.parameter === 'Rated Safe Working Load' ? { ...r, value: '500 Kg (Rated Safe Working Load)' } : r);
    }
    return preset;
  }

  // 4. Drum Handler / Rotator / Lifter
  if (lower.includes('drum') || lower.includes('barrel')) {
    const preset = { ...PRESET_MAP.DRUM_HANDLER };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // 5. Dock Leveler
  if (lower.includes('dock leveler') || lower.includes('dock leveller') || lower.includes('dock')) {
    const preset = { ...PRESET_MAP.DOCK_LEVELER };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // 6. Hydraulic Scissor Lift Table
  if (lower.includes('scissor') || lower.includes('lift table') || lower.includes('aerial platform')) {
    const preset = { ...PRESET_MAP.SCISSOR_LIFT };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // 7. Industrial Goods Lift / Cage Hoist
  if (lower.includes('goods lift') || lower.includes('cage hoist') || lower.includes('elevator')) {
    const preset = { ...PRESET_MAP.GOODS_LIFT };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // 8. Hydraulic Floor Crane (Mobile)
  if (lower.includes('floor crane') || lower.includes('mobile crane') || lower.includes('workshop crane') || lower.includes('cantilever crane')) {
    const preset = { ...PRESET_MAP.FLOOR_CRANE };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // 9. Cranes (EOT, Gantry, Jib, Hoist)
  if (lower.includes('crane') || lower.includes('gantry') || lower.includes('eot') || lower.includes('hoist') || lower.includes('girder')) {
    const preset = { ...PRESET_MAP.CRANE };
    preset.rows = preset.rows.map(r => ({ ...r }));
    return preset;
  }

  // Fallback to Hand Pallet Truck if pallet, else Custom
  if (lower.includes('pallet')) {
    return { ...PRESET_MAP.HAND_PALLET_TRUCK };
  }
  return { ...PRESET_MAP.CUSTOM };
}

/**
 * Normalizes any saved specifications JSON into a clean FlexibleTechnicalSpecs object.
 * Handles both the new dynamic format and legacy crane-matrix formats.
 */
export function normalizeFlexibleSpecs(specificationsNotes?: string, productName?: string): FlexibleTechnicalSpecs {
  const fallbackPreset = detectPresetForProduct(productName || '');

  if (!specificationsNotes || specificationsNotes.trim() === '') {
    return {
      formatPreference: fallbackPreset.defaultFormat,
      templateKey: fallbackPreset.key,
      productCategoryTitle: fallbackPreset.categoryTitle,
      standardCode: fallbackPreset.standardCode,
      rows: fallbackPreset.rows,
      installationCharges: fallbackPreset.installationCharges,
      installationIncluded: fallbackPreset.installationIncluded,
      siteScopeNotes: fallbackPreset.siteScopeNotes
    };
  }

  try {
    const parsed = JSON.parse(specificationsNotes);

    // If it's already the new flexible format with rows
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
        clientScopeList: parsed.clientScopeList
      };
    }

    // If it's the old fixed TechnicalSpecsMatrix format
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
        siteScopeNotes: parsed.siteScopeNotes || fallbackPreset.siteScopeNotes
      };
    }
  } catch (e) {
    // String notes fallback
    return {
      formatPreference: fallbackPreset.defaultFormat,
      templateKey: fallbackPreset.key,
      productCategoryTitle: fallbackPreset.categoryTitle,
      standardCode: fallbackPreset.standardCode,
      rows: fallbackPreset.rows,
      installationCharges: fallbackPreset.installationCharges,
      installationIncluded: fallbackPreset.installationIncluded,
      siteScopeNotes: specificationsNotes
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
    siteScopeNotes: fallbackPreset.siteScopeNotes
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

export function parseItemSpecs(specsJson?: string): { technicalScope?: string, uom?: string, itemDeliveryRemark?: string } {
  if (!specsJson) return {};
  try {
    const parsed = JSON.parse(specsJson);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return { technicalScope: specsJson };
  }
}
