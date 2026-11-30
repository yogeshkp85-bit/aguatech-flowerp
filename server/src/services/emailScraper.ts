export interface ParsedLead {
  source: 'INDIAMART' | 'TRADEINDIA' | 'DIRECT' | 'UNKNOWN';
  leadType: 'DIRECT' | 'BUY_LEAD';
  buyerName: string;
  companyName?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  country: string;
  productName: string;
  quantity?: string;
  probableValue?: string;
  requirementType?: string;
  isMaskedEmail: boolean;
  maskedEmail?: string;
  rawDetails: Record<string, string>;
  rawSubject?: string;
  rawBody: string;
}

/**
 * Strips HTML markup, scripts, and entities, transforming rich HTML emails into clean, structured plain text
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';
  let text = html;
  // Convert structural tags to newlines
  text = text.replace(/<(br|p|div|tr|h[1-6]|li)\b[^>]*>/gi, '\n');
  text = text.replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '\n');
  text = text.replace(/<td\b[^>]*>/gi, ' ');
  // Remove script and style tags and contents
  text = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  // Remove all remaining tags
  text = text.replace(/<[^>]+>/g, ' ');
  // Decode HTML entities
  text = text.replace(/&nbsp;/gi, ' ');
  text = text.replace(/&#43;/gi, '+');
  text = text.replace(/&amp;/gi, '&');
  text = text.replace(/&lt;/gi, '<');
  text = text.replace(/&gt;/gi, '>');
  text = text.replace(/&quot;/gi, '"');
  text = text.replace(/&#39;/gi, "'");
  text = text.replace(/&#[0-9]+;/gi, ' ');
  // Normalize whitespace
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return text
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Strips HTML tags, double-quotes, and extraneous noise from single-line field values
 */
export function cleanString(str: string): string {
  if (!str) return '';
  return str
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export class EmailScraperService {
  /**
   * Main entry point to parse incoming lead emails from IndiaMART, TradeIndia, or direct sources.
   * Returns null if the email is not a genuine commercial lead (e.g. security alert, notification, or missing phone).
   */
  public static parseLeadEmail(subject: string, rawBody: string, fromHeader?: string): ParsedLead | null {
    const cleanSubj = cleanString(subject || '');
    const cleanFrom = (fromHeader || '').trim();

    // 0. Skip administrative emails immediately
    const lowerSubj = cleanSubj.toLowerCase();
    const lowerFrom = cleanFrom.toLowerCase();
    if (
      lowerSubj.includes('security alert') ||
      lowerSubj.includes('action required on your sr') ||
      lowerSubj.includes('finish setting up') ||
      lowerSubj.includes('2-step verification') ||
      lowerSubj.includes('welcome to') ||
      lowerFrom.includes('google.com') ||
      lowerFrom.includes('no-reply@accounts.google.com')
    ) {
      return null;
    }

    // Convert raw body (plain or HTML) to normalized plain text
    const plainBody = htmlToPlainText(rawBody || '');
    const combined = `${lowerSubj} ${plainBody.toLowerCase()} ${lowerFrom}`;

    // IndiaMART Detection (Must be authentically from IndiaMART)
    const isIndiaMart =
      lowerFrom.includes('indiamart') ||
      combined.includes('buyershelpdesk@indiamart.com') ||
      combined.includes('buyleads@indiamart.com') ||
      combined.includes('indiamart.com') ||
      lowerSubj.includes('indiamart') ||
      combined.includes('buylead details:') ||
      combined.includes("buyer's contact details:");

    if (isIndiaMart) {
      return this.parseIndiaMart(cleanSubj, plainBody, cleanFrom, rawBody);
    }

    // TradeIndia Detection (Must be authentically from TradeIndia)
    const isTradeIndia =
      lowerFrom.includes('tradeindia') ||
      lowerFrom.includes('rfis.tradeindia.com') ||
      combined.includes('tradeindia.com') ||
      combined.includes('rfis.tradeindia.com') ||
      lowerSubj.includes('tradeindia');

    if (isTradeIndia) {
      return this.parseTradeIndia(cleanSubj, plainBody, cleanFrom, rawBody);
    }

    // Direct Customer Enquiry / Website RFQ / Direct Reference Detection
    return this.parseDirectEnquiry(cleanSubj, plainBody, cleanFrom, rawBody);
  }

  /**
   * Direct Customer & Website Inquiry Parser:
   * Handles inquiries arriving directly to company email (e.g. info@aguatech.in, aguatechengineers@gmail.com)
   * or from website RFQ forms, without marketplace mediation.
   */
  private static parseDirectEnquiry(
    subject: string,
    body: string,
    fromHeader: string,
    rawBody: string
  ): ParsedLead | null {
    const rawDetails: Record<string, string> = {};

    // 1. Sender Email Extraction
    const fromEmailMatch = fromHeader.match(/<([^>]+)>/) || fromHeader.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    const senderEmail = fromEmailMatch ? fromEmailMatch[1].trim().toLowerCase() : '';

    // Ignore internal Aguatech staff emails and automated system mailers
    if (
      !senderEmail ||
      senderEmail.includes('@aguatech.in') ||
      senderEmail.includes('aguatechengineers@gmail.com') ||
      senderEmail.includes('aguatechengg@gmail.com') ||
      senderEmail.includes('mailer-daemon') ||
      senderEmail.includes('postmaster') ||
      senderEmail.includes('no-reply') ||
      senderEmail.includes('noreply')
    ) {
      return null;
    }

    const lowerSubj = subject.toLowerCase();
    const lowerBody = body.toLowerCase();
    const combined = `${lowerSubj} ${lowerBody}`;

    // 2. Commercial Inquiry Intent Validation
    const hasInquiryKeyword =
      lowerSubj.includes('enquiry') ||
      lowerSubj.includes('inquiry') ||
      lowerSubj.includes('requirement') ||
      lowerSubj.includes('quotation') ||
      lowerSubj.includes('quote') ||
      lowerSubj.includes('rfq') ||
      lowerSubj.includes('proposal') ||
      lowerSubj.includes('solutions and catalogues') ||
      lowerSubj.includes('catalog') ||
      lowerSubj.includes('catalogue') ||
      lowerSubj.includes('price') ||
      lowerSubj.includes('pricing') ||
      lowerSubj.includes('rate') ||
      lowerSubj.includes('request for') ||
      lowerBody.includes('requirement for') ||
      lowerBody.includes('requirement of') ||
      lowerBody.includes('enquiry for') ||
      lowerBody.includes('inquiry for') ||
      lowerBody.includes('need to lift') ||
      lowerBody.includes('please provide us solutions') ||
      lowerBody.includes('please provide quotation') ||
      lowerBody.includes('please send quotation') ||
      lowerBody.includes('quote us');

    const hasMheKeyword =
      combined.includes('lifter') ||
      combined.includes('scissor lift') ||
      combined.includes('goods lift') ||
      combined.includes('stacker') ||
      combined.includes('pallet') ||
      combined.includes('trolley') ||
      combined.includes('bopt') ||
      combined.includes('crane') ||
      combined.includes('jib crane') ||
      combined.includes('gantry crane') ||
      combined.includes('eot crane') ||
      combined.includes('boom lift') ||
      combined.includes('dock leveler') ||
      combined.includes('platform') ||
      combined.includes('hoist') ||
      combined.includes('hydraulic') ||
      combined.includes('mhe') ||
      combined.includes('material handling');

    // Must have at least an inquiry keyword or clear MHE equipment keyword
    if (!hasInquiryKeyword && !hasMheKeyword) {
      return null;
    }

    // 3. Sender Name Extraction
    let buyerName = '';
    const headerNameMatch = fromHeader.match(/^["']?([^<"']+)/);
    if (headerNameMatch) {
      const rawName = cleanString(headerNameMatch[1]);
      if (rawName && !rawName.includes('@')) {
        if (rawName.includes('|')) buyerName = cleanString(rawName.split('|')[0]);
        else if (rawName.includes('-')) buyerName = cleanString(rawName.split('-')[0]);
        else buyerName = rawName;
      }
    }

    // 4. Phone Extraction
    let phone = '';
    // A) Explicit mobile label (Mob, Mobile, Phone, Tel, Contact, Cell, WhatsApp)
    const mobLabelMatch = body.match(/(?:mob|mobile|phone|contact|tel|cell|whatsapp)[:.\s-]*(\+?91[- ]?[6-9][0-9 -]{8,14}|\b[6-9][0-9]{9}\b)/i);
    if (mobLabelMatch) {
      const digits = mobLabelMatch[1].replace(/[^0-9]/g, '');
      if (digits.length === 10) phone = `+91-${digits}`;
      else if (digits.length === 12 && digits.startsWith('91')) phone = `+91-${digits.slice(2)}`;
    }
    // B) Body regex for Indian mobile numbers
    if (!phone) {
      const generalPhoneMatch = body.match(/(?:\+?91[- ]?)?[6-9]\d{4}[- ]?\d{5}\b/);
      if (generalPhoneMatch) {
        const digits = generalPhoneMatch[0].replace(/[^0-9]/g, '');
        const last10 = digits.slice(-10);
        if (last10.length === 10 && /^[6-9]\d{9}$/.test(last10)) {
          phone = `+91-${last10}`;
        }
      }
    }

    // 5. Signature Block & Company Extraction
    let companyName = '';
    let city = '';
    let state = '';
    let country = 'India';

    const sigMatch = body.match(/(?:Best Regards|Thanks & Regards|Warm Regards|With Regards|Regards|Sincerely|Thanks)[,\s]*\n+([\s\S]{1,700})/i);
    if (sigMatch) {
      const lines = sigMatch[1]
        .split('\n')
        .map(l => cleanString(l))
        .filter(l => (
          l.length > 0 &&
          !l.toLowerCase().startsWith('notice:') &&
          !l.toLowerCase().startsWith('disclaimer') &&
          !l.startsWith('___')
        ));

      if (lines.length > 0) {
        if (!buyerName || buyerName.length < 3) {
          buyerName = lines[0];
        }

        // Search for company name in lines after the person's name
        for (let i = 1; i < Math.min(lines.length, 5); i++) {
          const l = lines[i];
          if (
            /\b(Pvt|Ltd|Limited|LLP|Inc|Corp|Industries|Engineering|Technologies|Group|Enterprises|Solutions|Works|Motors|Automation|Logistics)\b/i.test(l)
          ) {
            companyName = l;
            break;
          }
        }

        // Search for City / State / PIN
        for (const line of lines) {
          if (!city) {
            const pinMatch = line.match(/\b([A-Za-z\s]+)[-\s]*([1-9][0-9]{5})\b/);
            if (pinMatch) {
              city = cleanString(pinMatch[1]);
            } else if (/\b(Pune|Mumbai|Thane|Delhi|Bengaluru|Bangalore|Chennai|Hyderabad|Ahmedabad|Kolkata|Nashik|Aurangabad|Nagpur|Vadodara|Surat|Faridabad|Gurgaon|Gurugram|Noida|Ghaziabad|Coimbatore|Bhosari|Chakan|Talawade|Pimpri|Wagholi)\b/i.test(line)) {
              const cMatch = line.match(/\b(Pune|Mumbai|Thane|Delhi|Bengaluru|Bangalore|Chennai|Hyderabad|Ahmedabad|Kolkata|Nashik|Aurangabad|Nagpur|Vadodara|Surat|Faridabad|Gurgaon|Gurugram|Noida|Ghaziabad|Coimbatore|Bhosari|Chakan|Talawade|Pimpri|Wagholi)\b/i);
              if (cMatch) city = cMatch[1];
            }
          }
          if (!state) {
            const sMatch = line.match(/\b(Maharashtra|Gujarat|Karnataka|Tamil Nadu|Telangana|Delhi|Haryana|Uttar Pradesh|Rajasthan|Madhya Pradesh|Punjab|West Bengal|Andhra Pradesh|Kerala)\b/i);
            if (sMatch) state = sMatch[1];
          }
        }
      }
    }

    // Fallback company name from header or corporate email domain
    if (!companyName) {
      if (fromHeader.includes('|')) {
        companyName = cleanString(fromHeader.split('|')[1].split('<')[0]);
      } else if (
        senderEmail &&
        !senderEmail.endsWith('@gmail.com') &&
        !senderEmail.endsWith('@yahoo.com') &&
        !senderEmail.endsWith('@outlook.com') &&
        !senderEmail.endsWith('@hotmail.com') &&
        !senderEmail.endsWith('@rediffmail.com')
      ) {
        const domain = senderEmail.split('@')[1];
        const namePart = domain.split('.')[0];
        companyName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
      }
    }

    // 6. Product Name Extraction
    let productName = '';
    // Pattern A: "Enquiry for [Product]"
    const pSubjMatch = subject.match(/(?:Enquiry|Inquiry|Requirement|Quotation|RFQ|Request)\s+(?:for|of|regarding)?\s*([^.\n\r-]+)/i);
    if (pSubjMatch) {
      productName = cleanString(pSubjMatch[1]);
    }

    if (!productName) {
      // Body pattern: "requirement for a [Product]"
      const reqBodyMatch = body.match(/requirement\s+(?:for|of)\s+(?:a |an )?([^.,\n\r]+)/i);
      if (reqBodyMatch) {
        productName = cleanString(reqBodyMatch[1]);
      }
    }

    if (!productName) {
      // Search body for matching MHE keywords
      const mheMatches = [
        'Multistage Lifter',
        'Scissor Lift',
        'Goods Lift',
        'Hydraulic Stacker',
        'Electric Stacker',
        'Pallet Truck',
        'BOPT',
        'Hydraulic Crane',
        'Jib Crane',
        'Dock Leveler',
        'Boom Lift',
        'Aerial Work Platform',
        'Die Loader'
      ];
      for (const m of mheMatches) {
        if (combined.includes(m.toLowerCase())) {
          productName = m;
          break;
        }
      }
    }

    productName = productName || 'Material Handling Equipment';
    // Format Title Case
    productName = productName
      .split(' ')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ')
      .replace(/[.]+$/, '')
      .trim();

    // 7. Extract technical specs from body
    const specLines: string[] = [];
    const loadMatch = body.match(/(\d+(?:\.\d+)?\s*(?:to\s*\d+(?:\.\d+)?\s*)?(?:ton|tonne|kg|tons))/i);
    if (loadMatch) specLines.push(`Load Capacity: ${loadMatch[1]}`);
    const heightMatch = body.match(/(\d+(?:\.\d+)?\s*(?:to\s*\d+(?:\.\d+)?\s*)?(?:metre|meter|metres|meters|mm|ft|feet))/i);
    if (heightMatch) specLines.push(`Lift Height: ${heightMatch[1]}`);

    rawDetails['Inquiry Channel'] = 'Direct Customer Email (info@aguatech.in)';
    rawDetails['Original Subject'] = subject;
    if (specLines.length > 0) rawDetails['Technical Scope'] = specLines.join(' | ');

    return {
      source: 'DIRECT',
      leadType: 'DIRECT',
      buyerName: buyerName || 'Valued Customer',
      companyName: companyName || undefined,
      email: senderEmail || undefined,
      phone: phone || undefined,
      city: city || undefined,
      state: state || undefined,
      country,
      productName,
      quantity: '1 Unit',
      requirementType: 'Direct Procurement',
      isMaskedEmail: false,
      rawDetails,
      rawSubject: subject,
      rawBody
    };
  }

  /**
   * IndiaMART Parser: Handles both Direct Inquiries (buyershelpdesk) and BuyLeads (buyleads)
   */
  private static parseIndiaMart(
    subject: string,
    body: string,
    fromHeader: string,
    rawBody: string
  ): ParsedLead | null {
    const rawDetails: Record<string, string> = {};

    // 1. Phone extraction - A genuine IndiaMART lead MUST contain a buyer phone number
    let phone = '';

    // A) Direct indmrt click-to-call link in HTML (e.g. href="https://indmrt.in/.../call+91-9840493567")
    const indmrtMatch = rawBody.match(/indmrt\.in\/[^/]+\/call\+?([0-9]{10,12})/i);
    if (indmrtMatch) {
      const digits = indmrtMatch[1].replace(/[^0-9]/g, '');
      if (digits.length >= 10 && !digits.includes('9696969696')) {
        phone = `+91-${digits.slice(-10)}`;
      }
    }

    // B) Explicit mobile / click-to-call label in body
    if (!phone) {
      const labelMatch =
        body.match(/Click to call:\s*(\+?[0-9 -]{10,16})/i) ||
        body.match(/Mobile:\s*\[?(\+?[0-9 -]{10,16})\]?/i);
      if (labelMatch) {
        const digits = labelMatch[1].replace(/[^0-9]/g, '');
        if (digits.length >= 10 && !digits.includes('9696969696')) {
          phone = `+91-${digits.slice(-10)}`;
        }
      }
    }

    // C) Contact block or general body search for valid 10-digit Indian mobile numbers (+91-9..., 9...)
    if (!phone) {
      const phoneRegex = /(\+91[- ]?[6-9][0-9]{9}|\b0?[6-9][0-9]{9}\b)/g;
      const allMatches = [...body.matchAll(phoneRegex)];
      for (const m of allMatches) {
        const digits = m[0].replace(/[^0-9]/g, '');
        const last10 = digits.slice(-10);
        if (last10.length === 10 && last10 !== '9696969696' && /^[6-9][0-9]{9}$/.test(last10)) {
          phone = `+91-${last10}`;
          break;
        }
      }
    }

    if (!phone) {
      return null;
    }

    // 2. Product Name
    let productName = '';
    // Pattern A: "Enquiry for [Product] from [Buyer]"
    const pSubjMatch1 = subject.match(/Enquiry for\s+(.*?)\s+from\s+/i);
    if (pSubjMatch1) {
      productName = pSubjMatch1[1].replace(/\s*-\s*indiamart.*$/i, '').trim();
    }
    // Pattern B: "Buyer Details for [Product]"
    if (!productName) {
      const pSubjMatch2 = subject.match(/Buyer Details for\s+([^\n\r-]+)/i);
      if (pSubjMatch2) productName = pSubjMatch2[1].trim();
    }
    // Pattern C: "Buylead Details:\n[Product]"
    if (!productName) {
      const pBodyMatch1 = body.match(/Buylead Details:\s*\n+([^\n\r]+)/i);
      if (pBodyMatch1) productName = pBodyMatch1[1].trim();
    }
    // Pattern D: "while searching for [Product]."
    if (!productName) {
      const pBodyMatch2 = body.match(/while searching for\s+([^.\n\r]+)/i);
      if (pBodyMatch2) productName = pBodyMatch2[1].trim();
    }
    // Pattern E: "Products enquired by the buyer :\n[Product]"
    if (!productName) {
      const pBodyMatch3 = body.match(/Products enquired by the buyer\s*:\s*\n+([^\n\r]+)/i);
      if (pBodyMatch3) productName = pBodyMatch3[1].trim();
    }

    productName = cleanString(productName);
    if (!productName || productName.length < 3 || productName.toLowerCase().includes('security alert')) {
      return null;
    }

    // 3. Buyer Name, Company, City & State
    let buyerName = '';
    let companyName = '';
    let city = '';
    let state = '';
    let country = 'India';

    // Pattern A: Subject line "from [Buyer Name] - IndiaMART"
    const bMatchSubj = subject.match(/from\s+([A-Za-z0-9 .'-]+?)(?:\s*-\s*indiamart|\s*\[indiamart\]|$)/i);
    if (bMatchSubj && !bMatchSubj[1].toLowerCase().includes('indiamart')) {
      buyerName = cleanString(bMatchSubj[1]);
    }

    // Pattern B: From Header (e.g. "HARISH KAUTIK SHELKE <buyershelpdesk@indiamart.com>")
    if (!buyerName && fromHeader) {
      const bFromMatch = fromHeader.match(/^["']?([^<"']+)/);
      if (bFromMatch && !bFromMatch[1].toLowerCase().includes('indiamart')) {
        buyerName = cleanString(bFromMatch[1]);
      }
    }

    // Pattern C: Direct Inquiry Body "Regards\n[Buyer Name]\n[Location]"
    if (body.includes('Regards')) {
      const regardsMatch = body.match(/Regards\s*\n+([A-Za-z0-9 .'-]+)\s*\n+([^\n\r]+)/i);
      if (regardsMatch) {
        if (!buyerName && !regardsMatch[1].toLowerCase().includes('indiamart')) {
          buyerName = cleanString(regardsMatch[1]);
        }
        const locLine = cleanString(regardsMatch[2]);
        if (!locLine.toLowerCase().includes('mobile') && !locLine.toLowerCase().includes('email')) {
          const parts = locLine.split(',').map(s => s.trim());
          if (parts[0]) city = parts[0];
          if (parts[1]) state = parts[1];
          if (parts[2]) country = parts[2];
        }
      }
    }

    // Pattern D: BuyLead Contact Details block
    if (!buyerName || body.includes("Buyer's Contact Details:")) {
      const contactBlockMatch = body.match(/Buyer's Contact Details:([\s\S]*?)(?:Buylead Details:|Member Since:|Reply To This Message)/i);
      if (contactBlockMatch) {
        const lines = contactBlockMatch[1]
          .split('\n')
          .map(l => cleanString(l))
          .filter(l => (
            l &&
            !l.toLowerCase().includes('phone') &&
            !l.toLowerCase().includes('email') &&
            !l.toLowerCase().includes('click to call') &&
            !l.toLowerCase().includes('call us') &&
            !l.startsWith('+91') &&
            !l.startsWith('09')
          ));

        if (!buyerName && lines[0]) {
          buyerName = lines[0];
        }

        // Second line usually has Company and City/State/Pincode (e.g. "NeelChem AgroTech Pvt Ltd Kheda - 388180, GJ")
        if (lines[1]) {
          const nextLine = lines[1];
          const pinMatch = nextLine.match(/^(.*?)\s+([A-Za-z]+)\s*-\s*([0-9]{6}),\s*([A-Za-z]{2,})/);
          if (pinMatch) {
            companyName = cleanString(pinMatch[1]);
            city = cleanString(pinMatch[2]);
            state = cleanString(pinMatch[4]);
          } else if (nextLine.includes('Pvt') || nextLine.includes('Ltd') || nextLine.includes('Enterprises') || nextLine.includes('Works')) {
            companyName = cleanString(nextLine);
          } else {
            const locParts = nextLine.split(',').map(s => s.trim());
            if (locParts[0]) city = locParts[0];
            if (locParts[1]) state = locParts[1];
          }
        }
      }
    }

    // Sanitize buyer name and verify
    buyerName = cleanString(buyerName);
    if (
      !buyerName ||
      buyerName.length < 2 ||
      buyerName.includes('<') ||
      buyerName.includes('>') ||
      buyerName.toLowerCase().includes('valued indiamart buyer') ||
      buyerName.toLowerCase() === 'buyer'
    ) {
      if (companyName) {
        buyerName = companyName;
      } else {
        buyerName = `IndiaMART Buyer (${productName})`;
      }
    }

    // 4. Email Extraction
    let email = '';
    let isMaskedEmail = false;
    let maskedEmail = '';

    const emailMatch =
      body.match(/(?:E-?mail:\s*|mailto:)([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i) ||
      rawBody.match(/mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);

    if (emailMatch) {
      const extracted = emailMatch[1].trim();
      if (!extracted.toLowerCase().includes('indiamart.com') && !extracted.toLowerCase().includes('sendgrid')) {
        email = extracted;
      }
    }

    // Check for masked znimail.com relay
    const zniMatch = rawBody.match(/([a-zA-Z0-9._%+-]+@znimail\.com)/i);
    if (zniMatch) {
      maskedEmail = zniMatch[1];
      if (!email) {
        email = maskedEmail;
        isMaskedEmail = true;
      }
    }

    // 5. Specs & Attributes
    const specKeys = [
      'Load Capacity',
      'Lifting Height',
      'Capacity',
      'Working Height',
      'Brand',
      'Probable Requirement Type',
      'Quantity',
      'Probable Order Value'
    ];
    for (const k of specKeys) {
      const m = body.match(new RegExp(`${k}\\s*[:\n\r]+([^\n\r]+)`, 'i'));
      if (m && m[1]) rawDetails[k] = cleanString(m[1]);
    }

    const priceMatch = body.match(/₹\s*([0-9.]+\s*(?:Lakh|Crore|Piece|Ton)[^\n\r]*)/i);
    let probableValue = rawDetails['Probable Order Value'];
    if (priceMatch && !probableValue) {
      probableValue = `Rs. ${priceMatch[1].trim()}`;
    }

    const isBuyLead =
      subject.toLowerCase().includes('buyer details for') ||
      rawBody.includes('Buy Lead through IndiaMART') ||
      rawBody.includes('Buylead Details:') ||
      fromHeader.toLowerCase().includes('buyleads@indiamart.com');
    const leadType: 'DIRECT' | 'BUY_LEAD' = isBuyLead ? 'BUY_LEAD' : 'DIRECT';

    return {
      source: 'INDIAMART',
      leadType,
      buyerName,
      companyName: companyName ? cleanString(companyName) : undefined,
      email: email || undefined,
      phone,
      city: city ? cleanString(city) : undefined,
      state: state ? cleanString(state) : undefined,
      country,
      productName,
      quantity: rawDetails['Quantity'] || '1 Unit',
      probableValue,
      requirementType: rawDetails['Probable Requirement Type'] || 'Business Use',
      isMaskedEmail,
      maskedEmail: maskedEmail || undefined,
      rawDetails,
      rawSubject: subject,
      rawBody
    };
  }

  /**
   * TradeIndia Parser
   */
  private static parseTradeIndia(
    subject: string,
    body: string,
    fromHeader: string,
    rawBody: string
  ): ParsedLead | null {
    const rawDetails: Record<string, string> = {};

    // 1. Phone extraction - A genuine TradeIndia inquiry MUST have a buyer mobile number
    let phone = '';
    const phoneMatch =
      body.match(/Mobile\s*[-:]\s*(\+?[0-9 -]{10,16})/i) ||
      rawBody.match(/Mobile\s*[-:]\s*(\+?[0-9 -]{10,16})/i);

    if (phoneMatch) {
      const rawDigits = phoneMatch[1].replace(/[^0-9]/g, '');
      if (rawDigits.length >= 10) {
        phone = `+91-${rawDigits.slice(-10)}`;
      }
    }

    if (!phone) {
      return null;
    }

    // 2. Product Name
    let productName = '';
    const pMatch1 = subject.match(/Looking for suppliers of\s+([^\n\r-]+)/i);
    if (pMatch1) productName = cleanString(pMatch1[1]);
    if (!productName) {
      const pMatch2 = body.match(/regarding products\s+([^.\n\r]+)/i);
      if (pMatch2) productName = cleanString(pMatch2[1]);
    }
    if (!productName) {
      const pMatch3 = body.match(/inquiry for\s+([^.\n\r]+)/i);
      if (pMatch3) productName = cleanString(pMatch3[1]);
    }
    if (!productName) {
      const pMatch4 = body.match(/Product Details:\s*([^\n\r]+)/i);
      if (pMatch4 && !pMatch4[1].includes('Requirement Details')) productName = cleanString(pMatch4[1]);
    }
    if (!productName || productName.length < 3) return null;

    // 3. Buyer Name
    let buyerName = '';
    const nameMatch =
      body.match(/Buyer Details:\s*Name\s*-\s*([^\n\r]+)/i) ||
      body.match(/Sender Name:\s*([^\n\r]+)/i);

    if (nameMatch) buyerName = cleanString(nameMatch[1]);
    if (!buyerName || buyerName.length < 2 || buyerName.includes('Product Details') || buyerName.includes('*')) {
      const compMatch = body.match(/Company Name\s*-\s*([^\n\r]+?)(?=\s*Country|\s*City|\s*State|\s*Mobile|\n|$)/i);
      if (compMatch && !compMatch[1].toLowerCase().includes('new company') && !compMatch[1].toLowerCase().includes('none')) {
        buyerName = cleanString(compMatch[1]);
      } else {
        buyerName = `TradeIndia Buyer (${productName})`;
      }
    }
    if (!buyerName || buyerName.includes('<') || buyerName.includes('>')) return null;

    // 4. Company Name
    let companyName = '';
    const compMatch = body.match(/Company Name:\s*([^\n\r\t]+?)(?=\s*Mobile|\s*Country|\s*Email|\n|$)/i) ||
                      body.match(/Company Name\s*-\s*([^\n\r]+?)(?=\s*Country|\s*City|\s*State|\s*Mobile|\n|$)/i);
    if (compMatch) {
      companyName = cleanString(compMatch[1].replace(/-None$/, '').replace(/^New Company$/, ''));
    }

    // 5. Email (Handle masked noreply@tradeindia.com)
    let email = '';
    let isMaskedEmail = false;
    let maskedEmail = '';
    const emailMatch = body.match(/Email\s*[-:]\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (emailMatch) {
      const extractedEmail = emailMatch[1].trim();
      if (extractedEmail.toLowerCase().includes('noreply') || extractedEmail.toLowerCase().includes('tradeindia.com')) {
        isMaskedEmail = true;
        maskedEmail = extractedEmail;
        email = '';
      } else {
        email = extractedEmail;
      }
    }

    // 6. City & State
    let city = '';
    let state = '';
    const cityMatch = body.match(/city\s*-\s*([^\n\r]+)/i);
    if (cityMatch) city = cleanString(cityMatch[1]);

    const stateMatch = body.match(/state\s*-\s*([^\n\r]+)/i);
    if (stateMatch) state = cleanString(stateMatch[1]);

    let country = 'India';
    const countryMatch = body.match(/country\s*-\s*([^\n\r]+)/i);
    if (countryMatch) country = cleanString(countryMatch[1]);

    // 7. Requirement Details & Specs
    const reqMatch = body.match(/Requirement Details:\s*([^\n\r]+)/i);
    if (reqMatch) {
      rawDetails['Requirement Details'] = cleanString(reqMatch[1]);
    }

    const isBuyLead =
      subject.toLowerCase().includes('buy trade lead') ||
      subject.toLowerCase().includes('looking for suppliers') ||
      rawBody.toLowerCase().includes('buy trade lead') ||
      rawBody.toLowerCase().includes('new inquiry alert') ||
      fromHeader.toLowerCase().includes('buyleads@tradeindia.com') ||
      fromHeader.toLowerCase().includes('inquiry.paid') ||
      fromHeader.toLowerCase().includes('rfis.tradeindia.com');
    const leadType: 'DIRECT' | 'BUY_LEAD' = isBuyLead ? 'BUY_LEAD' : 'DIRECT';

    return {
      source: 'TRADEINDIA',
      leadType,
      buyerName,
      companyName: companyName || undefined,
      email: email || undefined,
      phone,
      city: city || undefined,
      state: state || undefined,
      country,
      productName,
      quantity: '1 Unit',
      probableValue: undefined,
      requirementType: 'Industrial Purchase',
      isMaskedEmail,
      maskedEmail: maskedEmail || undefined,
      rawDetails,
      rawSubject: subject,
      rawBody
    };
  }
}
