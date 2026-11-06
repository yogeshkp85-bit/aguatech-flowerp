function htmlToPlainText(html) {
  if (!html) return '';
  let text = html;
  text = text.replace(/<(br|p|div|tr|h[1-6]|li)\b[^>]*>/gi, '\n');
  text = text.replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '\n');
  text = text.replace(/<td\b[^>]*>/gi, ' ');
  text = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/&nbsp;/gi, ' ');
  text = text.replace(/&#43;/gi, '+');
  text = text.replace(/&amp;/gi, '&');
  text = text.replace(/&lt;/gi, '<');
  text = text.replace(/&gt;/gi, '>');
  text = text.replace(/&quot;/gi, '"');
  text = text.replace(/&#39;/gi, "'");
  text = text.replace(/&#[0-9]+;/gi, ' ');
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return text
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function cleanString(str) {
  if (!str) return '';
  return str.replace(/<[^>]+>/g, '').replace(/["']/g, '').trim();
}

function parseLeadEmail(subject, body, fromHeader) {
  const cleanSubject = cleanString(subject || '');
  const cleanFrom = (fromHeader || '').trim();
  
  // Skip non-leads
  if (
    cleanSubject.toLowerCase().includes('security alert') ||
    cleanSubject.toLowerCase().includes('action required on your sr') ||
    cleanSubject.toLowerCase().includes('finish setting up') ||
    cleanSubject.toLowerCase().includes('2-step verification') ||
    cleanFrom.toLowerCase().includes('google.com')
  ) {
    return null;
  }

  const plainBody = htmlToPlainText(body || '');

  // IndiaMART
  if (
    cleanSubject.toLowerCase().includes('indiamart') ||
    cleanFrom.toLowerCase().includes('indiamart') ||
    cleanSubject.toLowerCase().includes('enquiry for') ||
    cleanSubject.toLowerCase().includes('buyer details for') ||
    plainBody.toLowerCase().includes('indiamart')
  ) {
    return parseIndiaMart(cleanSubject, plainBody, cleanFrom);
  }

  // TradeIndia
  if (
    cleanSubject.toLowerCase().includes('tradeindia') ||
    cleanFrom.toLowerCase().includes('tradeindia') ||
    cleanSubject.toLowerCase().includes('looking for suppliers of') ||
    plainBody.toLowerCase().includes('tradeindia')
  ) {
    return parseTradeIndia(cleanSubject, plainBody, cleanFrom);
  }

  return null;
}

function parseIndiaMart(subject, body, fromHeader) {
  const rawDetails = {};

  // 1. Phone Extraction
  let phone = '';
  const phoneMatch = 
    body.match(/Click to call:\s*(\+?[0-9 -]{10,16})/i) ||
    body.match(/Mobile:\s*\[?(\+?[0-9 -]{10,16})\]?/i) ||
    body.match(/indmrt\.in\/[^/]+\/call\+?([0-9]{10,12})/i) ||
    body.match(/(\+91[- ]?[0-9]{10}|\b0[6-9][0-9]{9}\b|\b[6-9][0-9]{9}\b)/);

  if (phoneMatch) {
    const rawDigits = phoneMatch[1].replace(/[^0-9]/g, '');
    if (rawDigits.length >= 10) {
      phone = `+91-${rawDigits.slice(-10)}`;
    }
  }

  if (!phone) return null;

  // 2. Product Name
  let productName = '';
  // "Enquiry for [Product] from [Buyer]"
  const pMatchSubj1 = subject.match(/Enquiry for\s+(.*?)\s+from\s+/i);
  if (pMatchSubj1) {
    productName = pMatchSubj1[1].replace(/\s*-\s*indiamart.*$/i, '').trim();
  }
  // "Buyer Details for [Product]"
  if (!productName) {
    const pMatchSubj2 = subject.match(/Buyer Details for\s+([^\n\r-]+)/i);
    if (pMatchSubj2) productName = pMatchSubj2[1].trim();
  }
  // "Buylead Details:\n[Product]"
  if (!productName) {
    const pMatchBody1 = body.match(/Buylead Details:\s*\n+([^\n\r]+)/i);
    if (pMatchBody1) productName = pMatchBody1[1].trim();
  }
  // "while searching for [Product]."
  if (!productName) {
    const pMatchBody2 = body.match(/while searching for\s+([^.\n\r]+)/i);
    if (pMatchBody2) productName = pMatchBody2[1].trim();
  }

  productName = cleanString(productName);
  if (!productName || productName.length < 3) return null;

  // 3. Buyer Name & Company
  let buyerName = '';
  let companyName = '';
  let city = '';
  let state = '';
  let country = 'India';

  // Pattern A: Subject line "from [Buyer Name] - IndiaMART"
  const bSubjMatch = subject.match(/from\s+([A-Za-z0-9 .'-]+?)(?:\s*-\s*indiamart|\s*\[indiamart\]|$)/i);
  if (bSubjMatch && !bSubjMatch[1].toLowerCase().includes('indiamart')) {
    buyerName = cleanString(bSubjMatch[1]);
  }

  // Pattern B: From Header
  if (!buyerName && fromHeader) {
    const bHeaderMatch = fromHeader.match(/^["']?([^<"']+)/);
    if (bHeaderMatch && !bHeaderMatch[1].toLowerCase().includes('indiamart')) {
      buyerName = cleanString(bHeaderMatch[1]);
    }
  }

  // Pattern C: "Regards\n[Buyer Name]\n[Location]"
  if (!buyerName || body.includes('Regards')) {
    const regardsMatch = body.match(/Regards\s*\n+([A-Za-z0-9 .'-]+)\s*\n+([^\n\r]+)/i);
    if (regardsMatch) {
      if (!buyerName && !regardsMatch[1].toLowerCase().includes('indiamart')) {
        buyerName = cleanString(regardsMatch[1]);
      }
      const locLine = regardsMatch[2].trim();
      if (!locLine.toLowerCase().includes('mobile') && !locLine.toLowerCase().includes('email')) {
        const parts = locLine.split(',').map(s => s.trim());
        if (parts[0]) city = parts[0];
        if (parts[1]) state = parts[1];
        if (parts[2]) country = parts[2];
      }
    }
  }

  // Pattern D: "Buyer's Contact Details:\n[...]\n[Buyer Name]\n[Company & Location]"
  if (!buyerName || body.includes("Buyer's Contact Details:")) {
    const contactBlock = body.match(/Buyer's Contact Details:([\s\S]*?)(?:Buylead Details:|Member Since:|Reply To This Message)/i);
    if (contactBlock) {
      const lines = contactBlock[1]
        .split('\n')
        .map(l => cleanString(l))
        .filter(l => l && !l.toLowerCase().includes('phone') && !l.toLowerCase().includes('email') && !l.toLowerCase().includes('call') && !l.startsWith('+91'));
      
      if (!buyerName && lines[0]) {
        buyerName = lines[0];
      }

      // Next line often has company and location e.g. "NeelChem AgroTech Pvt Ltd Kheda - 388180, GJ"
      if (lines[1]) {
        const nextLine = lines[1];
        // Parse location or company
        const pinMatch = nextLine.match(/([A-Za-z0-9 .'-]+?)\s+([A-Za-z ]+)\s*-\s*([0-9]{6}),\s*([A-Za-z]{2,})/);
        if (pinMatch) {
          companyName = pinMatch[1].trim();
          city = pinMatch[2].trim();
          state = pinMatch[4].trim();
        } else if (nextLine.includes('Pvt') || nextLine.includes('Ltd') || nextLine.includes('Enterprises') || nextLine.includes('Works')) {
          companyName = nextLine;
        } else {
          city = nextLine.split(',')[0].trim();
        }
      }
    }
  }

  if (!buyerName || buyerName.length < 2 || buyerName.includes('<') || buyerName.includes('>')) {
    return null;
  }

  // 4. Email
  let email = '';
  let isMaskedEmail = false;
  let maskedEmail = '';
  const emailMatch = body.match(/(?:E-?mail:\s*|mailto:)([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
  if (emailMatch) {
    const extracted = emailMatch[1].trim();
    if (!extracted.toLowerCase().includes('indiamart.com') && !extracted.toLowerCase().includes('sendgrid')) {
      email = extracted;
    }
  }

  // 5. Specs & Attributes
  const specKeys = ['Load Capacity', 'Lifting Height', 'Capacity', 'Working Height', 'Probable Requirement Type', 'Probable Order Value', 'Quantity'];
  for (const k of specKeys) {
    const m = body.match(new RegExp(`${k}\\s*[:\n\r]+([^\n\r]+)`, 'i'));
    if (m && m[1]) rawDetails[k] = cleanString(m[1]);
  }

  const priceMatch = body.match(/₹\s*([0-9.]+\s*Lakh[^\n\r]*)/i);
  let probableValue = rawDetails['Probable Order Value'];
  if (priceMatch && !probableValue) {
    probableValue = `Rs. ${priceMatch[1].trim()}`;
  }

  return {
    source: 'INDIAMART',
    buyerName,
    companyName: companyName || undefined,
    email: email || undefined,
    phone,
    city: city || undefined,
    state: state || undefined,
    country,
    productName,
    quantity: rawDetails['Quantity'] || '1 Unit',
    probableValue,
    requirementType: rawDetails['Probable Requirement Type'] || 'Business Use',
    isMaskedEmail,
    maskedEmail: maskedEmail || undefined,
    rawDetails
  };
}

function parseTradeIndia(subject, body, fromHeader) {
  // TradeIndia logic
  let phone = '';
  const phoneMatch = body.match(/Mobile\s*[-:]\s*(\+?[0-9 -]{10,16})/i);
  if (phoneMatch) {
    const rawDigits = phoneMatch[1].replace(/[^0-9]/g, '');
    if (rawDigits.length >= 10) phone = `+91-${rawDigits.slice(-10)}`;
  }
  if (!phone) return null;

  let productName = '';
  const pMatch = subject.match(/Looking for suppliers of\s+([^\n\r-]+)/i);
  if (pMatch) productName = cleanString(pMatch[1]);
  if (!productName) return null;

  let buyerName = '';
  const nameMatch = body.match(/Buyer Details:\s*Name\s*-\s*([^\n\r]+)/i) || body.match(/Sender Name:\s*([^\n\r]+)/i);
  if (nameMatch) buyerName = cleanString(nameMatch[1]);
  if (!buyerName) return null;

  return {
    source: 'TRADEINDIA',
    buyerName,
    phone,
    productName,
    country: 'India'
  };
}

// RUN TESTS
const harishEmailSubject = "Enquiry for Helix Engineers Hydraulic Crane from HARISH KAUTIK SHELKE - IndiaMART";
const harishEmailBody = `
Download App
Hi Mr. Gajanan Gopal Lad,
I received your company details from IndiaMART while searching for Helix Engineers Hydraulic Crane.
Below are the requirement details :
Load Capacity
:
160
Probable Requirement Type
:
Business Use
Lifting Height
:
3 Meter
Below are the Buyer details :
Products of Interest
:
Tea Powder,Tea Pouch,Tea Dust
Requirements till now
:
3
Products enquired by the buyer :
Helix Engineers Hydraulic Crane
₹ 1.30 Lakh / Piece
Battery Operated Floor Crane
₹ 2 Lakh / Piece
Semi Electric Floor Cranes
₹ 1.80 Lakh / Piece
Regards
HARISH KAUTIK SHELKE
Nashik, Maharashtra, India
Mobile: [+91-9730822869](http://indmrt.in/bjtrtlirr/call+91-9730822869)
Email: harish.shelke1453@gmail.com ✓
`;

console.log('=== TEST 1: HARISH KAUTIK SHELKE ===');
console.log(JSON.stringify(parseLeadEmail(harishEmailSubject, harishEmailBody, 'buyershelpdesk@indiamart.com'), null, 2));

const ganeshSubject = "Enquiry for Engine Hydraulic Jib Crane from GANESH - IndiaMART";
const ganeshBody = `
Hi Mr. Gajanan Gopal Lad,
I received your company details from IndiaMART while searching for Engine Hydraulic Jib Crane.
Below are the requirement details :
Load Capacity : 2 Ton
Probable Requirement Type : Business Use
Regards
GANESH
Pune, Maharashtra, India
Mobile: +91-9822001122
Email: ganesh.industries@gmail.com
`;

console.log('=== TEST 2: GANESH ===');
console.log(JSON.stringify(parseLeadEmail(ganeshSubject, ganeshBody, 'buyershelpdesk@indiamart.com'), null, 2));

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const l = await prisma.lead.findFirst({ where: { phone: { contains: '7600084866' } } });
  if (l) {
    console.log('=== TEST 4: REAL HTML BUYLEAD (RAHUL SHAH) ===');
    const res = parseLeadEmail('Buyer Details for Electric Self Propelled Scissor Lift - IndiaMART', l.rawEmailBody, 'buyleads@indiamart.com');
    console.log(JSON.stringify(res, null, 2));
  }
})().finally(() => process.exit(0));

