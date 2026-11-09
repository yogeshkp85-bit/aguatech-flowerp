import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { EmailService } from '../services/emailService';
import { WhatsAppService } from '../services/whatsappService';

const router = Router();

// ==========================================
// SEEDING DEFAULT REALISTIC AGUATECH SCHEDULES
// ==========================================
async function ensureDefaultScheduleTasks() {
  const count = await prisma.scheduleTask.count();
  if (count === 0) {
    const today = new Date();
    const getFutureDate = (days: number, hour: number, minute: number = 0) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      d.setHours(hour, minute, 0, 0);
      return d;
    };

    const seedTasks = [
      {
        taskNumber: 'SCH-2026-001',
        title: 'Customer Plant Visit & Mast Height Measurement',
        category: 'SALES_VISIT',
        department: 'SALES',
        customerName: 'Haldiram Foods International Ltd.',
        customerPhone: '+91-9822301760',
        customerEmail: 'purchase.pune@haldiram.com',
        location: 'Haldiram Warehouse Depot, Wagholi / Hadapsar, Pune',
        startDate: getFutureDate(1, 10, 30),
        endDate: getFutureDate(1, 12, 0),
        allDay: false,
        priority: 'HIGH',
        status: 'SCHEDULED',
        assignedToName: 'Yogiraj Burase',
        notes: 'Study warehouse clear ceiling height, rack beam levels, and floor gradient for 1.5T electric reach stacker.'
      },
      {
        taskNumber: 'SCH-2026-002',
        title: 'Q2 AMC Preventive Maintenance Visit (2 Scissor Lifts)',
        category: 'AMC_SERVICE_VISIT',
        department: 'SERVICE',
        customerName: 'NLMK India Service Center Pvt. Ltd.',
        customerPhone: '+91-9890123488',
        customerEmail: 'plant.maint@nlmk.com',
        location: 'NLMK Industrial Facility, Chakan MIDC Phase 2',
        startDate: getFutureDate(2, 9, 0),
        endDate: getFutureDate(2, 13, 0),
        allDay: false,
        priority: 'HIGH',
        status: 'SCHEDULED',
        assignedToName: 'Ramesh Patil (Field Service Lead)',
        notes: 'Quarterly hydraulic oil filter replacement, cylinder seal inspection, pressure valve calibration, and mast lubrication.'
      },
      {
        taskNumber: 'SCH-2026-003',
        title: 'Full Electric Stacker Product Demo & Trial',
        category: 'CLIENT_MEETING',
        department: 'SALES',
        customerName: 'Emerson Process Management Innovation Center',
        customerPhone: '+91-9822055667',
        customerEmail: 'procurement@emerson.com',
        location: 'Emerson R&D Tech Park, Hinjewadi Phase 2, Pune',
        startDate: getFutureDate(3, 14, 0),
        endDate: getFutureDate(3, 15, 30),
        allDay: false,
        priority: 'MEDIUM',
        status: 'SCHEDULED',
        assignedToName: 'Pratiksha Chafe',
        notes: 'Demonstrate walkie stacker dual-tandem wheel maneuverability and battery duty cycle to logistics head.'
      },
      {
        taskNumber: 'SCH-2026-004',
        title: 'Critical Hydraulic Breakdown Call: Pressure Drop on Goods Lift',
        category: 'BREAKDOWN_SERVICE',
        department: 'SERVICE',
        customerName: 'Tata AutoComp Systems Ltd.',
        customerPhone: '+91-9822014455',
        customerEmail: 'maint@tataautocomp.com',
        location: 'Tata AutoComp Plant 4, Bhosari MIDC, Pune',
        startDate: getFutureDate(0, 15, 0),
        endDate: getFutureDate(0, 17, 30),
        allDay: false,
        priority: 'CRITICAL',
        status: 'IN_PROGRESS',
        assignedToName: 'Suresh Rao (Service Engineer)',
        notes: 'Reported symptom: Lift stops midway under full 2T load. Technician carrying emergency seal kit and Bucher relief valve.'
      },
      {
        taskNumber: 'SCH-2026-005',
        title: 'Commercial Quotation Review Meeting (3 Units Goods Lift)',
        category: 'CLIENT_MEETING',
        department: 'SALES',
        customerName: 'Yanvior Controls Pvt. Ltd.',
        customerPhone: '+91-9890234567',
        customerEmail: 'yanvior.projects@yanvior.com',
        location: 'Aguatech Corporate Office / Wagholi Plant',
        startDate: getFutureDate(4, 11, 0),
        endDate: getFutureDate(4, 12, 30),
        allDay: false,
        priority: 'HIGH',
        status: 'SCHEDULED',
        assignedToName: 'Yogesh Patil (Sales Manager)',
        notes: 'Finalize payment milestones (50% advance, 50% against PDI) and commit delivery timeline of 4 weeks.'
      },
      {
        taskNumber: 'SCH-2026-006',
        title: 'PDI Factory Load Test & Customer Handover Checkpoint',
        category: 'INTERNAL_REVIEW',
        department: 'PRODUCTION',
        customerName: 'Kalyani Technoforge Ltd.',
        customerPhone: '+91-9844012399',
        customerEmail: 'qa@kalyanitechno.com',
        location: 'Aguatech Wagholi Plant Testing Bay',
        startDate: getFutureDate(5, 11, 30),
        endDate: getFutureDate(5, 13, 0),
        allDay: false,
        priority: 'HIGH',
        status: 'SCHEDULED',
        assignedToName: 'Factory QC Inspector & Production Lead',
        notes: 'Execute 125% overload test (3750 Kg) for 30 minutes. Verify zero cylinder creep and issue formal PDI certificate.'
      }
    ];

    for (const t of seedTasks) {
      await prisma.scheduleTask.create({ data: t });
    }
  }
}

// ==========================================
// 1. GET ALL SCHEDULED TASKS & AGGREGATE SYSTEM EVENTS
// ==========================================
router.get('/tasks', async (req: Request, res: Response) => {
  try {
    await ensureDefaultScheduleTasks();

    const { department, category, assignedToId, status } = req.query;

    const where: any = {};
    if (department && department !== 'ALL') where.department = String(department);
    if (category && category !== 'ALL') where.category = String(category);
    if (assignedToId && assignedToId !== 'ALL') where.assignedToId = String(assignedToId);
    if (status && status !== 'ALL') where.status = String(status);

    const manualTasks = await prisma.scheduleTask.findMany({
      where,
      orderBy: { startDate: 'asc' }
    });

    // Also pull active AMC scheduled visits and merge seamlessly
    const amcs = await prisma.amcContract.findMany({
      where: { renewalStatus: { not: 'EXPIRED' } },
      select: {
        id: true,
        contractNumber: true,
        customerName: true,
        customerPhone: true,
        visitScheduleJson: true,
        machineSerial: { select: { serialNumber: true } }
      }
    });

    const aggregatedAmcTasks: any[] = [];
    amcs.forEach(amc => {
      try {
        if (amc.visitScheduleJson) {
          const schedule = JSON.parse(amc.visitScheduleJson);
          if (Array.isArray(schedule)) {
            schedule.forEach((v: any, idx: number) => {
              if (v.plannedDate) {
                aggregatedAmcTasks.push({
                  id: `amc-visit-${amc.id}-${idx}`,
                  taskNumber: `${amc.contractNumber}-V${idx + 1}`,
                  title: `AMC PM Visit ${v.quarter || `Visit ${idx + 1}`}`,
                  category: 'AMC_SERVICE_VISIT',
                  department: 'SERVICE',
                  customerName: amc.customerName,
                  customerPhone: amc.customerPhone,
                  location: 'Customer Plant Site',
                  startDate: new Date(v.plannedDate),
                  endDate: new Date(new Date(v.plannedDate).getTime() + 4 * 3600000),
                  allDay: false,
                  priority: 'HIGH',
                  status: v.status || 'SCHEDULED',
                  assignedToName: v.engineer || 'Field Service Team',
                  notes: `Preventive maintenance visit against AMC Contract ${amc.contractNumber}. Serial: ${amc.machineSerial?.serialNumber || 'Fleet'}`,
                  isSystemGenerated: true
                });
              }
            });
          }
        }
      } catch (e) {}
    });

    // Pull open Service Tickets and merge as breakdown tasks
    const tickets = await prisma.serviceTicket.findMany({
      where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] } },
      take: 20
    });

    const aggregatedTicketTasks: any[] = tickets.map(t => ({
      id: `ticket-${t.id}`,
      taskNumber: t.ticketNumber,
      title: `Breakdown Call: ${t.issueDescription.slice(0, 40)}...`,
      category: 'BREAKDOWN_SERVICE',
      department: 'SERVICE',
      customerName: t.customerName,
      customerPhone: t.customerPhone,
      location: 'Customer Factory Site',
      startDate: t.createdAt,
      endDate: new Date(new Date(t.createdAt).getTime() + 3 * 3600000),
      allDay: false,
      priority: t.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
      status: t.status === 'OPEN' ? 'SCHEDULED' : t.status,
      assignedToName: t.technicianName || 'Service Engineer',
      notes: t.issueDescription,
      isSystemGenerated: true
    }));

    // Combine manual tasks with system-generated AMC & Breakdown schedules
    const allTasks = [...manualTasks, ...aggregatedAmcTasks, ...aggregatedTicketTasks];
    allTasks.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    return res.json({ tasks: allTasks });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. CREATE NEW MEETING / VISIT / TASK
// ==========================================
router.post('/tasks', async (req: Request, res: Response) => {
  try {
    const {
      title,
      category = 'SALES_VISIT',
      department = 'SALES',
      customerName,
      customerPhone,
      customerEmail,
      location,
      startDate,
      endDate,
      allDay = false,
      priority = 'MEDIUM',
      assignedToName,
      assignedToId,
      notes,
      sendInviteEmail = false,
      sendWhatsAppNotice = false
    } = req.body;

    if (!title || !startDate) {
      return res.status(400).json({ error: 'Title and scheduled start date are required' });
    }

    const count = await prisma.scheduleTask.count();
    const taskNumber = `SCH-2026-${String(count + 1).padStart(3, '0')}`;

    const parsedStart = new Date(startDate);
    const parsedEnd = endDate ? new Date(endDate) : new Date(parsedStart.getTime() + 2 * 3600000);

    const task = await prisma.scheduleTask.create({
      data: {
        taskNumber,
        title,
        category,
        department,
        customerName,
        customerPhone,
        customerEmail,
        location,
        startDate: parsedStart,
        endDate: parsedEnd,
        allDay: Boolean(allDay),
        priority,
        status: 'SCHEDULED',
        assignedToName,
        assignedToId,
        notes
      }
    });

    // Optional Notification Dispatch
    if (sendInviteEmail && customerEmail) {
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
          <div style="background: #0f172a; padding: 20px; text-align: center; color: #ffffff;">
            <h2 style="margin: 0; color: #38bdf8;">AGUATECH ENGINEERS PVT. LTD.</h2>
            <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Appointment & Visit Confirmation Schedule</p>
          </div>
          <div style="padding: 24px; background: #ffffff; color: #1e293b;">
            <p style="font-size: 14px; margin-top: 0;">Dear <strong>${customerName || 'Valued Customer'}</strong>,</p>
            <p style="font-size: 13px; color: #475569;">
              This is to confirm our scheduled appointment with you as detailed below:
            </p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; margin: 16px 0; font-size: 13px;">
              <strong>Subject / Purpose:</strong> ${title}<br/>
              <strong>Date & Time:</strong> ${parsedStart.toLocaleString('en-IN')}<br/>
              <strong>Location:</strong> ${location || 'Customer Facility / Aguatech Works'}<br/>
              <strong>Aguatech Representative:</strong> ${assignedToName || 'Application Engineer'}<br/>
              ${notes ? `<strong>Agenda:</strong> ${notes}` : ''}
            </div>
            <p style="font-size: 12px; color: #64748b;">
              For any schedule changes or queries, please call us directly at <strong>+91-7030914657</strong> or email <strong>marketing@aguatech.in</strong>.
            </p>
          </div>
        </div>
      `;

      EmailService.sendEmail({
        to: customerEmail,
        subject: `Scheduled Appointment: ${title} | Aguatech Engineers`,
        html: emailHtml
      }).catch(() => {});
    }

    if (sendWhatsAppNotice && customerPhone) {
      const waMsg = 
`*AGUATECH ENGINEERS PVT. LTD. - SCHEDULED APPOINTMENT*
Ref: *${taskNumber}*

Dear *${customerName || 'Sir/Madam'}*,
This is to confirm our upcoming scheduled appointment:
📋 *Subject:* ${title}
📅 *Date & Time:* ${parsedStart.toLocaleString('en-IN')}
📍 *Location:* ${location || 'Customer Facility / Aguatech Works'}
👤 *Engineer:* ${assignedToName || 'Technical Team'}

Thank you!
Aguatech Engineers Pvt. Ltd. (Pune) | +91-7030914657`;

      WhatsAppService.sendInstantIntroductoryWhatsApp({
        toPhone: customerPhone,
        buyerName: customerName || 'Customer',
        productName: title,
        source: 'Schedule Calendar'
      }).catch(() => {});
    }

    return res.status(201).json({ success: true, task });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. UPDATE / RESCHEDULE / COMPLETE TASK
// ==========================================
router.patch('/tasks/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, startDate, endDate, notes, priority, assignedToName } = req.body;

    const task = await prisma.scheduleTask.update({
      where: { id },
      data: {
        status: status || undefined,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        notes: notes !== undefined ? notes : undefined,
        priority: priority || undefined,
        assignedToName: assignedToName || undefined
      }
    });

    return res.json({ success: true, task });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. DELETE TASK
// ==========================================
router.delete('/tasks/:id', async (req: Request, res: Response) => {
  try {
    await prisma.scheduleTask.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Scheduled task removed' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;

