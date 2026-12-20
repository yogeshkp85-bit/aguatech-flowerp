import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { EmailService } from '../services/emailService';
import { EmailThreadService } from '../services/emailThreadService';
import { syncSalesOrderToKeyline } from './reports';
import { DispatchQueueService } from '../services/dispatchQueueService';
import { AuditService } from '../services/auditService';
import { ImapPollerService } from '../services/imapPoller';
import { QuotationPdfService } from '../services/quotationPdfService';
import { DocumentEmailTemplate } from '../services/documentEmailTemplate';
import { UserMailboxService } from '../services/userMailboxService';
import fs from 'fs';
import path from 'path';

const router = Router();

/**
 * Resolve Option B personal sender credentials + CC list for both lead-linked AND standalone quotations.
 */
async function resolveQuotationSenderAndCc(options: {
  quote: any;
  parsedSpecs: Record<string, any>;
  rawCc: string;
  selectedSenderUserId?: string;
  bodySenderUserId?: string;
  bodySenderEmail?: string;
  bodySenderName?: string;
  defaultFromEmail: string;
  normalizeEmailList: (input?: string) => string;
}) {
  const {
    quote,
    parsedSpecs,
    rawCc,
    selectedSenderUserId,
    bodySenderUserId,
    bodySenderEmail,
    bodySenderName,
    defaultFromEmail,
    normalizeEmailList
  } = options;

  if (selectedSenderUserId === 'INFO_FALLBACK') {
    const resolvedSender = await UserMailboxService.resolveSenderForUser({
      fallbackFromEmail: defaultFromEmail,
      fallbackSenderName: bodySenderName || 'Aguatech Engineers Pvt. Ltd.'
    });
    return { resolvedSender, finalCc: rawCc };
  }

  const candidates: Array<{ userId?: string; email?: string }> = [];
  if (typeof selectedSenderUserId === 'string' && selectedSenderUserId.trim()) {
    candidates.push({ userId: selectedSenderUserId.trim() });
  }
  candidates.push(
    {
      userId: quote.lead?.assignedUser?.id || quote.lead?.assignedUserId || undefined,
      email: quote.lead?.assignedUser?.email?.trim() || undefined
    },
    {
      userId: typeof bodySenderUserId === 'string' && bodySenderUserId.trim() ? bodySenderUserId.trim() : undefined,
      email: typeof bodySenderEmail === 'string' && bodySenderEmail.trim() ? bodySenderEmail.trim() : undefined
    },
    {
      userId: parsedSpecs.salesRepId || parsedSpecs.createdByUserId || undefined,
      email: parsedSpecs.salesRepEmail || undefined
    }
  );

  // Fallback name match if standalone quote only carried createdByName / senderName
  const fallbackName = String(parsedSpecs.createdByName || bodySenderName || '').trim();
  if (
    fallbackName &&
    !/^(sales operations|aguatech sales team|sales engineering team)$/i.test(fallbackName)
  ) {
    const byName = await prisma.user.findFirst({
      where: { isActive: true, name: { equals: fallbackName } },
      select: { id: true, email: true }
    }).catch(() => null);
    if (byName) {
      candidates.push({ userId: byName.id, email: byName.email });
    }
  }

  // If Admin account (admin@aguatech.in / Y K Patil) is sending a standalone quote without its own App Password,
  // allow seamless fallback to Yogesh Patil's connected marketing@aguatech.in mailbox.
  if (
    String(bodySenderEmail || '').trim().toLowerCase() === 'admin@aguatech.in' ||
    /^y\s*k\s*patil$/i.test(fallbackName)
  ) {
    candidates.push({ email: 'marketing@aguatech.in' });
  }

  let resolvedSender = await UserMailboxService.resolveSenderForUser({
    fallbackFromEmail: defaultFromEmail,
    fallbackSenderName: bodySenderName || 'Aguatech Engineers Pvt. Ltd.'
  });

  for (const cand of candidates) {
    if (!cand.userId && !cand.email) continue;
    const attempt = await UserMailboxService.resolveSenderForUser({
      userId: cand.userId,
      email: cand.email,
      fallbackFromEmail: defaultFromEmail,
      fallbackSenderName: bodySenderName || 'Aguatech Engineers Pvt. Ltd.'
    });
    if (attempt.usePersonal) {
      resolvedSender = attempt;
      break;
    }
  }

  let finalCc = rawCc;
  if (resolvedSender.usePersonal) {
    const personalLower = resolvedSender.email.toLowerCase();
    const ccParts = normalizeEmailList(rawCc)
      .split(/[;,]+/)
      .map((e) => e.trim())
      .filter((e) => e && e.toLowerCase() !== personalLower);
    if (personalLower !== defaultFromEmail.toLowerCase() && !ccParts.some((e) => e.toLowerCase() === defaultFromEmail.toLowerCase())) {
      ccParts.unshift(defaultFromEmail);
    }
    if (personalLower !== 'marketing@aguatech.in' && !ccParts.some((e) => e.toLowerCase() === 'marketing@aguatech.in')) {
      ccParts.push('marketing@aguatech.in');
    }
    finalCc = ccParts.join(', ');
  }

  return { resolvedSender, finalCc };
}

/**
 * Filter out internal (@aguatech.in) and marketplace-masked (noreply/tradeindia/indiamart) emails
 * so only genuine customer email addresses are saved to Plant / Contact Masters.
 */
function extractRealCustomerEmails(input?: string | null): string[] {
  if (!input) return [];
  const parts = String(input)
    .split(/[;,\s]+/)
    .map((e) => e.trim())
    .filter((e) => e.length > 3 && e.includes('@'));
  const seen = new Set<string>();
  const result: string[] = [];
  for (const email of parts) {
    const lower = email.toLowerCase();
    if (
      lower.endsWith('@aguatech.in') ||
      lower.includes('noreply') ||
      lower.includes('no-reply') ||
      lower.includes('tradeindia.com') ||
      lower.includes('indiamart.com')
    ) {
      continue;
    }
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(email);
    }
  }
  return result;
}

function mergeEmailStrings(...inputs: Array<string | null | undefined>): { merged: string; list: string[]; added: string[] } {
  const existingList: string[] = [];
  const seen = new Set<string>();
  const firstInput = inputs[0];
  for (const em of extractRealCustomerEmails(firstInput)) {
    const lower = em.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      existingList.push(em);
    }
  }

  const list = [...existingList];
  const added: string[] = [];
  for (let i = 1; i < inputs.length; i++) {
    for (const em of extractRealCustomerEmails(inputs[i])) {
      const lower = em.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        list.push(em);
        added.push(em);
      }
    }
  }
  return { merged: list.join(', '), list, added };
}

/**
 * Automatically save newly shared customer email IDs and connect them to the specific Plant
 * (CustomerShippingAddress) + CustomerContactPerson for future selection-based communication.
 */
async function syncSentEmailsToCustomerPlant(options: {
  quote: any;
  targetEmail: string;
  shippingAddressId?: string | null;
  plantName?: string | null;
  createCustomerIfMissing?: boolean;
}) {
  const { quote, targetEmail, shippingAddressId, plantName, createCustomerIfMissing = true } = options;
  const realEmails = extractRealCustomerEmails(targetEmail);
  const requestedPlantName = (plantName || quote.plantName || '').trim();
  const requestedPlantId = (shippingAddressId || quote.shippingAddressId || '').trim();

  if (realEmails.length === 0 && !requestedPlantName && !requestedPlantId) {
    return null;
  }

  const cleanCompany = (quote.customerCompany || quote.customerName || '').trim();
  if (!cleanCompany) return null;

  // 1. Resolve CustomerMaster
  let customer: any = null;
  if (quote.customerId) {
    customer = await prisma.customerMaster.findUnique({
      where: { id: quote.customerId },
      include: { shippingAddresses: true, contactPersons: true }
    });
  }
  if (!customer) {
    const allCusts = await prisma.customerMaster.findMany({
      include: { shippingAddresses: true, contactPersons: true }
    });
    const compLower = cleanCompany.toLowerCase();
    const phoneDigits = String(quote.customerPhone || '').replace(/\D/g, '').slice(-10);
    customer =
      allCusts.find((c) => (c.companyName || '').trim().toLowerCase() === compLower) ||
      (phoneDigits.length >= 10
        ? allCusts.find((c) => String(c.phone || '').replace(/\D/g, '').slice(-10) === phoneDigits)
        : undefined) ||
      null;
  }

  if (!customer) {
    if (!createCustomerIfMissing) return null;
    const count = await prisma.customerMaster.count();
    const customerCode = `CUST-${String(count + 1).padStart(3, '0')}`;
    const addrParts = String(quote.customerAddress || '').split(',').map((s: string) => s.trim()).filter(Boolean);
    customer = await prisma.customerMaster.create({
      data: {
        customerCode,
        companyName: cleanCompany,
        contactPerson: quote.customerName || cleanCompany,
        email: realEmails[0] || undefined,
        phone: quote.customerPhone || 'N/A',
        gstin: quote.customerGst || undefined,
        billingAddress: quote.customerAddress || 'Pune, Maharashtra',
        city: addrParts[1] || addrParts[0] || 'Pune',
        state: 'Maharashtra',
        stateCode: quote.stateCode || 'MH',
        paymentTerms: quote.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI'
      },
      include: { shippingAddresses: true, contactPersons: true }
    });
  } else if (!customer.email && realEmails[0]) {
    customer = await prisma.customerMaster.update({
      where: { id: customer.id },
      data: { email: realEmails[0] },
      include: { shippingAddresses: true, contactPersons: true }
    });
  }

  // 2. Resolve or create target Plant (CustomerShippingAddress)
  const existingPlants: any[] = customer.shippingAddresses || [];
  let plant: any = null;

  if (requestedPlantId) {
    plant = existingPlants.find((p) => p.id === requestedPlantId) || null;
  }
  if (!plant && requestedPlantName) {
    const reqLower = requestedPlantName.toLowerCase();
    plant = existingPlants.find((p) => (p.plantName || '').trim().toLowerCase() === reqLower) || null;
    if (!plant) {
      plant = await prisma.customerShippingAddress.create({
        data: {
          customerId: customer.id,
          plantName: requestedPlantName,
          address: quote.customerAddress || customer.billingAddress || requestedPlantName,
          city: customer.city || 'Pune',
          state: customer.state || 'Maharashtra',
          stateCode: quote.stateCode || customer.stateCode || 'MH',
          branchGstin: quote.customerGst || customer.gstin || undefined,
          siteContactName: quote.customerName || customer.contactPerson || undefined,
          sitePhone: quote.customerPhone || customer.phone || undefined,
          plantEmails: realEmails.join(', ') || null,
          isDefault: existingPlants.length === 0
        }
      });
    }
  }
  if (!plant) {
    plant = existingPlants.find((p) => p.isDefault) || existingPlants[0] || null;
    if (!plant) {
      plant = await prisma.customerShippingAddress.create({
        data: {
          customerId: customer.id,
          plantName: 'Primary Works / Plant Site',
          address: quote.customerAddress || customer.billingAddress || 'Primary Plant',
          city: customer.city || 'Pune',
          state: customer.state || 'Maharashtra',
          stateCode: quote.stateCode || customer.stateCode || 'MH',
          branchGstin: quote.customerGst || customer.gstin || undefined,
          siteContactName: quote.customerName || customer.contactPerson || undefined,
          sitePhone: quote.customerPhone || customer.phone || undefined,
          plantEmails: realEmails.join(', ') || null,
          isDefault: true
        }
      });
    }
  }

  // 3. Merge newly sent emails into plant.plantEmails
  const { merged, list, added } = mergeEmailStrings(plant.plantEmails, realEmails.join(', '));
  if (merged && (merged !== (plant.plantEmails || '') || added.length > 0)) {
    plant = await prisma.customerShippingAddress.update({
      where: { id: plant.id },
      data: { plantEmails: merged }
    });
  }

  // 4. Connect each email to CustomerContactPerson for this specific plant
  const existingContacts: any[] = customer.contactPersons || [];
  for (const em of realEmails) {
    const emLower = em.toLowerCase();
    const matchedContact = existingContacts.find(
      (cp) => (cp.email || '').trim().toLowerCase() === emLower && (!cp.shippingAddressId || cp.shippingAddressId === plant.id)
    );
    if (matchedContact && !matchedContact.shippingAddressId) {
      await prisma.customerContactPerson.update({
        where: { id: matchedContact.id },
        data: {
          shippingAddressId: plant.id,
          plantName: plant.plantName
        }
      }).catch(() => {});
    } else if (!matchedContact) {
      const contactExistsOnAnyPlant = existingContacts.some(
        (cp) => (cp.email || '').trim().toLowerCase() === emLower && cp.shippingAddressId === plant.id
      );
      if (!contactExistsOnAnyPlant) {
        const localName = em.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        await prisma.customerContactPerson.create({
          data: {
            customerId: customer.id,
            shippingAddressId: plant.id,
            plantName: plant.plantName,
            name: quote.customerName && realEmails.length === 1 ? quote.customerName : localName,
            designation: 'Plant / Procurement Contact',
            department: 'PROCUREMENT',
            phone: quote.customerPhone || plant.sitePhone || customer.phone || 'N/A',
            email: em,
            isPrimary: existingContacts.length === 0 && list[0]?.toLowerCase() === emLower
          }
        }).catch(() => {});
      }
    }
  }

  // 5. Link Quotation back to CustomerMaster + Plant + merged customer emails
  const quoteMergedEmails = mergeEmailStrings(quote.customerEmail, realEmails.join(', '));
  await prisma.quotation.update({
    where: { id: quote.id },
    data: {
      customerId: customer.id,
      shippingAddressId: plant.id,
      plantName: plant.plantName,
      ...(quoteMergedEmails.merged ? { customerEmail: quoteMergedEmails.merged } : {})
    }
  }).catch(() => {});

  return {
    customerId: customer.id,
    customerCode: customer.customerCode,
    shippingAddressId: plant.id,
    plantName: plant.plantName,
    plantEmails: list,
    newlyAddedEmails: added
  };
}

// GET all quotations
router.get('/', async (_req: Request, res: Response) => {
  try {
    const quotations = await prisma.quotation.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: true } },
        lead: {
          include: {
            assignedUser: {
              select: { id: true, name: true, email: true, role: true, designation: true }
            }
          }
        },
        customer: {
          include: {
            shippingAddresses: true,
            contactPersons: true
          }
        },
        salesOrder: true
      }
    });
    return res.json({ quotations });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper: Build an OS-safe, professional quotation PDF filename formatted as: <QuotationNumber>_<CustomerCompany>.pdf
export function buildSafeQuotationPdfFilename(quote: {
  quotationNumber?: string | null;
  customerCompany?: string | null;
  customerName?: string | null;
  customer?: { companyName?: string | null; name?: string | null } | null;
  lead?: { companyName?: string | null; buyerName?: string | null } | null;
}): string {
  const qNum = (quote.quotationNumber || 'Quotation')
    .replace(/[\/\\]/g, '-')
    .replace(/[:*?"<>|]/g, '')
    .trim();

  // Pick company name in priority: quote.customerCompany > quote.customer?.companyName > quote.lead?.companyName > customerName
  const rawCompany = (
    quote.customerCompany ||
    quote.customer?.companyName ||
    quote.lead?.companyName ||
    quote.customerName ||
    quote.customer?.name ||
    quote.lead?.buyerName ||
    ''
  ).trim();

  // Clean company name: remove invalid filename characters (\ / : * ? " < > |), normalize spaces
  const safeCompany = rawCompany
    .replace(/[\/\\:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (safeCompany) {
    return `${qNum}_${safeCompany}.pdf`;
  }
  return `${qNum}.pdf`;
}

// Helper: Validate & normalize optional user-uploaded photos / drawings / files attached to quotation emails
function parseExtraEmailAttachments(rawList: any): Array<{
  filename: string;
  contentBase64: string;
  buffer: Buffer;
  contentType: string;
}> {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  const MAX_FILES = 10;
  const MAX_TOTAL_BYTES = 16 * 1024 * 1024; // 16 MB raw (leaves headroom under Gmail's 25 MB limit)

  const parsed: Array<{ filename: string; contentBase64: string; buffer: Buffer; contentType: string }> = [];
  let totalBytes = 0;

  for (const item of rawList.slice(0, MAX_FILES)) {
    if (!item || typeof item.contentBase64 !== 'string' || !item.filename) continue;
    // Strip optional data URL prefix if present
    const cleanB64 = item.contentBase64.replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanB64) continue;

    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length === 0) continue;
    if (totalBytes + buf.length > MAX_TOTAL_BYTES) {
      throw new Error('Total attached photos/files exceed 16 MB limit for Gmail delivery.');
    }
    totalBytes += buf.length;

    const safeName = path.basename(String(item.filename))
      .replace(/[\\/:*?"<>|]/g, '_')
      .trim() || `attachment-${parsed.length + 1}`;
    const contentType = String(item.contentType || 'application/octet-stream').trim();

    parsed.push({
      filename: safeName,
      contentBase64: buf.toString('base64'),
      buffer: buf,
      contentType
    });
  }

  return parsed;
}

// Helper: Compute a guaranteed unique sequential quotation number
export async function getGuaranteedUniqueQuotationNumber(requestedNum?: string): Promise<string> {
  const allQuotes = await prisma.quotation.findMany({
    select: { quotationNumber: true }
  });
  const existingSet = new Set(
    allQuotes.map((q) => (q.quotationNumber || '').toUpperCase().trim()).filter(Boolean)
  );

  // Only treat requestedNum as an explicit fixed number if it has ending digits (e.g. AEPL-26-CE-0394)
  // If it is just a series prefix or template (e.g. 'AEPL-26-CE-', 'AEPL/26/CE-', 'AG/QT/'), calculate the next running serial!
  const isCompleteNumber = requestedNum && typeof requestedNum === 'string' && /\d+$/i.test(requestedNum.trim());
  if (isCompleteNumber) {
    const trimmed = requestedNum.trim();
    if (!existingSet.has(trimmed.toUpperCase())) {
      return trimmed;
    }
  }

  // Determine series preference
  const isAgSeries = requestedNum && /QT\//i.test(requestedNum);
  const isSrvSeries = requestedNum && /SRV/i.test(requestedNum);

  if (isAgSeries) {
    let maxAgNum = 0;
    for (const q of allQuotes) {
      const match = (q.quotationNumber || '').match(/QT\/.*?(\d+)$/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (!isNaN(n) && n > maxAgNum) maxAgNum = n;
      }
    }
    let candidate = maxAgNum + 1;
    let candidateStr = `AG/QT/2026-27/${String(candidate).padStart(3, '0')}`;
    while (existingSet.has(candidateStr.toUpperCase())) {
      candidate++;
      candidateStr = `AG/QT/2026-27/${String(candidate).padStart(3, '0')}`;
    }
    return candidateStr;
  }

  if (isSrvSeries) {
    const wantsSlash = requestedNum && requestedNum.includes('/');
    const sep = wantsSlash ? '/' : '-';
    let maxSrvNum = 0;
    for (const q of allQuotes) {
      const match = (q.quotationNumber || '').match(/SRV[-/](\d+)/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (!isNaN(n) && n > maxSrvNum) maxSrvNum = n;
      }
    }
    let candidate = maxSrvNum + 1;
    let candidateStr = `AEPL${sep}26${sep}SRV-${String(candidate).padStart(4, '0')}`;
    while (
      existingSet.has(candidateStr.toUpperCase()) ||
      existingSet.has(candidateStr.replace(/-/g, '/').toUpperCase()) ||
      existingSet.has(candidateStr.replace(/\//g, '-').toUpperCase())
    ) {
      candidate++;
      candidateStr = `AEPL${sep}26${sep}SRV-${String(candidate).padStart(4, '0')}`;
    }
    return candidateStr;
  }

  // Default: Commercial Engineering Series (AEPL-26-CE-XXXX or AEPL/26/CE-XXXX)
  // Standardize on local-storage safe hyphens '-' while maintaining 100% backward compatibility with slashes '/'
  const wantsSlash = requestedNum && requestedNum.includes('/');
  const sep = wantsSlash ? '/' : '-';
  let maxCeNum = 358;
  for (const q of allQuotes) {
    const match = (q.quotationNumber || '').match(/CE[-/](\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!isNaN(n) && n > maxCeNum) maxCeNum = n;
    }
  }
  let candidate = maxCeNum + 1;
  let candidateStr = `AEPL${sep}26${sep}CE-${String(candidate).padStart(4, '0')}`;
  while (
    existingSet.has(candidateStr.toUpperCase()) ||
    existingSet.has(candidateStr.replace(/-/g, '/').toUpperCase()) ||
    existingSet.has(candidateStr.replace(/\//g, '-').toUpperCase())
  ) {
    candidate++;
    candidateStr = `AEPL${sep}26${sep}CE-${String(candidate).padStart(4, '0')}`;
  }
  return candidateStr;
}

async function discoverAndSeedGmailThread(params: {
  quote: {
    id: string;
    leadId?: string | null;
    quotationNumber: string;
    customerCompany?: string | null;
    customerName?: string | null;
    specificationsNotes?: string | null;
  };
  lead?: { source?: string | null; buyerDetailsJson?: string | null; assignedUser?: { email?: string | null } | null } | null;
  customerEmail?: string | null;
  currentThread: ReturnType<typeof EmailThreadService.resolveQuotationThread>;
  seedIfUnlinked?: boolean;
  timeoutMs?: number;
}) {
  const { quote, lead, customerEmail, seedIfUnlinked = true, timeoutMs } = params;
  let resolvedThread = params.currentThread;

  const runVerify = () =>
    ImapPollerService.verifyQuotationEmailInGmail({
      customerEmail: (customerEmail || '').trim() || undefined,
      quotationNumber: quote.quotationNumber,
      customerCompany: quote.customerCompany || undefined,
      customerName: quote.customerName || undefined,
      repEmail: lead?.assignedUser?.email || undefined
    });

  let verifyRes: Awaited<ReturnType<typeof ImapPollerService.verifyQuotationEmailInGmail>>;
  if (timeoutMs && timeoutMs > 0) {
    verifyRes = await Promise.race([
      runVerify(),
      new Promise<Awaited<ReturnType<typeof ImapPollerService.verifyQuotationEmailInGmail>>>((resolve) =>
        setTimeout(() => resolve({ found: false, status: 'NOT_FOUND', message: 'IMAP thread lookup timed out' }), timeoutMs)
      )
    ]);
  } else {
    verifyRes = await runVerify();
  }

  const gmailThreadMatches = verifyRes.threadCandidates || [];
  if (seedIfUnlinked && !resolvedThread.hasExistingThread && gmailThreadMatches.length > 0) {
    const baseQuoteNo = quote.quotationNumber.replace(/-R\d+$/i, '').toLowerCase();
    const quoteNoLower = quote.quotationNumber.toLowerCase();

    const chosen =
      gmailThreadMatches.find(
        c =>
          (c.rootSubject.toLowerCase().includes(quoteNoLower) ||
            c.rootSubject.toLowerCase().includes(baseQuoteNo)) &&
          (c.isDeliveredToCustomer || c.isSentFromAguatech)
      ) ||
      gmailThreadMatches.find(c => c.isDeliveredToCustomer) ||
      gmailThreadMatches.find(c => c.channel === 'EXTERNAL_INCOMING') ||
      gmailThreadMatches.find(c => c.isSentFromAguatech) ||
      gmailThreadMatches[0];

    if (chosen && (chosen.messageId || chosen.rootSubject)) {
      const refs = Array.isArray(chosen.references) && chosen.references.length > 0
        ? chosen.references
        : (chosen.messageId ? [chosen.messageId] : []);

      await EmailThreadService.recordMessageInThread({
        quotationId: quote.id,
        leadId: quote.leadId,
        messageId: chosen.messageId,
        subject: chosen.rootSubject,
        references: refs,
        direction: chosen.isSentFromAguatech ? 'OUTBOUND' : 'INBOUND'
      }).catch(() => {});

      const seededThread = EmailThreadService.mergeThreadState(resolvedThread.threadState, {
        subject: chosen.rootSubject,
        messageId: chosen.messageId,
        references: refs
      });
      const inReplyTo = EmailThreadService.normalizeMessageId(chosen.messageId) || refs[refs.length - 1];
      resolvedThread = {
        hasExistingThread: Boolean(seededThread.rootSubject || inReplyTo || refs.length > 0),
        rootSubject: seededThread.rootSubject || chosen.rootSubject,
        replySubject: chosen.replySubject || EmailThreadService.formatReplySubject(chosen.rootSubject),
        inReplyTo,
        referencesHeader: refs.length > 0 ? refs.join(' ') : inReplyTo,
        references: refs,
        threadState: seededThread
      };
    }
  }

  return {
    resolvedThread,
    gmailThreadMatches,
    verifyRes
  };
}

// GET Next sequential quotation number (auto-increments from highest serial number)
router.get('/next-number', async (_req: Request, res: Response) => {
  try {
    const nextCeNumber = await getGuaranteedUniqueQuotationNumber('AEPL-26-CE-');
    const nextAgNumber = await getGuaranteedUniqueQuotationNumber('AG/QT/');
    const nextSrvNumber = await getGuaranteedUniqueQuotationNumber('AEPL-26-SRV-');

    return res.json({
      nextQuotationNumber: nextCeNumber,
      nextCeNumber,
      nextAgNumber,
      nextSrvNumber,
      lastQuotationNumber: nextCeNumber
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Delivery Settings & Live Email Dispatch Status
router.get('/delivery-settings', async (_req: Request, res: Response) => {
  try {
    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';
    const smtpUser = EmailService.resolvePrimaryMailbox();
    const marketingEmail = process.env.MARKETING_EMAIL || 'marketing@aguatech.in';

    return res.json({
      isLiveEmailEnabled,
      smtpUser,
      marketingEmail,
      mode: isLiveEmailEnabled ? 'LIVE_GOOGLE_SMTP' : 'SAFE_TESTING_SIMULATED',
      modeDescription: isLiveEmailEnabled
        ? '⚡ Live Outbound Active: Customer emails are dispatched directly to recipients via Google SMTP.'
        : '🛡️ Safe Testing Mode: Customer emails are simulated and logged in CRM without sending real emails.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Toggle Live Email Dispatch Mode
router.post('/toggle-live-email', async (req: Request, res: Response) => {
  try {
    const { enabled } = req.body;
    const targetState = typeof enabled === 'boolean'
      ? enabled
      : process.env.ENABLE_LIVE_CUSTOMER_EMAILS !== 'true';

    process.env.ENABLE_LIVE_CUSTOMER_EMAILS = targetState ? 'true' : 'false';

    try {
      const envPath = path.resolve(process.cwd(), '.env');
      if (fs.existsSync(envPath)) {
        let content = fs.readFileSync(envPath, 'utf8');
        if (content.includes('ENABLE_LIVE_CUSTOMER_EMAILS=')) {
          content = content.replace(/^ENABLE_LIVE_CUSTOMER_EMAILS=.*$/m, `ENABLE_LIVE_CUSTOMER_EMAILS=${process.env.ENABLE_LIVE_CUSTOMER_EMAILS}`);
        } else {
          content += `\nENABLE_LIVE_CUSTOMER_EMAILS=${process.env.ENABLE_LIVE_CUSTOMER_EMAILS}`;
        }
        fs.writeFileSync(envPath, content, 'utf8');
      }
    } catch (e) {
      console.warn('Could not persist ENABLE_LIVE_CUSTOMER_EMAILS to .env:', e);
    }

    return res.json({
      success: true,
      isLiveEmailEnabled: targetState,
      mode: targetState ? 'LIVE_GOOGLE_SMTP' : 'SAFE_TESTING_SIMULATED',
      message: targetState
        ? '⚡ Live Customer Email Dispatch is now ENABLED. All dispatched quotations will send real emails via Google SMTP.'
        : '🛡️ Safe Testing Mode ENABLED. All quotation dispatches are simulated safely without emailing customers.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET single quotation with all details
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { product: true } },
        lead: true,
        customer: {
          include: {
            shippingAddresses: true,
            contactPersons: true
          }
        },
        salesOrder: true
      }
    });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });
    return res.json({ quotation });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST create new comprehensive quotation
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      leadId,
      customerId,
      shippingAddressId,
      plantName,
      customerName,
      customerCompany,
      customerEmail,
      customerPhone,
      customerAddress,
      customerGst,
      stateCode = 'MH',
      discountAmount = 0,
      discountType,
      discountValue,
      paymentTerms = '50% Advance with Purchase Order, 50% Before Dispatch Against PDI',
      deliveryTerms = 'Ex-Works Wagholi Pune. Dispatch within 4-5 Weeks from Confirmed PO & Advance',
      validityDays = 30,
      warrantyTerms = '12 Months Comprehensive Factory Warranty against manufacturing defects',
      freightTerms = 'Freight, transit insurance and unloading charges extra at actuals',
      customerScope = 'Unloading at site, electrical power point (3 Phase 415V/Single Phase 230V), civil floor levelness',
      inspectionTerms = 'Pre-Dispatch Inspection (PDI) at Aguatech Wagholi plant welcomed prior to dispatch',
      specificationsNotes,
      items // Array of { description, hsnCode, quantity, unitRate, gstPercent, itemSpecsJson }
    } = req.body;

    const quotationNumber = await getGuaranteedUniqueQuotationNumber(req.body.quotationNumber);

    let subTotal = 0;
    const processedItems = (items || []).map((item: any) => {
      const qty = Number(item.quantity) || 1;
      const rate = Number(item.unitRate) || 0;
      const taxable = qty * rate;
      subTotal += taxable;
      const gstPct = Number(item.gstPercent) || 18.0;
      const total = taxable + (taxable * (gstPct / 100));
      return {
        productId: item.productId || undefined,
        description: item.description,
        hsnCode: item.hsnCode || '84279000',
        quantity: qty,
        unitRate: rate,
        taxableRate: taxable,
        gstPercent: gstPct,
        totalAmount: total,
        itemSpecsJson: item.itemSpecsJson ? (typeof item.itemSpecsJson === 'string' ? item.itemSpecsJson : JSON.stringify(item.itemSpecsJson)) : undefined
      };
    });

    const normalizedDiscountType = discountType === 'PERCENT' ? 'PERCENT' : 'AMOUNT';
    const numericDiscountVal = Number(discountValue);
    const effectiveDiscountAmount =
      normalizedDiscountType === 'PERCENT' && !Number.isNaN(numericDiscountVal)
        ? Math.min(subTotal, Math.max(0, Math.round((subTotal * numericDiscountVal) / 100)))
        : Math.min(subTotal, Math.max(0, Number(discountAmount) || 0));

    const taxableAmount = Math.max(0, subTotal - effectiveDiscountAmount);
    const isIntraState = !stateCode || stateCode === 'MH' || stateCode === 'Maharashtra';

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isIntraState) {
      cgstAmount = taxableAmount * 0.09;
      sgstAmount = taxableAmount * 0.09;
    } else {
      igstAmount = taxableAmount * 0.18;
    }

    const grandTotal = Math.round(taxableAmount + cgstAmount + sgstAmount + igstAmount);

    let resolvedCustomerId = customerId || undefined;
    const cleanCompany = (customerCompany || '').trim();
    if (!resolvedCustomerId && cleanCompany) {
      try {
        const existingCust = await prisma.customerMaster.findFirst({
          where: {
            OR: [
              { companyName: cleanCompany },
              ...(customerPhone ? [{ phone: customerPhone }] : [])
            ]
          }
        });
        if (existingCust) {
          resolvedCustomerId = existingCust.id;
        }
        // NOTE: Inquiries & pre-sales quotation prospects are deliberately NOT added
        // to CustomerMaster here to prevent bloating the enterprise debtor master with non-converting leads.
        // Prospects are preserved in quotation records and auto-promoted to CustomerMaster upon PO confirmation (convert-to-order).
      } catch (custErr: any) {
        console.warn('Customer lookup notice in create quotation:', custErr.message);
      }
    }

    let quotation: any;
    let attempts = 0;
    let effectiveQuotationNumber = quotationNumber;

    while (attempts < 5) {
      try {
        quotation = await prisma.quotation.create({
          data: {
            quotationNumber: effectiveQuotationNumber,
            leadId: leadId || undefined,
            customerId: resolvedCustomerId,
            shippingAddressId: shippingAddressId || undefined,
            plantName: plantName || undefined,
            customerName,
            customerCompany,
            customerEmail,
            customerPhone,
            customerAddress,
            customerGst,
            stateCode,
            subTotal,
            discountAmount: effectiveDiscountAmount,
            taxableAmount,
            cgstAmount,
            sgstAmount,
            igstAmount,
            grandTotal,
            paymentTerms,
            deliveryTerms,
            validityDays: Number(validityDays),
            warrantyTerms,
            freightTerms,
            customerScope,
            inspectionTerms,
            specificationsNotes,
            status: 'DRAFT',
            items: {
              create: processedItems
            }
          },
          include: { items: true }
        });
        break;
      } catch (createErr: any) {
        if (createErr.code === 'P2002' && attempts < 4) {
          attempts++;
          effectiveQuotationNumber = await getGuaranteedUniqueQuotationNumber();
          continue;
        }
        throw createErr;
      }
    }

    // If linked to a lead, update lead stage to Quote Draft
    if (leadId) {
      await prisma.lead.update({
        where: { id: leadId },
        data: { pipelineStage: 'QUOTATION_DRAFT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quotationNumber} Prepared (Draft - Internal Review)`,
          content: `Commercial quotation generated for Rs. ${grandTotal.toLocaleString('en-IN')}. Lead stage set to Quote Draft. Ready for internal 1st Stage approval.`
        }
      });
    }

    // Automatically sync any new/revised equipment descriptions & specs into Product Master
    let productMasterSync: any = { created: [], updated: [] };
    try {
      productMasterSync = await syncProductsFromQuotationToMaster(quotation.id, 'Quotation Created');
    } catch (syncErr: any) {
      console.warn('Product master auto-sync on quote create notice:', syncErr.message);
    }

    // If linked to an existing CustomerMaster + Plant, sync any entered emails to that plant
    if (resolvedCustomerId && customerEmail && (shippingAddressId || plantName)) {
      await syncSentEmailsToCustomerPlant({
        quote: quotation,
        targetEmail: customerEmail,
        shippingAddressId,
        plantName,
        createCustomerIfMissing: false
      }).catch(() => {});
    }

    return res.status(201).json({ quotation, productMasterSync });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST convert quotation to Sales Order with client PO fields
router.post('/:id/convert-to-order', async (req: Request, res: Response) => {
  try {
    const {
      customerPoNumber = `PO-${Math.floor(10000 + Math.random() * 90000)}`,
      customerPoDate = new Date(),
      advanceReceived = 0,
      deliveryPromiseDate,
      specialInstructions,
      orderNumber: requestedOrderNumber,
      piNumber: requestedPiNumber
    } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: { items: true }
    });

    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });

    const orderCount = await prisma.salesOrder.count();
    const orderNumber = (requestedOrderNumber && String(requestedOrderNumber).trim())
      ? String(requestedOrderNumber).trim()
      : `AG/SO/2026-27/${String(orderCount + 1).padStart(3, '0')}`;

    let parsedInstructions: Record<string, any> = {};
    if (specialInstructions) {
      if (typeof specialInstructions === 'string') {
        try { parsedInstructions = JSON.parse(specialInstructions); } catch { parsedInstructions = { notes: specialInstructions }; }
      } else if (typeof specialInstructions === 'object') {
        parsedInstructions = { ...specialInstructions };
      }
    }
    if (requestedPiNumber && String(requestedPiNumber).trim()) {
      parsedInstructions.piNumber = String(requestedPiNumber).trim();
    }
    const finalInstructions = Object.keys(parsedInstructions).length > 0 ? JSON.stringify(parsedInstructions) : (typeof specialInstructions === 'string' ? specialInstructions : null);

    const total = quotation.grandTotal;
    const advance = Number(advanceReceived) || Math.round(total * 0.5);
    const balance = Math.max(0, total - advance);

    // Official Promotion to CustomerMaster upon PO confirmation
    let finalCustomerId = quotation.customerId;
    const cleanCompany = (quotation.customerCompany || quotation.customerName || '').trim();

    if (cleanCompany) {
      try {
        let existingCust = null;
        if (finalCustomerId) {
          existingCust = await prisma.customerMaster.findUnique({ where: { id: finalCustomerId } });
        }
        if (!existingCust) {
          existingCust = await prisma.customerMaster.findFirst({
            where: {
              OR: [
                { companyName: cleanCompany },
                ...(quotation.customerPhone ? [{ phone: quotation.customerPhone }] : [])
              ]
            }
          });
        }

        if (existingCust) {
          finalCustomerId = existingCust.id;
        } else {
          // Officially promote customer to CustomerMaster with standard debtor code
          const count = await prisma.customerMaster.count();
          const customerCode = `CUST-${String(count + 1).padStart(3, '0')}`;
          const newCust = await prisma.customerMaster.create({
            data: {
              customerCode,
              companyName: cleanCompany,
              contactPerson: quotation.customerName || cleanCompany,
              email: quotation.customerEmail || undefined,
              phone: quotation.customerPhone || 'N/A',
              gstin: quotation.customerGst || undefined,
              billingAddress: quotation.customerAddress || 'Pune, Maharashtra',
              city: (quotation.customerAddress && quotation.customerAddress.split(',').length > 1 ? quotation.customerAddress.split(',')[1].trim() : 'Pune') || 'Pune',
              state: 'Maharashtra',
              stateCode: quotation.stateCode || 'MH',
              paymentTerms: quotation.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI'
            }
          });
          finalCustomerId = newCust.id;
          console.log(`🎉 Customer converted & registered in CustomerMaster on PO confirmation: ${cleanCompany} (${customerCode})`);
        }
      } catch (custErr: any) {
        console.warn('Notice registering master customer upon PO confirmation:', custErr.message);
      }
    }

    const salesOrder = await prisma.salesOrder.create({
      data: {
        orderNumber,
        projectNumber: orderNumber,
        quotationId: quotation.id,
        customerId: finalCustomerId || quotation.customerId,
        customerName: quotation.customerName,
        customerCompany: quotation.customerCompany,
        customerPhone: quotation.customerPhone,
        customerPoNumber,
        customerPoDate: new Date(customerPoDate),
        totalAmount: total,
        advanceReceived: advance,
        balanceAmount: balance,
        paymentTerms: quotation.paymentTerms,
        deliveryTerms: quotation.deliveryTerms,
        status: 'CONFIRMED',
        deliveryPromiseDate: deliveryPromiseDate ? new Date(deliveryPromiseDate) : new Date(Date.now() + 21 * 86400000),
        specialInstructions: finalInstructions
      }
    });

    // Ensure ProjectMaster exists with projectNumber === orderNumber
    try {
      const totalOrderQty = Math.max(1, (quotation.items || []).reduce((s, it) => s + (Number(it.quantity) || 1), 0) || 1);
      const eqSummary = quotation.items?.[0]?.description || 'Industrial Material Handling Equipment';
      await prisma.projectMaster.upsert({
        where: { projectNumber: orderNumber },
        update: {
          customerName: cleanCompany || quotation.customerName,
          customerPoRef: customerPoNumber,
          equipmentName: eqSummary,
          quantity: totalOrderQty,
          poAmount: total
        },
        create: {
          projectNumber: orderNumber,
          customerName: cleanCompany || quotation.customerName,
          customerPoRef: customerPoNumber,
          equipmentName: eqSummary,
          quantity: totalOrderQty,
          poAmount: total,
          deliveryCommittedDate: salesOrder.deliveryPromiseDate,
          manufacturingType: 'A',
          status: 'UNDER_MFG'
        }
      });
    } catch (projErr: any) {
      console.warn('Notice creating ProjectMaster from SalesOrder:', projErr.message);
    }

    await prisma.quotation.update({
      where: { id: quotation.id },
      data: {
        status: 'ACCEPTED',
        ...(finalCustomerId ? { customerId: finalCustomerId } : {})
      }
    });

    if (quotation.leadId) {
      await prisma.lead.update({
        where: { id: quotation.leadId },
        data: { pipelineStage: 'WON' }
      });
    }

    // Auto-update linked Service Ticket if quotation originated from a service ticket
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          const poDateFormatted = customerPoDate ? new Date(customerPoDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              status: 'IN_PROGRESS',
              serviceHeadNotes: `Customer PO Received (${customerPoNumber} dt ${poDateFormatted}). Advance: ₹${advance}. Service & repair authorized.`
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('Notice updating linked ticket on PO receive:', e.message);
    }

    await syncSalesOrderToKeyline(salesOrder.id);

    return res.status(201).json({ salesOrder });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /:id/promote-to-master - Explicitly register/promote a quotation prospect to Enterprise Customer Master
router.post('/:id/promote-to-master', async (req: Request, res: Response) => {
  try {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id }
    });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });

    const cleanCompany = (quotation.customerCompany || quotation.customerName || '').trim();
    if (!cleanCompany) return res.status(400).json({ error: 'Quotation has no customer/company name' });

    let existingCust = null;
    if (quotation.customerId) {
      existingCust = await prisma.customerMaster.findUnique({ where: { id: quotation.customerId } });
    }
    if (!existingCust) {
      existingCust = await prisma.customerMaster.findFirst({
        where: {
          OR: [
            { companyName: cleanCompany },
            ...(quotation.customerPhone ? [{ phone: quotation.customerPhone }] : [])
          ]
        }
      });
    }

    if (existingCust) {
      await prisma.quotation.update({
        where: { id: quotation.id },
        data: { customerId: existingCust.id }
      });
      return res.json({ success: true, customer: existingCust, alreadyExisted: true, customerCode: existingCust.customerCode });
    }

    const count = await prisma.customerMaster.count();
    const customerCode = `CUST-${String(count + 1).padStart(3, '0')}`;
    const newCust = await prisma.customerMaster.create({
      data: {
        customerCode,
        companyName: cleanCompany,
        contactPerson: quotation.customerName || cleanCompany,
        email: quotation.customerEmail || undefined,
        phone: quotation.customerPhone || 'N/A',
        gstin: quotation.customerGst || undefined,
        billingAddress: quotation.customerAddress || 'Pune, Maharashtra',
        city: (quotation.customerAddress && quotation.customerAddress.split(',').length > 1 ? quotation.customerAddress.split(',')[1].trim() : 'Pune') || 'Pune',
        state: 'Maharashtra',
        stateCode: quotation.stateCode || 'MH',
        paymentTerms: quotation.paymentTerms || '50% Advance with PO, 50% Before Dispatch Against PDI'
      }
    });

    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { customerId: newCust.id }
    });

    console.log(`✅ Manually promoted quotation client to CustomerMaster: ${cleanCompany} (${customerCode})`);
    return res.json({ success: true, customer: newCust, customerCode });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT update/edit an existing quotation
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      customerName,
      customerCompany,
      customerEmail,
      customerPhone,
      customerAddress,
      customerGst,
      shippingAddressId,
      plantName,
      stateCode = 'MH',
      discountAmount = 0,
      discountType,
      discountValue,
      paymentTerms,
      deliveryTerms,
      validityDays = 30,
      warrantyTerms,
      freightTerms,
      customerScope,
      inspectionTerms,
      specificationsNotes,
      status,
      items,
      editedByName = 'Sales Engineer',
      editReason = ''
    } = req.body;

    const existingQuote = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, lead: true, salesOrder: true }
    });

    if (!existingQuote) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (existingQuote.salesOrder && existingQuote.salesOrder.status === 'CONFIRMED') {
      return res.status(400).json({
        error: `Cannot edit quotation ${existingQuote.quotationNumber} because it is already converted to Confirmed Sales Order ${existingQuote.salesOrder.orderNumber}.`
      });
    }

    let subTotal = 0;
    const processedItems = (items || []).map((item: any) => {
      const qty = Number(item.quantity) || 1;
      const rate = Number(item.unitRate) || 0;
      const taxable = qty * rate;
      subTotal += taxable;
      const gstPct = Number(item.gstPercent) || 18.0;
      const total = taxable + (taxable * (gstPct / 100));
      return {
        productId: item.productId || undefined,
        description: item.description,
        hsnCode: item.hsnCode || '84279000',
        quantity: qty,
        unitRate: rate,
        taxableRate: taxable,
        gstPercent: gstPct,
        totalAmount: total,
        itemSpecsJson: item.itemSpecsJson ? (typeof item.itemSpecsJson === 'string' ? item.itemSpecsJson : JSON.stringify(item.itemSpecsJson)) : undefined
      };
    });

    const normalizedDiscountType = discountType === 'PERCENT' ? 'PERCENT' : 'AMOUNT';
    const numericDiscountVal = Number(discountValue);
    const effectiveDiscountAmount =
      normalizedDiscountType === 'PERCENT' && !Number.isNaN(numericDiscountVal)
        ? Math.min(subTotal, Math.max(0, Math.round((subTotal * numericDiscountVal) / 100)))
        : Math.min(subTotal, Math.max(0, Number(discountAmount) || 0));

    const taxableAmount = Math.max(0, subTotal - effectiveDiscountAmount);
    const isIntraState = !stateCode || stateCode === 'MH' || stateCode === 'Maharashtra';

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isIntraState) {
      cgstAmount = taxableAmount * 0.09;
      sgstAmount = taxableAmount * 0.09;
    } else {
      igstAmount = taxableAmount * 0.18;
    }

    const grandTotal = Math.round(taxableAmount + cgstAmount + sgstAmount + igstAmount);

    // Parse existing specificationsNotes safely so dispatch/approval/revision metadata is NEVER lost on edit
    let existingSpecsObj: Record<string, any> = {};
    if (existingQuote.specificationsNotes) {
      try {
        const parsed = JSON.parse(existingQuote.specificationsNotes);
        if (parsed && typeof parsed === 'object') {
          existingSpecsObj = parsed;
        } else {
          existingSpecsObj = { notes: String(existingQuote.specificationsNotes) };
        }
      } catch {
        existingSpecsObj = { notes: String(existingQuote.specificationsNotes) };
      }
    }

    let mergedSpecsObj: Record<string, any> = { ...existingSpecsObj };
    if (specificationsNotes !== undefined && specificationsNotes !== null) {
      try {
        const incoming = typeof specificationsNotes === 'string' ? JSON.parse(specificationsNotes) : specificationsNotes;
        if (incoming && typeof incoming === 'object') {
          mergedSpecsObj = {
            ...existingSpecsObj,
            ...incoming,
            // Always preserve system-managed tracking blocks unless explicitly overwritten
            lastDispatch: incoming.lastDispatch || existingSpecsObj.lastDispatch,
            dispatchHistory: incoming.dispatchHistory || existingSpecsObj.dispatchHistory,
            verifiedInGmail: incoming.verifiedInGmail || existingSpecsObj.verifiedInGmail,
            approval: incoming.approval || existingSpecsObj.approval,
            createdByUserId: incoming.createdByUserId || existingSpecsObj.createdByUserId,
            createdByName: incoming.createdByName || existingSpecsObj.createdByName,
            replyHistory: incoming.replyHistory || existingSpecsObj.replyHistory
          };
        } else {
          mergedSpecsObj.notes = String(specificationsNotes);
        }
      } catch {
        mergedSpecsObj.notes = String(specificationsNotes);
      }
    }

    // STAGE 2: Post-Send Negotiated Revision Tracking (ONLY for quotations already SENT to customer — never drafts/internal edits)
    const wasAlreadySent = existingQuote.status === 'SENT' || Boolean(existingSpecsObj.lastDispatch?.dispatchedAt);
    let finalQuotationNumber = existingQuote.quotationNumber;
    let revisionSummary: any = null;

    // Check if client explicitly sent a valid complete quotation number (with ending digits)
    if (req.body.quotationNumber && typeof req.body.quotationNumber === 'string') {
      const incomingTrimmed = req.body.quotationNumber.trim();
      if (/\d+$/i.test(incomingTrimmed) && incomingTrimmed !== existingQuote.quotationNumber) {
        finalQuotationNumber = await getGuaranteedUniqueQuotationNumber(incomingTrimmed);
      }
    }
    // If existing quotation number has no digits (e.g. 'AEPL-26-CE-' or 'AEPL/26/CE-'), heal it to next sequential number
    if (!finalQuotationNumber || !/\d+$/i.test(finalQuotationNumber.trim())) {
      finalQuotationNumber = await getGuaranteedUniqueQuotationNumber('AEPL-26-CE-');
    }

    if (wasAlreadySent) {
      const baseQuoteNo = String(
        existingSpecsObj.baseQuotationNumber || existingQuote.quotationNumber.replace(/-R\d+$/i, '')
      ).trim();

      let nextRevNum = Number(existingSpecsObj.revisionCount || 0) + 1;
      let candidateQuoteNo = `${baseQuoteNo}-R${nextRevNum}`;

      // Guarantee unique quotationNumber in DB
      for (let attempt = 0; attempt < 25; attempt++) {
        const collision = await prisma.quotation.findFirst({
          where: {
            quotationNumber: candidateQuoteNo,
            id: { not: id }
          },
          select: { id: true }
        });
        if (!collision) break;
        nextRevNum++;
        candidateQuoteNo = `${baseQuoteNo}-R${nextRevNum}`;
      }

      finalQuotationNumber = candidateQuoteNo;
      const revisionCode = `R${nextRevNum}`;

      const changes: string[] = [];
      if (grandTotal !== existingQuote.grandTotal) {
        changes.push(`Commercial total revised from Rs. ${existingQuote.grandTotal.toLocaleString('en-IN')} to Rs. ${grandTotal.toLocaleString('en-IN')}`);
      }
      if (effectiveDiscountAmount !== Number(existingQuote.discountAmount || 0)) {
        changes.push(`Discount adjusted from Rs. ${Number(existingQuote.discountAmount || 0).toLocaleString('en-IN')} to Rs. ${effectiveDiscountAmount.toLocaleString('en-IN')}`);
      }
      if (paymentTerms !== undefined && paymentTerms !== existingQuote.paymentTerms) {
        changes.push(`Payment terms updated: "${paymentTerms}"`);
      }
      if (deliveryTerms !== undefined && deliveryTerms !== existingQuote.deliveryTerms) {
        changes.push(`Delivery terms updated: "${deliveryTerms}"`);
      }
      if (warrantyTerms !== undefined && warrantyTerms !== existingQuote.warrantyTerms) {
        changes.push(`Warranty / AMC terms updated: "${warrantyTerms}"`);
      }
      if (freightTerms !== undefined && freightTerms !== existingQuote.freightTerms) {
        changes.push(`Freight terms updated: "${freightTerms}"`);
      }
      const oldItemsSig = (existingQuote.items || [])
        .map((it: any) => `${it.description}|${it.quantity}|${it.unitRate}`)
        .join('||');
      const newItemsSig = processedItems
        .map((it: any) => `${it.description}|${it.quantity}|${it.unitRate}`)
        .join('||');
      if (oldItemsSig !== newItemsSig) {
        changes.push(`Equipment scope / pricing updated (${processedItems.length} item${processedItems.length === 1 ? '' : 's'})`);
      }
      if (changes.length === 0) {
        changes.push('Commercial notes & negotiated terms updated');
      }

      revisionSummary = {
        revisionNumber: nextRevNum,
        revisionCode,
        previousQuotationNumber: existingQuote.quotationNumber,
        newQuotationNumber: finalQuotationNumber,
        previousGrandTotal: existingQuote.grandTotal,
        newGrandTotal: grandTotal,
        changes,
        editReason: (editReason || '').trim() || 'Post-negotiation commercial revision',
        editedByName,
        revisedAt: new Date().toISOString()
      };

      const prevHistory = Array.isArray(existingSpecsObj.revisionHistory) ? existingSpecsObj.revisionHistory : [];
      mergedSpecsObj = {
        ...mergedSpecsObj,
        baseQuotationNumber: baseQuoteNo,
        revisionCount: nextRevNum,
        revisionCode,
        isRevisedAfterSend: true,
        pendingRevisionDispatch: true,
        latestRevision: revisionSummary,
        revisionHistory: [revisionSummary, ...prevHistory].slice(0, 20)
      };
    }

    const finalSpecificationsNotes = Object.keys(mergedSpecsObj).length > 0
      ? JSON.stringify(mergedSpecsObj)
      : existingQuote.specificationsNotes;

    // Transaction: delete old items and recreate with new data
    const updatedQuotation = await prisma.$transaction(async (tx) => {
      await tx.quotationItem.deleteMany({
        where: { quotationId: id }
      });

      return await tx.quotation.update({
        where: { id },
        data: {
          quotationNumber: finalQuotationNumber,
          ...(shippingAddressId !== undefined ? { shippingAddressId: shippingAddressId || null } : {}),
          ...(plantName !== undefined ? { plantName: plantName || null } : {}),
          customerName: customerName !== undefined ? customerName : existingQuote.customerName,
          customerCompany: customerCompany !== undefined ? customerCompany : existingQuote.customerCompany,
          customerEmail: customerEmail !== undefined ? customerEmail : existingQuote.customerEmail,
          customerPhone: customerPhone !== undefined ? customerPhone : existingQuote.customerPhone,
          customerAddress: customerAddress !== undefined ? customerAddress : existingQuote.customerAddress,
          customerGst: customerGst !== undefined ? customerGst : existingQuote.customerGst,
          stateCode: stateCode !== undefined ? stateCode : existingQuote.stateCode,
          subTotal,
          discountAmount: effectiveDiscountAmount,
          taxableAmount,
          cgstAmount,
          sgstAmount,
          igstAmount,
          grandTotal,
          paymentTerms: paymentTerms !== undefined ? paymentTerms : existingQuote.paymentTerms,
          deliveryTerms: deliveryTerms !== undefined ? deliveryTerms : existingQuote.deliveryTerms,
          validityDays: Number(validityDays),
          warrantyTerms: warrantyTerms !== undefined ? warrantyTerms : existingQuote.warrantyTerms,
          freightTerms: freightTerms !== undefined ? freightTerms : existingQuote.freightTerms,
          customerScope: customerScope !== undefined ? customerScope : existingQuote.customerScope,
          inspectionTerms: inspectionTerms !== undefined ? inspectionTerms : existingQuote.inspectionTerms,
          specificationsNotes: finalSpecificationsNotes,
          status: status || existingQuote.status || 'DRAFT',
          items: {
            create: processedItems
          }
        },
        include: { items: true, lead: true }
      });
    });

    // If linked to a lead, log update in discussion timeline
    if (existingQuote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: existingQuote.leadId,
          type: 'NOTE',
          summary: revisionSummary
            ? `Negotiated Revision ${revisionSummary.revisionCode}: ${finalQuotationNumber} (was ${existingQuote.quotationNumber})`
            : `Quotation ${existingQuote.quotationNumber} Edited (Pre-Send)`,
          content: revisionSummary
            ? `Post-send negotiated revision recorded.\nRef: ${existingQuote.quotationNumber} -> ${finalQuotationNumber}\nPrevious Total: Rs. ${existingQuote.grandTotal.toLocaleString('en-IN')} -> Revised Total: Rs. ${grandTotal.toLocaleString('en-IN')}\nChanges:\n- ${revisionSummary.changes.join('\n- ')}\nReason: "${revisionSummary.editReason}"\nEdited by: ${editedByName}.`
            : `Quotation updated to Rs. ${grandTotal.toLocaleString('en-IN')}.${editReason ? ` Modification Reason: "${editReason}".` : ''} Edited by: ${editedByName}.`,
          authorName: editedByName,
          authorRole: 'SALES'
        }
      });
    }

    // Automatically sync any new/revised equipment descriptions & specs into Product Master
    let productMasterSync: any = { created: [], updated: [] };
    try {
      productMasterSync = await syncProductsFromQuotationToMaster(updatedQuotation.id, editedByName || 'Quotation Edit');
    } catch (syncErr: any) {
      console.warn('Product master auto-sync on quote update notice:', syncErr.message);
    }

    if (updatedQuotation.customerId && updatedQuotation.customerEmail && (updatedQuotation.shippingAddressId || updatedQuotation.plantName)) {
      await syncSentEmailsToCustomerPlant({
        quote: updatedQuotation,
        targetEmail: updatedQuotation.customerEmail,
        shippingAddressId: updatedQuotation.shippingAddressId,
        plantName: updatedQuotation.plantName,
        createCustomerIfMissing: false
      }).catch(() => {});
    }

    return res.json({
      quotation: updatedQuotation,
      isRevisedAfterSend: Boolean(revisionSummary),
      revisionInfo: revisionSummary,
      productMasterSync
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE delete quotation with mandatory reasoning
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      reason,
      reasonText,
      reasonCategory = 'TEST_DEVELOPMENT_CLEANUP',
      deletedByName = 'Sales Engineer',
      revertLeadStage = true
    } = req.body;

    const effectiveReason = (reasonText || reason || '').trim() || (reasonCategory === 'TEST_DEVELOPMENT_CLEANUP' ? 'Test entry created during development, need to delete' : '');

    if (!effectiveReason || effectiveReason.length < 3) {
      return res.status(400).json({
        error: 'A valid logical reason is mandatory to delete a quotation (e.g., Wrongly created by mistake, Internal testing, Superseded by revised quote).'
      });
    }

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, lead: true, salesOrder: true }
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (quotation.salesOrder) {
      if (reasonCategory === 'TEST_DEVELOPMENT_CLEANUP') {
        // Safe cleanup for test/development orders
        await prisma.salesInvoice.deleteMany({ where: { salesOrderId: quotation.salesOrder.id } }).catch(() => { });
        await prisma.deliveryChallan.deleteMany({ where: { salesOrderId: quotation.salesOrder.id } }).catch(() => { });
        await prisma.salesOrder.delete({ where: { id: quotation.salesOrder.id } }).catch(() => { });
      } else if (quotation.salesOrder.status === 'CONFIRMED') {
        return res.status(400).json({
          error: `Cannot delete quotation ${quotation.quotationNumber} because it is linked to Confirmed Sales Order ${quotation.salesOrder.orderNumber}. Void the sales order first.`
        });
      }
    }

    const quotationNumber = quotation.quotationNumber;
    const leadId = quotation.leadId;
    const amountStr = quotation.grandTotal ? `Rs. ${quotation.grandTotal.toLocaleString('en-IN')}` : '';

    // If linked to lead, log deletion activity and optionally revert stage
    if (leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quotationNumber} Deleted / Voided`,
          content: `Quotation (${amountStr}) deleted from system.\nReason: "${effectiveReason}".\nDeleted by: ${deletedByName}.`,
          authorName: deletedByName,
          authorRole: 'SALES'
        }
      });

      // If revertLeadStage is true, check if any other quotation exists for this lead
      if (revertLeadStage) {
        const remainingQuotes = await prisma.quotation.count({
          where: {
            leadId,
            id: { not: id }
          }
        });

        if (remainingQuotes === 0) {
          const currentLead = await prisma.lead.findUnique({ where: { id: leadId } });
          const quoteStages = ['QUOTATION_SENT', 'QUOTATION_DRAFT', 'QUOTATION_PREPARED', 'PENDING_MGR_APPROVAL', 'PENDING_MGMT_APPROVAL', 'QUOTATION_APPROVED'];
          if (currentLead && quoteStages.includes(currentLead.pipelineStage)) {
            await prisma.lead.update({
              where: { id: leadId },
              data: { pipelineStage: 'QUALIFIED' }
            });

            await prisma.leadActivity.create({
              data: {
                leadId,
                type: 'STAGE_CHANGED',
                summary: 'Lead Stage Reverted to Specs Qualified',
                content: `Lead pipeline stage automatically reverted from ${currentLead.pipelineStage} to Specs Qualified following deletion of quotation ${quotationNumber}.`,
                authorName: 'System',
                authorRole: 'SYSTEM'
              }
            });
          }
        }
      }
    }

    // Record in audit log register
    await AuditService.logDeletion({
      entityType: 'QUOTATION',
      entityId: id,
      entityNumber: quotation.quotationNumber,
      partyName: quotation.customerCompany || quotation.customerName,
      amount: quotation.grandTotal,
      reasonCategory,
      reasonText: effectiveReason,
      deletedByName,
      deletedByRole: req.body.deletedByRole || 'SALES',
      details: quotation
    });

    // If linked to a ServiceTicket, update its note
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              serviceHeadNotes: `Quotation ${quotationNumber} voided/deleted (${effectiveReason}).`
            }
          }).catch(() => { });
        }
      }
    } catch (e) { }

    // Delete quotation (cascade deletes quotation items)
    await prisma.quotation.delete({
      where: { id }
    });

    return res.json({
      success: true,
      message: `Quotation ${quotationNumber} deleted successfully. Logical reason recorded in audit logs.`,
      deletedQuotationNumber: quotationNumber
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Submit quotation for 2-stage approval (by Sales Engineer)
router.post('/:id/submit-for-approval', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { submittedByName = 'Sales Engineer' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'PENDING_SALES_MANAGER' }
    });

    if (quote.leadId) {
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'PENDING_MGR_APPROVAL' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quote.quotationNumber} Submitted for Sales Manager Approval`,
          content: `Submitted by ${submittedByName}. Lead stage shifted to 1st Appr (Mgr). Awaiting Stage 1 review and approval.`,
          authorName: submittedByName,
          authorRole: 'SALES'
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Stage 1 Approval by Sales Manager
router.post('/:id/approve-manager', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { managerName = 'Sales Manager', notes = 'Approved commercial and technical scope.' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'PENDING_MANAGEMENT' }
    });

    await syncProductsFromQuotationToMaster(id, managerName).catch(() => {});

    if (quote.leadId) {
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'PENDING_MGMT_APPROVAL' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Stage 1 Approval Passed: Quotation ${quote.quotationNumber}`,
          content: `Approved by Sales Manager ${managerName}.\nNotes: "${notes}".\nLead stage shifted to 2nd Appr (MD). Forwarded to Management for final sign-off.`,
          authorName: managerName,
          authorRole: 'MANAGER'
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export async function syncProductsFromQuotationToMaster(quoteId: string, authorName = 'Executive Approval') {
  const quote = await prisma.quotation.findUnique({
    where: { id: quoteId },
    include: {
      items: {
        include: { product: true }
      }
    }
  });

  if (!quote || !quote.items || quote.items.length === 0) {
    return { created: [], updated: [] };
  }

  const created: string[] = [];
  const updated: string[] = [];

  for (const it of quote.items) {
    let specs: any = {};
    if (it.itemSpecsJson) {
      try {
        specs = JSON.parse(it.itemSpecsJson);
      } catch {
        specs = { technicalScope: it.itemSpecsJson };
      }
    }

    const title = it.description ? it.description.trim() : '';
    if (!title) continue;

    const explicitModelCode = typeof specs.modelCode === 'string' ? specs.modelCode.trim() : '';
    const linkedName = (it.product?.name || '').trim().toLowerCase();
    const isRenamedWithoutCode = Boolean(!explicitModelCode && it.product && linkedName && linkedName !== title.toLowerCase());
    let modelCode = explicitModelCode || (!isRenamedWithoutCode ? (it.product?.itemCode || '').trim() : '');

    if (!modelCode && it.description) {
      const parenMatch = it.description.match(/\(([^)]+)\)$/);
      if (parenMatch) {
        modelCode = parenMatch[1].trim();
      } else {
        const modelMatch = it.description.match(/Model(?:\s*No\.?)?:?\s*([A-Za-z0-9\-_\.\/]+)/i);
        if (modelMatch) {
          modelCode = modelMatch[1].trim();
        }
      }
    }

    const hasExplicitModelCode = Boolean(modelCode);
    if (!modelCode) {
      const slug = title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24).toUpperCase() || 'EQUIP';
      modelCode = `AG-${slug}`;
    }

    const descLower = (title + ' ' + (specs.technicalScope || '')).toLowerCase();
    let category = 'MATERIAL_HANDLING';
    if (descLower.includes('crane') || descLower.includes('hoist') || descLower.includes('eot') || descLower.includes('gantry')) {
      category = 'CRANES_HOISTS';
    } else if (descLower.includes('scissor') || descLower.includes('goods lift') || descLower.includes('aerial') || descLower.includes('dock')) {
      category = 'HYDRAULIC_LIFTS';
    } else if (descLower.includes('stacker')) {
      category = 'STACKERS';
    } else if (descLower.includes('pump') || descLower.includes('valve') || descLower.includes('cylinder') || descLower.includes('power pack')) {
      category = 'HYDRAULIC_COMPONENTS';
    }

    const hsnCode = it.hsnCode || '84279000';
    const basePrice = Number(it.unitRate) || 0;
    const technicalScope = (specs.technicalScope || '').trim();
    const uom = specs.uom || 'NOS';

    let existingProd = null;
    if (it.productId && !isRenamedWithoutCode) {
      const candidate = await prisma.productMaster.findUnique({ where: { id: it.productId } });
      if (candidate) {
        const cleanCandidate = (candidate.itemCode || '').replace(/[\s\-_]+/g, '').toUpperCase();
        const cleanModel = (modelCode || '').replace(/[\s\-_]+/g, '').toUpperCase();
        if (!cleanModel || cleanCandidate === cleanModel) {
          existingProd = candidate;
        }
      }
    }
    if (!existingProd && hasExplicitModelCode && modelCode) {
      existingProd = await prisma.productMaster.findFirst({
        where: {
          itemCode: { equals: modelCode }
        }
      });
    }
    if (!existingProd && title) {
      const allByName = await prisma.productMaster.findMany({
        where: { name: { equals: title } },
        take: 5
      });
      existingProd = allByName[0] || null;
      if (!existingProd) {
        const allProds = await prisma.productMaster.findMany({
          select: { id: true, itemCode: true, name: true, description: true, hsnCode: true, basePrice: true, unit: true, specsJson: true }
        });
        const titleLower = title.toLowerCase();
        existingProd = allProds.find((p) => (p.name || '').trim().toLowerCase() === titleLower) || null;
      }
    }

    if (existingProd) {
      let parsedExistingSpecs: any = {};
      try {
        if (existingProd.specsJson) parsedExistingSpecs = JSON.parse(existingProd.specsJson);
      } catch { }

      parsedExistingSpecs.lastQuotationNumber = quote.quotationNumber;
      parsedExistingSpecs.lastApprovedAt = new Date().toISOString();
      parsedExistingSpecs.lastApprovedBy = authorName;
      if (technicalScope) {
        parsedExistingSpecs.latestApprovedBullets = technicalScope;
      }

      await prisma.productMaster.update({
        where: { id: existingProd.id },
        data: {
          name: title || existingProd.name,
          description: technicalScope || title || existingProd.description,
          hsnCode: hsnCode || existingProd.hsnCode,
          basePrice: basePrice > 0 ? basePrice : existingProd.basePrice,
          unit: uom || existingProd.unit,
          isActive: true,
          specsJson: JSON.stringify(parsedExistingSpecs)
        }
      });

      if (!it.productId || it.productId !== existingProd.id) {
        await prisma.quotationItem.update({
          where: { id: it.id },
          data: { productId: existingProd.id }
        });
      }

      updated.push(`${existingProd.itemCode} (${title || existingProd.name})`);
    } else {
      // Ensure generated itemCode never collides with a different existing product
      let uniqueItemCode = modelCode;
      let suffix = 2;
      while (true) {
        const collision = await prisma.productMaster.findUnique({ where: { itemCode: uniqueItemCode } });
        if (!collision) break;
        uniqueItemCode = `${modelCode}-${suffix}`;
        suffix++;
      }

      const newSpecsMeta = {
        source: 'QUOTATION_LEARNED',
        quotationNumber: quote.quotationNumber,
        learnedAt: new Date().toISOString(),
        approvedBy: authorName,
        bulletPoints: technicalScope
      };

      const newProd = await prisma.productMaster.create({
        data: {
          itemCode: uniqueItemCode,
          name: title,
          category,
          description: technicalScope || title,
          hsnCode,
          gstRate: Number(it.gstPercent) || 18.0,
          basePrice,
          unit: uom,
          isActive: true,
          specsJson: JSON.stringify(newSpecsMeta),
          stockQuantity: 0,
          reorderLevel: 2
        }
      });

      await prisma.quotationItem.update({
        where: { id: it.id },
        data: { productId: newProd.id }
      });

      created.push(`${newProd.itemCode} (${newProd.name})`);
    }
  }

  try {
    const { EquipmentMatcherService } = await import('../services/equipmentMatcherService');
    await EquipmentMatcherService.refreshFromDatabase();
  } catch { }

  return { created, updated };
}

// POST Stage 2 Final Approval by Management / MD
router.post('/:id/approve-management', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { adminName = 'Managing Director', notes = 'Final Management sign-off granted.' } = req.body;

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } }
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'APPROVED' }
    });

    // Automatically sync new products and revised specifications to Product Master
    const syncResult = await syncProductsFromQuotationToMaster(id, adminName);

    if (quote.leadId) {
      const syncSummary = [];
      if (syncResult.created.length > 0) syncSummary.push(`Added ${syncResult.created.length} new product(s) to Master (${syncResult.created.join(', ')})`);
      if (syncResult.updated.length > 0) syncSummary.push(`Updated ${syncResult.updated.length} existing product(s) in Master (${syncResult.updated.join(', ')})`);

      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'QUOTATION_APPROVED' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Stage 2 Final Approval Passed: Quotation ${quote.quotationNumber} APPROVED`,
          content: `Approved by Management (${adminName}).\nNotes: "${notes}".\nQuotation is officially authorized for dispatch! Lead stage moved to Quote Approved.\n\n✨ Product Master Sync:\n${syncSummary.length > 0 ? syncSummary.join('\n') : 'All product specifications verified against Master.'}`,
          authorName: adminName,
          authorRole: 'ADMIN'
        }
      });
    }

    return res.json({
      success: true,
      quotation: updated,
      productMasterSync: syncResult
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Manually sync quotation items into Product Master (e.g. for already approved quotes)
router.post('/:id/sync-products-to-master', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { authorName = 'Executive Sync' } = req.body;
    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const syncResult = await syncProductsFromQuotationToMaster(id, authorName);
    return res.json({
      success: true,
      quotationNumber: quote.quotationNumber,
      syncResult
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Reject / Request Revisions
router.post('/:id/reject-approval', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reviewerName = 'Reviewer', reviewerRole = 'MANAGER', reason = 'Revisions requested' } = req.body;

    const quote = await prisma.quotation.findUnique({ where: { id } });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status: 'DRAFT' }
    });

    if (quote.leadId) {
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'QUOTATION_DRAFT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'STAGE_CHANGED',
          summary: `Quotation ${quote.quotationNumber} Returned to Draft for Revision`,
          content: `Returned to Draft by ${reviewerName} (${reviewerRole}). Lead stage reverted to Quote Draft.\nRevision Feedback: "${reason}".`,
          authorName: reviewerName,
          authorRole: reviewerRole
        }
      });
    }

    return res.json({ success: true, quotation: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Dispatch Approved Quotation to Customer (Specifying Format 1 vs Format 2)
router.post('/:id/send-to-customer', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      selectedFormat = 'STANDARD', // 'STANDARD' (Format 1) | 'TECHNO_COMMERCIAL' (Format 2)
      recipientEmail,
      emailSubject,
      emailBody,
      cc,
      senderName = 'Sales Operations',
      selectedSenderUserId,
      senderUserId,
      senderEmail: bodySenderEmail,
      startNewThread = false,
      shippingAddressId,
      plantName,
      extraAttachments: rawExtraAttachments
    } = req.body;

    let extraAttachments: ReturnType<typeof parseExtraEmailAttachments> = [];
    try {
      extraAttachments = parseExtraEmailAttachments(rawExtraAttachments);
    } catch (attErr: any) {
      return res.status(400).json({ error: attErr.message });
    }

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    // Helper to sanitize & normalize comma/semicolon separated email lists
    const normalizeEmailList = (input?: string): string => {
      if (!input) return '';
      const list = input
        .split(/[;,]+/)
        .map(e => e.trim())
        .filter(e => e.length > 3 && e.includes('@'));
      const seen = new Set<string>();
      const unique: string[] = [];
      for (const email of list) {
        const lower = email.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          unique.push(email);
        }
      }
      return unique.join(', ');
    };

    const targetEmail = normalizeEmailList(recipientEmail || quote.customerEmail);
    if (!targetEmail) {
      return res.status(400).json({ error: 'Customer recipient email is required to dispatch quotation' });
    }

    // Resolve comprehensive CC list: guarantees marketing@aguatech.in AND assigned sales engineer are retained
    let cleanCc = normalizeEmailList(cc || 'marketing@aguatech.in');
    if (!cleanCc.toLowerCase().includes('marketing@aguatech.in')) {
      cleanCc = cleanCc ? `marketing@aguatech.in, ${cleanCc}` : 'marketing@aguatech.in';
    }
    const assignedSalesEmail = quote.lead?.assignedUser?.email?.trim();
    if (assignedSalesEmail && assignedSalesEmail.includes('@')) {
      const lowerCc = cleanCc.toLowerCase();
      if (!lowerCc.includes(assignedSalesEmail.toLowerCase()) && assignedSalesEmail.toLowerCase() !== 'marketing@aguatech.in') {
        cleanCc = `${cleanCc}, ${assignedSalesEmail}`;
      }
    }

    const formatLabel = selectedFormat === 'STANDARD'
      ? 'Format 1: Standard Commercial Quotation'
      : 'Format 2: Techno-Commercial Engineering Offer';

    let parsedSpecs: Record<string, any> = {};
    if (quote.specificationsNotes) {
      try {
        const parsed = JSON.parse(quote.specificationsNotes);
        if (parsed && typeof parsed === 'object') {
          parsedSpecs = parsed;
        }
      } catch {
        parsedSpecs = { notes: String(quote.specificationsNotes) };
      }
    }

    const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    const { resolvedSender, finalCc } = await resolveQuotationSenderAndCc({
      quote,
      parsedSpecs,
      rawCc: cleanCc,
      selectedSenderUserId,
      bodySenderUserId: senderUserId,
      bodySenderEmail,
      bodySenderName: senderName,
      defaultFromEmail,
      normalizeEmailList
    });
    const senderEmail = resolvedSender.email;
    cleanCc = finalCc;

    const isRevisedDispatch = Boolean(parsedSpecs.isRevisedAfterSend || parsedSpecs.revisionCode || /-R\d+$/i.test(quote.quotationNumber));
    const revisionInfo = isRevisedDispatch
      ? {
        revisionCode: parsedSpecs.revisionCode || (quote.quotationNumber.match(/-(R\d+)$/i)?.[1]?.toUpperCase() || 'R1'),
        previousQuotationNumber: parsedSpecs.latestRevision?.previousQuotationNumber || parsedSpecs.baseQuotationNumber || undefined,
        previousGrandTotal: parsedSpecs.latestRevision?.previousGrandTotal,
        editReason: parsedSpecs.latestRevision?.editReason,
        changes: parsedSpecs.latestRevision?.changes
      }
      : null;

    let resolvedThread = EmailThreadService.resolveQuotationThread(
      quote,
      quote.lead,
      startNewThread ? undefined : req.body.inReplyTo
    );

    if (!startNewThread && !resolvedThread.hasExistingThread && !req.body.inReplyTo && targetEmail) {
      try {
        const discovered = await discoverAndSeedGmailThread({
          quote,
          lead: quote.lead,
          customerEmail: targetEmail,
          currentThread: resolvedThread,
          seedIfUnlinked: false,
          timeoutMs: 3500
        });
        resolvedThread = discovered.resolvedThread;
      } catch { }
    }

    // Resolve Gmail threading headers (chaining onto lead inquiry / intro / previous quote / customer replies unless startNewThread=true)
    const threadInReplyTo = !startNewThread
      ? resolvedThread.inReplyTo
      : undefined;
    const threadReferences = !startNewThread
      ? resolvedThread.referencesHeader
      : undefined;

    // Build complete professional proposal email subject:
    // Lock onto existing cycle rootSubject when continuing a thread so Gmail never splits R1/R2 revisions!
    const fallbackSubject = isRevisedDispatch
      ? `Re: Revised Negotiated Quotation ${quote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`
      : `Quotation ${quote.quotationNumber}: Material Handling Equipment - Aguatech Engineers Pvt. Ltd.`;
    const lockedThreadSubject = (!startNewThread && resolvedThread.hasExistingThread && resolvedThread.replySubject)
      ? resolvedThread.replySubject
      : undefined;
    const subject = (emailSubject || '').trim() || lockedThreadSubject || fallbackSubject;

    const updatedEmailThread = EmailThreadService.mergeThreadState(
      startNewThread ? { references: [] } : resolvedThread.threadState,
      {
        subject,
        messageId: threadInReplyTo,
        references: !startNewThread ? resolvedThread.references : [],
        replaceRootSubject: Boolean(startNewThread)
      }
    );
    if (startNewThread) {
      updatedEmailThread.detachedFromLead = true;
    }

    const dispatchMeta = {
      dispatchedAt: new Date().toISOString(),
      formatLabel,
      fromEmail: senderEmail,
      toEmail: targetEmail,
      ccEmail: cleanCc,
      subject,
      dispatchedBy: senderName,
      quotationNumber: quote.quotationNumber,
      isRevisedDispatch,
      revisionCode: revisionInfo?.revisionCode || null,
      extraAttachmentsCount: extraAttachments.length,
      extraAttachmentNames: extraAttachments.map(a => a.filename),
      googleMessageId: !startNewThread ? (parsedSpecs.lastDispatch?.googleMessageId || threadInReplyTo || undefined) : undefined
    };

    const prevDispatchHistory = Array.isArray(parsedSpecs.dispatchHistory) ? parsedSpecs.dispatchHistory : [];
    parsedSpecs.lastDispatch = dispatchMeta;
    parsedSpecs.emailThread = updatedEmailThread;
    parsedSpecs.pendingRevisionDispatch = false;
    parsedSpecs.dispatchHistory = [dispatchMeta, ...prevDispatchHistory].slice(0, 20);
    const updatedNotes = JSON.stringify(parsedSpecs);

    const updated = await prisma.quotation.update({
      where: { id },
      data: {
        status: 'SENT',
        specificationsNotes: updatedNotes
      }
    });

    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';

    // Generate official executive PDF
    let pdfBuffer: Buffer | null = null;
    try {
      pdfBuffer = await QuotationPdfService.generateQuotationPdf(quote, selectedFormat);
    } catch (pdfErr: any) {
      console.error('⚠️ Could not generate Quotation PDF:', pdfErr.message);
    }

    const htmlContent = DocumentEmailTemplate.buildQuotationEmail({
      quote,
      format: selectedFormat,
      coverNote: emailBody,
      senderName,
      revisionInfo,
      salesRep: quote.lead?.assignedUser
    });

    const pdfFilename = buildSafeQuotationPdfFilename(quote);
    const queueAttachments = [
      ...(pdfBuffer
        ? [{
          filename: pdfFilename,
          content: pdfBuffer.toString('base64'),
          contentType: 'application/pdf'
        }]
        : []),
      ...extraAttachments.map(att => ({
        filename: att.filename,
        content: att.contentBase64,
        contentType: att.contentType
      }))
    ];

    // Always enqueue in high-priority dispatch queue for external Office Dispatcher Relay
    const queuedItem = await DispatchQueueService.enqueue({
      type: 'QUOTATION',
      refId: quote.id,
      referenceNumber: quote.quotationNumber,
      to: targetEmail,
      cc: cleanCc,
      fromEmail: senderEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      senderName: senderName || resolvedSender.senderName || 'Aguatech Engineers Pvt. Ltd.',
      subject,
      html: htmlContent,
      inReplyTo: threadInReplyTo,
      references: threadReferences,
      startNewThread: Boolean(startNewThread),
      attachments: queueAttachments
    });

    // If Office Dispatcher Relay is NOT actively polling, attempt direct SMTP in the background
    // WITHOUT blocking the HTTP response (prevents Railway/Cloudflare proxy timeout & Network Error).
    const relayActive = DispatchQueueService.isExternalRelayActive();
    if (isLiveEmailEnabled && !relayActive) {
      const directAttachments = [
        ...(pdfBuffer
          ? [{
            filename: pdfFilename,
            content: pdfBuffer,
            contentType: 'application/pdf'
          }]
          : []),
        ...extraAttachments.map(att => ({
          filename: att.filename,
          content: att.buffer,
          contentType: att.contentType
        }))
      ];
      void EmailService.sendEmailWithResult({
        to: targetEmail,
        subject,
        html: htmlContent,
        cc: cleanCc,
        fromEmail: senderEmail,
        smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
        smtpPass: resolvedSender.appPassword,
        senderName: senderName || resolvedSender.senderName || 'Aguatech Engineers Pvt. Ltd.',
        inReplyTo: threadInReplyTo,
        references: threadReferences,
        attachments: directAttachments.length > 0 ? directAttachments : undefined
      }).then(async (directResult) => {
        if (directResult.success) {
          await DispatchQueueService.markDirectSent(queuedItem.id, directResult.messageId);
          await EmailThreadService.recordMessageInThread({
            quotationId: quote.id,
            leadId: quote.leadId,
            messageId: directResult.messageId,
            subject,
            references: !startNewThread ? updatedEmailThread.references : [],
            resetThread: Boolean(startNewThread),
            direction: 'OUTBOUND'
          }).catch(() => {});
        }
      }).catch((err: any) => {
        console.warn(`Background direct SMTP fallback notice for ${quote.quotationNumber} (Office Dispatcher will deliver):`, err?.message);
      });
    }

    // Persist thread rootSubject back to Quotation + Lead immediately
    await EmailThreadService.recordMessageInThread({
      quotationId: quote.id,
      leadId: quote.leadId,
      messageId: undefined,
      subject,
      references: !startNewThread ? updatedEmailThread.references : [],
      resetThread: Boolean(startNewThread),
      direction: 'OUTBOUND'
    });

    // Record in lead audit timeline and update lead pipeline stage to QUOTATION_SENT
    if (quote.leadId) {
      await prisma.lead.update({
        where: { id: quote.leadId },
        data: { pipelineStage: 'QUOTATION_SENT' }
      });

      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'EMAIL_SENT',
          summary: isRevisedDispatch
            ? `Revised Negotiated Quotation Dispatched: ${quote.quotationNumber} (${revisionInfo?.revisionCode || 'REV'})`
            : `Quotation Dispatched: ${quote.quotationNumber} (${formatLabel})`,
          content: `${isRevisedDispatch ? `Revised Negotiated Quotation ${quote.quotationNumber} (${revisionInfo?.revisionCode})` : `Quotation ${quote.quotationNumber}`} dispatched to customer.\nFrom: ${senderEmail}\nTo: ${targetEmail}\nCC: ${cleanCc}\nSubject: ${subject}\nFormat: ${formatLabel}\nCommercial Total: ₹${quote.grandTotal.toLocaleString('en-IN')}\nAttachments: ${[pdfBuffer ? pdfFilename : null, ...extraAttachments.map(a => a.filename)].filter(Boolean).join(', ') || 'None'}\nDelivery Mode: ${isLiveEmailEnabled ? `LIVE Dispatched via Google Workspace (${senderEmail})` : '🛡️ Safe Testing Mode (Simulated / No external mail sent)'}\nDispatched By: ${senderName}`,
          authorName: senderName,
          authorRole: 'SALES'
        }
      });
    }

    // Automatically save all recipient emails and connect them to the specific Customer Plant
    let savedPlantInfo: any = null;
    try {
      savedPlantInfo = await syncSentEmailsToCustomerPlant({
        quote,
        targetEmail,
        shippingAddressId,
        plantName,
        createCustomerIfMissing: true
      });
    } catch (plantErr: any) {
      console.warn('Could not auto-save customer plant emails on send-to-customer:', plantErr.message);
    }

    return res.json({
      success: true,
      quotation: updated,
      dispatchedMode: isLiveEmailEnabled ? 'LIVE' : 'SIMULATED_SAFE_MODE',
      formatLabel,
      fromEmail: senderEmail,
      recipientEmail: targetEmail,
      pdfGenerated: !!pdfBuffer,
      extraAttachmentsCount: extraAttachments.length,
      extraAttachmentNames: extraAttachments.map(a => a.filename),
      isRevisedDispatch,
      revisionCode: revisionInfo?.revisionCode || null,
      emailThread: updatedEmailThread,
      threadedToMessageId: threadInReplyTo || null,
      savedPlantInfo
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET Download / View Official Quotation PDF (Format 1: Standard or Format 2: Techno-Commercial)
router.get('/:id/pdf', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const format = (req.query.format as string) === 'STANDARD' ? 'STANDARD' : 'TECHNO_COMMERCIAL';

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const pdfBuffer = await QuotationPdfService.generateQuotationPdf(quote, format);
    const filename = buildSafeQuotationPdfFilename(quote);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Verify quotation dispatch status directly against Gmail IMAP
router.post('/:id/verify-gmail', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: { lead: { include: { assignedUser: true } }, customer: true }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const customerEmail = quote.customerEmail || quote.customer?.email || quote.lead?.email;
    const result = await ImapPollerService.verifyQuotationEmailInGmail({
      customerEmail: customerEmail || undefined,
      quotationNumber: quote.quotationNumber,
      customerCompany: quote.customerCompany || undefined,
      customerName: quote.customerName || undefined,
      repEmail: quote.lead?.assignedUser?.email || undefined
    });

    if (result.found && result.matchedEmail) {
      let parsedSpecs: any = {};
      try {
        if (quote.specificationsNotes) {
          parsedSpecs = JSON.parse(quote.specificationsNotes);
        }
      } catch {
        parsedSpecs = {};
      }

      parsedSpecs.verifiedInGmail = {
        verifiedAt: new Date().toISOString(),
        status: result.status,
        uid: result.matchedEmail.uid,
        date: result.matchedEmail.date,
        formattedDate: result.matchedEmail.formattedDate,
        from: result.matchedEmail.from,
        to: result.matchedEmail.to,
        cc: result.matchedEmail.cc,
        subject: result.matchedEmail.subject,
        messageId: result.matchedEmail.messageId,
        channel: result.matchedEmail.channel,
        isSentFromAguatech: result.matchedEmail.isSentFromAguatech,
        isDeliveredToCustomer: result.matchedEmail.isDeliveredToCustomer,
        summaryNote: result.matchedEmail.summaryNote,
        mailboxSearched: result.mailboxSearched,
        totalMatches: result.allMatches?.length || 1
      };

      const updateData: any = {
        specificationsNotes: JSON.stringify(parsedSpecs)
      };

      // If quotation was in DRAFT or APPROVED and the email was actually delivered to customer, mark as SENT
      if ((quote.status === 'DRAFT' || quote.status === 'APPROVED') && result.matchedEmail.isDeliveredToCustomer) {
        updateData.status = 'SENT';
      }

      const updated = await prisma.quotation.update({
        where: { id },
        data: updateData,
        include: {
          items: { include: { product: true } },
          lead: true,
          customer: true,
          salesOrder: true
        }
      });

      await EmailThreadService.recordMessageInThread({
        quotationId: quote.id,
        leadId: quote.leadId,
        messageId: result.matchedEmail.messageId,
        subject: result.matchedEmail.subject,
        direction: result.matchedEmail.isSentFromAguatech ? 'OUTBOUND' : 'INBOUND'
      });

      if (quote.leadId) {
        await prisma.leadActivity.create({
          data: {
            leadId: quote.leadId,
            type: 'EMAIL_SENT',
            summary: `Gmail Delivery Verified: ${result.matchedEmail.subject}`,
            content: `Verified directly via Gmail (${result.mailboxSearched}):\n${result.matchedEmail.summaryNote}\nRecipient: ${result.matchedEmail.to}\nCC: ${result.matchedEmail.cc || 'None'}\nMessage-ID: ${result.matchedEmail.messageId}`,
            authorName: 'Gmail IMAP Verifier',
            authorRole: 'SYSTEM'
          }
        }).catch(() => { });
      }

      return res.json({
        success: true,
        verification: result,
        quotation: updated
      });
    }

    return res.json({
      success: false,
      verification: result,
      quotation: quote
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST generate GST Tax Invoice for completed service & repair quotation
router.post('/:id/generate-service-invoice', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      transporterName = 'Field Service Engineer Van / Hand Delivery',
      vehicleNumber = 'MH-12-SRV-01',
      notes = ''
    } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, salesOrder: { include: { invoices: true } } }
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    // Ensure a sales order exists for this quotation
    let salesOrderId = quotation.salesOrder?.id;
    if (!salesOrderId) {
      const orderCount = await prisma.salesOrder.count();
      const orderNumber = `AG/SO/2026-27/${String(orderCount + 1).padStart(3, '0')}`;
      const newSo = await prisma.salesOrder.create({
        data: {
          orderNumber,
          quotationId: quotation.id,
          customerId: quotation.customerId,
          customerName: quotation.customerName,
          customerCompany: quotation.customerCompany,
          customerPhone: quotation.customerPhone,
          customerPoNumber: `PO-SERVICE-APPROVED`,
          customerPoDate: new Date(),
          totalAmount: quotation.grandTotal,
          advanceReceived: 0,
          balanceAmount: quotation.grandTotal,
          paymentTerms: quotation.paymentTerms || '100% on completion of repair work & testing',
          deliveryTerms: quotation.deliveryTerms || 'Immediate / On-Site Service',
          status: 'DISPATCHED'
        }
      });
      salesOrderId = newSo.id;
    } else {
      await prisma.salesOrder.update({
        where: { id: salesOrderId },
        data: { status: 'DISPATCHED' }
      });
    }

    const invCount = await prisma.salesInvoice.count();
    const invoiceNumber = `AG/INV/2026-27/${String(invCount + 1).padStart(3, '0')}`;

    const taxable = quotation.taxableAmount || (quotation.grandTotal / 1.18);
    const cgst = quotation.cgstAmount || 0;
    const sgst = quotation.sgstAmount || 0;
    const igst = quotation.igstAmount || 0;

    const invoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber,
        salesOrderId,
        customerGst: quotation.customerGst || '27AABCU9603R1ZM',
        billingAddress: quotation.customerAddress || 'Factory Site, Maharashtra',
        shippingAddress: quotation.customerAddress || 'Factory Site, Maharashtra',
        transporterName,
        vehicleNumber,
        lrNumber: `SRV-REP-${Math.floor(10000 + Math.random() * 90000)}`,
        taxableAmount: taxable,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        grandTotal: quotation.grandTotal,
        paymentStatus: 'UNPAID',
        notes: notes || `GST Tax Invoice for Service & Repair Quotation ${quotation.quotationNumber}`
      }
    });

    // Update quotation status to INVOICED
    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: 'INVOICED' }
    });

    // Update linked Service Ticket if any
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              status: 'RESOLVED',
              workDoneSummary: `Service and parts replacement completed. GST Tax Invoice ${invoiceNumber} issued for ₹${quotation.grandTotal.toLocaleString('en-IN')}. Awaiting payment.`
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('Notice updating linked ticket on invoice:', e.message);
    }

    return res.status(201).json({
      success: true,
      message: `Tax Invoice ${invoiceNumber} issued successfully! Tracked in Payment Recovery Hub.`,
      invoice
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST record payment for service quotation and close out loop
router.post('/:id/record-payment', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      amount,
      paymentDate = new Date(),
      paymentMode = 'NEFT_RTGS',
      utrNumber = `UTR-${Date.now().toString().slice(-8)}`,
      notes = 'Service repair invoice payment received in full'
    } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        salesOrder: {
          include: { invoices: true }
        }
      }
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    const receivedAmt = Number(amount) || quotation.grandTotal;

    // 1. Update Invoices under this sales order to PAID
    if (quotation.salesOrder?.invoices && quotation.salesOrder.invoices.length > 0) {
      for (const inv of quotation.salesOrder.invoices) {
        await prisma.salesInvoice.update({
          where: { id: inv.id },
          data: {
            paymentStatus: 'PAID',
            notes: `${inv.notes || ''} | Received ₹${receivedAmt.toLocaleString('en-IN')} via ${paymentMode} UTR: ${utrNumber}`.trim()
          }
        });
      }
    }

    // 2. Update Sales Order balance to 0 and status to COMPLETED
    if (quotation.salesOrder) {
      await prisma.salesOrder.update({
        where: { id: quotation.salesOrder.id },
        data: {
          balanceAmount: 0,
          advanceReceived: quotation.grandTotal,
          status: 'COMPLETED'
        }
      });
    }

    // 3. Update Quotation status to PAID_CLOSED
    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: 'PAID_CLOSED' }
    });

    // 4. Create entry in Accounting Ledger
    await prisma.accountingLedger.create({
      data: {
        entryDate: new Date(paymentDate),
        type: 'PAYMENT_RECEIVED',
        accountName: `${quotation.customerCompany || quotation.customerName} (Service & Repairs)`,
        debit: 0,
        credit: receivedAmt,
        referenceNumber: utrNumber,
        description: `Full payment received for Service Quote ${quotation.quotationNumber} via ${paymentMode}. Ref: ${utrNumber}. ${notes}`
      }
    }).catch((err) => console.warn('Ledger entry notice:', err.message));

    // 5. Update linked Service Ticket to CLOSED
    try {
      if (quotation.specificationsNotes) {
        const specs = JSON.parse(quotation.specificationsNotes);
        if (specs.ticketId) {
          await prisma.serviceTicket.update({
            where: { id: specs.ticketId },
            data: {
              status: 'CLOSED',
              resolutionNotes: `Full payment of ₹${receivedAmt.toLocaleString('en-IN')} received via ${paymentMode} (UTR: ${utrNumber}). Service call officially closed.`
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('Notice updating linked ticket on payment:', e.message);
    }

    return res.json({
      success: true,
      message: `Payment of ₹${receivedAmt.toLocaleString('en-IN')} successfully recorded. Quotation, invoice, and service ticket closed.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// STAGE 4: LIVE INBOX CUSTOMER REPLY READER & SMART EDITABLE NEXT-EMAIL COMPOSER
// =========================================================================

function buildSmartReplySuggestion(
  quote: any,
  latestReply: { subject: string; cleanBody: string; from: string; formattedDate?: string } | null,
  resolvedThread?: { hasExistingThread?: boolean; replySubject?: string } | null
) {
  const customerName = quote.customerName || quote.customerCompany || 'Sir / Madam';
  const greeting = customerName.toLowerCase().includes('sir') || customerName.toLowerCase().includes('madam')
    ? `Dear ${customerName},`
    : `Dear ${customerName} Sir / Madam,`;
  const quoteNo = quote.quotationNumber;
  const totalStr = `Rs. ${(quote.grandTotal || 0).toLocaleString('en-IN')}`;
  const equipName = quote.items?.[0]?.description || quote.lead?.productName || 'Material Handling Equipment';
  const lockedThreadSubject = resolvedThread?.replySubject;
  const baseSubject = lockedThreadSubject
    || (latestReply?.subject
      ? EmailThreadService.formatReplySubject(latestReply.subject)
      : `Re: Quotation ${quoteNo} — ${equipName} | Aguatech Engineers Pvt. Ltd.`);

  const keepChain = Boolean(lockedThreadSubject || latestReply?.subject);

  const quickPresets = [
    {
      id: 'PO_ACCEPTANCE',
      label: '✅ Thank for PO / Next Steps',
      intentLabel: 'ORDER ACCEPTANCE & PROFORMA CONFIRMATION',
      recommendAttachPdf: false,
      subject: keepChain ? baseSubject : `Re: Order Confirmation & Next Steps — Quotation ${quoteNo} | Aguatech Engineers Pvt. Ltd.`,
      body: `${greeting}\n\nThank you very much for your confirmation and for placing your trust in Aguatech Engineers Pvt. Ltd. regarding Quotation ${quoteNo} (${equipName}).\n\nWe are pleased to proceed with your order. To initiate immediate production scheduling and GA drawing release, kindly share:\n- Formal Purchase Order (PO) copy referencing ${quoteNo}\n- GST Billing & Delivery Site Address\n- Site contact person details for technical coordination\n\nUpon receipt of your PO, we will immediately issue the Proforma Invoice with our bank RTGS details and share the manufacturing schedule.\n\nWe look forward to a smooth and timely delivery.`
    },
    {
      id: 'NEGOTIATION',
      label: '🤝 Negotiation / Commercial Clarity',
      intentLabel: 'COMMERCIAL NEGOTIATION RESPONSE',
      recommendAttachPdf: true,
      subject: keepChain ? baseSubject : `Re: Revised Commercial Discussion — Quotation ${quoteNo} | Aguatech Engineers Pvt. Ltd.`,
      body: `${greeting}\n\nThank you for your email and feedback regarding Quotation ${quoteNo} (${totalStr} incl. GST).\n\nWe value your association with Aguatech Engineers Pvt. Ltd. and have carefully reviewed your commercial points. Keeping our engineering manufacturing standards, 125% proof-load testing, and factory warranty intact, we are happy to work out the best feasible commercial structure for you.\n\nPlease find our latest quotation ${quoteNo} attached for reference. We would be glad to connect on a quick 5-minute call today to finalize the commercial terms and delivery timeline.\n\nKindly advise a convenient time or share your target delivery date.`
    },
    {
      id: 'TECHNICAL_QUERY',
      label: '🔧 Technical Clarification / GA Specs',
      intentLabel: 'TECHNICAL ENGINEERING CLARIFICATION',
      recommendAttachPdf: true,
      subject: keepChain ? baseSubject : `Re: Technical Specifications & Clarification — Quotation ${quoteNo} | Aguatech Engineers Pvt. Ltd.`,
      body: `${greeting}\n\nThank you for your technical query regarding ${equipName} (Quotation ${quoteNo}).\n\nPlease note the key engineering highlights for your review:\n- Precision built to industrial safety standards with 125% proof load factory testing prior to dispatch\n- Complete pre-dispatch inspection (PDI) welcome at our Wagholi, Pune manufacturing facility\n- Dedicated after-sales service & spares support backed by our factory warranty\n\n[Add specific technical answers / GA drawing notes here before sending]\n\nPlease let us know if you require a detailed General Arrangement (GA) drawing or a brief technical call with our engineering team.`
    },
    {
      id: 'FOLLOWUP_HOLD',
      label: '📅 Polite Follow-Up / Timeline Check',
      intentLabel: 'COURTESY FOLLOW-UP & PROJECT TIMELINE',
      recommendAttachPdf: false,
      subject: keepChain ? baseSubject : `Re: Follow-Up on Quotation ${quoteNo} — Aguatech Engineers Pvt. Ltd.`,
      body: `${greeting}\n\nThank you for the update regarding Quotation ${quoteNo} (${equipName}).\n\nWe completely understand your internal review process and have noted your timeline. Please feel free to reach out if your procurement or technical team needs any additional commercial clarity, load-test certificates, or reference client installations in the meantime.\n\nWe remain at your service and look forward to hearing from you.`
    }
  ];

  if (!latestReply) {
    return {
      intent: 'NO_REPLY_YET',
      intentLabel: 'PROACTIVE CUSTOMER FOLLOW-UP',
      confidence: 'DEFAULT',
      suggestedSubject: baseSubject,
      suggestedBody: `${greeting}\n\nWe hope you are doing well.\n\nThis is a polite follow-up regarding our Quotation ${quoteNo} (${totalStr} incl. GST) for ${equipName}.\n\nKindly let us know if you have had a chance to review our proposal or if you require any technical clarifications, revised commercial options, or a quick call with our engineering team.\n\nWe look forward to your valuable feedback.`,
      recommendAttachPdf: false,
      quickPresets
    };
  }

  const haystack = `${latestReply.subject || ''} ${latestReply.cleanBody || ''}`.toLowerCase();

  const poKeywords = ['purchase order', 'po attached', 'po copy', 'release po', 'releasing po', 'approved', 'confirm', 'confirmed', 'proceed', 'go ahead', 'accept', 'accepted', 'finalize', 'finalized', 'order placed', 'work order', 'advance payment', 'neft', 'rtgs', 'proforma'];
  const negKeywords = ['discount', 'reduce', 'lower', 'budget', 'high', 'expensive', 'negotiate', 'negotiation', 'best price', 'revised', 'revise', 'final price', 'amc', 'payment term', 'credit', 'delivery time', 'lead time', 'cost', 'rate', 'offer'];
  const techKeywords = ['specification', 'specs', 'drawing', 'ga drawing', 'dimension', 'height', 'capacity', 'voltage', 'phase', 'motor', 'hydraulic', 'pit', 'warranty', 'installation', 'load test', 'certificate', 'catalog', 'brochure', 'civil', 'platform'];
  const holdKeywords = ['hold', 'next week', 'next month', 'internal review', 'management approval', 'discuss', 'get back', 'revert', 'later', 'pending', 'postpone', 'update you'];

  const score = (words: string[]) => words.reduce((acc, w) => acc + (haystack.includes(w) ? 1 : 0), 0);
  const scores = {
    PO_ACCEPTANCE: score(poKeywords),
    NEGOTIATION: score(negKeywords),
    TECHNICAL_QUERY: score(techKeywords),
    FOLLOWUP_HOLD: score(holdKeywords)
  };

  let detected: 'PO_ACCEPTANCE' | 'NEGOTIATION' | 'TECHNICAL_QUERY' | 'FOLLOWUP_HOLD' | 'GENERAL_REPLY' = 'GENERAL_REPLY';
  let maxScore = 0;
  for (const [key, val] of Object.entries(scores) as Array<[keyof typeof scores, number]>) {
    if (val > maxScore) {
      maxScore = val;
      detected = key;
    }
  }

  const matchedPreset = quickPresets.find(p => p.id === detected);
  if (matchedPreset) {
    return {
      intent: detected,
      intentLabel: matchedPreset.intentLabel,
      confidence: maxScore >= 2 ? 'HIGH' : 'MEDIUM',
      suggestedSubject: baseSubject,
      suggestedBody: matchedPreset.body,
      recommendAttachPdf: matchedPreset.recommendAttachPdf,
      quickPresets
    };
  }

  return {
    intent: 'GENERAL_REPLY',
    intentLabel: 'COMMERCIAL REPLY & COORDINATION',
    confidence: 'LOW',
    suggestedSubject: baseSubject,
    suggestedBody: `${greeting}\n\nThank you for your email regarding Quotation ${quoteNo} (${equipName}).\n\nWe have carefully noted your message and would be happy to assist you further. [Add your specific response details here]\n\nPlease feel free to reply to this email or call us directly for immediate coordination.`,
    recommendAttachPdf: false,
    quickPresets
  };
}

// GET /api/quotations/:id/inbox-replies — Read customer email replies (CRM + Live Gmail IMAP) & generate editable next-email suggestion
router.get('/:id/inbox-replies', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const liveScan = req.query.liveScan !== 'false';

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const customerEmail = (quote.customerEmail || quote.customer?.email || quote.lead?.email || '').trim();
    let parsedSpecs: Record<string, any> = {};
    try {
      if (quote.specificationsNotes) parsedSpecs = JSON.parse(quote.specificationsNotes);
    } catch { }
    const baseQuoteNo = parsedSpecs.baseQuotationNumber || quote.quotationNumber.replace(/-R\d+$/i, '');
    let resolvedThread = EmailThreadService.resolveQuotationThread(quote, quote.lead);

    // 1. Load existing CRM EMAIL_RECEIVED and CUSTOMER_REPLY activities
    const crmActivities = quote.leadId
      ? await prisma.leadActivity.findMany({
        where: { leadId: quote.leadId, type: { in: ['EMAIL_RECEIVED', 'CUSTOMER_REPLY'] } },
        orderBy: { createdAt: 'desc' },
        take: 15
      })
      : [];

    const unifiedReplies: Array<{
      id: string;
      source: 'LIVE_IMAP' | 'CRM_TIMELINE';
      messageId?: string;
      date: string;
      formattedDate: string;
      from: string;
      fromEmail: string;
      subject: string;
      cleanBody: string;
      rawSnippet: string;
      hasAttachments: boolean;
      attachmentNames: string[];
    }> = [];

    const seenKeys = new Set<string>();

    // 2. Perform live IMAP scan of info@aguatech.in Inbox / All Mail
    let liveScanStatus: { attempted: boolean; ok: boolean; mailbox?: string; foundCount: number; error?: string } = {
      attempted: false,
      ok: true,
      foundCount: 0
    };
    let gmailThreadMatches: Array<{
      threadKey: string;
      rootSubject: string;
      replySubject: string;
      messageId: string;
      inReplyTo?: string;
      references: string[];
      date: string;
      formattedDate: string;
      timestamp: number;
      from: string;
      to: string;
      cc: string;
      messageCount: number;
      isSentFromAguatech: boolean;
      isDeliveredToCustomer: boolean;
      channel: string;
    }> = [];

    if (liveScan && (customerEmail || quote.quotationNumber || resolvedThread.rootSubject)) {
      liveScanStatus.attempted = true;
      const imapRes = await ImapPollerService.fetchCustomerRepliesForQuotation({
        customerEmail,
        quotationNumber: quote.quotationNumber,
        baseQuotationNumber: baseQuoteNo,
        rootSubject: resolvedThread.rootSubject,
        repEmail: quote.lead?.assignedUser?.email || undefined,
        limit: 8
      });

      liveScanStatus.ok = imapRes.ok;
      liveScanStatus.mailbox = imapRes.mailboxSearched;
      liveScanStatus.foundCount = imapRes.replies.length;
      liveScanStatus.error = imapRes.error;

      for (const r of imapRes.replies) {
        const dedupeKey = (r.messageId || `${r.fromEmail}|${r.subject}|${r.date.slice(0, 13)}`).toLowerCase();
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        unifiedReplies.push({
          id: `imap-${r.uid}`,
          source: 'LIVE_IMAP',
          messageId: r.messageId,
          date: r.date,
          formattedDate: r.formattedDate,
          from: r.from,
          fromEmail: r.fromEmail,
          subject: r.subject,
          cleanBody: r.cleanBody,
          rawSnippet: r.rawSnippet,
          hasAttachments: r.hasAttachments,
          attachmentNames: r.attachmentNames
        });

        // Persist newly discovered live customer replies into LeadActivity (if not already stored)
        if (quote.leadId) {
          const alreadyLogged = crmActivities.some(act =>
            (r.messageId && act.content.includes(r.messageId)) ||
            (act.summary.toLowerCase().includes(r.subject.toLowerCase().slice(0, 35)) &&
              Math.abs(new Date(act.createdAt).getTime() - new Date(r.date).getTime()) < 1000 * 60 * 60 * 12)
          );
          if (!alreadyLogged) {
            await prisma.leadActivity.create({
              data: {
                leadId: quote.leadId,
                type: 'EMAIL_RECEIVED',
                summary: `Customer Email Reply: ${r.subject.slice(0, 90)}`,
                content: `From: ${r.from}\nSubject: ${r.subject}\nDate: ${r.formattedDate}\nMessage-ID: ${r.messageId}\n\n${r.cleanBody.slice(0, 2000)}`,
                authorName: r.from,
                authorRole: 'CUSTOMER'
              }
            }).catch(() => { });
          }
        }
      }

      // Discover all Gmail threads (including older manual/forwarded threads like inquiry chains) & auto-seed unlinked quotes
      try {
        const discovery = await discoverAndSeedGmailThread({
          quote,
          lead: quote.lead,
          customerEmail,
          currentThread: resolvedThread,
          seedIfUnlinked: !resolvedThread.hasExistingThread
        });
        gmailThreadMatches = discovery.gmailThreadMatches;
        if (!resolvedThread.hasExistingThread && discovery.resolvedThread.hasExistingThread) {
          resolvedThread = discovery.resolvedThread;
        }
      } catch { }
    }

    // 3. Merge any CRM EMAIL_RECEIVED items not already present from live IMAP
    for (const act of crmActivities) {
      const msgIdMatch = act.content.match(/Message-ID:\s*(<[^>]+>|\S+)/i);
      const extractedMsgId = msgIdMatch ? msgIdMatch[1].trim() : undefined;
      const subjMatch = act.content.match(/Subject:\s*(.+)/i);
      const extractedSubj = subjMatch ? subjMatch[1].trim() : act.summary.replace(/^Customer Email Reply:\s*/i, '');
      const fromMatch = act.content.match(/From:\s*(.+)/i);
      const extractedFrom = fromMatch ? fromMatch[1].trim() : (act.authorName || customerEmail || 'Customer');

      const dedupeKey = (extractedMsgId || `${extractedFrom}|${extractedSubj}|${new Date(act.createdAt).toISOString().slice(0, 13)}`).toLowerCase();
      if (seenKeys.has(dedupeKey)) continue;
      // Also avoid duplicating by subject snippet if already captured from live IMAP
      const alreadyBySubject = unifiedReplies.some(u =>
        u.subject.toLowerCase().includes(extractedSubj.toLowerCase().slice(0, 30)) &&
        Math.abs(new Date(u.date).getTime() - new Date(act.createdAt).getTime()) < 1000 * 60 * 60 * 24
      );
      if (alreadyBySubject) continue;
      seenKeys.add(dedupeKey);

      const cleanContent = act.content
        .replace(/^(From|Subject|Date|Message-ID):.*\n?/gim, '')
        .trim();

      unifiedReplies.push({
        id: act.id,
        source: 'CRM_TIMELINE',
        messageId: extractedMsgId,
        date: new Date(act.createdAt).toISOString(),
        formattedDate: new Date(act.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }),
        from: extractedFrom,
        fromEmail: customerEmail,
        subject: extractedSubj,
        cleanBody: cleanContent || act.content,
        rawSnippet: (cleanContent || act.content).slice(0, 320),
        hasAttachments: false,
        attachmentNames: []
      });
    }

    unifiedReplies.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const latestReply = unifiedReplies[0] || null;
    if (latestReply?.messageId) {
      const normReplyId = EmailThreadService.normalizeMessageId(latestReply.messageId);
      if (normReplyId && !resolvedThread.references.includes(normReplyId)) {
        await EmailThreadService.recordMessageInThread({
          quotationId: quote.id,
          leadId: quote.leadId,
          messageId: normReplyId,
          subject: latestReply.subject,
          direction: 'INBOUND'
        }).catch(() => {});
        resolvedThread = {
          ...resolvedThread,
          rootSubject: resolvedThread.rootSubject || EmailThreadService.stripSubjectPrefixes(latestReply.subject) || undefined,
          replySubject: resolvedThread.replySubject || EmailThreadService.formatReplySubject(latestReply.subject) || undefined,
          inReplyTo: normReplyId,
          references: EmailThreadService.appendReference(resolvedThread.references, normReplyId),
          referencesHeader: EmailThreadService.appendReference(resolvedThread.references, normReplyId).join(' '),
          hasExistingThread: true
        };
      }
    }
    const suggestion = buildSmartReplySuggestion(quote, latestReply, resolvedThread);

    return res.json({
      quotationId: quote.id,
      quotationNumber: quote.quotationNumber,
      customerEmail,
      customerName: quote.customerName,
      customerCompany: quote.customerCompany,
      fromEmail: process.env.SMTP_FROM_EMAIL || 'info@aguatech.in',
      liveScanStatus,
      replies: unifiedReplies,
      latestReply,
      emailThread: resolvedThread,
      gmailThreadMatches,
      replyHistory: Array.isArray(parsedSpecs.replyHistory) ? parsedSpecs.replyHistory : [],
      suggestion
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/quotations/:id/send-reply — Dispatch user-edited branded HTML reply via info@aguatech.in (threaded to customer email)
router.post('/:id/send-reply', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      to,
      cc,
      subject,
      replyBody,
      attachLatestPdf = false,
      format = 'TECHNO_COMMERCIAL',
      inReplyTo,
      reanchorThread = false,
      threadRootSubject,
      threadReferences,
      intentLabel,
      customerReplyFrom,
      customerReplyDate,
      customerReplySnippet,
      senderName = 'Aguatech Sales Team',
      selectedSenderUserId,
      senderUserId,
      senderEmail: bodySenderEmail,
      shippingAddressId,
      plantName,
      extraAttachments: rawExtraAttachments
    } = req.body;

    let extraAttachments: ReturnType<typeof parseExtraEmailAttachments> = [];
    try {
      extraAttachments = parseExtraEmailAttachments(rawExtraAttachments);
    } catch (attErr: any) {
      return res.status(400).json({ error: attErr.message });
    }

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) return res.status(404).json({ error: 'Quotation not found' });

    const normalizeEmailList = (input?: string): string => {
      if (!input) return '';
      const list = input
        .split(/[;,]+/)
        .map(e => e.trim())
        .filter(e => e.length > 3 && e.includes('@'));
      const seen = new Set<string>();
      const unique: string[] = [];
      for (const email of list) {
        const lower = email.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          unique.push(email);
        }
      }
      return unique.join(', ');
    };

    const targetEmail = normalizeEmailList(to || quote.customerEmail || quote.customer?.email || quote.lead?.email);
    if (!targetEmail) {
      return res.status(400).json({ error: 'Recipient email address is required' });
    }
    if (!replyBody || !String(replyBody).trim()) {
      return res.status(400).json({ error: 'Reply body cannot be empty' });
    }

    let cleanReplyCc = normalizeEmailList(cc || 'marketing@aguatech.in');
    if (!cleanReplyCc.toLowerCase().includes('marketing@aguatech.in')) {
      cleanReplyCc = cleanReplyCc ? `marketing@aguatech.in, ${cleanReplyCc}` : 'marketing@aguatech.in';
    }
    const assignedSalesEmail = quote.lead?.assignedUser?.email?.trim();
    if (assignedSalesEmail && assignedSalesEmail.includes('@')) {
      const lowerCc = cleanReplyCc.toLowerCase();
      if (!lowerCc.includes(assignedSalesEmail.toLowerCase()) && assignedSalesEmail.toLowerCase() !== 'marketing@aguatech.in') {
        cleanReplyCc = `${cleanReplyCc}, ${assignedSalesEmail}`;
      }
    }

    const defaultFromEmail = process.env.SMTP_FROM_EMAIL || 'info@aguatech.in';
    let replySpecMeta: Record<string, any> = {};
    try {
      replySpecMeta = quote.specificationsNotes ? JSON.parse(quote.specificationsNotes) : {};
    } catch {}
    const { resolvedSender, finalCc } = await resolveQuotationSenderAndCc({
      quote,
      parsedSpecs: replySpecMeta,
      rawCc: cleanReplyCc,
      selectedSenderUserId,
      bodySenderUserId: senderUserId,
      bodySenderEmail,
      bodySenderName: senderName,
      defaultFromEmail,
      normalizeEmailList
    });
    const senderEmail = resolvedSender.email;
    cleanReplyCc = finalCc;

    const selectedFormat = format === 'STANDARD' ? 'STANDARD' : 'TECHNO_COMMERCIAL';
    let resolvedThread = EmailThreadService.resolveQuotationThread(quote, quote.lead, inReplyTo);
    if (!reanchorThread && !inReplyTo && !resolvedThread.hasExistingThread && targetEmail) {
      try {
        const discovered = await discoverAndSeedGmailThread({
          quote,
          lead: quote.lead,
          customerEmail: targetEmail,
          currentThread: resolvedThread,
          seedIfUnlinked: true,
          timeoutMs: 3500
        });
        resolvedThread = discovered.resolvedThread;
      } catch { }
    }

    const explicitAnchorId = EmailThreadService.normalizeMessageId(inReplyTo);
    let anchorRefsList = [...resolvedThread.references];
    if (reanchorThread) {
      anchorRefsList = [];
      if (Array.isArray(threadReferences)) {
        for (const r of threadReferences) {
          anchorRefsList = EmailThreadService.appendReference(anchorRefsList, r);
        }
      }
      if (explicitAnchorId) {
        anchorRefsList = EmailThreadService.appendReference(anchorRefsList, explicitAnchorId);
      }
    } else if (explicitAnchorId) {
      anchorRefsList = EmailThreadService.appendReference(anchorRefsList, explicitAnchorId);
    }

    const anchorRootSubject = reanchorThread
      ? (EmailThreadService.stripSubjectPrefixes(threadRootSubject || subject) || resolvedThread.rootSubject)
      : resolvedThread.rootSubject;
    const defaultReplySubject = anchorRootSubject
      ? EmailThreadService.formatReplySubject(anchorRootSubject)
      : (resolvedThread.replySubject || `Re: Quotation ${quote.quotationNumber} — Aguatech Engineers Pvt. Ltd.`);
    const finalSubject = (subject || '').trim() || defaultReplySubject;

    const threadRef = explicitAnchorId || resolvedThread.inReplyTo;
    const threadRefs = anchorRefsList.length > 0 ? anchorRefsList.join(' ') : threadRef;

    let pdfBuffer: Buffer | null = null;
    const pdfFilename = buildSafeQuotationPdfFilename(quote);
    if (attachLatestPdf) {
      try {
        pdfBuffer = await QuotationPdfService.generateQuotationPdf(quote, selectedFormat);
      } catch (pdfErr: any) {
        console.error('⚠️ Could not attach Quotation PDF to reply:', pdfErr.message);
      }
    }

    const htmlContent = DocumentEmailTemplate.buildCustomerReplyEmail({
      quote,
      replyBody: String(replyBody),
      senderName,
      intentLabel: intentLabel || 'COMMERCIAL COMMUNICATION',
      attachedPdfFilename: pdfBuffer ? pdfFilename : undefined,
      customerReplyFrom,
      customerReplyDate,
      customerReplySnippet,
      salesRep: quote.lead?.assignedUser
    });

    const queueAttachments = [
      ...(pdfBuffer
        ? [{
          filename: pdfFilename,
          content: pdfBuffer.toString('base64'),
          contentType: 'application/pdf'
        }]
        : []),
      ...extraAttachments.map(att => ({
        filename: att.filename,
        content: att.contentBase64,
        contentType: att.contentType
      }))
    ];

    // Persist thread anchor BEFORE queuing so Office Dispatcher relays merge onto the exact selected/discovered thread
    if (reanchorThread || !resolvedThread.hasExistingThread || explicitAnchorId) {
      await EmailThreadService.recordMessageInThread({
        quotationId: quote.id,
        leadId: quote.leadId,
        messageId: threadRef,
        subject: anchorRootSubject || finalSubject,
        references: anchorRefsList,
        resetThread: Boolean(reanchorThread),
        direction: 'OUTBOUND'
      });
    }

    const queuedReply = await DispatchQueueService.enqueue({
      type: 'QUOTATION',
      refId: quote.id,
      referenceNumber: quote.quotationNumber,
      to: targetEmail,
      cc: cleanReplyCc,
      fromEmail: senderEmail,
      smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
      senderName: senderName || resolvedSender.senderName || 'Aguatech Engineers Pvt. Ltd.',
      subject: finalSubject,
      html: htmlContent,
      inReplyTo: threadRef,
      references: threadRefs,
      attachments: queueAttachments
    });

    const isLiveEmailEnabled = process.env.ENABLE_LIVE_CUSTOMER_EMAILS === 'true';
    const relayActiveForReply = DispatchQueueService.isExternalRelayActive();
    if (isLiveEmailEnabled && !relayActiveForReply) {
      const directAttachments = [
        ...(pdfBuffer
          ? [{ filename: pdfFilename, content: pdfBuffer, contentType: 'application/pdf' }]
          : []),
        ...extraAttachments.map(att => ({
          filename: att.filename,
          content: att.buffer,
          contentType: att.contentType
        }))
      ];
      void EmailService.sendEmailWithResult({
        to: targetEmail,
        subject: finalSubject,
        html: htmlContent,
        cc: cleanReplyCc,
        fromEmail: senderEmail,
        smtpUser: resolvedSender.usePersonal ? resolvedSender.email : undefined,
        smtpPass: resolvedSender.appPassword,
        senderName: senderName || resolvedSender.senderName || 'Aguatech Engineers Pvt. Ltd.',
        inReplyTo: threadRef,
        references: threadRefs,
        attachments: directAttachments.length > 0 ? directAttachments : undefined
      }).then(async (directReplyRes) => {
        if (directReplyRes.success) {
          await DispatchQueueService.markDirectSent(queuedReply.id, directReplyRes.messageId);
          if (directReplyRes.messageId) {
            await EmailThreadService.recordMessageInThread({
              quotationId: quote.id,
              leadId: quote.leadId,
              messageId: directReplyRes.messageId,
              subject: anchorRootSubject || finalSubject,
              references: anchorRefsList,
              direction: 'OUTBOUND'
            }).catch(() => {});
          }
        }
      }).catch((err: any) => {
        console.warn(`Background direct SMTP reply fallback notice for ${quote.quotationNumber}:`, err?.message);
      });
    }

    // Re-read fresh specificationsNotes so concurrent Office Dispatcher updates (lastDispatch / googleMessageId) are NEVER overwritten
    const freshQuoteRow = await prisma.quotation.findUnique({
      where: { id },
      select: { specificationsNotes: true }
    });
    let parsedSpecs: Record<string, any> = {};
    try {
      const rawSpecs = freshQuoteRow?.specificationsNotes ?? quote.specificationsNotes;
      if (rawSpecs) parsedSpecs = JSON.parse(rawSpecs);
    } catch { }
    const prevReplies = Array.isArray(parsedSpecs.replyHistory) ? parsedSpecs.replyHistory : [];
    const replyRecord = {
      sentAt: new Date().toISOString(),
      to: targetEmail,
      cc: cleanReplyCc || 'marketing@aguatech.in',
      subject: finalSubject,
      bodyPreview: String(replyBody).slice(0, 300),
      attachedPdf: Boolean(pdfBuffer),
      extraAttachmentsCount: extraAttachments.length,
      extraAttachmentNames: extraAttachments.map(a => a.filename),
      intentLabel: intentLabel || 'COMMERCIAL COMMUNICATION',
      sentBy: senderName,
      inReplyTo: threadRef || null,
      messageId: null
    };
    parsedSpecs.replyHistory = [replyRecord, ...prevReplies].slice(0, 25);

    await prisma.quotation.update({
      where: { id },
      data: { specificationsNotes: JSON.stringify(parsedSpecs) }
    });

    if (quote.leadId) {
      await prisma.leadActivity.create({
        data: {
          leadId: quote.leadId,
          type: 'EMAIL_SENT',
          summary: `Customer Reply Sent (${quote.quotationNumber}): ${finalSubject.slice(0, 80)}`,
          content: `From: ${senderEmail}\nTo: ${targetEmail}\nCC: ${cc || 'marketing@aguatech.in'}\nSubject: ${finalSubject}\nPDF Attached: ${pdfBuffer ? pdfFilename : 'No'}\nSent By: ${senderName}\n\n${String(replyBody).slice(0, 1500)}`,
          authorName: senderName,
          authorRole: 'SALES'
        }
      });
    }

    // Automatically save all recipient emails and connect them to the specific Customer Plant
    let savedPlantInfo: any = null;
    try {
      savedPlantInfo = await syncSentEmailsToCustomerPlant({
        quote,
        targetEmail,
        shippingAddressId,
        plantName,
        createCustomerIfMissing: true
      });
    } catch (plantErr: any) {
      console.warn('Could not auto-save customer plant emails on send-reply:', plantErr.message);
    }

    return res.json({
      success: true,
      dispatchedMode: isLiveEmailEnabled ? 'LIVE' : 'SIMULATED_SAFE_MODE',
      fromEmail: senderEmail,
      recipientEmail: targetEmail,
      subject: finalSubject,
      attachedPdf: Boolean(pdfBuffer),
      replyRecord,
      savedPlantInfo
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH /api/quotations/:id/test-flag — Toggle "Test Entry" flag on a quotation (highlighted cleanly & excluded from Key Quotations pipeline)
router.patch('/:id/test-flag', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });
    if (!quote) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    let specsObj: Record<string, any> = {};
    if (quote.specificationsNotes) {
      try {
        const parsed = JSON.parse(quote.specificationsNotes);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          specsObj = parsed;
        } else {
          specsObj = { notes: quote.specificationsNotes };
        }
      } catch {
        specsObj = { notes: quote.specificationsNotes };
      }
    }

    const nextIsTest = typeof req.body?.isTestEntry === 'boolean'
      ? req.body.isTestEntry
      : !Boolean(specsObj.isTestEntry || specsObj.isTest);

    specsObj.isTestEntry = nextIsTest;
    specsObj.isTest = nextIsTest;
    specsObj.isTestMarkedAt = new Date().toISOString();

    const updated = await prisma.quotation.update({
      where: { id },
      data: { specificationsNotes: JSON.stringify(specsObj) },
      include: {
        items: { include: { product: true } },
        lead: { include: { assignedUser: true } },
        customer: true
      }
    });

    return res.json({
      success: true,
      isTestEntry: nextIsTest,
      quotation: updated,
      message: nextIsTest
        ? `Quotation ${quote.quotationNumber} highlighted as 🧪 Test Entry and excluded from Key Quotations.`
        : `Quotation ${quote.quotationNumber} unmarked as Test Entry.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
