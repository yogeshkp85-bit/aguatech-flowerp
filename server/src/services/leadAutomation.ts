import { prisma } from '../db';
import { EmailScraperService, ParsedLead } from './emailScraper';
import { EmailService } from './emailService';
import { WhatsAppService } from './whatsappService';
import { FirstResponseService } from './firstResponseService';
import { SettingsService } from './settingsService';
import { LeadDistributionService } from './leadDistributionService';

export interface IngestionResult {
  leadId: string;
  lead?: any;
  parsed: ParsedLead;
  emailResult: any;
  whatsAppResult: any;
}

export class LeadAutomationOrchestrator {
  private static broadcastHandler: ((event: string, data: any) => void) | null = null;

  public static setBroadcastHandler(handler: (event: string, data: any) => void) {
    this.broadcastHandler = handler;
  }

  public static broadcastEvent(event: string, data: any) {
    if (this.broadcastHandler) {
      this.broadcastHandler(event, data);
    }
  }

  /**
   * Main pipeline: Ingest Raw Email -> Parse -> Create Lead -> Trigger Email -> Trigger WhatsApp -> Broadcast
   */
  /**
   * Main pipeline: Ingest Raw Email -> Parse -> Deduplicate -> Generate First Response -> Safe Review Mode -> Broadcast
   */
  public static async processIncomingEmail(
    subject: string, 
    rawBody: string, 
    fromHeader?: string, 
    emailDate?: Date
  ): Promise<IngestionResult> {
    // Step 0: Check if this email is an ongoing Customer Reply / Discussion Thread
    const senderEmailMatch = fromHeader?.match(/<([^>]+)>/) || fromHeader?.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    const senderEmail = senderEmailMatch ? senderEmailMatch[1].trim().toLowerCase() : '';
    const isMarketplaceAlert = senderEmail.includes('indiamart') || 
                               senderEmail.includes('tradeindia') || 
                               fromHeader?.toLowerCase().includes('indiamart') || 
                               fromHeader?.toLowerCase().includes('tradeindia') ||
                               subject.toLowerCase().includes('buyer details for') ||
                               subject.toLowerCase().includes('enquiry for') ||
                               subject.toLowerCase().includes('buylead');

    // If sender is NOT an automated marketplace alert, check if it matches an existing lead (Customer Reply)
    if (senderEmail && !isMarketplaceAlert && !senderEmail.includes('google.com') && !senderEmail.includes('aguatech')) {
      const existingCustomerLead = await prisma.lead.findFirst({
        where: {
          OR: [
            { email: { equals: senderEmail } },
            { maskedEmail: { equals: senderEmail } }
          ]
        },
        include: {
          assignedUser: true
        }
      });

      if (existingCustomerLead) {
        console.log(`💬 Ongoing Customer Discussion: Received email reply from ${senderEmail} for Lead #${existingCustomerLead.id} (${existingCustomerLead.buyerName})`);
        
        // Record Customer Reply in Lead Activity
        await prisma.leadActivity.create({
          data: {
            leadId: existingCustomerLead.id,
            type: 'CUSTOMER_REPLY',
            summary: `Customer Reply: "${subject}"`,
            content: rawBody.slice(0, 5000),
            authorName: existingCustomerLead.buyerName || senderEmail,
            authorRole: 'CUSTOMER',
            metadataJson: JSON.stringify({
              from: fromHeader,
              senderEmail,
              subject,
              receivedAt: emailDate || new Date()
            })
          }
        });

        // Advance pipeline stage and update followup status
        const nextStage = existingCustomerLead.pipelineStage === 'NEW' ? 'CONTACTED' : existingCustomerLead.pipelineStage;
        const updatedLead = await prisma.lead.update({
          where: { id: existingCustomerLead.id },
          data: {
            pipelineStage: nextStage,
            followupStatus: 'REPLY_RECEIVED',
            followupNotes: `Customer replied on ${new Date().toLocaleDateString('en-IN')}: "${subject}". Continuous discussion active.`,
            updatedAt: new Date()
          }
        });

        // Broadcast to live Web UI
        if (this.broadcastHandler) {
          this.broadcastHandler('CUSTOMER_REPLY_RECEIVED', {
            leadId: existingCustomerLead.id,
            buyerName: existingCustomerLead.buyerName,
            productName: existingCustomerLead.productName,
            subject,
            senderEmail,
            assignedTo: existingCustomerLead.assignedTo
          });
        }

        return {
          leadId: existingCustomerLead.id,
          lead: updatedLead,
          parsed: {
            source: existingCustomerLead.source,
            buyerName: existingCustomerLead.buyerName,
            productName: existingCustomerLead.productName,
            email: existingCustomerLead.email,
            phone: existingCustomerLead.phone,
            rawDetails: {}
          } as any,
          emailResult: { status: 'CUSTOMER_REPLY_RECORDED', note: 'Logged to existing lead conversation without creating duplicate' },
          whatsAppResult: { status: 'CUSTOMER_REPLY_RECORDED' }
        };
      }
    }

    // Step 1: Parse the email with strict commercial validation
    const parsed = EmailScraperService.parseLeadEmail(subject, rawBody, fromHeader);
    if (!parsed || !parsed.phone) {
      console.log(`⚠️ Email skipped (not a valid commercial buyer lead): "${subject}"`);
      return {
        leadId: '',
        lead: null,
        parsed: parsed as any,
        emailResult: null,
        whatsAppResult: null
      };
    }

    // Step 2: Strict Deduplication Check
    // A) Check phone number (last 10 digits)
    const last10Digits = parsed.phone.replace(/[^0-9]/g, '').slice(-10);
    let existingLead = null;

    if (last10Digits.length === 10) {
      existingLead = await prisma.lead.findFirst({
        where: { phone: { contains: last10Digits } }
      });
    }

    // B) Check email (if valid customer email)
    if (!existingLead && parsed.email && !parsed.email.includes('noreply') && !parsed.email.includes('tradeindia') && !parsed.email.includes('indiamart')) {
      existingLead = await prisma.lead.findFirst({
        where: { email: parsed.email }
      });
    }

    // C) Check maskedEmail if present
    if (!existingLead && parsed.maskedEmail) {
      existingLead = await prisma.lead.findFirst({
        where: { maskedEmail: parsed.maskedEmail }
      });
    }

    if (existingLead) {
      console.log(`🔄 Deduplication: Skipping existing lead #${existingLead.id} for ${parsed.buyerName} (${parsed.phone})`);
      return {
        leadId: existingLead.id,
        lead: existingLead,
        parsed,
        emailResult: { status: 'EXISTING_LEAD_SKIPPED' },
        whatsAppResult: { status: 'EXISTING_LEAD_SKIPPED' }
      };
    }

    // Step 3: Format specs summary
    const specsArray = Object.entries(parsed.rawDetails).map(([k, v]) => `${k}: ${v}`);
    const specsSummary = specsArray.length > 0 ? specsArray.join(' | ') : undefined;

    // Use actual email timestamp if available, fallback to now
    const actualInquiryDate = emailDate && !isNaN(emailDate.getTime()) ? emailDate : new Date();

    // Step 3.5: Execute Round-Robin Team Lead Distribution
    const assignedSalesPerson = await LeadDistributionService.getNextRoundRobinSalesPerson();
    const assignedName = assignedSalesPerson?.name || 'Sales Engineering Team';
    const assignedId = assignedSalesPerson?.id || null;

    // Follow-up scheduled by default in 3 days
    const defaultFollowupDate = new Date();
    defaultFollowupDate.setDate(defaultFollowupDate.getDate() + 3);

    // Step 4: Create Lead in Database with auto-distributed sales engineer
    const lead = await prisma.lead.create({
      data: {
        source: parsed.source,
        leadType: parsed.leadType || 'DIRECT',
        inquiryDate: actualInquiryDate,
        buyerName: parsed.buyerName,
        companyName: parsed.companyName,
        email: parsed.email,
        phone: parsed.phone,
        city: parsed.city,
        state: parsed.state,
        country: parsed.country,
        productName: parsed.productName,
        quantity: parsed.quantity,
        probableValue: parsed.probableValue,
        requirementType: parsed.requirementType,
        buyerDetailsJson: JSON.stringify(parsed.rawDetails),
        rawEmailBody: rawBody,
        isMaskedEmail: parsed.isMaskedEmail,
        maskedEmail: parsed.maskedEmail,
        pipelineStage: 'NEW',
        assignedTo: assignedName,
        assignedUserId: assignedId,
        assignedAt: new Date(),
        followupType: 'MANUAL',
        followupStatus: 'PENDING',
        followupDueDays: 3,
        nextFollowupDate: defaultFollowupDate,
        followupNotes: 'Initial technical requirement qualification and brochure dispatch.',
        autoReplyEmailStatus: 'DRAFT_PENDING_APPROVAL',
        autoReplyWhatsAppStatus: 'DRAFT_PENDING_APPROVAL'
      }
    });

    if (assignedSalesPerson) {
      await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          type: 'LEAD_ASSIGNED',
          summary: `Lead Auto-Distributed to ${assignedSalesPerson.name} (Round-Robin)`,
          content: `Inquiry automatically distributed to ${assignedSalesPerson.name} via B2B Round-Robin Distribution Engine.`,
          authorName: 'Aguatech Auto-Distribution Engine',
          authorRole: 'SYSTEM'
        }
      });
    }

    // Step 5: Automatically generate First Response Package (Company Intro + Catalog + Product Specs + Technical Questionnaire)
    const firstResponse = FirstResponseService.generateFirstResponsePackage({
      buyerName: parsed.buyerName,
      productName: parsed.productName,
      source: parsed.source,
      companyName: parsed.companyName,
      phone: parsed.phone,
      email: parsed.email,
      city: parsed.city,
      state: parsed.state
    }, assignedSalesPerson);

    // Store the generated First Response Draft in Lead Activities
    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: 'OUTREACH_DRAFT_READY',
        summary: `First Outreach & Technical Specs Drafted (${firstResponse.categoryLabel} - Sales: ${assignedName})`,
        content: firstResponse.whatsAppText,
        metadataJson: JSON.stringify(firstResponse)
      }
    });

    // Step 6: Check Auto-Dispatch Mode (Safe Review-First mode by default)
    const settings = SettingsService.getSettings();
    let emailResult: any = { status: 'DRAFT_PENDING_APPROVAL', message: 'First email formatted. Awaiting sales engineer approval.' };
    let whatsAppResult: any = { status: 'DRAFT_PENDING_APPROVAL', message: 'First WhatsApp formatted. Awaiting sales engineer approval.' };

    // Historical leads (>24 hours old) should NEVER trigger automated live outreach
    const isHistoricalLead = Date.now() - actualInquiryDate.getTime() > 24 * 60 * 60 * 1000;

    if (settings.autoDispatchEnabled && !isHistoricalLead) {
      // Live Auto-Dispatch is explicitly enabled by user
      if (parsed.email && !parsed.isMaskedEmail) {
        emailResult = await EmailService.sendInstantIntroductoryEmail({
          to: parsed.email,
          buyerName: parsed.buyerName,
          productName: parsed.productName,
          source: parsed.source,
          specsSummary,
          rawEmailBody: rawBody,
          inquiryDate: actualInquiryDate,
          buyerDetailsJson: JSON.stringify(parsed.rawDetails),
          originalSubject: parsed.rawDetails?.subject || undefined,
          assignedSalesPerson
        });

        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            autoReplyEmailSent: emailResult.success,
            autoReplyEmailSentAt: new Date(),
            autoReplyEmailStatus: emailResult.status
          }
        });
      }

      if (parsed.phone) {
        whatsAppResult = await WhatsAppService.sendInstantIntroductoryWhatsApp({
          toPhone: parsed.phone,
          buyerName: parsed.buyerName,
          productName: parsed.productName,
          source: parsed.source,
          companyName: parsed.companyName,
          email: parsed.email,
          assignedSalesPerson
        });

        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            autoReplyWhatsAppSent: whatsAppResult.success,
            autoReplyWhatsAppSentAt: new Date(),
            autoReplyWhatsAppStatus: whatsAppResult.status
          }
        });
      }
    } else {
      console.log(`📋 Auto-outreach for lead #${lead.id} formatted in REVIEW_FIRST mode. Ready for review.`);
    }

    // Step 6: Broadcast event to live Web UI
    if (this.broadcastHandler) {
      this.broadcastHandler('NEW_LEAD_INGESTED', {
        leadId: lead.id,
        source: parsed.source,
        buyerName: parsed.buyerName,
        productName: parsed.productName,
        phone: parsed.phone,
        email: parsed.email,
        emailStatus: emailResult?.status,
        whatsAppStatus: whatsAppResult?.status
      });
    }

    return {
      leadId: lead.id,
      lead,
      parsed,
      emailResult,
      whatsAppResult
    };
  }
}
