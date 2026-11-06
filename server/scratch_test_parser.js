class EmailScraperServiceTest {
  static parseLeadEmail(subject, body, fromHeader = '') {
    const cleanBody = (body || '').replace(/[\r]/g, '');
    const cleanSubject = (subject || '').trim();
    const cleanFrom = (fromHeader || '').trim();
    const combined = `${cleanSubject} ${cleanBody} ${cleanFrom}`.toLowerCase();

    // 0. Skip non-lead emails immediately
    if (
      cleanSubject.toLowerCase().includes('security alert') ||
      cleanSubject.toLowerCase().includes('action required on your sr') ||
      cleanSubject.toLowerCase().includes('finish setting up') ||
      cleanSubject.toLowerCase().includes('2-step verification') ||
      cleanFrom.toLowerCase().includes('google.com') ||
      cleanFrom.toLowerCase().includes('no-reply@accounts.google.com')
    ) {
      return null;
    }

    if (
      combined.includes('indiamart') ||
      combined.includes('buyershelpdesk@indiamart.com') ||
      combined.includes('buyleads@indiamart.com') ||
      cleanSubject.toLowerCase().includes('enquiry for') ||
      cleanSubject.toLowerCase().includes('buyer details for')
    ) {
      return this.parseIndiaMart(cleanSubject, cleanBody, cleanFrom);
    }

    if (
      combined.includes('tradeindia') ||
      cleanSubject.toLowerCase().includes('looking for suppliers of')
    ) {
      return this.parseTradeIndia(cleanSubject, cleanBody, cleanFrom);
    }

    return null;
  }

  static parseIndiaMart(subject, body, fromHeader) {
    const rawDetails = {};

    // 1. Phone extraction
    let phone = '';
    // Look for Mobile: [+91-9730822869] or Mobile: 09730822869 or +91-XXXXXXXXXX
    const phoneMatch = 
      body.match(/Mobile:\s*\[?(\+?[0-9 -]{10,15})\]?/i) ||
      body.match(/Phone\s*✓[\s\S]*?(\+91[- ]?[0-9]{10}|0?[6-9][0-9]{9})/i) ||
      body.match(/(\+91[- ]?\d{10}|\b0[6-9]\d{9}\b|\b[6-9]\d{9}\b)/);

    if (phoneMatch) {
      const rawDigits = phoneMatch[1].replace(/[^0-9]/g, '');
      if (rawDigits.length >= 10) {
        const last10 = rawDigits.slice(-10);
        phone = `+91-${last10}`;
      }
    }

    // If no phone found in IndiaMART email, it is not an actionable buyer lead
    if (!phone) {
      return null;
    }

    // 2. Product Name
    let productName = '';
    // Pattern A: "Enquiry for [Product] from [Buyer]"
    const pSubjMatch = subject.match(/Enquiry for\s+(.*?)\s+from\s+/i);
    if (pSubjMatch) {
      productName = pSubjMatch[1].trim();
    }
    // Pattern B: "Buyer Details for [Product]"
    if (!productName) {
      const pSubjMatch2 = subject.match(/Buyer Details for\s+([^\n\r]+)/i);
      if (pSubjMatch2) productName = pSubjMatch2[1].trim();
    }
    // Pattern C: "while searching for [Product]."
    if (!productName) {
      const pBodyMatch1 = body.match(/while searching for\s+([^.\n\r]+)/i);
      if (pBodyMatch1) productName = pBodyMatch1[1].trim();
    }
    // Pattern D: "Products enquired by the buyer :\s*\n([^\n]+)"
    if (!productName) {
      const pBodyMatch2 = body.match(/Products enquired by the buyer\s*:\s*\n([^\n\r]+)/i);
      if (pBodyMatch2) productName = pBodyMatch2[1].trim();
    }
    // Pattern E: "Buylead Details:\s*\n([^\n]+)"
    if (!productName) {
      const pBodyMatch3 = body.match(/Buylead Details:\s*[\r\n]+([^\n\r]+)/i);
      if (pBodyMatch3) productName = pBodyMatch3[1].trim();
    }

    if (!productName || productName.length < 3) {
      return null;
    }

    // 3. Buyer Name
    let buyerName = '';
    // Pattern A: Subject "from [Buyer Name]"
    const bMatchSubj = subject.match(/from\s+([A-Za-z0-9 .'-]+)$/i);
    if (bMatchSubj && !bMatchSubj[1].toLowerCase().includes('indiamart')) {
      buyerName = bMatchSubj[1].trim();
    }
    // Pattern B: From header "HARISH KAUTIK SHELKE <buyershelpdesk@indiamart.com>"
    if (!buyerName && fromHeader) {
      const bFromMatch = fromHeader.match(/^([^<]+)/);
      if (bFromMatch && !bFromMatch[1].toLowerCase().includes('indiamart')) {
        buyerName = bFromMatch[1].trim();
      }
    }
    // Pattern C: Body "Regards\n[Buyer Name]"
    if (!buyerName) {
      const bRegardsMatch = body.match(/Regards[\r\n]+([A-Za-z0-9 .'-]+)/i);
      if (bRegardsMatch && !bRegardsMatch[1].toLowerCase().includes('indiamart')) {
        buyerName = bRegardsMatch[1].trim();
      }
    }
    // Pattern D: Buyer's Contact Details block
    if (!buyerName) {
      const contactBlockMatch = body.match(/Buyer's Contact Details:([\s\S]*?)(?:Buylead Details:|Member Since:|Reply To This Message)/i);
      if (contactBlockMatch) {
        const lines = contactBlockMatch[1].split('\n').map(l => l.trim()).filter(l => l && !l.includes('✓') && !l.startsWith('Call Us') && !l.startsWith('E-mail:') && !l.startsWith('+91'));
        if (lines[0]) buyerName = lines[0].split(',')[0].trim();
      }
    }

    if (!buyerName || buyerName.length < 2) {
      return null;
    }

    // 4. Email Extraction
    let email = '';
    const emailMatch = body.match(/Email:\s*\[?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\]?/i) ||
                       body.match(/E-mail:\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (emailMatch && !emailMatch[1].toLowerCase().includes('indiamart.com')) {
      email = emailMatch[1].trim();
    }

    // 5. Location (City, State)
    let city = '';
    let state = '';
    let country = 'IN';

    // Check under Regards
    const locMatch = body.match(/Regards[\r\n]+[^\r\n]+[\r\n]+([^\r\n]+)/i);
    if (locMatch && locMatch[1] && !locMatch[1].toLowerCase().includes('mobile')) {
      const parts = locMatch[1].split(',').map(s => s.trim());
      if (parts[0]) city = parts[0];
      if (parts[1]) state = parts[1];
      if (parts[2]) country = parts[2];
    } else {
      // Check in Contact Block e.g. "PRIYAMVADA Puranik, Bengaluru, KA"
      const contactBlock = body.match(/Buyer's Contact Details:[\s\S]*?([A-Za-z ]+),\s*([A-Za-z ]+),\s*([A-Za-z ]+)/);
      if (contactBlock) {
        city = contactBlock[2].trim();
        state = contactBlock[3].trim();
      }
    }

    // 6. Specs extraction
    const specKeys = ['Load Capacity', 'Lifting Height', 'Brand', 'Probable Requirement Type'];
    for (const k of specKeys) {
      const m = body.match(new RegExp(`${k}\\s*[:\n\r]+([^\n\r]+)`, 'i'));
      if (m && m[1]) rawDetails[k] = m[1].trim();
    }

    return {
      source: 'INDIAMART',
      buyerName,
      productName,
      phone,
      email,
      city,
      state,
      country,
      rawDetails
    };
  }

  static parseTradeIndia(subject, body, fromHeader) {
    const rawDetails = {};

    // 1. Phone extraction
    let phone = '';
    const phoneMatch = body.match(/Mobile\s*[-:]\s*(\+?[0-9 -]{10,15})/i) || body.match(/Mobile:\s*(\+?[0-9 -]{10,15})/i);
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
    const pMatch1 = subject.match(/Looking for suppliers of\s+([^\n\r]+)/i);
    if (pMatch1) productName = pMatch1[1].trim();
    if (!productName) {
      const pMatch2 = body.match(/Product Details:\s*([^\n\r]+)/i);
      if (pMatch2) productName = pMatch2[1].trim();
    }
    if (!productName) return null;

    // 3. Buyer Name
    let buyerName = '';
    const nameMatch = body.match(/Buyer Details:\s*Name\s*-\s*([^\n\r]+)/i) || body.match(/Sender Name:\s*([^\n\r]+)/i);
    if (nameMatch) buyerName = nameMatch[1].trim();
    if (!buyerName) return null;

    // 4. Company
    let companyName = '';
    const compMatch = body.match(/Company Name:\s*([^\n\r\t]+?)(?=\s*Mobile|\s*Country|\s*Email|\n|$)/i);
    if (compMatch) companyName = compMatch[1].trim().replace(/-None$/, '').trim();

    // 5. Location
    let city = '', state = '';
    const cityMatch = body.match(/city\s*-\s*([^\n\r]+)/i);
    if (cityMatch) city = cityMatch[1].trim();
    const stateMatch = body.match(/state\s*-\s*([^\n\r]+)/i);
    if (stateMatch) state = stateMatch[1].trim();

    return {
      source: 'TRADEINDIA',
      buyerName,
      companyName,
      productName,
      phone,
      city,
      state,
      country: 'IN',
      rawDetails
    };
  }
}

// Test cases
const emailHarish = {
  subject: "Enquiry for Helix Engineers Hydraulic Crane from HARISH KAUTIK SHELKE",
  from: "HARISH KAUTIK SHELKE <buyershelpdesk@indiamart.com>",
  body: `Hi Mr. Gajanan Gopal Lad,
I received your company details from IndiaMART while searching for Helix Engineers Hydraulic Crane.
Below are the requirement details :
Load Capacity : 160
Lifting Height : 3 Meter
Regards
HARISH KAUTIK SHELKE
Nashik, Maharashtra, India
Mobile: [+91-9730822869](http://indmrt.in/call)
Email: [harish.shelke1453@gmail.com]`
};

const emailGanesh = {
  subject: "Enquiry for Engine Hydraulic Jib Crane from GANESH",
  from: "GANESH <buyershelpdesk@indiamart.com>",
  body: `Hi Mr. Gajanan Gopal Lad,
I received your company details from IndiaMART while searching for Engine Hydraulic Jib Crane.
Regards
GANESH
Pune, Maharashtra, India
Mobile: +91-9822114455`
};

const emailGoogleAlert = {
  subject: "Security alert - A new sign-in on Windows",
  from: "Google <no-reply@accounts.google.com>",
  body: "We noticed a new sign-in to your Google Account on a Windows device."
};

console.log('TEST 1 (HARISH):', EmailScraperServiceTest.parseLeadEmail(emailHarish.subject, emailHarish.body, emailHarish.from));
console.log('TEST 2 (GANESH):', EmailScraperServiceTest.parseLeadEmail(emailGanesh.subject, emailGanesh.body, emailGanesh.from));
console.log('TEST 3 (GOOGLE ALERT - MUST BE NULL):', EmailScraperServiceTest.parseLeadEmail(emailGoogleAlert.subject, emailGoogleAlert.body, emailGoogleAlert.from));
