import { prisma } from '../db';

async function check() {
  const count = await prisma.lead.count();
  console.log('Total leads count in DB:', count);

  const latestByInquiryDate = await prisma.lead.findMany({
    orderBy: { inquiryDate: 'desc' },
    take: 5,
    select: { id: true, buyerName: true, inquiryDate: true, createdAt: true, source: true, productName: true }
  });
  console.log('Latest 5 by inquiryDate:', latestByInquiryDate);

  const latestByCreatedAt = await prisma.lead.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, buyerName: true, inquiryDate: true, createdAt: true, source: true, productName: true }
  });
  console.log('Latest 5 by createdAt:', latestByCreatedAt);

  const novLeads = await prisma.lead.count({
    where: {
      inquiryDate: { gte: new Date('2026-10-01') }
    }
  });
  console.log('Leads since 2026-10-01:', novLeads);
}

check().catch(console.error).finally(() => prisma.$disconnect());

