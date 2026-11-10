import { prisma, applySafeSqliteSchemaPatches } from '../db';
import crypto from 'crypto';

export class FicoService {
  /**
   * Initialize and verify all enterprise FICO tables, seed data, and accounts
   */
  public static async ensureFicoInitialized(): Promise<void> {
    try {
      await applySafeSqliteSchemaPatches().catch(() => {});

      // 1. Check and seed comprehensive Chart of Accounts
      const accountCount = await prisma.chartOfAccounts.count().catch(() => 0);
      if (accountCount < 15) {
        console.log('🏛️ Initializing comprehensive Enterprise Chart of Accounts (COA)...');
        const masterAccounts = [
          // Assets
          { accountCode: 'ACC-1001', accountName: 'Cash-in-Hand (Wagholi Petty Cash Safe)', groupType: 'ASSETS', openingBalance: 45000, currentBalance: 45000 },
          { accountCode: 'ACC-1002', accountName: 'HDFC Bank - Current Account (502000348821)', groupType: 'ASSETS', openingBalance: 1250000, currentBalance: 1845000 },
          { accountCode: 'ACC-1003', accountName: 'Wagholi Central Store Inventory (Raw Steel & Spares)', groupType: 'ASSETS', openingBalance: 2450000, currentBalance: 2850000 },
          { accountCode: 'ACC-1004', accountName: 'Sundry Debtors (Customer Receivables)', groupType: 'ASSETS', openingBalance: 1850000, currentBalance: 1420000 },
          { accountCode: 'ACC-1005', accountName: 'Fixed Assets - Plant & Heavy Machinery', groupType: 'ASSETS', openingBalance: 1930000, currentBalance: 1640500 },
          { accountCode: 'ACC-1006', accountName: 'Fixed Assets - Computers & IT Hardware', groupType: 'ASSETS', openingBalance: 510000, currentBalance: 306000 },
          { accountCode: 'ACC-1007', accountName: 'Fixed Assets - Furniture & Factory Fixtures', groupType: 'ASSETS', openingBalance: 240000, currentBalance: 216000 },
          { accountCode: 'ACC-1008', accountName: 'Fixed Assets - Delivery & Pickup Vehicles', groupType: 'ASSETS', openingBalance: 780000, currentBalance: 663000 },
          
          // Liabilities & Payables
          { accountCode: 'ACC-2001', accountName: 'Sundry Creditors (Raw Material Suppliers - Steel & Hyd)', groupType: 'LIABILITIES', openingBalance: 850000, currentBalance: 620000 },
          { accountCode: 'ACC-2002', accountName: 'Sundry Creditors (MSME Vendors - 45-Day Priority)', groupType: 'LIABILITIES', openingBalance: 280000, currentBalance: 195000 },
          { accountCode: 'ACC-2003', accountName: 'CGST Output Liability (9%)', groupType: 'DUTIES_TAXES', openingBalance: 0, currentBalance: 114660 },
          { accountCode: 'ACC-2004', accountName: 'SGST Output Liability (9%)', groupType: 'DUTIES_TAXES', openingBalance: 0, currentBalance: 114660 },
          { accountCode: 'ACC-2005', accountName: 'IGST Output Liability (18%)', groupType: 'DUTIES_TAXES', openingBalance: 0, currentBalance: 81000 },
          { accountCode: 'ACC-2006', accountName: 'TDS Payable under Sec 194C (Contractor Work)', groupType: 'DUTIES_TAXES', openingBalance: 0, currentBalance: 18500 },
          { accountCode: 'ACC-2007', accountName: 'TDS Payable under Sec 194J (Professional & Technical Fees)', groupType: 'DUTIES_TAXES', openingBalance: 0, currentBalance: 12000 },
          { accountCode: 'ACC-2008', accountName: 'Accrued Factory Electricity & Power Payable', groupType: 'LIABILITIES', openingBalance: 0, currentBalance: 42500 },
          { accountCode: 'ACC-2009', accountName: 'Accrued Salaries & PF/ESI Payables', groupType: 'LIABILITIES', openingBalance: 0, currentBalance: 180000 },

          // Direct Expenses
          { accountCode: 'ACC-3001', accountName: 'Direct Expense - Factory Electricity & Heavy Power (MSEDCL)', groupType: 'DIRECT_EXPENSE', openingBalance: 240000, currentBalance: 282500 },
          { accountCode: 'ACC-3002', accountName: 'Direct Expense - Consumable Stores & Spares (Welding Rods/PU Wheels)', groupType: 'DIRECT_EXPENSE', openingBalance: 180000, currentBalance: 225000 },
          { accountCode: 'ACC-3003', accountName: 'Direct Expense - Inward Freight & Heavy Steel Cartage', groupType: 'DIRECT_EXPENSE', openingBalance: 95000, currentBalance: 128000 },
          { accountCode: 'ACC-3004', accountName: 'Direct Expense - Direct Shop Floor Assembly Labour Wages', groupType: 'DIRECT_EXPENSE', openingBalance: 420000, currentBalance: 560000 },

          // Indirect Expenses
          { accountCode: 'ACC-4001', accountName: 'Indirect Expense - Office Rent & Factory Lease', groupType: 'INDIRECT_EXPENSE', openingBalance: 180000, currentBalance: 240000 },
          { accountCode: 'ACC-4002', accountName: 'Indirect Expense - Office Electricity, Utilities & Broadband', groupType: 'INDIRECT_EXPENSE', openingBalance: 35000, currentBalance: 48000 },
          { accountCode: 'ACC-4003', accountName: 'Indirect Expense - Outward Distribution Freight (Client Delivery)', groupType: 'INDIRECT_EXPENSE', openingBalance: 110000, currentBalance: 155000 },
          { accountCode: 'ACC-4004', accountName: 'Indirect Expense - Depreciation on Capital Assets (P&L)', groupType: 'INDIRECT_EXPENSE', openingBalance: 85000, currentBalance: 128500 },
          { accountCode: 'ACC-4005', accountName: 'Indirect Expense - Computer Software Licences, ERP & AMC', groupType: 'INDIRECT_EXPENSE', openingBalance: 45000, currentBalance: 62000 },
          { accountCode: 'ACC-4006', accountName: 'Indirect Expense - Administrative Staff Salaries & Welfare', groupType: 'INDIRECT_EXPENSE', openingBalance: 380000, currentBalance: 495000 },
          { accountCode: 'ACC-4007', accountName: 'Indirect Expense - Rates, Municipal Taxes & Compliance', groupType: 'INDIRECT_EXPENSE', openingBalance: 25000, currentBalance: 32000 },

          // Incomes
          { accountCode: 'ACC-5001', accountName: 'Direct Income - Invoiced Machinery Sales Revenue', groupType: 'DIRECT_INCOME', openingBalance: 3850000, currentBalance: 5124400 },
          { accountCode: 'ACC-5002', accountName: 'Indirect Income - Factory Metal Scrap & Off-cut Sales', groupType: 'INDIRECT_INCOME', openingBalance: 65000, currentBalance: 83400 },
          { accountCode: 'ACC-5003', accountName: 'Indirect Income - Bank FD Interest & Delayed Payment Charges', groupType: 'INDIRECT_INCOME', openingBalance: 22000, currentBalance: 31500 }
        ];

        for (const acc of masterAccounts) {
          try {
            const exists = await prisma.chartOfAccounts.findUnique({ where: { accountCode: acc.accountCode } });
            if (!exists) {
              await prisma.chartOfAccounts.create({ data: acc });
            }
          } catch (e) {}
        }
      }

      // 2. Check and seed Fixed Asset Master
      const assetCount = await prisma.$queryRawUnsafe<any[]>('SELECT count(*) as count FROM "FixedAssetMaster";');
      const numAssets = Number(assetCount[0]?.count || 0);

      if (numAssets < 5) {
        console.log('🏭 Seeding Enterprise Fixed Asset Registry & Depreciation Profiles...');
        const initialAssets = [
          {
            id: 'ast-001',
            assetCode: 'AST-IT-001',
            name: 'Dell Precision 5820 Engineering 3D CAD Workstation',
            category: 'COMPUTERS_IT',
            purchaseDate: '2025-04-15 00:00:00',
            purchaseCost: 185000,
            accumulatedDepreciation: 74000,
            currentBookValue: 111000,
            depreciationMethod: 'WDV',
            rateCompaniesAct: 33.33,
            rateIncomeTax: 40.0,
            location: 'Wagholi Plant - Design & Automation Cell',
            assignedTo: 'Design Personal (CAD Team)',
            status: 'ACTIVE',
            invoiceRef: 'DELL/INV/2025/9981',
            notes: 'High-performance Xeon Workstation for Goods Lift 3D Modeling'
          },
          {
            id: 'ast-002',
            assetCode: 'AST-IT-002',
            name: 'HP ProBook 450 G10 Enterprise Laptops (Pool of 4)',
            category: 'COMPUTERS_IT',
            purchaseDate: '2025-08-20 00:00:00',
            purchaseCost: 325000,
            accumulatedDepreciation: 130000,
            currentBookValue: 195000,
            depreciationMethod: 'WDV',
            rateCompaniesAct: 33.33,
            rateIncomeTax: 40.0,
            location: 'Sales Operations & Field QA',
            assignedTo: 'Sales Engineers & Quality Inspector',
            status: 'ACTIVE',
            invoiceRef: 'HP/2526/4412',
            notes: 'Deployed for site inspection and ERP field access'
          },
          {
            id: 'ast-003',
            assetCode: 'AST-MCH-001',
            name: 'CNC High-Definition Plasma Cutting Bed 3000x1500mm',
            category: 'PLANT_MACHINERY',
            purchaseDate: '2024-03-10 00:00:00',
            purchaseCost: 1450000,
            accumulatedDepreciation: 217500,
            currentBookValue: 1232500,
            depreciationMethod: 'WDV',
            rateCompaniesAct: 15.0,
            rateIncomeTax: 15.0,
            location: 'Wagholi Heavy Fabrication Bay 1',
            assignedTo: 'Production Personal (CNC Operator)',
            status: 'ACTIVE',
            invoiceRef: 'MCH/PUN/2324/08',
            notes: 'Cuts up to 32mm MS plates for Goods Lift masts and structural beams'
          },
          {
            id: 'ast-004',
            assetCode: 'AST-MCH-002',
            name: 'Kemppi FastMig 400A Heavy Duty MIG Welding Stations (3 Units)',
            category: 'PLANT_MACHINERY',
            purchaseDate: '2024-09-05 00:00:00',
            purchaseCost: 480000,
            accumulatedDepreciation: 72000,
            currentBookValue: 408000,
            depreciationMethod: 'WDV',
            rateCompaniesAct: 15.0,
            rateIncomeTax: 15.0,
            location: 'Wagholi Welding Bay 2',
            assignedTo: 'Structural Welding Lead',
            status: 'ACTIVE',
            invoiceRef: 'KEM/INV/2425/110',
            notes: 'Equipped with pulse-MIG technology for high-strength jointing'
          },
          {
            id: 'ast-005',
            assetCode: 'AST-FRN-001',
            name: 'Executive Boardroom Table, Ergonomic Mesh Chairs & Acoustic Partitions',
            category: 'FURNITURE_FIXTURES',
            purchaseDate: '2025-01-12 00:00:00',
            purchaseCost: 240000,
            accumulatedDepreciation: 24000,
            currentBookValue: 216000,
            depreciationMethod: 'WDV',
            rateCompaniesAct: 10.0,
            rateIncomeTax: 10.0,
            location: 'Corporate Conference & Sales Meeting Room',
            assignedTo: 'Administration Office',
            status: 'ACTIVE',
            invoiceRef: 'FEATHER/25/091',
            notes: 'High-durability commercial office furniture'
          },
          {
            id: 'ast-006',
            assetCode: 'AST-VEH-001',
            name: 'Mahindra Bolero Maxi Truck Plus (Factory Feeder Vehicle)',
            category: 'VEHICLES',
            purchaseDate: '2024-11-18 00:00:00',
            purchaseCost: 780000,
            accumulatedDepreciation: 117000,
            currentBookValue: 663000,
            depreciationMethod: 'WDV',
            rateCompaniesAct: 15.0,
            rateIncomeTax: 15.0,
            location: 'Wagholi Transport Fleet Yard',
            assignedTo: 'Dispatch & Logistics Driver (Maruti Jadhav)',
            status: 'ACTIVE',
            invoiceRef: 'MAH/IND/24/7741',
            notes: 'Reg No: MH-12-RN-5842. Used for urgent spare deliveries and job work transport'
          }
        ];

        for (const ast of initialAssets) {
          await prisma.$executeRawUnsafe(
            `INSERT OR IGNORE INTO "FixedAssetMaster" (
              "id", "assetCode", "name", "category", "purchaseDate", "purchaseCost", 
              "accumulatedDepreciation", "currentBookValue", "depreciationMethod", 
              "rateCompaniesAct", "rateIncomeTax", "location", "assignedTo", "status", "invoiceRef", "notes", "createdAt", "updatedAt"
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'));`,
            ast.id, ast.assetCode, ast.name, ast.category, ast.purchaseDate, ast.purchaseCost,
            ast.accumulatedDepreciation, ast.currentBookValue, ast.depreciationMethod,
            ast.rateCompaniesAct, ast.rateIncomeTax, ast.location, ast.assignedTo, ast.status, ast.invoiceRef, ast.notes
          );
        }
      }

      // 3. Check and seed Bank Reconciliation Statement (BRS) entries
      const brsCount = await prisma.$queryRawUnsafe<any[]>('SELECT count(*) as count FROM "BankStatementEntry";');
      const numBrs = Number(brsCount[0]?.count || 0);

      if (numBrs < 5) {
        console.log('🏦 Seeding Bank Statement Reconciliation (BRS) Entries...');
        const initialBankStatements = [
          {
            id: 'brs-001',
            transactionDate: '2026-11-10 10:45:00',
            valueDate: '2026-11-10 10:45:00',
            description: 'CMS INWARD RTGS CR - ASIAN PAINTS LTD - GOODS LIFT ADVANCE',
            referenceNo: 'HDFCR520261110001',
            debitAmount: 0,
            creditAmount: 531000,
            balance: 2154000,
            reconciliationStatus: 'MATCHED',
            matchedVoucherNo: 'VCH-REC-2026-002',
            bankName: 'HDFC Bank - Current Account (A/c: 502000348821)'
          },
          {
            id: 'brs-002',
            transactionDate: '2026-11-10 11:30:00',
            valueDate: '2026-11-10 11:30:00',
            description: 'NEFT OUTWARD DR - JINDAL STEEL & POWER LTD - RAW STEEL PLATES',
            referenceNo: 'N111026002145',
            debitAmount: 182000,
            creditAmount: 0,
            balance: 1972000,
            reconciliationStatus: 'MATCHED',
            matchedVoucherNo: 'VCH-PAY-2026-001',
            bankName: 'HDFC Bank - Current Account (A/c: 502000348821)'
          },
          {
            id: 'brs-003',
            transactionDate: '2026-11-10 12:15:00',
            valueDate: '2026-11-10 12:15:00',
            description: 'IMPS INWARD CR - RADIANT ENTERPRISES - ADVANCE AGAINST SO',
            referenceNo: 'IMPS6111023456',
            debitAmount: 0,
            creditAmount: 318600,
            balance: 2290600,
            reconciliationStatus: 'MATCHED',
            matchedVoucherNo: 'VCH-REC-2026-003',
            bankName: 'HDFC Bank - Current Account (A/c: 502000348821)'
          },
          {
            id: 'brs-004',
            transactionDate: '2026-11-10 13:00:00',
            valueDate: '2026-11-10 13:00:00',
            description: 'AUTO-DEBIT NACH DR - MSEDCL INDUSTRIAL ELECTRICITY WAGHOLI SUBSTATION',
            referenceNo: 'MSEDCL-NOV-9941',
            debitAmount: 42500,
            creditAmount: 0,
            balance: 2248100,
            reconciliationStatus: 'UNRECONCILED',
            matchedVoucherNo: null,
            bankName: 'HDFC Bank - Current Account (A/c: 502000348821)'
          },
          {
            id: 'brs-005',
            transactionDate: '2026-11-10 14:00:00',
            valueDate: '2026-11-10 14:00:00',
            description: 'CONSOLIDATED BANK CHARGES & GST FOR OCTOBER 2026',
            referenceNo: 'CHG-OCT-2026',
            debitAmount: 1450,
            creditAmount: 0,
            balance: 2246650,
            reconciliationStatus: 'UNRECONCILED',
            matchedVoucherNo: null,
            bankName: 'HDFC Bank - Current Account (A/c: 502000348821)'
          },
          {
            id: 'brs-006',
            transactionDate: '2026-11-09 16:30:00',
            valueDate: '2026-11-09 16:30:00',
            description: 'CASH DEPOSIT WAGHOLI BRANCH - SCRAP METAL SWARF DISPOSAL RECOVERY',
            referenceNo: 'CD-WAG-0081',
            debitAmount: 0,
            creditAmount: 18400,
            balance: 1623000,
            reconciliationStatus: 'MATCHED',
            matchedVoucherNo: 'VCH-REC-2026-001',
            bankName: 'HDFC Bank - Current Account (A/c: 502000348821)'
          }
        ];

        for (const b of initialBankStatements) {
          await prisma.$executeRawUnsafe(
            `INSERT OR IGNORE INTO "BankStatementEntry" (
              "id", "transactionDate", "valueDate", "description", "referenceNo", 
              "debitAmount", "creditAmount", "balance", "reconciliationStatus", 
              "matchedVoucherNo", "bankName", "accountNumber", "createdAt"
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '502000348821', datetime('now'));`,
            b.id, b.transactionDate, b.valueDate, b.description, b.referenceNo,
            b.debitAmount, b.creditAmount, b.balance, b.reconciliationStatus,
            b.matchedVoucherNo, b.bankName
          );
        }
      }

      // 4. Check and seed Legacy ERP Migration records
      const migCount = await prisma.$queryRawUnsafe<any[]>('SELECT count(*) as count FROM "LegacyMigrationRecord";');
      const numMig = Number(migCount[0]?.count || 0);

      if (numMig < 4) {
        console.log('🔄 Seeding Legacy ERP Cut-over Continuity & Trial Balance Records...');
        const initialMigrations = [
          {
            id: 'mig-001',
            migrationType: 'TRIAL_BALANCE_OPENING',
            entityReference: 'CUT-OVER-TB-2026-10-31',
            partyName: 'Audited Opening Trial Balance (As of 31st Oct 2026)',
            debitAmount: 18540000,
            creditAmount: 18540000,
            asOfDate: '2026-10-31 23:59:59',
            status: 'MIGRATED',
            notesJson: JSON.stringify({ verifiedBalance: true, debitsMatchCredits: true, sourceSystem: 'Legacy Tally / Busy ERP' })
          },
          {
            id: 'mig-002',
            migrationType: 'OPEN_CUSTOMER_INVOICE',
            entityReference: 'OLD-INV-2026-089',
            partyName: 'Asian Paints Ltd (Dahej Industrial Estate)',
            debitAmount: 240000,
            creditAmount: 0,
            asOfDate: '2026-10-18 00:00:00',
            status: 'PENDING_CLEARANCE',
            notesJson: JSON.stringify({ pendingBalance: 240000, machineModel: 'Hydraulic Goods Lift', ageingDays: 23 })
          },
          {
            id: 'mig-003',
            migrationType: 'OPEN_VENDOR_BILL',
            entityReference: 'JINDAL/PUN/26/4102',
            partyName: 'Jindal Steel & Power Ltd',
            debitAmount: 0,
            creditAmount: 315000,
            asOfDate: '2026-10-25 00:00:00',
            status: 'PENDING_CLEARANCE',
            notesJson: JSON.stringify({ paymentDueWithinDays: 14, items: '12mm & 16mm IS 2062 Steel Plates' })
          },
          {
            id: 'mig-004',
            migrationType: 'OPEN_RGP',
            entityReference: 'OLD-RGP-2026-044',
            partyName: 'Hard Chrome Precision Works (Bhosari MIDC)',
            debitAmount: 0,
            creditAmount: 0,
            asOfDate: '2026-10-22 00:00:00',
            status: 'PENDING_CLEARANCE',
            notesJson: JSON.stringify({ items: '2x EN8 Hydraulic Cylinders 60x4200mm for hard-chrome plating', overdueDays: 19, alert: 'OVERDUE_FOR_RETURN' })
          }
        ];

        for (const m of initialMigrations) {
          await prisma.$executeRawUnsafe(
            `INSERT OR IGNORE INTO "LegacyMigrationRecord" (
              "id", "migrationType", "entityReference", "partyName", "debitAmount", 
              "creditAmount", "asOfDate", "status", "notesJson", "createdAt"
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'));`,
            m.id, m.migrationType, m.entityReference, m.partyName,
            m.debitAmount, m.creditAmount, m.asOfDate, m.status, m.notesJson
          );
        }
      }

      console.log('✅ Enterprise FICO tables, COA ledgers, Assets, BRS & Migration modules fully initialized.');
    } catch (err: any) {
      console.warn('FicoService init notice:', err.message);
    }
  }

  /**
   * Run Monthly Dual-Book Depreciation for all Active Capital Assets
   */
  public static async runMonthlyDepreciation(performedBy: string = 'Accounts Officer'): Promise<{ totalDepreciation: number; voucherNumber: string }> {
    await applySafeSqliteSchemaPatches().catch(() => {});

    const assets = await prisma.$queryRawUnsafe<any[]>('SELECT * FROM "FixedAssetMaster" WHERE "status" = \'ACTIVE\';');
    
    let totalMonthlyDepreciation = 0;
    const assetUpdates: { id: string; monthlyDep: number; newAccum: number; newBookValue: number }[] = [];

    for (const a of assets) {
      // Monthly WDV depreciation = (currentBookValue * (rate / 100)) / 12
      const annualRate = Number(a.rateCompaniesAct || 15.0);
      const monthlyDep = Math.round((Number(a.currentBookValue) * (annualRate / 100)) / 12);
      const newAccum = Math.round(Number(a.accumulatedDepreciation) + monthlyDep);
      const newBookValue = Math.max(1, Math.round(Number(a.purchaseCost) - newAccum));

      totalMonthlyDepreciation += monthlyDep;
      assetUpdates.push({ id: a.id, monthlyDep, newAccum, newBookValue });
    }

    // Update each asset
    for (const u of assetUpdates) {
      await prisma.$executeRawUnsafe(
        'UPDATE "FixedAssetMaster" SET "accumulatedDepreciation" = ?, "currentBookValue" = ?, "updatedAt" = datetime(\'now\') WHERE "id" = ?;',
        u.newAccum, u.newBookValue, u.id
      );
    }

    // Auto-Post Journal Voucher to General Ledger
    const vchCount = await prisma.financialVoucher.count({ where: { voucherType: 'JOURNAL' } });
    const voucherNumber = `VCH-JRN-${new Date().getFullYear()}-${String(vchCount + 1).padStart(3, '0')}`;

    await prisma.financialVoucher.create({
      data: {
        voucherNumber,
        voucherType: 'JOURNAL',
        entryDate: new Date(),
        debitAccount: 'Indirect Expense - Depreciation on Capital Assets (P&L)',
        creditAccount: 'Fixed Assets - Accumulated Depreciation Contra Account',
        amount: totalMonthlyDepreciation,
        referenceNumber: `DEP-RUN-${new Date().toLocaleString('en-US', { month: 'short' }).toUpperCase()}-${new Date().getFullYear()}`,
        narration: `Automated monthly dual-book depreciation run across ${assets.length} capital assets (Plant & Machinery, IT CAD Workstations, Vehicles, Office Furniture)`,
        createdBy: performedBy
      }
    });

    return { totalDepreciation: totalMonthlyDepreciation, voucherNumber };
  }
}

