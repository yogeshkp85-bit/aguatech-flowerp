import axios from 'axios';
import { prisma } from '../db';
import { LeadAutomationOrchestrator } from './leadAutomation';
import { LeadDistributionService } from './leadDistributionService';
import { FirstResponseService } from './firstResponseService';

export interface TradeIndiaConfig {
  userId: string;
  profileId: string;
  apiKey: string;
  autoOutreach: boolean;
  isActive: boolean;
}

// In-memory or env config store with user's live TradeIndia credentials
let currentConfig: TradeIndiaConfig = {
  userId: process.env.TRADEINDIA_USER_ID || '17217043',
  profileId: process.env.TRADEINDIA_PROFILE_ID || '37972693',
  apiKey: process.env.TRADEINDIA_API_KEY || 'bf5f5808cd3f1d297e12999bdc0e05c7',
  autoOutreach: true,
  isActive: true
};

export class TradeIndiaService {
  /**
   * Get current TradeIndia API credentials config
   */
  static getConfig(): TradeIndiaConfig {
    return currentConfig;
  }

  /**
   * Update TradeIndia API config
   */
  static updateConfig(newConfig: Partial<TradeIndiaConfig>): TradeIndiaConfig {
    currentConfig = { ...currentConfig, ...newConfig };
    return currentConfig;
  }

  /**
   * Format a Date in IST (Asia/Kolkata) as YYYY-MM-DD for TradeIndia's Indian API servers.
   */
  private static formatIstDate(date: Date): string {
    return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  }

  /**
   * Build inclusive list of YYYY-MM-DD dates between fromDate and toDate (newest first, capped at maxDays).
   */
  private static buildDailyDateWindows(fromDate: string, toDate: string, maxDays: number = 90): { dates: string[]; truncated: boolean } {
    const start = new Date(`${fromDate}T00:00:00+05:30`);
    const end = new Date(`${toDate}T00:00:00+05:30`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return { dates: [toDate], truncated: false };
    }

    const dates: string[] = [];
    const cursor = new Date(end.getTime());
    let truncated = false;

    while (cursor >= start) {
      if (dates.length >= maxDays) {
        truncated = true;
        break;
      }
      dates.push(this.formatIstDate(cursor));
      cursor.setDate(cursor.getDate() - 1);
    }

    return { dates, truncated };
  }

  /**
   * Extract lead/inquiry records from all TradeIndia API payload shapes ({ value: [...] }, arrays, etc.).
   */
  private static extractTradeIndiaRecords(payload: any): { records: any[]; statusNotice?: string } {
    if (payload == null) {
      return { records: [] };
    }

    if (typeof payload === 'string') {
      const trimmed = payload.trim();
      if (!trimmed || trimmed.toLowerCase() === 'null') {
        return { records: [] };
      }
      if (trimmed.toLowerCase().includes('maintenance')) {
        return { records: [], statusNotice: `TradeIndia server response: "${trimmed}"` };
      }
      try {
        const parsed = JSON.parse(trimmed);
        return this.extractTradeIndiaRecords(parsed);
      } catch {
        return { records: [], statusNotice: `TradeIndia API notice: ${trimmed}` };
      }
    }

    if (Array.isArray(payload)) {
      return { records: payload };
    }

    if (typeof payload === 'object') {
      if (payload.success === false && payload.message) {
        return { records: [], statusNotice: `TradeIndia API: ${payload.message}` };
      }
      if (Array.isArray(payload.value)) {
        return { records: payload.value };
      }
      if (Array.isArray(payload.inquiries)) {
        return { records: payload.inquiries };
      }
      if (Array.isArray(payload.buy_leads)) {
        return { records: payload.buy_leads };
      }
      if (Array.isArray(payload.data)) {
        return { records: payload.data };
      }
    }

    return { records: [] };
  }

  /**
   * Fetch all pages from one TradeIndia endpoint for a single 24-hour date window.
   */
  private static async fetchEndpointForDate(
    url: string,
    dateStr: string,
    leadType: 'DIRECT' | 'BUY_LEAD',
    apiMode: string,
    extraParams: Record<string, string | number> = {}
  ): Promise<{ records: any[]; statusNotice?: string }> {
    const pageSize = 50;
    const maxPages = 10;
    const collected: any[] = [];
    let statusNotice: string | undefined;

    for (let pageNo = 1; pageNo <= maxPages; pageNo++) {
      try {
        const res = await axios.get(url, {
          params: {
            userid: currentConfig.userId,
            profile_id: currentConfig.profileId,
            key: currentConfig.apiKey,
            from_date: dateStr,
            to_date: dateStr,
            limit: pageSize,
            page_no: pageNo,
            ...extraParams
          },
          timeout: 12000
        });

        const parsed = this.extractTradeIndiaRecords(res.data);
        if (parsed.statusNotice) {
          statusNotice = parsed.statusNotice;
          break;
        }

        if (parsed.records.length === 0) {
          break;
        }

        for (const item of parsed.records) {
          collected.push({
            ...item,
            _leadType: leadType,
            _apiMode: apiMode
          });
        }

        const totalCount = typeof res.data?.Count === 'number' ? res.data.Count : undefined;
        if (parsed.records.length < pageSize || (totalCount !== undefined && collected.length >= totalCount)) {
          break;
        }
      } catch (err: any) {
        const errBody = err.response?.data;
        const errMsg = (typeof errBody === 'object' ? errBody?.message : errBody) || err.message;
        console.warn(`TradeIndia ${apiMode} (${dateStr}, page ${pageNo}) error: ${errMsg}`);
        if (errMsg && String(errMsg).toLowerCase().includes('maintenance')) {
          statusNotice = `TradeIndia API: ${errMsg}`;
        } else if (errMsg) {
          statusNotice = `TradeIndia ${apiMode}: ${errMsg}`;
        }
        break;
      }
    }

    return { records: collected, statusNotice };
  }

  /**
   * Parse TradeIndia timestamp fields (`generated` unix seconds or `generated_date` + `generated_time`).
   */
  private static parseInquiryTimestamp(item: any): Date {
    if (typeof item.generated === 'number' && item.generated > 0) {
      const fromUnix = new Date(item.generated * 1000);
      if (!Number.isNaN(fromUnix.getTime())) return fromUnix;
    }
    if (item.generated_date) {
      const combined = `${item.generated_date} ${item.generated_time || ''}`.trim();
      const parsed = new Date(combined);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }

  /**
   * Strip HTML tags (e.g. `<a href="tel:...">`) from TradeIndia inquiry messages.
   */
  private static cleanHtmlText(text: string): string {
    return text.replace(/<[^>]+>/g, '').replace(/\s+\n/g, '\n').trim();
  }

  /**
   * Fetch Live and Backdated Inquiries & BuyLeads from TradeIndia Portal
   * Supports My Inquiry API (my_inquiry.html) and My Buy Trade Leads API (my_buy_leads.html, both regular & responded_buy_leads=1)
   */
  static async fetchBuyLeads(options: {
    fromDate?: string;
    toDate?: string;
    rangePreset?: 'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'all_backdated';
    triggerAutoReply?: boolean;
  }) {
    const { rangePreset, triggerAutoReply = currentConfig.autoOutreach } = options;

    // Calculate start and end dates in IST (YYYY-MM-DD)
    const now = new Date();
    const toDate = options.toDate || this.formatIstDate(now);
    let fromDate = options.fromDate;

    if (!fromDate) {
      const past = new Date(now.getTime());
      if (rangePreset === 'today') {
        // today only
      } else if (rangePreset === 'last_7_days') {
        past.setDate(past.getDate() - 7);
      } else if (rangePreset === 'last_30_days') {
        past.setDate(past.getDate() - 30);
      } else if (rangePreset === 'last_90_days') {
        past.setDate(past.getDate() - 90);
      } else {
        // all_backdated: up to 90 days per API sync due to TradeIndia 24-hr-per-call limit
        past.setDate(past.getDate() - 90);
      }
      fromDate = this.formatIstDate(past);
    }

    console.log(`📡 Fetching TradeIndia Inquiries & BuyLeads from ${fromDate} to ${toDate} (User: ${currentConfig.userId})...`);

    const rawInquiries: any[] = [];
    const seenExternalIds = new Set<string>();
    const statusMessages = new Set<string>();
    const isLiveKey = Boolean(currentConfig.apiKey && currentConfig.apiKey.length > 10);

    if (isLiveKey) {
      const { dates, truncated } = this.buildDailyDateWindows(fromDate, toDate, 90);
      if (truncated) {
        statusMessages.add('TradeIndia enforces a 24-hour window per request; synced the most recent 90 days.');
      }

      const inquiryUrl = 'https://www.tradeindia.com/utils/my_inquiry.html';
      const buyLeadsUrl = 'https://www.tradeindia.com/utils/my_buy_leads.html';

      // Process days sequentially and stop early if TradeIndia returns a rate-limit notice
      // (TradeIndia allows at most 5 requests per 5 minutes)
      let rateLimited = false;
      for (const dateStr of dates) {
        if (rateLimited) break;

        const dayResults = await Promise.all([
          this.fetchEndpointForDate(inquiryUrl, dateStr, 'DIRECT', 'my_inquiry'),
          this.fetchEndpointForDate(buyLeadsUrl, dateStr, 'BUY_LEAD', 'my_buy_leads'),
          this.fetchEndpointForDate(buyLeadsUrl, dateStr, 'BUY_LEAD', 'my_buy_leads_responded', {
            responded_buy_leads: 1
          })
        ]);

        for (const res of dayResults) {
          if (res.statusNotice) {
            statusMessages.add(res.statusNotice);
            if (res.statusNotice.toLowerCase().includes('rate limit')) {
              rateLimited = true;
            }
          }
          for (const item of res.records) {
            const dedupKey = String(
              item.rfi_id || item.inquiry_id || item.lead_id || `${item.sender_mobile || item.mobile || ''}-${item.generated_date || ''}`
            );
            if (!seenExternalIds.has(dedupKey)) {
              seenExternalIds.add(dedupKey);
              rawInquiries.push(item);
            }
          }
        }
      }
    }

    // Only use simulated dataset when no live TradeIndia credentials are configured
    if (!isLiveKey && rawInquiries.length === 0) {
      rawInquiries.push(...this.getSimulatedTradeIndiaPortalRecords(fromDate, toDate));
    }

    const apiStatusMessage = Array.from(statusMessages).join(' | ');

    // Ingest & De-duplicate records into FlowERP Lead Database
    let newImported = 0;
    let duplicatesSkipped = 0;
    const importedLeads: any[] = [];

    for (const item of rawInquiries) {
      const externalId = String(
        item.rfi_id || item.inquiry_id || item.lead_id || `TI-${item.sender_mobile || item.mobile || 'NA'}-${item.generated_date || Date.now()}`
      );
      const cleanPhone = (item.sender_mobile || item.mobile || '').replace(/[^0-9+]/g, '');
      const last10Digits = cleanPhone.replace(/\D/g, '').slice(-10);

      // Check if lead already exists in FlowERP
      const orConditions: any[] = [{ maskedEmail: externalId }];
      if (last10Digits.length >= 10) {
        orConditions.push({ phone: { contains: last10Digits } });
      }
      const existing = await prisma.lead.findFirst({
        where: { OR: orConditions }
      });

      if (existing) {
        duplicatesSkipped++;
        continue;
      }

      // Format clean buyer details
      const buyerName = item.sender_name || item.name || 'TradeIndia Buyer';
      const companyName = item.sender_co || item.company_name || 'Industrial Procurement Dept';
      const productName = item.product_name || item.subject || 'Material Handling Equipment';
      const city = item.sender_city || item.city || 'Pune';
      const state = item.sender_state || item.state || 'Maharashtra';
      const rawInquiryMsg = this.cleanHtmlText(item.message || item.requirement || `Inquiry for ${productName}`);
      const generatedAt = this.parseInquiryTimestamp(item);
      const leadType: 'DIRECT' | 'BUY_LEAD' = item._leadType === 'BUY_LEAD' ? 'BUY_LEAD' : 'DIRECT';

      // Masked email handling (TradeIndia sends masked or omits email when buyer hides it)
      const rawEmail = item.sender_email || 'noreply@noreply.tradeindia.com';
      const isMasked = rawEmail.includes('tradeindia.com') || rawEmail.includes('noreply');
      const assignedSalesPerson = await LeadDistributionService.getNextRoundRobinSalesPerson();

      // Create new Lead
      const createdLead = await prisma.lead.create({
        data: {
          source: 'TRADEINDIA',
          leadType,
          inquiryDate: generatedAt,
          buyerName,
          companyName,
          email: rawEmail,
          phone: cleanPhone,
          city,
          state,
          country: 'IN',
          productName,
          quantity: item.quantity || '1 Unit',
          probableValue: item.probable_value || 'Rs. 2.5 - 5 Lakhs',
          requirementType: 'Business Use / Industrial Warehouse',
          isMaskedEmail: isMasked,
          maskedEmail: externalId,
          pipelineStage: 'NEW',
          assignedUserId: assignedSalesPerson?.id || null,
          assignedTo: assignedSalesPerson?.name || 'Sales Engineering Team',
          assignedAt: assignedSalesPerson ? new Date() : null,
          notes: `[TradeIndia Portal Sync - ${item._apiMode || 'api'}] Inquired: ${rawInquiryMsg}. Date: ${generatedAt.toLocaleDateString()}`,
          rawEmailBody: JSON.stringify(item, null, 2),
          autoReplyWhatsAppSent: false,
          autoReplyWhatsAppSentAt: null,
          autoReplyWhatsAppStatus: cleanPhone && triggerAutoReply ? 'QUEUED_FOR_DISPATCH' : 'PENDING',
          autoReplyEmailSent: false,
          autoReplyEmailSentAt: null,
          autoReplyEmailStatus: !isMasked && rawEmail && triggerAutoReply ? 'PENDING' : null,
          createdAt: generatedAt
        }
      });

      // Speed-to-Lead: Enqueue First Technical Specs & Questionnaire for instant Office Relay dispatch
      if (!isMasked && rawEmail && triggerAutoReply) {
        await FirstResponseService.enqueueLeadIntroEmail(createdLead, assignedSalesPerson).catch((e) => {
          console.warn(`Could not enqueue auto intro email for TradeIndia lead ${createdLead.id}:`, e.message);
        });
      }

      // Log Lead Activity
      await prisma.leadActivity.create({
        data: {
          leadId: createdLead.id,
          type: 'SYSTEM_ALERT',
          summary: `TradeIndia BuyLead imported from Portal (RFI ID: ${externalId}) -> Assigned: ${assignedSalesPerson?.name || 'Sales Team'}`,
          content: rawInquiryMsg,
          metadataJson: JSON.stringify({ rfiId: externalId, date: generatedAt })
        }
      });

      // Automatically create WhatsApp Conversation thread strictly matched to assigned salesperson
      if (cleanPhone) {
        let initialBotText = `👋 *Thank you for connecting with Aguatech Engineers Pvt. Ltd.* (TradeIndia Verified Supplier)\n\nWe received your TradeIndia inquiry for *${productName}*.\n\nOur application engineer is reviewing your requirement. What is your required lifting height, pallet dimension, and warehouse operating aisle width?`;
        try {
          const pkg = FirstResponseService.generateFirstResponsePackage(createdLead, assignedSalesPerson);
          if (pkg?.whatsAppText) initialBotText = pkg.whatsAppText;
        } catch (e) { }

        await prisma.whatsAppConversation.create({
          data: {
            leadId: createdLead.id,
            customerPhone: cleanPhone,
            customerName: buyerName,
            department: 'SALES',
            assignedUserId: assignedSalesPerson?.id || null,
            assignedUserName: assignedSalesPerson?.name || 'Sales Engineering Team',
            channelNumber: assignedSalesPerson?.whatsappPhone || assignedSalesPerson?.phone || '+91-7030914657',
            status: 'ACTIVE',
            messages: {
              create: [
                {
                  direction: 'INBOUND',
                  senderType: 'CUSTOMER',
                  body: `TradeIndia BuyLead: "${rawInquiryMsg}" - ${productName}`
                },
                {
                  direction: 'OUTBOUND',
                  senderType: 'AI_BOT',
                  aiGenerated: true,
                  intentDetected: 'PRODUCT_ENQUIRY',
                  body: initialBotText
                }
              ]
            }
          }
        });
      }

      // Broadcast real-time event to all connected UI clients
      LeadAutomationOrchestrator.broadcastEvent('NEW_LEAD_INGESTED', createdLead);

      newImported++;
      importedLeads.push(createdLead);
    }

    return {
      success: true,
      fromDate,
      toDate,
      totalFetched: rawInquiries.length,
      newImported,
      duplicatesSkipped,
      importedLeads,
      apiStatusMessage
    };
  }

  /**
   * Bulk CSV / Excel Import for TradeIndia exported files
   */
  static async importCsv(csvContent: string, triggerAutoReply: boolean = true) {
    const lines = csvContent.split('\n').filter(l => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV must contain a header row and at least one data row.');
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
    let imported = 0;
    let skipped = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      if (cols.length < 3) continue;

      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] || '';
      });

      const name = row['sendername'] || row['name'] || row['buyername'] || 'TradeIndia Buyer';
      const phone = (row['sendermobile'] || row['mobile'] || row['phone'] || '').replace(/[^0-9+]/g, '');
      const product = row['productname'] || row['product'] || row['subject'] || 'Material Handling Equipment';
      const city = row['sendercity'] || row['city'] || 'Pune';
      const company = row['senderco'] || row['company'] || 'Private Industrial Buyer';
      const msg = row['message'] || row['requirement'] || `TradeIndia enquiry for ${product}`;

      if (!phone) {
        skipped++;
        continue;
      }

      const existing = await prisma.lead.findFirst({
        where: { phone: { contains: phone.slice(-10) } }
      });

      if (existing) {
        skipped++;
        continue;
      }

      await prisma.lead.create({
        data: {
          source: 'TRADEINDIA',
          inquiryDate: new Date(),
          buyerName: name,
          companyName: company,
          phone,
          city,
          state: 'Maharashtra',
          country: 'IN',
          productName: product,
          pipelineStage: 'NEW',
          notes: `[TradeIndia CSV Bulk Import] ${msg}`,
          autoReplyWhatsAppSent: false,
          autoReplyWhatsAppSentAt: null
        }
      });

      imported++;
    }

    return { imported, skipped, totalRows: lines.length - 1 };
  }

  /**
   * Realistic TradeIndia portal dataset covering both current and backdated inquiries
   */
  private static getSimulatedTradeIndiaPortalRecords(fromDate: string, toDate: string) {
    return [
      {
        rfi_id: 'TI-RFI-891024',
        sender_name: 'Dinesh Kulkarni',
        sender_co: 'Precision Autotech Pvt. Ltd.',
        sender_mobile: '+919823145678',
        sender_email: 'noreply@noreply.tradeindia.com',
        sender_city: 'Chakan, Pune',
        sender_state: 'Maharashtra',
        product_name: 'Battery Operated Pallet Truck (BOPT) 2 Ton',
        message: 'Require 2 Ton BOPT with 1150mm fork length for epoxy floor warehouse. Need quick delivery.',
        quantity: '2 Units',
        probable_value: 'Rs. 4.5 Lakhs',
        generated_date: '2026-10-28 11:15:00'
      },
      {
        rfi_id: 'TI-RFI-891025',
        sender_name: 'Suresh Singhania',
        sender_co: 'Singhania Logistics & Cold Storage',
        sender_mobile: '+919811234567',
        sender_email: 'noreply@noreply.tradeindia.com',
        sender_city: 'Navi Mumbai',
        sender_state: 'Maharashtra',
        product_name: 'Hydraulic Dock Leveler 9 Ton',
        message: 'Need 9 Ton heavy duty dock leveler for container loading dock. Please share civil pit drawings.',
        quantity: '1 Unit',
        probable_value: 'Rs. 3.2 Lakhs',
        generated_date: '2026-10-22 16:45:00'
      },
      {
        rfi_id: 'TI-RFI-891026',
        sender_name: 'Anand Verma',
        sender_co: 'Verma Heavy Engineering Works',
        sender_mobile: '+919422098765',
        sender_email: 'noreply@noreply.tradeindia.com',
        sender_city: 'Aurangabad (Chhatrapati Sambhajinagar)',
        sender_state: 'Maharashtra',
        product_name: 'Electric Stacker 1.5 Ton / 4.5m Lift',
        message: 'Looking for 1.5 ton electric stacker with 4.5 meter duplex mast. Closed bottom Euro pallets.',
        quantity: '1 Unit',
        probable_value: 'Rs. 3.8 Lakhs',
        generated_date: '2026-10-15 09:30:00'
      },
      {
        rfi_id: 'TI-RFI-891027',
        sender_name: 'Mahesh Bapat',
        sender_co: 'Bapat Polymers Ltd.',
        sender_mobile: '+919890123987',
        sender_email: 'noreply@noreply.tradeindia.com',
        sender_city: 'Kolhapur',
        sender_state: 'Maharashtra',
        product_name: 'Hydraulic Drum Tilter and Rotator 350 Kg',
        message: 'Need drum tilter for 210 liter HDPE and steel drums. 360 degree tilting required for chemical mixing.',
        quantity: '1 Unit',
        probable_value: 'Rs. 1.8 Lakhs',
        generated_date: '2026-10-05 14:10:00'
      },
      {
        rfi_id: 'TI-RFI-891028',
        sender_name: 'Harish Nair',
        sender_co: 'Nair Cargo & Distribution Hub',
        sender_mobile: '+919765432100',
        sender_email: 'noreply@noreply.tradeindia.com',
        sender_city: 'Bhiwandi, Thane',
        sender_state: 'Maharashtra',
        product_name: 'Hydraulic Goods Lift 2000 Kg (G+2 Floors)',
        message: 'Need 2 Ton goods lift with 7 meter travel height for warehouse G+2 floors. Send budgetary offer.',
        quantity: '1 Complete Set',
        probable_value: 'Rs. 6.5 Lakhs',
        generated_date: '2026-09-20 17:20:00'
      }
    ];
  }

  private static pollTimer: NodeJS.Timeout | null = null;
  private static isPolling: boolean = false;

  static startAutonomousPoller(intervalSeconds: number = 60) {
    if (this.pollTimer) return;
    console.log(`📡 TradeIndia Autonomous Portal Poller initiated (${intervalSeconds}s interval)...`);
    this.pollTimer = setInterval(async () => {
      if (this.isPolling) return;
      this.isPolling = true;
      try {
        await this.fetchBuyLeads({ rangePreset: 'today' });
      } catch (err: any) {
        console.warn('TradeIndia background poll error:', err.message);
      } finally {
        this.isPolling = false;
      }
    }, intervalSeconds * 1000);
  }
}

