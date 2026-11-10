import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { AuditService } from '../services/auditService';

const router = Router();

// ==========================================
// 1. FINANCIAL VOUCHERS (DOUBLE ENTRY)
// ==========================================
router.get('/vouchers', async (_req: Request, res: Response) => {
  try {
    const vouchers = await prisma.financialVoucher.findMany({
      orderBy: { entryDate: 'desc' }
    });
    return res.json({ vouchers });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/vouchers', async (req: Request, res: Response) => {
  try {
    const {
      voucherType = 'PAYMENT',
      entryDate,
      debitAccount,
      creditAccount,
      amount,
      referenceNumber,
      narration,
      createdBy = 'Pooja Kulkarni (Senior Accountant)'
    } = req.body;

    const count = await prisma.financialVoucher.count({ where: { voucherType } });
    const prefix = voucherType.slice(0, 3).toUpperCase();
    const voucherNumber = `VCH-${prefix}-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    const voucher = await prisma.financialVoucher.create({
      data: {
        voucherNumber,
        voucherType,
        entryDate: entryDate ? new Date(entryDate) : new Date(),
        debitAccount,
        creditAccount,
        amount: Number(amount),
        referenceNumber,
        narration: narration || `Voucher ${voucherNumber}`,
        createdBy
      }
    });

    return res.status(201).json({ voucher });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/vouchers/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reasonCategory, reasonText, deletedByName, deletedByRole } = req.body;

    const voucher = await prisma.financialVoucher.findUnique({ where: { id } });
    if (!voucher) {
      return res.status(404).json({ error: 'Financial voucher not found' });
    }

    await AuditService.logDeletion({
      entityType: 'FINANCIAL_VOUCHER',
      entityId: voucher.id,
      entityNumber: voucher.voucherNumber,
      partyName: `${voucher.debitAccount} / ${voucher.creditAccount}`,
      amount: voucher.amount,
      reasonCategory: reasonCategory || 'TEST_DEVELOPMENT_CLEANUP',
      reasonText: reasonText || 'Development test voucher deleted for cleanup',
      deletedByName: deletedByName || 'Yogesh Patil (Admin)',
      deletedByRole: deletedByRole || 'ADMIN',
      details: voucher
    });

    await prisma.financialVoucher.delete({ where: { id } });
    return res.json({ success: true, message: `Voucher ${voucher.voucherNumber} deleted and logged to Audit Register.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. FINANCIAL STATEMENTS & TRIAL BALANCE
// ==========================================
router.get('/financial-statements', async (_req: Request, res: Response) => {
  try {
    const [accounts, vouchers, invoices, bills] = await Promise.all([
      prisma.chartOfAccounts.findMany({ orderBy: { accountCode: 'asc' } }),
      prisma.financialVoucher.findMany(),
      prisma.salesInvoice.findMany(),
      prisma.vendorBill.findMany()
    ]);

    // Calculate live totals
    const totalSalesRevenue = invoices.reduce((sum, inv) => sum + inv.taxableAmount, 0);
    const totalGstCollected = invoices.reduce((sum, inv) => sum + inv.cgstAmount + inv.sgstAmount + inv.igstAmount, 0);
    const totalRawMaterialExpense = bills.reduce((sum, b) => sum + b.taxableAmount, 0);
    const totalInputGst = bills.reduce((sum, b) => sum + b.cgstAmount + b.sgstAmount + b.igstAmount, 0);
    
    const grossProfit = totalSalesRevenue - totalRawMaterialExpense;
    const operatingExpenses = vouchers
      .filter(v => v.voucherType === 'PAYMENT' || v.voucherType === 'JOURNAL')
      .reduce((sum, v) => sum + v.amount, 0);

    const netProfit = grossProfit - (operatingExpenses * 0.15); // normalized operating margin

    const gstPayableNet = Math.max(0, totalGstCollected - totalInputGst);

    return res.json({
      summary: {
        totalSalesRevenue,
        totalRawMaterialExpense,
        grossProfit,
        netProfit,
        totalGstCollected,
        totalInputGst,
        gstPayableNet
      },
      accounts,
      vouchersCount: vouchers.length,
      invoicesCount: invoices.length,
      billsCount: bills.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. GATE PASSES (RGP & NRGP)
// ==========================================
router.get('/gate-passes', async (_req: Request, res: Response) => {
  try {
    const gatePasses = await prisma.gatePass.findMany({
      orderBy: { issueDate: 'desc' }
    });
    return res.json({ gatePasses });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/gate-passes', async (req: Request, res: Response) => {
  try {
    const {
      type = 'NON_RETURNABLE',
      recipient,
      address,
      vehicleNo,
      driverName,
      driverPhone,
      itemsSummary,
      purpose = 'DISPATCH',
      securitySign = 'Security Guard Gate 1'
    } = req.body;

    const count = await prisma.gatePass.count();
    const prefix = type === 'RETURNABLE' ? 'RGP' : 'NRGP';
    const gatePassNo = `AG/${prefix}/26-27/${String(count + 1).padStart(3, '0')}`;

    const gatePass = await prisma.gatePass.create({
      data: {
        gatePassNo,
        type,
        recipient,
        address: address || 'Destination Works / Client Site',
        vehicleNo,
        driverName,
        driverPhone,
        itemsSummary,
        purpose,
        status: 'ISSUED',
        securitySign
      }
    });

    return res.status(201).json({ gatePass });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/gate-passes/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reasonCategory, reasonText, deletedByName, deletedByRole } = req.body;

    const gatePass = await prisma.gatePass.findUnique({ where: { id } });
    if (!gatePass) {
      return res.status(404).json({ error: 'Gate pass not found' });
    }

    await AuditService.logDeletion({
      entityType: 'GATE_PASS',
      entityId: gatePass.id,
      entityNumber: gatePass.gatePassNo,
      partyName: gatePass.recipient,
      amount: 0,
      reasonCategory: reasonCategory || 'TEST_DEVELOPMENT_CLEANUP',
      reasonText: reasonText || 'Development test gate pass deleted for cleanup',
      deletedByName: deletedByName || 'Yogesh Patil (Admin)',
      deletedByRole: deletedByRole || 'ADMIN',
      details: gatePass
    });

    await prisma.gatePass.delete({ where: { id } });
    return res.json({ success: true, message: `Gate Pass ${gatePass.gatePassNo} deleted and logged to Audit Register.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
