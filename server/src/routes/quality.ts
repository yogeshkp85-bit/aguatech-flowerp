import { Router, Request, Response } from 'express';
import { prisma } from '../db';

const router = Router();

// GET all PDI Inspections
router.get('/inspections', async (_req: Request, res: Response) => {
  try {
    const inspections = await prisma.qualityInspection.findMany({
      orderBy: { inspectionDate: 'desc' },
      include: {
        machineSerial: {
          include: {
            product: true
          }
        }
      }
    });
    return res.json({ inspections });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET single PDI Certificate
router.get('/inspections/:id', async (req: Request, res: Response) => {
  try {
    const inspection = await prisma.qualityInspection.findUnique({
      where: { id: req.params.id },
      include: {
        machineSerial: {
          include: {
            product: true
          }
        }
      }
    });
    if (!inspection) return res.status(404).json({ error: 'Inspection Certificate not found' });
    return res.json({ inspection });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create formal PDI & Factory Test Certificate
router.post('/inspections', async (req: Request, res: Response) => {
  try {
    const {
      serialNumberId,
      inspectorName = 'Sunil Deshmukh (Lead QA Engineer)',
      ratedCapacityKg = 1500,
      proofTestLoadKg = 1875,
      testLoadPassed = true,
      hydraulicPressureBar = 165,
      pressureReliefPassed = true,
      liftingSpeedMps = 0.12,
      loweringSpeedMps = 0.15,
      emergencyStopPassed = true,
      limitSwitchPassed = true,
      paintThicknessMicron = 85,
      visualFinishPassed = true,
      batteryDischargeVolt = 24.2,
      chargerCutoffPassed = true,
      customerPdiCleared = true,
      customerWitnessName,
      remarks
    } = req.body;

    const count = await prisma.qualityInspection.count();
    const certificateNumber = `AG/TC/2026-27/${String(count + 1).padStart(3, '0')}`;

    const inspection = await prisma.qualityInspection.create({
      data: {
        certificateNumber,
        serialNumberId,
        inspectorName,
        ratedCapacityKg: Number(ratedCapacityKg),
        proofTestLoadKg: Number(proofTestLoadKg || ratedCapacityKg * 1.25),
        testLoadPassed: Boolean(testLoadPassed),
        hydraulicPressureBar: Number(hydraulicPressureBar),
        pressureReliefPassed: Boolean(pressureReliefPassed),
        liftingSpeedMps: Number(liftingSpeedMps),
        loweringSpeedMps: Number(loweringSpeedMps),
        emergencyStopPassed: Boolean(emergencyStopPassed),
        limitSwitchPassed: Boolean(limitSwitchPassed),
        paintThicknessMicron: Number(paintThicknessMicron),
        visualFinishPassed: Boolean(visualFinishPassed),
        batteryDischargeVolt: Number(batteryDischargeVolt),
        chargerCutoffPassed: Boolean(chargerCutoffPassed),
        overallStatus: 'PDI_PASSED',
        customerPdiCleared: Boolean(customerPdiCleared),
        customerWitnessName,
        remarks: remarks || 'Machinery meets IS 2062 & EN ISO industrial safety compliance. Certified fit for commercial dispatch.'
      },
      include: {
        machineSerial: {
          include: { product: true }
        }
      }
    });

    return res.status(201).json({ inspection });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
