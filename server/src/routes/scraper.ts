import { Router, Request, Response } from 'express';
import { LeadAutomationOrchestrator } from '../services/leadAutomation';
import { EmailScraperService } from '../services/emailScraper';
import { FirstResponseService } from '../services/firstResponseService';

const router = Router();

// Sample real-world templates for 1-click test simulation in UI
const SAMPLE_TEMPLATES = {
  indiamart_stacker: {
    subject: "Buyer Details for Material Handling Electric Stacker",
    from: "IndiaMART <buyleads@indiamart.com>",
    body: `None selected Skip to contentUsing Gmail with screen readers1 of 7,051Buyer Details for Material Handling Electric StackerInboxIndiaMART <buyleads@indiamart.com> Unsubscribe12:32 PM (29 minutes ago)to meBuy Lead through IndiaMARTBuyer's Contact Details:Phone ✓Email ✓PRIYAMVADA Puranik, Bengaluru, KA+91-8884431333E-mail: priyamvada.singh5@gmail.comMember Since: 10+ yearsBuylead Details:Material Handling Electric StackerQuantity:1 UnitBuyer Filled Details:Buyer is looking to rent the equipment for one week.Probable Order Value:Rs. 2 to 5 LakhProbable Requirement Type:Business UseReply To This MessageIndiaMART recommends you to get in touch with buyer on both Email and MobileEmail: buyleads@indiamart.comCall Us : 096-9696-9696Visit : https://help.indiamart.comIndiaMART InterMESH Ltd. 6th floor, Tower 2, Assotech Business Cresterra, Plot No.22, Sec 135, Noida-201305, UPIf you would like to unsubscribe and stop receiving these emails click here`
  },
  indiamart_manual_stacker: {
    subject: "Buyer Details for Manual Stacker",
    from: "IndiaMART <buyleads@indiamart.com>",
    body: `Buyer Details for Manual Stacker
Inbox
IndiaMART <buyleads@indiamart.com>
Unsubscribe
Sat, Oct 31, 4:18 PM (9 hours ago)
to me
Buy Lead through IndiaMART
Buyer's Contact Details:
Phone ✓
Email ✓
Address ✓
GST ✓
Praneeja Engineering Private Limited
Praneeja Engineering Private Limited, Ground Floor, Plot No.6, Office No.1,3 And 4, Arihant Bungalow, D.P Road, Bhelke Nagar, NayantaraSociety, Kothrud, Survey No.140/4b,Opp, Hotel Green Food Lane, Pune - 411038, MH
+91-9822301760
E-mail: praneeja@rediffmail.com
Sells: Centrifugal Pumps, Butterfly Valves, Ball Valves
Member Since: 11+ years
Buylead Details:
Manual Stacker
Buyer Searched for manual pallet stacker and semi-electric pallet stacker
Load Capacity
:
1 ton
Lifting Height
:
1.6 m
Brand
:
Maini
Usage/Application
:
Warehouse Use
Deals In
:
Positive Displacement Pumps,Industrial Control Valve,Brass Non Return Valve,Centrifugal Pumps
Business Since
:
5 yrs
Buyer Turnover
:
5 - 25 Cr
Probable Requirement Type
:
Business Use
IndiaMART recommends you to get in touch with buyer on both Email and Mobile
Email: buyleads@indiamart.com
Call Us : 096-9696-9696`
  },
  tradeindia_car_wash: {
    subject: "Looking for suppliers of Hydraulic Car Washing lift",
    from: "Tradeindia Inquiry <inquiry.paid@rfis.tradeindia.com>",
    body: `Looking for suppliers of Hydraulic Car Washing lift
Inbox
Tradeindia Inquiry <inquiry.paid@rfis.tradeindia.com>
Unsubscribe
Sat, Oct 31, 8:31 PM (4 hours ago)
to me
Sell in Bulk. Buy in Bulk.
#SabMilegaYahinMilega
Dear Mr. Vijaykumar PatilYou are receiving this mail as you're a registered user of TradeIndia - India's largest B2B e-commerce portal.
You have a new inquiry. Act quickly and increase your chances of conversion.
Sender Name: Kumarsubodh82011
Product Details: Hydraulic Car Washing lift
Requirement Details: New Inquiry Alert! You've recieved an inquiry for Hydraulic Car Washing lift from: Company Name: whatsapp-inquiry-31767093 Mobile: +917970632816 Country: IN Need more help? Connect with your account manager. We value your business & can't wait to serve you! -TradeIndia.
Buyer Details: Name - Kumarsubodh82011
Email - noreply@noreply.tradeindia.com
Mobile - +917970632816
city - Patna
state - Bihar
country - IN`
  },
  tradeindia_scissor_lift: {
    subject: "Looking for suppliers of Scissor Lift On Hire",
    from: "Tradeindia Inquiry <inquiry.paid@rfis.tradeindia.com>",
    body: `Looking for suppliers of Scissor Lift On HireInboxTradeindia Inquiry <inquiry.paid@rfis.tradeindia.com> Unsubscribe12:27 PM (34 minutes ago)to meSell in Bulk. Buy in Bulk.#SabMilegaYahinMilegaDear SellerYou are receiving this mail as you're a registered user of TradeIndia - India's largest B2B e-commerce portal.You have a new inquiry. Act quickly and increase your chances of conversion.Sender Name: New BuyerProduct Details: Scissor Lift On HireRequirement Details: New Inquiry Alert! You've recieved an inquiry for Scissor Lift On Hire from: Company Name: New Company-None Mobile: +916289421957 Country: IN Need more help? Connect with your account manager. We value your business & can't wait to serve you! -TradeIndia.Buyer Details: Name - New BuyerEmail - noreply@noreply.tradeindia.comMobile - +916289421957city - Punestate - Maharashtracountry - IN`
  }
};

// GET sample templates
router.get('/samples', (_req: Request, res: Response) => {
  res.json({ samples: SAMPLE_TEMPLATES });
});

// POST test parse without saving
router.post('/test-parse', (req: Request, res: Response) => {
  const { subject, body, from } = req.body;
  if (!body) {
    return res.status(400).json({ error: 'Body is required' });
  }
  const parsed = EmailScraperService.parseLeadEmail(subject || '', body, from);
  let firstResponse = null;
  if (parsed && parsed.productName) {
    firstResponse = FirstResponseService.generateFirstResponsePackage({
      buyerName: parsed.buyerName,
      productName: parsed.productName,
      source: parsed.source,
      companyName: parsed.companyName,
      phone: parsed.phone,
      email: parsed.email,
      city: parsed.city,
      state: parsed.state
    });
  }
  return res.json({ parsed, firstResponse });
});

// POST ingest raw email (Full pipeline)
router.post('/ingest-raw', async (req: Request, res: Response) => {
  try {
    const { subject, body, from } = req.body;
    if (!body) {
      return res.status(400).json({ error: 'Body is required' });
    }

    const result = await LeadAutomationOrchestrator.processIncomingEmail(subject || '', body, from);
    return res.status(201).json({
      message: 'Lead successfully ingested and auto-outreach dispatched',
      result
    });
  } catch (err: any) {
    console.error('Ingestion error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// POST Webhook endpoint for Zapier, Make.com, or Gmail Forwarding
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    const subject = req.body.subject || req.body.Subject || req.body.title || '';
    const body = req.body.body || req.body.body_plain || req.body.body_html || req.body.text || req.body.content || req.body.raw || '';
    const from = req.body.from || req.body.from_email || req.body.sender || 'IndiaMART <buyleads@indiamart.com>';

    if (!body && !subject) {
      return res.status(400).json({ error: 'Email content or subject is required' });
    }

    console.log(`📡 Inbound webhook received from Zapier/Automation: "${subject}"`);
    const result = await LeadAutomationOrchestrator.processIncomingEmail(subject, body, from);
    return res.status(200).json({
      success: true,
      message: 'Lead processed from Zapier webhook',
      leadId: result?.lead?.id,
      buyerName: result?.lead?.buyerName,
      phone: result?.lead?.phone,
      product: result?.lead?.productName
    });
  } catch (err: any) {
    console.error('Webhook ingestion error:', err);
    return res.status(500).json({ error: err.message });
  }
});

import { ImapPollerService } from '../services/imapPoller';

// GET IMAP Poller Status & Email Config
router.get('/imap-status', (_req: Request, res: Response) => {
  const status = ImapPollerService.getStatus();
  return res.json({ status });
});

// POST Update Email Credentials (.env & runtime)
router.post('/email-config', async (req: Request, res: Response) => {
  try {
    const { user, pass, host, port } = req.body;
    if (user || pass || host || port) {
      ImapPollerService.updateCredentials({ user, pass, host, port: Number(port) || 993 });
    }
    const testResult = await ImapPollerService.testConnection({ user, pass, host, port });
    return res.json({
      success: testResult.success,
      message: testResult.message,
      status: ImapPollerService.getStatus()
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Trigger IMAP Poll Cycle immediately (Unseen emails)
router.post('/trigger-poll', async (_req: Request, res: Response) => {
  try {
    const result = await ImapPollerService.pollOnce();
    return res.json({ result });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Scan Mailbox for Historical & Live IndiaMART/TradeIndia Emails (e.g. past 7, 30, 90, 180, 365, 730, or all 7,000+ emails)
router.post('/scan-mailbox', async (req: Request, res: Response) => {
  // Allow up to 15 minutes for extensive historical mailbox ingestion (all 7,000+ emails)
  req.setTimeout(900000);
  res.setTimeout(900000);
  try {
    const days = Number(req.body.days) || 30;
    const searchAll = Boolean(req.body.searchAll || days >= 1000);
    const result = await ImapPollerService.pollOnce({ 
      fetchHistoricalDays: searchAll ? undefined : days,
      searchAll
    });
    if (!res.headersSent && !res.writableEnded) {
      return res.json({ result });
    }
  } catch (err: any) {
    console.error('Mailbox scan route error:', err);
    if (!res.headersSent && !res.writableEnded) {
      return res.status(200).json({
        result: {
          status: 'ERROR',
          message: err.message || 'Error occurred while scanning mailbox',
          fetchedCount: 0
        }
      });
    }
  }
});

// POST Clean all bounced / mailer-daemon emails from INBOX into [Gmail]/Trash
router.post('/cleanup-bounces', async (_req: Request, res: Response) => {
  try {
    const result = await ImapPollerService.cleanupAllBouncesInInbox();
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
