import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';

const router = Router();

// Stages of manufacturing for industrial equipment
const PRODUCTION_STAGES = [
  'FABRICATION',
  'MACHINING',
  'WELDING',
  'ASSEMBLY',
  'ELECTRICAL',
  'PAINTING',
  'TESTING_QC',
  'COMPLETED'
];

// GET all BOMs
router.get('/boms', async (_req: Request, res: Response) => {
  try {
    const boms = await prisma.billOfMaterials.findMany({
      include: {
        product: true,
        items: true
      }
    });
    return res.json({ boms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all Work Orders
router.get('/work-orders', async (_req: Request, res: Response) => {
  try {
    const workOrders = await prisma.workOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        product: true,
        bom: { include: { items: true } },
        serialNumbers: true,
        salesOrder: {
          include: {
            quotation: { include: { items: true } }
          }
        }
      }
    });
    return res.json({ workOrders, stages: PRODUCTION_STAGES });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST launch Production Process Plan directly from Confirmed Sales Order
router.post('/work-orders/from-sales-order', async (req: Request, res: Response) => {
  try {
    const { salesOrderId, productId, supervisor, targetDate, notes } = req.body;
    if (!salesOrderId) {
      return res.status(400).json({ error: 'salesOrderId is required' });
    }

    const salesOrder = await prisma.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: {
        quotation: { include: { items: true } }
      }
    });

    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales Order not found' });
    }

    // Determine Product & Internal Part Number
    let selectedProductId = productId;
    let selectedProduct = null;

    if (selectedProductId) {
      selectedProduct = await prisma.productMaster.findUnique({ where: { id: selectedProductId } });
    }

    if (!selectedProduct && salesOrder.quotation?.items?.[0]) {
      const quoteDesc = salesOrder.quotation.items[0].description.toLowerCase();
      selectedProduct = await prisma.productMaster.findFirst({
        where: {
          OR: [
            { name: { contains: quoteDesc } },
            { itemCode: { contains: 'STK' } }
          ]
        }
      });
    }

    if (!selectedProduct) {
      selectedProduct = await prisma.productMaster.findFirst();
    }

    if (!selectedProduct) {
      return res.status(400).json({ error: 'No Product Master found. Please ensure products are configured.' });
    }

    // Project ID MUST match the Sales Order number (followed through manufacturing, delivery & warranty serial)
    const projectNumber = (salesOrder.projectNumber && salesOrder.projectNumber.trim())
      ? salesOrder.projectNumber.trim()
      : salesOrder.orderNumber.trim();
    const orderTotalQty = Math.max(
      1,
      (salesOrder.quotation?.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0) || 1
    );

    // Ensure ProjectMaster exists for this Sales Order / Project Number
    try {
      const eqSummary = salesOrder.quotation?.items?.[0]?.description || selectedProduct.name;
      await prisma.projectMaster.upsert({
        where: { projectNumber },
        update: {
          customerName: salesOrder.customerCompany || salesOrder.customerName,
          customerPoRef: salesOrder.customerPoNumber || undefined,
          equipmentName: eqSummary,
          partNumber: selectedProduct.itemCode,
          quantity: orderTotalQty,
          poAmount: salesOrder.totalAmount
        },
        create: {
          projectNumber,
          customerName: salesOrder.customerCompany || salesOrder.customerName,
          customerPoRef: salesOrder.customerPoNumber || undefined,
          equipmentName: eqSummary,
          partNumber: selectedProduct.itemCode,
          quantity: orderTotalQty,
          poAmount: salesOrder.totalAmount,
          deliveryCommittedDate: salesOrder.deliveryPromiseDate || undefined,
          manufacturingType: 'A',
          status: 'UNDER_MFG'
        }
      });
    } catch (pmErr: any) {
      console.warn('ProjectMaster upsert notice:', pmErr.message);
    }

    // If a WorkOrder already exists for this Sales Order / Project, return it cleanly instead of creating duplicates
    const existingWo = await prisma.workOrder.findFirst({
      where: {
        OR: [
          { salesOrderId: salesOrder.id },
          { projectNumber }
        ]
      },
      include: { product: true, salesOrder: true }
    });
    if (existingWo) {
      if (salesOrder.projectNumber !== projectNumber || salesOrder.status === 'CONFIRMED') {
        await prisma.salesOrder.update({
          where: { id: salesOrder.id },
          data: {
            projectNumber,
            status: salesOrder.status === 'CONFIRMED' ? 'IN_PRODUCTION' : salesOrder.status
          }
        }).catch(() => {});
      }
      return res.json({
        success: true,
        alreadyExists: true,
        workOrder: existingWo,
        projectNumber,
        partNumber: existingWo.partNumber || selectedProduct.itemCode,
        message: `Project ${projectNumber} is already active for Sales Order ${salesOrder.orderNumber}.`
      });
    }

    const year = new Date().getFullYear();
    const woCount = await prisma.workOrder.count();
    const workOrderNumber = `WO-${year}-${String(woCount + 1).padStart(3, '0')}`;

    // Standard Multi-Stage MIS Process Plan (Inputs & Outputs)
    const initialMisData = {
      projectNumber,
      internalPartNumber: selectedProduct.itemCode,
      productName: selectedProduct.name,
      salesOrderNumber: salesOrder.orderNumber,
      customerName: salesOrder.customerName,
      customerPoNumber: salesOrder.customerPoNumber || 'N/A',
      stages: {
        FABRICATION: {
          stageTitle: 'Structural Fabrication & Blanking',
          inputMaterial: 'Prime MS Plates IS-2062 Grade, Channels & Beams (Batch Checked)',
          cuttingStatus: 'Laser CNC Cutting & Bending Completed',
          drawingRev: 'AEPL/CAD/2026/R0 Approved',
          outputQty: 'Chassis & Mast structural frame ready for machining'
        },
        MACHINING: {
          stageTitle: 'Precision Machining & Pin Boring',
          inputParts: 'Bores & pins for hydraulic pivots, EN-8 shafting material',
          tolerance: '±0.02 mm H7/g6 pin fitment verified',
          outputQty: 'Pivot housings machined & bushed'
        },
        WELDING: {
          stageTitle: 'MIG/CO2 Welding & NDT Inspection',
          weldType: 'MIG CO2 Welding with ER-70S-6 filler wire',
          qcInspection: 'Visual weld bead check & Dye Penetrant (DPI) PASS',
          outputQty: 'Fully welded load-bearing structure cleared'
        },
        PAINTING: {
          stageTitle: 'Surface Preparation & Polyurethane Finish',
          surfacePrep: 'Shot blasting / solvent degreasing to SA 2.5 cleanliness',
          primer: 'Two-pack Epoxy Zinc Phosphate Primer (40 Microns DFT)',
          topCoat: 'Polyurethane Signal Blue / Industrial Yellow finish (DFT 75-80 Microns)',
          outputQty: 'Cured & paint scratch-tested'
        },
        ASSEMBLY: {
          stageTitle: 'Mechanical & Hydraulic Powerpack Fitment',
          mechanical: 'Mast guide rollers, heavy-duty lift chains, steer & tandem load wheels',
          hydraulics: 'Power pack 2.2kW, high-pressure gear pump, check valves & cylinders fitted',
          outputQty: 'Complete mechanical assembly ready for wiring'
        },
        ELECTRICAL: {
          stageTitle: 'Wiring Harness, Motor Controller & Safety Switches',
          controller: 'AC Motor Controller, Curtis/Zapi electronic logic & wiring harness',
          safetyCircuit: 'Emergency Disconnect, Belly Button, key switch & horn operational',
          outputQty: 'Electrical dry test PASS'
        },
        TESTING_QC: {
          stageTitle: 'PDI 125% Static Proof Load Test & Certification',
          proofLoadTest: '125% Safe Working Load static proof hold test (PASSED)',
          pressureRelief: 'Pressure relief valve calibrated to 165 Bar',
          loweringCheck: 'Hose burst safety throttle valve operational',
          outputQty: 'PDI QC Certificate issued & Serial Number Assigned'
        }
      }
    };

    const workOrder = await prisma.workOrder.create({
      data: {
        workOrderNumber,
        salesOrderId: salesOrder.id,
        projectNumber,
        partNumber: selectedProduct.itemCode,
        customerName: salesOrder.customerName,
        customerPoNumber: salesOrder.customerPoNumber,
        productId: selectedProduct.id,
        quantity: orderTotalQty,
        status: 'IN_PROGRESS',
        currentStage: 'FABRICATION',
        targetDate: targetDate ? new Date(targetDate) : (salesOrder.deliveryPromiseDate || new Date(Date.now() + 21 * 86400000)),
        supervisor: supervisor || 'Rajesh Patil (Shop Floor Lead)',
        notes: notes || `Production Process Plan for Sales Order ${salesOrder.orderNumber} (PO: ${salesOrder.customerPoNumber || 'N/A'})`,
        misDataJson: JSON.stringify(initialMisData)
      },
      include: { product: true, salesOrder: true }
    });

    // Update SalesOrder with projectNumber and status IN_PRODUCTION
    await prisma.salesOrder.update({
      where: { id: salesOrder.id },
      data: {
        projectNumber,
        status: 'IN_PRODUCTION'
      }
    });

    return res.status(201).json({
      success: true,
      workOrder,
      projectNumber,
      partNumber: selectedProduct.itemCode,
      message: `Project ${projectNumber} launched for Sales Order ${salesOrder.orderNumber}!`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST update MIS stage inputs and outputs
router.post('/work-orders/:id/update-mis', async (req: Request, res: Response) => {
  try {
    const { stage, stageData } = req.body;
    const workOrder = await prisma.workOrder.findUnique({ where: { id: req.params.id } });
    if (!workOrder) return res.status(404).json({ error: 'Work Order not found' });

    let currentMis: any = {};
    if (workOrder.misDataJson) {
      try {
        currentMis = JSON.parse(workOrder.misDataJson);
      } catch (e) {}
    }

    if (!currentMis.stages) currentMis.stages = {};
    currentMis.stages[stage] = { ...currentMis.stages[stage], ...stageData, updatedAt: new Date() };

    const updated = await prisma.workOrder.update({
      where: { id: workOrder.id },
      data: {
        misDataJson: JSON.stringify(currentMis)
      }
    });

    return res.json({ success: true, workOrder: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create Work Order
router.post('/work-orders', async (req: Request, res: Response) => {
  try {
    const { productId, bomId, quantity = 1, targetDate, supervisor, notes } = req.body;

    const count = await prisma.workOrder.count();
    const workOrderNumber = `WO-2026-${String(count + 1).padStart(3, '0')}`;

    const workOrder = await prisma.workOrder.create({
      data: {
        workOrderNumber,
        productId,
        bomId: bomId || undefined,
        quantity: Number(quantity),
        status: 'IN_PROGRESS',
        currentStage: 'FABRICATION',
        targetDate: targetDate ? new Date(targetDate) : undefined,
        supervisor: supervisor || 'Shop Floor Engineer',
        notes
      },
      include: { product: true, bom: true }
    });

    return res.status(201).json({ workOrder });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST advance manufacturing stage & auto-generate Serial Number on QC pass
router.post('/work-orders/:id/advance-stage', async (req: Request, res: Response) => {
  try {
    const workOrder = await prisma.workOrder.findUnique({
      where: { id: req.params.id },
      include: { product: true }
    });

    if (!workOrder) return res.status(404).json({ error: 'Work Order not found' });

    const currentIndex = PRODUCTION_STAGES.indexOf(workOrder.currentStage);
    const nextIndex = Math.min(currentIndex + 1, PRODUCTION_STAGES.length - 1);
    const nextStage = PRODUCTION_STAGES[nextIndex];

    const isComplete = nextStage === 'COMPLETED';
    const status = isComplete ? 'COMPLETED' : 'IN_PROGRESS';

    const updated = await prisma.workOrder.update({
      where: { id: workOrder.id },
      data: {
        currentStage: nextStage,
        status
      }
    });

    // If reaching TESTING_QC or COMPLETED, generate Machine Serial Number(s) derived from Sales Order / Project Number
    if ((nextStage === 'TESTING_QC' || nextStage === 'COMPLETED') && workOrder.product) {
      const existingSerial = await prisma.machineSerialNumber.findFirst({
        where: { workOrderId: workOrder.id }
      });

      if (!existingSerial) {
        const baseProj = (workOrder.projectNumber || workOrder.workOrderNumber).replace(/\s+/g, '').toUpperCase();
        const serialCount = await prisma.machineSerialNumber.count();
        const candidateSn = workOrder.projectNumber
          ? `${baseProj}-01`
          : `AG-${workOrder.product.itemCode.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'MACH'}-${new Date().getFullYear()}-${String(serialCount + 1).padStart(4, '0')}`;
        const dup = await prisma.machineSerialNumber.findUnique({ where: { serialNumber: candidateSn } });
        const serialNumber = dup ? `${candidateSn}-${String(serialCount + 1).padStart(2, '0')}` : candidateSn;

        await prisma.machineSerialNumber.create({
          data: {
            serialNumber,
            productId: workOrder.productId,
            workOrderId: workOrder.id,
            status: 'IN_STOCK'
          }
        });
      }
    }

    return res.json({ workOrder: updated, stage: nextStage });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// PRODUCTION STORE VOUCHERS: IP & OP (UDYOG ERP PARITY)
// ==========================================

// Helper to determine financial year suffix e.g. 2627
function getFinYearCode(): string {
  const d = new Date();
  const year = d.getFullYear() % 100; // e.g. 26
  const nextYear = (year + 1) % 100;  // e.g. 27
  return `${year}${nextYear}`; // "2627"
}

// Sub-BOM Dictionary generator for capital projects (supports in-house mfg, retrofit modifications & traded dealership equipment)
function getSubBomCatalog(projectNumber: string, equipmentName?: string) {
  const eqLower = (equipmentName || '').toLowerCase();
  const isPalletTruckMod = eqLower.includes('pallet') || eqLower.includes('hpt') || projectNumber.includes('0115');
  const isTableLifterMod = eqLower.includes('table') || eqLower.includes('lifter') || projectNumber.includes('0116');
  const isHighLiftTrolleyMod = eqLower.includes('trolley') || eqLower.includes('high lift') || projectNumber.includes('0118');
  const isScissorLift = eqLower.includes('scissor') || projectNumber.includes('0104') || projectNumber.includes('0124');
  const isCrane = eqLower.includes('crane') || projectNumber.includes('0100') || projectNumber.includes('0105');
  const isTradingDealership = eqLower.includes('dingli') || eqLower.includes('stackon') || projectNumber.includes('0120') || projectNumber.includes('0122') || projectNumber.includes('0109');

  // 1. Hand Pallet Truck Custom Modification / Retrofit
  if (isPalletTruckMod) {
    return [
      { srNo: 1, partCode: 'AG-HPT-BASE-25', description: 'Base Hand Pallet Truck 2.5T Standard 1150mm (From Wagholi Central Store / Imported Stock)', category: 'BASE_MACHINE', uom: 'NOS', requiredQty: 1.0, storeStock: 14.0, unitRate: 15500.0 },
      { srNo: 2, partCode: 'AE-MOD-001', description: 'MS Channel Fork Extension 1400mm Fabricated & Welded Sleeve Pair', category: 'RAW_MATERIAL', uom: 'PAIR', requiredQty: 1.0, storeStock: 20.0, unitRate: 4200.0 },
      { srNo: 3, partCode: 'AE-0S-00012', description: 'Heavy-Duty Tandem Polyurethane (PU) Load Rollers (80x70mm)', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 4.0, storeStock: 50.0, unitRate: 450.0 },
      { srNo: 4, partCode: 'AE-0S-00014', description: 'Cast Polyurethane (PU) Steer Wheels (180x50mm) with 6204 Bearings', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 2.0, storeStock: 25.0, unitRate: 850.0 },
      { srNo: 5, partCode: 'AE-0C-00008', description: 'High Tensile Pivot Roll Pins & Push-Rod Adjuster Linkages', category: 'MACHINING', uom: 'SET', requiredQty: 1.0, storeStock: 15.0, unitRate: 650.0 },
      { srNo: 6, partCode: 'AE-0P-00004', description: 'High-Durability PU Enamel Finish Paint (Aguatech Signal Blue RAL 5005)', category: 'CONSUMABLES', uom: 'LTR', requiredQty: 2.0, storeStock: 30.0, unitRate: 420.0 }
    ];
  }

  // 2. Hydraulic Table Lifter Custom Platform Modification
  if (isTableLifterMod) {
    return [
      { srNo: 1, partCode: 'AG-TBL-BASE-500', description: 'Base Hydraulic Scissor Table Lifter 500kg Standard (From Wagholi Central Store / Import Stock)', category: 'BASE_MACHINE', uom: 'NOS', requiredQty: 1.0, storeStock: 8.0, unitRate: 28000.0 },
      { srNo: 2, partCode: 'AE-MOD-002', description: 'Ball Transfer Roller Deck / Turntable Custom Top Platform (910x500mm)', category: 'RAW_MATERIAL', uom: 'NOS', requiredQty: 1.0, storeStock: 10.0, unitRate: 8500.0 },
      { srNo: 3, partCode: 'AE-MOD-003', description: 'Perimeter Safety Toe-Guard & Bellows Guard Mounting Hardware Kit', category: 'STANDARD_PARTS', uom: 'SET', requiredQty: 1.0, storeStock: 12.0, unitRate: 3400.0 },
      { srNo: 4, partCode: 'AE-0H-00012', description: 'Precision Hydraulic Overload Relief Valve & Seal Overhaul Kit', category: 'HYDRAULIC', uom: 'SET', requiredQty: 1.0, storeStock: 15.0, unitRate: 1850.0 },
      { srNo: 5, partCode: 'AE-0S-00015', description: 'Heavy Duty Total-Lock Swivel Polyurethane Castor Wheels 125mm', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 2.0, storeStock: 20.0, unitRate: 980.0 },
      { srNo: 6, partCode: 'AE-0P-00004', description: 'High-Durability PU Enamel Paint (Signal Yellow with Safety Stripes)', category: 'CONSUMABLES', uom: 'LTR', requiredQty: 2.0, storeStock: 30.0, unitRate: 420.0 }
    ];
  }

  // 3. High Lift Hand Trolley Modification
  if (isHighLiftTrolleyMod) {
    return [
      { srNo: 1, partCode: 'AG-HLT-BASE-10', description: 'Base High Lift Scissor Hand Trolley 1.0T / 800mm (Central Store / Dealership Stock)', category: 'BASE_MACHINE', uom: 'NOS', requiredQty: 1.0, storeStock: 6.0, unitRate: 38000.0 },
      { srNo: 2, partCode: 'AE-MOD-004', description: 'Custom Widened Load Platform Sheet (1200x800mm Anti-Skid Chequered Deck)', category: 'RAW_MATERIAL', uom: 'NOS', requiredQty: 1.0, storeStock: 10.0, unitRate: 7200.0 },
      { srNo: 3, partCode: 'AE-MOD-005', description: 'Dual Automatic Floor Locking Stabilizer Pad Assembly Kit', category: 'MACHINING', uom: 'SET', requiredQty: 1.0, storeStock: 8.0, unitRate: 4500.0 },
      { srNo: 4, partCode: 'AE-0H-00018', description: 'Dual Piston Fast-Lift Telescopic Hydraulic Cylinder Seal Kit', category: 'HYDRAULIC', uom: 'SET', requiredQty: 1.0, storeStock: 12.0, unitRate: 2200.0 },
      { srNo: 5, partCode: 'AE-0P-00004', description: 'Industrial Epoxy Primer & Topcoat (Aguatech Signal Blue)', category: 'CONSUMABLES', uom: 'LTR', requiredQty: 2.0, storeStock: 25.0, unitRate: 420.0 }
    ];
  }

  // 4. Direct Trading / Dealership Equipment (Dingli, Stackon, China Imports)
  if (isTradingDealership) {
    return [
      { srNo: 1, partCode: 'TRD-MHE-001', description: `${equipmentName || 'Standard Dealership Machine'} (100% Ready Traded Unit in Central Yard)`, category: 'TRADING_EQUIPMENT', uom: 'NOS', requiredQty: 1.0, storeStock: 3.0, unitRate: 420000.0 },
      { srNo: 2, partCode: 'ACC-OEM-DOC', description: 'OEM Operating Manual, Charger Cable, CE Certificate & Warranty Card Kit', category: 'ACCESSORIES', uom: 'SET', requiredQty: 1.0, storeStock: 10.0, unitRate: 0.0 }
    ];
  }

  // 5. Scissor Lift Platform (In-house)
  if (isScissorLift) {
    return [
      // Raw Material
      { srNo: 1, partCode: 'AE-0R-00177', description: 'EQUAL ANGLE - 40X40X5THK MS Prime', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 3.50, storeStock: 45.0, unitRate: 78.0 },
      { srNo: 2, partCode: 'AE-0R-00102', description: 'SQ TUBE - 12.0 x 12.0 x 2.0mm', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 1.50, storeStock: 22.0, unitRate: 85.0 },
      { srNo: 3, partCode: 'AE-0R-00274', description: 'FLAT - 100 X 10THK Heavy Base', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 24.00, storeStock: 80.0, unitRate: 75.0 },
      { srNo: 4, partCode: 'AE-0R-00253', description: 'FLAT - 50 X 10THK Scissor Arm', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 3.00, storeStock: 65.0, unitRate: 74.0 },
      { srNo: 5, partCode: 'AE-0R-00056', description: 'REC TUBE - 50x25x2THK Top Platform', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 1.00, storeStock: 35.0, unitRate: 82.0 },
      // Machining
      { srNo: 6, partCode: 'AE-0M-00021', description: 'Scissor Scissor Arm Center Pivot Pin EN-8 Hardened', category: 'MACHINING', uom: 'NOS', requiredQty: 4.00, storeStock: 16.0, unitRate: 1250.0 },
      { srNo: 7, partCode: 'AE-0M-00014', description: 'Bronze Sintered Bush ID 30 x OD 38 x 40mm', category: 'MACHINING', uom: 'NOS', requiredQty: 8.00, storeStock: 28.0, unitRate: 280.0 },
      // Hydraulics
      { srNo: 8, partCode: 'AE-0H-00005-03', description: 'Hydraulic Powerpack 2 HP 3-Phase 160 Bar', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.00, storeStock: 6.0, unitRate: 28500.0 },
      { srNo: 9, partCode: 'AE-0H-00010', description: 'Single Acting Ram Cylinder Dia 65 Bore x 450 Stroke', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.00, storeStock: 5.0, unitRate: 14200.0 },
      { srNo: 10, partCode: 'AE-0H-00162-01', description: 'Hose Burst Safety Velocity Fuse 3/8" BSP', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.00, storeStock: 12.0, unitRate: 1450.0 },
      { srNo: 11, partCode: 'AE-0H-00001', description: 'High Pressure Wire Braided Hose 3/8" BSP x 3.5 Mtr', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.00, storeStock: 18.0, unitRate: 1250.0 },
      { srNo: 12, partCode: 'AE-0H-00008', description: 'Hydraulic Oil Grade ISO VG 68 (Anti-Wear)', category: 'HYDRAULIC', uom: 'LTR', requiredQty: 15.00, storeStock: 180.0, unitRate: 185.0 },
      // Electrical
      { srNo: 13, partCode: 'AE-0E-00080', description: 'Battery - Amaron Quanta 12V 130Ah Deep Cycle', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 1.00, storeStock: 4.0, unitRate: 12400.0 },
      { srNo: 14, partCode: 'AE-0E-00088', description: 'Automatic Smart Battery Charger 12V 15A', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 1.00, storeStock: 6.0, unitRate: 4600.0 },
      { srNo: 15, partCode: 'AE-0E-00029-01', description: 'Battery Discharge Indicator with LED Scale', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 1.00, storeStock: 14.0, unitRate: 850.0 },
      { srNo: 16, partCode: 'AE-0E-00027', description: 'Key Switch Assembly with 2 Spare Keys', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 1.00, storeStock: 25.0, unitRate: 390.0 },
      { srNo: 17, partCode: 'AE-0E-00022-01', description: 'Emergency Disconnect Switch 125A Red Button', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 1.00, storeStock: 15.0, unitRate: 650.0 },
      // Consumables & Hardware
      { srNo: 18, partCode: 'AE-0C-00002', description: 'High Tensile Hex Bolt M12 x 50mm Gr 8.8 Galvanized', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 24.00, storeStock: 250.0, unitRate: 14.0 },
      { srNo: 19, partCode: 'AE-0P-00004', description: 'Polyurethane PU Signal Blue Topcoat Paint', category: 'CONSUMABLES', uom: 'LTR', requiredQty: 4.00, storeStock: 30.0, unitRate: 420.0 }
    ];
  }

  // 6. Floor Crane (In-house)
  if (isCrane) {
    return [
      { srNo: 1, partCode: 'AE-0R-00048', description: 'ISMB 200 Heavy Gantry Girder Beam Grade E250', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 180.0, storeStock: 320.0, unitRate: 76.0 },
      { srNo: 2, partCode: 'AE-0R-00142', description: 'Square Hollow Section SHS 100x100x6THK Column', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 120.0, storeStock: 240.0, unitRate: 84.0 },
      { srNo: 3, partCode: 'AE-0M-00035', description: 'Heavy Swivel Turret Slewing Pin & Thrust Washer Set', category: 'MACHINING', uom: 'NOS', requiredQty: 1.0, storeStock: 4.0, unitRate: 3800.0 },
      { srNo: 4, partCode: 'AE-0H-00015', description: 'Telescopic Boom Extension Hydraulic Cylinder 50x28x600', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.0, storeStock: 3.0, unitRate: 16800.0 },
      { srNo: 5, partCode: 'AE-0H-00005-03', description: 'Electro-Hydraulic Powerpack 3.0 HP with Remote Pendant', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.0, storeStock: 5.0, unitRate: 32000.0 },
      { srNo: 6, partCode: 'AE-0S-00018', description: 'Heavy Forged Swivel Alloy Hook 2.0T with Safety Latch', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 1.0, storeStock: 8.0, unitRate: 1650.0 },
      { srNo: 7, partCode: 'AE-0S-00010', description: 'Cast Iron Polyurethane Heavy Steer Wheel 200x50 with Brake', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 2.0, storeStock: 12.0, unitRate: 2400.0 }
    ];
  }

  // 7. Default: Electro-Hydraulic Goods Lift & Electric Stacker (e.g. PR/26-27/0102|00001 & AEPL/26-27/0095)
  return [
    { srNo: 1, partCode: 'AE-0C-00006-01', description: 'ISMC C-Channel 100x50x5THK Structural Mast Steel', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 170.0, storeStock: 350.0, unitRate: 113.0 },
    { srNo: 2, partCode: 'AE-0C-00007', description: 'MS Flat 50x16THK Plate (Precision Cut)', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 31.0, storeStock: 90.0, unitRate: 74.0 },
    { srNo: 3, partCode: 'AE-0R-00268', description: 'MS Flat 75x12THK Carriage Guide Stiffener', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 6.5, storeStock: 40.0, unitRate: 75.0 },
    { srNo: 4, partCode: 'AE-0R-00274', description: 'MS Flat 100x10THK Heavy Cylinder Base Plate', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 12.0, storeStock: 80.0, unitRate: 75.0 },
    { srNo: 5, partCode: 'AE-0R-00142', description: 'SQ Tube 80x80x6mm Heavy Load Carriage Post', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 205.0, storeStock: 450.0, unitRate: 86.0 },
    { srNo: 6, partCode: 'AE-0R-00003', description: 'Chequered Sheet 5000x1250x3THK Anti-Skid Decking', category: 'RAW_MATERIAL', uom: 'KGS', requiredQty: 49.0, storeStock: 220.0, unitRate: 88.0 },
    { srNo: 7, partCode: 'AE-0C-00021', description: 'Heavy Hydraulic Pivot Pin EN-8 Ground & Hardened', category: 'MACHINING', uom: 'NOS', requiredQty: 4.0, storeStock: 18.0, unitRate: 1416.95 },
    { srNo: 8, partCode: 'AE-0L-00001-02', description: 'Laser Cut Guide Pivot Plates 129x100x16THK', category: 'LASER_CUTTING', uom: 'NOS', requiredQty: 8.0, storeStock: 20.0, unitRate: 420.0 },
    { srNo: 9, partCode: 'AE-0H-00005-03', description: 'Hydraulic Powerpack 2 HP Crompton / Rexroth Valves', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.0, storeStock: 5.0, unitRate: 28500.0 },
    { srNo: 10, partCode: 'AE-0H-00010', description: 'Single Acting Displacement Lift Cylinder 60x40x2200', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.0, storeStock: 4.0, unitRate: 24500.0 },
    { srNo: 11, partCode: 'AE-0H-00162-01', description: 'Hose Burst Safety Valve 3/8" BSP (Anti-Drop Protection)', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.0, storeStock: 8.0, unitRate: 1450.0 },
    { srNo: 12, partCode: 'AE-0H-00001', description: 'High Pressure Hose Pipe 3/8" BSP x 5 Mtr (R2 350 Bar)', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 1.0, storeStock: 14.0, unitRate: 1250.0 },
    { srNo: 13, partCode: 'AE-0H-00008', description: 'Hydraulic Oil Grade ISO VG 68', category: 'HYDRAULIC', uom: 'LTR', requiredQty: 25.0, storeStock: 200.0, unitRate: 185.0 },
    { srNo: 14, partCode: 'AE-0H-00102', description: 'Hose Adaptor 1/4" BSP x 3/8" BSP Swivel Female', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 2.0, storeStock: 35.0, unitRate: 95.0 },
    { srNo: 15, partCode: 'AE-0H-00158', description: 'Bonded Dowty Seal 3/8" BSP Hydraulic High Pressure', category: 'HYDRAULIC', uom: 'NOS', requiredQty: 4.0, storeStock: 85.0, unitRate: 25.0 },
    { srNo: 16, partCode: 'AE-0E-00004-02', description: 'SL Master Electrical Control Panel 415V 3-Phase IP55', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 1.0, storeStock: 4.0, unitRate: 11500.0 },
    { srNo: 17, partCode: 'AE-0E-00013', description: 'Limit Switch Model JL-SLA Floor Alignment Roller Type', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 3.0, storeStock: 12.0, unitRate: 580.0 },
    { srNo: 18, partCode: 'AE-0E-00007', description: 'Floor Call Pendant Station 3-Way (Up/Down/Emergency)', category: 'ELECTRICAL', uom: 'NOS', requiredQty: 2.0, storeStock: 8.0, unitRate: 1200.0 },
    { srNo: 19, partCode: 'AE-0E-00048', description: 'Copper Flexible Cable 1.5 Sq mm x 4 Core Braided', category: 'ELECTRICAL', uom: 'MTR', requiredQty: 25.0, storeStock: 150.0, unitRate: 65.0 },
    { srNo: 20, partCode: 'AE-0C-00002', description: 'High Tensile Hex Bolt M12 x 45mm Gr 8.8 Galvanized', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 50.0, storeStock: 250.0, unitRate: 14.0 },
    { srNo: 21, partCode: 'AE-0S-00025', description: 'Heavy Mast Guide Bearing Roller Assembly 70mm OD', category: 'STANDARD_PARTS', uom: 'NOS', requiredQty: 8.0, storeStock: 24.0, unitRate: 980.0 }
  ];
}

// Ensure default projects exist including in-house mfg, retrofit modifications & traded dealership equipment
async function ensureStandardProjectsExist() {
  const defaultProjects = [
    {
      projectNumber: 'PR/26-27/0115|00001',
      customerName: 'Asian Paints Ltd.',
      customerPoRef: 'PO-APL-2627-0941',
      equipmentName: 'Custom Modified Hand Pallet Truck 2.5T (Fork: 1400mm, Tandem PU Rollers)',
      partNumber: 'AG-HPT-MOD-1400',
      quantity: 1,
      poAmount: 26500,
      deliveryCommittedDate: new Date('2026-11-28'),
      manufacturingType: 'M',
      status: 'UNDER_MFG',
      generalRemarks: 'Standard base HPT issued from Central Store. Fork length extended to 1400mm with heavy duty PU tandem rollers.'
    },
    {
      projectNumber: 'PR/26-27/0116|00001',
      customerName: 'Kalyani Technoforge Ltd.',
      customerPoRef: 'KTFL/PO/2627/4402',
      equipmentName: 'Hydraulic Scissor Table Lifter with Ball Transfer Deck 500 Kg',
      partNumber: 'AG-TBL-MOD-ROLLER',
      quantity: 1,
      poAmount: 48000,
      deliveryCommittedDate: new Date('2026-12-02'),
      manufacturingType: 'M',
      status: 'UNDER_MFG',
      generalRemarks: 'Base table lifter retrofitted with omni-directional ball transfer platform & perimeter safety toe guard.'
    },
    {
      projectNumber: 'PR/26-27/0118|00001',
      customerName: 'Nelson Global Products',
      customerPoRef: 'NGP/PO/26-27/8812',
      equipmentName: 'High Lift Hand Trolley 1.0T / 800mm (Extended Platform)',
      partNumber: 'AG-HLT-MOD-1000',
      quantity: 1,
      poAmount: 65000,
      deliveryCommittedDate: new Date('2026-12-05'),
      manufacturingType: 'M',
      status: 'UNDER_MFG',
      generalRemarks: 'Base high lift scissor trolley customized with wide deck & dual stabilizer locks for assembly line.'
    },
    {
      projectNumber: 'PR/26-27/0120|00001',
      customerName: 'Haldiram Snacks Pvt. Ltd.',
      customerPoRef: 'PO-HSPL-2627-5512',
      equipmentName: 'Dingli 10.0M Electric Scissor Lift (JCPT-1012DC)',
      partNumber: 'DINGLI-JCPT-1012DC',
      quantity: 1,
      poAmount: 890000,
      deliveryCommittedDate: new Date('2026-11-20'),
      manufacturingType: 'Dingli',
      status: 'READY',
      generalRemarks: '100% Standard Dingli Dealership Equipment. In stock at Wagholi yard for direct PDI & dispatch.'
    },
    {
      projectNumber: 'PR/26-27/0122|00001',
      customerName: 'Mahindra Logistics Ltd.',
      customerPoRef: 'ML/PO/2627/9903',
      equipmentName: 'Stackon Full Electric Walkie Stacker 1.5T / 3.5M (STACKON-ELSTK-15)',
      partNumber: 'STACKON-ELSTK-15',
      quantity: 1,
      poAmount: 385000,
      deliveryCommittedDate: new Date('2026-11-22'),
      manufacturingType: 'Stackon',
      status: 'READY',
      generalRemarks: 'Standard Stackon Dealership Machine. Kept in central buffer stock for direct commercial sale.'
    }
  ];

  for (const dp of defaultProjects) {
    try {
      await prisma.projectMaster.upsert({
        where: { projectNumber: dp.projectNumber },
        update: {
          manufacturingType: dp.manufacturingType,
          equipmentName: dp.equipmentName,
          customerName: dp.customerName,
          customerPoRef: dp.customerPoRef,
          poAmount: dp.poAmount,
          generalRemarks: dp.generalRemarks
        },
        create: dp
      });
    } catch (e) {
      // ignore
    }
  }
}

// GET all Capital Projects with linked Work Orders for Input & Output selection
router.get('/projects', async (_req: Request, res: Response) => {
  try {
    await ensureStandardProjectsExist();
    const projects = await prisma.projectMaster.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return res.json({ projects });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Sub-BOM items for any selected Project Number
router.get('/sub-bom-items/:projectNumber', async (req: Request, res: Response) => {
  try {
    const { projectNumber } = req.params;
    const project = await prisma.projectMaster.findUnique({
      where: { projectNumber }
    });

    const items = getSubBomCatalog(projectNumber, project?.equipmentName);
    return res.json({
      projectNumber,
      equipmentName: project?.equipmentName || 'Material Handling Equipment',
      partNumber: project?.partNumber || 'AEPL-MHE-001',
      customerName: project?.customerName || 'Self / Aguatech Stock',
      manufacturingType: project?.manufacturingType || 'A',
      subBoms: [
        { code: 'ALL', name: 'All Sub-BOM Categories (Complete Pick-Up)' },
        { code: 'BASE_MACHINE', name: 'Base Ready Equipment (Store Stock / Traded Machine)' },
        { code: 'RAW_MATERIAL', name: 'Raw Material List (Plates, Beams & Extension Channels)' },
        { code: 'MACHINING', name: 'Machining Material List (Pins, Bushes & Stabilizers)' },
        { code: 'LASER_CUTTING', name: 'Laser Cutting & Platform Profile List' },
        { code: 'HYDRAULIC', name: 'Hydraulic Material List (Powerpack, Cylinders, Valves)' },
        { code: 'ELECTRICAL', name: 'Electrical Material List (Panels, Cables, Switches)' },
        { code: 'STANDARD_PARTS', name: 'Standard Fasteners, Rollers & Wheels' },
        { code: 'TRADING_EQUIPMENT', name: 'Trading / Dealership Finished Machines' },
        { code: 'CONSUMABLES', name: 'Consumables & Finishing List (Paints, Wire)' }
      ],
      items
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all Input to Production Vouchers (IP/2627/XXXX)
router.get('/input-vouchers', async (_req: Request, res: Response) => {
  try {
    const vouchers = await prisma.productionInputVoucher.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const parsed = vouchers.map(v => {
      let items = [];
      try {
        items = JSON.parse(v.itemsJson);
      } catch (e) {}
      return { ...v, items };
    });

    return res.json({ vouchers: parsed });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Create Input to Production Voucher (IP/2627/XXXX)
router.post('/input-vouchers', async (req: Request, res: Response) => {
  try {
    const {
      projectNumber,
      workOrderId,
      partyName = 'USE FOR PRODUCTION',
      type = 'SELF',
      processStage = 'FABRICATION & ASSEMBLY',
      items = [],
      remarks,
      issuedBy = 'Wagholi Central Storekeeper (Adarsh)',
      receivedBy = 'Rajesh Patil (Shop Floor Lead)'
    } = req.body;

    if (!projectNumber) {
      return res.status(400).json({ error: 'Project Number is required to issue material.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one material item must be issued.' });
    }

    // Auto-generate Sequential IP Voucher Number: IP/2627/0194, IP/2627/0195...
    const finYear = getFinYearCode();
    const count = await prisma.productionInputVoucher.count();
    const baseSeq = 193 + count; // starts at 0194 if count = 1
    const voucherNumber = `IP/${finYear}/${String(baseSeq).padStart(4, '0')}`;

    // Calculate totals
    let totalQuantity = 0;
    let netAmount = 0;
    const formattedItems = items.map((itm: any, idx: number) => {
      const issueQty = Number(itm.issueQty || itm.quantity || itm.requiredQty || 0);
      const rate = Number(itm.rate || itm.unitRate || 0);
      const amount = Number(itm.amount || (issueQty * rate));
      totalQuantity += issueQty;
      netAmount += amount;
      return {
        srNo: idx + 1,
        partCode: itm.partCode || itm.supplyName || `ITM-${idx + 1}`,
        description: itm.description || itm.particulars || 'Industrial Component',
        category: itm.category || 'RAW_MATERIAL',
        uom: itm.uom || itm.unit || 'NOS',
        requiredQty: Number(itm.requiredQty || issueQty),
        storeStock: Number(itm.storeStock || itm.currentStock || 0),
        issueQty,
        rate,
        amount
      };
    });

    // Deduct stock from InventoryItem if matching item found
    for (const fitm of formattedItems) {
      try {
        const inv = await prisma.inventoryItem.findFirst({
          where: { itemCode: fitm.partCode }
        });
        if (inv) {
          const newQty = Math.max(0, inv.currentStock - fitm.issueQty);
          await prisma.inventoryItem.update({
            where: { id: inv.id },
            data: { currentStock: newQty }
          });
        }
      } catch (e) {}
    }

    const created = await prisma.productionInputVoucher.create({
      data: {
        voucherNumber,
        date: new Date(),
        projectNumber,
        workOrderId: workOrderId || undefined,
        partyName,
        type,
        processStage,
        itemsJson: JSON.stringify(formattedItems),
        totalQuantity,
        netAmount,
        remarks: remarks || `Material issued from Wagholi Central Store for Project ${projectNumber}`,
        issuedBy,
        receivedBy,
        status: 'ISSUED'
      }
    });

    return res.status(201).json({
      success: true,
      voucher: {
        ...created,
        items: formattedItems
      },
      message: `Material Issue Note ${voucherNumber} successfully recorded & store stock deducted!`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET all Output to Production Vouchers (OP/2627/XXXX)
router.get('/output-vouchers', async (_req: Request, res: Response) => {
  try {
    const vouchers = await prisma.productionOutputVoucher.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const parsed = vouchers.map(v => {
      let serials: string[] = [];
      try {
        serials = JSON.parse(v.serialNumbers || '[]');
      } catch (e) {
        serials = v.serialNumbers ? [v.serialNumbers] : [];
      }
      return { ...v, serials };
    });

    return res.json({ vouchers: parsed });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Create Output to Production Voucher (OP/2627/XXXX)
router.post('/output-vouchers', async (req: Request, res: Response) => {
  try {
    const {
      projectNumber,
      workOrderId,
      partyName = 'PRODUCTION SHOP FLOOR',
      type = 'SELF',
      equipmentName,
      partNumber,
      quantity = 1,
      serialNumbers = [],
      qcStatus = 'PASSED',
      transferredCost = 0,
      destinationBay = 'Wagholi Finished Goods & PDI Yard (Bay 3)',
      remarks,
      inspectedBy = 'Yogesh Patil (QA Lead)',
      supervisor = 'Rajesh Patil (Shop Floor Lead)'
    } = req.body;

    if (!projectNumber) {
      return res.status(400).json({ error: 'Project Number is required for Production Output receipt.' });
    }

    if (!equipmentName) {
      return res.status(400).json({ error: 'Equipment Name / Model is required.' });
    }

    // Auto-generate Sequential OP Voucher Number: OP/2627/0053, OP/2627/0054...
    const finYear = getFinYearCode();
    const count = await prisma.productionOutputVoucher.count();
    const baseSeq = 52 + count; // starts at 0053 if count = 1
    const voucherNumber = `OP/${finYear}/${String(baseSeq).padStart(4, '0')}`;

    // Ensure serial numbers exist
    let assignedSerials: string[] = Array.isArray(serialNumbers) && serialNumbers.length > 0 
      ? serialNumbers 
      : [];

    if (assignedSerials.length === 0) {
      const year = new Date().getFullYear();
      const codeClean = (partNumber || 'MHE').replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
      for (let i = 0; i < Number(quantity); i++) {
        const rand = Math.floor(1000 + Math.random() * 9000);
        assignedSerials.push(`AG-${codeClean}-${year}-${rand}`);
      }
    }

    // Determine product to link with serial numbers
    let linkedProduct = await prisma.productMaster.findFirst({
      where: partNumber ? { itemCode: partNumber } : undefined
    });
    if (!linkedProduct) {
      linkedProduct = await prisma.productMaster.findFirst();
    }

    // Register each serial number in MachineSerialNumber if productId linked
    if (linkedProduct) {
      for (const sn of assignedSerials) {
        try {
          const existing = await prisma.machineSerialNumber.findUnique({
            where: { serialNumber: sn }
          });
          if (!existing) {
            await prisma.machineSerialNumber.create({
              data: {
                serialNumber: sn,
                productId: linkedProduct.id,
                workOrderId: workOrderId || undefined,
                status: 'READY_FOR_PDI'
              }
            });
          }
        } catch (e) {}
      }
    }

    // Update ProjectMaster status to READY
    try {
      await prisma.projectMaster.update({
        where: { projectNumber },
        data: {
          status: 'READY',
          generalRemarks: `Completed & transferred to FG on ${new Date().toLocaleDateString()} under ${voucherNumber}`
        }
      });
    } catch (e) {}

    const created = await prisma.productionOutputVoucher.create({
      data: {
        voucherNumber,
        date: new Date(),
        projectNumber,
        workOrderId: workOrderId || undefined,
        partyName,
        type,
        equipmentName,
        partNumber: partNumber || undefined,
        quantity: Number(quantity),
        serialNumbers: JSON.stringify(assignedSerials),
        qcStatus,
        transferredCost: Number(transferredCost),
        destinationBay,
        remarks: remarks || `Finished equipment receipt for ${equipmentName} (${projectNumber})`,
        inspectedBy,
        supervisor,
        status: 'RECEIVED'
      }
    });

    return res.status(201).json({
      success: true,
      voucher: {
        ...created,
        serials: assignedSerials
      },
      message: `Production Output Receipt ${voucherNumber} confirmed! Serial ${assignedSerials.join(', ')} registered in Finished Stock.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Production Input Voucher (with mandatory audit reason)
router.delete('/input-vouchers/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { 
      reason = 'Test entry created during development, need to delete',
      deletedByName = 'Shop Floor Lead',
      deletedByRole = 'PRODUCTION',
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP'
    } = req.body;

    const voucher = await prisma.productionInputVoucher.findUnique({ where: { id } });
    if (!voucher) {
      return res.status(404).json({ error: 'Production Input Voucher not found' });
    }

    // Log deletion into Audit Register
    await AuditService.logDeletion({
      entityType: 'PRODUCTION_INPUT_VOUCHER',
      entityId: id,
      entityNumber: voucher.voucherNumber,
      partyName: voucher.projectNumber,
      amount: voucher.netAmount,
      reasonCategory,
      reasonText: reason,
      deletedByName,
      deletedByRole,
      details: voucher
    });

    await prisma.productionInputVoucher.delete({ where: { id } });

    return res.json({
      success: true,
      message: `Production Input Voucher ${voucher.voucherNumber} deleted successfully. Audit trail recorded.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Production Output Voucher (with mandatory audit reason)
router.delete('/output-vouchers/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { 
      reason = 'Test entry created during development, need to delete',
      deletedByName = 'QA Lead',
      deletedByRole = 'PRODUCTION',
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP'
    } = req.body;

    const voucher = await prisma.productionOutputVoucher.findUnique({ where: { id } });
    if (!voucher) {
      return res.status(404).json({ error: 'Production Output Voucher not found' });
    }

    // Log deletion into Audit Register
    await AuditService.logDeletion({
      entityType: 'PRODUCTION_OUTPUT_VOUCHER',
      entityId: id,
      entityNumber: voucher.voucherNumber,
      partyName: voucher.equipmentName,
      amount: voucher.transferredCost,
      reasonCategory,
      reasonText: reason,
      deletedByName,
      deletedByRole,
      details: voucher
    });

    await prisma.productionOutputVoucher.delete({ where: { id } });

    return res.json({
      success: true,
      message: `Production Output Voucher ${voucher.voucherNumber} deleted successfully. Audit trail recorded.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /work-orders/:id
router.put('/work-orders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, currentStage, startDate, targetDate, supervisor, quantity, notes } = req.body;
    const existing = await prisma.workOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Work Order not found' });

    const updated = await prisma.workOrder.update({
      where: { id },
      data: {
        status: status || existing.status,
        currentStage: currentStage || existing.currentStage,
        startDate: startDate ? new Date(startDate) : existing.startDate,
        targetDate: targetDate ? new Date(targetDate) : existing.targetDate,
        supervisor: supervisor !== undefined ? supervisor : existing.supervisor,
        quantity: quantity !== undefined ? Number(quantity) : existing.quantity,
        notes: notes !== undefined ? notes : existing.notes
      }
    });
    return res.json({ success: true, workOrder: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /work-orders/:id
router.delete('/work-orders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Production Manager' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const wo = await prisma.workOrder.findUnique({ where: { id } });
    if (!wo) return res.status(404).json({ error: 'Work Order not found' });

    await AuditService.logDeletion({
      entityType: 'WORK_ORDER',
      entityId: id,
      entityNumber: wo.workOrderNumber,
      partyName: wo.customerName || 'Standard Production',
      amount: 0,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'PRODUCTION',
      details: wo
    });

    await prisma.workOrder.delete({ where: { id } });
    return res.json({ success: true, message: `Work Order ${wo.workOrderNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
