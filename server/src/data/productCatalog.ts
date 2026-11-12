import { prisma } from '../db';
import {
  EquipmentBrand,
  CatalogSpecRow,
  MasterProductDefinition,
  CATALOG_VERSION
} from './catalogTypes';
import { EXTENDED_EQUIPMENT_CATALOG } from './productCatalogExtended';

export type { EquipmentBrand, CatalogSpecRow, MasterProductDefinition };
export { CATALOG_VERSION };

export const CORE_EQUIPMENT_CATALOG: MasterProductDefinition[] = [
  // ==========================================================
  // 1. MANUAL HAND PALLET TRUCKS & SPECIALTY PALLET TRUCKS (AEPL & STAKON)
  // ==========================================================
  {
    itemCode: 'AHPT 2.0',
    name: 'AEPL Manual Hydraulic Hand Pallet Truck 2.0 Ton (AHPT 2.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 16500,
    unit: 'NOS',
    stockQuantity: 15,
    reorderLevel: 5,
    description:
      '• Rated Safe Working Load: 2000 Kg (2.0 Ton) with Cold-Formed Channel Steel IS-2062 Forks\n' +
      '• Integrated Leak-Proof Cast Iron Hydraulic Pump with Hard Chrome Plated Ram Piston\n' +
      '• 3-Position Ergonomic Hand Lever Control (Raise, Neutral, Lower) with Overload Relief\n' +
      '• Fork Dimensions: 1150 x 550 mm / 1220 x 685 mm | Height: 85 mm Lowered to 200 mm Raised\n' +
      '• Dual Ø180 mm Polyurethane Steer Wheels & Tandem Ø80 mm Load Rollers with Entry Tip Guides',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0016-2',
      modelNumber: 'AHPT 2.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '85 mm Lowered to 200 mm Raised',
      dimensions: '1150 x 550 mm / 1220 x 685 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '2 Ton Economy/Industrial HPT, Tandem PU Wheels',
      searchAliases: 'ahpt 2.0 hand pallet truck 2 ton 2000kg manual trolley aepl-e-0016-2',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AHPT 2.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 x 550 mm (or 1220 x 685 mm Wide)' }
      ]
    }
  },
  {
    itemCode: 'AHPT 2.5',
    name: 'AEPL Manual Hydraulic Hand Pallet Truck 2.5 Ton (AHPT 2.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 18500,
    unit: 'NOS',
    stockQuantity: 18,
    reorderLevel: 5,
    description:
      '• Rated Safe Working Load: 2500 Kg (2.5 Ton) with Reinforced IS-2062 Channel Steel Forks\n' +
      '• Single-Piece Integrated Leak-Proof Cast Iron Hydraulic Pump with Overload Relief Valve\n' +
      '• 3-Position Ergonomic Hand Lever Control (Raise, Neutral, Lower) with Foot Release\n' +
      '• Fork Dimensions: 1150 x 550 mm (Std) / 1220 x 685 mm (Wide) | Height: 85 mm to 200 mm\n' +
      '• Dual Ø180 mm Polyurethane Steering Wheels & Tandem Ø80 mm PU Load Rollers with Entry Guide',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0016',
      modelNumber: 'AHPT 2.5',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2500 Kg (2.5 Ton)',
      liftHeight: '85 mm Lowered to 200 mm Raised',
      dimensions: '1150 x 550 mm / 1220 x 685 mm Forks',
      powerSupply: 'Manual Hydraulic Hand Pump',
      keyHighlights: 'Cast Iron Pump, PU/Nylon Wheels, Tandem Load Rollers',
      searchAliases: 'hpt hand pallet truck 2.5t 2500kg manual hydraulic trolley ahpt2.5 aepl-e-0016',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AHPT 2.5' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2500 Kg (2.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 x 550 mm (or 1220 x 685 mm Wide)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Min / Max Fork Height', value: '85 mm / 200 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Hydraulic Pump Unit', value: 'Single-Piece Leak-Proof Cast Iron DF/AC Pump with Chrome Ram' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels & Rollers', value: 'Ø180x50 mm PU Steering + Tandem Ø80x70 mm Load Rollers' }
      ]
    }
  },
  {
    itemCode: 'AHPT 3.0',
    name: 'AEPL Manual Hydraulic Hand Pallet Truck 3.0 Ton (AHPT 3.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 22500,
    unit: 'NOS',
    stockQuantity: 12,
    reorderLevel: 4,
    description:
      '• Rated Safe Working Load: 3000 Kg (3.0 Ton) Heavy-Duty Steel Fork Chassis\n' +
      '• High-Pressure Integrated Cast Iron Hydraulic Pump with Hard Chrome Plated Piston\n' +
      '• 3-Position Ergonomic Hand Control Lever + Overload Bypass Valve\n' +
      '• Fork Size: 1150 x 550 mm / 1220 x 685 mm | Min Height: 85 mm | Max Lift: 200 mm\n' +
      '• Heavy-Duty Ø180 mm Nylon / Polyurethane Wheels with Tandem Sealed Bearing Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0018',
      modelNumber: 'AHPT 3.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '85 mm to 200 mm',
      dimensions: '1150 x 550 mm / 1220 x 685 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '3 Ton Capacity, Reinforced Torsion Rods',
      searchAliases: 'hpt hand pallet truck 3t 3000kg manual hydraulic ahpt3.0 aepl-e-0018',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AHPT 3.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 x 550 mm / 1220 x 685 mm' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Min / Max Fork Height', value: '85 mm / 200 mm' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Pump & Valve', value: 'Heavy-Duty Cast Iron Pump with Pressure Relief Valve' },
        { category: 'C. WHEELS & CHASSIS', parameter: 'Wheels & Rollers', value: 'Ø180 mm Steering + Tandem Ø80 mm Nylon/PU Load Rollers' }
      ]
    }
  },
  {
    itemCode: 'AHPT 5.0',
    name: 'AEPL Heavy-Duty Hand Pallet Truck 5.0 Ton (AHPT 5.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 56000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Extra Heavy-Duty 5000 Kg (5.0 Ton) Safe Working Load Fabricated C-Channel Forks\n' +
      '• High-Capacity Heavy Cast Steel Hydraulic Pump Unit with Dual Seal Protection\n' +
      '• Fork Dimensions: 1150 x 580 mm / 1220 x 685 mm | Height Range: 90 mm to 205 mm\n' +
      '• Reinforced Steel Steering Wheels & Twin Heavy-Load Steel/PU Rollers\n' +
      '• Precision Lowering Throttle Valve & Safety Bypass for Die/Mould & Heavy Crate Handling',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0020',
      modelNumber: 'AHPT 5.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '5000 Kg (5.0 Ton)',
      liftHeight: '90 mm to 205 mm',
      dimensions: '1150 x 580 mm / 1220 x 685 mm',
      powerSupply: 'Manual Heavy Hydraulic Pump',
      keyHighlights: '5 Ton SWL, Steel/PU Heavy Rollers',
      searchAliases: '5 ton heavy hand pallet truck 5000kg die mould ahpt5 aepl-e-0020',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AHPT 5.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '5000 Kg (5.0 Ton Heavy Duty)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 580 mm / 1220 x 685 mm (Thickened Section)' },
        { category: 'B. HYDRAULIC SYSTEM', parameter: 'Pump & Cylinder', value: '5T Heavy-Duty Cast Pump with Hard Chrome Piston' }
      ]
    }
  },
  {
    itemCode: 'AHPT 2.5 SS',
    name: 'AEPL Stainless Steel SS304 Hand Pallet Truck 2.5 Ton (AHPT 2.5 SS)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 68500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Electropolished AISI SS-304 Full Stainless Steel Body for Pharma, Food & Cold Room Hygiene\n' +
      '• Rated Capacity: 2500 Kg | Fork Dimensions: 1150 x 520 mm (Min 85 mm to Max 200 mm)\n' +
      '• Galvanized / Stainless Sealed Waterproof Hydraulic Pump Unit with Food-Grade Hydraulic Oil\n' +
      '• Sealed Stainless Bearings & Non-Marking White Nylon / Polyurethane Cleanroom Wheels\n' +
      '• Corrosion-Proof Pins, Circlips & Grease Fittings for Wet Washdown Environments',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0022',
      modelNumber: 'AHPT 2.5 SS',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2500 Kg (2.5 Ton)',
      liftHeight: '85 mm to 200 mm',
      dimensions: '1150 x 520 mm (SS304)',
      powerSupply: 'Manual Sealed Waterproof Pump',
      keyHighlights: 'AISI SS304 Pharma & Cleanroom Grade',
      searchAliases: 'stainless steel ss304 pharma pallet truck food grade washdown aepl-e-0022',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AHPT 2.5 SS (Cleanroom SS304)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity', value: '2500 Kg' },
        { category: 'C. CHASSIS & FINISH', parameter: 'Construction Material', value: '100% AISI 304 Stainless Steel (Washdown Proof)' }
      ]
    }
  },
  {
    itemCode: 'AHPT 2.5 LF',
    name: 'AEPL Long Fork Hand Pallet Truck 2.5 Ton - 1500/1800/2000mm (AHPT 2.5 LF)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 34500,
    unit: 'NOS',
    stockQuantity: 5,
    reorderLevel: 2,
    description:
      '• Extended Long-Fork Design (1500 mm / 1800 mm / 2000 mm Fork Length) for Oversized Pallets\n' +
      '• Rated Safe Working Load: 2000 Kg to 2500 Kg with Twin Reinforced Push-Rod Under-Frame\n' +
      '• Heavy-Duty Leak-Proof Cast Iron Hydraulic Pump with Overload Protection Valve\n' +
      '• Lowered Fork Height: 85 mm | Raised Height: 200 mm | Overall Width: 550 / 685 mm\n' +
      '• Tandem Polyurethane Load Rollers & Twin Ø180 mm Steering Wheels with Entry Guides',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0026',
      modelNumber: 'AHPT 2.5 LF',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '2500 Kg (Long Fork)',
      liftHeight: '85 mm to 200 mm',
      dimensions: '1500 / 1800 / 2000 mm Length x 550 / 685 mm',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: 'Extended Fork 1500-2000mm for Two Pallets',
      searchAliases: 'long fork pallet truck 1500mm 1800mm 2000mm ahpt aepl-e-0026',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AHPT 2.5 LF' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Length Options', value: '1500 mm / 1800 mm / 2000 mm' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity', value: '2000 - 2500 Kg' }
      ]
    }
  },
  {
    itemCode: 'AHPT 1.0 LP',
    name: 'AEPL Low-Profile Hand Pallet Truck 1.0 Ton - 51mm Height (AHPT 1.0 LP)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 27500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Ultra-Low 51 mm / 35 mm Lowered Fork Profile for Low-Clearance Disposable & Export Pallets\n' +
      '• Rated Safe Working Load: 1000 Kg to 1500 Kg with High-Tensile Steel Fork Section\n' +
      '• Integrated Leak-Proof Hydraulic Pump (Raises from 51 mm to 165 mm)\n' +
      '• 3-Position Ergonomic Tiller Handle Control with Overload Pressure Bypass\n' +
      '• Compact Steel/PU Low-Profile Load Rollers with Entry Tip Guides',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0024',
      modelNumber: 'AHPT 1.0 LP',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1000 Kg - 1500 Kg',
      liftHeight: '51 mm Min to 165 mm Max',
      dimensions: '1150 x 550 mm',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: 'Low Height 51mm Disposable Pallet Entry',
      searchAliases: 'low profile hand pallet truck 51mm 35mm ultra low ahpt1.0 aepl-e-0024',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AHPT 1.0 LP' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lowered Height', value: '51 mm (Special Low Profile)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Raised Height', value: '165 mm' }
      ]
    }
  },
  {
    itemCode: 'ARPT 1.5',
    name: 'AEPL Reel & Paper Roll Carrier Pallet Truck 1.5 Ton (ARPT 1.5)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 36500,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Triangular Cradle-Fork Profile Engineered Specifically for Paper Reels, Cable Drums & Textiles\n' +
      '• Rated Capacity: 1500 Kg (Supports Reel Diameters Ø700 mm to Ø1500 mm)\n' +
      '• Fork Overall Width: 850 mm / 965 mm | Fork Length: 1150 mm | Lift Height: 85–200 mm\n' +
      '• Heavy-Duty Monolithic Hydraulic Pump with Slow-Lower Metering Valve\n' +
      '• Polyurethane Steering & Load Rollers for Floor-Safe Smooth Transportation',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0027',
      modelNumber: 'ARPT 1.5',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '85 mm to 200 mm',
      dimensions: '1150 x 850 / 965 mm (Ø700-1500mm Reels)',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: 'Cylindrical Reel & Coil Cradle Forks',
      searchAliases: 'reel pallet truck paper roll carrier cable drum cradle arpt aepl-e-0027',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ARPT 1.5' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Reel Diameter Range', value: 'Ø700 mm to Ø1500 mm Cylindrical Reels' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity', value: '1500 Kg' }
      ]
    }
  },
  {
    itemCode: 'AHL 1.0',
    name: 'AEPL High-Lift Scissor Hand Pallet Truck 1.0 Ton - 800mm (AHL 1.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 38500,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Combines Hand Pallet Truck & Ergonomic Scissor Worktable (85 mm to 800 mm Lift Height)\n' +
      '• Rated Capacity: 1000 Kg (1.0 Ton) with Automatic Outrigger Floor Stabilizers >400 mm\n' +
      '• Telescopic Dual-Stage Hydraulic Cylinder for Quick-Lift Light Load & Standard Heavy Lift\n' +
      '• Fork Size: 1150 x 540 mm for Open-Bottom Euro/Industrial Pallets & Machine Feeding\n' +
      '• High-Grade Polyurethane Steering Wheels & Nylon Front Rollers with Foot Release Lever',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0030',
      modelNumber: 'AHL 1.0',
      brand: 'AEPL',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '85 mm Lowered to 800 mm Ergonomic Height',
      dimensions: '1150 x 540 mm Open-Bottom Pallet Forks',
      powerSupply: 'Manual Telescopic Hydraulic Pump',
      keyHighlights: '800mm High Lift, Auto Outrigger Stabilizers',
      searchAliases: 'high lift scissor pallet truck 800mm ergonomic workstation ahl1.0 aepl-e-0030',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AHL 1.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height Range', value: '85 mm to 800 mm (Workstation Height)' },
        { category: 'B. SAFETY FEATURES', parameter: 'Anti-Tipping Lock', value: 'Automatic Self-Actuating Stabilizers above 400 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'STAKON HPT 3000',
    name: 'Stakon Manual Hydraulic Hand Pallet Truck 3.0 Ton (HPT 3000)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'HAND_PALLET_TRUCK',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 23500,
    unit: 'NOS',
    stockQuantity: 10,
    reorderLevel: 3,
    description:
      '• Stakon German-Spec C-Section Steel Fork Chassis Rated for 3000 Kg Continuous Duty\n' +
      '• One-Piece Sealed Cast Steel Hydraulic Pump with Hardened Chrome Piston Rod\n' +
      '• Ergonomic Looped Soft-Grip Tiller Handle with 3-Function Trigger Lever\n' +
      '• Fork Dimensions: 1150 x 550 mm / 1220 x 685 mm | Lowered Height: 85 mm | Lift: 200 mm\n' +
      '• Twin Ø180 mm Polyurethane Steer Wheels & Tandem Ø80 mm PU Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-HPT3',
      modelNumber: 'STAKON HPT 3000',
      brand: 'STAKON',
      presetKey: 'HAND_PALLET_TRUCK',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '85 mm to 200 mm',
      dimensions: '1150 x 550 mm / 1220 x 685 mm',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: 'Stakon Authorized Series, 3T Capacity',
      searchAliases: 'stakon hpt 3000 hand pallet truck 3 ton stk-e-hpt3',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON HPT 3000' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 550 mm / 1220 x 685 mm' }
      ]
    }
  },

  // ==========================================================
  // 2. ELECTRIC / BATTERY OPERATED PALLET TRUCKS (BOPT) - STAKON & AEPL
  // ==========================================================
  {
    itemCode: 'ACSE 15',
    name: 'AEPL Semi-Electric Pallet Truck 1.5 Ton - Powered Drive (ACSE 15)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 88000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Semi-Electric Pallet Truck: Motorized Battery Traction Drive + Manual Hydraulic Pump Lift\n' +
      '• Rated Load Capacity: 1500 Kg | Compact Chassis for Tight Loading Docks & Lorries\n' +
      '• Equipped with 24V Lithium-Ion / Dry Battery Pack & Built-In Automatic Charger\n' +
      '• Ergonomic Tiller Handle with Forward/Reverse Thumb Accelerator & Emergency Belly Button\n' +
      '• Electromagnetic Service & Parking Brake with High-Grip Polyurethane Drive Wheel',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0155',
      modelNumber: 'ACSE 15',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '85 mm to 200 mm',
      dimensions: '1150 x 550 / 685 mm Forks',
      powerSupply: '24V Battery Powered Traction + Manual Lift',
      keyHighlights: 'Compact Semi-Electric BOPT, Li-Ion Option',
      searchAliases: 'semi electric pallet truck acse 15 bopt motorized drive 1.5t aepl-e-0155',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ACSE 15 (Semi-Electric Drive)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity', value: '1500 Kg' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Traction System', value: 'DC/BLDC Powered Traction Drive + Electromagnetic Brake' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Battery Pack', value: '24V Maintenance-Free / Lithium-Ion Plug-and-Play Battery' }
      ]
    }
  },
  {
    itemCode: 'ASEP 1.5',
    name: 'Stakon / AEPL Full Electric Pallet Truck (BOPT) 1.5 Ton (ASEP 1.5)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 118000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Fully Electric Walkie Pallet Truck (BOPT): 100% Motorized Lifting & Motorized Travel\n' +
      '• Rated Safe Working Load: 1500 Kg (1.5 Ton) | Forks: 1150 x 550 / 685 mm\n' +
      '• Quick-Swap 48V / 24V Lithium-Ion Battery Pack with External Fast Smart Charger\n' +
      '• Ergonomic Control Tiller with Dual Butterfly Switches, Turtle Crawl Mode & Belly Reverse\n' +
      '• High-Torque Brushless Drive Motor with Regenerative Electromagnetic Braking System',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0023-15',
      modelNumber: 'ASEP 1.5',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '85 mm to 200 mm (Electric Hydraulic Lift)',
      dimensions: '1150 x 550 / 685 mm | Turning Radius: 1360 mm',
      powerSupply: '48V/24V Lithium-Ion Battery + Brushless Drive',
      keyHighlights: 'Full Electric Drive & Lift, Compact Walkie BOPT',
      searchAliases: 'asep 1.5 stakon electric pallet truck bopt lithium battery walkie stk-e-0023-15',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'ASEP 1.5 (Walkie Electric Pallet Truck)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions', value: '1150 x 550 mm / 1150 x 685 mm' },
        { category: 'B. DRIVE & LIFT SYSTEM', parameter: 'Drive & Lift Motors', value: 'Motorized BLDC Drive (0.75 kW) + 0.8 kW Electric Hydraulic Pump' },
        { category: 'C. BATTERY & CONTROLLER', parameter: 'Battery & Braking', value: 'Plug-In Lithium-Ion Pack + Regenerative Electromagnetic Disc Brake' }
      ]
    }
  },
  {
    itemCode: 'ASEP 2.0',
    name: 'Stakon / AEPL Electric Pallet Truck (BOPT) 2.0 Ton (ASEP 2.0)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 135000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Stakon Heavy-Duty Electric Pallet Truck (BOPT) 2000 Kg — Motorized Drive & Electric Lift\n' +
      '• Equipped with High-Efficiency Brushless AC/DC Traction Motor & Programmable Controller\n' +
      '• Quick-Interchangeable 48V / 24V Lithium-Ion Battery with BDI Discharge Meter & Smart Charger\n' +
      '• Ergonomic Tiller Head with Butterfly Thumb Throttles, Horn & Safety Anti-Crush Belly Switch\n' +
      '• Fork Size: 1150 x 560 / 685 mm | Regenerative Electromagnetic Brake & PU Drive Wheel',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0023-20',
      modelNumber: 'ASEP 2.0',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '85 mm to 200 mm (Powered Hydraulic Lift)',
      dimensions: '1150 x 560 / 685 mm | Small Turning Radius 1390 mm',
      powerSupply: '48V/24V Li-Ion / Maintenance-Free Battery',
      keyHighlights: 'Stakon ASEP 2.0 Electric BOPT, Brushless Drive, Anti-Crush Belly Button',
      searchAliases: 'asep 2.0 asep2.0 stakon electric pallet truck bopt 2 ton 2000kg stk-e-0023-20',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'ASEP 2.0 — Stakon Electric Walkie Pallet Truck (BOPT)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Fork Dimensions (L x W)', value: '1150 mm (L) x 560 / 685 mm (Outer Width)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Min / Max Fork Height', value: '85 mm Lowered / 200 mm Raised (Motorized Lift)' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Traction & Lift Motors', value: '1.0 kW High-Torque Drive Motor + 0.8 kW Electro-Hydraulic Pump' },
        { category: 'B. DRIVE & HYDRAULICS', parameter: 'Safety & Braking', value: 'Electromagnetic Fail-Safe Brake + Safety Belly Reverse Button + Crawl Speed' },
        { category: 'C. BATTERY & ELECTRICALS', parameter: 'Battery & Controller', value: '48V/20Ah Li-Ion (or 24V/100Ah) + Programmable Controller + Smart Charger' }
      ]
    }
  },
  {
    itemCode: 'ACEP 2.0',
    name: 'AEPL Heavy-Duty Lithium-Ion Full Electric Pallet Truck 2.0 Ton (ACEP 2.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 185000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Industrial Full Electric Pallet Truck (BOPT) Rated 2000 Kg Continuous Shift\n' +
      '• 48V / 24V High-Capacity Lithium-Ion Battery with Opportunity Fast Charging (2-Hr Full Charge)\n' +
      '• Curtis / ZAPI Programmable Controller with AC Drive & Smooth Ramp Anti-Rollback\n' +
      '• Reinforced Chassis, 1150 x 685 mm Forks, Castors & Twin Polyurethane Tandem Rollers\n' +
      '• Low-Speed Tight-Space Crawl Function with Upright Tiller Operating Capability',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0159',
      modelNumber: 'ACEP 2.0',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '85 mm to 205 mm',
      dimensions: '1150 x 560 / 685 mm',
      powerSupply: '48V Lithium-Ion Fast Charge Battery',
      keyHighlights: 'Curtis/ZAPI AC Drive, Upright Tiller Crawl Mode',
      searchAliases: 'acep 2.0 electric pallet truck bopt lithium ion 2 ton aepl aepl-e-0159',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ACEP 2.0 (Heavy Shift BOPT)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity', value: '2000 Kg (2.0 Ton)' },
        { category: 'B. DRIVE & CONTROLS', parameter: 'Controller & Drive', value: 'Curtis/ZAPI AC Traction Controller + Anti-Rollback Ramp Hold' }
      ]
    }
  },
  {
    itemCode: 'FEPT 2000',
    name: 'Stakon Industrial AC Full Electric Pallet Truck 2.0 Ton (FEPT 2000)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 225000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon Heavy Industrial BOPT 2000 Kg Built with Rigid C-90 Steel Fork Frame Construction\n' +
      '• German-Grade AC Drive Unit & Curtis / ZAPI MOS Controller with Thermal Overload Cut-Off\n' +
      '• Optional Stand-On Foldable Platform & Protective Side Arms for Long Warehouse Runs\n' +
      '• Heavy-Duty 24V / 210Ah Traction Battery with External Automatic Smart Charger\n' +
      '• Vertical Battery Extraction & Dual Side Stabilizer Casters for High-Speed Cornering Stability',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0024-S',
      modelNumber: 'FEPT 2000',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '85 mm to 205 mm',
      dimensions: '1150 x 560 / 685 mm C-90 Rail',
      powerSupply: '24V/210Ah Traction Battery + AC Drive',
      keyHighlights: 'Stakon C-90 Steel Rails, AC Drive, ZAPI/Curtis Controller',
      searchAliases: 'fept 2000 stakon full electric pallet truck bopt 2t stk-e-0024-s',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON FEPT 2000' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity', value: '2000 Kg' },
        { category: 'B. TRACTION & BATTERY', parameter: 'Controller & Battery', value: 'AC Drive + ZAPI/Curtis Controller + 24V/210Ah Industrial Battery' }
      ]
    }
  },
  {
    itemCode: 'EPT 3000',
    name: 'Stakon Stand-On Rider Electric Pallet Truck 3.0 Ton (EPT 3000)',
    brand: 'STAKON',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 465000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• 3000 Kg (3.0 Ton) Heavy-Duty Rider-Type Electric Pallet Truck with Foldable Stand-On Platform\n' +
      '• Padded Hinged Side Guard Arms & EPS (Electronic Power Steering) for Effortless Maneuvering\n' +
      '• High-Output AC Traction Motor + Curtis / ZAPI Controller with Regenerative Braking\n' +
      '• 24V / 280Ah Industrial Deep-Cycle Traction Battery with Side Roll-Out Replacement\n' +
      '• Auto-Deceleration During Turning & Emergency Belly Reverse Switch',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0026',
      modelNumber: 'EPT 3000',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '3000 Kg (3.0 Ton)',
      liftHeight: '85 mm to 205 mm',
      dimensions: '1150 x 560 / 685 mm',
      powerSupply: '24V/280Ah Battery + EPS AC Drive',
      keyHighlights: '3 Ton Rider Platform, EPS Steering, Side Arms',
      searchAliases: 'ept 3000 stakon rider electric pallet truck 3 ton bopt stk-e-0026',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON EPT 3000 (Stand-On Rider BOPT)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '3000 Kg (3.0 Ton)' },
        { category: 'B. DRIVE & STEERING', parameter: 'Power Steering', value: 'Electronic Power Steering (EPS) + Auto Turn Slowdown' }
      ]
    }
  },
  {
    itemCode: 'AEPT-TOW 3.0',
    name: 'AEPL Electric Industrial Tow Tractor / Tugger 3.0 Ton (AEPT-TOW 3.0)',
    brand: 'AEPL',
    category: 'PALLET_TRUCKS',
    presetKey: 'ELECTRIC_PALLET_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 315000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• 3000 Kg (3.0 Ton) Horizontal Towing Capacity Electric Tugger Tractor for Plant Trolley Trains\n' +
      '• High-Torque AC Drive Motor with Curtis Programmable Controller & Electromagnetic Brake\n' +
      '• Ergonomic Operator Compartment / Stand-On Platform with Quick-Coupling Multi-Height Hitch\n' +
      '• 24V/210Ah or 48V Li-Ion Battery Pack with External Smart Charger & BDI Display\n' +
      '• High-Grip Drive Tire & Solid Non-Marking Castors with LED Beacons & Horn',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0160-T3',
      modelNumber: 'AEPT-TOW 3.0',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_PALLET_TRUCK',
      loadCapacity: '3000 Kg Towing Capacity',
      liftHeight: 'Ground Towing Coupling',
      dimensions: 'Compact Tugger Chassis',
      powerSupply: '24V/48V Battery AC Drive',
      keyHighlights: '3T Plant Trolley Towing, Curtis AC Controller',
      searchAliases: 'electric tow truck tugger tractor trolley puller 3 ton aepl-e-0160-t3',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AEPT-TOW 3.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Towing Capacity', value: '3000 Kg' }
      ]
    }
  },

  // ==========================================================
  // 3. SCISSOR LIFT TABLES (MOBILE, POWERED, LOW-PROFILE & PIT MOUNTED) - AEPL
  // ==========================================================
  {
    itemCode: 'ASPS150',
    name: 'AEPL Mobile Hydraulic Scissor Lift Table 150 Kg (ASPS150)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 28500,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Mobile Hydraulic Scissor Lift Trolley Rated 150 Kg — Double Scissor 300 mm to 1100 mm Lift\n' +
      '• Top Steel Platform Size: 700 x 450 mm with Heavy Powder-Coated Anti-Corrosion Frame\n' +
      '• Ergonomic Foot Pedal Hydraulic Pump with Hand-Lever Controlled Precision Lowering\n' +
      '• High-Grade Polyurethane Castors (2 Fixed Front + 2 Swivel Rear with Foot Parking Brakes)\n' +
      '• Integrated Overload Safety Valve & Chromed Piston Cylinder for Die/Tool Transfer',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0037',
      modelNumber: 'ASPS150',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '150 Kg',
      liftHeight: '300 mm Closed to 1100 mm Raised (Double Scissor)',
      dimensions: '700 x 450 mm Platform',
      powerSupply: 'Manual Foot Hydraulic Pump',
      keyHighlights: '150 Kg Double Scissor Trolley, 1100 mm High Lift',
      searchAliases: 'asps150 mobile scissor lift table trolley 150kg siccor aepl-e-0037',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASPS150 (Mobile Double Scissor Table)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load Capacity', value: '150 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Table Size', value: '700 x 450 mm' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Height Range (Min - Max)', value: '300 mm to 1100 mm' }
      ]
    }
  },
  {
    itemCode: 'ASPS350',
    name: 'AEPL Mobile Hydraulic Scissor Lift Table 350 Kg (ASPS350)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 64000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Heavy-Duty Double Scissor Mobile Hydraulic Lift Table Rated 350 Kg (350–1300 mm Height)\n' +
      '• Platform Size: 910 x 500 mm Solid MS Plate Top with Foldable Chromed Push Handle\n' +
      '• Foot-Operated Leak-Proof Hydraulic Pump & Handle Trigger Controlled Descent\n' +
      '• Heavy-Duty Ø125 mm Polyurethane Wheels (2 Swivel Lockable Castors with Heel Guards)\n' +
      '• Integrated Overload Relief Valve & Mechanical Maintenance Safety Bar',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0039',
      modelNumber: 'ASPS350',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '350 Kg',
      liftHeight: '350 mm Closed to 1300 mm Raised',
      dimensions: '910 x 500 mm Platform',
      powerSupply: 'Manual Foot Hydraulic Pump',
      keyHighlights: '350 Kg Double Scissor, 1300 mm Lift Height',
      searchAliases: 'asps350 mobile scissor lift table trolley 350kg siccor aepl-e-0039',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASPS350 (Double Scissor Trolley)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load Capacity', value: '350 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Table Size', value: '910 x 500 mm' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Height Range (Min - Max)', value: '350 mm to 1300 mm' }
      ]
    }
  },
  {
    itemCode: 'ASPS500',
    name: 'AEPL Mobile Hydraulic Scissor Lift Table 500 Kg (ASPS500)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 42000,
    unit: 'NOS',
    stockQuantity: 8,
    reorderLevel: 2,
    description:
      '• Industrial Mobile Hydraulic Scissor Lift Table Rated 500 Kg (Up to 1500 mm High Lift)\n' +
      '• Generous Anti-Skid Steel Top Platform: 1220 x 610 mm / 1000 x 500 mm\n' +
      '• Smooth Foot-Pedal Hydraulic Pumping Action with Handle-Mounted Stepless Lowering Lever\n' +
      '• 4 Heavy-Duty Ø150 mm Polyurethane Wheels with Total Wheel Brake & Anti-Pinch Guard\n' +
      '• Overload Pressure Relief Valve & Hard Chrome Plated Hydraulic Lift Cylinder',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0041',
      modelNumber: 'ASPS500',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '500 Kg (0.5 Ton)',
      liftHeight: '340/475 mm to 1000/1500 mm',
      dimensions: '1220 x 610 mm / 1000 x 500 mm',
      powerSupply: 'Manual Foot Hydraulic Pump (DC Optional)',
      keyHighlights: '500 Kg Mobile Scissor Trolley, PU Braking Castors',
      searchAliases: 'asps500 mobile scissor lift table trolley 500kg siccor aepl-e-0041',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASPS500 (Mobile Hydraulic Lift Table)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load Capacity', value: '500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform Table Size', value: '1220 x 610 mm / 1000 x 500 mm' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Height Range', value: '340–1000 mm (Single) / 475–1500 mm (Double)' }
      ]
    }
  },
  {
    itemCode: 'ASPS800',
    name: 'AEPL Mobile Double-Scissor Hydraulic Lift Table 800 Kg (ASPS800)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 54500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Heavy Double-Scissor Mobile Hydraulic Lift Table Rated 800 Kg (Up to 1500 mm High Lift)\n' +
      '• Large Top Steel Deck: 1220 x 610 mm with Closed Height 475 mm & Anti-Pinch Safety Gap\n' +
      '• Quick-Action Foot Pedal Hydraulic Pump + Handle Trigger Precision Lowering Control\n' +
      '• Heavy-Duty Ø150 mm Polyurethane Wheels with 2 Swivel Lock Brakes & Push Bar\n' +
      '• Built-In Overload Protection Relief Valve & Maintenance Support Lock Struts',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0042',
      modelNumber: 'ASPS800',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '800 Kg (0.8 Ton)',
      liftHeight: '475 mm Closed to 1500 mm High Lift',
      dimensions: '1220 x 610 mm Platform',
      powerSupply: 'Manual Foot Hydraulic Pump',
      keyHighlights: '800 Kg Double Scissor High Lift 1500 mm',
      searchAliases: 'asps800 mobile scissor lift table 800kg 1500mm siccor aepl-e-0042',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASPS800 (Double Scissor Mobile)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '800 Kg | 475 mm to 1500 mm' }
      ]
    }
  },
  {
    itemCode: 'ASP1000',
    name: 'AEPL Mobile Hydraulic Scissor Lift Table 1000 Kg (ASP1000)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 49500,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Heavy-Duty 1000 Kg (1.0 Ton) Mobile Hydraulic Scissor Lift Table / Die Loader Trolley\n' +
      '• Top Steel Platform: 1000 x 500 mm / 1016 x 510 mm | Height: 380 mm Min to 1000 mm Max\n' +
      '• Foot-Operated High-Pressure Hydraulic Pump with Finger-Tip Stepless Descent Release Valve\n' +
      '• Reinforced Steel Scissor Arms (IS-2062) with Pinch Guard & Mechanical Safety Service Bars\n' +
      '• Heavy-Duty Ø150 mm Polyurethane Wheels (2 Rigid + 2 Swivel with Total Brakes)',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0043',
      modelNumber: 'ASP1000',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '380 mm Lowered to 1000 mm Raised (Optional 1500 mm)',
      dimensions: '1000 x 500 mm / 1016 x 510 mm Top Deck',
      powerSupply: 'Foot-Operated Hydraulic Pump (Battery Optional)',
      keyHighlights: '1 Ton Mobile Scissor Table, Die Loader Trolley',
      searchAliases: 'asp1000 asp 1000 mobile scissor lift table siccor trolley 1000kg 1 ton aepl-e-0043',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL ASP1000 (Mobile Hydraulic Scissor Lift Table)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton Uniformly Distributed)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Top Platform Size (L x W)', value: '1000 x 500 mm / 1016 x 510 mm Solid Steel Deck' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Closed / Raised Height', value: '380 mm Lowered / 1000 mm Maximum Raised Height' },
        { category: 'B. HYDRAULIC & SCISSOR', parameter: 'Pump & Cylinder', value: 'Foot-Pedal High Pressure Pump + Hard-Chrome Honed Cylinder + Overload Valve' },
        { category: 'C. WHEELS & SAFETY', parameter: 'Mobility & Brakes', value: '4 x Ø150 mm PU Wheels (2 Swivel Total Lock Brakes + Push Handle + Toe Guard)' }
      ]
    }
  },
  {
    itemCode: 'ASP1500',
    name: 'AEPL Heavy Mobile Hydraulic Scissor Lift Table 1500 Kg (ASP1500)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 74000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Extra Heavy-Duty 1500 Kg (1.5 Ton) Mobile Scissor Die-Loading Table Trolley\n' +
      '• Platform Size: 1220 x 610 mm Chequered / Plain Heavy Plate | Height: 420 mm to 1000 mm\n' +
      '• Dual-Speed Quick-Lift Foot Hydraulic Pump with Chromed Ram & Overload Relief Valve\n' +
      '• Thickened IS-2062 Scissor Linkages with Self-Lubricating Phosphor Bronze Bushings\n' +
      '• Heavy-Duty Ø150 mm Iron-Core PU Wheels with Swivel Foot Locks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0045',
      modelNumber: 'ASP1500',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '420 mm to 1000 mm',
      dimensions: '1220 x 610 mm',
      powerSupply: 'Dual-Speed Foot Hydraulic Pump',
      keyHighlights: '1.5 Ton Heavy Die Trolley, 1220x610mm',
      searchAliases: 'asp1500 mobile scissor lift table 1500kg 1.5t die loader siccor aepl-e-0045',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASP1500' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity', value: '1500 Kg' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Lift', value: '1220 x 610 mm | 420 mm to 1000 mm' }
      ]
    }
  },
  {
    itemCode: 'ADG002',
    name: 'AEPL Battery Powered Mobile Scissor Lift Table 500 Kg (ADG002)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'MOBILE_SCISSOR_LIFT',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 82000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• 12V DC Battery-Powered Electro-Hydraulic Push-Button Mobile Scissor Lift Table (500 Kg)\n' +
      '• Platform Size: 1000 x 520 mm | Closed Height: 440 mm | Raised Height: 950 / 1320 mm\n' +
      '• Push-Button Up/Down Control + Emergency Stop Switch on Ergonomic Push Handle\n' +
      '• Integrated 12V/60Ah Battery & Auto Charger with Battery Charge Level Indicator\n' +
      '• PU Heavy Castors with Total Foot Brake + Hydraulic Check Valve Anti-Drop Safety',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0051',
      modelNumber: 'ADG002',
      brand: 'AEPL',
      presetKey: 'MOBILE_SCISSOR_LIFT',
      loadCapacity: '500 Kg',
      liftHeight: '440 mm to 950 / 1320 mm (Battery Electric)',
      dimensions: '1000 x 520 mm',
      powerSupply: '12V DC Battery Electro-Hydraulic Powerpack',
      keyHighlights: 'Electric Push-Button Lift, 12V Battery + Charger',
      searchAliases: 'adg002 powered electric mobile scissor lift table 500kg battery aepl-e-0051',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ADG002 (DC Powered Mobile Scissor Table)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '500 Kg | 440 to 1320 mm Push-Button Electric Lift' }
      ]
    }
  },
  {
    itemCode: 'ALPSL2000',
    name: 'AEPL Low-Profile Pitless Electric Scissor Lift Table 2.0 Ton (ALPSL2000)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'LOW_PROFILE_SCISSOR',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 235000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Zero-Pit Low-Profile Stationary Hydraulic Scissor Lift (Closed Height Just 85 mm to 105 mm)\n' +
      '• Rated Safe Working Load: 2000 Kg (2.0 Ton) | Platform: 1600 x 1200 mm (Optional Approach Ramp)\n' +
      '• Allows Direct Pallet Truck Loading from Shop Floor Without Civil Pit Excavation\n' +
      '• External 415V 3-Phase Compact Hydraulic Powerpack + 24V Hand/Pedestal Push-Button Control\n' +
      '• Safety Aluminum Anti-Pinch Trip Bar Under Full Platform Perimeter & Hose-Burst Valve',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0076-20',
      modelNumber: 'ALPSL2000',
      brand: 'AEPL',
      presetKey: 'LOW_PROFILE_SCISSOR',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '105 mm Closed to 860 mm Raised',
      dimensions: '1600 x 1200 mm (Pitless Flat/E-Shape/U-Shape)',
      powerSupply: '415V 3-Phase External Hydraulic Powerpack',
      keyHighlights: 'No Civil Pit Needed, 105mm Closed, Perimeter Toe-Guard',
      searchAliases: 'alpsl2000 low profile scissor lift pitless 2 ton aepl-e-0076-20',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ALPSL2000 (Pit-Free Low Profile)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Closed / Raised Height', value: '105 mm Closed / 860 mm Raised' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Capacity', value: '1600 x 1200 mm | 2000 Kg' }
      ]
    }
  },
  {
    itemCode: 'AG-SCLFT-2T',
    name: 'AEPL Stationary Pit-Mounted Hydraulic Scissor Lift 2.0 Ton (AG-SCLFT-2T)',
    brand: 'AEPL',
    category: 'SCISSOR_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 285000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Industrial Pit-Mounted / Floor Stationary Hydraulic Scissor Lift Table Rated 2000 Kg\n' +
      '• Chequered Anti-Skid Platform: 1800 x 1200 mm | Stroke/Net Lift: 1800 mm (Closed: 350 mm)\n' +
      '• 2.2 kW (3 HP) 415V 3-Phase Hydraulic Powerpack with Bucher/Yukon Check & Relief Valves\n' +
      '• Twin Solid Honed Hydraulic Cylinders with Hard Chrome Plated Rams & Hose-Burst Lock\n' +
      '• Perimeter Anti-Pinch Safety Trip Bar, Limit Switch & 24V Control Pedestal',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0001',
      modelNumber: 'AG-SCLFT-2T',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '350 mm Closed to 2150 mm Raised (1800 mm Net)',
      dimensions: '1800 x 1200 mm',
      powerSupply: '415V 3-Phase AC, 2.2 kW Powerpack',
      keyHighlights: 'Heavy Pit Scissor Lift, Anti-Pinch Toe Guard',
      searchAliases: 'stationary scissor lift pit mounted 2 ton hydraulic table aepl-e-0001',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AG-SCLFT-2T' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Platform', value: '2000 Kg | 1800 x 1200 mm' }
      ]
    }
  },

  // ==========================================================
  // 4. MANUAL, SEMI-ELECTRIC & FULL ELECTRIC STACKERS / REACH TRUCKS / FORKLIFTS
  // ==========================================================
  {
    itemCode: 'AMS 1.0',
    name: 'AEPL Manual Hydraulic Pallet Stacker 1.0 Ton - 1.6m (AMS 1.0)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 44500,
    unit: 'NOS',
    stockQuantity: 8,
    reorderLevel: 3,
    description:
      '• Manual Hydraulic Pedestrian Stacker Rated 1000 Kg (1.0 Ton) | Lift Height: 1600 mm\n' +
      '• Dual Lifting Operation: Ergonomic Handlebar Pumping + Heavy Foot Pedal Hydraulic Lift\n' +
      '• Adjustable Forged Forks (320 to 740 mm Width, 1150 mm Length) for Open-Bottom Pallets\n' +
      '• Heavy C-Channel IS-2062 Mast with Operator Mesh Safety Screen & Twist-Knob Descent\n' +
      '• High-Grade Ø180 mm Polyurethane Steer Castors with Foot Parking Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0061-10',
      modelNumber: 'AMS 1.0',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '1600 mm (1.6m) / Optional 2500 mm Duplex',
      dimensions: '1150 mm Adjustable Forks | Min 90 mm',
      powerSupply: 'Manual Hand + Foot Hydraulic Pump',
      keyHighlights: 'Zero Battery Required, Adjustable Forged Forks',
      searchAliases: 'ams 1.0 manual hydraulic stacker 1 ton 1.6m ag-mnstk-10 aepl-e-0061-10',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AMS 1.0 (Manual Stacker)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Load & Lift', value: '1000 Kg (1.0 Ton) | 1600 mm Max Lift' }
      ]
    }
  },
  {
    itemCode: 'AG-MNSTK-10',
    name: 'AEPL Manual Hydraulic Pallet Stacker 1.0 Ton Standard (AG-MNSTK-10)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 42000,
    unit: 'NOS',
    stockQuantity: 8,
    reorderLevel: 3,
    description:
      '• Manual Hydraulic Stacker Rated 1000 Kg (1.0 Ton) with 1.6m High-Strength C-Channel Mast\n' +
      '• Dual Action Hand & Foot Hydraulic Pumping Mechanism with Hard-Chromed Piston Ram\n' +
      '• Adjustable Forged Forks (1150 mm Length) for Open-Bottom Industrial Pallets & Die Loading\n' +
      '• Wire-Mesh Mast Guard Protecting Operator with Precision Hand-Knob Controlled Descent\n' +
      '• Nylon / Polyurethane Steering Castors with Integrated Foot Parking Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0061-STD',
      modelNumber: 'AG-MNSTK-10',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '1600 mm (1.6m)',
      dimensions: '1150 mm Adjustable Forks',
      powerSupply: 'Manual Hand & Foot Hydraulic Pump',
      keyHighlights: 'C-Channel Mast, Dual Hand/Foot Pump',
      searchAliases: 'ag-mnstk-10 manual stacker 1 ton aepl-e-0061-std',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AG-MNSTK-10 (Manual Stacker)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1000 Kg (1.0 Ton) @ 500 mm LC' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Max Lift Height / Forks', value: '1600 mm | 1150 mm Adjustable Forged Forks' },
        { category: 'B. HYDRAULIC & SAFETY', parameter: 'Pump & Safety Guard', value: 'Dual Hand/Foot Hydraulic Pump + Wire Mesh Mast Screen' }
      ]
    }
  },
  {
    itemCode: 'AMS 1.5',
    name: 'AEPL Manual Hydraulic Stacker 1.5 Ton - 1.6m/3.0m (AMS 1.5)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'MANUAL_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 58000,
    unit: 'NOS',
    stockQuantity: 5,
    reorderLevel: 2,
    description:
      '• Manual Hydraulic Stacker Rated 1500 Kg (1.5 Ton) | 1600 mm to 3000 mm Mast Options\n' +
      '• Reinforced Cold-Formed C-Channel Mast IS-2062 with Dual Lifting Leaf Chains (6:1 Safety)\n' +
      '• Ergonomic Tiller Pump Handle + Quick-Lift Foot Pedal Pump with Overload Relief Valve\n' +
      '• Adjustable Solid Forged Steel Forks (Available in Straddle Leg Variant for Closed Pallets)\n' +
      '• Sealed Mast Rollers & Heavy-Duty Polyurethane Steering Wheels with Dual Foot Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0062',
      modelNumber: 'AMS 1.5',
      brand: 'AEPL',
      presetKey: 'MANUAL_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '1600 mm / 2500 mm / 3000 mm',
      dimensions: '1150 mm Forks',
      powerSupply: 'Manual Hydraulic Pump',
      keyHighlights: '1.5T Manual Lifting, Straddle Option Available',
      searchAliases: 'ams 1.5 manual stacker 1.5 ton 1500kg straddle aepl-e-0062',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AMS 1.5' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1500 Kg | 1600 mm to 3000 mm' }
      ]
    }
  },
  {
    itemCode: 'ASES 1.0',
    name: 'AEPL Semi-Electric Hydraulic Stacker 1.0 Ton - 3.0m (ASES 1.0)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 128000,
    unit: 'NOS',
    stockQuantity: 5,
    reorderLevel: 2,
    description:
      '• Semi-Electric Stacker: Powered 12V Electro-Hydraulic Lifting + Manual Push/Pull Movement\n' +
      '• Rated Load Capacity: 1000 Kg (1.0 Ton) | Duplex Mast Lift Height: 3000 mm (3.0 Meter)\n' +
      '• Equipped with 1.6 kW DC Hydraulic Powerpack, Key Switch & Built-In Automatic Charger\n' +
      '• 12V / 120Ah Deep-Cycle Industrial Battery with Up/Down Lever & Emergency Cutoff Switch\n' +
      '• High-Grade Polyurethane Steering Wheels with Mechanical Brake & Ergonomic Push Handles',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0063-10',
      modelNumber: 'ASES 1.0',
      brand: 'AEPL',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '3000 mm (Optional 1600 - 3500 mm)',
      dimensions: '1150 mm Forks (Adjustable Width)',
      powerSupply: '12V/120Ah Battery Electric Lift + Manual Push',
      keyHighlights: 'Electric Lifting + Manual Push, Built-In Charger',
      searchAliases: 'ases 1.0 semi electric stacker electrical 1 ton 3m aepl-e-0063-10',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASES 1.0 (Semi-Electric Stacker)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operation Mode', value: 'Battery Electric Hydraulic Lift + Manual Push/Pull' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '1000 Kg | 3000 mm Duplex Mast' }
      ]
    }
  },
  {
    itemCode: 'ASES 1.5',
    name: 'AEPL Semi-Electric Hydraulic Stacker 1.5 Ton - 3.5m (ASES 1.5)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 148000,
    unit: 'NOS',
    stockQuantity: 6,
    reorderLevel: 2,
    description:
      '• Semi-Electric Hydraulic Stacker: Battery-Powered Hydraulic Lifting & Manual Push Movement\n' +
      '• Rated Capacity: 1500 Kg (1.5 Ton) at 500 mm Load Center | Lift: 1600 to 3500 mm Duplex Mast\n' +
      '• 1.6 kW DC Hydraulic Powerpack with Proportional Lowering Valve & Explosion-Proof Check Valve\n' +
      '• 12V / 150Ah Industrial Battery with Built-In Automatic Smart Charger & Emergency Cutoff\n' +
      '• Adjustable Forged Forks + High-Grade PU Steering Castors with Mechanical Foot Brake',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0063-15',
      modelNumber: 'ASES 1.5',
      brand: 'AEPL',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '1600 mm to 3500 mm (3.5 Meter)',
      dimensions: '1150 mm Forks (Min Height 90 mm)',
      powerSupply: '12V/150Ah Battery Electric Lift + Manual Movement',
      keyHighlights: '1.5T Electric Lift + Manual Push, Built-in Charger',
      searchAliases: 'ases 1.5 semi electric electrical stacker 1.5 ton 3.5m aepl-e-0063-15',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL ASES 1.5 (Semi-Electric Stacker)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operation Mode', value: 'Powered Electro-Hydraulic Lift + Manual Walk-Behind Push/Pull' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton at 500 mm LC)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height', value: '1600 mm to 3500 mm Duplex Mast' },
        { category: 'B. HYDRAULIC & BATTERY', parameter: 'Hydraulic Pump & Battery', value: '1.6 kW DC Hydraulic Powerpack + 12V/150Ah Battery + Built-In Charger' }
      ]
    }
  },
  {
    itemCode: 'ASES 2.0',
    name: 'AEPL Semi-Electric Hydraulic Stacker 2.0 Ton - 1.7m/2.5m (ASES 2.0)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 162000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Semi-Electric Stacker Rated 2000 Kg (2.0 Ton) | Single / Duplex Mast (1.7m–2.5m)\n' +
      '• Powered Electro-Hydraulic Lifting with Manual Push/Pull Mobility & Dual Ergonomic Handles\n' +
      '• High-Output 1.6 kW / 2.2 kW DC Powerpack + 12V/150Ah Battery & Built-In Automatic Charger\n' +
      '• Thickened Structural C-Channel Mast & Heavy-Duty Solid Forged Forks\n' +
      '• Explosion-Proof Cylinder Safety Valve + Heavy PU Wheels with Parking Brake',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0063-20',
      modelNumber: 'ASES 2.0',
      brand: 'AEPL',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '1700 mm / 2500 mm',
      dimensions: '1150 mm Heavy Forks',
      powerSupply: '12V Battery Electric Lift + Manual Push',
      keyHighlights: '2 Ton Semi-Electric Heavy Load Lifting',
      searchAliases: 'ases 2.0 semi electric stacker 2 ton 1.7m aepl-e-0063-20',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ASES 2.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '2000 Kg | 1700 mm / 2500 mm' }
      ]
    }
  },
  {
    itemCode: 'SE-1017',
    name: 'Stakon Semi-Electric Hydraulic Stacker 1.0 Ton - 1.7m (SE-1017)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 118000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon Compact Semi-Electric Stacker: Motorized DC Hydraulic Lift + Manual Push/Pull\n' +
      '• Rated Safe Working Load: 1000 Kg (1.0 Ton) | Compact Single Mast 1700 mm Lift Height\n' +
      '• Ideal for Machine Die Loading, Commercial Pickup Trucks & Tight Shop Floors\n' +
      '• 12V / 120Ah Battery + Built-In Automatic Charger + Throttle Descent Control Valve\n' +
      '• Rigid C-Channel Frame with Safety Wire Mesh Screen & Polyurethane Lockable Castors',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0002-10',
      modelNumber: 'SE-1017',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1000 Kg (1.0 Ton)',
      liftHeight: '1700 mm (1.7m Single Mast)',
      dimensions: '1150 mm Forks',
      powerSupply: '12V Battery Electric Lift + Manual Push',
      keyHighlights: 'Compact 1.7m Semi-Electric Die/Lorry Loader',
      searchAliases: 'stakon se-1017 se-1517 semi electric stacker 1.7m stk-e-0002-10',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON SE-1017' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1000 Kg | 1700 mm Single Mast' }
      ]
    }
  },
  {
    itemCode: 'SE-1535',
    name: 'Stakon Semi-Electric Hydraulic Stacker 1.5 Ton - 3.5m (SE-1535)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'SEMI_ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 188500,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 1,
    description:
      '• Stakon SE Series Semi-Electric Stacker: Powered DC Hydraulic Lift + Manual Movement\n' +
      '• Rated Capacity: 1500 Kg | Max Lift Height: 3500 mm (Duplex Clear-View Mast)\n' +
      '• Precision DC Hydraulic Powerpack with Throttle Lowering Control & Key Switch\n' +
      '• 12V / 150Ah Industrial Battery with Built-In Charger, Voltage Indicator & Emergency Stop\n' +
      '• Rigid Stakon C-Section Chassis with Heavy Polyurethane Casters & Foot Brakes',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0003',
      modelNumber: 'SE-1535',
      brand: 'STAKON',
      presetKey: 'SEMI_ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '3500 mm (3.5 Meter)',
      dimensions: '1150 x 550 / 685 mm',
      powerSupply: '12V/150Ah Electric Lift + Manual Push',
      keyHighlights: 'Stakon SE Series, 3.5m Clear-View Mast',
      searchAliases: 'stakon se-1535 se1535 se-1517 semi electric stacker stk-e-0003',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON SE-1535 (SE Series)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Operation & Capacity', value: '1500 Kg Electric Lift / Manual Push | 3500 mm Lift' }
      ]
    }
  },
  {
    itemCode: 'AG-ELSTK-15',
    name: 'AEPL Material Handling Full Electric Stacker 1.5 Ton (AG-ELSTK-15)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 285000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Fully Electric Walkie Stacker (Powered Drive & Powered Lift) Rated 1500 Kg (1.5 Ton)\n' +
      '• 3.0m Clear-View Duplex Mast with Emergency Reverse Belly Button & Crawl Speed Switch\n' +
      '• Equipped with Curtis (USA) Programmable AC Controller & 1.5 kW AC Traction Drive Motor\n' +
      '• 2.2 kW DC Hydraulic Powerpack + 24V / 210Ah Industrial Traction Tubular Battery + Smart Charger\n' +
      '• High-Grade Ø210 mm PU Drive Wheel & Tandem Ø80 mm Load Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0149-15',
      modelNumber: 'AG-ELSTK-15',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1.5 Ton (1500 kg)',
      liftHeight: '3.0 Meter (3000 mm)',
      dimensions: '1150 mm Forks x 570/685 mm Overall',
      powerSupply: '24V / 210Ah Tubular Battery + Curtis AC',
      keyHighlights: 'Full Electric Drive + Lift, Curtis USA Controller',
      searchAliases: 'ag-elstk-15 full electric stacker 1.5 ton 3.0m walkie aepl-e-0149-15',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AG-ELSTK-15 (Full Electric Walkie Stacker)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '1500 Kg (1.5 Ton) @ 500 mm Load Center' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Lift Height & Mast', value: '3000 mm Clear-View Duplex Mast | 1150 mm Forks' },
        { category: 'B. DRIVE & BATTERY', parameter: 'Traction & Controller', value: 'Curtis (USA) Programmable AC Controller + 1.5 kW AC Drive' },
        { category: 'C. BATTERY & SAFETY', parameter: 'Battery & Braking', value: '24V / 210Ah Tubular Battery + Electromagnetic Brake & Belly Switch' }
      ]
    }
  },
  {
    itemCode: 'AEFE 1.5',
    name: 'AEPL Full Electric Walkie/Platform Stacker 1.5 Ton - 3.0m/4.5m (AEFE 1.5)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 265000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Full Electric AC Pallet Stacker (Motorized Traction & Lifting) Rated 1500 Kg\n' +
      '• Available Lift Heights: 3000 mm / 3600 mm / 4500 mm Duplex Mast (Optional Triplex)\n' +
      '• Equipped with Curtis (USA) Microprocessor Controller & 1.5 kW Brushless AC Drive Motor\n' +
      '• Ergonomic Tiller Handle with Dual Butterfly Controls, Turtle Mode & Safety Belly Switch\n' +
      '• 24V / 210Ah Industrial Traction Battery (Li-Ion Optional) with Automatic Smart Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0150',
      modelNumber: 'AEFE 1.5',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '3000 mm to 4500 mm',
      dimensions: '1150 x 570 / 685 mm Forks',
      powerSupply: '24V/210Ah Traction Battery + AC Drive',
      keyHighlights: 'Curtis AC Drive, 4.5m Duplex, Electromagnetic Braking',
      searchAliases: 'aefe 1.5 full electric stacker 1.5 ton 4.5m aepl-e-0150',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AEFE 1.5' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1500 Kg | 3000 / 3600 / 4500 mm Mast' }
      ]
    }
  },
  {
    itemCode: 'AEFE 2.0',
    name: 'AEPL Full Electric Platform Stacker 2.0 Ton - 6.3m Triplex (AEFE 2.0)',
    brand: 'AEPL',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 545000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Heavy-Duty Full Electric Stand-On Platform Stacker Rated 2000 Kg (2.0 Ton)\n' +
      '• High-Reach 4500 mm / 6300 mm 3-Stage Triplex Clear-View Mast with Proportional Lifting\n' +
      '• Foldable Stand-On Rider Platform, Side Guard Arms & Electric Power Steering (EPS)\n' +
      '• Equipped with Curtis / ZAPI AC Drive Controller & Regenerative Electromagnetic Brake\n' +
      '• High-Capacity 24V / 280Ah Side-Extraction Battery + Automatic External Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0152',
      modelNumber: 'AEFE 2.0',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '4500 mm to 6300 mm Triplex Mast',
      dimensions: '1150 x 570 / 685 mm',
      powerSupply: '24V/280Ah Battery + EPS AC Drive',
      keyHighlights: '2T 6.3m Triplex, Stand-On Platform & EPS',
      searchAliases: 'aefe 2.0 full electric stacker 2 ton 6.3m triplex aepl-e-0152',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AEFE 2.0 (Triplex High-Reach)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '2000 Kg | 4500–6300 mm Triplex Mast' }
      ]
    }
  },
  {
    itemCode: 'FE-1236D',
    name: 'Stakon FE Series Full Electric AC Stacker 1.2 Ton - 3.6m Duplex (FE-1236D)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 295000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Stakon FE Series Walkie Full Electric Stacker Rated 1200 Kg (3.6m Duplex Clear-View Mast)\n' +
      '• High-Efficiency AC Traction Drive + ZAPI/Curtis Controller with Electromagnetic Braking\n' +
      '• Ergonomic Tiller Handle with Dual Butterfly Controls, Turtle Mode & Belly Switch\n' +
      '• 24V / 210Ah Side/Vertical Extraction Industrial Battery with Auto Smart Charger\n' +
      '• Rigid Stakon Channel Mast with Top-Limit Sensor & Tandem PU Load Rollers',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0013-12',
      modelNumber: 'FE-1236D',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1200 Kg (1.2 Ton)',
      liftHeight: '3600 mm (3.6m Duplex Mast)',
      dimensions: '1150 x 570 / 685 mm',
      powerSupply: '24V/210Ah Battery + AC Traction Drive',
      keyHighlights: 'Stakon FE Series, 1.2T 3.6m Duplex AC Stacker',
      searchAliases: 'stakon fe-1236d fe-1536d full electric stacker 3.6m stk-e-0013-12',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON FE-1236D' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1200 Kg | 3600 mm Duplex' }
      ]
    }
  },
  {
    itemCode: 'FE-1555T',
    name: 'Stakon FE Series Full Electric AC Stacker 1.5 Ton - 5.5m Triplex (FE-1555T)',
    brand: 'STAKON',
    category: 'STACKERS',
    presetKey: 'ELECTRIC_STACKER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 662500,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stakon FE Series High-Reach Full Electric Stacker (3-Stage Triplex 5.5m Lift Height)\n' +
      '• Rated Capacity: 1500 Kg | Built-In Foldable Stand-On Operator Platform & Side Guards\n' +
      '• German AC Drive Unit with ZAPI/Curtis Controller & Dual Regenerative Braking System\n' +
      '• Side-Extraction 24V / 240Ah Battery Compartment with Smart Microprocessor Charger\n' +
      '• Reinforced I-Beam / C-Section Triplex Mast with Top-End Slowdown & Limit Switches',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0015',
      modelNumber: 'FE-1555T',
      brand: 'STAKON',
      presetKey: 'ELECTRIC_STACKER',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '5500 mm (5.5m Triplex Mast)',
      dimensions: '1150 x 570 / 685 mm',
      powerSupply: '24V/240Ah Battery + AC Drive',
      keyHighlights: 'Stakon FE Series, 5.5m Triplex, Stand-On Platform',
      searchAliases: 'stakon fe-1555t fe-1236d fe-1536d fe-1563t full electric stacker stk-e-0015',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'STAKON FE-1555T (FE Series Full Electric)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1500 Kg | 5500 mm Triplex Mast' }
      ]
    }
  },
  {
    itemCode: 'AERS 1.5',
    name: 'AEPL Electric Pantograph Reach Stacker 1.5 Ton - 5.5m (AERS 1.5)',
    brand: 'AEPL',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 795000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Stand-On Counterbalanced / Straddle Electric Pantograph Reach Stacker Rated 1500 Kg\n' +
      '• 550 mm Scissor Pantograph Reach + Fork Tilt Function for Any Standard or Closed-Bottom Pallet\n' +
      '• Lift Height: 3000 mm to 5500 mm (Duplex/Triplex Mast) | Electronic Power Steering (EPS)\n' +
      '• Equipped with Dual Curtis AC Drive & Hydraulic Controllers + Regenerative Braking\n' +
      '• 24V / 320Ah Heavy Traction Battery with High-Visibility Wide-View Mast & Mast Guard',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'STK-E-0022',
      modelNumber: 'AERS 1.5',
      brand: 'AEPL',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg (1.5 Ton)',
      liftHeight: '3000 mm to 5500 mm | 550 mm Scissor Reach',
      dimensions: 'Aisle Width: 2450 mm',
      powerSupply: '24V/320Ah Battery + Curtis AC Drive & EPS',
      keyHighlights: 'Pantograph Fork Reach + Tilt, Closed Pallet Ready',
      searchAliases: 'aers 1.5 reach stacker pantograph mast 5.5m closed pallet stk-e-0022',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AERS 1.5 (Pantograph Reach Stacker)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Reach', value: '1500 Kg | 550 mm Forward Reach + 5.5m Lift' }
      ]
    }
  },
  {
    itemCode: 'AFR1.5',
    name: 'AEPL Narrow-Aisle Sit-Down/Stand-On Electric Reach Truck 1.5 Ton (AFR1.5)',
    brand: 'AEPL',
    category: 'REACH_TRUCKS',
    presetKey: 'REACH_TRUCK',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 1250000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• High-Bay Narrow Aisle Electric Reach Truck Rated 1500 Kg (3.0m to 11.5m Lift Heights)\n' +
      '• Moving Mast Reach Mechanism (550–650 mm Reach Stroke) + Fork Tilt & Integral Side-Shifter\n' +
      '• 48V / 420Ah Side-Extraction Battery + ZAPI/Curtis Full AC Drive, Hydraulic & EPS Motors\n' +
      '• Ergonomic Operator Cabin with Proportional Finger-Tip Joysticks & LCD Height Indicator\n' +
      '• Automatic Cornering Speed Reduction, Load Weight Display & Overhead Guard Structure',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0170',
      modelNumber: 'AFR1.5',
      brand: 'AEPL',
      presetKey: 'REACH_TRUCK',
      loadCapacity: '1500 Kg (Optional 2000 Kg AFR2.0)',
      liftHeight: '6000 mm to 11500 mm High Bay Racking',
      dimensions: 'Minimum Aisle Width: 2750 mm',
      powerSupply: '48V/420Ah Battery + Full AC EPS',
      keyHighlights: 'Side-Shifter, Moving Mast, High-Bay 11.5m Racking',
      searchAliases: 'afr1.5 afr2.0 reach truck high bay narrow aisle warehouse racking aepl-e-0170',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AFR1.5 / AFR2.0' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift', value: '1500–2000 Kg | up to 11,500 mm Triplex FFV Mast' }
      ]
    }
  },
  {
    itemCode: 'AFB2.5',
    name: 'AEPL 4-Wheel Counterbalance Electric Forklift Truck 2.5 Ton (AFB2.5)',
    brand: 'AEPL',
    category: 'FORKLIFTS',
    presetKey: 'ELECTRIC_FORKLIFT',
    hsnCode: '84271000',
    gstRate: 18.0,
    basePrice: 1180000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• 4-Wheel Sit-Down Counterbalanced AC Electric Forklift Truck Rated 2500 Kg (2.5 Ton)\n' +
      '• Wide-View Duplex / Triplex Container-Entry Mast (3000 mm to 6000 mm Lift Height)\n' +
      '• 48V / 600Ah Lead-Acid or 80V Lithium-Ion Battery Pack with High-Torque Dual AC Drive\n' +
      '• Operator Presence System (OPS), Hydrostatic Power Steering & Wet Disc Oil Brakes\n' +
      '• Complete Safety Package: LED Work Lights, Reverse Buzzer, Blue Spot & Side-Shifter Option',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0174-25',
      modelNumber: 'AFB2.5',
      brand: 'AEPL',
      presetKey: 'ELECTRIC_FORKLIFT',
      loadCapacity: '2500 Kg (Also 2T/3T/5T AFB Series)',
      liftHeight: '3000 mm Std (Optional 4500-6000 mm)',
      dimensions: '1070 / 1220 mm Solid Forged Forks',
      powerSupply: '48V/600Ah or 80V Li-Ion Full AC',
      keyHighlights: 'Sit-Down 4-Wheel Electric Forklift, Zero Emission',
      searchAliases: 'afb2.5 afb2.0 afb3.0 electric battery forklift truck 2.5 ton aepl-e-0174-25',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AFB2.5' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity', value: '2500 Kg @ 500 mm Load Center' }
      ]
    }
  },

  // ==========================================================
  // 5. AERIAL WORK PLATFORMS (AWP) — DINGLI AUTHORIZED DEALER & AEPL
  // ==========================================================
  {
    itemCode: 'JCPT0807',
    name: 'Dingli Mini Narrow Electric Scissor Lift 7.8m Working (JCPT0807)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 545000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Dingli Compact Micro Scissor AWP — Working Height 7.8m (Platform 5.8m) | Narrow 0.76m Width\n' +
      '• Safe Working Load: 230 Kg (2 Indoor / 1 Outdoor) + 0.9m Roll-Out Deck Extension\n' +
      '• Fits Easily Through Standard Single Doorways & Passenger Elevators (Zero-Turn Mobility)\n' +
      '• Non-Marking Tyres, Pothole Protection, Tilt Sensor Alarm & Proportional Joystick Control\n' +
      '• 24V Maintenance-Free Battery with Onboard Smart Charger & Automatic Brake Release',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0115',
      modelNumber: 'JCPT0807',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '230 Kg SWL',
      liftHeight: '5.8m Platform / 7.8m Working Height',
      dimensions: '1.86m x 0.76m Overall Compact',
      powerSupply: '24V Deep-Cycle Battery (Electric Drive & Lift)',
      keyHighlights: '0.76m Narrow Width, Passes Standard Doorway',
      searchAliases: 'dingli jcpt0807 s0607 mini narrow aerial scissor lift 8m aepl-e-0115',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI JCPT0807 (Micro Narrow AWP)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '7.8 m Working / 5.8 m Platform Height' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'SWL & Overall Width', value: '230 Kg | 0.76 m Compact Width' }
      ]
    }
  },
  {
    itemCode: 'S0808',
    name: 'Dingli Narrow-Aisle Electric Scissor Lift 10m Working - 0.81m Width (S0808 / JCPT0808)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 645000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Dingli Narrow Electric Scissor Lift — 10.0m Working Height (8.0m Platform) | 0.81m Width\n' +
      '• Rated SWL: 230 Kg with 0.9m Roll-Out Extension Deck | Passes Standard Factory Doors\n' +
      '• Drivable at Full Elevated Height with Proportional Joystick & Non-Marking Tyres\n' +
      '• Equipped with Automatic Pothole Protection, Load Sensing System & Tilt Alarm\n' +
      '• 24V Deep-Cycle Battery with Automatic Smart Charger & Foldable Guardrails',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0117',
      modelNumber: 'S0808',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '230 Kg SWL',
      liftHeight: '8.0m Platform / 10.0m Working Height',
      dimensions: '2.48 x 0.81m Narrow Width Chassis',
      powerSupply: '24V Deep Cycle Battery Electric',
      keyHighlights: '0.81m Narrow Aisle 10m Working Height',
      searchAliases: 'dingli s0808 jcpt0808 narrow electric scissor lift 10m awp aepl-e-0117',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI S0808 / JCPT0808 (Narrow Electric Scissor AWP)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '10.0 m Working Height / 8.0 m Platform Height' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'SWL & Overall Width', value: '230 Kg | 0.81 m Narrow Aisle Width + 0.9 m Deck Extension' },
        { category: 'B. BATTERY & SAFETY', parameter: 'Power & Safety Systems', value: '24V Battery Drive + Pothole Protection, Overload Sensor & Tilt Alarm' }
      ]
    }
  },
  {
    itemCode: 'S1012',
    name: 'Dingli Electric Self-Propelled Scissor Lift 10m Working (S1012 / JCPT1012)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 685000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Dingli Self-Propelled Electric Scissor Lift — 10.0m Working Height (8.0m Platform Height)\n' +
      '• Safe Working Load: 450 Kg (320 Kg Extension Deck 0.9m) | Non-Marking Tyres\n' +
      '• Drivable at Full Elevated Height with Proportional Joystick & Steering Control\n' +
      '• Equipped with AC Brushless Drive Motors, Pothole Guards, Overload Sensor & Tilt Alarm\n' +
      '• Foldable Guardrails for Low Clearance Entry + 24V Battery + Integrated Charger',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0118',
      modelNumber: 'S1012',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '320 / 450 Kg SWL',
      liftHeight: '8.0m Platform / 10.0m Working Height',
      dimensions: '2.27 x 1.12m Platform + 0.9m Extension',
      powerSupply: '24V Battery Electric AC/DC Drive',
      keyHighlights: '10m Working Height, Drivable Full Height, 450kg SWL',
      searchAliases: 'dingli s1012 jcpt1012 self propelled scissor lift awp 10m aepl-e-0118',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI S1012 / JCPT1012' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working Height / SWL', value: '10.0 m Working Height | 320 / 450 Kg SWL' }
      ]
    }
  },
  {
    itemCode: 'S1212AC+',
    name: 'Dingli Electric AC Scissor Lift 12m Working (S1212AC+ / JCPT1212AC)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 1368000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Dingli AC+ Series Self-Propelled Electric Scissor Lift — 12.0m Working (10.0m Platform)\n' +
      '• Rated SWL: 320 Kg (with 0.9m Roll-Out Deck Extension for Overhead Maintenance & MEP)\n' +
      '• Sealed AC Drive & Pump System: Zero Carbon Brush Maintenance & Gradeability 25%\n' +
      '• Drivable at Full Height | Pothole Protection, Overload Load-Cell, Tilt Sensor & Beacon\n' +
      '• 24V Deep Cycle AGM / Lithium Battery + Onboard Diagnostic Error Display',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0119',
      modelNumber: 'S1212AC+',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '320 Kg (2 Persons + Tools)',
      liftHeight: '10.0m Platform / 12.0m Working Height',
      dimensions: '2270 x 1120 mm + 900 mm Extension',
      powerSupply: '24V Battery + Sealed AC Drive Motors',
      keyHighlights: 'Dingli Official 12m AWP, Sealed AC+, Non-Marking Tyres',
      searchAliases: 'dingli s1212ac+ jcpt1212ac+ ag-sclft-12 self propelled aerial scissor lift 12m aepl-e-0119',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI S1212AC+ (JCPT1212AC)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '12.0 m Working / 10.0 m Platform' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'SWL & Platform Size', value: '320 Kg | 2270 x 1120 mm + 900 mm Ext' }
      ]
    }
  },
  {
    itemCode: 'AG-SCLFT-12',
    name: 'Dingli / AEPL Self-Propelled Aerial Scissor Lift 12m Platform (AG-SCLFT-12)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 650000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Self-Propelled High-Altitude Scissor Aerial Platform (12.0m Platform / 14.0m Working)\n' +
      '• Safe Working Load: 320 Kg | Platform Size: 2280 x 1150 mm + 900 mm Roll-Out Extension\n' +
      '• Non-Marking Polyurethane Tyres, Automatic Pothole Guards & Tilt/Overload Sensor Interlock\n' +
      '• Proportional Dual-Axis Joystick Controls — Drivable & Steerable from Elevated Cage\n' +
      '• 24V Deep Cycle Battery Bank with Built-In Automatic Charger & Emergency Descent Valve',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0120-S12',
      modelNumber: 'AG-SCLFT-12',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '320 Kg',
      liftHeight: '12m Platform / 14m Working Height',
      dimensions: '2280 x 1150 mm',
      powerSupply: '24V Deep-Cycle Battery Pack',
      keyHighlights: '14m Working AWP, Non-Marking Tyres, Pothole Safety',
      searchAliases: 'ag-sclft-12 s1412ac+ 14m aerial scissor lift aepl-e-0120-s12',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'AEPL / DINGLI AG-SCLFT-12 (Self-Propelled Aerial Scissor)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '14.0 m Working Height / 12.0 m Platform Height' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & SWL', value: '320 Kg SWL | 2280 x 1150 mm + 900 mm Roll-Out Extension' },
        { category: 'B. SAFETY & BATTERY', parameter: 'Safety & Powertrain', value: '24V Deep Cycle Bank + Pothole Guards, Tilt Interlock & Non-Marking Tyres' }
      ]
    }
  },
  {
    itemCode: 'JCPT1412HA',
    name: 'Dingli Heavy High-Reach Scissor Lift 13.8m Working (JCPT1412HA / S1412)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 895000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Dingli High-Reach Compact Electric Scissor Lift — 13.8m Working Height (11.8m Platform)\n' +
      '• Rated SWL: 320 Kg | Platform Dimensions: 2270 x 1120 mm + 0.9m Extension Deck\n' +
      '• High-Capacity 24V/240Ah Deep Cycle Battery with Intelligent Diagnostic Display\n' +
      '• Automated Pothole Protection, Overload Cut-Off, Tilt Alarm & Emergency Descent Valve\n' +
      '• Ideal for High-Bay Warehousing, MEP Ducting, Fire Piping & Facade Glazing',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0121',
      modelNumber: 'JCPT1412HA',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '320 Kg SWL',
      liftHeight: '11.8m Platform / 13.8m Working Height',
      dimensions: '2270 x 1120 mm + 900 mm Ext',
      powerSupply: '24V/240Ah Battery Electric Drive',
      keyHighlights: '13.8m Working Height, Foldable Guardrails',
      searchAliases: 'dingli jcpt1412ha jcpt1412 s1412ac+ 14m aerial work platform aepl-e-0121',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI JCPT1412HA (S1412AC+)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '13.8 m Working / 11.8 m Platform' }
      ]
    }
  },
  {
    itemCode: 'AMWP6-8300',
    name: 'Dingli Self-Propelled Vertical Mast Lift 5.66m Working (AMWP6-8300)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 640000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Dingli Ultra-Compact Self-Propelled Aluminium Vertical Mast Lift (0.76m Overall Width)\n' +
      '• Max Working Height: 5.66m (Platform 3.66m) | SWL: 227 Kg (Zero Tail-Swing Turning)\n' +
      '• Lightweight 890 Kg Total Machine Weight — Safe for Finished Floors & Mezzanine Slabs\n' +
      '• Drivable at Full Height via Single Proportional Joystick | Non-Marking Tyres\n' +
      '• Ideal for Retail, Pharma Cleanrooms, Clean-Room HVAC & Narrow Machine Aisles',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0121-M',
      modelNumber: 'AMWP6-8300',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '227 Kg SWL',
      liftHeight: '3.66m Platform / 5.66m Working Height',
      dimensions: '1.31 x 0.76m Compact Footprint',
      powerSupply: '24V Battery Self-Propelled Mast',
      keyHighlights: 'Vertical Aluminium Mast, Zero Tail Swing, 890 Kg Light Weight',
      searchAliases: 'dingli amwp6-8300 amwp vertical mast lift manlift aepl-e-0121-m',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI AMWP6-8300' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working Height / Weight', value: '5.66 m Working Height | 890 Kg Total Weight' }
      ]
    }
  },
  {
    itemCode: 'BA16CE',
    name: 'Dingli 4WD Electric Articulating Boom Lift 16.3m Working (BA16CE)',
    brand: 'DINGLI',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 2850000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Dingli All-Electric 4WD Articulating Knuckle Boom Lift — 16.3m Working Height (9.08m Outreach)\n' +
      '• Up-and-Over Clearance Height: 7.89m | Bucket SWL: 250 Kg (Continuous 355°/360° Slewing)\n' +
      '• Powered by 48V / 320Ah Lithium Battery Pack with Fast Charging & Zero Exhaust Emission\n' +
      '• Full 4-Wheel Drive + 4-Wheel Steering & Active Oscillating Axles (30% Gradeability)\n' +
      '• Jib Rotation + Platform Hydraulic Self-Levelling + Load Sensing Safety Lockout',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0178',
      modelNumber: 'BA16CE',
      brand: 'DINGLI',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '250 Kg SWL',
      liftHeight: '16.3m Working | 9.08m Horizontal Outreach',
      dimensions: '1.83 x 0.79m Basket',
      powerSupply: '48V/320Ah Lithium Battery 4WD',
      keyHighlights: '16.3m Electric Boom, 9.08m Outreach, 4WD',
      searchAliases: 'dingli ba16ce ba20ert articulating boom lift man lift cherry picker 16m aepl-e-0178',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Make & Model', value: 'DINGLI BA16CE (Electric 4WD Boom)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working Height / Outreach', value: '16.3 m Height / 9.08 m Horizontal Reach' }
      ]
    }
  },
  {
    itemCode: 'ALT-12',
    name: 'AEPL Towable AC Hydraulic Scissor Aerial Lift 12m Platform (ALT-12)',
    brand: 'AEPL',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 485000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• AEPL Towable Electro-Hydraulic Aerial Scissor Platform (12m Platform / 14m Working)\n' +
      '• Safe Working Load: 300 Kg / 500 Kg | Large 2100 x 1100 mm Non-Slip Guarded Basket\n' +
      '• 4 Heavy-Duty Extendable Outrigger Stabilizer Jacks with Spirit Level Alignment\n' +
      '• Dual Push-Button Control (Platform Cage + Base Chassis) with Emergency Manual Lowering\n' +
      '• Available in 415V 3-Phase / 230V AC / DC Battery Powerpack Configurations',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0083-12',
      modelNumber: 'ALT-12',
      brand: 'AEPL',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '300 Kg - 500 Kg',
      liftHeight: '12m Platform / 14m Working Height',
      dimensions: '2100 x 1100 mm Guarded Basket',
      powerSupply: '415V/230V AC Hydraulic (DC Battery Opt.)',
      keyHighlights: 'Outrigger Stabilizers, Dual Cage/Base Control',
      searchAliases: 'alt-12 alt-10 alt-8 towable hydraulic aerial scissor platform manlift aepl-e-0083-12',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL ALT-12 (Towable Scissor AWP)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Height & SWL', value: '12 m Platform / 14 m Working | 300–500 Kg' }
      ]
    }
  },

  // ==========================================================
  // 6. GOODS LIFTS / VRC (AEPL)
  // ==========================================================
  {
    itemCode: 'AEPL-AHL-45',
    name: 'AEPL Aluminium Telescopic Aerial Ladder / Single Mast Lift 14m (AEPL-AHL-45)',
    brand: 'AEPL',
    category: 'AERIAL_WORK_PLATFORMS',
    presetKey: 'AERIAL_WORK_PLATFORM',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 245000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Lightweight Extruded Aerospace Aluminium Alloy Vertical Single/Dual Mast Lift (14m / 45ft)\n' +
      '• Safe Working Load: 150 Kg to 250 Kg (1–2 Operators + Tools) | Easily Rollable by 1 Person\n' +
      '• Four Lockable Stabilizer Outrigger Legs with Level Interlock Indicators\n' +
      '• Dual Up/Down & Emergency Stop Switches at Both Ground Base & Elevated Basket\n' +
      '• Available in 230V Single-Phase AC Plug-In or 12V/24V DC Battery Operation',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0136',
      modelNumber: 'AEPL-AHL-45',
      brand: 'AEPL',
      presetKey: 'AERIAL_WORK_PLATFORM',
      loadCapacity: '150 - 250 Kg SWL',
      liftHeight: '12m - 14m Platform (45 ft) / 16m Working',
      dimensions: '1420 x 820 mm Compact Base Passes Single Door',
      powerSupply: '230V 1-Phase AC or 12V/24V Battery',
      keyHighlights: 'Lightweight Aluminium Alloy, Doorway Fit, Outriggers',
      searchAliases: 'aepl-ahl-45 aluminium hydraulic ladder mast lift 45ft 14m mewp aepl-e-0136',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL-AHL-45 (Aluminium Vertical Mast Lift)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Working / Platform Height', value: '16.0 m Working / 14.0 m Platform Height (45 ft)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated SWL & Footprint', value: '150 - 250 Kg SWL | 1420 x 820 mm Fits Standard Doorway' },
        { category: 'B. SAFETY & POWER', parameter: 'Power & Outriggers', value: '230V AC / 24V DC Dual Control + 4 Outrigger Stabilizers with Interlocks' }
      ]
    }
  },
  {
    itemCode: 'AGLSM-10',
    name: 'AEPL Single-Mast Electro-Hydraulic Goods Lift 1.0 Ton (AGLSM-10)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 325000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Single-Mast Electro-Hydraulic Industrial Goods Lift (G+1 / G+2 Up to 12m Vertical Travel)\n' +
      '• Rated Payload: 1000 Kg (500–2000 Kg Configs) | Cage Cabin: 1500 x 1500 x 2000 mm\n' +
      '• Heavy Structural ISMC-150 Guide Tower + Dual Leaf Chains & Wire Rope Anti-Drop Safety\n' +
      '• Electro-Mechanical Interlocked Collapsible Landing Gates + Floor Call/Send Push Stations\n' +
      '• 415V 3-Phase Hydraulic Powerpack with Hose-Burst Velocity Fuse & Manual Bypass Valve',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-SM',
      modelNumber: 'AGLSM-10',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '1000 Kg (500 - 2000 Kg Options)',
      liftHeight: 'Up to 12,000 mm (G+1 / G+2 Landings)',
      dimensions: '1500 x 1500 x 2000 mm Enclosed Cabin',
      powerSupply: '415V 3-Phase AC, 5 HP Hydraulic Powerpack',
      keyHighlights: 'Gate Interlocks, Anti-Drop Arrestor, Zero Civil Shaft Needed',
      searchAliases: 'aglsm single mast hydraulic goods lift cargo hoist mezzanine vrc 1 ton aepl-e-0002-sm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AGLSM-10 (Single Mast Goods Lift)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Stops', value: '1000 Kg | Up to 12m Travel (2-3 Landings)' }
      ]
    }
  },
  {
    itemCode: 'AGLDM-20',
    name: 'AEPL Double-Mast Heavy Electro-Hydraulic Goods Lift 2.0 Ton (AGLDM-20)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 540000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Double-Mast Self-Supporting Hydraulic Goods Lift (500 Kg to 5000 Kg | Up to 24m Travel)\n' +
      '• Rated Load: 2000 Kg (2.0 Ton) | Heavy Mesh Cabin: 2000 x 2000 x 2100 mm\n' +
      '• Twin Vertical Guide Towers with Dual Hydraulic Cylinders, Leaf Chains & Anti-Drop Safety\n' +
      '• Floor-Level Interlocked Swing/Collapsible Gates with Digital Floor Indicator Stations\n' +
      '• Pit-Less / Shallow 300mm Pit Option with 415V 3-Phase Heavy Hydraulic Powerpack',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-DM',
      modelNumber: 'AGLDM-20',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '2000 Kg (Up to 5000 Kg Heavy)',
      liftHeight: 'Up to 24,000 mm (G+1 to G+4 Landings)',
      dimensions: '2000 x 2000 x 2100 mm',
      powerSupply: '415V 3-Phase AC, 7.5 HP Hydraulic Pack',
      keyHighlights: 'Twin Mast Balanced Lifting, 2T Heavy Cargo',
      searchAliases: 'agldm double mast twin mast goods lift 2 ton vrc cargo aepl-e-0002-dm',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number', value: 'AEPL AGLDM-20 (Double Mast Goods Lift)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Cabin', value: '2000 Kg | 2000 x 2000 x 2100 mm' }
      ]
    }
  },
  {
    itemCode: 'AGLSL-20',
    name: 'AEPL Scissor-Type Hydraulic Goods Lift Platform 2.0 Ton (AGLSL-20)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 485000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Heavy Multi-Stage Scissor Goods Lift / VRC Without Overhead Mast (Up to 9m Lift Height)\n' +
      '• Rated Safe Working Load: 2000 Kg (Custom Sizes Up to 5000 x 3000 mm Available)\n' +
      '• Solid ST-52 / IS-2062 Steel Scissor Arms with Dual Honed Chrome Cylinders & Velocity Fuse\n' +
      '• Interlocked Top/Bottom Safety Gates with Guardrails & Mechanical Maintenance Chocks\n' +
      '• Ideal for Mezzanine Floors, Loading Docks & Forklift/Pallet Transfer Between Levels',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0002-SL',
      modelNumber: 'AGLSL-20',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: '3000 mm to 9000 mm Scissor Travel',
      dimensions: '2000 x 2000 mm Chequered Platform',
      powerSupply: '415V 3-Phase AC Hydraulic Pack',
      keyHighlights: 'No Overhead Clearances Needed, Heavy 2T Mezzanine',
      searchAliases: 'aglsl scissor goods lift mezzanine cargo lift 2 ton aepl-e-0002-sl',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AGLSL-20 (Scissor-Type Goods Lift / VRC)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '2000 Kg (2.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Travel & Platform', value: '3000 - 9000 mm Vertical Travel | 2000 x 2000 mm Chequered Deck' },
        { category: 'B. HYDRAULIC & SAFETY', parameter: 'Powerpack & Interlocks', value: '415V 3-Phase Hydraulic Pack + Hose-Burst Velocity Fuse & Gate Interlocks' }
      ]
    }
  },

  // ==========================================================
  // 7. DOCK EQUIPMENT, DRUM HANDLERS, CRANES & AUTO LIFTS (AEPL)
  // ==========================================================
  {
    itemCode: 'AGLDW-250',
    name: 'AEPL Service / Dumbwaiter Food & Material Lift 250 Kg (AGLDW-250)',
    brand: 'AEPL',
    category: 'GOODS_LIFTS',
    presetKey: 'GOODS_LIFT',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 225000,
    unit: 'NOS',
    stockQuantity: 2,
    reorderLevel: 1,
    description:
      '• Self-Supporting Modular Stainless-Steel / MS Powder-Coated Dumbwaiter Lift (100–300 Kg)\n' +
      '• Designed for Hotels, Hospitals, Kitchens, Labs & Multi-Floor Industrial Document/Sample Transfer\n' +
      '• Standard Cabin: 800 x 800 x 900 mm with SS-304 Tray Interior & Bi-Parting Vertical Gates\n' +
      '• Precision VFD Traction Drive Machine with Floor-Level Microprocessor Call Stations\n' +
      '• Full Electro-Mechanical Door Interlocks & Overload/Slack-Cable Safety Cutoffs',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0005-250',
      modelNumber: 'AGLDW-250',
      brand: 'AEPL',
      presetKey: 'GOODS_LIFT',
      loadCapacity: '250 Kg (100 - 300 Kg Series)',
      liftHeight: 'G+1 to G+5 Floors (Up to 18m)',
      dimensions: '800 x 800 x 900 mm SS Cabin',
      powerSupply: '415V 3-Phase / 230V 1-Phase Traction Drive',
      keyHighlights: 'SS-304 Food/Lab Dumbwaiter, Bi-Parting Shutters',
      searchAliases: 'agldw dumb waiter dumbwaiter service lift kitchen hospital sample lift aepl-e-0005-250',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AGLDW-250 (Industrial/Service Dumbwaiter)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Payload Capacity', value: '250 Kg (100 - 300 Kg Configurable)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Cabin & Stops', value: '800 x 800 x 900 mm SS-304 Cabin | G+1 to G+5 Floors (Up to 18 m)' },
        { category: 'B. DRIVE & SAFETY', parameter: 'Drive & Door Interlocks', value: 'Precision VFD Traction Drive + Bi-Parting Shutters with Electro-Mechanical Locks' }
      ]
    }
  },
  {
    itemCode: 'ADL-10',
    name: 'AEPL Electro-Hydraulic Dock Leveler 10 Ton Dynamic (ADL-10)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84281019',
    gstRate: 18.0,
    basePrice: 230000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Pit-Mounted Electro-Hydraulic Dock Leveler Rated 10,000 Kg (10T) Dynamic Rolling Load\n' +
      '• Standard Platform: 2500 x 2000 mm / 2700 x 2100 mm with 400 mm Hinged Forged Lip\n' +
      '• Operating Travel: +300 mm Above Dock / -250 mm Below Dock with Float Tracking Mode\n' +
      '• One-Push-Button Control Panel + Hydraulic Velocity Fuse + Side Sliding Yellow Toe Guards\n' +
      '• Supplied with Pair of Heavy Molded Rubber Dock Bumper Blocks & Maintenance Prop',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0006',
      modelNumber: 'ADL-10',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '10,000 Kg (10T Dynamic / 15T Static)',
      liftHeight: '+300 mm / -250 mm Float Range',
      dimensions: '2500 x 2000 mm / 2700 x 2100 mm + 400 mm Lip',
      powerSupply: '415V 3-Phase 1.5 kW Hydraulic Powerpack',
      keyHighlights: '10T Dynamic Capacity, Velocity Fuse, Dock Bumpers',
      searchAliases: 'adl-10 adl-15 dock leveler leveller loading bay hinged lip aepl-e-0006',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL ADL-10 (Pit-Mounted Hydraulic Dock Leveler)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Dynamic / Static Capacity', value: '10,000 Kg (10 Ton) Dynamic / 15,000 Kg Static Load' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Platform & Operating Range', value: '2500 x 2000 mm / 2700 x 2100 mm + 400 mm Lip | +300 / -250 mm Float' },
        { category: 'B. HYDRAULIC & SAFETY', parameter: 'Safety & Accessories', value: '415V 1.5 kW Powerpack + Velocity Fuse, Sliding Toe Guards & Rubber Dock Bumpers' }
      ]
    }
  },
  {
    itemCode: 'ADRM-10',
    name: 'AEPL Mobile Hydraulic Container Dock Yard Ramp 10 Ton (ADRM-10)',
    brand: 'AEPL',
    category: 'DOCK_EQUIPMENT',
    presetKey: 'DOCK_LEVELER',
    hsnCode: '84289090',
    gstRate: 18.0,
    basePrice: 585000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Mobile Hydraulic Yard Ramp for Ground-Level Forklift Loading of 20ft/40ft Containers\n' +
      '• Rated Capacity: 10,000 Kg (10 Ton Dynamic) | Overall Deck: 11,500 x 2100 mm\n' +
      '• Anti-Skid Serrated Grating Steel Decking for Wet-Weather All-Grip Forklift Traction\n' +
      '• Adjustable Height (950 to 1650 mm) via Dual Hydraulic Cylinders + Hand/Electric Pump\n' +
      '• Heavy-Duty Safety Locking Chains, Wheel Chocks & Forklift Towing Attachment',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0014-10',
      modelNumber: 'ADRM-10',
      brand: 'AEPL',
      presetKey: 'DOCK_LEVELER',
      loadCapacity: '10,000 Kg (10 Ton)',
      liftHeight: '950 mm to 1650 mm Truck Bed Adjust',
      dimensions: '11500 x 2100 mm Serrated Grating',
      powerSupply: 'Manual / Electro-Hydraulic Dual Ram',
      keyHighlights: 'Towable Yard Ramp, Serrated Anti-Slip Grating',
      searchAliases: 'adrm-10 mobile dock ramp yard container loading ramp 10 ton aepl-e-0014-10',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL ADRM-10 (Mobile Hydraulic Yard Ramp)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Dynamic Load Capacity', value: '10,000 Kg (10.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Overall Deck & Adjust', value: '11,500 x 2100 mm Anti-Skid Serrated Grating | 950 - 1650 mm Height' },
        { category: 'B. HYDRAULIC & SAFETY', parameter: 'Jacking & Container Locks', value: 'Dual Hydraulic Ram + Container Locking Chains, Wheel Chocks & Fork Towing Lug' }
      ]
    }
  },
  {
    itemCode: 'ADSCT1.6',
    name: 'AEPL Hydraulic Drum Lifter, Stacker & 360° Tilter 350 Kg (ADSCT1.6)',
    brand: 'AEPL',
    category: 'DRUM_HANDLING',
    presetKey: 'DRUM_HANDLER',
    hsnCode: '84279000',
    gstRate: 18.0,
    basePrice: 82000,
    unit: 'NOS',
    stockQuantity: 5,
    reorderLevel: 2,
    description:
      '• Multi-Purpose Hydraulic Drum Stacker-Cum-360° Tilter for 210 Litre Steel/HDPE Drums\n' +
      '• Rated Safe Working Load: 350 Kg | Lift Height: 1600 mm (Optional 2200 mm ADSCT2.2)\n' +
      '• Self-Locking Worm-Gear 360° Controlled Rotation via Ergonomic Hand Wheel / Chain\n' +
      '• Heavy-Duty Clamping Belt / Beak Saddle Securing Drum Tightly During Pouring\n' +
      '• Wide Straddle Chassis + Foot-Pedal Hydraulic Lift + PU Wheels with Dual Floor Locks',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0069-16',
      modelNumber: 'ADSCT1.6',
      brand: 'AEPL',
      presetKey: 'DRUM_HANDLER',
      loadCapacity: '350 Kg (Std 210L Drum)',
      liftHeight: '1600 mm (Optional 1400 / 2200 mm)',
      dimensions: 'For 210 Litre MS / HDPE / Fiber Drums',
      powerSupply: 'Manual Hydraulic Pedal + Geared Rotation',
      keyHighlights: '360° Worm-Gear Pouring, 210L Drum Lifter',
      searchAliases: 'adsct1.6 adsct drum lifter tilter rotator stacker barrel 350kg aepl-e-0069-16',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL ADSCT1.6 (Hydraulic Drum Stacker Cum Tilter)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Capacity & Lift Height', value: '350 Kg (210L Steel/HDPE Drum) | 1600 mm Max Lift' },
        { category: 'B. TILTING & CHASSIS', parameter: 'Rotation Mechanism', value: '360° Self-Locking Worm Gear Tilt Box + Heavy Drum Clamp Belt' },
        { category: 'C. WHEELS & HYDRAULICS', parameter: 'Pump & Mobility', value: 'Foot-Pedal Hydraulic Lift + Straddle Legs with Lockable PU Swivel Castors' }
      ]
    }
  },
  {
    itemCode: 'AFCR-20',
    name: 'AEPL Counterbalanced Mobile Hydraulic Floor Crane 2.0 Ton (AFCR-20)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'FLOOR_CRANE',
    hsnCode: '84261900',
    gstRate: 18.0,
    basePrice: 92000,
    unit: 'NOS',
    stockQuantity: 3,
    reorderLevel: 1,
    description:
      '• Counterbalanced Mobile Hydraulic Workshop Floor Crane (No Front Legs Obstruction)\n' +
      '• Rated SWL: 2000 Kg (2.0 Ton) | 4-Stage Extendable Telescopic Boom (Up to 2.5m Hook)\n' +
      '• Forged Swivel Shank Alloy Hook IS-3815 with Spring-Loaded Safety Latch\n' +
      '• Double-Acting Quick-Lift Hydraulic Hand Pump (Optional 24V DC Electric Lift)\n' +
      '• 360° Rear Swivel PU Castors with Foot Parking Brakes & Integrated Counterweight Box',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0162-CR',
      modelNumber: 'AFCR-20',
      brand: 'AEPL',
      presetKey: 'FLOOR_CRANE',
      loadCapacity: '2000 Kg (2.0 Ton)',
      liftHeight: 'Up to 2500 mm Hook Height',
      dimensions: '4-Stage Telescopic Cantilever Jib',
      powerSupply: 'Manual Hydraulic / DC Electric Option',
      keyHighlights: 'Zero Front-Leg Interference, Die/Mould Shop Crane',
      searchAliases: 'afcr-20 afcr-10 hydraulic floor crane workshop jib 2 ton aepl-e-0162-cr',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AFCR-20 (Counterbalanced Hydraulic Floor Crane)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Capacity & Lift', value: '2000 Kg (2.0 Ton) | Up to 2500 mm Hook Height' },
        { category: 'B. BOOM & HOOK', parameter: 'Telescopic Jib & Hook', value: '4-Stage Extendable Cantilever Boom + IS-3815 Alloy Swivel Hook' },
        { category: 'C. MOBILITY & HYDRAULICS', parameter: 'Chassis & Pump', value: 'Zero Front-Leg Interference Counterweight Chassis + Double-Acting Quick Pump' }
      ]
    }
  },
  {
    itemCode: 'AJC-10',
    name: 'AEPL 360° Pillar Mounted Slewing Jib Crane 1.0 Ton (AJC-10)',
    brand: 'AEPL',
    category: 'CRANES',
    presetKey: 'CRANE',
    hsnCode: '84263000',
    gstRate: 18.0,
    basePrice: 175000,
    unit: 'NOS',
    stockQuantity: 1,
    reorderLevel: 1,
    description:
      '• Free-Standing Column / Pillar Mounted Slewing Jib Crane Rated 1000 Kg (1.0 Ton) SWL\n' +
      '• Arm Span/Radius: 4000 mm (3m to 6m Options) | Height Under Boom: 4000 mm | 360° Slew\n' +
      '• Designed as per IS:3177 / IS:807 Class-II Industrial Machine-Tending Workstation Standard\n' +
      '• Supplied with Electric Wire-Rope / Chain Hoist, Festoon Flat Cable System & Pendant Control\n' +
      '• Base Flange Plate with High-Tensile J-Bolt Foundation Kit',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0164-10',
      modelNumber: 'AJC-10',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '1000 Kg (500 Kg - 5000 Kg AJC Series)',
      liftHeight: '4000 mm Hook Height | 4000 mm Radius',
      dimensions: '360° Slewing Pillar / Wall Bracket Option',
      powerSupply: '415V 3-Phase AC Hoist & Motorized/Manual Slew',
      keyHighlights: 'IS 3177 Class-II, 360° Pillar Jib Crane',
      searchAliases: 'ajc-10 pillar jib crane slewing workstation crane 1 ton aepl-e-0164-10',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AJC-10 (360° Pillar Slewing Jib Crane)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated SWL & Standard', value: '1000 Kg (1.0 Ton) | Designed to IS:3177 / IS:807 Class-II' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Span & Hook Height', value: '4000 mm Arm Radius | 4000 mm Height Under Boom | 360° Slewing' },
        { category: 'B. HOIST & ELECTRICALS', parameter: 'Hoist & Festoon Supply', value: '415V 3-Phase Electric Chain/Wire Rope Hoist + Flat Cable Festoon & Pendant' }
      ]
    }
  },
  {
    itemCode: 'AEOT-50',
    name: 'AEPL Single Girder EOT Overhead Crane 5.0 Ton - IS 3177 (AEOT-50)',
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
      '• Single Girder Electric Overhead Travelling (EOT) Crane Designed per IS:3177 / IS:807 M5\n' +
      '• Rated Safe Working Load: 5000 Kg (5.0 Ton) | Standard Span: 10–15m | Lift: 6m–9m\n' +
      '• High-Tensile IS-2062 Main Box/ISMB Girder + Modular Wire Rope Hoist with Dual-Speed Motor\n' +
      '• Yaskawa / Schneider VFD Drive on Long Travel & Cross Travel for Smooth Anti-Sway Travel\n' +
      '• Fail-Safe Electromagnetic Disc Brakes + Wire Pendant + Radio Remote Control Compatible',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0166',
      modelNumber: 'AEOT-50',
      brand: 'AEPL',
      presetKey: 'CRANE',
      loadCapacity: '5000 Kg (5.0 Ton — Up to 30T)',
      liftHeight: '6000 mm - 12000 mm',
      dimensions: '10m - 20m Bay Span (Custom)',
      powerSupply: '415V 3-Phase 50Hz with VFD Panel',
      keyHighlights: 'IS:3177 M5 Duty, Wire Rope Hoist, VFD Anti-Sway',
      searchAliases: 'aeot-50 eot crane single girder overhead 5 ton aepl-e-0166',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AEOT-50 (Single Girder EOT Overhead Crane)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated SWL & Duty Class', value: '5000 Kg (5.0 Ton) | IS:3177 / IS:807 M5 Duty' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Span & Lift Envelope', value: '10 - 20 m Custom Bay Span | 6000 - 12000 mm Hook Travel' },
        { category: 'B. HOIST & CT/LT DRIVES', parameter: 'Drives & Safety Control', value: 'Modular Wire Rope Hoist + Yaskawa/Schneider VFD LT/CT + Fail-Safe Disc Brakes' }
      ]
    }
  },
  {
    itemCode: 'AG-HCWL-04',
    name: 'AEPL Hydraulic Single-Post Car Washing Lift 4.0 Ton (AG-HCWL-04)',
    brand: 'AEPL',
    category: 'AUTOMOTIVE_LIFTS',
    presetKey: 'SCISSOR_LIFT',
    hsnCode: '84254200',
    gstRate: 18.0,
    basePrice: 195000,
    unit: 'NOS',
    stockQuantity: 4,
    reorderLevel: 2,
    description:
      '• Heavy-Duty Single-Post Pneumatic-Hydraulic Car Washing Hoist Rated 4000 Kg (4.0 Ton)\n' +
      '• Ø270 mm High-Grade Hard Chrome Plated Plunger with Full 360° Rotation Under Load\n' +
      '• Air-Over-Oil Hydraulic Cylinder (9–12 kg/cm² Air Pressure) with Non-Return Valve Lock\n' +
      '• 4500 mm Heavy H-Frame Wheel Track Platform with Adjustable Tire Chocks\n' +
      '• Anti-Corrosive Epoxy Waterproof Finish Engineered for High-Pressure Car Wash Bays',
    specs: {
      catalogVersion: CATALOG_VERSION,
      erpCode: 'AEPL-E-0185',
      modelNumber: 'AG-HCWL-04',
      brand: 'AEPL',
      presetKey: 'SCISSOR_LIFT',
      loadCapacity: '4000 Kg (4.0 Ton)',
      liftHeight: '1500 mm Clear Undercarriage Access',
      dimensions: '4500 mm Wheel Runway | Ø270 mm Plunger',
      powerSupply: 'Pneumatic-Hydraulic (9-12 kg/cm2)',
      keyHighlights: '360° Rotation, Ø270mm Chrome Plunger',
      searchAliases: 'ag-hcwl-04 car washing lift 4 ton garage auto hoist aepl-e-0185',
      specRows: [
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Model Number / Series', value: 'AEPL AG-HCWL-04 (Hydraulic Car Washing Hoist)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Rated Safe Working Load', value: '4000 Kg (4.0 Ton)' },
        { category: 'A. EQUIPMENT OVERVIEW', parameter: 'Plunger & Lift Height', value: 'Ø270 mm Hard Chrome Plunger (360° Rotation) | 1500 mm Clear Lift' },
        { category: 'B. HYDRAULICS & PLATFORM', parameter: 'Operating Pressure & Deck', value: 'Air-Over-Oil (9-12 kg/cm2) Non-Return Lock + 4500 mm H-Frame Track' }
      ]
    }
  }
];

export const MASTER_EQUIPMENT_CATALOG: MasterProductDefinition[] = [
  ...CORE_EQUIPMENT_CATALOG,
  ...EXTENDED_EQUIPMENT_CATALOG
];

/**
 * Safely syncs all verified model-coded equipment entries into ProductMaster
 * without clobbering existing foreign keys or manually customized prices once upgraded.
 */
export async function syncMasterProductCatalog(): Promise<{ created: number; updated: number; total: number }> {
  let created = 0;
  let updated = 0;

  for (const item of MASTER_EQUIPMENT_CATALOG) {
    const existing = await prisma.productMaster.findUnique({
      where: { itemCode: item.itemCode }
    });

    const serializedSpecs = JSON.stringify(item.specs);

    if (!existing) {
      await prisma.productMaster.create({
        data: {
          itemCode: item.itemCode,
          name: item.name,
          category: item.category,
          description: item.description,
          hsnCode: item.hsnCode,
          gstRate: item.gstRate,
          basePrice: item.basePrice,
          unit: item.unit,
          stockQuantity: item.stockQuantity,
          reorderLevel: item.reorderLevel,
          specsJson: serializedSpecs
        }
      });
      created++;
    } else {
      let existingVersion = 0;
      try {
        const parsed = existing.specsJson ? JSON.parse(existing.specsJson) : {};
        existingVersion = Number(parsed?.catalogVersion || 0);
      } catch {
        existingVersion = 0;
      }

      if (existingVersion < CATALOG_VERSION) {
        await prisma.productMaster.update({
          where: { id: existing.id },
          data: {
            name: item.name,
            category: item.category,
            description: item.description,
            hsnCode: item.hsnCode,
            gstRate: item.gstRate,
            basePrice: item.basePrice,
            unit: item.unit,
            specsJson: serializedSpecs
          }
        });
        updated++;
      }
    }
  }

  const total = await prisma.productMaster.count();
  return { created, updated, total };
}
