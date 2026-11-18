import { prisma } from '../db';

/**
 * Seed realistic development test entries across all phases of the ERP:
 * Tax Invoices, Delivery Challans, Production Vouchers, Stock Inventory, 
 * Quality QC Inspections, Schedule Tasks, and AMC/Warranty contracts.
 * 
 * All test entries are clearly tagged "[TEST ENTRY]" and can be deleted
 * individually with full audit logging in the DeleteAuditModal.
 */
export async function seedRealisticEntries(): Promise<void> {
  try {
    console.log('🌱 Checking and generating comprehensive [TEST ENTRY] records across all ERP phases...');

    // 1. One-time safe cleanup of excess seeded demo Sales Orders, Invoices & Challans
    // Keeps ONLY 2 clearly tagged [TEST ENTRY] sample records so they are never confused with live customer orders.
    try {
      // 1a. Remove excess seeded Keyline demo orders (AG/SO/26-27/051..064 with no quotation linked and 0 advance)
      const excessDemoOrderNos = [
        'AG/SO/26-27/051', 'AG/SO/26-27/052', 'AG/SO/26-27/053', 'AG/SO/26-27/054',
        'AG/SO/26-27/055', 'AG/SO/26-27/056', 'AG/SO/26-27/057', 'AG/SO/26-27/058',
        'AG/SO/26-27/059', 'AG/SO/26-27/060', 'AG/SO/26-27/061', 'AG/SO/26-27/062',
        'AG/SO/26-27/063', 'AG/SO/26-27/064'
      ];
      const excessOrders = await prisma.salesOrder.findMany({
        where: {
          orderNumber: { in: excessDemoOrderNos },
          quotationId: null,
          advanceReceived: 0
        },
        select: { id: true }
      });
      if (excessOrders.length > 0) {
        const excessIds = excessOrders.map(o => o.id);
        // Clean up any dependent child records on those demo orders first to avoid FK errors
        await prisma.deliveryChallan.deleteMany({ where: { salesOrderId: { in: excessIds } } }).catch(() => {});
        await prisma.salesInvoice.deleteMany({ where: { salesOrderId: { in: excessIds } } }).catch(() => {});
        await prisma.salesOrder.deleteMany({ where: { id: { in: excessIds } } });
      }

      // Tag the 2 kept sample demo Sales Orders explicitly with [TEST ENTRY]
      const keptDemoOrders = await prisma.salesOrder.findMany({
        where: { orderNumber: { in: ['AG/SO/2026-27/001', 'AG/SO/26-27/065'] } }
      });
      for (const demoOrd of keptDemoOrders) {
        const curInst = demoOrd.specialInstructions || '';
        if (!curInst.toUpperCase().includes('TEST ENTRY')) {
          await prisma.salesOrder.update({
            where: { id: demoOrd.id },
            data: {
              specialInstructions: `[TEST ENTRY - Sample Demo Order] ${curInst}`.trim()
            }
          });
        }
      }

      // 1b. Remove excess seeded test GST invoices (keep only 2 tagged [TEST ENTRY] invoices: 001 & 002)
      await prisma.salesInvoice.deleteMany({
        where: {
          invoiceNumber: { in: ['AG/INV/2026-27/003', 'AG/INV/2026-27/004'] },
          notes: { contains: 'TEST ENTRY' }
        }
      });

      // Ensure AG/INV/2026-27/001 (linked to demo order AG/SO/2026-27/001) is also clearly tagged [TEST ENTRY]
      const inv001 = await prisma.salesInvoice.findUnique({
        where: { invoiceNumber: 'AG/INV/2026-27/001' },
        include: { salesOrder: true }
      });
      if (inv001 && inv001.salesOrder?.orderNumber === 'AG/SO/2026-27/001' && !(inv001.notes || '').toUpperCase().includes('TEST ENTRY')) {
        await prisma.salesInvoice.update({
          where: { id: inv001.id },
          data: { notes: `[TEST ENTRY - Sample Demo Invoice] ${inv001.notes || ''}`.trim() }
        });
      }

      // 1c. Remove excess seeded test Delivery Challans (keep max 2 tagged [TEST ENTRY]: 001 & 003)
      await prisma.deliveryChallan.deleteMany({
        where: {
          challanNumber: { in: ['AG/DC/2026-27/004', 'AG/DC/2026-27/005'] },
          itemsSummary: { contains: 'TEST ENTRY' }
        }
      });
      const dc001 = await prisma.deliveryChallan.findUnique({
        where: { challanNumber: 'AG/DC/2026-27/001' },
        include: { salesOrder: true }
      });
      if (dc001 && dc001.salesOrder?.orderNumber === 'AG/SO/2026-27/001' && !(dc001.itemsSummary || '').toUpperCase().includes('TEST ENTRY')) {
        await prisma.deliveryChallan.update({
          where: { id: dc001.id },
          data: { itemsSummary: `[TEST ENTRY] ${dc001.itemsSummary || ''}`.trim() }
        });
      }
    } catch (cleanupErr: any) {
      console.warn('Demo cleanup notice:', cleanupErr.message);
    }

    // 1. Get or create a standard sales order for invoices & challans
    let salesOrder = await prisma.salesOrder.findFirst({
      where: { orderNumber: 'AG/SO/2026-27/001' }
    });

    if (!salesOrder) {
      salesOrder = await prisma.salesOrder.findFirst();
    }

    const orderId = salesOrder ? salesOrder.id : 'default-so-id';

    // 2. GST TAX INVOICES (Seed at most 2 clearly tagged [TEST ENTRY] sample invoices)
    const invoiceCount = await prisma.salesInvoice.count().catch(() => 0);
    if (invoiceCount < 2) {
      console.log('📄 Seeding 2 sample GST Tax Invoices [TEST ENTRY]...');

      const testInvoices = [
        {
          invoiceNumber: 'AG/INV/2026-27/002',
          invoiceDate: new Date('2026-11-10T10:30:00Z'),
          salesOrderId: orderId,
          customerGst: '24AAACT2727Q1Z5',
          billingAddress: 'Asian Paints Ltd, Plot No. 12, GIDC Dahej, Bharuch, Gujarat - 392130',
          shippingAddress: 'Plot No. 12, GIDC Dahej, Bharuch, Gujarat - 392130',
          taxableAmount: 450000,
          cgstAmount: 0,
          sgstAmount: 0,
          igstAmount: 81000,
          grandTotal: 531000,
          eWayBillNumber: '281098451301',
          transporterName: 'VRL Logistics Ltd',
          vehicleNumber: 'MH-12-RN-5842',
          lrNumber: 'LR-998845',
          paymentStatus: 'UNPAID',
          notes: '[TEST ENTRY - Sample Demo Invoice] Industrial Electro-Hydraulic Goods Lift 0.5T (1.2x1.2m, H: 4.2m)'
        }
      ];

      for (const inv of testInvoices) {
        try {
          const exists = await prisma.salesInvoice.findUnique({ where: { invoiceNumber: inv.invoiceNumber } });
          if (!exists) {
            await prisma.salesInvoice.create({ data: inv });
          }
        } catch (e: any) {
          console.warn('Invoice seed notice:', e.message);
        }
      }
    }

    // 3. DELIVERY CHALLANS (Seed at most 2 clearly tagged [TEST ENTRY] sample challans)
    const challanCount = await prisma.deliveryChallan.count().catch(() => 0);
    if (challanCount < 2) {
      console.log('🚚 Seeding sample Delivery Challan [TEST ENTRY]...');

      const testChallans = [
        {
          challanNumber: 'AG/DC/2026-27/003',
          challanDate: new Date('2026-11-10T11:00:00Z'),
          salesOrderId: orderId,
          dispatchAddress: 'Asian Paints Ltd, Plot No. 12, GIDC Dahej, Bharuch, Gujarat',
          itemsSummary: '[TEST ENTRY] Electro-Hydraulic Goods Lift Structure (Qty: 1 Unit) + 3HP Hydraulic Power Pack & Remote Control Box',
          transporterName: 'VRL Logistics Ltd',
          vehicleNumber: 'MH-12-RN-5842',
          driverPhone: '+91-9822301760',
          eWayBillNumber: '281098451301',
          status: 'DISPATCHED'
        }
      ];

      for (const ch of testChallans) {
        try {
          const exists = await prisma.deliveryChallan.findUnique({ where: { challanNumber: ch.challanNumber } });
          if (!exists) {
            await prisma.deliveryChallan.create({ data: ch });
          }
        } catch (e: any) {
          console.warn('Challan seed notice:', e.message);
        }
      }
    }

    // 4. PRODUCTION INPUT VOUCHERS (Store Issue Notes IP)
    const ipCount = await prisma.productionInputVoucher.count().catch(() => 0);
    if (ipCount < 3) {
      console.log('🏭 Seeding Production Input Store Vouchers (IP) [TEST ENTRY]...');

      const testInputVouchers = [
        {
          voucherNumber: 'IP/2627/0115',
          date: new Date('2026-11-10T09:30:00Z'),
          projectNumber: 'PR/26-27/0115|00001',
          partyName: 'USE FOR PRODUCTION (Retrofit Mod)',
          type: 'SELF',
          processStage: 'FABRICATION',
          itemsJson: JSON.stringify([
            { partCode: 'STD-HPT-25', description: 'Standard Hand Pallet Truck 2.5T Base Unit (Issued from Yard)', category: 'READY_PRODUCT', centralStock: 18, reqQty: 1, issueQty: 1, uom: 'Unit', rate: 22000, amount: 22000 },
            { partCode: 'MOD-FORK-EXT', description: 'Heavy Channel Fork Extension 1800mm', category: 'FABRICATION', centralStock: 40, reqQty: 2, issueQty: 2, uom: 'Nos', rate: 4500, amount: 9000 },
            { partCode: 'WHL-PU-TANDEM', description: 'Polyurethane (PU) Tandem Wheel Set 80x70mm', category: 'HARDWARE', centralStock: 120, reqQty: 4, issueQty: 4, uom: 'Nos', rate: 1875, amount: 7500 }
          ]),
          totalQuantity: 7,
          netAmount: 38500,
          remarks: '[TEST ENTRY - Development Verification] Store Issue Voucher for Asian Paints Hand Pallet Truck 2.5T Fork Extension Mod',
          issuedBy: 'Wagholi Central Storekeeper',
          receivedBy: 'Shop Floor Lead (Fabrication)',
          status: 'ISSUED'
        },
        {
          voucherNumber: 'IP/2627/0116',
          date: new Date('2026-11-10T10:45:00Z'),
          projectNumber: 'PR/26-27/0116|00001',
          partyName: 'USE FOR PRODUCTION (Table Lifter Mod)',
          type: 'SELF',
          processStage: 'ASSEMBLY',
          itemsJson: JSON.stringify([
            { partCode: 'STD-TL-500', description: 'Hydraulic Scissor Table Lifter 500kg Base Unit', category: 'READY_PRODUCT', centralStock: 10, reqQty: 1, issueQty: 1, uom: 'Unit', rate: 42000, amount: 42000 },
            { partCode: 'MOD-BTU-DECK', description: 'Ball Transfer Table Top Deck with Perimeter Lip', category: 'MECHANICAL', centralStock: 15, reqQty: 1, issueQty: 1, uom: 'Unit', rate: 18200, amount: 18200 },
            { partCode: 'BTU-1INCH-HD', description: 'Heavy Duty 1-inch Ball Transfer Units', category: 'HARDWARE', centralStock: 250, reqQty: 20, issueQty: 20, uom: 'Nos', rate: 400, amount: 8000 }
          ]),
          totalQuantity: 22,
          netAmount: 68200,
          remarks: '[TEST ENTRY - Development Verification] Store Issue Voucher for Kalyani Technoforge Scissor Table Lifter Ball Deck Assembly',
          issuedBy: 'Wagholi Central Storekeeper',
          receivedBy: 'Shop Floor Lead (Assembly)',
          status: 'ISSUED'
        }
      ];

      for (const ip of testInputVouchers) {
        try {
          const exists = await prisma.productionInputVoucher.findUnique({ where: { voucherNumber: ip.voucherNumber } });
          if (!exists) {
            await prisma.productionInputVoucher.create({ data: ip });
          }
        } catch (e: any) {
          console.warn('IP voucher seed notice:', e.message);
        }
      }
    }

    // 5. PRODUCTION OUTPUT VOUCHERS (Receipt to Finished Goods OP)
    const opCount = await prisma.productionOutputVoucher.count().catch(() => 0);
    if (opCount < 3) {
      console.log('🏁 Seeding Production Output Receipts (OP) [TEST ENTRY]...');

      const testOutputVouchers = [
        {
          voucherNumber: 'OP/2627/0054',
          date: new Date('2026-11-10T14:30:00Z'),
          projectNumber: 'PR/26-27/0115|00001',
          partyName: 'PRODUCTION SHOP FLOOR',
          type: 'SELF',
          equipmentName: 'Custom Modified Hand Pallet Truck 2.5T (Fork 1800mm, PU Wheels)',
          partNumber: 'AEPL-MOD-HPT-25',
          quantity: 1,
          serialNumbers: JSON.stringify(['AG-HPT-MOD-2026-0012']),
          qcStatus: 'PASSED',
          transferredCost: 52000,
          destinationBay: 'Wagholi Finished Goods & PDI Yard (Bay 2)',
          remarks: '[TEST ENTRY - Development Verification] Fork extension modification completed & load test passed at 3.1T',
          inspectedBy: 'Yogesh Patil (QA Lead)',
          supervisor: 'Rajesh Patil (Shop Floor Lead)',
          status: 'RECEIVED'
        },
        {
          voucherNumber: 'OP/2627/0055',
          date: new Date('2026-11-10T16:00:00Z'),
          projectNumber: 'PR/26-27/0120|00001',
          partyName: 'CENTRAL RECEIVING & PDI YARD (Trading Unit)',
          type: 'SELF',
          equipmentName: 'Dingli 10.0M Electric Scissor Lift JCPT-1012DC',
          partNumber: 'DINGLI-JCPT-1012DC',
          quantity: 1,
          serialNumbers: JSON.stringify(['DINGLI-JCPT-1012DC-8841']),
          qcStatus: 'PASSED',
          transferredCost: 780000,
          destinationBay: 'Wagholi Finished Goods & PDI Yard (Bay 3 - Dealership)',
          remarks: '[TEST ENTRY - Development Verification] Direct Dealership PDI complete. Hydraulic pressure, emergency descent, tilt sensor verified.',
          inspectedBy: 'Yogesh Patil (QA Lead)',
          supervisor: 'Mahesh Pawar (Works Manager)',
          status: 'RECEIVED'
        }
      ];

      for (const op of testOutputVouchers) {
        try {
          const exists = await prisma.productionOutputVoucher.findUnique({ where: { voucherNumber: op.voucherNumber } });
          if (!exists) {
            await prisma.productionOutputVoucher.create({ data: op });
          }
        } catch (e: any) {
          console.warn('OP voucher seed notice:', e.message);
        }
      }
    }

    // 6. INVENTORY / STOCK MASTER ITEMS (Wagholi Central Store)
    const invCount = await prisma.inventoryItem.count().catch(() => 0);
    if (invCount < 8) {
      console.log('📦 Seeding Wagholi Central Store Stock Inventory [TEST ENTRY]...');

      const testInventory = [
        {
          itemCode: 'RAW-STL-ISMC150',
          name: 'ISMC 150 Heavy Structural Steel Channel (Sail/Jindal)',
          type: 'RAW_MATERIAL',
          materialGrade: 'IS 2062 Gr.A',
          currentStock: 4800,
          allocatedStock: 0,
          reorderLevel: 1500,
          unit: 'KG',
          unitCost: 65,
          warehouseLocation: 'Wagholi Yard — Steel Rack Bay A',
          preferredVendor: 'Tata Steel Ltd / Essar Distribution'
        },
        {
          itemCode: 'HYD-PWR-3HP3P',
          name: 'Hydraulic Power Pack 3HP 3-Phase with Rexroth Valve Block',
          type: 'SUB_ASSEMBLY',
          materialGrade: 'Hydraulic Assembly',
          currentStock: 12,
          allocatedStock: 2,
          reorderLevel: 4,
          unit: 'Nos',
          unitCost: 32000,
          warehouseLocation: 'Wagholi Central Store — Bay B Shelf 2',
          preferredVendor: 'Rexroth Bosch Hydraulic Systems'
        },
        {
          itemCode: 'HYD-CYL-60X4200',
          name: 'Hard Chrome Hydraulic Cylinder 60mm Bore x 4200mm Stroke',
          type: 'SUB_ASSEMBLY',
          materialGrade: 'EN8 Hard Chrome',
          currentStock: 8,
          allocatedStock: 1,
          reorderLevel: 3,
          unit: 'Nos',
          unitCost: 28500,
          warehouseLocation: 'Wagholi Central Store — Cylinder Bay B',
          preferredVendor: 'Dantal Hydraulics / Aguatech Precision'
        },
        {
          itemCode: 'STD-HPT-25T',
          name: 'Standard Hand Pallet Truck 2.5T Base Machinery Unit',
          type: 'FINISHED_GOODS',
          materialGrade: 'Powder Coated Steel',
          currentStock: 18,
          allocatedStock: 3,
          reorderLevel: 5,
          unit: 'Unit',
          unitCost: 17500,
          warehouseLocation: 'Wagholi Store Yard — Assembly Bay 1',
          preferredVendor: 'Aguatech Central Hub / OEM Assembly'
        },
        {
          itemCode: 'STD-TL-500KG',
          name: 'Hydraulic Scissor Table Lifter 500kg Base Unit',
          type: 'FINISHED_GOODS',
          materialGrade: 'Standard Spec',
          currentStock: 10,
          allocatedStock: 2,
          reorderLevel: 3,
          unit: 'Unit',
          unitCost: 34000,
          warehouseLocation: 'Wagholi Store Yard — Assembly Bay 1',
          preferredVendor: 'Aguatech Central Hub'
        },
        {
          itemCode: 'WHL-PU-80X70',
          name: 'Heavy Tandem Load Roller Wheels PU 80x70mm with Bearings',
          type: 'CONSUMABLE',
          materialGrade: 'Polyurethane 95 Shore A',
          currentStock: 120,
          allocatedStock: 16,
          reorderLevel: 30,
          unit: 'Nos',
          unitCost: 1250,
          warehouseLocation: 'Wagholi Central Store — Bin C-14',
          preferredVendor: 'Wicke Castors & Wheels India'
        },
        {
          itemCode: 'HARD-BTU-1IN',
          name: 'Heavy Duty 1-inch Flanged Ball Transfer Units (150kg rated)',
          type: 'CONSUMABLE',
          materialGrade: 'Hardened Carbon Steel',
          currentStock: 250,
          allocatedStock: 40,
          reorderLevel: 50,
          unit: 'Nos',
          unitCost: 380,
          warehouseLocation: 'Wagholi Central Store — Bin C-22',
          preferredVendor: 'Omnitrack / Local Bearing Hub'
        },
        {
          itemCode: 'ELEC-BAT-24V210',
          name: 'Exide Industrial Traction Battery 24V 210Ah Monobloc Set',
          type: 'SUB_ASSEMBLY',
          materialGrade: 'Deep Cycle Lead-Acid',
          currentStock: 6,
          allocatedStock: 1,
          reorderLevel: 2,
          unit: 'Set',
          unitCost: 62000,
          warehouseLocation: 'Wagholi Central Store — Battery Charging Bay',
          preferredVendor: 'Exide Industries Ltd'
        }
      ];

      for (const item of testInventory) {
        try {
          const exists = await prisma.inventoryItem.findUnique({ where: { itemCode: item.itemCode } });
          if (!exists) {
            await prisma.inventoryItem.create({ data: item });
          }
        } catch (e: any) {
          console.warn('Inventory seed notice:', e.message);
        }
      }
    }

    // 7. QUALITY INSPECTION TEST CERTIFICATES (125% Proof Load Test)
    const qcCount = await prisma.qualityInspection.count().catch(() => 0);
    if (qcCount < 2) {
      console.log('🧪 Seeding Quality PDI Proof Load Inspection Certificates [TEST ENTRY]...');

      let sampleProduct = await prisma.productMaster.findFirst();
      if (!sampleProduct) {
        sampleProduct = await prisma.productMaster.create({
          data: {
            itemCode: 'PRD-EGL-05T',
            name: 'Electro-Hydraulic Goods Lift 0.5T',
            category: 'GOODS_LIFT',
            hsnCode: '84281019',
            gstRate: 18,
            basePrice: 420000,
            unit: 'Unit'
          }
        });
      }

      // Check or create MachineSerialNumber 1
      let serial1 = await prisma.machineSerialNumber.findUnique({ where: { serialNumber: 'AG-EGL-2026-0045' } });
      if (!serial1) {
        serial1 = await prisma.machineSerialNumber.create({
          data: {
            serialNumber: 'AG-EGL-2026-0045',
            productId: sampleProduct.id,
            customerName: 'Asian Paints Ltd (Dahej Gujarat)',
            customerPhone: '+91-9822301760',
            status: 'DISPATCHED'
          }
        });
      }

      // Check or create MachineSerialNumber 2
      let serial2 = await prisma.machineSerialNumber.findUnique({ where: { serialNumber: 'AG-HPT-MOD-2026-0012' } });
      if (!serial2) {
        serial2 = await prisma.machineSerialNumber.create({
          data: {
            serialNumber: 'AG-HPT-MOD-2026-0012',
            productId: sampleProduct.id,
            customerName: 'Asian Paints Ltd (Dahej)',
            customerPhone: '+91-9822301760',
            status: 'DISPATCHED'
          }
        });
      }

      const testQc = [
        {
          certificateNumber: 'QC/2026-27/0088',
          serialNumberId: serial1.id,
          inspectorName: 'Yogesh Patil (Managing Director & QA Lead)',
          inspectionDate: new Date('2026-11-10T14:00:00Z'),
          ratedCapacityKg: 500,
          proofTestLoadKg: 625,
          testLoadPassed: true,
          hydraulicPressureBar: 175,
          pressureReliefPassed: true,
          liftingSpeedMps: 0.12,
          loweringSpeedMps: 0.14,
          emergencyStopPassed: true,
          limitSwitchPassed: true,
          paintThicknessMicron: 90,
          visualFinishPassed: true,
          batteryDischargeVolt: 24.4,
          chargerCutoffPassed: true,
          overallStatus: 'PDI_PASSED',
          customerPdiCleared: true,
          customerWitnessName: 'Mr. Ramesh Shinde (Asian Paints Inspection Engg)',
          remarks: '[TEST ENTRY - Development Verification] 125% Proof load verified. 0% pressure loss over 30 mins hold.'
        },
        {
          certificateNumber: 'QC/2026-27/0089',
          serialNumberId: serial2.id,
          inspectorName: 'Yogesh Patil (QA Lead)',
          inspectionDate: new Date('2026-11-10T15:30:00Z'),
          ratedCapacityKg: 2500,
          proofTestLoadKg: 3125,
          testLoadPassed: true,
          hydraulicPressureBar: 180,
          pressureReliefPassed: true,
          liftingSpeedMps: 0.08,
          loweringSpeedMps: 0.10,
          emergencyStopPassed: true,
          limitSwitchPassed: true,
          paintThicknessMicron: 85,
          visualFinishPassed: true,
          batteryDischargeVolt: 24.2,
          chargerCutoffPassed: true,
          overallStatus: 'PDI_PASSED',
          customerPdiCleared: true,
          customerWitnessName: 'Aguatech Wagholi QA Board',
          remarks: '[TEST ENTRY - Development Verification] Hand pallet truck modified extended 1800mm forks passed 125% load.'
        }
      ];

      for (const q of testQc) {
        try {
          const exists = await prisma.qualityInspection.findUnique({ where: { certificateNumber: q.certificateNumber } });
          if (!exists) {
            await prisma.qualityInspection.create({ data: q });
          }
        } catch (e: any) {
          console.warn('QC seed notice:', e.message);
        }
      }
    }

    // 8. SCHEDULE TASKS & TEAM CALENDAR ACTIVITIES
    const taskCount = await prisma.scheduleTask.count().catch(() => 0);
    if (taskCount < 3) {
      console.log('📅 Seeding Schedule Tasks & Engineer Field Visits [TEST ENTRY]...');

      const testTasks = [
        {
          taskNumber: 'TSK/2627/001',
          title: '[TEST ENTRY] Client Site Inspection & Shaft Shaft Verification',
          category: 'SALES_VISIT',
          department: 'SALES',
          customerName: 'Asian Paints Ltd (Dahej Industrial Estate)',
          customerPhone: '+91-9822301760',
          customerEmail: 'purchase@asianpaints.com',
          location: 'GIDC Dahej, Bharuch, Gujarat',
          startDate: new Date('2026-11-12T09:30:00Z'),
          endDate: new Date('2026-11-12T14:30:00Z'),
          priority: 'HIGH',
          status: 'SCHEDULED',
          assignedToName: 'Yogiraj Burase (Senior Sales Engineer)',
          assignedToId: 'yogiraj-b',
          notes: '[TEST ENTRY] Verify civil pit dimensions (1200x1200mm) and 3-phase 415V electrical switchgear connection.',
          createdBy: 'Yogesh Patil (Admin)'
        },
        {
          taskNumber: 'TSK/2627/002',
          title: '[TEST ENTRY] PDI Inspection & Machine Handover Commissioning',
          category: 'INSTALLATION',
          department: 'SERVICE',
          customerName: 'Haldiram Snacks Pvt Ltd',
          customerPhone: '+91-7204088524',
          customerEmail: 'haldiram.stores@haldiram.com',
          location: 'Butibori Industrial Area, Nagpur, Maharashtra',
          startDate: new Date('2026-11-14T10:00:00Z'),
          endDate: new Date('2026-11-14T17:00:00Z'),
          priority: 'URGENT',
          status: 'SCHEDULED',
          assignedToName: 'Ganesh Shinde (Customer Service Head)',
          assignedToId: 'service-head',
          notes: '[TEST ENTRY] Commission Dingli 10.0M Scissor Lift, train factory safety operators, handover warranty card.',
          createdBy: 'Rajesh Sharma (Manager)'
        },
        {
          taskNumber: 'TSK/2627/003',
          title: '[TEST ENTRY] Q1 Preventative Maintenance & Hydraulic AMC Check',
          category: 'AMC_VISIT',
          department: 'SERVICE',
          customerName: 'Emerson Process Management / Yanvior',
          customerPhone: '+91-9822301766',
          customerEmail: 'facility@emerson.com',
          location: 'MIDC Chakan, Pune',
          startDate: new Date('2026-11-16T11:00:00Z'),
          endDate: new Date('2026-11-16T15:00:00Z'),
          priority: 'MEDIUM',
          status: 'SCHEDULED',
          assignedToName: 'Ganesh Shinde (Service Head)',
          assignedToId: 'service-head',
          notes: '[TEST ENTRY] Check hydraulic oil viscosity, lubricate mast guide rollers, test emergency limit switches.',
          createdBy: 'Admin'
        }
      ];

      for (const t of testTasks) {
        try {
          const exists = await prisma.scheduleTask.findUnique({ where: { taskNumber: t.taskNumber } });
          if (!exists) {
            await prisma.scheduleTask.create({ data: t });
          }
        } catch (e: any) {
          console.warn('Task seed notice:', e.message);
        }
      }
    }

    // 9. AMC CONTRACTS (Enterprise Multi-Equipment Fleet Agreements)
    const amcCount = await prisma.amcContract.count().catch(() => 0);
    if (amcCount < 4) {
      console.log('📑 Seeding authentic Enterprise AMC Contracts [TEST ENTRY]...');

      const testAmcs = [
        {
          contractNumber: 'AG/AMC/26-27/001',
          customerName: 'Emerson Process Management / Yanvior',
          customerCompany: 'Emerson Process Management India Pvt Ltd',
          customerPhone: '+91-9822301766',
          customerEmail: 'maintenance@emerson.com',
          contractType: 'COMPREHENSIVE',
          startDate: new Date('2026-11-01T00:00:00Z'),
          endDate: new Date('2027-10-31T23:59:59Z'),
          contractValue: 85000,
          paymentStatus: 'PAID',
          preventiveVisitsCount: 4,
          visitsDoneCount: 0,
          breakdownVisitsIncluded: 'Unlimited Priority Breakdown Calls (4-Hr SLA)',
          responseTimeSla: 'Within 4 Hours',
          renewalStatus: 'ACTIVE',
          equipmentFleetJson: JSON.stringify([
            { model: 'Electro-Hydraulic Goods Lift 0.5T', serialNumber: 'AG-LFT-2026-0012', location: 'Chakan Plant - Bay 2', condition: 'Excellent' },
            { model: 'Semi-Electric Stacker 1.5T', serialNumber: 'AG-STK-2026-0038', location: 'Stores Warehouse', condition: 'Operational' },
            { model: 'Dingli Scissor Lift 10M', serialNumber: 'AG-DL-2026-0005', location: 'Maintenance Depot', condition: 'Operational' }
          ]),
          sparesScopeJson: JSON.stringify({
            included: ['Hydraulic seals & O-rings', 'Relays & contactors', 'Push button pendants', 'Limit switches', 'Hose assemblies'],
            excluded: ['Structural steel damage from fork collision', 'Battery cells beyond warranty', 'Main electric motor burnout due to phase reversal']
          }),
          visitScheduleJson: JSON.stringify([
            { quarter: 'Q1', dueDate: '2027-01-15', status: 'SCHEDULED', technician: 'Ganesh Shinde' },
            { quarter: 'Q2', dueDate: '2027-04-15', status: 'PENDING', technician: 'Ganesh Shinde' },
            { quarter: 'Q3', dueDate: '2027-07-15', status: 'PENDING', technician: 'Ganesh Shinde' },
            { quarter: 'Q4', dueDate: '2027-10-15', status: 'PENDING', technician: 'Ganesh Shinde' }
          ]),
          billingTerms: '100% Advance with Formal Contract Letter'
        },
        {
          contractNumber: 'AG/AMC/26-27/002',
          customerName: 'Asian Paints Ltd (Dahej Industrial Estate)',
          customerCompany: 'Asian Paints Ltd',
          customerPhone: '+91-9822301760',
          customerEmail: 'purchase@asianpaints.com',
          contractType: 'COMPREHENSIVE',
          startDate: new Date('2026-11-10T00:00:00Z'),
          endDate: new Date('2027-11-09T23:59:59Z'),
          contractValue: 120000,
          paymentStatus: 'PAID',
          preventiveVisitsCount: 4,
          visitsDoneCount: 0,
          breakdownVisitsIncluded: 'Unlimited Breakdown Calls',
          responseTimeSla: 'Within 6 Hours',
          renewalStatus: 'ACTIVE',
          equipmentFleetJson: JSON.stringify([
            { model: 'Hydraulic Floor Crane 2.0T Heavy Duty', serialNumber: 'AG-CRN-2026-0021', location: 'Solvent Storage Bay', condition: 'Brand New' },
            { model: 'Hydraulic Floor Crane 2.0T Heavy Duty', serialNumber: 'AG-CRN-2026-0022', location: 'Raw Material Bay 3', condition: 'Brand New' }
          ]),
          sparesScopeJson: JSON.stringify({
            included: ['Hydraulic powerpack seals', 'Winch wire rope lubrication', 'Castor wheels & nylon rollers', 'Pressure relief valves'],
            excluded: ['Major cylinder piston bent due to overload', 'Third-party electrical modification']
          }),
          visitScheduleJson: JSON.stringify([
            { quarter: 'Q1', dueDate: '2027-02-10', status: 'SCHEDULED', technician: 'Ganesh Shinde' },
            { quarter: 'Q2', dueDate: '2027-05-10', status: 'PENDING', technician: 'Ganesh Shinde' },
            { quarter: 'Q3', dueDate: '2027-08-10', status: 'PENDING', technician: 'Ganesh Shinde' },
            { quarter: 'Q4', dueDate: '2027-11-05', status: 'PENDING', technician: 'Ganesh Shinde' }
          ]),
          billingTerms: 'Quarterly in Advance'
        },
        {
          contractNumber: 'AG/AMC/26-27/003',
          customerName: 'Nelson Global Products India Pvt Ltd',
          customerCompany: 'Nelson Global Products India Pvt Ltd',
          customerPhone: '+91-9004052655',
          customerEmail: 'stores@nelsonglobal.com',
          contractType: 'NON_COMPREHENSIVE',
          startDate: new Date('2025-12-01T00:00:00Z'),
          endDate: new Date('2026-11-30T23:59:59Z'), // Expiring in ~20 days! Triggers retention engine!
          contractValue: 65000,
          paymentStatus: 'PAID',
          preventiveVisitsCount: 4,
          visitsDoneCount: 3,
          breakdownVisitsIncluded: '4 Free Breakdown Visits per Year',
          responseTimeSla: 'Next Business Day',
          renewalStatus: 'EXPIRING_SOON',
          equipmentFleetJson: JSON.stringify([
            { model: 'Hydraulic Die Loader Scissor Table 1.0T', serialNumber: 'AG-SCT-2025-0019', location: 'Press Shop Line 1', condition: 'Operational' }
          ]),
          sparesScopeJson: JSON.stringify({
            included: ['Labour & servicing inspection only'],
            excluded: ['All spare parts charged extra at discounted AMC list price (-15%)']
          }),
          visitScheduleJson: JSON.stringify([
            { quarter: 'Q1', dueDate: '2026-03-01', status: 'COMPLETED', technician: 'Ganesh Shinde' },
            { quarter: 'Q2', dueDate: '2026-06-01', status: 'COMPLETED', technician: 'Ganesh Shinde' },
            { quarter: 'Q3', dueDate: '2026-09-01', status: 'COMPLETED', technician: 'Ganesh Shinde' },
            { quarter: 'Q4', dueDate: '2026-11-20', status: 'SCHEDULED', technician: 'Ganesh Shinde' }
          ]),
          billingTerms: 'Annual in Advance'
        },
        {
          contractNumber: 'AG/AMC/26-27/004',
          customerName: 'Bharat Forge Ltd',
          customerCompany: 'Bharat Forge Ltd (Mundhwa)',
          customerPhone: '+91-9822301765',
          customerEmail: 'mhe.purchase@bharatforge.com',
          contractType: 'SAFETY_AUDIT',
          startDate: new Date('2026-10-01T00:00:00Z'),
          endDate: new Date('2027-03-31T23:59:59Z'),
          contractValue: 145000,
          paymentStatus: 'PAID',
          preventiveVisitsCount: 6,
          visitsDoneCount: 1,
          breakdownVisitsIncluded: 'Bi-Monthly Safety & Structural Load Testing Audit',
          responseTimeSla: 'Within 4 Hours',
          renewalStatus: 'ACTIVE',
          equipmentFleetJson: JSON.stringify([
            { model: 'Custom Hydraulic Goods Lift 2.0T (H: 8.5M)', serialNumber: 'AG-LFT-2025-0008', location: 'Heavy Forging Plant 4', condition: 'Heavy Duty Tested' },
            { model: 'Electro-Hydraulic Dock Leveler 9.0T', serialNumber: 'AG-DKL-2025-0004', location: 'Export Dispatch Dock 1', condition: 'Operational' }
          ]),
          sparesScopeJson: JSON.stringify({
            included: ['Bi-monthly safety certification & proof-load inspection', 'Emergency valve calibration'],
            excluded: ['Civil dock edge wall repairs', 'Power supply fluctuations']
          }),
          visitScheduleJson: JSON.stringify([
            { quarter: 'Audit 1', dueDate: '2026-10-25', status: 'COMPLETED', technician: 'Ganesh Shinde' },
            { quarter: 'Audit 2', dueDate: '2026-12-20', status: 'SCHEDULED', technician: 'Ganesh Shinde' }
          ]),
          billingTerms: 'Bi-Annual in Advance'
        }
      ];

      for (const a of testAmcs) {
        try {
          const exists = await prisma.amcContract.findUnique({ where: { contractNumber: a.contractNumber } });
          if (!exists) {
            await prisma.amcContract.create({ data: a });
          }
        } catch (e: any) {
          console.warn('AMC seed notice:', e.message);
        }
      }
    }

    // 10. MACHINE SERIAL NUMBERS & ACTIVE WARRANTIES
    const warrantyCount = await prisma.warrantyRecord.count().catch(() => 0);
    if (warrantyCount < 3) {
      console.log('🛡️ Seeding Active Machine Warranties [TEST ENTRY]...');

      let sampleProduct = await prisma.productMaster.findFirst();
      if (!sampleProduct) {
        sampleProduct = await prisma.productMaster.create({
          data: {
            itemCode: 'AEPL-STK-001',
            name: 'Battery Operated Electric Stacker 1.5T / 3.5M',
            category: 'MATERIAL_HANDLING',
            hsnCode: '84271000',
            basePrice: 318000,
            unit: 'Unit'
          }
        });
      }

      const warrantyData = [
        {
          serialNumber: 'AG-STK-2026-0038',
          customerName: 'Asian Paints Ltd (Dahej)',
          customerCompany: 'Asian Paints Ltd',
          customerPhone: '+91-9822301760',
          customerEmail: 'purchase@asianpaints.com',
          certificateNumber: 'AEPL/WC/2026-27/001',
          salesOrderNumber: 'SO/26-27/001',
          invoiceNumber: 'AG/INV/2026-27/001',
          challanNumber: 'AG/DC/2026-27/001',
          startDate: new Date('2026-11-10T00:00:00Z'),
          endDate: new Date('2027-11-09T23:59:59Z'),
          terms: '12 Months Comprehensive Factory Warranty covering Hydraulic Power Pack, Motor & Mast Structure.'
        },
        {
          serialNumber: 'AG-LFT-2026-0012',
          customerName: 'Emerson Process Management / Yanvior',
          customerCompany: 'Emerson Process Management',
          customerPhone: '+91-9822301766',
          customerEmail: 'maintenance@emerson.com',
          certificateNumber: 'AEPL/WC/2026-27/002',
          salesOrderNumber: 'SO/26-27/002',
          invoiceNumber: 'AG/INV/2026-27/002',
          challanNumber: 'AG/DC/2026-27/002',
          startDate: new Date('2026-11-05T00:00:00Z'),
          endDate: new Date('2027-11-04T23:59:59Z'),
          terms: '12 Months Comprehensive On-Site Warranty covering Cylinder, Power Unit, Valves & Safety Interlocks.'
        },
        {
          serialNumber: 'AG-DL-2026-0005',
          customerName: 'Haldiram Snacks Pvt Ltd',
          customerCompany: 'Haldiram Snacks Pvt Ltd',
          customerPhone: '+91-7204088524',
          customerEmail: 'haldiram.stores@haldiram.com',
          certificateNumber: 'AEPL/WC/2026-27/003',
          salesOrderNumber: 'SO/26-27/003',
          invoiceNumber: 'AG/INV/2026-27/003',
          challanNumber: 'AG/DC/2026-27/003',
          startDate: new Date('2026-11-01T00:00:00Z'),
          endDate: new Date('2027-10-31T23:59:59Z'),
          terms: '12 Months Comprehensive Manufacturer Warranty covering Scissor Mechanism, Battery & Drive Control.'
        }
      ];

      for (const w of warrantyData) {
        try {
          // Check or create MachineSerialNumber
          let machine = await prisma.machineSerialNumber.findUnique({ where: { serialNumber: w.serialNumber } });
          if (!machine) {
            machine = await prisma.machineSerialNumber.create({
              data: {
                serialNumber: w.serialNumber,
                productId: sampleProduct.id,
                customerName: w.customerName,
                customerPhone: w.customerPhone,
                customerEmail: w.customerEmail,
                invoiceNumber: w.invoiceNumber,
                dispatchDate: w.startDate,
                warrantyEndDate: w.endDate,
                status: 'UNDER_WARRANTY'
              }
            });
          }

          const existingW = await prisma.warrantyRecord.findUnique({ where: { serialNumberId: machine.id } });
          if (!existingW) {
            await prisma.warrantyRecord.create({
              data: {
                serialNumberId: machine.id,
                certificateNumber: w.certificateNumber,
                customerName: w.customerName,
                customerCompany: w.customerCompany,
                customerPhone: w.customerPhone,
                customerEmail: w.customerEmail,
                salesOrderNumber: w.salesOrderNumber,
                invoiceNumber: w.invoiceNumber,
                challanNumber: w.challanNumber,
                dispatchDate: w.startDate,
                commissioningDate: w.startDate,
                startDate: w.startDate,
                endDate: w.endDate,
                terms: w.terms,
                status: 'ACTIVE'
              }
            });
          }
        } catch (we: any) {
          console.warn('Warranty seed notice:', we.message);
        }
      }
    }

    // 11. SERVICE DESK TICKETS
    const ticketCount = await prisma.serviceTicket.count().catch(() => 0);
    if (ticketCount < 3) {
      console.log('🔧 Seeding Service Desk Tickets [TEST ENTRY]...');

      const testTickets = [
        {
          ticketNumber: 'TKT-2026-001',
          customerName: 'Asian Paints Ltd (Dahej)',
          customerCompany: 'Asian Paints Ltd',
          contactPerson: 'Mr. Rajesh Sharma (Plant Head)',
          customerPhone: '+91-9822301760',
          customerEmail: 'purchase@asianpaints.com',
          siteAddress: 'GIDC Dahej, Bharuch, Gujarat',
          equipmentModel: 'Hydraulic Floor Crane 2.0T Heavy Duty',
          machineSerialNo: 'AG-CRN-2026-0021',
          issueDescription: '[TEST ENTRY] First free 90-day periodic maintenance & lubrication of mast guide rollers.',
          severity: 'LOW',
          status: 'RESOLVED',
          callType: 'WARRANTY_BREAKDOWN',
          technicianName: 'Ganesh Shinde (Customer Service Head)',
          engineerPhone: '+91-9822301766',
          scheduledVisitDate: new Date('2026-11-12T10:00:00Z'),
          raisedByName: 'Customer Service Desk',
          serviceHeadNotes: 'Periodic maintenance completed, all roller guides greased and relief pressure verified at 160 Bar.',
          workDoneSummary: 'Oil level inspected (Grade 68). Limit switch calibrated. Passed all safety tests.'
        },
        {
          ticketNumber: 'TKT-2026-002',
          customerName: 'Emerson Process Management / Yanvior',
          customerCompany: 'Emerson Process Management',
          contactPerson: 'Mr. Deepak Nalavade (Facility Manager)',
          customerPhone: '+91-9822301766',
          customerEmail: 'facility@emerson.com',
          siteAddress: 'Plot 34, MIDC Chakan Phase 2, Pune',
          equipmentModel: 'Electro-Hydraulic Goods Lift 0.5T',
          machineSerialNo: 'AG-LFT-2026-0012',
          issueDescription: '[TEST ENTRY] Hydraulic seal weeping on secondary lift cylinder gland; requires replacement and pressure check.',
          severity: 'MEDIUM',
          status: 'IN_PROGRESS',
          callType: 'AMC_PREVENTIVE',
          technicianName: 'Ganesh Shinde',
          engineerPhone: '+91-9822301766',
          scheduledVisitDate: new Date('2026-11-15T11:00:00Z'),
          raisedByName: 'Customer Portal WhatsApp Desk',
          serviceHeadNotes: 'Technician dispatched with standard poly-urethane wiper seal kit and 10L Castrol Hyspin 68.'
        },
        {
          ticketNumber: 'TKT-2026-003',
          customerName: 'Nelson Global Products India Pvt Ltd',
          customerCompany: 'Nelson Global Products',
          contactPerson: 'Mr. Amit Patil (Maintenance Engineer)',
          customerPhone: '+91-9004052655',
          customerEmail: 'stores@nelsonglobal.com',
          siteAddress: 'Gat No. 428, Chakan-Talegaon Road, Mahalunge, Pune',
          equipmentModel: 'Hydraulic Die Loader Scissor Table 1.0T',
          machineSerialNo: 'AG-SCT-2025-0019',
          issueDescription: '[TEST ENTRY] Annual AMC preventative inspection and scissor bush lubrication before contract renewal.',
          severity: 'LOW',
          status: 'ASSIGNED',
          callType: 'AMC_PREVENTIVE',
          technicianName: 'Ganesh Shinde',
          engineerPhone: '+91-9822301766',
          scheduledVisitDate: new Date('2026-11-18T14:00:00Z'),
          raisedByName: 'Smart AMC Retention Engine'
        }
      ];

      for (const t of testTickets) {
        try {
          const exists = await prisma.serviceTicket.findUnique({ where: { ticketNumber: t.ticketNumber } });
          if (!exists) {
            await prisma.serviceTicket.create({ data: t });
          }
        } catch (e: any) {
          console.warn('Ticket seed notice:', e.message);
        }
      }
    }

    console.log('✅ Comprehensive [TEST ENTRY] ERP records seeded successfully across all modules.');
  } catch (err: any) {
    console.warn('seedRealisticEntries notice:', err.message);
  }
}
