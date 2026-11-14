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

    // IndiaMART Detection
    if (
      lowerSubj.includes('indiamart') ||
      lowerFrom.includes('indiamart') ||
      lowerSubj.includes('enquiry for') ||
      lowerSubj.includes('buyer details for') ||
      combined.includes('buyershelpdesk@indiamart.com') ||
      combined.includes('buyleads@indiamart.com') ||
      combined.includes('buylead details:') ||
      combined.includes("buyer's contact details:")
    ) {
      return this.parseIndiaMart(cleanSubj, plainBody, cleanFrom, rawBody);
    }

    // TradeIndia Detection
    if (
      lowerSubj.includes('tradeindia') ||
      lowerFrom.includes('tradeindia') ||
      lowerFrom.includes('rfis.tradeindia.com') ||
      lowerSubj.includes('looking for suppliers of') ||
      lowerSubj.includes('looking for suppliers') ||
      combined.includes('tradeindia.com') ||
      combined.includes('rfis.tradeindia.com')
    ) {
      return this.parseTradeIndia(cleanSubj, plainBody, cleanFrom, rawBody);
    }

    return null;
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
