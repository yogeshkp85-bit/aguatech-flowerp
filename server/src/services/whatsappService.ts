import axios from 'axios';
import { prisma } from '../db';

export interface WhatsAppDispatchOptions {
  toPhone: string;
  buyerName: string;
  productName: string;
  source: string;
  companyName?: string;
  catalogUrl?: string;
  email?: string;
  assignedSalesPerson?: {
    id?: string | null;
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    whatsappPhone?: string | null;
    email?: string | null;
  } | null;
}

export interface WhatsAppDispatchResult {
  success: boolean;
  messageId?: string;
  status: 'SENT' | 'SIMULATED' | 'FAILED' | 'QUOTA_EXCEEDED';
  recipient: string;
  formattedMessage: string;
  error?: string;
  currentMonthUsage?: number;
  monthlyLimit?: number;
}

export class WhatsAppService {
  /**
   * Formats Indian mobile number to international format (e.g. 919822301760)
   */
  public static cleanPhoneNumber(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
      return `91${digits}`;
    }
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits;
    }
    return digits;
  }

  /**
   * Resolves live Meta credentials from process.env or systemConfig DB fallback
   */
  public static async resolveCredentials(): Promise<{ token: string; phoneId: string; isLive: boolean }> {
    let token = (process.env.WHATSAPP_TOKEN || '').trim();
    let phoneId = (process.env.WHATSAPP_PHONE_ID || '').trim();
    let isLive = process.env.ENABLE_LIVE_CUSTOMER_WHATSAPP === 'true';

    if (!token || !phoneId) {
      try {
        const configs = await prisma.systemConfig.findMany({
          where: { key: { in: ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'ENABLE_LIVE_CUSTOMER_WHATSAPP'] } }
        });
        for (const c of configs) {
          if (c.key === 'WHATSAPP_TOKEN' && c.value) token = c.value.trim();
          if (c.key === 'WHATSAPP_PHONE_ID' && c.value) phoneId = c.value.trim();
          if (c.key === 'ENABLE_LIVE_CUSTOMER_WHATSAPP') isLive = c.value === 'true';
        }
      } catch (err) {
        // fail-safe ignore
      }
    }

    return { token, phoneId, isLive };
  }

  /**
   * Monthly Quota Guard: Checks current calendar month Meta API usage and enforces the 1,000 free cap
   */
  public static async checkMonthlyQuota(): Promise<{
    isWithinQuota: boolean;
    currentMonthCount: number;
    monthlyLimit: number;
    quotaRemaining: number;
    monthLabel: string;
    autoFallbackToWeb: boolean;
  }> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    let monthlyLimit = 1000;
    let autoFallbackToWeb = true;

    try {
      const configs = await prisma.systemConfig.findMany({
        where: { key: { in: ['WHATSAPP_MONTHLY_LIMIT', 'WHATSAPP_AUTO_FALLBACK_WEB'] } }
      });
      for (const c of configs) {
        if (c.key === 'WHATSAPP_MONTHLY_LIMIT' && c.value) {
          monthlyLimit = parseInt(c.value, 10) || 1000;
        }
        if (c.key === 'WHATSAPP_AUTO_FALLBACK_WEB') {
          autoFallbackToWeb = c.value !== 'false';
        }
      }
    } catch (e) {
      // fail-safe ignore
    }

    // Count live outbound messages in this month
    let currentMonthCount = 0;
    try {
      currentMonthCount = await prisma.whatsAppMessage.count({
        where: {
          direction: 'OUTBOUND',
          createdAt: { gte: startOfMonth }
        }
      });
    } catch (e) {
      // fallback
    }

    const quotaRemaining = Math.max(0, monthlyLimit - currentMonthCount);
    const isWithinQuota = currentMonthCount < monthlyLimit;

    return {
      isWithinQuota,
      currentMonthCount,
      monthlyLimit,
      quotaRemaining,
      monthLabel,
      autoFallbackToWeb
    };
  }

  /**
   * Dispatches high-conversion instant WhatsApp introductory message
   */
  public static async sendInstantIntroductoryWhatsApp(options: WhatsAppDispatchOptions): Promise<WhatsAppDispatchResult> {
    const { toPhone, buyerName, productName, source } = options;

    if (!toPhone) {
      return {
        success: false,
        status: 'FAILED',
        recipient: '',
        formattedMessage: '',
        error: 'No phone number available for WhatsApp dispatch'
      };
    }

    const cleanedPhone = this.cleanPhoneNumber(toPhone);
    const company = process.env.COMPANY_NAME || 'AGUATECH ENGINEERS PVT. LTD.';
    const catalogUrl = options.catalogUrl || process.env.CATALOG_URL || 'https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf';

    // Dynamic sales person assignment
    const repName = options.assignedSalesPerson?.name?.trim() || process.env.SALES_MANAGER_NAME || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = (options.assignedSalesPerson as any)?.whatsappPhone?.trim() || options.assignedSalesPerson?.phone?.trim() || process.env.SALES_MANAGER_PHONE || '+91-7030914657';
    const repEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';

    const hasValidEmail = Boolean(
      options.email &&
      !options.email.includes('noreply') &&
      !options.email.includes('tradeindia') &&
      !options.email.includes('indiamart')
    );

    const emailNoteSentence = hasValidEmail
      ? `\n*📩 Note: We have also dispatched our official technical catalog & equipment specifications email to ${options.email}. Please check your inbox.*\n`
      : '';

    const formattedMessage =
      `*Dear ${buyerName || 'Sir/Madam'},*

Greetings from *${company}* (Pune)!
This is *${repName}* (${repDesignation}) following up on your inquiry for *${productName}* received via *${source}*.
${emailNoteSentence}
🛠️ *Technical Suitability First:*
Because industrial material handling and lifting machinery must match your specific plant layout, duty cycle, and safety standards, our engineering team first reviews technical requirements and product range suitability with you before commercial terms.

We are a premier manufacturer of heavy-duty Material Handling Equipment (MHE):
🔹 *Authorized Dealer for DINGLI:* Access Work Platforms (AWP), Electric Scissor Lifts & Boom Lifts (up to 40m).
🔹 *Authorized Distributor for STAKON:* Full Electric Stackers (Walkie & Stand-on), Reach Stackers & BOPT.
🔹 *In-House AEPL Manufacturing:* Goods Lifts, Mobile/Pit Scissor Lifts, Dock Levellers, Drum Lifters & Shop Cranes.

📥 *Download Complete 2026 MHE Technical Catalogue:*
${catalogUrl}

📋 *To evaluate technical suitability and prepare CAD layout drawings, kindly advise:*
1. Target load carrying / lifting capacity
2. Platform or fork dimensions required
3. Total lifting height & site location (City / PIN Code)

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*${company}*
Direct Mobile / WhatsApp: *${repPhone}*
Email: ${repEmail} | marketing@aguatech.in
Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
Website: https://www.aguatech.in/
Follow Us: Instagram (instagram.com/team_aepl) | LinkedIn (linkedin.com/company/aguatech-engineers-pvt-ltd) | Facebook (facebook.com/aguatechengineers)`;

    const { token, phoneId, isLive: isLiveWhatsAppEnabled } = await this.resolveCredentials();

    if (!isLiveWhatsAppEnabled) {
      return {
        success: true,
        messageId: `safe-sim-wa-${Date.now()}`,
        status: 'SIMULATED',
        recipient: cleanedPhone,
        formattedMessage: `🛡️ [SAFE TESTING MODE ACTIVE] WhatsApp outreach simulated for ${cleanedPhone} (Sales: ${repName}). Stored in CRM discussion log.`
      };
    }

    // Monthly Quota Guard: Enforce strict 1,000 free cap to prevent unexpected Meta billing!
    const quota = await this.checkMonthlyQuota();
    if (!quota.isWithinQuota) {
      console.warn(`[WHATSAPP QUOTA GUARD] Monthly free limit of ${quota.monthlyLimit} reached (${quota.currentMonthCount} sent in ${quota.monthLabel}). Halting automated Meta API dispatch to prevent billing. Available via 1-Click WhatsApp Web.`);
      return {
        success: false,
        status: 'QUOTA_EXCEEDED',
        recipient: cleanedPhone,
        formattedMessage,
        currentMonthUsage: quota.currentMonthCount,
        monthlyLimit: quota.monthlyLimit,
        error: `Monthly free Meta API quota reached (${quota.currentMonthCount}/${quota.monthlyLimit} for ${quota.monthLabel}). Auto-dispatch paused to protect company from charges. Lead is queued for 1-Click WhatsApp Web.`
      };
    }

    // If Meta Cloud API token is configured and live whatsapp enabled, send live WhatsApp message
    if (token && phoneId) {
      try {
        const response = await axios.post(
          `https://graph.facebook.com/v21.0/${phoneId}/messages`,
          {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: cleanedPhone,
            type: 'text',
            text: { preview_url: true, body: formattedMessage }
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );

        const messageId = response.data?.messages?.[0]?.id || `wa-${Date.now()}`;

        // Save outbound message to database for tracking and counting
        try {
          let conv = await prisma.whatsAppConversation.findFirst({
            where: { customerPhone: cleanedPhone }
          });
          if (!conv) {
            conv = await prisma.whatsAppConversation.create({
              data: {
                customerPhone: cleanedPhone,
                customerName: buyerName || 'Customer',
                status: 'ACTIVE',
                assignedUserId: options.assignedSalesPerson?.id || undefined,
                assignedUserName: repName,
                channelNumber: repPhone
              }
            });
          }
          await prisma.whatsAppMessage.create({
            data: {
              conversationId: conv.id,
              direction: 'OUTBOUND',
              senderType: 'AI_BOT',
              body: formattedMessage,
              aiGenerated: true
            }
          });
        } catch (dbErr) {
          console.error('Failed to log outbound WhatsApp message:', dbErr);
        }

        return {
          success: true,
          messageId,
          status: 'SENT',
          recipient: cleanedPhone,
          formattedMessage,
          currentMonthUsage: quota.currentMonthCount + 1,
          monthlyLimit: quota.monthlyLimit
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'FAILED',
          recipient: cleanedPhone,
          formattedMessage,
          error: err.response?.data?.error?.message || err.message
        };
      }
    }

    // Default Simulation Mode (High fidelity logging for instant testing)
    return {
      success: true,
      messageId: `sim-wa-${Date.now()}`,
      status: 'SIMULATED',
      recipient: cleanedPhone,
      formattedMessage
    };
  }

  /**
   * Dispatches any custom message or technical questionnaire to customer's WhatsApp
   */
  public static async sendCustomMessage(options: { toPhone: string; message: string }): Promise<WhatsAppDispatchResult> {
    const { toPhone, message } = options;

    if (!toPhone) {
      return {
        success: false,
        status: 'FAILED',
        recipient: '',
        formattedMessage: '',
        error: 'No phone number available'
      };
    }

    const cleanedPhone = this.cleanPhoneNumber(toPhone);
    const { token, phoneId, isLive: isLiveWhatsAppEnabled } = await this.resolveCredentials();

    if (!isLiveWhatsAppEnabled) {
      return {
        success: true,
        messageId: `safe-sim-custom-wa-${Date.now()}`,
        status: 'SIMULATED',
        recipient: cleanedPhone,
        formattedMessage: `🛡️ [SAFE TESTING MODE ACTIVE] Custom WhatsApp message simulated for ${cleanedPhone}. Recorded in CRM discussion history.`
      };
    }

    const quota = await this.checkMonthlyQuota();
    if (!quota.isWithinQuota) {
      return {
        success: false,
        status: 'QUOTA_EXCEEDED',
        recipient: cleanedPhone,
        formattedMessage: message,
        currentMonthUsage: quota.currentMonthCount,
        monthlyLimit: quota.monthlyLimit,
        error: `Monthly free Meta API quota reached (${quota.currentMonthCount}/${quota.monthlyLimit}). Automatic dispatch paused to prevent billing.`
      };
    }

    if (token && phoneId) {
      try {
        const response = await axios.post(
          `https://graph.facebook.com/v21.0/${phoneId}/messages`,
          {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: cleanedPhone,
            type: 'text',
            text: { preview_url: true, body: message }
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );

        return {
          success: true,
          messageId: response.data?.messages?.[0]?.id || `wa-${Date.now()}`,
          status: 'SENT',
          recipient: cleanedPhone,
          formattedMessage: message
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'FAILED',
          recipient: cleanedPhone,
          formattedMessage: message,
          error: err.response?.data?.error?.message || err.message
        };
      }
    }

    return {
      success: true,
      messageId: `sim-wa-${Date.now()}`,
      status: 'SIMULATED',
      recipient: cleanedPhone,
      formattedMessage: message
    };
  }
}
