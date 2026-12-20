import { prisma } from '../db';
import { DispatchQueueService } from './dispatchQueueService';
import { EmailThreadService } from './emailThreadService';
import { renderQuotedOriginalThread } from './threadFormatter';
import { UserMailboxService } from './userMailboxService';
import {
  EquipmentMatcherService,
  MatchedEquipmentModel,
  ExtractedInquirySpecs
} from './equipmentMatcherService';

export interface ProductTechProfile {
  categoryKey: string;
  categoryLabel: string;
  catalogUrl: string;
  catalogTitle: string;
  tradeIndiaUrl: string;
  tradeIndiaTitle: string;
  indiaMartUrl: string;
  indiaMartTitle: string;
  keyProductsListed: Array<{
    title: string;
    specsHighlight: string;
    tradeIndiaUrl?: string;
    indiaMartUrl?: string;
  }>;
  standardSpecs: {
    capacityRange: string;
    liftHeightRange: string;
    platformDimensions: string;
    powerPack: string;
    safetyFeatures: string[];
    structureGrade: string;
    finish: string;
  };
  questionnaire: string[];
}

export const PRODUCT_TECH_PROFILES: Record<string, ProductTechProfile> = {
  GOODS_LIFT: {
    categoryKey: 'GOODS_LIFT',
    categoryLabel: 'Industrial Goods Lift & Mezzanine Floor Lift',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-goods-lifts-specifications.pdf',
    catalogTitle: 'Aguatech Industrial Goods & Mezzanine Lifts Technical Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/electro-hydraulic-goods-lift-c12339448.html',
    tradeIndiaTitle: 'Electro-Hydraulic Goods Lift on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/goods-lift.html#2850499974733',
    indiaMartTitle: 'Hydraulic Goods Lifts on IndiaMART',
    keyProductsListed: [
      {
        title: 'Electro-Hydraulic Goods Lift',
        specsHighlight: '250kg to 5000kg SWL, Dual Wire Rope Anti-Drop Safety, Up to 12m Travel',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/electro-hydraulic-goods-lift-c12339448.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/goods-lift.html#2850499974733'
      },
      {
        title: 'Factory Goods Lift & Mezzanine Cargo Lift',
        specsHighlight: 'IS-2062 Grade Steel Mast, Interlocked Landing Gates, Italian Hydraulic Power Pack',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/goods-lift.html#2859519404030'
      }
    ],
    standardSpecs: {
      capacityRange: '250 Kg to 5,000 Kg (Heavy Duty Industrial & Service Lifts)',
      liftHeightRange: 'Up to 12 Meters (Custom Floor-to-Floor Travel per Site Layout)',
      platformDimensions: 'Custom fabricated (Standard: 1500mm x 1500mm to 3000mm x 3000mm)',
      powerPack: 'Integrated Yuken / European Hydraulic Power Pack (3 HP to 15 HP, 415V 3-Phase)',
      safetyFeatures: [
        'Dual wire-rope anti-drop safety arrestor system (Instant lock on rope failure)',
        'Hose-burst velocity fuse at cylinder base to prevent uncommanded descent',
        'Electrical interlocked landing doors (Machine cannot move unless all gates are locked)',
        'Emergency stop push-buttons and manual lowering bypass valve during power cut',
        'Limit switches with over-travel emergency safety cutoff'
      ],
      structureGrade: 'Heavy IS-2062 Grade-A structural steel columns & guided rail mast',
      finish: 'Shot-blasted, anti-corrosive zinc phosphate epoxy primer + Polyurethane top coat'
    },
    questionnaire: [
      'What is your required Safe Working Load (payload capacity, e.g. 500 Kg, 1 Ton, 2 Ton, 3 Ton, 5 Ton)?',
      'What are the required working platform dimensions (Usable Width x Length in mm or feet)?',
      'What is the total travel/lifting height required and number of stops (Ground + How many floors)?',
      'What is the primary purpose and nature of goods to be moved (e.g. pallets, trollies, crates, heavy machine dies)?',
      'Do you require Manual push landing gates or motorized automatic electrical landing doors?',
      'Is there a civil pit available at ground floor (approx. 300mm–450mm depth), or do you require a pitless lift with entry ramp?',
      'Is the installation location indoor factory floor or outdoor exposed to weather, and is 415V 3-Phase power available?'
    ]
  },

  SCISSOR_LIFT: {
    categoryKey: 'SCISSOR_LIFT',
    categoryLabel: 'Hydraulic Scissor Lift Table, Mobile Platform & Aerial Work Platform',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-hydraulic-scissor-lifts.pdf',
    catalogTitle: 'Aguatech Hydraulic Scissor Lift Systems & Work Platform Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/powered-scissor-lift-table-c12339439.html',
    tradeIndiaTitle: 'Powered Scissor Lift Table on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-scissor-lift.html#2850362981548',
    indiaMartTitle: 'Hydraulic Scissor Lift on IndiaMART',
    keyProductsListed: [
      {
        title: 'Powered Scissor Lift Table (1200x800 mm, 500 kg Capacity)',
        specsHighlight: 'Powder Coated Steel, Anti-Slip Platform, Electric Powered, Safety Trip Perimeter',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/powered-scissor-lift-table-c12339439.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-scissor-lift.html#2850499992497'
      },
      {
        title: 'Scissor Lift Table Mobile (1000x500 mm, 1500 mm Height)',
        specsHighlight: 'Heavy-Duty Steel, Manual Hydraulic with Foot Pump, Mobile on PU Wheels, Safety Lock',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/scissor-lift-table-c12339438.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-scissor-lift.html#2850499905697'
      },
      {
        title: 'Self-Propelled Scissor Lift & Traction High Rise Scissor Lift',
        specsHighlight: 'Battery Driven Traction Motor, Extended Platform, Proportional Joystick Controls',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/self-propelled-scissor-lift-c12339454.html'
      },
      {
        title: 'Double & Single Mast Aerial Work Platform (MEWP)',
        specsHighlight: 'Aluminium Alloy Mast, Compact 142x82x198 cm Footprint, 10m to 14m Working Height',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/double-mast-aerial-work-platform-c12339464.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/high-raised-lift.html#2850500032097'
      },
      {
        title: 'Articulated & Telescopic Boom Lift',
        specsHighlight: '360° Rotating Turntable Platform, High Reach Articulated Knuckle Boom',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/articulated-boom-lift-c12339554.html'
      }
    ],
    standardSpecs: {
      capacityRange: '150 Kg to 2,000 Kg (Scissor Lift Tables) | 230 Kg to 1,000 Kg (Aerial Scissor Platforms)',
      liftHeightRange: 'Tables: up to 7.5m | Aerial Scissor / Boom Platforms: 6.5m to 20m',
      platformDimensions: 'Standard: 1200 x 800mm up to 4000 x 2500mm with anti-skid chequered plate',
      powerPack: 'Integrated compact hydraulic power pack with 24V DC battery or 415V 3-Phase AC motor',
      safetyFeatures: [
        'Safety anti-pinch perimeter trip bar around table edge',
        'Hydraulic velocity fuse valve to lock cylinder in event of pipe rupture',
        'Removable tubular safety handrails with entry safety gate and kick-plates',
        'Mechanical maintenance support safety chocks for service personnel protection'
      ],
      structureGrade: 'Laser-cut high-tensile ST-52 steel scissor arms with phosphor bronze pivot bushings',
      finish: 'Shot-blasted industrial epoxy primer with scratch-resistant polyurethane finish'
    },
    questionnaire: [
      'What is your required Safe Working Load (target payload capacity, e.g. 350 Kg, 500 Kg, 1 Ton, 2 Ton)?',
      'What are the required working platform / table dimensions (Length x Width in mm or feet)?',
      'What is the required closed/collapsed height and maximum raised working height?',
      'Do you require Manual Hydraulic Foot Pump, Electro-Hydraulic (415V 3-Phase / 230V AC), or Battery Electric / Self-Propelled drive?',
      'What is the primary purpose of equipment (e.g. pallet loading/unloading, machine feeding, mezzanine floor transfer, or aerial maintenance)?',
      'Is the lift intended for stationary pit mounting (flush with floor), floor surface mounting, or mobile on wheels with towing handle?',
      'Do you require removable safety handrails, collapsible safety bellows/skirt, or rotating turntable top?'
    ]
  },

  DOCK_LEVELER: {
    categoryKey: 'DOCK_LEVELER',
    categoryLabel: 'Electro-Hydraulic Dock Leveler & Container Loading Ramp',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-hydraulic-dock-levelers.pdf',
    catalogTitle: 'Aguatech Loading Dock Equipment & Hydraulic Levelers Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/electro-hydraulic-dock-leveler-c12339449.html',
    tradeIndiaTitle: 'Electro-Hydraulic Dock Leveler on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2850499980133',
    indiaMartTitle: 'Hydraulic Dock Leveler on IndiaMART',
    keyProductsListed: [
      {
        title: 'Electro-Hydraulic Dock Leveler (2700x2100 mm, 10,000 kg Capacity)',
        specsHighlight: 'MS Chequered Platform, Panel Mounted Control, Velocity Fuse Safety, Heavy Dock Bumpers',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/electro-hydraulic-dock-leveler-c12339449.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2850499980133'
      },
      {
        title: 'Loading Unloading Platforms Or Docks (Up to 10 Ton Capacity)',
        specsHighlight: 'Mild Steel, Blue Powder Coated, Semi-Automatic & Manual, Anti-Slip Surface',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/loading-unloading-platforms-or-docks-c12155791.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2853150681230'
      },
      {
        title: 'Mobile Hydraulic Dock Ramp for Container Loading',
        specsHighlight: 'Towable Yard Ramp, Hydraulic Height Adjustment, Serrated Grating for Forklift Traction',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/dock-leveler.html#2850499984288'
      }
    ],
    standardSpecs: {
      capacityRange: '2 Ton to 10 Ton Dynamic Loading Capacity (Standard 10,000 Kg Dock Leveler / Yard Ramp)',
      liftHeightRange: '+300mm above dock level / -250mm below dock level',
      platformDimensions: 'Standard Pit Size: 2000mm/2100mm Width x 2500mm/2700mm Length x 600mm Depth',
      powerPack: 'Compact single-button hydraulic power pack operating main deck cylinder and lip cylinder',
      safetyFeatures: [
        'Emergency stop velocity fuse to prevent platform drop if truck drives off prematurely',
        'Full-range telescopic toe guards on both sides for operator foot safety',
        'High-density laminated heavy molded rubber dock bumper blocks (Pair included)',
        'Maintenance safety support strut for safe pit maintenance'
      ],
      structureGrade: 'High-strength chequered anti-skid top deck with heavy longitudinal I-beam reinforcing ribs',
      finish: 'Weather-proof industrial epoxy finish with high-visibility safety stripes'
    },
    questionnaire: [
      'What is the maximum dynamic rolling load capacity (Forklift tare weight + heaviest loaded pallet, e.g. 2 Ton, 6 Ton, 10 Ton)?',
      'What are the required platform dimensions (Standard 2000mm / 2100mm Width x 2500mm / 2700mm Length, or custom)?',
      'What is your warehouse finished dock height from yard road level (standard 1200mm–1300mm), and range of visiting truck bed heights?',
      'Do you require Electro-Hydraulic push-button operation or Mechanical Spring Counterbalanced operation?',
      'What is the purpose and type of visiting vehicles (standard 20ft/40ft containers, high-bed trucks, or smaller commercial tempos)?',
      'Do you have an existing civil dock pit constructed, or do you require civil pit drawing specifications from us? (Hinged Lip vs Telescopic Lip)?'
    ]
  },

  PALLET_TRUCK: {
    categoryKey: 'PALLET_TRUCK',
    categoryLabel: 'Hand Pallet Truck, Electric Walkie & Stainless Steel Pallet Truck',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-hand-pallet-trucks.pdf',
    catalogTitle: 'Aguatech Industrial Hand & Electric Pallet Trucks Technical Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/handpallet-truck-c12155780.html',
    tradeIndiaTitle: 'Handpallet Truck on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/pallet-truck.html#2850362981430',
    indiaMartTitle: 'Hand Pallet Truck on IndiaMART',
    keyProductsListed: [
      {
        title: 'Handpallet Truck (Mild Steel, 1150x540 mm, 2500 Kg Lift Capacity)',
        specsHighlight: 'Yellow Finish, Ergonomic Handle, Tandem Polyurethane Wheels, Leak-Proof Cast Pump',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/handpallet-truck-c12155780.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/pallet-truck.html#2850362981430'
      },
      {
        title: 'Electric Pallet Truck (1150mm Fork Length, 48V Lithium-Ion, 2000kg)',
        specsHighlight: '48V Li-Ion Battery, DC Drive Motor, Walkie Type, Electromagnetic Braking',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/electric-pallet-truck-c12339435.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/pallet-truck.html#2850499890812'
      },
      {
        title: 'Semi Electric Pallet Truck & Battery Operated Pallet Truck',
        specsHighlight: 'Electric Drive & Manual Pump, 1500kg-2000kg Capacity, Compact Chassis for Tight Aisles',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/semi-electric-pallet-truck-c12339433.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/pallet-truck.html#2850499871255'
      },
      {
        title: 'Stainless Steel Pallet Truck (SS304, 1150x520x1220mm, 2500kg Load)',
        specsHighlight: 'Electropolished SS304 Body, Sealed Quick Lift Hydraulic Pump, Pharma & Food Grade',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/stainless-steel-pallet-truck-c12339428.html'
      },
      {
        title: 'Reel Carrier Pallet Truck (965mm Width, 1000kg Capacity)',
        specsHighlight: 'Cradle Profile for Paper Rolls, Cable Drums, and Cylindrical Loads',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/reel-carrier-pallet-truck-c12339430.html'
      },
      {
        title: 'Long Fork & Low-Profile Pallet Truck',
        specsHighlight: 'Fork lengths up to 2000mm / Lowered profile down to 55mm for low clearance pallets',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/long-fork-hand-pallet-truck-c12339429.html'
      }
    ],
    standardSpecs: {
      capacityRange: '1,000 Kg to 5,000 Kg Safe Working Load (Standard 2,500 Kg)',
      liftHeightRange: 'Lowered fork height: 85mm–90mm (55mm Low-Profile); Raised fork height: 190mm–200mm',
      platformDimensions: 'Standard 550mm x 1150mm (Euro) or 685mm x 1220mm (Standard Indian pallets)',
      powerPack: 'Leak-proof monolithic cast hydraulic pump with hard-chromed piston ram / 48V Li-Ion drive',
      safetyFeatures: [
        'Integrated internal overload bypass valve protecting hydraulic seals',
        'Entry and exit guide rollers on fork tips for smooth pallet entry without jamming',
        '3-position ergonomic control lever (Lift, Neutral, Lower) with fingertip feather-touch release'
      ],
      structureGrade: 'Robotic welded heavy gauge steel chassis with reinforced push rods',
      finish: 'Polyurethane (PU) wheels for epoxy floor protection or ultra-durable Nylon wheels for rough concrete'
    },
    questionnaire: [
      'What is the required Safe Working Load capacity (2.0 Ton, 2.5 Ton, 3.0 Ton, or 5.0 Ton Heavy Duty)?',
      'What fork dimensions / platform size do you require: Standard Narrow (550 x 1150 mm) or Wide (685 x 1220 mm) or Custom length?',
      'What is the required lowered / closed fork height (standard 85 mm, or low-profile 55 mm for low clearance pallets)?',
      'Do you prefer Manual Hand Pallet Truck (hydraulic hand pump) or Battery Electric Walkie Pallet Truck (BOPT / Li-Ion)?',
      'What is the primary purpose and operating floor type (epoxy coated requiring PU wheels vs rough concrete requiring Nylon wheels)?',
      'Do you require specialized Stainless Steel SS-304 construction (for pharma/food cleanrooms) or standard powder-coated mild steel?'
    ]
  },

  STACKER: {
    categoryKey: 'STACKER',
    categoryLabel: 'Full Electric Stacker, Counterbalance & Reach Truck',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/stakon-full-catalog-2026.pdf',
    catalogTitle: 'Aguatech Warehouse Stackers & Reach Trucks Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/walkie-full-electric-stacker-c12339518.html',
    tradeIndiaTitle: 'Walkie Full Electric Stacker on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/electric-stacker.html#2851518326873',
    indiaMartTitle: 'Full Electric Stacker on IndiaMART',
    keyProductsListed: [
      {
        title: 'Walkie Full Electric Stacker (1000kg to 2000kg)',
        specsHighlight: 'Motorized Drive & Motorized Lift, Ergonomic Tiller Head, Regenerative Electronic Braking',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/walkie-full-electric-stacker-c12339518.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/electric-stacker.html#2851518326873'
      },
      {
        title: 'Counter Balance Electric Stacker',
        specsHighlight: 'No Outrigger Straddle Legs Needed, Can Pick Both Open & Closed Bottom Pallets',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/electric-stacker.html#2850499929930'
      },
      {
        title: 'Electric Reach Stacker & Narrow Aisle Reach Trucks (1,200 Kg to 2,000 Kg, up to 11.5m Reach)',
        specsHighlight: 'Scissors Reach Mast, AC Traction Motor, Electronic Steering, High Warehouse Racking Reach',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/electric-reach-stacker-c12155784.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/reach-truck.html#2850499961655'
      },
      {
        title: 'Semi Electric & Hydraulic Manual Stacker',
        specsHighlight: 'Manual Pull with Hydraulic Electric Battery Lift, Low Cost Stacking Solution',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/semi-electric-stacker-c12339517.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/manual-stacker.html#2850499913062'
      },
      {
        title: 'Electric Forklift & Electric Tow Truck',
        specsHighlight: 'Sit-On / Stand-On Industrial Yard Forklift, Heavy Duty Pneumatic/Solid Rubber Tires',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/electric-tow-truck-c12339524.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/electric-forklift.html#2850499965355'
      }
    ],
    standardSpecs: {
      capacityRange: '1,000 Kg to 2,000 Kg (Max 2.5 Ton on select heavy-duty models) at 500mm / 600mm load center',
      liftHeightRange: '1.6 Meters (Single Mast) up to 11.5 Meters (Duplex / Triplex / Moving-Mast Reach)',
      platformDimensions: 'Standard Fork Length: 1150mm; Adjustable outer fork spread: 300mm to 750mm',
      powerPack: 'Heavy-duty 24V/48V traction battery with Curtis AC controller and smart industrial charger',
      safetyFeatures: [
        'Automatic belly button reverse safety switch on tiller head',
        'Overload relief bypass valve preventing lifting beyond rated capacity',
        'Mechanical & electromagnetic fail-safe parking brakes',
        'High-visibility transparent polycarbonate safety mast shield'
      ],
      structureGrade: 'High-strength C-section mast steel with precision heavy guide rollers',
      finish: 'Industrial electrostatic powder coating for maximum abrasion resistance'
    },
    questionnaire: [
      'What is the maximum load capacity / weight of pallets to be lifted (e.g. 1.0 Ton, 1.5 Ton, 2.0 Ton)?',
      'What is the maximum required lifting / stacking height (e.g. 1.6m, 2.5m, 3.0m, 3.5m, 4.5m, 6.0m)?',
      'What is the closed mast height clearance limit in your facility (doorway / ceiling height)?',
      'Do you require Manual Hand Stacker, Semi-Electric (manual push + electric lift), or Full Electric (battery drive + battery lift)?',
      'What is the primary purpose (e.g. warehouse rack stacking, loading/unloading trucks, machine feeding) and narrowest aisle turning width?',
      'What type of pallets do you use: Open-bottom (Euro pallets) or Closed-bottom with cross boards (requires wrap-over/counterbalance/straddle forks)?'
    ]
  },

  DRUM_HANDLING: {
    categoryKey: 'DRUM_HANDLING',
    categoryLabel: 'Drum-Barrel Stacker Cum Tilter, Grab & Shifter',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-drum-handling-equipment.pdf',
    catalogTitle: 'Aguatech Drum Handling & Barrel Tilter Equipment Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/drum-stacker-cum-tilter-c12339465.html',
    tradeIndiaTitle: 'Drum Stacker Cum Tilter on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/drum-handling-equipment.html#2850500049097',
    indiaMartTitle: 'Drum Handling Equipment on IndiaMART',
    keyProductsListed: [
      {
        title: 'Drum Stacker Cum Tilter (Ergonomic Manual / Hydraulic)',
        specsHighlight: 'Clamps, Lifts, Transports and Rotates standard 210 Litre Steel/Plastic drums 360°',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/drum-stacker-cum-tilter-c12339465.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/drum-handling-equipment.html#2850500049097'
      },
      {
        title: 'Drum-Barrel Grabs (Mechanical Grip, 100 kg to 500 kg Capacity)',
        specsHighlight: 'Automatic Beak Grip System, Clamps Drum Lip Automatically When Lifted',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/drum-barrel-grabs-c12155778.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/drum-handling-equipment.html#2850500073662'
      },
      {
        title: 'Drum Barrel Shifter & Drum-Barrel Stacker Cum Lifter',
        specsHighlight: 'Manual / Hydraulic Drum Dolly, Easy Roll Transfer in Chemical & Solvent Plants',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/drum-barrel-shifter-c12155777.html',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/drum-handling-equipment.html#2850500062091'
      }
    ],
    standardSpecs: {
      capacityRange: '300 Kg to 600 Kg (Standard 210L / 55 Gallon Drums)',
      liftHeightRange: 'Floor rolling level up to 2.8 Meters stacking height',
      platformDimensions: 'Curved clamp jaw with positive locking chain or beak mechanism',
      powerPack: 'Manual hydraulic foot pump or 12V DC battery electro-hydraulic lift',
      safetyFeatures: [
        'Rotational worm gear brake holding drum steady at any pouring angle',
        'Positive mechanical grip preventing drum slippage during transit',
        'Wheel steering brake preventing unintended roll on warehouse ramps'
      ],
      structureGrade: 'Rigid welded structural steel tubular and C-channel frame',
      finish: 'Chemical-resistant polyurethane coating for solvent and acid environments'
    },
    questionnaire: [
      'What is the maximum weight of drums to be handled (e.g. 300 Kg, 350 Kg, 600 Kg)?',
      'What is the required maximum lifting / stacking height (e.g. floor rolling level, truck bed 1.2m, or rack shelf 2.8m)?',
      'Do you prefer Manual Hydraulic foot pump or Battery Electric electro-hydraulic lift?',
      'What is the primary purpose: Horizontal shifting & transporting only, vertical lifting, or 360° tilting/pouring for liquid decanting?',
      'What type of drums are you handling: 210 Litre standard M.S. Steel drums, HDPE Plastic drums, or Fibre drums?'
    ]
  },

  CRANE: {
    categoryKey: 'CRANE',
    categoryLabel: 'Heavy Industrial Crane (Jib Crane / Double Girder EOT / XY-Rail)',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-industrial-cranes-specifications.pdf',
    catalogTitle: 'Aguatech Heavy Duty Cranes & Hoist Engineering Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/products/lifting-cranes-c12155790.html',
    tradeIndiaTitle: 'Lifting Cranes on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/',
    indiaMartTitle: 'Aguatech Crane Range on IndiaMART',
    keyProductsListed: [
      {
        title: 'Industrial Lifting Cranes (Mild Steel, 2 Ton SWL, Adjustable Boom)',
        specsHighlight: 'Manual & Hydraulic Operation, Mobile Heavy Castors, Telescopic Jib Boom',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/lifting-cranes-c12155790.html'
      },
      {
        title: 'XY-Rail Crane & Workstation Jib Crane',
        specsHighlight: 'Smooth Overhead Profile Track, Low Friction Ball Bearing Trolleys',
        tradeIndiaUrl: 'https://www.tradeindia.com/products/xy-rail-crane-c12339495.html'
      },
      {
        title: 'Double Girder & Single Girder EOT Cranes',
        specsHighlight: 'Standard Models up to 5.0 Ton SWL (Custom engineered per bay specification), Radio Remote / Pendant Controlled'
      }
    ],
    standardSpecs: {
      capacityRange: '500 Kg to 5.0 Ton Standard SWL (Custom engineered per requirement)',
      liftHeightRange: '3 Meters to 15 Meters under hook',
      platformDimensions: 'Arm Radius: 2.5m to 8m (Jib) / Bay Span: 6m to 32m (EOT)',
      powerPack: 'Electric wire rope hoist / Hydraulic power slewing unit with electro-magnetic fail-safe disc brake',
      safetyFeatures: [
        'Overload safety limiter with audio-visual cutoff alarm',
        'Upper and lower hook limit switches for hoist travel',
        'Fail-safe electro-magnetic disc brakes on all motions',
        'Emergency mushroom stop on pendant and dual radio remote transmitter'
      ],
      structureGrade: 'High-tensile box girder / heavy ISMB column with CNC plate machining',
      finish: 'High-visibility industrial golden-yellow safety finish with black warning chevrons'
    },
    questionnaire: [
      'What is the maximum Safe Working Load (SWL) lifting capacity required at hook (e.g. 500 Kg, 1 Ton, 2 Ton, 5 Ton)?',
      'For EOT Crane: What is factory bay span (rail-to-rail distance in meters)? / For Jib Crane: What is arm working radius / reach required?',
      'What is the required height of lift (from finished floor to highest hook position)?',
      'Do you require Manual push travel or Motorized Electrical Long-Travel and Cross-Travel motions with VFD?',
      'What is the primary purpose / duty cycle (e.g. machine shop die loading, steel fabrication bay, continuous 3-shift handling)?',
      'Do you require Pillar/Floor Mounted design or Wall/Column Bracket Mounted design?',
      'Do you require standard pendant push-button control or dual wireless radio remote control (with 415V 3-Phase power)?'
    ]
  },

  AERIAL_LADDER: {
    categoryKey: 'AERIAL_LADDER',
    categoryLabel: 'Aluminium Hydraulic Ladder & Aerial Maintenance Tower',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-hydraulic-ladders.pdf',
    catalogTitle: 'Aguatech Aluminium Hydraulic Ladders Technical Catalog',
    tradeIndiaUrl: 'https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/',
    tradeIndiaTitle: 'Aguatech Aerial Ladders on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatechengineers/',
    indiaMartTitle: 'Aluminium Hydraulic Ladder on IndiaMART',
    keyProductsListed: [
      {
        title: 'Aluminium Hydraulic Ladder',
        specsHighlight: 'High-Strength Extruded Aluminium Alloy, Telescopic Sections, Mechanical Winch / Hydraulic Extension',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-ladders.html#2858509059655'
      },
      {
        title: 'Hydraulic Aerial Ladder & Maintenance Tower',
        specsHighlight: 'Towable Chassis with Solid Rubber / Pneumatic Wheels, Four Screw Outriggers',
        indiaMartUrl: 'https://www.indiamart.com/aguatech-engineers-private-limited/hydraulic-ladders.html#2854518297448'
      }
    ],
    standardSpecs: {
      capacityRange: '150 Kg to 200 Kg (Single or Double Technician with Tools)',
      liftHeightRange: '4.2 Meters (Scaffolding) up to 14m–18m Working Height',
      platformDimensions: 'Insulated technician cage with safety harness anchorage point',
      powerPack: 'Manual winch system or 24V DC / 230V AC electro-hydraulic power pack',
      safetyFeatures: [
        'Four heavy-duty leveling mechanical screw jacks for stable base footing',
        'Automatic gravity lock pawls on ladder rungs preventing collapse',
        'Non-slip serrated aluminium rungs and insulated safety guardrails'
      ],
      structureGrade: 'HE-30 grade high-strength extruded aluminium alloy with MS powder coated base chassis',
      finish: 'Anodized natural aluminium with high-visibility safety base paint'
    },
    questionnaire: [
      'What is the required maximum working height / platform reach (e.g. 6m, 9m, 11m, 14m / 20ft, 30ft, 45ft)?',
      'What is the working platform size and safe payload required (Single technician 150 Kg or Two technicians 200 Kg + tools)?',
      'What is the closed / collapsed height limit to pass through factory doorways or gates?',
      'Do you prefer manual hand winch extension or electro-hydraulic motorized mast extension (Single Phase 230V AC or DC Battery)?',
      'What is the primary purpose & application: Factory high-bay lighting, overhead crane inspection, or outdoor building facade maintenance?',
      'Is the equipment needed for indoor warehouse epoxy floors or outdoor rough yard / road use?'
    ]
  },

  GENERAL_MHE: {
    categoryKey: 'GENERAL_MHE',
    categoryLabel: 'Custom Material Handling Equipment & Industrial Solutions',
    catalogUrl: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-general-mhe-portfolio.pdf',
    catalogTitle: 'Aguatech Complete MHE & Industrial Engineering Solutions Portfolio',
    tradeIndiaUrl: 'https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/',
    tradeIndiaTitle: 'Aguatech Company Profile on TradeIndia',
    indiaMartUrl: 'https://www.indiamart.com/aguatechengineers/',
    indiaMartTitle: 'Aguatech Company Profile on IndiaMART',
    keyProductsListed: [
      {
        title: 'Custom Engineering MHE & Turnkey Material Handling Systems',
        specsHighlight: '125% Overload Proof Tested, Precision Factory Built, Factory Direct Warranty',
        tradeIndiaUrl: 'https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/',
        indiaMartUrl: 'https://www.indiamart.com/aguatechengineers/'
      }
    ],
    standardSpecs: {
      capacityRange: '150 Kg to 10 Ton Standard Catalog Range (Custom engineered per site drawing)',
      liftHeightRange: 'Tailored to customer engineering drawing and plant layout',
      platformDimensions: 'Custom CAD design matching specific material handling footprint',
      powerPack: 'Precision electro-hydraulic or electromechanical drive system',
      safetyFeatures: [
        'Full compliance with Indian Factory Act and relevant IS/ISO safety standards',
        'Emergency stop and interlocked electrical safety architecture',
        'Complete factory 125% overload test certificate supplied with equipment'
      ],
      structureGrade: 'IS-2062 heavy structural steel with high fatigue endurance',
      finish: 'Shot blasted and industrial anti-corrosive multi-coat polyurethane paint'
    },
    questionnaire: [
      'What is your required Safe Working Load / load capacity (e.g. 500 Kg, 1 Ton, 2 Ton, 5 Ton, 10 Ton)?',
      'What are the required working platform dimensions or equipment size (Length x Width x Height in mm or feet)?',
      'What is the required lifting height, maximum working height, and closed / lowered height limit?',
      'Do you require Manual operation, Semi-Electric (manual push + electric lift), or Fully Electric (motorized travel + motorized lift)?',
      'What is the specific purpose / application of the equipment (e.g. warehouse pallet movement, truck loading, mezzanine cargo transfer, machine maintenance)?',
      'What power supply is available at your site (Single Phase 230V AC, 3-Phase 415V AC, or Battery DC operated)?',
      'Is the equipment for indoor factory floor or outdoor yard use, and are there civil pit / ceiling clearance limitations?'
    ]
  }
};

export interface FirstTimeEmailTemplateConfig {
  greetingLine: string;
  openingGreeting: string;
  introParagraph: string;
  advisoryHeading: string;
  advisoryBody: string;
  dealershipHeading: string;
  dealershipBullet1: string;
  dealershipBullet2: string;
  dealershipBullet3: string;
  questionnaireIntro: string;
  closingNote: string;
  footerNotice: string;
}

export const DEFAULT_FIRST_TIME_EMAIL_TEMPLATE: FirstTimeEmailTemplateConfig = {
  greetingLine: 'Dear {{buyerName}}{{companyName}},',
  openingGreeting: 'Greetings from Aguatech Engineers Pvt. Ltd.!',
  introParagraph: 'This is {{repName}} ({{repDesignation}}) following up regarding your requirement for {{productName}} received via {{source}}. We are a premier manufacturer of heavy-duty Material Handling Equipment (MHE) and proud Authorized Dealer for DINGLI (Access Work Platforms, Scissor & Boom Lifts up to 40m) as well as Authorized Distributor for STAKON (Full Electric Stackers & BOPT).',
  advisoryHeading: '🛠️ Technical Requirement & Range Suitability Review First (No Generic Pricing Upfront)',
  advisoryBody: "Industrial lifting and material handling equipment must match your facility's exact site conditions, duty cycles, layout dimensions, and safety standards. Because marketplace inquiries usually convey generic titles, our engineering desk first evaluates your technical requirements and reviews product range suitability with you. This guarantees that you get the correct machine configuration with 100% operational safety and long-term durability before any commercial quotation is prepared.",
  dealershipHeading: 'Authorized Dealerships & MHE Range:',
  dealershipBullet1: 'DINGLI AWP & Access Platforms: Brand New 2026 Electric Scissor Lifts, Telescopic & Articulated Boom Lifts (8m–40m), Vertical Mast Lifts.',
  dealershipBullet2: 'STAKON MHE: 100% indigenous Full Electric Stackers (Walkie & Stand-on), Electric Reach Stackers, and Battery-Operated Pallet Trucks (BOPT).',
  dealershipBullet3: 'In-House AEPL Manufacturing: Hand Pallet Trucks (Standard, SS-304, Reel), Scissor Tables, Goods Lifts, Dock Levellers, Yard Ramps & Cranes.',
  questionnaireIntro: 'To help our engineering desk recommend the exact model variant and verify site installation feasibility, please help us clear the following technical details:',
  closingNote: 'Once we clear these technical details together, our sales engineering desk will share comprehensive Technical Datasheets, CAD GAD layout drawings, and formal commercial terms tailored to your verified site conditions.',
  footerNotice: 'Notice: This technical qualification package was generated in response to your B2B marketplace requirement.'
};

const FIRST_TIME_TEMPLATE_KEY = 'FIRST_TIME_EMAIL_TEMPLATE_CONFIG';

export class FirstResponseService {
  private static cachedTemplate: FirstTimeEmailTemplateConfig = { ...DEFAULT_FIRST_TIME_EMAIL_TEMPLATE };

  public static async refreshFirstTimeTemplateCache(): Promise<FirstTimeEmailTemplateConfig> {
    try {
      const row = await prisma.systemConfig.findUnique({ where: { key: FIRST_TIME_TEMPLATE_KEY } });
      if (row?.value) {
        const parsed = JSON.parse(row.value);
        this.cachedTemplate = { ...DEFAULT_FIRST_TIME_EMAIL_TEMPLATE, ...(parsed || {}) };
      } else {
        this.cachedTemplate = { ...DEFAULT_FIRST_TIME_EMAIL_TEMPLATE };
      }
    } catch {
      this.cachedTemplate = { ...DEFAULT_FIRST_TIME_EMAIL_TEMPLATE };
    }
    return this.cachedTemplate;
  }

  public static async saveFirstTimeTemplateConfig(partial: Partial<FirstTimeEmailTemplateConfig>): Promise<FirstTimeEmailTemplateConfig> {
    const current = await this.refreshFirstTimeTemplateCache();
    const next: FirstTimeEmailTemplateConfig = {
      ...current,
      ...(partial || {})
    };
    await prisma.systemConfig.upsert({
      where: { key: FIRST_TIME_TEMPLATE_KEY },
      update: { value: JSON.stringify(next) },
      create: {
        key: FIRST_TIME_TEMPLATE_KEY,
        value: JSON.stringify(next),
        description: 'Customizable 1st-Time Lead Inquiry Technical Response Email Template'
      }
    });
    this.cachedTemplate = next;
    return next;
  }

  public static getCachedFirstTimeTemplate(): FirstTimeEmailTemplateConfig {
    return { ...this.cachedTemplate };
  }

  private static renderInterpolatedText(raw: string, vars: Record<string, string>): string {
    const escaped = String(raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    return escaped
      .replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '')
      .replace(/\n/g, '<br/>');
  }
  /**
   * Detect product category key based on product name / requirement text
   */
  public static detectProductCategory(productName: string = ''): string {
    const text = productName.toLowerCase();

    if (text.includes('goods lift') || text.includes('floor lift') || text.includes('mezzanine') || text.includes('cargo lift') || text.includes('hydraulic lift') || text.includes('material lift')) {
      return 'GOODS_LIFT';
    }
    if (text.includes('drum') || text.includes('barrel') || text.includes('tilter') || text.includes('shifter')) {
      return 'DRUM_HANDLING';
    }
    if (text.includes('ladder') || text.includes('aerial ladder')) {
      return 'AERIAL_LADDER';
    }
    if (text.includes('crane') || text.includes('jib') || text.includes('eot') || text.includes('girder') || text.includes('hoist') || text.includes('gantry') || text.includes('xy-rail')) {
      return 'CRANE';
    }
    if (text.includes('scissor') || text.includes('boom lift') || text.includes('aerial') || text.includes('work platform') || text.includes('lift table') || text.includes('mewp')) {
      return 'SCISSOR_LIFT';
    }
    if (text.includes('stacker') || text.includes('counter balance') || text.includes('counterbalance') || text.includes('reach truck') || text.includes('forklift') || text.includes('tow truck')) {
      return 'STACKER';
    }
    if (text.includes('dock') || text.includes('leveler') || text.includes('leveller') || text.includes('container ramp') || text.includes('unloading platform')) {
      return 'DOCK_LEVELER';
    }
    if (text.includes('pallet truck') || text.includes('hpt') || text.includes('roll handler') || text.includes('reel carrier')) {
      return 'PALLET_TRUCK';
    }

    return 'GENERAL_MHE';
  }

  /**
   * Generates the structured First Response Package:
   * - Age-Differentiated Strategy:
   *   - Recent Leads (<= 60 days): Tailored Technical Specifications, Questionnaire, Catalog & Dealerships
   *   - Older Leads (> 60 days up to 2 years): 2026 Fresh Introduction & Complete Catalogs Portfolio Update
   * - Context Preservation: Both packages include authentic quoted original inquiry threads with RFC 2822 Re: subjects
   * - Assigned Sales Representative Details & Personalized WhatsApp / Email Outlines
   */
  public static generateFirstResponsePackage(
    lead: {
      buyerName?: string | null;
      productName: string;
      source: string;
      companyName?: string | null;
      phone?: string | null;
      email?: string | null;
      city?: string | null;
      state?: string | null;
      quantity?: number | string | null;
      inquiryDate?: Date | string | null;
      originalSubject?: string | null;
      originalMessageId?: string | null;
      rawEmailBody?: string | null;
      buyerDetailsJson?: string | null;
    },
    assignedUser?: {
      name?: string | null;
      designation?: string | null;
      phone?: string | null;
      whatsappPhone?: string | null;
      email?: string | null;
    } | null,
    options?: {
      forceStrategy?: 'RECENT' | 'RE_ENGAGEMENT';
      templateOverride?: Partial<FirstTimeEmailTemplateConfig>;
    }
  ) {
    const categoryKey = this.detectProductCategory(lead.productName);
    const profile = PRODUCT_TECH_PROFILES[categoryKey] || PRODUCT_TECH_PROFILES.GENERAL_MHE;

    // Match lead inquiry against the loaded 282-model Master Equipment Catalog (No prices exposed in First Email)
    const matchResult = EquipmentMatcherService.findMatchingModels(lead, { maxResults: 3 });

    // STRICT EXACT MODEL FILTER:
    // Auto-suggesting specific catalog models from marketplace inquiries is disabled to prevent mismatched specs.
    const matchedModels: MatchedEquipmentModel[] = [];

    const extractedSpecs: ExtractedInquirySpecs = matchResult.extractedSpecs;
    const tailoredChecklist = EquipmentMatcherService.buildTailoredChecklist(
      profile.questionnaire,
      extractedSpecs,
      matchedModels
    );

    let multiProductItems: Array<{ productName: string; quantity?: number | string; customSpecs?: string }> = [];
    if (lead.buyerDetailsJson) {
      try {
        const parsed = JSON.parse(lead.buyerDetailsJson);
        if (Array.isArray(parsed.productItems) && parsed.productItems.length > 1) {
          multiProductItems = parsed.productItems;
        }
      } catch (e) { }
    }

    const escapeHtml = (val?: string | null) =>
      String(val || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const multiProductHtmlList = multiProductItems.length > 1
      ? `<div style="margin-top: 8px; padding: 10px 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px;"><strong>Inquired Products Breakdown (${multiProductItems.length} Items):</strong><ol style="margin: 6px 0 0 18px; padding: 0;">${multiProductItems.map((it) => `<li style="margin-bottom: 3px;"><strong>${escapeHtml(it.productName)}</strong> — Qty: ${it.quantity || 1}${it.customSpecs ? ` <em>(${escapeHtml(it.customSpecs)})</em>` : ''}</li>`).join('')}</ol></div>`
      : '';

    const multiProductWaList = multiProductItems.length > 1
      ? `\n📦 *Requested Products (${multiProductItems.length} Items):*\n${multiProductItems.map((it, idx) => `${idx + 1}. *${it.productName}* — Qty: ${it.quantity || 1}${it.customSpecs ? ` _(${it.customSpecs})_` : ''}`).join('\n')}\n`
      : '';

    const notedSpecsHtml = tailoredChecklist.notedSpecs.length > 0
      ? `<div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px;">
          <span style="font-size: 11px; font-weight: 700; color: #0369a1; text-transform: uppercase; width: 100%; margin-bottom: 2px;">Parameters Noted from Your Inquiry:</span>
          ${tailoredChecklist.notedSpecs.map(s => `<span style="display: inline-block; padding: 3px 9px; border-radius: 999px; background: #e0f2fe; border: 1px solid #bae6fd; color: #0369a1; font-size: 11px; font-weight: 600;">&#10003; ${escapeHtml(s)}</span>`).join('')}
        </div>`
      : '';

    const matchedModelsHtml = matchedModels.length > 0
      ? `
      <div class="section-title">
        🎯 Exact Inquired Model &amp; Technical Specifications (${matchedModels.length} Model Selected)
      </div>
      <p style="font-size: 12.5px; color: #475569; margin: 0 0 12px 0;">
        Based on your specific inquiry for <strong>${escapeHtml(lead.productName)}</strong>, here is the technical specification breakdown for verification (commercial pricing is prepared after clearing site technical parameters):
      </p>
      ${matchedModels.map((m, idx) => {
        const statusBg = m.availabilityStatus === 'READY_STOCK' ? '#dcfce7' : '#fef3c7';
        const statusColor = m.availabilityStatus === 'READY_STOCK' ? '#166534' : '#92400e';
        const statusBorder = m.availabilityStatus === 'READY_STOCK' ? '#86efac' : '#fde68a';
        const bulletsHtml = m.descriptionBullets.slice(0, 3).map(b => `<li style="margin-bottom: 2px;">${escapeHtml(b)}</li>`).join('');
        return `
        <div style="border: 1px solid ${idx === 0 ? '#3b82f6' : '#cbd5e1'}; border-radius: 10px; overflow: hidden; margin-bottom: 14px; background: #ffffff;">
          <div style="background: ${idx === 0 ? '#eff6ff' : '#f8fafc'}; padding: 10px 14px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
            <div>
              <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; letter-spacing: 0.4px; margin-right: 6px;">${escapeHtml(m.itemCode)}</span>
              <span style="display: inline-block; padding: 2px 7px; border-radius: 4px; background: #e2e8f0; color: #334155; font-size: 10.5px; font-weight: 700; margin-right: 6px;">${escapeHtml(m.brand)}</span>
              <strong style="font-size: 13.5px; color: #0f172a;">${escapeHtml(m.name)}</strong>
            </div>
            <span style="display: inline-block; padding: 2px 8px; border-radius: 999px; background: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusBorder}; font-size: 10.5px; font-weight: 700;">
              ${escapeHtml(m.availabilityLabel)}
            </span>
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
            <tr>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; width: 32%; color: #475569; font-weight: 600; background: #f8fafc;">Load Capacity</td>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 700;">${escapeHtml(m.loadCapacity)}</td>
            </tr>
            <tr>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #475569; font-weight: 600; background: #f8fafc;">Lifting / Travel Height</td>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${escapeHtml(m.liftHeight)}</td>
            </tr>
            <tr>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #475569; font-weight: 600; background: #f8fafc;">Platform / Fork Size</td>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${escapeHtml(m.dimensions)}</td>
            </tr>
            <tr>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #475569; font-weight: 600; background: #f8fafc;">Drive / Power Supply</td>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${escapeHtml(m.powerSupply)}</td>
            </tr>
            ${m.keyHighlights ? `
            <tr>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #475569; font-weight: 600; background: #f8fafc;">Key Highlights</td>
              <td style="padding: 7px 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${escapeHtml(m.keyHighlights)}</td>
            </tr>` : ''}
            ${bulletsHtml ? `
            <tr>
              <td style="padding: 7px 12px; color: #475569; font-weight: 600; background: #f8fafc; vertical-align: top;">Technical Scope</td>
              <td style="padding: 7px 12px; color: #334155;">
                <ul style="margin: 0; padding-left: 16px; line-height: 1.45;">${bulletsHtml}</ul>
              </td>
            </tr>` : ''}
          </table>
        </div>`;
      }).join('')}`
      : `
      <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-left: 5px solid #0284c7; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
          <span style="font-size: 18px;">📐</span>
          <strong style="font-size: 14px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.3px;">
            Technical Application Evaluation: ${escapeHtml(lead.productName)}
          </strong>
        </div>
        <p style="font-size: 13px; color: #334155; margin: 0 0 8px 0; line-height: 1.6;">
          To ensure 100% operational safety, proper load ratings, and avoid recommending a mismatched machine configuration, <strong>Aguatech Engineers shortlists equipment models strictly according to your facility's physical parameters</strong>. Rather than providing generic model assumptions upfront, our sales engineering desk evaluates your exact requirement against the parameters requested below.
        </p>
        <p style="font-size: 12.5px; color: #64748b; margin: 0; line-height: 1.5;">
          Once you share these technical details, our design desk will prepare exact model datasheets, CAD general arrangement (GAD) drawings, and customized commercial terms tailored to your requirement.
        </p>
      </div>`;

    const buyerDisplayName = lead.buyerName?.trim() || 'Valued Client';
    const companyDisplayName = lead.companyName ? ` (${lead.companyName})` : '';

    const buyerLocationParts = [lead.city, lead.state].filter(Boolean).map(s => String(s).trim()).filter(Boolean);
    const buyerLocation = buyerLocationParts.length > 0 ? buyerLocationParts.join(', ') : null;
    const buyerLocationHtml = buyerLocation
      ? `<p style="margin-top: 4px;"><strong>Buyer Delivery Destination:</strong> ${escapeHtml(buyerLocation)}</p>`
      : '';

    // Calculate lead age for differentiation (>90 days / 3 months = 2026 Re-engagement Fresh Intro)
    const rawInqDate = lead.inquiryDate ? new Date(lead.inquiryDate) : null;
    const actualInquiryDate = rawInqDate && !isNaN(rawInqDate.getTime()) ? rawInqDate : new Date();
    const ageInDays = Math.max(0, Math.floor((Date.now() - actualInquiryDate.getTime()) / (1000 * 60 * 60 * 24)));
    const isOlderThan3Months =
      options?.forceStrategy === 'RE_ENGAGEMENT'
        ? true
        : options?.forceStrategy === 'RECENT'
          ? false
          : ageInDays > 90;
    const isOlderThan2Months = isOlderThan3Months; // Backwards-compatible alias

    // Dynamically assign sales representative details from User Management
    const repName = assignedUser?.name?.trim() || 'Yogesh Patil';
    const repDesignation = assignedUser?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = assignedUser?.whatsappPhone?.trim() || assignedUser?.phone?.trim() || '+91-7030914657';
    const repEmail = assignedUser?.email?.trim() || 'marketing@aguatech.in';
    const primaryPhoneClean = repPhone.replace(/[^0-9]/g, '').slice(-10) || '7030914657';

    const contactEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const marketingEmail = 'marketing@aguatech.in';
    const worksAddress = 'M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.';
    const websiteUrl = 'https://www.aguatechengg.com/';

    const socialMediaChannels = {
      instagram: 'https://www.instagram.com/team_aepl/',
      linkedin: 'https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/',
      facebook: 'https://www.facebook.com/aguatechengineers'
    };

    const verifiedPortals = {
      website: websiteUrl,
      indiamart: 'https://www.indiamart.com/aguatech-engineers-private-limited/',
      tradeindia: 'https://www.tradeindia.com/truststamp-member/AGUATECH-ENGINEERS-PRIVATE-LIMITED-37972693/',
      catalog: 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf'
    };

    const socialMediaBoxHtml = `
      <!-- Official Social Media Channels -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 18px; margin: 18px 0;">
        <div style="font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
          📲 Connect &amp; Follow Aguatech Engineers Online:
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="${socialMediaChannels.linkedin}" target="_blank" style="display: inline-flex; align-items: center; padding: 7px 14px; background: #0a66c2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #0a66c2;">
            <img src="https://aguatech-flowerp.pages.dev/icons/linkedin.png" width="16" height="16" alt="LinkedIn" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span>LinkedIn Profile &rarr;</span>
          </a>
          <a href="${socialMediaChannels.instagram}" target="_blank" style="display: inline-flex; align-items: center; padding: 7px 14px; background: #e1306c; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #c13584;">
            <img src="https://aguatech-flowerp.pages.dev/icons/instagram.png" width="16" height="16" alt="Instagram" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span>Instagram @team_aepl &rarr;</span>
          </a>
          <a href="${socialMediaChannels.facebook}" target="_blank" style="display: inline-flex; align-items: center; padding: 7px 14px; background: #1877f2; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid #1877f2;">
            <img src="https://aguatech-flowerp.pages.dev/icons/facebook.png" width="16" height="16" alt="Facebook" style="vertical-align: middle; margin-right: 6px; border: 0; display: inline-block;" />
            <span>Facebook Page &rarr;</span>
          </a>
        </div>
      </div>
    `;

    const socialMediaFooterHtml = `
      <div style="margin: 8px 0; padding-top: 8px; border-top: 1px solid #334155;">
        <span style="color: #94a3b8; font-weight: 600; margin-right: 8px;">Official Social Media:</span>
        <a href="${socialMediaChannels.linkedin}" target="_blank" style="color: #60a5fa; text-decoration: none; margin-right: 12px;">LinkedIn</a> &bull;
        <a href="${socialMediaChannels.instagram}" target="_blank" style="color: #f472b6; text-decoration: none; margin: 0 12px;">Instagram</a> &bull;
        <a href="${socialMediaChannels.facebook}" target="_blank" style="color: #60a5fa; text-decoration: none; margin-left: 12px;">Facebook</a>
      </div>
    `;

    // Check if customer email was successfully fetched
    const hasValidEmail = Boolean(
      lead.email &&
      !lead.email.includes('noreply') &&
      !lead.email.includes('tradeindia') &&
      !lead.email.includes('indiamart')
    );

    // Format quoted original inquiry thread so customer immediately recalls previous inquiry
    const quotedThreadHtml = renderQuotedOriginalThread({
      source: lead.source,
      inquiryDate: actualInquiryDate,
      originalSubject: lead.originalSubject || undefined,
      productName: lead.productName,
      buyerName: buyerDisplayName,
      buyerDetailsJson: lead.buyerDetailsJson || undefined,
      rawEmailBody: lead.rawEmailBody || undefined,
      senderEmail: contactEmail
    });

    let emailSubject = '';
    let emailHtml = '';
    let whatsAppText = '';

    const firstTimeTpl: FirstTimeEmailTemplateConfig = {
      ...this.cachedTemplate,
      ...(options?.templateOverride || {})
    };
    const tplVars: Record<string, string> = {
      buyerName: `<strong>${escapeHtml(buyerDisplayName)}</strong>`,
      companyName: companyDisplayName ? escapeHtml(companyDisplayName) : '',
      productName: `<strong>${escapeHtml(lead.productName)}</strong>`,
      source: `<strong>${escapeHtml(lead.source)}</strong>`,
      repName: `<strong>${escapeHtml(repName)}</strong>`,
      repDesignation: escapeHtml(repDesignation)
    };

    const renderDealershipBullet = (raw: string) => {
      const idx = raw.indexOf(':');
      if (idx > 0 && idx < 65) {
        const titlePart = raw.slice(0, idx + 1);
        const restPart = raw.slice(idx + 1);
        return `<strong>${escapeHtml(titlePart)}</strong>${this.renderInterpolatedText(restPart, tplVars)}`;
      }
      return this.renderInterpolatedText(raw, tplVars);
    };

    if (isOlderThan3Months) {
      // =========================================================================
      // STRATEGY A: CORPORATE INTRODUCTION & COMPANY PROFILE (BACKLOG / LEADS > 3 MONTHS)
      // Pure company profile introduction — NEVER mentions old inquiry product to eliminate customer confusion
      // =========================================================================
      if (lead.companyName) {
        emailSubject = `Company Introduction & 2026 Material Handling Portfolio | Aguatech Engineers — ${lead.companyName}`;
      } else {
        emailSubject = `Company Introduction & 2026 Material Handling Equipment Portfolio | Aguatech Engineers Pvt. Ltd. (Pune)`;
      }

      emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
    .email-container { max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 32px 30px; border-bottom: 4px solid #0284c7; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px; }
    .header p { margin: 6px 0 0 0; font-size: 13px; color: #94a3b8; }
    .badge-bar { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; background: rgba(59, 130, 246, 0.2); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.4); }
    .badge-green { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-orange { background: rgba(249, 115, 22, 0.2); color: #fb923c; border: 1px solid rgba(249, 115, 22, 0.4); }
    .content { padding: 30px; }
    .greeting { font-size: 15px; margin-bottom: 16px; color: #0f172a; }
    .dealership-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 8px; padding: 16px 18px; margin: 20px 0; font-size: 13px; color: #166534; line-height: 1.65; }
    .portal-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; margin: 22px 0; }
    .portal-title { font-size: 13px; font-weight: 700; color: #1e293b; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px; }
    .portal-links-grid { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
    .portal-btn { display: inline-flex; align-items: center; padding: 8px 16px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; border: 1px solid #cbd5e1; }
    .portal-btn-tradeindia { background: #fff7ed; color: #c2410c !important; border-color: #fdba74; }
    .portal-btn-indiamart { background: #eff6ff; color: #1d4ed8 !important; border-color: #bfdbfe; }
    .portal-btn-catalog { background: #0284c7; color: #ffffff !important; border-color: #0369a1; }
    .portal-btn-whatsapp { background: #16a34a; color: #ffffff !important; border-color: #15803d; }
    .footer { background: #0f172a; color: #94a3b8; padding: 24px 30px; font-size: 12px; border-top: 1px solid #1e293b; text-align: left; }
    .footer a { color: #60a5fa; text-decoration: none; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1>AGUATECH ENGINEERS PVT. LTD.</h1>
      <p>Precision Industrial Engineering & Material Handling Solutions (Wagholi, Pune)</p>
      <div class="badge-bar">
        <span class="badge badge-green">125% LOAD TEST CERTIFIED</span>
        <span class="badge badge-orange">AUTHORIZED DEALER: DINGLI &amp; STAKON</span>
      </div>
    </div>

    <div class="content">
      <p class="greeting">Dear <strong>${buyerDisplayName}${companyDisplayName}</strong>,</p>

      <p style="font-size: 14px; color: #334155; margin-top: 0;">
        Greetings from <strong>Aguatech Engineers Pvt. Ltd.</strong>, Pune!
      </p>

      <p style="font-size: 14px; color: #334155; line-height: 1.65;">
        This is <strong>${repName}</strong> (${repDesignation}). We are pleased to formally introduce <strong>Aguatech Engineers Pvt. Ltd.</strong> as a trusted manufacturer and engineering solutions provider for precision Material Handling Equipment (MHE), heavy-duty hydraulic lifting systems, and industrial access solutions based out of our Wagholi manufacturing plant in Pune (Maharashtra).
      </p>

      <p style="font-size: 14px; color: #334155; line-height: 1.65;">
        We are reaching out to present our official <strong>Company Profile &amp; Complete 2026 Equipment Portfolio</strong> to your esteemed organization for your ongoing factory operations, warehouse storage expansions, and upcoming capital projects.
      </p>

      <div class="dealership-box">
        <strong style="color: #15803d; font-size: 14px; display: block; margin-bottom: 8px;">OUR MANUFACTURING SCOPE &amp; AUTHORIZED DEALERSHIPS:</strong>
        <ul style="margin: 0; padding-left: 18px;">
          <li style="margin-bottom: 7px;">
            <strong>In-House AEPL Precision Manufacturing:</strong> Heavy-Duty Electro-Hydraulic Goods Lifts (up to 12m travel, 250 kg to 5,000 kg capacity), Hydraulic Scissor Lift Tables (Mobile &amp; Pit-Mounted 150 kg to 2,000 kg), Electro-Hydraulic Dock Levellers &amp; Container Loading Yard Ramps (2T to 10T dynamic load), Hand Pallet Trucks (1.0T–5.0T, SS-304 Pharma Cleanroom Grade, Reel Carriers), Drum Stacker-Cum-Tilters (300–600 kg), and Industrial EOT / Workstation Jib Cranes (500 kg to 5 Ton).
          </li>
          <li style="margin-bottom: 7px;">
            <strong>Authorized Dealer for DINGLI (Brand New 2026 Inventory):</strong> World-class Aerial Work Platforms, Electric Scissor Lifts, and Articulated / Telescopic Boom Lifts (6m to 24m+ working height) with pan-India delivery, warranty, and technical service support.
          </li>
          <li style="margin-bottom: 7px;">
            <strong>Authorized Distribution of STAKON (by JREW Engineering Ltd):</strong> 100% indigenous Full Electric Stackers (Walkie &amp; Stand-on, 1,000 kg to 2,000 kg / max 2.5T), Electric Reach Stackers, and Heavy-Duty Battery-Operated Pallet Trucks (BOPT).
          </li>
          <li>
            <strong>Quality &amp; Safety Compliance:</strong> Precision engineered design &amp; manufacturing with mandatory <strong>125% Safe Working Load (SWL)</strong> proof testing and test certification supplied with every machine.
          </li>
        </ul>
      </div>

      <!-- Highlighted Official Website CTA Banner -->
      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); border: 2px solid #f59e0b; border-radius: 10px; padding: 14px 18px; margin: 18px 0; text-align: center;">
        <div style="font-size: 11px; font-weight: 700; color: #fcd34d; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
          ⭐ Explore Our Complete Equipment Range, Technical Specs &amp; Factory Showcase
        </div>
        <a href="${verifiedPortals.website}" target="_blank" style="display: inline-block; padding: 10px 22px; background: #f59e0b; color: #0f172a !important; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 800;">
          🌐 Visit Official Website — www.aguatechengg.com &rarr;
        </a>
      </div>

      <!-- Verified 2026 Portals & Master Catalogs -->
      <div class="portal-box" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; margin: 22px 0;">
        <div class="portal-title" style="font-size: 13px; font-weight: 700; color: #1e293b; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px;">📁 Download Complete 2026 Product Catalogs &amp; Explore Verified Portals:</div>
        <div class="portal-links-grid" style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 8px;">
          <a href="${verifiedPortals.catalog}" class="portal-btn portal-btn-catalog" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #0284c7; color: #ffffff !important; border: 1px solid #0369a1;">
            📥 Complete 2026 Product Catalog (PDF)
          </a>
          <a href="${verifiedPortals.indiamart}" class="portal-btn portal-btn-indiamart" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #eff6ff; color: #1d4ed8 !important; border: 1px solid #bfdbfe;">
            🏬 IndiaMART TrustSEAL Store &rarr;
          </a>
          <a href="${verifiedPortals.tradeindia}" class="portal-btn portal-btn-tradeindia" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #fff7ed; color: #c2410c !important; border: 1px solid #fdba74;">
            🏭 TradeIndia Official Showcase &rarr;
          </a>
          <a href="https://wa.me/91${primaryPhoneClean}?text=Hi%20${encodeURIComponent(repName)},%20please%20send%20us%20your%202026%20MHE%20Company%20Profile" class="portal-btn portal-btn-whatsapp" target="_blank" style="display: inline-block; padding: 8px 14px; margin: 3px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; background: #16a34a; color: #ffffff !important; border: 1px solid #15803d;">
            💬 WhatsApp Chat (${repName})
          </a>
        </div>
      </div>

      ${socialMediaBoxHtml}

      <!-- Attached Official Corporate Documents -->
      <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin: 18px 0; font-size: 12.5px; color: #334155;">
        <strong style="color: #0f172a; font-size: 13px;">📎 Attached Official Corporate Documents (4 files):</strong>
        <ul style="margin: 6px 0 0 0; padding-left: 20px; line-height: 1.6;">
          <li><strong>Introduction Letter.pdf</strong> (Executive Introduction &amp; Corporate Credentials)</li>
          <li><strong>AEPL BROCHURE.pdf</strong> (Full 2026 Material Handling Equipment Master Catalog)</li>
          <li><strong>Dingli AWP Catalog 2026.pdf</strong> (Dingli Aerial Work Platforms — Full Product Range Brochure)</li>
          <li><strong>STAKON Full Equipment Catalog.pdf</strong> (Stakon Reach, Electric &amp; Walkie Stackers, Pallet Trucks, Counterbalance &amp; Tow Trucks)</li>
        </ul>
      </div>

      <p style="font-size: 13.5px; color: #334155; line-height: 1.65;">
        Whether you are planning new warehouse expansion, replacing ageing manual trolleys with powered electric equipment, or empanelling reliable OEM manufacturers in your approved vendor directory — we invite you to register Aguatech Engineers in your supplier list or forward this company profile to your <strong>Procurement, Plant Engineering, and Stores</strong> teams.
      </p>

      <p style="font-size: 13px; color: #475569;">
        Please feel free to connect with me directly for our company presentation, vendor registration forms, or any technical consultation.
      </p>

      <!-- Signature with Assigned Sales Engineer Details -->
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; line-height: 1.6;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">Thanks & Best Regards,</p>
        <p style="margin: 0 0 2px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${repName}</p>
        <p style="margin: 0 0 4px 0; font-size: 13px; color: #0369a1; font-weight: 600;">${repDesignation}</p>
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #0284c7; font-size: 14px;">AGUATECH ENGINEERS PVT. LTD.</p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          Direct Mobile / WhatsApp: <strong>${repPhone}</strong>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          Direct Email: <a href="mailto:${repEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${repEmail}</a>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          General Inquiries: <a href="mailto:${contactEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${contactEmail}</a> | <a href="mailto:${marketingEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${marketingEmail}</a>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 12px; color: #64748b;">
          Works & Sales Office: ${worksAddress}
        </p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          Website: <a href="${websiteUrl}" style="color: #0284c7; text-decoration: none; font-weight: 600;">www.aguatechengg.com</a>
        </p>
      </div>
    </div>

    <div class="footer">
      <p style="margin: 0 0 6px 0;"><strong>Works & Sales Office:</strong> ${worksAddress}</p>
      <p style="margin: 0 0 8px 0;">Corporate Website: <a href="${websiteUrl}">www.aguatechengg.com</a> | Assigned Sales Engineer: ${repName} (${repPhone})</p>
      <div style="margin-top: 4px; color: #64748b;">CIN: U29100PN2021PTC206352 | GSTIN: 27AAWCA1592J1Z2 | 125% Proof Load Tested</div>
      ${socialMediaFooterHtml}
      <p style="margin: 6px 0 0 0; color: #64748b;">Notice: This corporate introduction and equipment portfolio was shared by Aguatech Engineers Pvt. Ltd. (Pune).</p>
    </div>
  </div>
</body>
</html>
      `;

      const emailSentNote = hasValidEmail
        ? `\n📄 *Note: We have also emailed our Complete 2026 Equipment Catalogs & Company Credentials to ${lead.email} for your reference.*\n`
        : '';

      whatsAppText =
        `*AGUATECH ENGINEERS PVT. LTD.*
_Precision Material Handling Engineering | 125% Load Tested (Wagholi, Pune)_
*Authorized Dealer: DINGLI (AWP Platforms) | Authorized Distributor: STAKON (Electric Stackers & BOPT)*

Dear *${buyerDisplayName}*${companyDisplayName},

Greetings from Aguatech Engineers Pvt. Ltd., Pune!

This is *${repName}* (${repDesignation}). We are pleased to formally introduce Aguatech Engineers as a premier manufacturer of precision Material Handling Equipment (MHE), industrial hydraulic lifting systems, and access platforms.${emailSentNote}
🏭 *Our Manufacturing & Dealership Scope:*
• *In-House AEPL Manufacturing:* Heavy-Duty Goods Lifts (250 kg–5,000 kg, up to 12m), Hydraulic Scissor Lift Tables (150 kg–2,000 kg), Electro-Hydraulic Dock Levellers & Container Ramps (2T–10T), Pallet Trucks (1.0T–5.0T MS / SS-304 Pharma Grade), Drum Lifter-Cum-Tilters (300–600 kg), and EOT/Jib Cranes (500 kg–5T).
• *DINGLI AWP:* Brand New 2026 Electric Scissor Lifts & Boom Lifts (6m–24m+).
• *STAKON MHE:* Full Electric Walkie & Stand-on Stackers (1,000–2,000 kg, max 2.5T), Reach Stackers, and BOPT.

📁 *Download 2026 Product Catalogs & Explore Verified Portals:*
• Complete 2026 Master Catalog: https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf
• Corporate Website: https://www.aguatechengg.com/
• IndiaMART TrustSEAL Store: https://www.indiamart.com/aguatech-engineers-private-limited/
• TradeIndia Showcase: https://www.tradeindia.com/truststamp-member/AGUATECH-ENGINEERS-PRIVATE-LIMITED-37972693/

📲 *Connect & Follow Us Online:*
• Instagram: https://www.instagram.com/team_aepl/
• LinkedIn: https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/
• Facebook: https://www.facebook.com/aguatechengineers

Whether you are planning facility expansion, replacing manual trolleys with powered electric equipment, or empanelling reliable OEM manufacturers in your approved vendor directory, we would be delighted to assist.

You can connect with me directly on this number (*${repPhone}*) or email us at ${repEmail}.

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*AGUATECH ENGINEERS PVT. LTD.*
Direct Mobile / WhatsApp: *${repPhone}*
Email: ${repEmail} | marketing@aguatech.in
Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
Website: https://www.aguatechengg.com/`;

    } else {
      // =========================================================================
      // STRATEGY B: FIRST TECHNICAL SPECIFICATIONS & QUESTIONNAIRE (RECENT LEADS <= 3 MONTHS)
      // =========================================================================
      if (lead.originalSubject) {
        const cleanOrig = EmailThreadService.stripSubjectPrefixes(lead.originalSubject);
        const srcUpper = (lead.source || '').toUpperCase();
        if (srcUpper === 'DIRECT' || srcUpper === 'DIRECT_EMAIL' || srcUpper === 'WEBSITE') {
          // Preserve customer's exact base subject so Gmail keeps the reply in the original thread
          emailSubject = `Re: ${cleanOrig}`;
        } else {
          emailSubject = matchedModels.length > 0
            ? `Re: ${cleanOrig} | Technical Specifications & Model Breakdown (${matchedModels[0].itemCode})`
            : `Re: ${cleanOrig} | Technical Parameters & Application Review (Aguatech Engineers)`;
        }
      } else {
        emailSubject = matchedModels.length > 0
          ? `Re: Technical Specifications & Model Verification for ${lead.productName} — Aguatech Engineers (Pune)`
          : `Re: Technical Parameters & Requirement Feasibility for ${lead.productName} — Aguatech Engineers (Pune)`;
      }

      emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; margin: 0; padding: 20px; }
    .email-container { max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #ffffff; padding: 32px 30px; border-bottom: 4px solid #3b82f6; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px; }
    .header p { margin: 6px 0 0 0; font-size: 13px; color: #94a3b8; }
    .badge-bar { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; background: rgba(59, 130, 246, 0.2); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.4); }
    .badge-green { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-orange { background: rgba(249, 115, 22, 0.2); color: #fb923c; border: 1px solid rgba(249, 115, 22, 0.4); }
    .content { padding: 30px; }
    .greeting { font-size: 15px; margin-bottom: 16px; color: #0f172a; }
    .lead-box { background: #f8fafc; border-left: 4px solid #3b82f6; padding: 14px 18px; border-radius: 0 8px 8px 0; margin: 20px 0; }
    .lead-box p { margin: 0; font-size: 13px; color: #334155; }
    .section-title { font-size: 15px; font-weight: 700; color: #0f172a; margin: 26px 0 12px 0; display: flex; align-items: center; gap: 8px; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; }
    .specs-table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
    .specs-table th { background: #f1f5f9; color: #334155; text-align: left; padding: 10px 14px; border: 1px solid #e2e8f0; font-weight: 600; width: 35%; }
    .specs-table td { padding: 10px 14px; border: 1px solid #e2e8f0; color: #1e293b; }
    .specs-list { margin: 0; padding-left: 18px; }
    .specs-list li { margin-bottom: 4px; }
    
    .dealership-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 8px; padding: 16px 18px; margin: 20px 0; font-size: 13px; color: #166534; line-height: 1.6; }
    .portal-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; margin: 22px 0; }
    .portal-title { font-size: 13px; font-weight: 700; color: #1e293b; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px; }
    .portal-links-grid { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
    .portal-btn { display: inline-flex; align-items: center; padding: 8px 16px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; border: 1px solid #cbd5e1; }
    .portal-btn-tradeindia { background: #fff7ed; color: #c2410c !important; border-color: #fdba74; }
    .portal-btn-indiamart { background: #eff6ff; color: #1d4ed8 !important; border-color: #bfdbfe; }
    .portal-btn-catalog { background: #2563eb; color: #ffffff !important; border-color: #1d4ed8; }
    .portal-btn-whatsapp { background: #16a34a; color: #ffffff !important; border-color: #15803d; }

    .questionnaire-box { background: #fefce8; border: 1px solid #fef08a; border-radius: 10px; padding: 22px; margin: 24px 0; }
    .questionnaire-box h3 { margin: 0 0 10px 0; font-size: 14px; color: #854d0e; font-weight: 700; }
    .question-list { margin: 0; padding-left: 20px; color: #713f12; font-size: 13px; }
    .question-list li { margin-bottom: 8px; font-weight: 500; }
    .footer { background: #0f172a; color: #94a3b8; padding: 24px 30px; font-size: 12px; border-top: 1px solid #1e293b; text-align: left; }
    .footer a { color: #60a5fa; text-decoration: none; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1>AGUATECH ENGINEERS PVT. LTD.</h1>
      <p>Precision Industrial Engineering & Material Handling Solutions (Wagholi, Pune)</p>
      <div class="badge-bar">
        <span class="badge badge-green">125% LOAD TEST CERTIFIED</span>
        <span class="badge badge-orange">AUTHORIZED DEALER: DINGLI & STAKON</span>
      </div>
    </div>

    <div class="content">
      <p class="greeting">${this.renderInterpolatedText(firstTimeTpl.greetingLine, tplVars)}</p>

      <p style="font-size: 14px; color: #334155; margin-top: 0;">
        ${this.renderInterpolatedText(firstTimeTpl.openingGreeting, tplVars)}
      </p>

      <p style="font-size: 14px; color: #334155;">
        ${this.renderInterpolatedText(firstTimeTpl.introParagraph, tplVars)}
      </p>

      <!-- Consultative Technical Advisory Banner -->
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 8px; padding: 14px 18px; margin: 18px 0; font-size: 13px; color: #166534; line-height: 1.6;">
        <strong style="font-size: 13.5px; color: #14532d; display: block; margin-bottom: 4px;">
          ${this.renderInterpolatedText(firstTimeTpl.advisoryHeading, tplVars)}
        </strong>
        ${this.renderInterpolatedText(firstTimeTpl.advisoryBody, tplVars)}
      </div>

      <div class="dealership-box">
        <strong>${this.renderInterpolatedText(firstTimeTpl.dealershipHeading, tplVars)}</strong>
        <ul style="margin: 6px 0 0 0; padding-left: 18px;">
          <li>${renderDealershipBullet(firstTimeTpl.dealershipBullet1)}</li>
          <li>${renderDealershipBullet(firstTimeTpl.dealershipBullet2)}</li>
          <li>${renderDealershipBullet(firstTimeTpl.dealershipBullet3)}</li>
        </ul>
      </div>

      <div class="lead-box">
        <p><strong>Inquired Equipment:</strong> ${escapeHtml(lead.productName)}</p>
        ${multiProductHtmlList}
        <p style="margin-top: 6px;"><strong>Standard Category:</strong> ${profile.categoryLabel}</p>
        ${buyerLocationHtml}
        <p style="margin-top: 4px;"><strong>Aguatech Manufacturing &amp; Dispatch Plant:</strong> Wagholi Industrial Belt, Pune (Maharashtra) — Pan-India Delivery</p>
        ${notedSpecsHtml}
      </div>

      ${matchedModelsHtml}

      <!-- Highlighted Official Website CTA Banner -->
      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); border: 2px solid #f59e0b; border-radius: 10px; padding: 14px 18px; margin: 18px 0; text-align: center;">
        <div style="font-size: 11px; font-weight: 700; color: #fcd34d; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
          ⭐ Explore Our Complete Equipment Range, Technical Specs &amp; Factory Showcase
        </div>
        <a href="${websiteUrl}" target="_blank" style="display: inline-block; padding: 10px 22px; background: #f59e0b; color: #0f172a !important; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 800;">
          🌐 Visit Official Website — www.aguatechengg.com &rarr;
        </a>
      </div>

      <!-- Verified Product Portal Links -->
      <div class="portal-box">
        <div class="portal-title">🌐 View Verified Product Images, Video &amp; Specs on TradeIndia &amp; IndiaMART:</div>
        <div class="portal-links-grid">
          <a href="${profile.tradeIndiaUrl}" class="portal-btn portal-btn-tradeindia" target="_blank">
            TradeIndia Portal Listing &rarr;
          </a>
          <a href="${profile.indiaMartUrl}" class="portal-btn portal-btn-indiamart" target="_blank">
            IndiaMART Verified Listing &rarr;
          </a>
          <a href="${profile.catalogUrl}" class="portal-btn portal-btn-catalog" target="_blank">
            📄 Download Technical Catalog (PDF)
          </a>
          <a href="https://wa.me/91${primaryPhoneClean}?text=Hi%20${encodeURIComponent(repName)},%20inquiring%20about%20${encodeURIComponent(lead.productName)}" class="portal-btn portal-btn-whatsapp" target="_blank">
            💬 WhatsApp Chat (${repName})
          </a>
        </div>
      </div>

      ${socialMediaBoxHtml}

      <!-- Visual Dealership Flyers -->
      <div style="margin: 18px 0; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; text-align: center;">
        <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
          2026 Authorized Dealership Product Flyers (Enclosed):
        </p>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
          <tr>
            <td width="50%" style="padding: 4px; vertical-align: top;">
              <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; text-align: center;">
                <div style="font-weight: 700; color: #0284c7; font-size: 12.5px; margin-bottom: 3px;">STAKON Complete MHE Catalog (PDF)</div>
                <p style="font-size: 11px; color: #64748b; margin: 0 0 6px 0;">Reach, Electric &amp; Walkie Stackers &bull; Counterbalance &amp; Tow Trucks</p>
                <a href="https://aguatech-flowerp.pages.dev/catalogs/stakon-full-catalog-2026.pdf" target="_blank" style="display: inline-block; padding: 5px 10px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 11px; font-weight: 600;">
                  📥 View STAKON Catalog (PDF)
                </a>
              </div>
            </td>
            <td width="50%" style="padding: 4px; vertical-align: top;">
              <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; text-align: center;">
                <div style="font-weight: 700; color: #ea580c; font-size: 12.5px; margin-bottom: 3px;">DINGLI Aerial Work Platforms (PDF)</div>
                <p style="font-size: 11px; color: #64748b; margin: 0 0 6px 0;">Scissor Lifts &bull; Boom Lifts &bull; Vertical Masts</p>
                <a href="https://aguatech-flowerp.pages.dev/catalogs/dingli-awp-catalog-2026.pdf" target="_blank" style="display: inline-block; padding: 5px 10px; background: #ea580c; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 11px; font-weight: 600;">
                  📥 View DINGLI Catalog (PDF)
                </a>
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Section: Technical Specifications -->
      <div class="section-title">
        ⚙️ ${matchedModels.length > 0 ? `Engineering Construction & Safety Standards (${profile.categoryLabel})` : `Standard Technical Specifications (${profile.categoryLabel})`}
      </div>
      <table class="specs-table">
        <tr>
          <th>Safe Working Load</th>
          <td><strong>${profile.standardSpecs.capacityRange}</strong></td>
        </tr>
        <tr>
          <th>Lifting / Travel Range</th>
          <td>${profile.standardSpecs.liftHeightRange}</td>
        </tr>
        <tr>
          <th>Platform / Usable Footprint</th>
          <td>${profile.standardSpecs.platformDimensions}</td>
        </tr>
        <tr>
          <th>Power Unit & Drive</th>
          <td>${profile.standardSpecs.powerPack}</td>
        </tr>
        <tr>
          <th>Structural Steel Grade</th>
          <td>${profile.standardSpecs.structureGrade}</td>
        </tr>
        <tr>
          <th>Surface Finish</th>
          <td>${profile.standardSpecs.finish}</td>
        </tr>
        <tr>
          <th>Safety Systems</th>
          <td>
            <ul class="specs-list">
              ${profile.standardSpecs.safetyFeatures.map(f => `<li>${f}</li>`).join('')}
            </ul>
          </td>
        </tr>
      </table>

      <!-- Section: Technical Questionnaire -->
      <div class="questionnaire-box">
        <h3 style="margin: 0 0 10px 0; font-size: 14.5px; color: #854d0e; font-weight: 700; display: flex; align-items: center; gap: 6px;">
          <span>📋</span> Technical Parameters Required for Your Application (${escapeHtml(lead.productName)}):
        </h3>
        ${tailoredChecklist.notedSpecs.length > 0 ? `
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 10px 12px; margin-bottom: 12px; font-size: 12px; color: #166534;">
          <strong>&#10003; Already Noted from Your Inquiry:</strong> ${tailoredChecklist.notedSpecs.map(s => escapeHtml(s)).join(' &bull; ')}
        </div>` : ''}
        <p style="font-size: 13px; color: #854d0e; margin: 0 0 12px 0;">
          ${this.renderInterpolatedText(firstTimeTpl.questionnaireIntro, tplVars)}
        </p>
        <ol class="question-list">
          ${tailoredChecklist.remainingQuestions.map(q => `<li>${escapeHtml(q)}</li>`).join('')}
        </ol>
      </div>

      <p style="font-size: 13px; color: #475569;">
        ${this.renderInterpolatedText(firstTimeTpl.closingNote, tplVars)}
      </p>

      <!-- Signature with Assigned Sales Representative -->
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #1e293b; line-height: 1.6;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">Thanks & Best Regards,</p>
        <p style="margin: 0 0 2px 0; font-size: 15px; font-weight: 700; color: #0f172a;">${repName}</p>
        <p style="margin: 0 0 4px 0; font-size: 13px; color: #0369a1; font-weight: 600;">${repDesignation}</p>
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #0284c7; font-size: 14px;">AGUATECH ENGINEERS PVT. LTD.</p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          Direct Mobile / WhatsApp: <strong>${repPhone}</strong>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          Direct Email: <a href="mailto:${repEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${repEmail}</a>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 13px; color: #334155;">
          General Inquiries: <a href="mailto:${contactEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${contactEmail}</a> | <a href="mailto:${marketingEmail}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${marketingEmail}</a>
        </p>
        <p style="margin: 0 0 3px 0; font-size: 12px; color: #64748b;">
          Works & Sales Office: ${worksAddress}
        </p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          Website: <a href="${websiteUrl}" style="color: #0284c7; text-decoration: none; font-weight: 600;">www.aguatechengg.com</a>
        </p>
      </div>

      <!-- Quoted Original Email Thread -->
      ${quotedThreadHtml}
    </div>

    <div class="footer">
      <p style="margin: 0 0 6px 0;"><strong>Works & Sales Office:</strong> ${worksAddress}</p>
      <p style="margin: 0 0 8px 0;">Corporate Website: <a href="${websiteUrl}">www.aguatechengg.com</a> | Assigned Sales Engineer: ${repName} (${repPhone})</p>
      ${socialMediaFooterHtml}
      <p style="margin: 6px 0 0 0; color: #64748b;">${this.renderInterpolatedText(firstTimeTpl.footerNotice, tplVars)}</p>
    </div>
  </div>
</body>
</html>
      `;

      // 3. Formatted WhatsApp Message (High-impact, includes matched catalog models & tailored checklist)
      const questionsText = tailoredChecklist.remainingQuestions
        .map((q, idx) => `${idx + 1}️⃣ ${q}`)
        .join('\n');

      const matchedModelsWaText = matchedModels.length > 0
        ? `\n🎯 *Exact Inquired Model Specifications:*\n${matchedModels.map((m, idx) => `${idx + 1}. *${m.itemCode}* — ${m.name}\n   • Capacity: ${m.loadCapacity} | Lift/Travel: ${m.liftHeight}\n   • Dimensions: ${m.dimensions} | Power: ${m.powerSupply}\n   • Status: ${m.availabilityLabel}`).join('\n')}\n`
        : `\n⚙️ *Key Technical Highlights (${profile.categoryLabel}):*\n• *Capacity Range:* ${profile.standardSpecs.capacityRange}\n• *Lifting/Travel:* ${profile.standardSpecs.liftHeightRange}\n• *Power Unit:* ${profile.standardSpecs.powerPack}\n`;

      const notedSpecsWaText = tailoredChecklist.notedSpecs.length > 0
        ? `\n✅ *Noted from Your Inquiry:* ${tailoredChecklist.notedSpecs.join(' | ')}\n`
        : '';

      const emailSentSentence = hasValidEmail
        ? `\n*📩 Note: We have also dispatched our official technical catalog & specification email to ${lead.email}. Please check your inbox.*\n`
        : '';

      whatsAppText =
        `*AGUATECH ENGINEERS PVT. LTD.*
_Industrial Material Handling & Hydraulic Solutions (Wagholi, Pune)_
125% Load Tested | Factory Engineered

Dear *${buyerDisplayName}*${companyDisplayName},

Greetings from Aguatech Engineers Pvt. Ltd.!
This is *${repName}* (${repDesignation}) following up regarding your inquiry on *${lead.source}* for *${lead.productName}*.
${multiProductWaList}${notedSpecsWaText}${emailSentSentence}
🛠️ *Technical Suitability First:*
Because industrial lifting and material handling machinery must be engineered to your exact site layout, duty cycle, and safety standards, our team first discusses technical requirements and product range suitability with you before commercial terms.

In addition to custom in-house AEPL manufacturing, we are the Authorized Dealer for *DINGLI* (Aerial Scissor & Boom Lifts up to 40m) and *STAKON* (Full Electric Stackers & BOPT).
${matchedModelsWaText}
🌐 *Explore Product Range & Technical Photos:*
• TradeIndia: ${profile.tradeIndiaUrl}
• IndiaMART: ${profile.indiaMartUrl}
• PDF Catalog: ${profile.catalogUrl}
• Corporate Website: https://www.aguatechengg.com/

📲 *Connect & Follow Us Online:*
• Instagram: https://www.instagram.com/team_aepl/
• LinkedIn: https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/
• Facebook: https://www.facebook.com/aguatechengineers

📋 *To evaluate the exact model configuration for your application (${lead.productName}), kindly advise:*
${questionsText}

Once technical parameters are cleared, our team will provide comprehensive CAD layout drawings and formal terms. Looking forward to discussing your application!

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*AGUATECH ENGINEERS PVT. LTD.*
Direct Mobile / WhatsApp: *${repPhone}*
Email: ${repEmail} | marketing@aguatech.in
Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
Website: https://www.aguatechengg.com/`;
    }

    return {
      categoryKey,
      categoryLabel: profile.categoryLabel,
      isOlderThan3Months,
      isOlderThan2Months, // Backwards-compatible alias
      ageInDays,
      outreachType: isOlderThan3Months ? 'RE_ENGAGEMENT_2026' : 'RECENT_INQUIRY',
      outreachTitle: isOlderThan3Months ? 'Company Introduction & Corporate Profile' : 'Technical Requirement Review & Product Range Suitability',
      catalogUrl: profile.catalogUrl,
      catalogTitle: profile.catalogTitle,
      tradeIndiaUrl: profile.tradeIndiaUrl,
      tradeIndiaTitle: profile.tradeIndiaTitle,
      indiaMartUrl: profile.indiaMartUrl,
      indiaMartTitle: profile.indiaMartTitle,
      keyProductsListed: profile.keyProductsListed,
      standardSpecs: profile.standardSpecs,
      questionnaire: tailoredChecklist.remainingQuestions,
      standardQuestionnaire: profile.questionnaire,
      notedSpecs: tailoredChecklist.notedSpecs,
      extractedSpecs,
      matchConfidence: matchResult.confidence,
      matchedModels,
      emailSubject,
      emailHtml,
      whatsAppText,
      senderEmail: contactEmail,
      fromHeader: `"${repName} | Aguatech Engineers" <${contactEmail}>`,
      ccHeader: repEmail && repEmail !== 'marketing@aguatech.in' && repEmail !== contactEmail ? repEmail : 'None (Stored in Sent Mail)',
      assignedRep: {
        name: repName,
        designation: repDesignation,
        phone: repPhone,
        email: repEmail
      }
    };
  }

  /**
   * Enqueue First Technical Specs & Questionnaire for instant Office Relay dispatch (< 5s response time)
   */
  public static async enqueueLeadIntroEmail(lead: any, assignedUser?: any): Promise<boolean> {
    if (!lead || !lead.email || lead.isMaskedEmail) {
      return false;
    }

    try {
      const rep = assignedUser || (lead.assignedUserId ? await prisma.user.findUnique({ where: { id: lead.assignedUserId } }) : null);
      const repName = rep?.name?.trim() || (lead.assignedTo && lead.assignedTo !== 'Sales Engineering Team' ? lead.assignedTo.trim() : 'Yogesh Patil');
      const rawRepEmail = rep?.email?.trim() || 'marketing@aguatech.in';
      const repEmail = rawRepEmail.replace(/\.+@/g, '@').trim();
      const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';

      const resolvedSender = await UserMailboxService.resolveSenderForUser({
        userId: rep?.id || lead.assignedUserId || undefined,
        email: repEmail,
        fallbackFromEmail: defaultFromEmail
      });
      const fromEmail = resolvedSender.usePersonal ? resolvedSender.email : defaultFromEmail;

      // CC individual sales rep only when sending via central info@; exclude self and Google Group marketing@ from bulk CC
      const ccCandidate = resolvedSender.usePersonal ? undefined : repEmail;
      const ccList = Array.from(new Set([ccCandidate].filter(Boolean) as string[]))
        .filter((e) => {
          const lower = (e || '').trim().toLowerCase();
          return (
            Boolean(lower) &&
            lower !== fromEmail.toLowerCase() &&
            lower !== 'info@aguatech.in' &&
            lower !== 'marketing@aguatech.in' &&
            lower !== 'admin@aguatech.in' &&
            lower !== 'aguatechengineers@gmail.com'
          );
        });
      const replyToList = Array.from(new Set([repEmail, defaultFromEmail, 'marketing@aguatech.in'])).filter(Boolean);

      let originalSubject: string | undefined;
      let originalMessageId: string | undefined;
      if (lead.buyerDetailsJson) {
        try {
          const meta = JSON.parse(lead.buyerDetailsJson);
          originalSubject = meta.originalSubject || meta.subject;
          originalMessageId = meta.messageId;
        } catch (e) { }
      }

      const pkg = this.generateFirstResponsePackage({
        buyerName: lead.buyerName,
        productName: lead.productName,
        source: lead.source,
        companyName: lead.companyName || undefined,
        city: lead.city || undefined,
        state: lead.state || undefined,
        quantity: lead.quantity || undefined,
        email: lead.email,
        inquiryDate: lead.inquiryDate || lead.createdAt,
        originalSubject,
        originalMessageId,
        rawEmailBody: lead.rawEmailBody || undefined,
        buyerDetailsJson: lead.buyerDetailsJson || undefined
      }, rep, { forceStrategy: 'RECENT' });

      const threadState = EmailThreadService.extractFromLead(lead);
      const threadInReplyTo = threadState.lastMessageId || originalMessageId;
      const threadReferences = threadState.references.length > 0
        ? threadState.references.join(' ')
        : threadInReplyTo;

      await DispatchQueueService.enqueue({
        type: 'NEW_LEAD_INTRO',
        refId: lead.id,
        referenceNumber: `INQ-${lead.id.substring(0, 8).toUpperCase()}`,
        to: lead.email,
        cc: ccList.join(', '),
        replyTo: replyToList.join(', '),
        fromEmail,
        smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
        senderName: `${repName} | Aguatech Engineers`,
        subject: threadState.rootSubject ? EmailThreadService.formatReplySubject(threadState.rootSubject, pkg.emailSubject) : pkg.emailSubject,
        html: pkg.emailHtml,
        attachments: [
          {
            filename: 'Dingli AWP Catalog 2026.pdf',
            path: 'catalogs/Dingli AWP Catalog 2026.pdf',
            contentType: 'application/pdf'
          }
        ],
        inReplyTo: threadInReplyTo,
        references: threadReferences
      });

      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          autoReplyEmailStatus: 'QUEUED_FOR_DISPATCH'
        }
      });

      console.log(`⚡ [SPEED-TO-LEAD] Enqueued instant intro email for fresh inquiry ${lead.buyerName} <${lead.email}>`);
      return true;
    } catch (err: any) {
      console.warn(`Could not enqueue instant intro email for lead ${lead.id}:`, err.message);
      return false;
    }
  }
}
