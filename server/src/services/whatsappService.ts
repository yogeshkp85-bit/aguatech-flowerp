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
    name?: string | null;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
}

export interface WhatsAppDispatchResult {
  success: boolean;
  messageId?: string;
  status: 'SENT' | 'SIMULATED' | 'FAILED';
  recipient: string;
  formattedMessage: string;
  error?: string;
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
    const catalogUrl = options.catalogUrl || process.env.CATALOG_URL || 'https://aguatech.in/catalogue.pdf';

    // Dynamic sales person assignment
    const repName = options.assignedSalesPerson?.name?.trim() || process.env.SALES_MANAGER_NAME || 'Yogesh Patil';
    const repDesignation = options.assignedSalesPerson?.designation?.trim() || 'Senior Sales Engineer (Hydraulic & Lifting Solutions)';
    const repPhone = options.assignedSalesPerson?.phone?.trim() || process.env.SALES_MANAGER_PHONE || '+91-7030914657';
    const repEmail = options.assignedSalesPerson?.email?.trim() || 'marketing@aguatech.in';

    const hasValidEmail = Boolean(
      options.email &&
      !options.email.includes('noreply') &&
      !options.email.includes('tradeindia') &&
      !options.email.includes('indiamart')
    );

    const emailNoteSentence = hasValidEmail
      ? `\n*📩 Note: We have also dispatched our official technical catalog & quotation email to ${options.email}. Please check your inbox.*\n`
      : '';

    const formattedMessage =
      `*Dear ${buyerName || 'Sir/Madam'},*

Greetings from *${company}* (Pune)!
This is *${repName}* (${repDesignation}) following up on your inquiry for *${productName}* received via *${source}*.
${emailNoteSentence}
We are a premier manufacturer of heavy-duty Material Handling Equipment (MHE):
🔹 *Authorized Dealer for DINGLI:* Access Work Platforms (AWP), Electric Scissor Lifts & Boom Lifts (up to 40m).
🔹 *Authorized Distributor for STAKON:* Full Electric Stackers (Walkie & Stand-on), Reach Stackers & BOPT.
🔹 *In-House AEPL Manufacturing:* Goods Lifts, Mobile/Pit Scissor Lifts, Dock Levellers, Drum Lifters & Shop Cranes.

📥 *Download Complete 2026 MHE Technical Catalogue:*
${catalogUrl}

📋 *To provide you with an exact CAD drawing & Proforma Invoice, kindly confirm:*
1. Target load carrying / lifting capacity
2. Platform or fork dimensions required
3. Total lifting height & site location (City / PIN Code)

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*${company}*
Direct Mobile / WhatsApp: *${repPhone}*
General Helpline: *+91-7030914657 / +91-7030914656*
Email: ${repEmail} | marketing@aguatech.in
Works & Sales Office: M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha Building, Wagholi, Pune – 412207, Maharashtra, India.
Website: www.aguatech.in`;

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

        return {
          success: true,
          messageId: response.data?.messages?.[0]?.id || `wa-${Date.now()}`,
          status: 'SENT',
          recipient: cleanedPhone,
          formattedMessage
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
