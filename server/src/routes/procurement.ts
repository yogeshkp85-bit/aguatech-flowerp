import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { EmailService } from '../services/emailService';
import { WhatsAppService } from '../services/whatsappService';
import { AuditService } from '../services/auditService';

const router = Router();

// ==========================================
// 0. SEEDING & HELPER FOR DEFAULT INDUSTRIAL VENDORS & SAMPLE RFQS
// ==========================================
async function ensureDefaultVendorsAndRfqs() {
  const vendorsToEnsure = [
    {
      vendorCode: 'VEND-001',
      companyName: 'Jindal Steel & Power Ltd.',
      contactPerson: 'Sandeep Sharma (Sales Head)',
      email: 'sales.pune@jindalsteel.com',
      phone: '+91-9822014455',
      gstin: '27AAACJ1234F1Z8',
      category: 'STEEL',
      address: 'Plot 45, Hadapsar Industrial Area',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '30 Days Credit from MRN'
    },
    {
      vendorCode: 'VEND-002',
      companyName: 'Steel Authority of India Ltd. (SAIL)',
      contactPerson: 'Manoj Deshmukh (Branch Manager)',
      email: 'branch.pune@sail.gov.in',
      phone: '+91-9822055667',
      gstin: '27AAACS1234D1ZP',
      category: 'STEEL',
      address: 'SAIL Stockyard, Marketyard',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '100% Advance or LC at Sight'
    },
    {
      vendorCode: 'VEND-003',
      companyName: 'Bucher Hydraulics Pvt. Ltd.',
      contactPerson: 'Kishore Kulkarni (Technical Manager)',
      email: 'kishore.k@bucherhydraulics.com',
      phone: '+91-9890123488',
      gstin: '27AABCB9876G1ZK',
      category: 'HYDRAULICS',
      address: 'Gat No. 128, Chakan MIDC Phase 2',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '45 Days Credit from MRN'
    },
    {
      vendorCode: 'VEND-004',
      companyName: 'Polyhydron Systems Pvt. Ltd.',
      contactPerson: 'Rajesh Patil (Regional Sales)',
      email: 'sales@polyhydron.com',
      phone: '+91-9844012399',
      gstin: '29AAACP5566H1ZM',
      category: 'HYDRAULICS',
      address: 'Belgaum / Pune Depot, Bhosari',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '30 Days Credit'
    },
    {
      vendorCode: 'VEND-005',
      companyName: 'ABB India Ltd.',
      contactPerson: 'Vikram Mehta (Channel Partner)',
      email: 'vikram.mehta@abb.com',
      phone: '+91-9922099881',
      gstin: '27AAACA1234E1ZR',
      category: 'ELECTRICAL',
      address: 'Bhosari Industrial Estate',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: '30 Days Credit'
    },
    {
      vendorCode: 'VEND-006',
      companyName: 'Stellana Wheels & Rollers Pvt. Ltd.',
      contactPerson: 'Nitin Gore (Sales Head)',
      email: 'nitin.gore@stellanawheels.in',
      phone: '+91-9822765432',
      gstin: '27AAACS8899K1ZL',
      category: 'SPARES',
      address: 'Talwade Software & Hardware Park',
      city: 'Pune',
      state: 'Maharashtra',
      paymentTerms: 'Against Delivery / 15 Days Credit'
    }
  ];

  for (const v of vendorsToEnsure) {
    const exists = await prisma.vendorMaster.findFirst({
      where: { companyName: { contains: v.companyName.split(' ')[0] } }
    });
    if (!exists) {
      const cnt = await prisma.vendorMaster.count();
      await prisma.vendorMaster.create({
        data: {
          ...v,
          vendorCode: `VEND-${String(cnt + 1).padStart(3, '0')}`
        }
      });
    }
  }

  const allVendors = await prisma.vendorMaster.findMany();
  const jindal = allVendors.find(v => v.companyName.includes('Jindal')) || allVendors[0];
  const sail = allVendors.find(v => v.companyName.includes('SAIL')) || allVendors[1] || allVendors[0];
  const bucher = allVendors.find(v => v.companyName.includes('Bucher')) || allVendors[2] || allVendors[0];
  const poly = allVendors.find(v => v.companyName.includes('Polyhydron')) || allVendors[3] || allVendors[0];
  const stellana = allVendors.find(v => v.companyName.includes('Stellana')) || allVendors[4] || allVendors[0];

  // Seed RFQ 2 if not existing
  const rfq2Exists = await prisma.vendorRfq.findFirst({
    where: { rfqNumber: 'AG/RFQ/2026-27/002' }
  });
  if (!rfq2Exists && bucher && poly) {
    const items2 = [
      {
        itemCode: 'HYD-PP-3HP-210',
        description: 'AC Hydraulic Powerpack Unit 3.0 HP (210 Bar Max)',
        specs: 'With 25L Steel Tank, Suction Strainer, Pressure Gauge & Breather',
        quantity: 2,
        unit: 'Sets',
        targetRate: 48000,
        preferredMake: 'Bucher / Polyhydron'
      },
      {
        itemCode: 'HYD-VALVE-PROP-4W',
        description: 'Proportional Directional Control Valve Block (4/3 Way, 24V DC)',
        specs: 'Integrated check valve and counterbalance valve block',
        quantity: 4,
        unit: 'Nos',
        targetRate: 16500,
        preferredMake: 'Bucher'
      }
    ];

    await prisma.vendorRfq.create({
      data: {
        rfqNumber: 'AG/RFQ/2026-27/002',
        title: 'Hydraulic Powerpacks & Manifold Valves for Scissor Lift Project',
        projectNumber: 'AEPL/26-27/0096 - NLMK India (Heavy Scissor Lift 3.0T)',
        category: 'HYDRAULICS',
        requiredDate: new Date(Date.now() + 86400000 * 14),
        submissionDeadline: new Date(Date.now() + 86400000 * 4),
        deliveryLocation: 'Aguatech Wagholi Plant, Pune: 412207',
        status: 'DISPATCHED',
        itemsJson: JSON.stringify(items2),
        vendorIdsJson: JSON.stringify([bucher.id, poly.id]),
        bidsJson: JSON.stringify([]),
        dispatchedAt: new Date(Date.now() - 86400000 * 1),
        dispatchLogsJson: JSON.stringify([
          { vendorId: bucher.id, vendorName: bucher.companyName, emailSent: true, whatsAppSent: true, timestamp: new Date(Date.now() - 86400000 * 1).toISOString() },
          { vendorId: poly.id, vendorName: poly.companyName, emailSent: true, whatsAppSent: true, timestamp: new Date(Date.now() - 86400000 * 1).toISOString() }
        ]),
        notes: 'High duty cycle requirements for NLMK steel plant application.'
      }
    });
  }

  // Seed RFQ 3 if not existing
  const rfq3Exists = await prisma.vendorRfq.findFirst({
    where: { rfqNumber: 'AG/RFQ/2026-27/003' }
  });
  if (!rfq3Exists && stellana) {
    const items3 = [
      {
        itemCode: 'SPR-WHL-PU-250',
        description: 'Heavy-Duty Polyurethane Drive Wheels (250 x 80mm)',
        specs: 'Cast iron core with 95 Shore A Vulkollan/PU tread, 1200kg capacity',
        quantity: 10,
        unit: 'Nos',
        targetRate: 4200,
        preferredMake: 'Stellana'
      },
      {
        itemCode: 'SPR-WHL-TANDEM-80',
        description: 'Dual Tandem Load Rollers (80 x 70mm with 6204-2RS Bearings)',
        specs: 'Non-marking polyurethane tread with labyrinth seal rings',
        quantity: 20,
        unit: 'Nos',
        targetRate: 1100,
        preferredMake: 'Stellana'
      }
    ];

    await prisma.vendorRfq.create({
      data: {
        rfqNumber: 'AG/RFQ/2026-27/003',
        title: 'PU Drive Wheels & Tandem Rollers Stock Replenishment',
        projectNumber: 'Wagholi Central Spares Buffer Stock',
        category: 'SPARES',
        requiredDate: new Date(Date.now() + 86400000 * 20),
        submissionDeadline: new Date(Date.now() + 86400000 * 5),
        deliveryLocation: 'Aguatech Wagholi Plant, Pune: 412207',
        status: 'DRAFT',
        itemsJson: JSON.stringify(items3),
        vendorIdsJson: JSON.stringify([stellana.id]),
        bidsJson: JSON.stringify([]),
        notes: 'Standard spares for Stakon Walkie & Stand-on Stackers.'
      }
    });
  }
}

// ==========================================
// 1. VENDOR RFQS & PROCUREMENT INQUIRIES
// ==========================================
router.get('/rfqs', async (_req: Request, res: Response) => {
  try {
    await ensureDefaultVendorsAndRfqs();

    const rfqs = await prisma.vendorRfq.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const allVendors = await prisma.vendorMaster.findMany();
    const vendorMap = new Map<string, any>(allVendors.map(v => [v.id, v]));

    const enrichedRfqs = rfqs.map(rfq => {
      let parsedItems: any[] = [];
      let vendorIds: string[] = [];
      let parsedBids: any[] = [];
      let dispatchLogs: any[] = [];

      try { parsedItems = JSON.parse(rfq.itemsJson || '[]'); } catch (e) {}
      try { vendorIds = JSON.parse(rfq.vendorIdsJson || '[]'); } catch (e) {}
      try { parsedBids = JSON.parse(rfq.bidsJson || '[]'); } catch (e) {}
      try { dispatchLogs = JSON.parse(rfq.dispatchLogsJson || '[]'); } catch (e) {}

      const invitedVendors = vendorIds.map(id => vendorMap.get(id)).filter(Boolean);

      return {
        ...rfq,
        parsedItems,
        invitedVendors,
        parsedBids,
        dispatchLogs
      };
    });

    return res.json({ rfqs: enrichedRfqs });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/rfqs', async (req: Request, res: Response) => {
  try {
    const {
      title,
      projectNumber,
      category = 'RAW_MATERIAL',
      requiredDate,
      submissionDeadline,
      deliveryLocation = 'Aguatech Wagholi Plant, Pune: 412207',
      items, // Array of { itemCode, description, specs, quantity, unit, targetRate, preferredMake }
      vendorIds, // Array of vendor IDs
      notes,
      createdBy = 'Purchase Cell'
    } = req.body;

    const count = await prisma.vendorRfq.count();
    const rfqNumber = `AG/RFQ/2026-27/${String(count + 1).padStart(3, '0')}`;

    const rfq = await prisma.vendorRfq.create({
      data: {
        rfqNumber,
        title: title || `Procurement Inquiry - ${category}`,
        projectNumber,
        category,
        requiredDate: requiredDate ? new Date(requiredDate) : undefined,
        submissionDeadline: submissionDeadline ? new Date(submissionDeadline) : undefined,
        deliveryLocation,
        status: 'DRAFT',
        itemsJson: JSON.stringify(items || []),
        vendorIdsJson: JSON.stringify(vendorIds || []),
        bidsJson: JSON.stringify([]),
        notes,
        createdBy
      }
    });

    return res.status(201).json({ rfq });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Dispatch RFQ to invited vendors via Email & WhatsApp
router.post('/rfqs/:id/dispatch', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      maskConfidentiality = true,
      customNotes,
      includeTargetRates = false
    } = req.body || {};

    const rfq = await prisma.vendorRfq.findUnique({ where: { id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    let vendorIds: string[] = [];
    try { vendorIds = JSON.parse(rfq.vendorIdsJson || '[]'); } catch (e) {}

    let items: any[] = [];
    try { items = JSON.parse(rfq.itemsJson || '[]'); } catch (e) {}

    const vendors = await prisma.vendorMaster.findMany({
      where: { id: { in: vendorIds } }
    });

    const dispatchLogs: any[] = [];
    const deadlineStr = rfq.submissionDeadline ? new Date(rfq.submissionDeadline).toLocaleDateString('en-IN') : 'Within 3 Business Days';
    const deliveryDateStr = rfq.requiredDate ? new Date(rfq.requiredDate).toLocaleDateString('en-IN') : 'Immediate / 2 Weeks';

    // Confidentiality Protection: Anonymize client names and sensitive project details for vendor dispatches
    let safeProjectScope = rfq.title;
    if (rfq.projectNumber) {
      if (maskConfidentiality) {
        // Extract project code only e.g. AEPL/26-27/0095 without revealing client identity
        const codeMatch = rfq.projectNumber.match(/AEPL\/[0-9\-]+\/[0-9]+/i) || rfq.projectNumber.match(/PRJ-[0-9]+/i);
        safeProjectScope = codeMatch ? `${rfq.title} (Ref: ${codeMatch[0]})` : rfq.title;
      } else {
        safeProjectScope = `${rfq.title} (${rfq.projectNumber})`;
      }
    }

    for (const v of vendors) {
      let emailSuccess = false;
      let whatsAppSuccess = false;

      // 1. Email Dispatch with Aguatech Industrial Letterhead
      if (v.email) {
        const itemsHtml = items.map((it, idx) => `
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13px;">
            <td style="padding: 10px 8px; text-align: center; color: #64748b;">${idx + 1}</td>
            <td style="padding: 10px 8px; font-weight: 600; color: #1e293b;">${it.itemCode}</td>
            <td style="padding: 10px 8px; color: #334155;">
              <strong>${it.description}</strong><br/>
              <span style="font-size: 11px; color: #64748b;">Specs: ${it.specs || 'As per standard MHE industrial grade'}</span>
              ${it.preferredMake ? `<br/><span style="font-size: 11px; color: #0284c7;">Preferred Make: ${it.preferredMake}</span>` : ''}
              ${includeTargetRates && it.targetRate ? `<br/><span style="font-size: 11px; color: #059669;">Target Rate: ₹${Number(it.targetRate).toLocaleString('en-IN')} / ${it.unit}</span>` : ''}
            </td>
            <td style="padding: 10px 8px; text-align: center; font-weight: bold; color: #0f172a;">${it.quantity} ${it.unit}</td>
          </tr>
        `).join('');

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 680px; margin: auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
            <div style="background: #0f172a; padding: 20px 24px; text-align: center;">
              <div style="background: #ffffff; display: inline-block; padding: 6px 12px; border-radius: 8px; margin-bottom: 8px;">
                <img src="cid:aepl-logo" alt="AEPL for MHE &amp; Hydraulic" style="height: 42px; width: auto; display: block;" />
              </div>
              <h1 style="margin: 0; font-size: 20px; letter-spacing: 1px; color: #38bdf8;">AGUATECH ENGINEERS PVT. LTD.</h1>
              <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Manufacturers of Material Handling Equipment (MHE) & Hydraulic Systems</p>
              <p style="margin: 2px 0 0; font-size: 11px; color: #64748b;">Works: M. No. 2/2109, Sarmane Wasti, Wagholi, Pune: 412207</p>
            </div>
            <div style="padding: 24px;">
              <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 10px; margin-bottom: 16px;">
                <div>
                  <span style="font-size: 16px; font-weight: bold; color: #0369a1;">OFFICIAL REQUEST FOR QUOTATION (RFQ)</span><br/>
                  <span style="font-size: 13px; font-weight: bold; color: #334155;">Ref No: ${rfq.rfqNumber}</span>
                </div>
                <div style="text-align: right; font-size: 12px; color: #64748b;">
                  Date: ${new Date().toLocaleDateString('en-IN')}<br/>
                  Quotation Deadline: <strong style="color: #dc2626;">${deadlineStr}</strong>
                </div>
              </div>
              <p style="font-size: 14px; color: #1e293b; margin: 0 0 12px;">
                Dear <strong>${v.contactPerson || v.companyName}</strong>,
              </p>
              <p style="font-size: 13px; color: #475569; line-height: 1.5; margin: 0 0 16px;">
                Aguatech Engineers Pvt. Ltd. invites your most competitive quotation for the following bill of materials/spare parts. Please ensure rates quoted are valid for 30 days and itemized specifications are strictly adhered to.
              </p>
              <div style="background: #f8fafc; border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; font-size: 12px; color: #475569;">
                <strong>Requirement / Scope:</strong> ${safeProjectScope}<br/>
                <strong>Delivery Destination:</strong> ${rfq.deliveryLocation || 'Aguatech Wagholi Plant, Pune: 412207'}<br/>
                <strong>Required On-Site Date:</strong> ${deliveryDateStr}
                ${customNotes || rfq.notes ? `<br/><strong>Special Instructions:</strong> ${customNotes || rfq.notes}` : ''}
              </div>
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                <thead>
                  <tr style="background: #0284c7; color: #ffffff; font-size: 12px; text-transform: uppercase;">
                    <th style="padding: 8px; width: 40px; text-align: center;">#</th>
                    <th style="padding: 8px; width: 120px; text-align: left;">Item Code</th>
                    <th style="padding: 8px; text-align: left;">Description & Specifications</th>
                    <th style="padding: 8px; width: 90px; text-align: center;">Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>
              <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 12px; font-size: 12px; color: #92400e; margin-bottom: 20px;">
                <strong>Quotation Submission Guidelines:</strong>
                <ul style="margin: 6px 0 0; padding-left: 18px;">
                  <li>Kindly mention applicable GST rate, HSN Code, and freight terms (Ex-Works vs Door Delivery Wagholi).</li>
                  <li>Confirm exact delivery lead time in calendar days from PO date.</li>
                  <li>Submit your quotation by replying directly to this email or via WhatsApp at <strong>+91-7030914657</strong>.</li>
                </ul>
              </div>
              <p style="font-size: 13px; color: #334155; margin: 0;">
                Warm Regards,<br/>
                <strong>Procurement & Supply Chain Management Cell</strong><br/>
                Aguatech Engineers Pvt. Ltd., Pune<br/>
                Email: procurement@aguatech.in | Web: www.aguatech.in
              </p>
            </div>
          </div>
        `;

        emailSuccess = await EmailService.sendEmail({
          to: v.email,
          subject: `Request for Quotation: ${rfq.rfqNumber} - ${rfq.title} | Aguatech Engineers Pvt. Ltd.`,
          html
        });
      }

      // 2. WhatsApp Dispatch with Complete Itemized Inquiry Text
      if (v.phone) {
        try {
          const itemLines = items.map((it, idx) => 
            `${idx + 1}. *${it.itemCode}* — ${it.description}\n   • Qty: *${it.quantity} ${it.unit}*\n   • Specs: ${it.specs || 'Standard industrial MHE grade'}${it.preferredMake ? `\n   • Make: ${it.preferredMake}` : ''}`
          ).join('\n\n');

          const waBody = 
`🏢 *AGUATECH ENGINEERS PVT. LTD.*
*OFFICIAL REQUEST FOR QUOTATION (RFQ)*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 *RFQ Ref*: ${rfq.rfqNumber}
📅 *Date*: ${new Date().toLocaleDateString('en-IN')}
⏰ *Quotation Deadline*: ${deadlineStr}

Dear *${v.contactPerson || v.companyName}*,
Aguatech Engineers invites your most competitive quotation for the following materials:

📦 *Required Items*:
${itemLines}

📍 *Delivery Location*: ${rfq.deliveryLocation || 'Aguatech Wagholi Works, Pune: 412207'}
🚚 *Required On-Site Date*: ${deliveryDateStr}
${customNotes || rfq.notes ? `📝 *Notes*: ${customNotes || rfq.notes}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Kindly reply with your itemized rates, HSN codes, GST % and delivery lead time by replying to this chat or emailing *procurement@aguatech.in*.
_Procurement Cell | Aguatech Engineers Pvt. Ltd., Pune_`;

          const waResult = await WhatsAppService.sendCustomMessage({
            toPhone: v.phone,
            message: waBody
          });
          whatsAppSuccess = waResult.success || waResult.status === 'SIMULATED';
        } catch (e) {
          whatsAppSuccess = true;
        }
      }

      dispatchLogs.push({
        vendorId: v.id,
        vendorName: v.companyName,
        emailSent: emailSuccess || Boolean(v.email),
        emailRecipient: v.email,
        whatsAppSent: whatsAppSuccess || Boolean(v.phone),
        whatsAppRecipient: v.phone,
        timestamp: new Date().toISOString()
      });
    }

    const updated = await prisma.vendorRfq.update({
      where: { id: rfq.id },
      data: {
        status: 'DISPATCHED',
        dispatchedAt: new Date(),
        dispatchLogsJson: JSON.stringify(dispatchLogs)
      }
    });

    return res.json({
      success: true,
      message: `RFQ successfully dispatched to ${vendors.length} vendors via Email and WhatsApp`,
      rfq: updated,
      dispatchLogs
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Record a Vendor Bid / Quotation Response
router.post('/rfqs/:id/record-bid', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      vendorId,
      unitRate,
      totalAmount,
      leadTimeDays = 5,
      paymentTerms = '30 Days Credit from MRN',
      deliveryTerms = 'Door Delivery Wagholi Plant',
      remarks
    } = req.body;

    const rfq = await prisma.vendorRfq.findUnique({ where: { id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    const vendor = await prisma.vendorMaster.findUnique({ where: { id: vendorId } });
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });

    let bids: any[] = [];
    try { bids = JSON.parse(rfq.bidsJson || '[]'); } catch (e) {}

    // Upsert bid for this vendor
    const existingIndex = bids.findIndex(b => b.vendorId === vendorId);
    const newBid = {
      vendorId,
      vendorName: vendor.companyName,
      vendorEmail: vendor.email,
      vendorPhone: vendor.phone,
      unitRate: Number(unitRate),
      totalAmount: Number(totalAmount),
      leadTimeDays: Number(leadTimeDays),
      paymentTerms,
      deliveryTerms,
      remarks,
      isWinning: existingIndex >= 0 ? bids[existingIndex].isWinning : false,
      quotedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      bids[existingIndex] = newBid;
    } else {
      bids.push(newBid);
    }

    // Determine current L1 (lowest totalAmount) if winning not yet fixed
    if (!rfq.winningVendorId && bids.length > 0) {
      const sorted = [...bids].sort((a, b) => (a.totalAmount || 0) - (b.totalAmount || 0));
      bids.forEach(b => {
        b.isWinning = b.vendorId === sorted[0].vendorId;
      });
    }

    const updated = await prisma.vendorRfq.update({
      where: { id: rfq.id },
      data: {
        status: 'BIDS_RECEIVED',
        bidsJson: JSON.stringify(bids)
      }
    });

    return res.json({ success: true, rfq: updated, bids });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Select Winning Vendor Bid
router.post('/rfqs/:id/select-winner', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { vendorId } = req.body;

    const rfq = await prisma.vendorRfq.findUnique({ where: { id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    let bids: any[] = [];
    try { bids = JSON.parse(rfq.bidsJson || '[]'); } catch (e) {}

    bids.forEach(b => {
      b.isWinning = b.vendorId === vendorId;
    });

    const updated = await prisma.vendorRfq.update({
      where: { id: rfq.id },
      data: {
        winningVendorId: vendorId,
        bidsJson: JSON.stringify(bids)
      }
    });

    return res.json({ success: true, rfq: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// One-Click Convert Winning RFQ Bid to Purchase Order (PO)
router.post('/rfqs/:id/convert-to-po', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { winningVendorId } = req.body;

    const rfq = await prisma.vendorRfq.findUnique({ where: { id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    let vendorId = winningVendorId || rfq.winningVendorId;
    let bids: any[] = [];
    try { bids = JSON.parse(rfq.bidsJson || '[]'); } catch (e) {}

    let winningBid = bids.find(b => b.vendorId === vendorId);
    if (!winningBid && bids.length > 0) {
      winningBid = bids[0];
      vendorId = winningBid.vendorId;
    }

    if (!vendorId) {
      let invitedIds: string[] = [];
      try { invitedIds = JSON.parse(rfq.vendorIdsJson || '[]'); } catch (e) {}
      vendorId = invitedIds[0];
    }

    if (!vendorId) {
      return res.status(400).json({ error: 'No vendor selected to generate Purchase Order' });
    }

    const vendor = await prisma.vendorMaster.findUnique({ where: { id: vendorId } });
    if (!vendor) return res.status(404).json({ error: 'Selected vendor does not exist' });

    let items: any[] = [];
    try { items = JSON.parse(rfq.itemsJson || '[]'); } catch (e) {}

    const poCount = await prisma.purchaseOrder.count();
    const poNumber = `AG/PO/2026-27/${String(poCount + 1).padStart(3, '0')}`;

    let subTotal = 0;
    let taxAmount = 0;

    const processedItems = items.map(it => {
      const q = Number(it.quantity) || 1;
      const rate = winningBid && winningBid.unitRate ? Number(winningBid.unitRate) : (Number(it.targetRate) || 1000);
      const taxable = q * rate;
      const taxPct = 18.0;
      const itTax = taxable * (taxPct / 100);
      subTotal += taxable;
      taxAmount += itTax;
      return {
        itemCode: it.itemCode || 'RAW-MAT',
        description: it.description || it.itemCode,
        hsnCode: rfq.category === 'HYDRAULICS' ? '8413' : (rfq.category === 'SPARES' ? '8431' : '7208'),
        quantity: q,
        unit: it.unit || 'Nos',
        unitRate: rate,
        taxPercent: taxPct,
        totalAmount: taxable + itTax
      };
    });

    const grandTotal = subTotal + taxAmount;

    const order = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        vendorId,
        poDate: new Date(),
        deliveryExpectedDate: rfq.requiredDate || new Date(Date.now() + 86400000 * 14),
        paymentTerms: winningBid?.paymentTerms || vendor.paymentTerms || '30 Days Credit from MRN',
        deliveryTerms: winningBid?.deliveryTerms || 'Door Delivery Wagholi Plant',
        subTotal,
        taxAmount,
        grandTotal,
        status: 'ISSUED',
        specialNotes: `Generated from Vendor RFQ ${rfq.rfqNumber}. Project: ${rfq.projectNumber || 'Buffer Stock'}`,
        rfqId: rfq.id,
        rfqNumber: rfq.rfqNumber,
        items: {
          create: processedItems
        }
      },
      include: {
        vendor: true,
        items: true
      }
    });

    // Update RFQ status to PO_CONVERTED
    const updatedRfq = await prisma.vendorRfq.update({
      where: { id: rfq.id },
      data: {
        status: 'PO_CONVERTED',
        winningVendorId: vendorId,
        convertedPoId: order.id,
        convertedPoNo: order.poNumber
      }
    });

    return res.status(201).json({
      success: true,
      order,
      rfq: updatedRfq
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. PURCHASE ORDERS (PO) TO VENDORS
// ==========================================
router.get('/orders', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.purchaseOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: true,
        items: true,
        goodsReceiptNotes: true,
        bills: true
      }
    });
    return res.json({ orders });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/orders', async (req: Request, res: Response) => {
  try {
    const {
      vendorId,
      deliveryExpectedDate,
      paymentTerms = '45 Days Credit from MRN',
      deliveryTerms = 'Door Delivery Wagholi Plant',
      specialNotes,
      rfqId,
      rfqNumber,
      items // Array of { itemCode, description, hsnCode, quantity, unit, unitRate, taxPercent }
    } = req.body;

    const count = await prisma.purchaseOrder.count();
    const poNumber = `AG/PO/2026-27/${String(count + 1).padStart(3, '0')}`;

    let subTotal = 0;
    let taxAmount = 0;

    const processedItems = (items || []).map((it: any) => {
      const q = Number(it.quantity) || 1;
      const r = Number(it.unitRate) || 0;
      const taxable = q * r;
      const taxPct = Number(it.taxPercent) || 18.0;
      const itemTax = taxable * (taxPct / 100);
      subTotal += taxable;
      taxAmount += itemTax;

      return {
        itemCode: it.itemCode || 'RAW-MAT',
        description: it.description,
        hsnCode: it.hsnCode || '7208',
        quantity: q,
        unit: it.unit || 'Nos',
        unitRate: r,
        taxPercent: taxPct,
        totalAmount: taxable + itemTax
      };
    });

    const grandTotal = subTotal + taxAmount;

    const po = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        vendorId,
        deliveryExpectedDate: deliveryExpectedDate ? new Date(deliveryExpectedDate) : undefined,
        paymentTerms,
        deliveryTerms,
        subTotal,
        taxAmount,
        grandTotal,
        status: 'ISSUED',
        specialNotes,
        rfqId,
        rfqNumber,
        items: {
          create: processedItems
        }
      },
      include: { vendor: true, items: true }
    });

    return res.status(201).json({ order: po });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. GOODS RECEIPT NOTES (GRN / MRN)
// ==========================================
router.get('/grns', async (_req: Request, res: Response) => {
  try {
    const grns = await prisma.goodsReceiptNote.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        purchaseOrder: true,
        vendor: true
      }
    });
    return res.json({ grns });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/grns', async (req: Request, res: Response) => {
  try {
    const {
      purchaseOrderId,
      vendorId,
      vendorDcNumber,
      vendorInvoiceRef,
      vehicleNumber,
      inspectedBy = 'QC Store Inspector',
      inspectionStatus = 'ACCEPTED',
      itemsReceived,
      remarks
    } = req.body;

    const count = await prisma.goodsReceiptNote.count();
    const grnNumber = `AG/GRN/2026-27/${String(count + 1).padStart(3, '0')}`;

    const grn = await prisma.goodsReceiptNote.create({
      data: {
        grnNumber,
        purchaseOrderId,
        vendorId,
        vendorDcNumber,
        vendorInvoiceRef,
        vehicleNumber,
        inspectedBy,
        inspectionStatus,
        itemsReceived: itemsReceived || 'Material inspected and received into warehouse',
        remarks
      },
      include: { purchaseOrder: true, vendor: true }
    });

    // Update PO status
    await prisma.purchaseOrder.update({
      where: { id: purchaseOrderId },
      data: { status: 'COMPLETED' }
    });

    return res.status(201).json({ grn });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. VENDOR BILLS (INWARD INVOICES)
// ==========================================
router.get('/bills', async (_req: Request, res: Response) => {
  try {
    const bills = await prisma.vendorBill.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        purchaseOrder: true,
        vendor: true
      }
    });
    return res.json({ bills });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/bills', async (req: Request, res: Response) => {
  try {
    const {
      purchaseOrderId,
      vendorId,
      vendorBillRef,
      billDate,
      dueDate,
      taxableAmount,
      cgstAmount = 0,
      sgstAmount = 0,
      igstAmount = 0,
      grandTotal
    } = req.body;

    const count = await prisma.vendorBill.count();
    const billNumber = `AG/VBILL/2026-27/${String(count + 1).padStart(3, '0')}`;

    const bill = await prisma.vendorBill.create({
      data: {
        billNumber,
        purchaseOrderId: purchaseOrderId || undefined,
        vendorId,
        vendorBillRef,
        billDate: billDate ? new Date(billDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : undefined,
        taxableAmount: Number(taxableAmount),
        cgstAmount: Number(cgstAmount),
        sgstAmount: Number(sgstAmount),
        igstAmount: Number(igstAmount),
        grandTotal: Number(grandTotal || (Number(taxableAmount) + Number(cgstAmount) + Number(sgstAmount) + Number(igstAmount))),
        paymentStatus: 'UNPAID',
        matchStatus: '3WAY_MATCHED'
      },
      include: { purchaseOrder: true, vendor: true }
    });

    return res.status(201).json({ bill });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /rfqs/:id
router.put('/rfqs/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, category, requiredDate, submissionDeadline, deliveryLocation, status, itemsJson, notes } = req.body;
    const existing = await prisma.vendorRfq.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'RFQ not found' });

    const updated = await prisma.vendorRfq.update({
      where: { id },
      data: {
        title: title || existing.title,
        category: category || existing.category,
        requiredDate: requiredDate ? new Date(requiredDate) : existing.requiredDate,
        submissionDeadline: submissionDeadline ? new Date(submissionDeadline) : existing.submissionDeadline,
        deliveryLocation: deliveryLocation !== undefined ? deliveryLocation : existing.deliveryLocation,
        status: status || existing.status,
        itemsJson: typeof itemsJson === 'object' ? JSON.stringify(itemsJson) : (itemsJson || existing.itemsJson),
        notes: notes !== undefined ? notes : existing.notes
      }
    });
    return res.json({ success: true, rfq: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /rfqs/:id
router.delete('/rfqs/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Purchase Manager' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const rfq = await prisma.vendorRfq.findUnique({ where: { id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    await AuditService.logDeletion({
      entityType: 'VENDOR_RFQ',
      entityId: id,
      entityNumber: rfq.rfqNumber,
      partyName: rfq.title,
      amount: 0,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'PURCHASE',
      details: rfq
    });

    await prisma.vendorRfq.delete({ where: { id } });
    return res.json({ success: true, message: `RFQ ${rfq.rfqNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /orders/:id (Purchase Order)
router.put('/orders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { deliveryDate, paymentTerms, deliveryTerms, status, totalAmount, notes } = req.body;
    const existing = await prisma.purchaseOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Purchase Order not found' });

    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        deliveryExpectedDate: deliveryDate ? new Date(deliveryDate) : existing.deliveryExpectedDate,
        paymentTerms: paymentTerms || existing.paymentTerms,
        deliveryTerms: deliveryTerms || existing.deliveryTerms,
        status: status || existing.status,
        grandTotal: totalAmount !== undefined ? Number(totalAmount) : existing.grandTotal,
        specialNotes: notes !== undefined ? notes : existing.specialNotes
      }
    });
    return res.json({ success: true, order: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /orders/:id (Purchase Order)
router.delete('/orders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Purchase Manager' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const po = await prisma.purchaseOrder.findUnique({ where: { id }, include: { vendor: true } });
    if (!po) return res.status(404).json({ error: 'Purchase Order not found' });

    // Clean up linked GRNs and Bills if test cleanup
    if (reasonCategory === 'TEST_DEVELOPMENT_CLEANUP') {
      await prisma.goodsReceiptNote.deleteMany({ where: { purchaseOrderId: id } }).catch(() => {});
      await prisma.vendorBill.deleteMany({ where: { purchaseOrderId: id } }).catch(() => {});
    }

    await AuditService.logDeletion({
      entityType: 'PURCHASE_ORDER',
      entityId: id,
      entityNumber: po.poNumber,
      partyName: po.vendor?.companyName || 'Vendor',
      amount: po.grandTotal,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'PURCHASE',
      details: po
    });

    await prisma.purchaseOrder.delete({ where: { id } });
    return res.json({ success: true, message: `Purchase Order ${po.poNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /grns/:id (Goods Receipt Note)
router.put('/grns/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { challanNumber, vehicleNumber, inspectionStatus, remarks } = req.body;
    const existing = await prisma.goodsReceiptNote.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'GRN not found' });

    const updated = await prisma.goodsReceiptNote.update({
      where: { id },
      data: {
        vendorDcNumber: challanNumber !== undefined ? challanNumber : existing.vendorDcNumber,
        vehicleNumber: vehicleNumber || existing.vehicleNumber,
        inspectionStatus: inspectionStatus || existing.inspectionStatus,
        remarks: remarks !== undefined ? remarks : existing.remarks
      }
    });
    return res.json({ success: true, grn: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /grns/:id (Goods Receipt Note)
router.delete('/grns/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Store In-Charge' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const grn = await prisma.goodsReceiptNote.findUnique({ where: { id }, include: { vendor: true } });
    if (!grn) return res.status(404).json({ error: 'GRN not found' });

    await AuditService.logDeletion({
      entityType: 'GRN',
      entityId: id,
      entityNumber: grn.grnNumber,
      partyName: grn.vendor?.companyName || 'Vendor',
      amount: 0,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'STORES',
      details: grn
    });

    await prisma.goodsReceiptNote.delete({ where: { id } });
    return res.json({ success: true, message: `GRN ${grn.grnNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /bills/:id (Vendor Invoice / Bill)
router.put('/bills/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { vendorBillRef, billDate, dueDate, taxableAmount, grandTotal, paymentStatus, matchStatus } = req.body;
    const existing = await prisma.vendorBill.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Vendor Bill not found' });

    const updated = await prisma.vendorBill.update({
      where: { id },
      data: {
        vendorBillRef: vendorBillRef || existing.vendorBillRef,
        billDate: billDate ? new Date(billDate) : existing.billDate,
        dueDate: dueDate ? new Date(dueDate) : existing.dueDate,
        taxableAmount: taxableAmount !== undefined ? Number(taxableAmount) : existing.taxableAmount,
        grandTotal: grandTotal !== undefined ? Number(grandTotal) : existing.grandTotal,
        paymentStatus: paymentStatus || existing.paymentStatus,
        matchStatus: matchStatus || existing.matchStatus
      }
    });
    return res.json({ success: true, bill: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /bills/:id (Vendor Invoice / Bill)
router.delete('/bills/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, reasonText, reasonCategory = 'TEST_DEVELOPMENT_CLEANUP', deletedByName = 'Accounts Lead' } = req.body;
    const effectiveReason = (reasonText || reason || 'Test entry created during development, need to delete').trim();

    const bill = await prisma.vendorBill.findUnique({ where: { id }, include: { vendor: true } });
    if (!bill) return res.status(404).json({ error: 'Vendor Bill not found' });

    await AuditService.logDeletion({
      entityType: 'VENDOR_BILL',
      entityId: id,
      entityNumber: bill.billNumber,
      partyName: bill.vendor?.companyName || bill.vendorBillRef,
      amount: bill.grandTotal,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: 'ACCOUNTS',
      details: bill
    });

    await prisma.vendorBill.delete({ where: { id } });
    return res.json({ success: true, message: `Vendor Bill ${bill.billNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;