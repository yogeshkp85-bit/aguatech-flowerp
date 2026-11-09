import { Router, Request, Response } from 'express';
import { prisma } from '../db';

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

    // Generate Sequential Project Number: PRJ-2026-001, PRJ-2026-002...
    const projectCount = await prisma.workOrder.count({
      where: { projectNumber: { not: null } }
    });
    const year = new Date().getFullYear();
    const projectNumber = `PRJ-${year}-${String(projectCount + 1).padStart(3, '0')}`;

    // Generate Work Order Number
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
        quantity: 1,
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

    // If reaching TESTING_QC or COMPLETED, generate a unique Machine Serial Number if not already done!
    if ((nextStage === 'TESTING_QC' || nextStage === 'COMPLETED') && workOrder.product) {
      const existingSerial = await prisma.machineSerialNumber.findFirst({
        where: { workOrderId: workOrder.id }
      });

      if (!existingSerial) {
        const serialCount = await prisma.machineSerialNumber.count();
        const prefix = workOrder.product.itemCode.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'MACH';
        const serialNumber = `AG-${prefix}-${new Date().getFullYear()}-${String(serialCount + 1).padStart(4, '0')}`;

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

export default router;
