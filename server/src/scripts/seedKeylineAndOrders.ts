import { prisma } from '../db';
import { INITIAL_KEYLINE_QUOTATIONS, INITIAL_CUSTOMER_ORDERS } from '../data/keylineData';

export async function seedKeylineAndOrders() {
  console.log('🌱 Starting Seeding of Historic Orders, Keyline Customers & Master Data...');

  // 1. Seed Customer Masters
  let customerCount = 0;
  for (const q of INITIAL_KEYLINE_QUOTATIONS) {
    const code = `CUST-${q.customerName.replace(/[^a-zA-Z0-9]/g, '-').toUpperCase().slice(0, 16)}-${q.srNo}`;
    const existing = await prisma.customerMaster.findFirst({
      where: { companyName: q.customerName }
    });

    if (!existing) {
      await prisma.customerMaster.create({
        data: {
          customerCode: code,
          companyName: q.customerName,
          contactPerson: q.contactPerson || q.customerName,
          phone: q.contactNo || '+91-7030914657',
          email: q.mailId || undefined,
          city: q.location || 'Pune',
          state: q.state || 'Maharashtra',
          stateCode: q.state === 'Karnataka' ? 'KA' : q.state === 'Tamil Nadu' ? 'TN' : q.state === 'Gujarat' ? 'GJ' : 'MH',
          billingAddress: `${q.location || 'MIDC Industrial Area'}, ${q.state || 'Maharashtra'}`
        }
      });
      customerCount++;
    }
  }
  console.log(`✅ Seeded/Verified ${customerCount} Customer Masters.`);

  // 2. Seed ONLY 1 clearly tagged [TEST ENTRY] sample order (total 2 demo orders with seed.ts)
  let orderCount = 0;
  for (const ord of INITIAL_CUSTOMER_ORDERS.slice(-1)) {
    const orderNo = `AG/SO/26-27/${String(ord.srNo + 50).padStart(3, '0')}`;
    const existing = await prisma.salesOrder.findFirst({
      where: {
        OR: [
          { orderNumber: orderNo },
          { customerPoNumber: ord.poRef }
        ]
      }
    });

    if (!existing) {
      const orderStatus = ord.status === 'Completed'
        ? 'COMPLETED'
        : ord.status === 'Ready'
        ? 'READY_FOR_DISPATCH'
        : 'IN_PRODUCTION';

      await prisma.salesOrder.create({
        data: {
          orderNumber: orderNo,
          customerName: ord.customer,
          customerCompany: ord.customer,
          customerPoNumber: ord.poRef,
          totalAmount: ord.poAmount,
          status: orderStatus,
          deliveryTerms: ord.deliveryDate || 'Ex-Works Wagholi',
          specialInstructions: `[TEST ENTRY - Sample Demo Order] [Project: ${ord.projectNo || 'N/A'}] [Equipment: ${ord.equipment} x ${ord.qty}] [MFG: ${ord.mfg || 'A'}] ${ord.remarks || ''}`
        }
      });
      orderCount++;
    }
  }
  console.log(`✅ Seeded ${orderCount} Historic Customer Sales Orders.`);

  // 3. Seed Keyline Quotations
  let quoteCount = 0;
  for (const kq of INITIAL_KEYLINE_QUOTATIONS) {
    const existing = await prisma.quotation.findFirst({
      where: { quotationNumber: kq.quotNo }
    });

    if (!existing) {
      const taxable = kq.value;
      const gst = taxable * 0.18;
      const total = Math.round(taxable + gst);

      await prisma.quotation.create({
        data: {
          quotationNumber: kq.quotNo,
          customerName: kq.contactPerson || kq.customerName,
          customerCompany: kq.customerName,
          customerPhone: kq.contactNo || '+91-7030914657',
          customerEmail: kq.mailId || undefined,
          customerAddress: `${kq.location}, ${kq.state}`,
          stateCode: kq.state === 'Karnataka' ? 'KA' : kq.state === 'Tamil Nadu' ? 'TN' : kq.state === 'Gujarat' ? 'GJ' : 'MH',
          subTotal: taxable,
          taxableAmount: taxable,
          igstAmount: kq.state !== 'Maharashtra' ? gst : 0,
          cgstAmount: kq.state === 'Maharashtra' ? gst / 2 : 0,
          sgstAmount: kq.state === 'Maharashtra' ? gst / 2 : 0,
          grandTotal: total,
          status: kq.statusCurrent === 'Final Price Submitted' ? 'APPROVED' : 'DRAFT',
          specificationsNotes: `[Sales Rep: ${kq.salesPerson}] [Expected PO: ₹${kq.expectedPoValue.toLocaleString('en-IN')}] [PO Expected By: ${kq.poExpectedBy}] [Status: ${kq.statusCurrent}] ${kq.remarks}`,
          items: {
            create: [
              {
                description: `${kq.product} (Capacity / Standard Specs)`,
                hsnCode: '8427',
                quantity: kq.qty || 1,
                unitRate: kq.rate || kq.value,
                taxableRate: kq.value,
                gstPercent: 18.0,
                totalAmount: total
              }
            ]
          }
        }
      });
      quoteCount++;
    }
  }
  console.log(`✅ Seeded ${quoteCount} Keyline Quotations into Sales Nerve Center.`);

  console.log('🎉 Seeding completed successfully!');
}

if (typeof require !== 'undefined' && require.main === module) {
  seedKeylineAndOrders()
    .catch(err => {
      console.error('Error seeding data:', err);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}

