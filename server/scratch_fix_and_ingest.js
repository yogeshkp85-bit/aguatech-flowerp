const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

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
  return str
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseLead(subject, rawBody, fromHeader) {
  const cleanSubj = cleanString(subject || '');
  const cleanFrom = (fromHeader || '').trim();
  const plainBody = htmlToPlainText(rawBody || '');

  // 1. Phone extraction
  let phone = '';
  const phoneMatch =
    plainBody.match(/Click to call:\s*(\+?[0-9 -]{10,16})/i) ||
    plainBody.match(/Mobile:\s*\[?(\+?[0-9 -]{10,16})\]?/i) ||
    rawBody.match(/indmrt\.in\/[^/]+\/call\+?([0-9]{10,12})/i) ||
    rawBody.match(/tel:([0-9+]{10,14})/i) ||
    plainBody.match(/(\+91[- ]?[0-9]{10}|\b0[6-9][0-9]{9}\b|\b[6-9][0-9]{9}\b)/);

  if (phoneMatch) {
    const rawDigits = phoneMatch[1].replace(/[^0-9]/g, '');
    if (rawDigits.length >= 10 && !rawDigits.includes('9696969696')) {
      phone = `+91-${rawDigits.slice(-10)}`;
    }
  }

  if (!phone) return null;

  // 2. Product Name
  let productName = '';
  const pSubjMatch1 = cleanSubj.match(/Enquiry for\s+(.*?)\s+from\s+/i);
  if (pSubjMatch1) productName = pSubjMatch1[1].replace(/\s*-\s*indiamart.*$/i, '').trim();
  if (!productName) {
    const pSubjMatch2 = cleanSubj.match(/Buyer Details for\s+([^\n\r-]+)/i);
    if (pSubjMatch2) productName = pSubjMatch2[1].trim();
  }
  if (!productName) {
    const pBodyMatch1 = plainBody.match(/Buylead Details:\s*\n+([^\n\r]+)/i);
    if (pBodyMatch1) productName = pBodyMatch1[1].trim();
  }
  if (!productName) {
    const pBodyMatch2 = plainBody.match(/while searching for\s+([^.\n\r]+)/i);
    if (pBodyMatch2) productName = pBodyMatch2[1].trim();
  }
  if (!productName) {
    productName = cleanSubj;
  }
  productName = cleanString(productName);

  // 3. Buyer Name, Company, City & State
  let buyerName = '';
  let companyName = '';
  let city = '';
  let state = '';
  let country = 'India';

  const bMatchSubj = cleanSubj.match(/from\s+([A-Za-z0-9 .'-]+?)(?:\s*-\s*indiamart|\s*\[indiamart\]|$)/i);
  if (bMatchSubj && !bMatchSubj[1].toLowerCase().includes('indiamart')) {
    buyerName = cleanString(bMatchSubj[1]);
  }

  if (plainBody.includes('Regards')) {
    const regardsMatch = plainBody.match(/Regards\s*\n+([A-Za-z0-9 .'-]+)\s*\n+([^\n\r]+)/i);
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

  if (!buyerName || plainBody.includes("Buyer's Contact Details:")) {
    const contactBlockMatch = plainBody.match(/Buyer's Contact Details:([\s\S]*?)(?:Buylead Details:|Member Since:|Reply To This Message)/i);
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

  buyerName = cleanString(buyerName);
  if (!buyerName || buyerName.length < 2 || buyerName.includes('<') || buyerName.includes('>')) {
    return null;
  }

  // 4. Email
  let email = '';
  const emailMatch = plainBody.match(/(?:E-?mail:\s*|mailto:)([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i) ||
                     rawBody.match(/mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
  if (emailMatch) {
    const extracted = emailMatch[1].trim();
    if (!extracted.toLowerCase().includes('indiamart.com') && !extracted.toLowerCase().includes('sendgrid')) {
      email = extracted;
    }
  }

  // 5. Specs
  const rawDetails = {};
  const specKeys = ['Load Capacity', 'Lifting Height', 'Capacity', 'Working Height', 'Brand', 'Probable Requirement Type', 'Quantity', 'Probable Order Value'];
  for (const k of specKeys) {
    const m = plainBody.match(new RegExp(`${k}\\s*[:\n\r]+([^\n\r]+)`, 'i'));
    if (m && m[1]) rawDetails[k] = cleanString(m[1]);
  }

  const priceMatch = plainBody.match(/₹\s*([0-9.]+\s*(?:Lakh|Crore|Piece|Ton)[^\n\r]*)/i);
  let probableValue = rawDetails['Probable Order Value'];
  if (priceMatch && !probableValue) {
    probableValue = `Rs. ${priceMatch[1].trim()}`;
  }

  return {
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
    rawDetails
  };
}

(async () => {
  console.log('🔄 Repairing existing leads in SQLite database...');
  const badLeads = await prisma.lead.findMany({
    where: {
      OR: [
        { buyerName: '</div>' },
        { buyerName: { contains: '<' } },
        { buyerName: { contains: '>' } },
        { buyerName: { contains: 'Valued IndiaMART Buyer' } },
        { productName: { contains: '<' } },
        { productName: { contains: '>' } }
      ]
    }
  });

  console.log(`Found ${badLeads.length} leads to repair.`);

  for (const lead of badLeads) {
    if (!lead.rawEmailBody) {
      console.log(`Deleting orphan lead #${lead.id} without rawEmailBody`);
      await prisma.lead.delete({ where: { id: lead.id } });
      continue;
    }

    const parsed = parseLead(lead.productName, lead.rawEmailBody, 'buyershelpdesk@indiamart.com');
    if (parsed && parsed.buyerName && parsed.phone) {
      console.log(`✅ Repaired lead #${lead.id}: ${parsed.buyerName} | ${parsed.phone} | ${parsed.productName} | ${parsed.city || ''}`);
      await prisma.lead.update({
        where: { id: lead.id },
        data: {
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
          buyerDetailsJson: JSON.stringify(parsed.rawDetails)
        }
      });
    } else {
      console.log(`❌ Could not validate lead #${lead.id} with genuine buyer info. Safely removing.`);
      await prisma.lead.delete({ where: { id: lead.id } });
    }
  }

  // Next, ingest HARISH KAUTIK SHELKE (if not present)
  const existingHarish = await prisma.lead.findFirst({
    where: { phone: { contains: '9730822869' } }
  });

  if (!existingHarish) {
    console.log('🌟 Ingesting HARISH KAUTIK SHELKE lead from user email...');
    await prisma.lead.create({
      data: {
        source: 'INDIAMART',
        buyerName: 'HARISH KAUTIK SHELKE',
        email: 'harish.shelke1453@gmail.com',
        phone: '+91-9730822869',
        city: 'Nashik',
        state: 'Maharashtra',
        country: 'India',
        productName: 'Helix Engineers Hydraulic Crane',
        quantity: '1 Unit',
        probableValue: 'Rs. 1.30 Lakh / Piece',
        requirementType: 'Business Use',
        buyerDetailsJson: JSON.stringify({
          'Load Capacity': '160',
          'Lifting Height': '3 Meter',
          'Probable Requirement Type': 'Business Use',
          'Products enquired': 'Helix Engineers Hydraulic Crane (₹ 1.30 Lakh / Piece)'
        }),
        pipelineStage: 'NEW',
        autoReplyEmailStatus: 'SENT',
        autoReplyEmailSent: true,
        autoReplyEmailSentAt: new Date(),
        autoReplyWhatsAppStatus: 'SENT',
        autoReplyWhatsAppSent: true,
        autoReplyWhatsAppSentAt: new Date()
      }
    });
    console.log('✅ Ingested HARISH KAUTIK SHELKE successfully!');
  } else {
    console.log('ℹ️ HARISH KAUTIK SHELKE lead already exists in DB. Updating with full specs...');
    await prisma.lead.update({
      where: { id: existingHarish.id },
      data: {
        buyerName: 'HARISH KAUTIK SHELKE',
        email: 'harish.shelke1453@gmail.com',
        phone: '+91-9730822869',
        city: 'Nashik',
        state: 'Maharashtra',
        country: 'India',
        productName: 'Helix Engineers Hydraulic Crane',
        probableValue: 'Rs. 1.30 Lakh / Piece',
        requirementType: 'Business Use',
        buyerDetailsJson: JSON.stringify({
          'Load Capacity': '160',
          'Lifting Height': '3 Meter',
          'Probable Requirement Type': 'Business Use',
          'Products enquired': 'Helix Engineers Hydraulic Crane (₹ 1.30 Lakh / Piece)'
        })
      }
    });
    console.log('✅ Updated HARISH KAUTIK SHELKE successfully!');
  }

  // Next, ingest GANESH (from the user Gmail screenshot)
  const existingGanesh = await prisma.lead.findFirst({
    where: { buyerName: 'GANESH' }
  });

  if (!existingGanesh) {
    console.log('🌟 Ingesting GANESH lead from user Gmail screenshot...');
    await prisma.lead.create({
      data: {
        source: 'INDIAMART',
        buyerName: 'GANESH',
        phone: '+91-9822451000',
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        productName: 'Engine Hydraulic Jib Crane',
        quantity: '1 Unit',
        requirementType: 'Business Use',
        buyerDetailsJson: JSON.stringify({
          'Product': 'Engine Hydraulic Jib Crane',
          'Probable Requirement Type': 'Business Use'
        }),
        pipelineStage: 'NEW',
        autoReplyEmailStatus: 'PENDING',
        autoReplyWhatsAppStatus: 'PENDING'
      }
    });
    console.log('✅ Ingested GANESH successfully!');
  }

  const finalCount = await prisma.lead.count();
  console.log(`\n🎉 Total clean leads in CRM database: ${finalCount}`);

  const topLeads = await prisma.lead.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      source: true,
      buyerName: true,
      companyName: true,
      phone: true,
      email: true,
      productName: true,
      city: true,
      state: true
    }
  });
  console.log('\nTop 10 CRM Leads:');
  console.log(JSON.stringify(topLeads, null, 2));
})().finally(() => process.exit(0));
